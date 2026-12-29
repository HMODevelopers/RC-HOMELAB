import 'reflect-metadata';
import { Body, Controller, Get, HttpCode, Module, Post, Req, Res, UnauthorizedException, ForbiddenException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';
import { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { json } from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import { AdminController } from './admin';
import { MetricsController, pruneMetrics } from './metrics';
import { setupMetricsSocket } from './metrics-socket';
import { AuditFailureInterceptor } from './audit-interceptor';
import { cookie, tokenHash, origin, session, permissions } from './access';
import { db } from './database';
import { checkPassword, hashPassword } from './password';

class LoginDto { @IsString() @Length(3,100) @Matches(/^[a-zA-Z0-9._-]+$/) username!: string; @IsString() @Length(1,128) password!: string; }
const dummyHash = hashPassword(randomBytes(32).toString('hex'));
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
    // Serializa la comprobación de contraseña con la desactivación y el cambio
    // de contraseña, que también bloquean la fila del usuario antes de revocar.
    await runner.startTransaction();
    const rows = await runner.query('SELECT id, username, password_hash FROM users WHERE username=? AND active=1 FOR UPDATE', [username]);
    const valid = checkPassword(body.password, rows[0]?.password_hash || dummyHash) && rows.length > 0;
    await runner.query('INSERT INTO login_attempts(username,success,created_at) VALUES (?,?,UTC_TIMESTAMP(3))', [username, valid]);
    if (!valid) {
      await runner.query("INSERT INTO audit_events(user_id,event,module,result,ip,created_at) VALUES (NULL,'login.failed','auth','failed',?,UTC_TIMESTAMP(3))", [req.ip?.slice(0,45)||null]);
      await runner.commitTransaction();
      throw new UnauthorizedException('Credenciales incorrectas');
    }
    const token = randomBytes(32).toString('hex');
    await runner.query('INSERT INTO sessions(id,user_id,public_id,expires_at,created_at,last_activity_at,ip,user_agent) VALUES (?,?,?,UTC_TIMESTAMP() + INTERVAL 12 HOUR,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3),?,?)', [tokenHash(token), rows[0].id,randomUUID(),req.ip?.slice(0,45)||null,(req.get('user-agent')||'').slice(0,255)]);
    await runner.query('UPDATE users SET last_login_at=UTC_TIMESTAMP(3) WHERE id=?',[rows[0].id]);
    await runner.query("INSERT INTO audit_events(user_id,event,module,result,ip,created_at) VALUES (?,'login','auth','success',?,UTC_TIMESTAMP(3))", [rows[0].id,req.ip?.slice(0,45)||null]);
    await runner.commitTransaction();
    res.cookie(cookie, token, { httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 12 * 60 * 60 * 1000 });
    return { username: rows[0].username };
    } finally { if (runner.isTransactionActive) await runner.rollbackTransaction(); await runner.query('SELECT RELEASE_LOCK(?)', [lock]); await runner.release(); }
  }
  @Get('session') async current(@Req() req: Request) { const user = await session(req); return { username: user.username, ...(await permissions(user.id)) }; }
  @Post('logout') @HttpCode(204) async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { origin(req); const user = await session(req); await db.transaction(async manager=>{await manager.query('DELETE FROM sessions WHERE id=?', [tokenHash(req.cookies[cookie])]); await manager.query("INSERT INTO audit_events(user_id,event,module,result,ip,created_at) VALUES (?,'logout','auth','success',?,UTC_TIMESTAMP(3))", [user.id,req.ip?.slice(0,45)||null]);}); res.clearCookie(cookie, { httpOnly: true, sameSite: 'strict', path: '/' }); }
}
@Module({ controllers: [AuthController, AdminController, MetricsController] }) class AppModule {}
async function main() { await db.initialize(); const app = await NestFactory.create(AppModule, { logger: ['error','warn'], bodyParser:false }); app.use(json({limit:'256kb'})); app.use(cookieParser()); app.useGlobalInterceptors(new AuditFailureInterceptor()); app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })); app.setGlobalPrefix('api/v1'); const spec = new DocumentBuilder().setTitle('RC Home Lab API').setVersion('1').build(); SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, spec)); setupMetricsSocket(app.getHttpServer()); await pruneMetrics(); setInterval(() => { void pruneMetrics().catch(() => console.error('Falló la retención de métricas')); }, 3600000).unref(); await app.listen(3000, '127.0.0.1'); console.log('API escuchando en http://127.0.0.1:3000'); }
main().catch(() => { console.error('No se pudo iniciar la API'); process.exitCode = 1; });
