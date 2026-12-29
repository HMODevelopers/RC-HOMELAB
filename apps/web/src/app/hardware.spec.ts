import { TestBed } from '@angular/core/testing';
import { Hardware } from './hardware';
import { vi } from 'vitest';

describe('Hardware B04',()=>{
 it('distingue salud desconocida, fallo e indicadores degradados',async()=>{
  await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;
  expect(c.health({error:'permiso insuficiente'})).toBe('No disponible');
  expect(c.health({passed:false})).toBe('Falló');
  expect(c.health({passed:true,attributes:[{id:197,raw:3}]})).toBe('Revisar');
  expect(c.health({passed:true,nvme:{critical_warning:1}})).toBe('Revisar');
  expect(c.smartFlags({exitStatus:72})).toEqual(['SMART indica un fallo del disco','El registro de errores contiene entradas']);
  expect(c.health({passed:true})).toBe('Sin indicadores críticos');fixture.destroy();
 });
 it('muestra cambios de montaje, pero no confunde un error de consulta con desaparición',async()=>{
  await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;
  c.previous={payload:{mounts:[{target:'/data',source:'/dev/test'}],disks:[],errors:{}}};c.current={payload:{mounts:[],disks:[],errors:{}}};
  expect(c.changesDetected).toContain('Montaje ausente: /data');c.current.payload.errors.findmnt='consulta fallida';expect(c.changesDetected).toEqual([]);fixture.destroy();
 });
 it('mantiene huecos en la historia y calcula LVM sin sumar discos',async()=>{
  await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;
  c.range='1h';c.history=[{observedAt:'2026-01-01T00:00:00Z',network:[{name:'eth0',rxPerSecond:10}]},{observedAt:'2026-01-01T00:02:00Z',network:[{name:'eth0',rxPerSecond:20}]}];
  expect(c.chartData('network','eth0','rxPerSecond')[1][1]).toBeNull();expect(c.vgPercent({vg_size:'100',vg_free:'60'})).toBe(40);fixture.destroy();
 });
 it('explica los errores de volúmenes sólo en almacenamiento y traduce sus campos',async()=>{
  await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;
  c.current={payload:{errors:{pvs:'consulta fallida',vgs:'consulta fallida',lvs:'consulta fallida'}}};c.section='hardware';expect(c.visibleErrors).toEqual([]);
  c.section='almacenamiento';expect(c.visibleErrors[0]).toContain('información de volúmenes');expect(c.visibleErrors.join(' ')).not.toContain('pvs');expect(c.lvmLabel('vg_free')).toBe('Espacio disponible');expect(c.smartLabel(199,'CRC')).toBe('Errores de comunicación CRC');expect(c.lvmValue('vg_free',1073741824)).toBe('1 GiB');expect(c.lvmValue('vg_free','')).toBe('No disponible');expect(c.vgPercent({vg_size:'100',vg_free:''})).toBeNull();expect(c.percent({size:100,used:null})).toBeNull();fixture.destroy();
 });
 it('presenta las capacidades y atributos con nombres comprensibles',async()=>{
  await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;vi.spyOn(c,'ngOnInit').mockResolvedValue();
  c.loading=false;c.section='almacenamiento';c.selected='demo';c.sources=[{id:'demo',hostname:'demo',kind:'synthetic'}];c.current={observed_at:new Date().toISOString(),kind:'synthetic',payload:{errors:{},mounts:[],disks:[],lvm:{pvs:[{pv_name:'/dev/demo',pv_size:'1073741824'}],vgs:[{vg_name:'grupo-demo',vg_size:'1073741824',vg_free:'536870912'}],lvs:[{lv_name:'datos',lv_size:'536870912'}]}}};fixture.detectChanges();
  const text=fixture.nativeElement.textContent;expect(text).toContain('Volúmenes físicos');expect(text).toContain('Grupos de volúmenes');expect(text).toContain('Volúmenes lógicos');expect(text).toContain('grupo-demo');expect(text).toContain('Espacio disponible');expect(text).not.toContain('vg_free');fixture.destroy();
 });
 it('presenta ausencia y error sin inventar valores',async()=>{
  const mock=vi.spyOn(globalThis,'fetch').mockRejectedValue(new Error('desconectado'));
  try{await TestBed.configureTestingModule({imports:[Hardware]}).compileComponents();const fixture=TestBed.createComponent(Hardware),c=fixture.componentInstance;await c.refresh();fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar');expect(c.bytes(null)).toBe('No disponible');expect(c.speed(null)).toBe('No disponible');fixture.destroy();}finally{mock.mockRestore();}
 });
});
