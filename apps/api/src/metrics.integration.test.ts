import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes,randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import { execFileSync } from 'node:child_process';
import { unlinkSync } from 'node:fs';
import { db } from './database';
import { hashPassword } from './password';
import { pruneMetrics } from './metrics';

test('B03: ingestión, permisos, histórico, exportación, preferencias y retención',async()=>{
 await db.initialize();const tag=randomBytes(6).toString('hex'),username='b03_'+tag,source='test_'+tag,password=randomBytes(16).toString('hex');let userId=0, roleId=0;
 const base='http://127.0.0.1:4200/api/v1';const headers={origin:'http://127.0.0.1:4200','x-requested-with':'rc-homelab','content-type':'application/json'};
 const call=(path:string,method='GET',body?:unknown,cookie?:string)=>fetch(base+path,{method,headers:{...headers,...(cookie?{cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data={id:randomUUID(),source,hostname:'equipo-sintetico',kind:'synthetic',observedAt:new Date().toISOString(),status:'ok',cpu:12,ramUsed:400,ramTotal:1000,swapUsed:0,swapTotal:0,load1:0.1,load5:0.2,load15:0.3,uptime:123};
 const ingest=(sample:unknown,key=process.env.METRICS_AGENT_KEY||'')=>fetch(base+'/metrics/samples',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify(sample)});
 try{
  const u=await db.query('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,UTC_TIMESTAMP(3))',[username,hashPassword(password)]);userId=u.insertId;
  const login=await call('/auth/login','POST',{username,password});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/metrics/sources')).status,401);assert.equal((await call('/metrics/sources','GET',undefined,cookie)).status,403);
  const deniedSocket=new WebSocket('ws://127.0.0.1:3000/api/v1/metrics/live',{headers:{origin:'http://127.0.0.1:4200',cookie}});await new Promise<void>(resolve=>{deniedSocket.once('error',()=>resolve());});
  const role=await db.query('INSERT INTO roles(name,description,active,is_super,created_at) VALUES (?,?,1,0,UTC_TIMESTAMP(3))',['b03_'+tag,'test']);roleId=role.insertId;await db.query("INSERT INTO role_permissions(role_id,permission_code) VALUES (?,'metrics.read')",[roleId]);await db.query('INSERT INTO user_roles(user_id,role_id) VALUES (?,?)',[userId,roleId]);assert.equal((await call('/metrics/sources','GET',undefined,cookie)).status,200);assert.equal((await call('/metrics/export?source=x&range=1h&format=json','GET',undefined,cookie)).status,403);assert.equal((await call('/metrics/preferences','PUT',{widgets:[]},cookie)).status,403);await db.query('DELETE FROM user_roles WHERE user_id=? AND role_id=?',[userId,roleId]);
  await db.query('INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE is_super=1',[userId]);
  assert.equal((await ingest(data,'bad')).status,401);assert.equal((await ingest({...data,cpu:101})).status,400);
  const ws=new WebSocket('ws://127.0.0.1:3000/api/v1/metrics/live',{headers:{origin:'http://127.0.0.1:4200',cookie}});
  await new Promise<void>((resolve,reject)=>{ws.once('open',()=>resolve());ws.once('error',reject);});
  const notification=new Promise<string>(resolve=>ws.once('message',m=>resolve(m.toString())));
  assert.equal((await ingest(data)).status,200);assert.match(await notification,/metrics.updated/);ws.close();
  const reconnected=new WebSocket('ws://127.0.0.1:4200/api/v1/metrics/live',{headers:{origin:'http://127.0.0.1:4200',cookie}});await new Promise<void>((resolve,reject)=>{reconnected.once('open',()=>resolve());reconnected.once('error',reject);});const again=new Promise<string>(resolve=>reconnected.once('message',m=>resolve(m.toString())));assert.equal((await ingest(data)).status,200);assert.match(await again,/metrics.updated/);reconnected.close();
  assert.equal((await ingest(data)).status,200);assert.equal(Number((await db.query('SELECT COUNT(*) n FROM metric_samples WHERE id=?',[data.id]))[0].n),1);
  assert.equal((await ingest({...data,id:randomUUID(),hostname:'otra'})).status,400);
  const list=await call('/metrics/sources','GET',undefined,cookie);assert.equal(list.status,200);assert.ok((await list.json() as any[]).some(x=>x.id===source&&x.kind==='synthetic'));
  for(const range of ['1h','24h','7d','30d','90d']) {const r=await call(`/metrics/history?source=${source}&range=${range}`,'GET',undefined,cookie);assert.equal(r.status,200);assert.equal((await r.json() as any[]).length,1);}
  assert.equal((await call(`/metrics/history?source=${source}&range=91d`,'GET',undefined,cookie)).status,400);
  for(const format of ['csv','json']){const r=await call(`/metrics/export?source=${source}&range=1h&format=${format}`,'GET',undefined,cookie);assert.equal(r.status,200);assert.match(await r.text(),new RegExp(source));}
  assert.equal((await call('/metrics/preferences','PUT',{widgets:['ram','cpu']},cookie)).status,200);const pref=await call('/metrics/preferences','GET',undefined,cookie);assert.deepEqual((await pref.json() as any).widgets,['ram','cpu']);assert.equal((await call('/metrics/preferences','PUT',{widgets:['cpu','cpu']},cookie)).status,400);
  await db.query("INSERT INTO metric_samples(id,source_id,observed_at,received_at,status) VALUES (?,?,UTC_TIMESTAMP()-INTERVAL 91 DAY,UTC_TIMESTAMP(),'error')",[randomUUID(),source]);await pruneMetrics();assert.equal(Number((await db.query('SELECT COUNT(*) n FROM metric_samples WHERE source_id=?',[source]))[0].n),1);
  assert.equal((await ingest({...data,id:randomUUID(),observedAt:new Date(Date.now()-91*86400000).toISOString()})).status,400);
  const agentSource='agent_'+tag,queue='/tmp/rc-b03-'+tag+'.json';
  try {execFileSync('python3',['-c',`import sys
sys.path.insert(0,'../agent')
import collector
collector.collect_hardware=lambda:{'errors':{}}
collector.collect=lambda:{'cpu':12,'ramUsed':400,'ramTotal':1000,'swapUsed':0,'swapTotal':0,'load1':0.1,'load5':0.2,'load15':0.3,'uptime':123}
items=[collector.sample()]
collector.save(items)
url=collector.URL
collector.URL='http://127.0.0.1:1'
collector.deliver(items)
assert len(items)==1
collector.URL=url
collector.deliver(items)
assert len(items)==0`],{env:{...process.env,METRICS_SOURCE:agentSource,METRICS_KIND:'synthetic',METRICS_QUEUE:queue,METRICS_API:'http://127.0.0.1:3000/api/v1/metrics/samples'},stdio:'pipe'});assert.equal(Number((await db.query('SELECT COUNT(*) n FROM metric_samples WHERE source_id=?',[agentSource]))[0].n),1);}
  finally{await db.query('DELETE FROM metric_samples WHERE source_id=?',[agentSource]);await db.query('DELETE FROM metric_sources WHERE id=?',[agentSource]);try{unlinkSync(queue);}catch{}}

  const revoked=new WebSocket('ws://127.0.0.1:4200/api/v1/metrics/live',{headers:{origin:'http://127.0.0.1:4200',cookie}});await new Promise<void>((resolve,reject)=>{revoked.once('open',()=>resolve());revoked.once('error',reject);});const closed=new Promise<number>(resolve=>revoked.once('close',code=>resolve(code)));await db.query('DELETE FROM sessions WHERE user_id=?',[userId]);assert.equal(await closed,1008);assert.equal((await call('/metrics/sources','GET',undefined,cookie)).status,401);
 }finally{await db.query('DELETE FROM metric_samples WHERE source_id=?',[source]);await db.query('DELETE FROM metric_sources WHERE id=?',[source]);await db.query('DELETE FROM login_attempts WHERE username=?',[username]);if(userId){await db.query('DELETE FROM dashboard_preferences WHERE user_id=?',[userId]);await db.query('DELETE FROM sessions WHERE user_id=?',[userId]);await db.query('DELETE FROM user_roles WHERE user_id=?',[userId]);await db.query('DELETE FROM audit_events WHERE user_id=?',[userId]);await db.query('DELETE FROM users WHERE id=?',[userId]);}if(roleId){await db.query('DELETE FROM role_permissions WHERE role_id=?',[roleId]);await db.query('DELETE FROM roles WHERE id=?',[roleId]);}await db.destroy();}
});
