import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes, randomUUID } from 'node:crypto';
import { db } from './database';
import { hashPassword } from './password';
import { pruneMetrics } from './metrics';

test('B04: acceso, ingestión, historial y retención',async()=>{
 await db.initialize();const tag=randomBytes(6).toString('hex'),source='hw_'+tag,username='hw_'+tag,password=randomBytes(16).toString('hex');let user=0,role=0;
 const base='http://127.0.0.1:4200/api/v1',headers={origin:'http://127.0.0.1:4200','x-requested-with':'rc-homelab','content-type':'application/json'};
 const call=(url:string,cookie?:string)=>fetch(base+url,{headers:{...headers,...(cookie?{cookie}:{})}});
 const sample={id:randomUUID(),source,hostname:'host-sintetico',kind:'synthetic',observedAt:new Date().toISOString(),status:'ok',cpu:2,ramUsed:1,ramTotal:10,swapUsed:0,swapTotal:0,load1:0,load5:0,load15:0,uptime:5,hardware:{cpuModel:'sintético',sensors:[],disks:[{path:'/dev/test',type:'disk',smart:{error:'permiso insuficiente'}}],mounts:[{target:'/',source:'/dev/test',size:100,used:40,avail:60}],lvm:{pvs:[],vgs:[],lvs:[]},diskIo:[],network:[],processes:[],errors:{}}};
 const ingest=(body:unknown,key=process.env.METRICS_AGENT_KEY||'')=>fetch(base+'/metrics/samples',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify(body)});
 try{
  const u=await db.query('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,UTC_TIMESTAMP(3))',[username,hashPassword(password)]);user=u.insertId;
  const login=await fetch(base+'/auth/login',{method:'POST',headers,body:JSON.stringify({username,password})});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie')!.split(';')[0];
  const rr=await db.query('INSERT INTO roles(name,description,active,is_super,created_at) VALUES (?,?,1,0,UTC_TIMESTAMP(3))',['hw_'+tag,'test']);role=rr.insertId;await db.query('INSERT INTO user_roles(user_id,role_id) VALUES (?,?)',[user,role]);
  assert.equal((await call('/metrics/hardware?source='+source)).status,401);assert.equal((await call('/metrics/hardware?source='+source,cookie)).status,403);assert.ok(Number((await db.query("SELECT COUNT(*) n FROM audit_events WHERE user_id=? AND event='access.denied' AND module='hardware'",[user]))[0].n)>0);
  await db.query("INSERT INTO role_permissions(role_id,permission_code) VALUES (?,'hardware.read')",[role]);
  assert.equal((await ingest(sample,'incorrecto')).status,401);assert.equal((await ingest({...sample,hardware:{unexpected:1}})).status,400);assert.equal((await ingest({...sample,hardware:{sensors:[{chip:'cpu',label:'test',celsius:999}]}})).status,400);
  assert.equal((await ingest(sample)).status,200);assert.equal((await ingest(sample)).status,200);
  const result=await call('/metrics/hardware?source='+source,cookie);assert.equal(result.status,200);const rows:any[]=await result.json() as any[];assert.equal(rows.length,1);assert.equal(rows[0].kind,'synthetic');assert.equal(rows[0].payload.disks[0].smart.error,'permiso insuficiente');
  const second={...sample,id:randomUUID(),observedAt:new Date(Date.parse(sample.observedAt)+1000).toISOString(),hardware:{...sample.hardware,mounts:[],disks:[{path:'/dev/test',type:'disk',smart:{passed:false}}]}};
  assert.equal((await ingest(second)).status,200);
  const events=await call('/metrics/hardware/changes?source='+source,cookie);assert.equal(events.status,200);const changes:any[]=await events.json() as any[];assert.ok(changes[0].changes.some((v:string)=>v.includes('Montaje ausente')));assert.ok(changes[0].changes.some((v:string)=>v.includes('SMART')));
  const middle={...second,id:randomUUID(),observedAt:new Date(Date.parse(sample.observedAt)+500).toISOString()};assert.equal((await ingest(middle)).status,200);
  const corrected:any[]=await (await call('/metrics/hardware/changes?source='+source,cookie)).json() as any[];assert.equal(corrected.length,1);assert.equal(new Date(corrected[0].observedAt).getTime(),Date.parse(middle.observedAt));
  const hist=await call('/metrics/hardware/history?source='+source+'&range=1h',cookie);assert.equal(hist.status,200);assert.ok((await hist.json() as any[]).length>=1);
  const old=randomUUID();await db.query("INSERT INTO metric_samples(id,source_id,observed_at,received_at,status) VALUES (?,?,UTC_TIMESTAMP()-INTERVAL 91 DAY,UTC_TIMESTAMP(),'error')",[old,source]);await db.query("INSERT INTO hardware_observations(sample_id,source_id,observed_at,payload) VALUES (?,?,UTC_TIMESTAMP()-INTERVAL 91 DAY,'{}')",[old,source]);await pruneMetrics();assert.equal(Number((await db.query('SELECT COUNT(*) n FROM hardware_observations WHERE sample_id=?',[old]))[0].n),0);
 }finally{await db.query('DELETE FROM metric_samples WHERE source_id=?',[source]);await db.query('DELETE FROM metric_sources WHERE id=?',[source]);await db.query('DELETE FROM login_attempts WHERE username=?',[username]);if(user){await db.query('DELETE FROM sessions WHERE user_id=?',[user]);await db.query('DELETE FROM user_roles WHERE user_id=?',[user]);await db.query('DELETE FROM audit_events WHERE user_id=?',[user]);await db.query('DELETE FROM users WHERE id=?',[user]);}if(role){await db.query('DELETE FROM role_permissions WHERE role_id=?',[role]);await db.query('DELETE FROM roles WHERE id=?',[role]);}await db.destroy();}
});
