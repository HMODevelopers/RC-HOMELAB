import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { EntityManager } from 'typeorm';
import { preserveAdmin } from './admin';

test('protege al último superadministrador activo', async()=>{
 const em={query:async (sql:string)=>sql.startsWith('SELECT u.id')?[{id:1}]:sql.startsWith('SELECT COUNT')?[{n:1}]:[]} as unknown as EntityManager;
 await assert.rejects(preserveAdmin(em,1,false,[]),/superadministrador activo/);
});
