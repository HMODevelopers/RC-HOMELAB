import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export function hashPassword(password: string): string { const salt = randomBytes(16).toString('hex'); return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`; }
export function checkPassword(password: string, stored: string): boolean { const [salt, hex] = stored.split(':'); if (!salt || !/^[0-9a-f]{128}$/.test(hex || '')) return false; return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hex, 'hex')); }
