import { MigrationInterface, QueryRunner } from 'typeorm';
export class HardwareChanges1700000000006 implements MigrationInterface {
 async up(q:QueryRunner){await q.query(`CREATE TABLE hardware_changes (sample_id CHAR(36) PRIMARY KEY, source_id VARCHAR(100) NOT NULL, observed_at DATETIME(3) NOT NULL, changes TEXT NOT NULL, FOREIGN KEY (sample_id) REFERENCES hardware_observations(sample_id) ON DELETE CASCADE, INDEX idx_changes_source_time(source_id,observed_at)) ENGINE=InnoDB`);}
 async down(){throw new Error('La migración de cambios requiere recuperación planificada');}
}
