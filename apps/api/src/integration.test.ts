import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes, createHash } from 'node:crypto';
import { db } from './database';
import { hashPassword } from './password';

test('sesiones, validación, cierre y límite de intentos', async () => {
  const name = `prueba_${randomBytes(8).toString('hex')}`;
  const pass = randomBytes(20).toString('hex');
  let userId: number | undefined;
  const base = 'http://127.0.0.1:4200/api/v1/auth';
  const login = (password: string) => fetch(`${base}/login`, { method:'POST', headers: {origin:'http://127.0.0.1:4200','x-requested-with':'rc-homelab','content-type':'application/json'}, body:JSON.stringify({username:name,password}) });
  await db.initialize();
  try {
    const result = await db.query('INSERT INTO users (username,password_hash) VALUES (?,?)', [name,hashPassword(pass)]); userId = result.insertId;
    assert.equal((await fetch(`${base}/session`)).status,401);
    assert.equal((await login('incorrecta')).status,401);
    const ok = await login(pass); assert.equal(ok.status,200);
    const cookie = ok.headers.get('set-cookie'); assert.ok(cookie); assert.match(cookie,/HttpOnly/i); assert.match(cookie,/SameSite=Strict/i);
    const token = cookie.split(';')[0];
    assert.equal((await fetch(`${base}/session`,{headers:{cookie:token}})).status,200);
    assert.equal((await fetch(`${base}/logout`,{method:'POST',headers:{cookie:token}})).status,403);
    assert.equal((await fetch(`${base}/logout`,{method:'POST',headers:{cookie:token,origin:'http://localhost:4200','x-requested-with':'rc-homelab'}})).status,204);
    assert.equal((await fetch(`${base}/session`,{headers:{cookie:token}})).status,401);
    const second = await login(pass); const secondCookie = second.headers.get('set-cookie'); assert.ok(secondCookie);
    const sessionToken = secondCookie.split(';')[0].split('=')[1];
    await db.query('UPDATE sessions SET expires_at=UTC_TIMESTAMP() - INTERVAL 1 SECOND WHERE id=?',[createHash('sha256').update(sessionToken).digest('hex')]);
    assert.equal((await fetch(`${base}/session`,{headers:{cookie:secondCookie.split(';')[0]}})).status,401);
    for (let i=0;i<5;i++) assert.equal((await login('incorrecta')).status,401);
    assert.equal((await login(pass)).status,403);
  } finally {
    await db.query('DELETE FROM login_attempts WHERE username=?',[name]);
    if(userId) { await db.query('DELETE FROM audit_events WHERE user_id=?',[userId]); await db.query('DELETE FROM users WHERE id=?',[userId]); }
    await db.destroy();
  }
});
