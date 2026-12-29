import { ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, ElementRef, ViewChild } from '@angular/core';
import { DatePipe, DecimalPipe, KeyValuePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideCpu, LucideHardDrive, LucideRefreshCw } from '@lucide/angular';
import type { ECharts } from 'echarts/core';

@Component({selector:'app-hardware',imports:[DatePipe,DecimalPipe,KeyValuePipe,FormsModule,LucideCpu,LucideHardDrive,LucideRefreshCw],templateUrl:'./hardware.html',styleUrl:'./hardware.css'})
export class Hardware implements OnInit,OnChanges,OnDestroy {
 @Input() section='hardware';
 @ViewChild('chart') set chartElement(element:ElementRef<HTMLDivElement>|undefined){this.chart?.dispose();this.chart=undefined;this.resize?.disconnect();if(element)void this.initChart(element.nativeElement);}
 sources:any[]=[]; selected=''; current:any; previous:any; history:any[]=[]; events:any[]=[]; filter=''; loading=true; error=''; range='1h'; private chart?:ECharts; private resize?:ResizeObserver; private timer?:ReturnType<typeof setInterval>; private destroyed=false;
 constructor(private changes:ChangeDetectorRef){}
 async ngOnInit(){await this.refresh();this.timer=setInterval(()=>void this.refresh(),30000);}
 ngOnChanges(){this.filter='';this.changes.markForCheck();}
 get data(){return this.current?.payload||{};}
 get visibleErrors():string[]{const errors=this.data.errors||{},messages:string[]=[];if(errors.collector)messages.push('No se pudo completar la recopilación de hardware.');if(this.section==='hardware'&&errors.cpu)messages.push('No se pudo consultar el procesador.');if(['hardware','almacenamiento'].includes(this.section)&&errors.lsblk)messages.push('No se pudo consultar el inventario de discos y particiones.');if(this.section==='almacenamiento'&&errors.findmnt)messages.push('No se pudieron consultar los sistemas de archivos montados.');if(this.section==='almacenamiento'&&['pvs','vgs','lvs'].some(k=>errors[k]))messages.push('No se pudo consultar toda la información de volúmenes. Verifica el acceso autorizado al almacenamiento.');return messages;}
 lvmLabel(input:string|number|symbol){const key=String(input);return ({pv_name:'Dispositivo',pv_uuid:'Identificador',pv_size:'Capacidad',pv_free:'Sin asignar',vg_name:'Grupo de volúmenes',vg_uuid:'Identificador',vg_size:'Capacidad total',vg_free:'Espacio disponible',lv_name:'Volumen lógico',lv_uuid:'Identificador',lv_path:'Ruta',lv_size:'Capacidad',lv_attr:'Atributos'} as Record<string,string>)[key]||key;}
 lvmValue(input:string|number|symbol,value:unknown){const key=String(input);return ['pv_size','pv_free','vg_size','vg_free','lv_size'].includes(key)?this.bytes(value):(value==null||String(value).trim()===''?'No disponible':String(value));}
 smartFlags(s:any):string[]{const code=Number(s?.exitStatus);if(!Number.isInteger(code)||code<0||code>255)return [];const flags:[number,string][]=[[1,'Error en los argumentos de consulta'],[2,'No se pudo abrir el dispositivo'],[4,'Falló una operación de consulta SMART'],[8,'SMART indica un fallo del disco'],[16,'Un atributo crítico está por debajo de su umbral'],[32,'Un atributo estuvo por debajo de su umbral'],[64,'El registro de errores contiene entradas'],[128,'El registro de autopruebas contiene fallos']];return flags.filter(([bit])=>(code&bit)!==0).map(([,label])=>label);}
 smartLabel(id:number,name:string){return ({5:'Sectores reasignados',187:'Errores incorregibles reportados',188:'Tiempos de espera de comandos',196:'Eventos de reasignación',197:'Sectores pendientes',198:'Sectores no corregibles',199:'Errores de comunicación CRC'} as Record<number,string>)[id]||name;}
 nvmeLabel(key:string|number|symbol){return ({critical_warning:'Advertencias críticas',media_errors:'Errores de lectura o escritura',num_err_log_entries:'Entradas en el registro de errores',percentage_used:'Vida útil consumida (%)',available_spare:'Reserva disponible (%)',available_spare_threshold:'Umbral de reserva (%)'} as Record<string,string>)[String(key)]||String(key);}
 smartError(error:string){if(error==='herramienta no instalada')return 'La herramienta para consultar la salud del disco no está instalada.';return 'No se pudo consultar la salud del disco. Verifica la herramienta y el acceso autorizado.';}

 get stale(){return !this.current?.observed_at || Date.now()-new Date(this.current.observed_at).getTime()>90000;}
 get sectionLabel(){return ({hardware:'Hardware',almacenamiento:'Almacenamiento',red:'Red del host',procesos:'Procesos'} as Record<string,string>)[this.section]||'Hardware';}
 async refresh(){try{
  const response=await fetch('/api/v1/metrics/sources',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();this.sources=await response.json();
  if(!this.sources.some(s=>s.id===this.selected))this.selected=this.sources[0]?.id||'';
  if(this.selected){const source=this.selected;const [r,h,e]=await Promise.all([fetch('/api/v1/metrics/hardware?source='+encodeURIComponent(source),{signal:AbortSignal.timeout(10000)}),fetch('/api/v1/metrics/hardware/history?source='+encodeURIComponent(source)+'&range='+this.range,{signal:AbortSignal.timeout(10000)}),fetch('/api/v1/metrics/hardware/changes?source='+encodeURIComponent(source),{signal:AbortSignal.timeout(10000)})]);if(!r.ok||!h.ok||!e.ok)throw Error();const rows=await r.json(), history=await h.json(),events=await e.json();if(source!==this.selected)return;this.current=rows[0];this.previous=rows[1];this.history=history;this.events=events;this.draw();}else{this.current=undefined;this.history=[];}
  this.error='';
 }catch{this.error='No se pudieron cargar las observaciones. Comprueba tus permisos y la conexión.';}finally{this.loading=false;this.changes.markForCheck();}}
 async selectSource(){this.current=undefined;this.previous=undefined;this.history=[];await this.refresh();}
 async changeRange(){await this.refresh();}
 matches(item:any){return !this.filter||JSON.stringify(item).toLowerCase().includes(this.filter.toLowerCase());}
 get disks():any[]{return (this.data.disks||[]).filter((d:any)=>d.type==='disk');}
 get changesDetected():string[]{
  if(!this.previous)return [];const old=this.previous.payload||{},now=this.data,changes:string[]=[];
  if(!old.errors?.findmnt&&!now.errors?.findmnt&&Array.isArray(old.mounts)&&Array.isArray(now.mounts)){
   const a=new Map<string,string>(old.mounts.map((x:any)=>[x.target,x.source]));const b=new Map<string,string>(now.mounts.map((x:any)=>[x.target,x.source]));
   for(const [target,source] of a)if(!b.has(target))changes.push('Montaje ausente: '+target);else if(b.get(target)!==source)changes.push('Origen de montaje cambiado: '+target);
   for(const target of b.keys())if(!a.has(target))changes.push('Nuevo montaje: '+target);
  }
  if(!old.errors?.lsblk&&!now.errors?.lsblk&&Array.isArray(old.disks)&&Array.isArray(now.disks)){
   const before=new Map<string,any>(old.disks.filter((x:any)=>x.type==='disk').map((x:any)=>[x.path,x]));
   for(const disk of now.disks.filter((x:any)=>x.type==='disk')){const prev=before.get(disk.path);if(prev){if(this.smartSignature(prev.smart)!==this.smartSignature(disk.smart))changes.push('Indicadores SMART cambiaron: '+disk.path);before.delete(disk.path);}else changes.push('Disco detectado: '+disk.path);}
   for(const path of before.keys())changes.push('Disco ausente: '+path);
  }return changes;
 }
 smartSignature(s:any){return JSON.stringify([s?.passed,s?.exitStatus,s?.attributes,s?.nvme,s?.error]);}
 health(s:any){if(!s)return 'No disponible';if(s.passed===false)return 'Falló';if((s.exitStatus & 0xf8)||s.attributes?.some((a:any)=>([5,187,188,196,197,198,199].includes(a.id)&&Number(a.raw)>0)||(a.threshold>0 && a.value!=null && a.value<=a.threshold)||(a.whenFailed && a.whenFailed!=='-'))||Number(s.nvme?.critical_warning||0)>0 || Number(s.nvme?.media_errors||0)>0 || Number(s.nvme?.percentage_used||0)>=100 || (s.nvme?.available_spare!=null && s.nvme?.available_spare_threshold!=null && s.nvme.available_spare<s.nvme.available_spare_threshold))return 'Revisar';if(s.error||s.passed==null)return 'No disponible';return 'Sin indicadores críticos';}
 bytes(value:any){const n=Number(value);return value==null||(typeof value==='string'&&!value.trim())||!Number.isFinite(n)||n<0?'No disponible':(n/1073741824).toLocaleString('es-MX',{maximumFractionDigits:1})+' GiB';}
 speed(value:any){return value==null?'No disponible':(Number(value)/1024).toLocaleString('es-MX',{maximumFractionDigits:1})+' KiB/s';}
 get devices():any[]{const rows:any[]=[];const visit=(nodes:any[],depth:number)=>{for(const node of nodes||[]){rows.push({...node,depth});visit(node.children,depth+1);}};visit(this.data.disks||[],0);return rows;}
 vgPercent(v:any){if(v.vg_size==null||v.vg_free==null||String(v.vg_size).trim()===''||String(v.vg_free).trim()==='')return null;const size=Number(v.vg_size),free=Number(v.vg_free);return size>0&&Number.isFinite(free)&&free>=0&&free<=size?(size-free)/size*100:null;}
 percent(m:any){if(m.size==null||m.used==null||String(m.size).trim()===''||String(m.used).trim()==='')return null;const total=Number(m.size),used=Number(m.used);return total>0&&Number.isFinite(used)&&used>=0&&used<=total?100*used/total:null;}
 chartData(key:string,name:string,field:string){const seconds:Record<string,number>={'1h':3600,'24h':86400,'7d':604800,'30d':2592000,'90d':7776000};const gap=Math.max(30,Math.ceil((seconds[this.range]||3600)/240))*1500;const out:any[]=[];for(let i=0;i<this.history.length;i++){const x=this.history[i];if(i && new Date(x.observedAt).getTime()-new Date(this.history[i-1].observedAt).getTime()>gap)out.push([new Date(new Date(this.history[i-1].observedAt).getTime()+gap/1.5).toISOString(),null]);out.push([x.observedAt,(x[key]||[]).find((item:any)=>(key==='sensors'?item.chip+' · '+item.label:item.name)===name)?.[field]??null]);}return out;}
 async initChart(element:HTMLDivElement){const [ec,charts,components,renderer]=await Promise.all([import('echarts/core'),import('echarts/charts'),import('echarts/components'),import('echarts/renderers')]);if(!element.isConnected||this.destroyed)return;ec.use([charts.LineChart,components.GridComponent,components.TooltipComponent,components.LegendComponent,renderer.CanvasRenderer]);this.chart=ec.init(element);this.resize=new ResizeObserver(()=>this.chart?.resize());this.resize.observe(element);this.draw();}
 draw(){if(!this.chart)return;const network=this.section==='red',temperature=this.section==='hardware';const key=temperature?'sensors':network?'network':'diskIo';const names=[...new Set(this.history.flatMap(x=>(x[key]||[]).map((i:any)=>temperature?i.chip+' · '+i.label:i.name)))].slice(0,8);const series=names.flatMap((name:any)=>(temperature?['celsius']:[network?'rxPerSecond':'readPerSecond',network?'txPerSecond':'writePerSecond']).map((field,index)=>({name:temperature?name:name+' · '+(index?'Escritura / envío':'Lectura / recepción'),type:'line',showSymbol:false,connectNulls:false,data:this.chartData(key,name,field)})));this.chart.setOption({animation:false,tooltip:{trigger:'axis'},legend:{bottom:0,type:'scroll',textStyle:{color:'#94a3b8'}},grid:{left:70,right:25,top:20,bottom:80},xAxis:{type:'time',axisLabel:{color:'#94a3b8',hideOverlap:true}},yAxis:{type:'value',name:temperature?'°C':'B/s',min:temperature?'dataMin':0,axisLabel:{color:'#94a3b8'},splitLine:{lineStyle:{color:'#334155',opacity:.25}}},series},true);}
 ngOnDestroy(){this.destroyed=true;if(this.timer)clearInterval(this.timer);this.resize?.disconnect();this.chart?.dispose();}
}
