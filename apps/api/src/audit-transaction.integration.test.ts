import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomBytes } from 'node:crypto';
import { Request } from 'express';
import { db } from './database';
import { audit } from './access';

test('un fallo al auditar revierte la operación administrativa',async()=>{
 await db.initialize();
 const name='audit_test_'+randomBytes(8).toString('hex');
 try {
  const [user]=await db.query('SELECT id FROM users WHERE id=4294967295');
  assert.equal(user,undefined,'El ID reservado para probar el fallo ya está en uso');
  await assert.rejects(db.transaction(async manager=>{
   const result=await manager.query("INSERT INTO secret_records(name,description,ciphertext,created_at,updated_at) VALUES (?, 'sintético', 'valor sintético cifrado', UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",[name]);
   await audit(4294967295,'secret.create','secrets',String(result.insertId),'success',{ip:'127.0.0.1'} as Request,null,manager);
  }));
  const [row]=await db.query('SELECT COUNT(*) AS n FROM secret_records WHERE name=?',[name]);assert.equal(Number(row.n),0);
 } finally {await db.destroy();}
});
