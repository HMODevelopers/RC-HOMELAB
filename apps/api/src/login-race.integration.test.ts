import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './database';
import { hashPassword } from './password';

test('un cambio de contraseña concurrente impide abrir sesión con la anterior', async()=>{
 await db.initialize(); const username='race_'+randomBytes(8).toString('hex'); const oldPassword=randomBytes(16).toString('hex'); const newPassword=randomBytes(16).toString('hex'); let userId=0;
 const runner=db.createQueryRunner();
 try {
  const inserted=await db.query('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,UTC_TIMESTAMP(3))',[username,hashPassword(oldPassword)]);userId=inserted.insertId;
  await runner.connect();await runner.startTransaction();await runner.query('SELECT id FROM users WHERE id=? FOR UPDATE',[userId]);
  const pending=fetch('http://127.0.0.1:4200/api/v1/auth/login',{method:'POST',headers:{origin:'http://127.0.0.1:4200','x-requested-with':'rc-homelab','content-type':'application/json'},body:JSON.stringify({username,password:oldPassword})});
  const lock='login:'+createHash('sha256').update(username).digest('hex').slice(0,50);
  let lockHeld=false;
  for(let i=0;i<50;i++){const [row]=await db.query('SELECT IS_USED_LOCK(?) AS owner',[lock]);if(row.owner!==null){lockHeld=true;break;}await new Promise(resolve=>setTimeout(resolve,50));}
  assert.equal(lockHeld,true,'La solicitud no alcanzó el bloqueo de inicio de sesión');
  await runner.query('UPDATE users SET password_hash=? WHERE id=?',[hashPassword(newPassword),userId]);await runner.query('DELETE FROM sessions WHERE user_id=?',[userId]);await runner.commitTransaction();
  const response=await pending;assert.equal(response.status,401);assert.equal(response.headers.get('set-cookie'),null);
  const [{n}]=await db.query('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?',[userId]);assert.equal(Number(n),0);
 } finally {
  if(runner.isTransactionActive) await runner.rollbackTransaction(); if(!runner.isReleased) await runner.release();
  await db.query('DELETE FROM login_attempts WHERE username=?',[username]); if(userId){await db.query('DELETE FROM audit_events WHERE user_id=?',[userId]);await db.query('DELETE FROM users WHERE id=?',[userId]);}await db.destroy();
 }
});
