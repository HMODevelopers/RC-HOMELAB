import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Admin } from './admin';

describe('Administración B02',()=>{
 it('deniega una ruta directa sin permiso y no consulta la API',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch');
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin); fixture.componentRef.setInput('section','secrets'); fixture.componentRef.setInput('permissions',[]);fixture.detectChanges(); await fixture.whenStable(); expect(fixture.nativeElement.textContent).toContain('Acceso denegado'); expect(fetchMock).not.toHaveBeenCalled();} finally {fetchMock.mockRestore();}
 });
 it('enmascara secretos y muestra estados de listado',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({items:[{id:1,name:'Ejemplo',description:'Sintético',updated_at:'2026-01-01T00:00:00Z'}],total:1}),{status:200,headers:{'Content-Type':'application/json'}}));
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);fixture.componentRef.setInput('section','secrets');fixture.componentRef.setInput('permissions',['secrets.read']);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.textContent).toContain('Ejemplo'));expect(fixture.nativeElement.textContent).toContain('••••••••');expect(fixture.nativeElement.textContent).not.toContain('Añadir secreto');} finally {fetchMock.mockRestore();}
 });
 it('deshabilita el guardado de usuario con formulario inválido',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({items:[],total:0}),{status:200,headers:{'Content-Type':'application/json'}}));
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);fixture.componentRef.setInput('section','users');fixture.componentRef.setInput('permissions',['users.read','users.create']);fixture.detectChanges();await fixture.componentInstance.openCreate();fixture.detectChanges();await fixture.whenStable();fixture.detectChanges();const submit=fixture.nativeElement.querySelector('form.admin-form button[type=submit], form.admin-form button.button-primary') as HTMLButtonElement;expect(submit.disabled).toBe(true);} finally {fetchMock.mockRestore();}
 });
 it('muestra carga y después el estado vacío',async()=>{
  let resolveFetch!:(r:Response)=>void;
  const fetchMock=vi.spyOn(globalThis,'fetch').mockImplementation(()=>new Promise<Response>(resolve=>{resolveFetch=resolve;}));
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);fixture.componentRef.setInput('section','users');fixture.componentRef.setInput('permissions',['users.read']);fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Cargando');resolveFetch(new Response(JSON.stringify({items:[],total:0}),{status:200,headers:{'Content-Type':'application/json'}}));await vi.waitFor(()=>expect(fixture.nativeElement.textContent).toContain('No hay resultados'));} finally {fetchMock.mockRestore();}
 });
 it('muestra un error de servicio sin presentar datos inexistentes',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch').mockRejectedValue(new Error('Servicio no disponible'));
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);fixture.componentRef.setInput('section','audit');fixture.componentRef.setInput('permissions',['audit.read']);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.textContent).toContain('Servicio no disponible'));expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();expect(fixture.nativeElement.textContent).toContain('Reintentar');expect(fixture.nativeElement.textContent).not.toContain('No hay resultados');} finally {fetchMock.mockRestore();}
 });

 it('ignora una respuesta anterior al cambiar de sección',async()=>{
  const pending:Array<(r:Response)=>void>=[];
  const fetchMock=vi.spyOn(globalThis,'fetch').mockImplementation(()=>new Promise<Response>(resolve=>pending.push(resolve)));
  try {
   await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();
   const fixture=TestBed.createComponent(Admin);fixture.componentRef.setInput('section','users');fixture.componentRef.setInput('permissions',['users.read','roles.read']);fixture.detectChanges();
   fixture.componentRef.setInput('section','roles');fixture.detectChanges();expect(pending.length).toBe(2);
   pending[1](new Response(JSON.stringify([{id:2,name:'Rol actual',description:'',active:true,users:0}]),{status:200,headers:{'Content-Type':'application/json'}}));
   await vi.waitFor(()=>expect(fixture.nativeElement.textContent).toContain('Rol actual'));
   pending[0](new Response(JSON.stringify({items:[{id:1,username:'Usuario anterior'}],total:1}),{status:200,headers:{'Content-Type':'application/json'}}));
   await fixture.whenStable();fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Rol actual');expect(fixture.nativeElement.textContent).not.toContain('Usuario anterior');
  } finally {fetchMock.mockRestore();}
 });

 it('descarta valores sensibles al cerrar el formulario',async()=>{
  await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);const component=fixture.componentInstance;
  component.resetPassword({id:1,username:'sintetico'});component.form.password='valor sintético';component.closeModal();
  expect(component.modal).toBe('');expect(component.form.password).toBeUndefined();
 });

 it('no reabre un formulario cerrado mientras se cargaba',async()=>{
  await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const component=TestBed.createComponent(Admin).componentInstance;
  let resolveRequest!:(value:any)=>void;vi.spyOn(component,'request').mockImplementation(()=>new Promise(resolve=>{resolveRequest=resolve;}));
  const edit=component.edit({id:1});component.closeModal();resolveRequest({id:1,username:'sintetico',active:true,roles:[]});await edit;
  expect(component.modal).toBe('');expect(component.form.username).toBeUndefined();
 });

 it('abre el menú de acciones de una fila y ejecuta la opción elegida',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({items:[{id:42,username:'sintetico',active:true,roles:'Operador',created_at:'2026-01-01T00:00:00Z',last_login_at:null}],total:1}),{status:200,headers:{'Content-Type':'application/json'}}));
  try {
   await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);document.body.appendChild(fixture.nativeElement);
   try {fixture.componentRef.setInput('section','users');fixture.componentRef.setInput('permissions',['users.read','users.edit','sessions.revoke']);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.textContent).toContain('sintetico'));const component=fixture.componentInstance;const show=vi.spyOn(component,'show').mockResolvedValue();
    const trigger=fixture.nativeElement.querySelector('.actions-trigger') as HTMLButtonElement;expect(trigger.textContent?.trim()).toBe('');expect(trigger.getAttribute('aria-label')).toContain('sintetico');trigger.click();fixture.detectChanges();expect(trigger.getAttribute('aria-expanded')).toBe('true');const menu=fixture.nativeElement.querySelector('[role="menu"]') as HTMLElement;expect(menu.textContent).toContain('Restablecer contraseña');expect(menu.textContent).toContain('Revocar sesiones');
    (menu.querySelector('[role="menuitem"]') as HTMLButtonElement).click();fixture.detectChanges();expect(show).toHaveBeenCalledWith(expect.objectContaining({id:42}));expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
   } finally {fixture.destroy();fixture.nativeElement.remove();}
  } finally {fetchMock.mockRestore();}
 });
 it('cierra el menú con Escape y devuelve el foco al botón',async()=>{
  const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({items:[{id:9,username:'sintetico',active:true,roles:'',created_at:'2026-01-01T00:00:00Z',last_login_at:null}],total:1}),{status:200,headers:{'Content-Type':'application/json'}}));
  try {await TestBed.configureTestingModule({imports:[Admin]}).compileComponents();const fixture=TestBed.createComponent(Admin);document.body.appendChild(fixture.nativeElement);
   try {fixture.componentRef.setInput('section','users');fixture.componentRef.setInput('permissions',['users.read']);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.querySelector('.actions-trigger')).toBeTruthy());const trigger=fixture.nativeElement.querySelector('.actions-trigger') as HTMLButtonElement;trigger.focus();trigger.click();fixture.detectChanges();const item=fixture.nativeElement.querySelector('[role="menuitem"]') as HTMLButtonElement;item.focus();item.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));fixture.detectChanges();expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();expect(document.activeElement).toBe(trigger);} finally {fixture.destroy();fixture.nativeElement.remove();}
  } finally {fetchMock.mockRestore();}
 });

});
