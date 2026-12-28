import { MigrationInterface, QueryRunner } from 'typeorm';
import { randomUUID } from 'node:crypto';
/** Replace legacy database UUIDs with random, non-derived identifiers. */
export class SessionPublicIds1700000000003 implements MigrationInterface {
  async up(q:QueryRunner):Promise<void> {
    const rows: {id:string}[]=await q.query('SELECT id FROM sessions');
    for(const row of rows) await q.query('UPDATE sessions SET public_id=? WHERE id=?',[randomUUID(),row.id]);
  }
  async down():Promise<void> {throw new Error('La rotación de identificadores no admite reversión automática');}
}
