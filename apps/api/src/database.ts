import 'reflect-metadata';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { Initial1700000000000 } from './migrations/1700000000000-Initial';
import { NormalizeBootstrapUtc1700000000001 } from './migrations/1700000000001-NormalizeBootstrapUtc';
import { SessionPublicIds1700000000003 } from './migrations/1700000000003-SessionPublicIds';
import { Administration1700000000002 } from './migrations/1700000000002-Administration';
import { Metrics1700000000004 } from './migrations/1700000000004-Metrics';
import { User, Session, LoginAttempt, AuditEvent, MetricSource, MetricSample, DashboardPreference } from './entities';

config({ path: resolve(__dirname, '../../../.env') });
if (process.env.DB_HOST !== '192.168.1.12' || process.env.DB_NAME !== 'rc_homelab_dev') throw new Error('Destino de base de datos no autorizado');
export const db = new DataSource({ type: 'mariadb', timezone: 'Z', host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), username: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, synchronize: false, logging: false, entities: [User, Session, LoginAttempt, AuditEvent, MetricSource, MetricSample, DashboardPreference], migrations: [Initial1700000000000, NormalizeBootstrapUtc1700000000001, Administration1700000000002, SessionPublicIds1700000000003, Metrics1700000000004] });
