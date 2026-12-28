import { MigrationInterface, QueryRunner } from 'typeorm';

/** Corrects the one development bootstrap recorded in MST before UTC writes were introduced. */
export class NormalizeBootstrapUtc1700000000001 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    const [{ count }] = await q.query("SELECT COUNT(*) AS count FROM users WHERE created_at = '2026-12-27 21:43:55.874'");
    if (Number(count) > 1) throw new Error('La fecha de bootstrap no identifica un registro único');
    if (Number(count) === 1) await q.query("UPDATE users SET created_at = DATE_ADD(created_at, INTERVAL 7 HOUR) WHERE created_at = '2026-12-27 21:43:55.874'");
  }
  async down(): Promise<void> { throw new Error('La corrección de fecha no admite reversión automática'); }
}
