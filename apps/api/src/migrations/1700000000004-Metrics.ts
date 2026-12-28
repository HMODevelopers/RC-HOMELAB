import { MigrationInterface, QueryRunner } from 'typeorm';
export class Metrics1700000000004 implements MigrationInterface {
 async up(q:QueryRunner) {
  await q.query(`CREATE TABLE metric_sources (id VARCHAR(100) PRIMARY KEY, hostname VARCHAR(255) NOT NULL, kind ENUM('real','synthetic') NOT NULL, last_received_at DATETIME(3) NOT NULL) ENGINE=InnoDB`);
  await q.query(`CREATE TABLE metric_samples (id CHAR(36) PRIMARY KEY, source_id VARCHAR(100) NOT NULL, observed_at DATETIME(3) NOT NULL, received_at DATETIME(3) NOT NULL, status ENUM('ok','error') NOT NULL, error_message VARCHAR(255) NULL, cpu DOUBLE NULL, ram_used BIGINT UNSIGNED NULL, ram_total BIGINT UNSIGNED NULL, swap_used BIGINT UNSIGNED NULL, swap_total BIGINT UNSIGNED NULL, load1 DOUBLE NULL, load5 DOUBLE NULL, load15 DOUBLE NULL, uptime DOUBLE NULL, FOREIGN KEY(source_id) REFERENCES metric_sources(id), INDEX idx_metric_time(source_id,observed_at), INDEX idx_metric_retention(observed_at)) ENGINE=InnoDB`);
  await q.query(`CREATE TABLE dashboard_preferences (user_id INT UNSIGNED PRIMARY KEY, widgets TEXT NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB`);
  for(const action of ['read','export','preferences']) await q.query('INSERT INTO permissions(code,module,action) VALUES (?,?,?)',[`metrics.${action}`,'metrics',action]);
 }
 async down(){throw new Error('La migración de métricas requiere recuperación planificada');}
}
