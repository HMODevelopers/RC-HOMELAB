import 'reflect-metadata';
import { Body, Controller, Get, HttpCode, Module, Post, Req, Res, UnauthorizedException, ForbiddenException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';
import { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './database';
import { checkPassword, hashPassword } from './password';

class LoginDto { @IsString() @Length(3,100) @Matches(/^[a-zA-Z0-9._-]+$/) username!: string; @IsString() @Length(1,128) password!: string; }
const cookie = 'rc_session';
const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const dummyHash = hashPassword(randomBytes(32).toString('hex'));
function origin(req: Request) { if (!['http://localhost:4200','http://127.0.0.1:4200'].includes(req.headers.origin || '') || req.headers['x-requested-with'] !== 'rc-homelab') throw new ForbiddenException('Solicitud no autorizada'); }
async function session(req: Request) { const token = req.cookies?.[cookie]; if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException(); const rows = await db.query('SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires_at > UTC_TIMESTAMP(3)', [tokenHash(token)]); if (!rows.length) throw new UnauthorizedException(); return rows[0]; }
@Controller('auth')
class AuthController {
  @Post('login') @HttpCode(200) async login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    origin(req); const username = body.username.toLowerCase();
    const runner = db.createQueryRunner(); await runner.connect(); const lock = 'login:' + tokenHash(username).slice(0,50);
    const [{ acquired }] = await runner.query('SELECT GET_LOCK(?, 5) AS acquired', [lock]);
    if (Number(acquired) !== 1) { await runner.release(); throw new ForbiddenException('Inténtalo de nuevo'); }
    try {
    const [{ count }] = await runner.query('SELECT COUNT(*) AS count FROM login_attempts WHERE username=? AND success=0 AND created_at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE AND id > COALESCE((SELECT MAX(id) FROM login_attempts WHERE username=? AND success=1),0)', [username, username]);
    if (Number(count) >= 5) throw new ForbiddenException('Demasiados intentos. Inténtalo de nuevo en 15 minutos.');
    const rows = await db.query('SELECT id, username, password_hash FROM users WHERE username=?', [username]);
    const valid = checkPassword(body.password, rows[0]?.password_hash || dummyHash) && rows.length > 0;
    await runner.query('INSERT INTO login_attempts(username,success,created_at) VALUES (?,?,UTC_TIMESTAMP(3))', [username, valid]);
    if (!valid) throw new UnauthorizedException('Credenciales incorrectas');
    const token = randomBytes(32).toString('hex');
    await db.query('INSERT INTO sessions(id,user_id,expires_at,created_at) VALUES (?,?,UTC_TIMESTAMP() + INTERVAL 12 HOUR,UTC_TIMESTAMP(3))', [tokenHash(token), rows[0].id]);
    await db.query('INSERT INTO audit_events(user_id,event,created_at) VALUES (?,?,UTC_TIMESTAMP(3))', [rows[0].id, 'login']);
    res.cookie(cookie, token, { httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 12 * 60 * 60 * 1000 });
    return { username: rows[0].username };
    } finally { await runner.query('SELECT RELEASE_LOCK(?)', [lock]); await runner.release(); }
  }
  @Get('session') async current(@Req() req: Request) { const user = await session(req); return { username: user.username }; }
  @Post('logout') @HttpCode(204) async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { origin(req); const user = await session(req); await db.query('DELETE FROM sessions WHERE id=?', [tokenHash(req.cookies[cookie])]); await db.query('INSERT INTO audit_events(user_id,event,created_at) VALUES (?,?,UTC_TIMESTAMP(3))', [user.id, 'logout']); res.clearCookie(cookie, { httpOnly: true, sameSite: 'strict', path: '/' }); }
}
@Module({ controllers: [AuthController] }) class AppModule {}
async function main() { await db.initialize(); const app = await NestFactory.create(AppModule, { logger: ['error','warn'] }); app.use(cookieParser()); app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })); app.setGlobalPrefix('api/v1'); const spec = new DocumentBuilder().setTitle('RC Home Lab API').setVersion('1').build(); SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, spec)); await app.listen(3000, '127.0.0.1'); console.log('API escuchando en http://127.0.0.1:3000'); }
main().catch(() => { console.error('No se pudo iniciar la API'); process.exitCode = 1; });
