import { db } from './database';
db.initialize().then(async () => { await db.runMigrations(); console.log('Migraciones aplicadas'); await db.destroy(); }).catch(() => { console.error('No se pudieron aplicar las migraciones'); process.exitCode = 1; });
