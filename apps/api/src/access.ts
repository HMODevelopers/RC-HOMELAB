import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { createHash } from 'node:crypto';
import { db } from './database';
import { EntityManager } from 'typeorm';

export const cookie = 'rc_session';
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export function origin(req: Request) {
  if (!['http://localhost:4200','http://127.0.0.1:4200'].includes(req.headers.origin || '') || req.headers['x-requested-with'] !== 'rc-homelab') throw new ForbiddenException('Solicitud no autorizada');
}
export async function session(req: Request) {
  const token = req.cookies?.[cookie];
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException();
  const rows = await db.query('SELECT u.id,u.username,s.public_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at > UTC_TIMESTAMP(3) AND u.active=1', [tokenHash(token)]);
  if (!rows.length) throw new UnauthorizedException();
  await db.query('UPDATE sessions SET last_activity_at=UTC_TIMESTAMP(3) WHERE id=?', [tokenHash(token)]);
  return rows[0] as {id:number; username:string; public_id:string};
}
export async function permissions(userId:number): Promise<{superadmin:boolean; permissions:string[]}> {
  const roles = await db.query('SELECT r.id,r.is_super FROM roles r JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=? AND r.active=1', [userId]);
  const superadmin = roles.some((r:{is_super:number})=>!!r.is_super);
  const rows = superadmin ? await db.query('SELECT code FROM permissions ORDER BY code') : await db.query('SELECT DISTINCT p.code FROM permissions p JOIN role_permissions rp ON rp.permission_code=p.code JOIN roles r ON r.id=rp.role_id JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=? AND r.active=1 ORDER BY p.code', [userId]);
  return {superadmin,permissions:rows.map((r:{code:string})=>r.code)};
}
export async function authorize(req:Request, permission:string) {
  const user = await session(req); const effective = await permissions(user.id);
  if (!effective.superadmin && !effective.permissions.includes(permission)) {
    await audit(user.id, 'access.denied', permission.split('.')[0], null, 'denied', req, {permission});
    throw new ForbiddenException('No tienes permiso para esta acción');
  }
  return {...user,...effective};
}
export async function audit(userId:number|null, event:string, module:string, resource:string|null, result:string, req:Request, details:Record<string,unknown>|null=null, manager:EntityManager=db.manager) {
  await manager.query('INSERT INTO audit_events(user_id,event,module,resource,result,ip,details,created_at) VALUES (?,?,?,?,?,?,?,UTC_TIMESTAMP(3))',[userId,event,module,resource,result,req.ip?.slice(0,45)||null,details ? JSON.stringify(details):null]);
}
