import { MigrationInterface, QueryRunner } from 'typeorm';
export class Administration1700000000002 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query('ALTER TABLE users ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE, ADD COLUMN last_login_at DATETIME(3) NULL');
    await q.query('ALTER TABLE sessions ADD COLUMN public_id CHAR(36) NULL, ADD COLUMN last_activity_at DATETIME(3) NULL, ADD COLUMN ip VARCHAR(45) NULL, ADD COLUMN user_agent VARCHAR(255) NULL');
    await q.query('UPDATE sessions SET public_id=UUID(), last_activity_at=created_at');
    await q.query('ALTER TABLE sessions MODIFY public_id CHAR(36) NOT NULL, ADD UNIQUE KEY uq_sessions_public_id (public_id)');
    await q.query('ALTER TABLE audit_events ADD COLUMN module VARCHAR(60) NOT NULL DEFAULT \'auth\', ADD COLUMN resource VARCHAR(255) NULL, ADD COLUMN result VARCHAR(20) NOT NULL DEFAULT \'success\', ADD COLUMN ip VARCHAR(45) NULL, ADD COLUMN details TEXT NULL');
    await q.query('CREATE TABLE roles (id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, description VARCHAR(255) NOT NULL DEFAULT \'\', active BOOLEAN NOT NULL DEFAULT TRUE, is_super BOOLEAN NOT NULL DEFAULT FALSE, created_at DATETIME(3) NOT NULL) ENGINE=InnoDB');
    await q.query('CREATE TABLE permissions (code VARCHAR(80) NOT NULL PRIMARY KEY, module VARCHAR(40) NOT NULL, action VARCHAR(40) NOT NULL) ENGINE=InnoDB');
    await q.query('CREATE TABLE role_permissions (role_id INT UNSIGNED NOT NULL, permission_code VARCHAR(80) NOT NULL, PRIMARY KEY(role_id,permission_code), FOREIGN KEY(role_id) REFERENCES roles(id) ON DELETE CASCADE, FOREIGN KEY(permission_code) REFERENCES permissions(code)) ENGINE=InnoDB');
    await q.query('CREATE TABLE user_roles (user_id INT UNSIGNED NOT NULL, role_id INT UNSIGNED NOT NULL, PRIMARY KEY(user_id,role_id), FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(role_id) REFERENCES roles(id)) ENGINE=InnoDB');
    await q.query('CREATE TABLE secret_records (id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, description VARCHAR(255) NOT NULL DEFAULT \'\', ciphertext TEXT NOT NULL, created_at DATETIME(3) NOT NULL, updated_at DATETIME(3) NOT NULL) ENGINE=InnoDB');
    await q.query("INSERT INTO roles(name,description,active,is_super,created_at) VALUES ('Superadministrador','Acceso completo protegido',1,1,UTC_TIMESTAMP(3))");
    await q.query('INSERT INTO user_roles(user_id,role_id) SELECT id, (SELECT id FROM roles WHERE is_super=1) FROM users WHERE id=(SELECT first_id FROM (SELECT MIN(id) AS first_id FROM users) AS existing_users)');
    for (const [module, actions] of Object.entries({users:['read','create','edit'],roles:['read','create','edit'],sessions:['read','revoke'],audit:['read'],secrets:['read','create','edit','delete']})) {
      for (const action of actions) await q.query('INSERT INTO permissions(code,module,action) VALUES (?,?,?)', [`${module}.${action}`,module,action]);
    }
  }
  async down(): Promise<void> { throw new Error('La migración B02 requiere recuperación planificada; no se revierte automáticamente'); }
}
