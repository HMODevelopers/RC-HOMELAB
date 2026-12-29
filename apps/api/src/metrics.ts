import { Body, Controller, Get, Post, Put, Query, Req, Res, BadRequestException, UnauthorizedException, HttpCode } from '@nestjs/common';
import { IsString, IsIn, IsUUID, IsISO8601, IsOptional, IsNumber, Min, Max, Length, IsArray, ArrayUnique, ArrayMaxSize, Matches, IsInt, IsObject } from 'class-validator';
import { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { db } from './database';
import { authorize, origin } from './access';
import { hardwareChanges } from './hardware-changes';

const widgets=['cpu','ram','swap','load','uptime','history','temperature','storage','diskHealth'];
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
 @IsOptional() @IsObject() hardware?:Record<string,unknown>;
}
class PreferencesDto { @IsArray() @ArrayUnique() @ArrayMaxSize(9) @IsIn(widgets,{each:true}) widgets!:string[]; }
const ranges:Record<string,number>={'1h':3600,'24h':86400,'7d':604800,'30d':2592000,'90d':7776000};
function seconds(range:string){if(!Object.hasOwn(ranges,range)) throw new BadRequestException('Intervalo no válido');return ranges[range];}
function validateHardware(value:Record<string,unknown>) {
 const keys=['cpuModel','sensors','disks','mounts','lvm','diskIo','network','processes','processCount','errors'];
 if(Object.keys(value).some(k=>!keys.includes(k))) throw new BadRequestException('Campo de hardware desconocido');
 if(Buffer.byteLength(JSON.stringify(value),'utf8')>180000) throw new BadRequestException('Observación demasiado grande');
 for(const key of ['sensors','disks','mounts','diskIo','network','processes']) if(value[key]!==undefined && !Array.isArray(value[key])) throw new BadRequestException('Lista de hardware no válida');
 function visit(v:unknown,depth:number):void {
  if(depth>12) throw new BadRequestException('Observación demasiado profunda');
  if(v===null || typeof v==='boolean') return;
  if(typeof v==='number') {if(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER) throw new BadRequestException('Número no válido');return;}
  if(typeof v==='string') {if(v.length>1024) throw new BadRequestException('Texto demasiado largo');return;}
  if(Array.isArray(v)) {if(v.length>512) throw new BadRequestException('Lista demasiado larga');for(const item of v)visit(item,depth+1);return;}
  if(typeof v==='object') {const entries=Object.entries(v as object);if(entries.length>100) throw new BadRequestException('Objeto demasiado grande');for(const [k,item] of entries) {if(k.length>128 || ['__proto__','constructor','prototype'].includes(k)) throw new BadRequestException('Clave no válida');visit(item,depth+1);}return;}
  throw new BadRequestException('Tipo no válido');
 }
 visit(value,0);
 const object=(v:unknown):v is Record<string,any> => !!v && typeof v==='object' && !Array.isArray(v);
 const numeric=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER)=>v==null || (typeof v==='number' && Number.isFinite(v) && v>=min && v<=max);
 const text=(v:unknown)=>v==null || (typeof v==='string' && v.length<=255);
 if(!numeric(value.processCount) || !text(value.cpuModel) || (value.errors!==undefined && !object(value.errors)) || (value.lvm!==undefined && !object(value.lvm))) throw new BadRequestException('Metadatos de hardware no válidos');
 if(value.errors && Object.values(value.errors as object).some(v=>!text(v)))throw new BadRequestException('Errores no válidos');
 if(value.lvm && ['pvs','vgs','lvs'].some(k=>{const rows=(value.lvm as any)[k];return rows!=null&&(!Array.isArray(rows)||rows.some((r:any)=>!object(r)));}))throw new BadRequestException('LVM no válido');
 for(const x of (value.sensors||[]) as any[]) if(!object(x)||typeof x.chip!=='string'||typeof x.label!=='string'||!text(x.chip)||!text(x.label)||!numeric(x.celsius,-40,150)||x.celsius==null)throw new BadRequestException('Sensor no válido');
 for(const x of (value.network||[]) as any[]) if(!object(x)||typeof x.name!=='string'||!text(x.name)||!text(x.state)||!['speedMbps','rxBytes','txBytes','rxPerSecond','txPerSecond'].every(k=>numeric(x[k])))throw new BadRequestException('Interfaz no válida');
 for(const x of (value.diskIo||[]) as any[]) if(!object(x)||typeof x.name!=='string'||!text(x.name)||!['readBytes','writeBytes','readPerSecond','writePerSecond'].every(k=>numeric(x[k])))throw new BadRequestException('Actividad de disco no válida');
 for(const x of (value.processes||[]) as any[]) if(!object(x)||!Number.isSafeInteger(x.pid)||x.pid<1||!text(x.name)||!text(x.state)||!numeric(x.cpuPercent)||!numeric(x.memoryBytes))throw new BadRequestException('Proceso no válido');
 for(const x of (value.mounts||[]) as any[]) if(!object(x)||!text(x.target)||!text(x.source)||!text(x.fstype)||!['size','used','avail'].every(k=>numeric(x[k])))throw new BadRequestException('Montaje no válido');
 const validateDisks=(disks:any[],depth=0):void=>{if(depth>5)throw new BadRequestException('Topología demasiado profunda');for(const x of disks){
  if(!object(x)||!text(x.name)||!text(x.path)||!text(x.type)||!text(x.model)||!numeric(x.size)||(x.smart!=null&&!object(x.smart))||(x.children!=null&&!Array.isArray(x.children))||(x.mountpoints!=null&&(!Array.isArray(x.mountpoints)||!x.mountpoints.every(text))))throw new BadRequestException('Disco no válido');
  if(x.children)validateDisks(x.children,depth+1);
  if(x.smart){const sm=x.smart;if((sm.passed!=null&&typeof sm.passed!=='boolean')||!numeric(sm.temperature,-40,150)||!numeric(sm.powerOnHours)||!numeric(sm.exitStatus,0,255)||!text(sm.error)||!text(sm.observedAt)||(sm.attributes!=null&&!Array.isArray(sm.attributes))||(sm.nvme!=null&&!object(sm.nvme))||(sm.messages!=null&&(!Array.isArray(sm.messages)||!sm.messages.every(text))))throw new BadRequestException('SMART no válido');
   if(sm.attributes && sm.attributes.some((a:any)=>!object(a)||!numeric(a.id,0,255)||!text(a.name)||!numeric(a.value)||!numeric(a.threshold)||!numeric(a.raw)||!text(a.whenFailed)))throw new BadRequestException('Atributo SMART no válido');
   if(sm.nvme && Object.values(sm.nvme).some(v=>!numeric(v)))throw new BadRequestException('Indicador NVMe no válido');
  }
 }};
 validateDisks((value.disks||[]) as any[]);
}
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
  if(b.hardware) validateHardware(b.hardware);
  const values=[b.cpu,b.ramUsed,b.ramTotal,b.swapUsed,b.swapTotal,b.load1,b.load5,b.load15,b.uptime];
  if(b.status==='ok' && (values.some(v=>v===undefined||v===null) || b.ramUsed>b.ramTotal || b.swapUsed>b.swapTotal)) throw new BadRequestException('Muestra incompleta');
  if(b.status==='error'&&!b.error) throw new BadRequestException('Falta el error');
  await db.transaction(async m=>{
   const existing=await m.query('SELECT hostname,kind FROM metric_sources WHERE id=? FOR UPDATE',[b.source]);
   if(existing.length && (existing[0].hostname!==b.hostname || existing[0].kind!==b.kind)) throw new BadRequestException('La identidad de la fuente no coincide');
   await m.query('INSERT INTO metric_sources(id,hostname,kind,last_received_at) VALUES (?,?,?,UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE last_received_at=UTC_TIMESTAMP(3)',[b.source,b.hostname,b.kind]);
   await m.query('INSERT IGNORE INTO metric_samples(id,source_id,observed_at,received_at,status,error_message,cpu,ram_used,ram_total,swap_used,swap_total,load1,load5,load15,uptime) VALUES (?,?,?,UTC_TIMESTAMP(3),?,?,?,?,?,?,?,?,?,?,?)',[b.id,b.source,observed,b.status,b.error||null,...values.map(v=>v??null)]);
   if(b.hardware) { const rows=await m.query('SELECT source_id,observed_at FROM metric_samples WHERE id=?',[b.id]); if(rows[0]?.source_id!==b.source || new Date(rows[0].observed_at).getTime()!==observed.getTime()) throw new BadRequestException('Identidad de muestra incompatible'); await m.query('INSERT IGNORE INTO hardware_observations(sample_id,source_id,observed_at,payload) VALUES (?,?,?,?)',[b.id,b.source,observed,JSON.stringify(b.hardware)]);
    // Recalcula la muestra y su sucesora si llega una observación fuera de orden.
    const next=await m.query('SELECT sample_id FROM hardware_observations WHERE source_id=? AND (observed_at>? OR (observed_at=? AND sample_id>?)) ORDER BY observed_at,sample_id LIMIT 1',[b.source,observed,observed,b.id]);
    for(const id of [b.id,...next.map((r:any)=>r.sample_id)]){
     const current=(await m.query('SELECT sample_id,source_id,observed_at,payload FROM hardware_observations WHERE sample_id=?',[id]))[0];
     const prev=(await m.query('SELECT payload FROM hardware_observations WHERE source_id=? AND (observed_at<? OR (observed_at=? AND sample_id<?)) ORDER BY observed_at DESC,sample_id DESC LIMIT 1',[b.source,current.observed_at,current.observed_at,id]))[0];
     const changes=prev?hardwareChanges(JSON.parse(prev.payload),JSON.parse(current.payload)):[];
     if(changes.length)await m.query('INSERT INTO hardware_changes(sample_id,source_id,observed_at,changes) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE changes=VALUES(changes)',[id,b.source,current.observed_at,JSON.stringify(changes)]);
     else await m.query('DELETE FROM hardware_changes WHERE sample_id=?',[id]);
    }
   }
  }); notifyMetrics();return {accepted:true};
 }
 @Get('sources') async sources(@Req() req:Request){await authorize(req,'metrics.read');return db.query(`SELECT s.id,s.hostname,s.kind,s.last_received_at, m.observed_at,m.status,m.error_message,m.cpu,m.ram_used,m.ram_total,m.swap_used,m.swap_total,m.load1,m.load5,m.load15,m.uptime FROM metric_sources s LEFT JOIN metric_samples m ON m.id=(SELECT id FROM metric_samples WHERE source_id=s.id ORDER BY observed_at DESC,id DESC LIMIT 1) ORDER BY s.id`);}
 @Get('history') async history(@Req() req:Request,@Query('source') source:string,@Query('range') range='24h') {await authorize(req,'metrics.read'); const sec=seconds(range);if(!source||source.length>100)throw new BadRequestException();const bucket=sec<=3600?30:sec<=86400?300:sec<=604800?1800:sec<=2592000?7200:21600;
  return db.query(`SELECT FROM_UNIXTIME(FLOOR(UNIX_TIMESTAMP(observed_at)/?)*?) AS time,AVG(cpu) AS cpu,AVG(100*ram_used/NULLIF(ram_total,0)) AS ram,AVG(100*swap_used/NULLIF(swap_total,0)) AS swap,AVG(load1) AS load1,COUNT(*) AS samples FROM metric_samples WHERE source_id=? AND status='ok' AND observed_at>=UTC_TIMESTAMP(3)-INTERVAL ? SECOND GROUP BY FLOOR(UNIX_TIMESTAMP(observed_at)/?) ORDER BY time`,[bucket,bucket,source,sec,bucket]);
 }
 @Get('preferences') async preferences(@Req() req:Request){const u=await authorize(req,'metrics.read');const rows=await db.query('SELECT widgets FROM dashboard_preferences WHERE user_id=?',[u.id]);return {widgets:rows.length?JSON.parse(rows[0].widgets):widgets};}
 @Put('preferences') async save(@Req() req:Request,@Body() b:PreferencesDto){origin(req);const u=await authorize(req,'metrics.preferences');await db.query('INSERT INTO dashboard_preferences(user_id,widgets) VALUES (?,?) ON DUPLICATE KEY UPDATE widgets=VALUES(widgets)',[u.id,JSON.stringify(b.widgets)]);return {widgets:b.widgets};}
 @Get('hardware') async hardware(@Req() req:Request,@Query('source') source:string){
  await authorize(req,'hardware.read'); if(!source||source.length>100)throw new BadRequestException();
  const rows=await db.query(`SELECT h.observed_at,m.received_at,s.id AS source,s.hostname,s.kind,h.payload FROM hardware_observations h JOIN metric_samples m ON m.id=h.sample_id JOIN metric_sources s ON s.id=h.source_id WHERE h.source_id=? ORDER BY h.observed_at DESC,h.sample_id DESC LIMIT 2`,[source]);
  return rows.map((r:Record<string,unknown>)=>({...r,payload:JSON.parse(r.payload as string)}));
 }
 @Get('hardware/changes') async hardwareChangesList(@Req() req:Request,@Query('source') source:string){await authorize(req,'hardware.read');if(!source||source.length>100)throw new BadRequestException();const rows=await db.query('SELECT observed_at,changes FROM hardware_changes WHERE source_id=? ORDER BY observed_at DESC LIMIT 100',[source]);return rows.map((r:Record<string,unknown>)=>({observedAt:r.observed_at,changes:JSON.parse(r.changes as string)}));}
 @Get('hardware/history') async hardwareHistory(@Req() req:Request,@Query('source') source:string,@Query('range') range='24h'){
  await authorize(req,'hardware.read');const sec=seconds(range);if(!source||source.length>100)throw new BadRequestException();
  const bucket=Math.max(30,Math.ceil(sec/240));
  const rows=await db.query(`SELECT h.observed_at,h.payload FROM hardware_observations h JOIN (SELECT MAX(observed_at) AS t FROM hardware_observations WHERE source_id=? AND observed_at>=UTC_TIMESTAMP(3)-INTERVAL ? SECOND GROUP BY FLOOR(UNIX_TIMESTAMP(observed_at)/?)) b ON h.observed_at=b.t WHERE h.source_id=? ORDER BY h.observed_at LIMIT 300`,[source,sec,bucket,source]);
  return rows.map((r:Record<string,unknown>)=>{const p=JSON.parse(r.payload as string);return {observedAt:r.observed_at,sensors:p.sensors||[],network:p.network||[],diskIo:p.diskIo||[]};});
 }
 @Get('export') async export(@Req() req:Request,@Res() res:Response,@Query('source') source:string,@Query('range') range='24h',@Query('format') format='json') {await authorize(req,'metrics.export');const sec=seconds(range);if(!source||source.length>100||!['csv','json'].includes(format))throw new BadRequestException();const rows=await db.query('SELECT m.id,m.source_id,s.hostname,s.kind,m.observed_at,m.received_at,m.status,m.error_message,m.cpu,m.ram_used,m.ram_total,m.swap_used,m.swap_total,m.load1,m.load5,m.load15,m.uptime FROM metric_samples m JOIN metric_sources s ON s.id=m.source_id WHERE m.source_id=? AND m.observed_at>=UTC_TIMESTAMP(3)-INTERVAL ? SECOND ORDER BY m.observed_at,m.id',[source,sec]);res.setHeader('Content-Disposition',`attachment; filename="metricas.${format}"`);if(format==='json')return res.json(rows); const keys=['id','source_id','hostname','kind','observed_at','received_at','status','error_message','cpu','ram_used','ram_total','swap_used','swap_total','load1','load5','load15','uptime'];res.type('text/csv');return res.send(keys.join(',')+'\n'+rows.map((row:Record<string,unknown>)=>keys.map(k=>'"'+String(row[k] instanceof Date?(row[k] as Date).toISOString():row[k]??'').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g,'""')+'"').join(',')).join('\n')); }
}
