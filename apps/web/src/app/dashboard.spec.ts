import { TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';
import { vi } from 'vitest';
describe('Dashboard',()=>{
 it('presenta vacío cuando no hay fuentes y no inventa métricas',async()=>{
  const mock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify([]),{status:200}));
  try{await TestBed.configureTestingModule({imports:[Dashboard]}).compileComponents();const fixture=TestBed.createComponent(Dashboard);fixture.componentInstance.loading=false;fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Sin muestras disponibles');expect(fixture.nativeElement.textContent).not.toContain('0%');fixture.destroy();}finally{mock.mockRestore();}
 });
 it('distingue una muestra antigua y sintética',async()=>{
  await TestBed.configureTestingModule({imports:[Dashboard]}).compileComponents();const fixture=TestBed.createComponent(Dashboard),d=fixture.componentInstance;
  d.loading=false;d.sources=[{id:'prueba',hostname:'local',kind:'synthetic',observed_at:'2020-01-01T00:00:00Z',status:'ok',error_message:null,cpu:10,ram_used:5,ram_total:10,swap_used:0,swap_total:0,load1:0,load5:0,load15:0,uptime:100}];d.selected='prueba';fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Desactualizada');expect(fixture.nativeElement.textContent).toContain('Datos sintéticos');fixture.destroy();
 });
 it('muestra un punto agregado y convierte los promedios decimales para ECharts',async()=>{
  await TestBed.configureTestingModule({imports:[Dashboard]}).compileComponents();const fixture=TestBed.createComponent(Dashboard),d=fixture.componentInstance;
  const setOption=vi.fn();(d as any).chart={setOption,dispose:vi.fn()};d.range='24h';d.points=[{time:new Date().toISOString(),cpu:0.8,ram:'11.2',swap:'0',load1:0.04}];d.draw();
  const options=setOption.mock.calls[0][0];expect(options.series[0].showSymbol).toBe(true);expect(options.series[1].data[0][1]).toBe(11.2);expect(options.xAxis.max-options.xAxis.min).toBe(86400000);fixture.destroy();
 });
 it('muestra widgets de hardware y destaca indicadores SMART con errores históricos',async()=>{
  await TestBed.configureTestingModule({imports:[Dashboard]}).compileComponents();const fixture=TestBed.createComponent(Dashboard),d=fixture.componentInstance;vi.spyOn(d,'ngOnInit').mockResolvedValue();
  d.loading=false;d.superadmin=true;d.sources=[{id:'demo',hostname:'demo',kind:'synthetic',observed_at:new Date().toISOString(),status:'ok',error_message:null,cpu:10,ram_used:5,ram_total:10,swap_used:0,swap_total:0,load1:0,load5:0,load15:0,uptime:100}];d.selected='demo';d.widgets=['temperature','storage','diskHealth'];d.hardwareObservedAt=new Date().toISOString();d.hardware={sensors:[{chip:'coretemp',label:'Package id 0',celsius:42}],mounts:[{target:'/',size:100,used:40}],disks:[{type:'disk',smart:{passed:true,attributes:[{id:197,raw:2}]}}]};fixture.detectChanges();
  const text=fixture.nativeElement.textContent;expect(text).toContain('42');expect(text).toContain('40');expect(text).toContain('Revisar');fixture.destroy();
 });
 it('guarda visibilidad y orden con el permiso de preferencias',async()=>{
  const mock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:200}));
  try{await TestBed.configureTestingModule({imports:[Dashboard]}).compileComponents();const fixture=TestBed.createComponent(Dashboard),d=fixture.componentInstance;d.superadmin=true;await d.toggle('cpu');expect(d.widgets).not.toContain('cpu');await d.move('history',-1);expect(d.widgets.indexOf('history')).toBeLessThan(d.widgets.indexOf('uptime'));expect(mock).toHaveBeenCalledWith('/api/v1/metrics/preferences',expect.objectContaining({method:'PUT'}));fixture.destroy();}finally{mock.mockRestore();}
 });
});
