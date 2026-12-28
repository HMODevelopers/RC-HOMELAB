import { Body, Controller, Get, Post, Put, Query, Req, Res, BadRequestException, UnauthorizedException, HttpCode } from '@nestjs/common';
import { IsString, IsIn, IsUUID, IsISO8601, IsOptional, IsNumber, Min, Max, Length, IsArray, ArrayUnique, ArrayMaxSize, Matches, IsInt } from 'class-validator';
import { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { db } from './database';
import { authorize, origin } from './access';

const widgets=['cpu','ram','swap','load','uptime','history'];
class SampleDto {
 @IsUUID() id!:string;
 @IsString() @Length(1,100) @Matches(/^[a-zA-Z0-9._-]+$/) source!:string;
 @IsString() @Length(1,255) hostname!:string;
 @IsIn(['real','synthetic']) kind!:string;
 @IsISO8601({strict:true}) observedAt!:string;
 @IsIn(['ok','error']) status!:string;
 @IsOptional() @IsString() @Length(1,255) error!:string;
 @IsOptional() @IsNumber() @Min(0) @Max(100) cpu!:number;
 @IsOptional() @IsInt() @Max(Number.MAX_SAFE_INTEGER) @Min(0) ramUsed!:number;
 @IsOptional() @IsInt() @Max(Number.MAX_SAFE_INTEGER) @Min(1) ramTotal!:number;
 @IsOptional() @IsInt() @Max(Number.MAX_SAFE_INTEGER) @Min(0) swapUsed!:number;
 @IsOptional() @IsInt() @Max(Number.MAX_SAFE_INTEGER) @Min(0) swapTotal!:number;
 @IsOptional() @IsNumber() @Min(0) load1!:number;
 @IsOptional() @IsNumber() @Min(0) load5!:number;
 @IsOptional() @IsNumber() @Min(0) load15!:number;
 @IsOptional() @IsNumber() @Min(0) uptime!:number;
}
class PreferencesDto { @IsArray() @ArrayUnique() @ArrayMaxSize(6) @IsIn(widgets,{each:true}) widgets!:string[]; }
const ranges:Record<string,number>={'1h':3600,'24h':86400,'7d':604800,'30d':2592000,'90d':7776000};
function seconds(range:string){if(!Object.hasOwn(ranges,range)) throw new BadRequestException('Intervalo no válido');return ranges[range];}
export let notifyMetrics=()=>{};
export function setMetricsNotifier(fn:()=>void){notifyMetrics=fn;}
export async function pruneMetrics(){await db.query('DELETE FROM metric_samples WHERE observed_at < UTC_TIMESTAMP(3) - INTERVAL 90 DAY');}
@Controller('metrics')
export class MetricsController {
 @Post('samples') @HttpCode(200) async ingest(@Req() req:Request,@Body() b:SampleDto) {
  const secret=process.env.METRICS_AGENT_KEY || ''; const supplied=(req.get('authorization')||'').replace(/^Bearer /,'');
  if(secret.length<32 || Buffer.byteLength(secret)!==Buffer.byteLength(supplied) || !timingSafeEqual(Buffer.from(secret),Buffer.from(supplied))) throw new UnauthorizedException();
  const observed=new Date(b.observedAt); const age=Date.now()-observed.getTime();
  if(!Number.isFinite(age)||age < -60000 || age > 90*86400000) throw new BadRequestException('Fecha fuera del intervalo permitido');
  const values=[b.cpu,b.ramUsed,b.ramTotal,b.swapUsed,b.swapTotal,b.load1,b.load5,b.load15,b.uptime];
  if(b.status==='ok' && (values.some(v=>v===undefined||v===null) || b.ramUsed>b.ramTotal || b.swapUsed>b.swapTotal)) throw new BadRequestException('Muestra incompleta');
  if(b.status==='error'&&!b.error) throw new BadRequestException('Falta el error');
  await db.transaction(async m=>{
   const existing=await m.query('SELECT hostname,kind FROM metric_sources WHERE id=? FOR UPDATE',[b.source]);
   if(existing.length && (existing[0].hostname!==b.hostname || existing[0].kind!==b.kind)) throw new BadRequestException('La identidad de la fuente no coincide');
   await m.query('INSERT INTO metric_sources(id,hostname,kind,last_received_at) VALUES (?,?,?,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE last_received_at=UTC_TIMESTAMP(3)',[b.source,b.hostname,b.kind]);
   await m.query('INSERT IGNORE INTO metric_samples(id,source_id,observed_at,received_at,status,error_message,cpu,ram_used,ram_total,swap_used,swap_total,load1,load5,load15,uptime) VALUES (?,?,?,UTC_TIMESTAMP(3),?,?,?,?,?,?,?,?,?,?,?)',[b.id,b.source,observed,b.status,b.error||null,...values.map(v=>v??null)]);
  }); notifyMetrics();return {accepted:true};
 }
 @Get('sources') async sources(@Req() req:Request){await authorize(req,'metrics.read');return db.query(`SELECT s.id,s.hostname,s.kind,s.last_received_at, m.observed_at,m.status,m.error_message,m.cpu,m.ram_used,m.ram_total,m.swap_used,m.swap_total,m.load1,m.load5,m.load15,m.uptime FROM metric_sources s LEFT JOIN metric_samples m ON m.id=(SELECT id FROM metric_samples WHERE source_id=s.id ORDER BY observed_at DESC,id DESC LIMIT 1) ORDER BY s.id`);}
 @Get('history') async history(@Req() req:Request,@Query('source') source:string,@Query('range') range='24h') {await authorize(req,'metrics.read'); const sec=seconds(range);if(!source||source.length>100)throw new BadRequestException();const bucket=sec<=3600?30:sec<=86400?300:sec<=604800?1800:sec<=2592000?7200:21600;
  return db.query(`SELECT FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(observed_at)/?)*?) AS time,AVG(cpu) AS cpu,AVG(100*ram_used/NULLIF(ram_total,0)) AS ram,AVG(100*swap_used/NULLIF(swap_total,0)) AS swap,AVG(load1) AS load1,COUNT(*) AS samples FROM metric_samples WHERE source_id=? AND status='ok' AND observed_at>=UTC_TIMESTAMP(3)-INTERVAL ? SECOND GROUP BY FLOOR(UNIX_TIMESTAMP(observed_at)/?) ORDER BY time`,[bucket,bucket,source,sec,bucket]);
 }
 @Get('preferences') async preferences(@Req() req:Request){const u=await authorize(req,'metrics.read');const rows=await db.query('SELECT widgets FROM dashboard_preferences WHERE user_id=?',[u.id]);return {widgets:rows.length?JSON.parse(rows[0].widgets):widgets};}
 @Put('preferences') async save(@Req() req:Request,@Body() b:PreferencesDto){origin(req);const u=await authorize(req,'metrics.preferences');await db.query('INSERT INTO dashboard_preferences(user_id,widgets) VALUES (?,?) ON DUPLICATE KEY UPDATE widgets=VALUES(widgets)',[u.id,JSON.stringify(b.widgets)]);return {widgets:b.widgets};}
 @Get('export') async export(@Req() req:Request,@Res() res:Response,@Query('source') source:string,@Query('range') range='24h',@Query('format') format='json') {await authorize(req,'metrics.export');const sec=seconds(range);if(!source||source.length>100||!['csv','json'].includes(format))throw new BadRequestException();const rows=await db.query('SELECT m.id,m.source_id,s.hostname,s.kind,m.observed_at,m.received_at,m.status,m.error_message,m.cpu,m.ram_used,m.ram_total,m.swap_used,m.swap_total,m.load1,m.load5,m.load15,m.uptime FROM metric_samples m JOIN metric_sources s ON s.id=m.source_id WHERE m.source_id=? AND m.observed_at>=UTC_TIMESTAMP(3)-INTERVAL ? SECOND ORDER BY m.observed_at,m.id',[source,sec]);res.setHeader('Content-Disposition',`attachment; filename="metricas.${format}"`);if(format==='json')return res.json(rows); const keys=['id','source_id','hostname','kind','observed_at','received_at','status','error_message','cpu','ram_used','ram_total','swap_used','swap_total','load1','load5','load15','uptime'];res.type('text/csv');return res.send(keys.join(',')+'\n'+rows.map((row:Record<string,unknown>)=>keys.map(k=>'"'+String(row[k] instanceof Date?(row[k] as Date).toISOString():row[k]??'').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g,'""')+'"').join(',')).join('\n')); }
}
