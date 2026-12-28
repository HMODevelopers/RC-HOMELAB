import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { db } from './database';
import { hashPassword } from './password';

async function run() {
  if (!stdin.isTTY) throw new Error('Se requiere una terminal interactiva');
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const username = (await rl.question('Usuario administrador: ')).trim();
    if (!/^[a-zA-Z0-9._-]{3,100}$/.test(username)) throw new Error('Usuario inválido');
    stdout.write('Contraseña (mínimo 12 caracteres): ');
    rl.close();
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    const password = await new Promise<string>((resolve, reject) => { let value = ''; const onData = (chunk: string) => { for (const ch of chunk) { if (ch === '\u0003') { stdin.off('data', onData); reject(new Error('Cancelado')); return; } if (ch === '\r' || ch === '\n') { stdin.off('data', onData); resolve(value); return; } if (ch === '\u007f') value = value.slice(0, -1); else value += ch; } }; stdin.on('data', onData); });
    stdin.setRawMode(false); stdin.pause(); stdout.write('\n');
    if (password.length < 12 || password.length > 128) throw new Error('Longitud de contraseña inválida');
    await db.initialize();
    const [{ count }] = await db.query('SELECT COUNT(*) AS count FROM users');
    if (Number(count) !== 0) throw new Error('El bootstrap sólo se permite sin usuarios existentes');
    const result = await db.query('INSERT INTO users (username,password_hash,created_at) VALUES (?,?,UTC_TIMESTAMP(3))', [username, hashPassword(password)]);
    await db.query('INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE is_super=1', [result.insertId]);
    console.log('Administrador creado');
  } finally { rl.close(); if (stdin.isTTY && stdin.isRaw) stdin.setRawMode(false); if (db.isInitialized) await db.destroy(); }
}
run().catch(e => { console.error(e.message); process.exitCode = 1; });
