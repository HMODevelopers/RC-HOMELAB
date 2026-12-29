import { MigrationInterface, QueryRunner } from 'typeorm';
export class Hardware1700000000005 implements MigrationInterface {
 async up(q: QueryRunner) {
  await q.query(`CREATE TABLE hardware_observations (sample_id CHAR(36) PRIMARY KEY, source_id VARCHAR(100) NOT NULL, observed_at DATETIME(3) NOT NULL, payload MEDIUMTEXT NOT NULL, FOREIGN KEY (sample_id) REFERENCES metric_samples(id) ON DELETE CASCADE, FOREIGN KEY (source_id) REFERENCES metric_sources(id), INDEX idx_hardware_source_time(source_id, observed_at)) ENGINE=InnoDB`);
  await q.query("INSERT INTO permissions(code,module,action) VALUES ('hardware.read','hardware','read')");
 }
 async down() { throw new Error('La migración de hardware requiere recuperación planificada'); }
}
