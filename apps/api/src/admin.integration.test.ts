import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes } from 'node:crypto';
import { db } from './database';
import { hashPassword } from './password';

test('B02: permisos, usuarios, roles, sesiones, auditoría y secretos', async()=>{
 await db.initialize();
 const tag=randomBytes(8).toString('hex'); const username='b02_'+tag; const other='b02u_'+tag; const password=randomBytes(16).toString('hex');
 const secret='sintetico-'+randomBytes(16).toString('hex'); const base='http://127.0.0.1:4200/api/v1';
 let adminId=0, userId=0,roleId=0,secretId=0,dormantUserId=0,dormantRoleId=0;
 const headers={origin:'http://127.0.0.1:4200','x-requested-with':'rc-homelab','content-type':'application/json'};
 const call=(path:string, method='GET',body?:unknown,cookie?:string)=>fetch(base+path,{method,headers:{...headers,...(cookie?{cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try {
  const inserted=await db.query('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,UTC_TIMESTAMP(3))',[username,hashPassword(password)]);adminId=inserted.insertId;
  await db.query('INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE is_super=1',[adminId]);
  const login=await call('/auth/login','POST',{username,password});assert.equal(login.status,200); const cookie=login.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/admin/users')).status,401);
  const role=await call('/admin/roles','POST',{name:'Prueba '+tag,description:'sintético',active:true,permissions:['users.read']},cookie);assert.equal(role.status,201);roleId=(await role.json() as any).id;
  const create=await call('/admin/users','POST',{username:other,password,roles:[roleId]},cookie);assert.equal(create.status,201);userId=(await create.json() as any).id;
  const lowLogin=await call('/auth/login','POST',{username:other,password});assert.equal(lowLogin.status,200);const lowCookie=lowLogin.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/admin/users','GET',undefined,lowCookie)).status,200);
  assert.equal((await call('/admin/roles','GET',undefined,lowCookie)).status,403);
  assert.equal((await call('/admin/secrets','GET',undefined,lowCookie)).status,403);
  assert.equal((await call('/admin/roles/'+roleId,'PATCH',{name:'Prueba '+tag,description:'sintético',active:true,permissions:['users.read','audit.read']},cookie)).status,200);
  assert.equal((await call('/admin/audit','GET',undefined,lowCookie)).status,200);
  assert.equal((await call('/admin/roles/'+roleId,'PATCH',{name:'Prueba '+tag,description:'sintético',active:true,permissions:['users.read']},cookie)).status,200);
  assert.equal((await call('/admin/audit','GET',undefined,lowCookie)).status,403);
  assert.equal((await call('/admin/roles/'+roleId,'PATCH',{name:'Prueba '+tag,description:'sintético',active:false,permissions:['users.read']},cookie)).status,200);
  assert.equal((await call('/admin/users','GET',undefined,lowCookie)).status,403);
  assert.equal((await call('/admin/roles/'+roleId,'PATCH',{name:'Prueba '+tag,description:'sintético',active:true,permissions:['users.read','users.edit']},cookie)).status,200);
  assert.equal((await call('/admin/users/'+adminId+'/password','POST',{password:randomBytes(16).toString('hex')},lowCookie)).status,400);
  assert.equal((await call('/admin/users/'+adminId,'PATCH',{active:false},lowCookie)).status,400);
  const dormantRole=await call('/admin/roles','POST',{name:'Privilegiado '+tag,description:'sintético',active:true,permissions:['audit.read']},cookie);assert.equal(dormantRole.status,201);dormantRoleId=(await dormantRole.json() as any).id;
  const dormantUser=await call('/admin/users','POST',{username:'dorm_'+tag,password,roles:[dormantRoleId]},cookie);assert.equal(dormantUser.status,201);dormantUserId=(await dormantUser.json() as any).id;
  assert.equal((await call('/admin/roles/'+dormantRoleId,'PATCH',{name:'Privilegiado '+tag,description:'sintético',active:false,permissions:['audit.read']},cookie)).status,200);
  assert.equal((await call('/admin/users/'+dormantUserId+'/password','POST',{password:randomBytes(16).toString('hex')},lowCookie)).status,400);
  assert.equal((await call('/admin/users/'+dormantUserId,'PATCH',{active:false},lowCookie)).status,400);

  const bad=await call('/admin/users','POST',{username:'!',password:'short',roles:[]},cookie);assert.equal(bad.status,400); assert.equal((await call('/admin/users/'+userId,'PATCH',{active:null},cookie)).status,400);
  const superRole=(await db.query('SELECT id FROM roles WHERE is_super=1'))[0].id;
  assert.equal((await call('/admin/roles/'+superRole,'PATCH',{name:'x',description:'',active:false,permissions:[]},cookie)).status,400);
  const secretResponse=await call('/admin/secrets','POST',{name:'Prueba '+tag,description:'sintético',value:secret},cookie);assert.equal(secretResponse.status,201); secretId=(await secretResponse.json() as any).id;
  const listing=await call('/admin/secrets?q='+tag,'GET',undefined,cookie);const listText=await listing.text();assert.equal(listing.status,200);assert.ok(!listText.includes(secret));assert.ok(!listText.includes('ciphertext'));
  const [stored]=await db.query('SELECT ciphertext FROM secret_records WHERE id=?',[secretId]);assert.ok(!stored.ciphertext.includes(secret));
  assert.equal((await call('/admin/secrets/'+secretId,'PATCH',{name:'Prueba '+tag,description:'editado'},cookie)).status,200);
  const [same]=await db.query('SELECT ciphertext FROM secret_records WHERE id=?',[secretId]);assert.equal(same.ciphertext,stored.ciphertext);
  const replacement='sintetico-'+randomBytes(16).toString('hex');
  assert.equal((await call('/admin/secrets/'+secretId,'PATCH',{name:'Prueba '+tag,description:'editado',value:replacement},cookie)).status,200);
  const [changed]=await db.query('SELECT ciphertext FROM secret_records WHERE id=?',[secretId]);assert.notEqual(changed.ciphertext,stored.ciphertext);assert.ok(!changed.ciphertext.includes(replacement));
  assert.equal((await call('/admin/secrets/'+secretId,'DELETE',undefined,cookie)).status,204);secretId=0;

  const sessions=await call('/admin/sessions?q='+other,'GET',undefined,cookie);const sessionData:any=await sessions.json();assert.equal(sessionData.items.length,1);assert.ok(!JSON.stringify(sessionData).includes(lowCookie));
  assert.equal((await call('/admin/sessions/'+sessionData.items[0].public_id,'DELETE',undefined,cookie)).status,204);assert.equal((await call('/auth/session','GET',undefined,lowCookie)).status,401);
  const one=await call('/auth/login','POST',{username:other,password});const oneCookie=one.headers.get('set-cookie')!.split(';')[0];
  const two=await call('/auth/login','POST',{username:other,password});const twoCookie=two.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/admin/users/'+userId+'/sessions','DELETE',undefined,cookie)).status,204);
  assert.equal((await call('/auth/session','GET',undefined,oneCookie)).status,401);assert.equal((await call('/auth/session','GET',undefined,twoCookie)).status,401);
  const nextLogin=await call('/auth/login','POST',{username:other,password}); const nextCookie=nextLogin.headers.get('set-cookie')!.split(';')[0];
  const newPassword=randomBytes(16).toString('hex');
  assert.equal((await call('/admin/users/'+userId+'/password','POST',{password:newPassword},cookie)).status,201);
  assert.equal((await call('/auth/session','GET',undefined,nextCookie)).status,401);
  const renewed=await call('/auth/login','POST',{username:other,password:newPassword}); assert.equal(renewed.status,200); const renewedCookie=renewed.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/admin/users/'+userId,'PATCH',{username:other,active:false,roles:[roleId]},cookie)).status,200);assert.equal((await call('/auth/session','GET',undefined,renewedCookie)).status,401);assert.equal((await call('/auth/login','POST',{username:other,password:newPassword})).status,401);
  const events=await call('/admin/audit?q=secret.create','GET',undefined,cookie); const auditText=await events.text(); assert.equal(events.status,200);assert.ok(auditText.includes('secret.create'));assert.ok(!auditText.includes(secret)); const failures=await call('/admin/audit?result=failed','GET',undefined,cookie); assert.ok((await failures.text()).includes('operation.failed'));
 } finally {
  if(secretId) await db.query('DELETE FROM secret_records WHERE id=?',[secretId]);
  if(dormantUserId) {await db.query('DELETE FROM user_roles WHERE user_id=?',[dormantUserId]);await db.query('DELETE FROM users WHERE id=?',[dormantUserId]);}
  if(dormantRoleId) {await db.query('DELETE FROM role_permissions WHERE role_id=?',[dormantRoleId]);await db.query('DELETE FROM roles WHERE id=?',[dormantRoleId]);}
  await db.query('DELETE FROM login_attempts WHERE username IN (?,?)',[username,other]);
  if(adminId||userId) await db.query('DELETE FROM audit_events WHERE user_id IN (?,?)',[adminId,userId]);
  if(adminId||userId) await db.query('DELETE FROM sessions WHERE user_id IN (?,?)',[adminId,userId]);
  if(adminId||userId) await db.query('DELETE FROM user_roles WHERE user_id IN (?,?)',[adminId,userId]);
  if(roleId) await db.query('DELETE FROM role_permissions WHERE role_id=?',[roleId]);
  if(roleId) await db.query('DELETE FROM roles WHERE id=?',[roleId]);
  if(userId) await db.query('DELETE FROM users WHERE id=?',[userId]);
  if(adminId) await db.query('DELETE FROM users WHERE id=?',[adminId]);
  await db.destroy();
 }
});
