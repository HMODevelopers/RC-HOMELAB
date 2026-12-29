import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Home, Login } from './app';
import { vi } from 'vitest';

describe('Acceso y preferencias', () => {
  beforeEach(() => localStorage.removeItem('theme'));
  it('muestra los campos de acceso', async () => {
    await TestBed.configureTestingModule({ imports: [Login], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('#login-title')?.textContent).toContain('Iniciar sesión');
    expect(page.querySelector('input[type=password]')).toBeTruthy();
  });
  it('guarda y restaura el tema', async () => {
    await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
    const component = TestBed.createComponent(Home).componentInstance;
    component.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    const second = TestBed.createComponent(Home).componentInstance;
    expect(second.dark()).toBe(true);
    second.toggleTheme();
    expect(localStorage.getItem('theme')).toBe('light');
  });
  it('deja de mostrar la carga y comunica un fallo de conexión', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sin conexión'));
    try {
      await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();
      await fixture.componentInstance.ngOnInit();
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('No se pudo comprobar la sesión');
      expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Comprobando sesión');
    } finally { fetchMock.mockRestore(); }
  });
  it('redirige al acceso cuando no hay sesión', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 401 }));
    try {
      await TestBed.configureTestingModule({ providers: [provideRouter(routes)] }).compileComponents();
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/');
      await vi.waitFor(() => expect(harness.routeNativeElement?.textContent).toContain('Iniciar sesión'));
    } finally { fetchMock.mockRestore(); }
  });
  it('muestra la sesión y permite contraer el menú y cambiar el tema', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ username: 'usuario_prueba' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    try {
      await TestBed.configureTestingModule({ imports: [Home], providers: [provideRouter([])] }).compileComponents();
      const fixture = TestBed.createComponent(Home);
      fixture.detectChanges();
      await fixture.componentInstance.ngOnInit();
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;
      expect(page.textContent).toContain('usuario_prueba');
      const collapse = page.querySelector<HTMLButtonElement>('button[aria-label="Colapsar menú"]');
      expect(collapse).toBeTruthy();
      expect(collapse!.nextElementSibling?.classList.contains('breadcrumbs')).toBe(true);
      collapse!.click();
      await fixture.whenStable();
      expect(page.querySelector('.app-shell.collapsed')).toBeTruthy();
      const theme = page.querySelector<HTMLButtonElement>('button[aria-label="Cambiar a tema oscuro"]');
      expect(theme).toBeTruthy();
      theme!.click();
      await fixture.whenStable();
      expect(localStorage.getItem('theme')).toBe('dark');
    } finally { fetchMock.mockRestore(); }
  });
  it('deniega una ruta administrativa directa sin permiso', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({username:'usuario_prueba',permissions:[],superadmin:false}),{status:200,headers:{'Content-Type':'application/json'}}));
    try { await TestBed.configureTestingModule({providers:[provideRouter(routes)]}).compileComponents(); const harness=await RouterTestingHarness.create(); await harness.navigateByUrl('/administracion/secrets'); await vi.waitFor(()=>expect(harness.routeNativeElement?.textContent).toContain('Acceso denegado')); expect(fetchMock.mock.calls.every(([url])=>String(url).includes('/auth/session'))).toBe(true); } finally {fetchMock.mockRestore();}
  });
  it('actualiza permisos efectivos al refrescar la sesión', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({username:'usuario_prueba',permissions:['users.read'],superadmin:false}),{status:200,headers:{'Content-Type':'application/json'}}));
    try {await TestBed.configureTestingModule({imports:[Home],providers:[provideRouter([])]}).compileComponents();const fixture=TestBed.createComponent(Home);await fixture.componentInstance.refreshAccess();expect(fixture.componentInstance.can('users.read')).toBe(true);expect(fixture.componentInstance.can('roles.read')).toBe(false);fixture.destroy();} finally {fetchMock.mockRestore();}
  });

  it('marca exclusivamente la sección administrativa seleccionada', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
      const data=String(input).includes('/auth/session')?{username:'usuario_prueba',permissions:['users.read','roles.read'],superadmin:false}:{items:[],total:0};
      return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
    });
    try {await TestBed.configureTestingModule({providers:[provideRouter(routes)]}).compileComponents();const harness=await RouterTestingHarness.create();await harness.navigateByUrl('/administracion/users');await vi.waitFor(()=>expect(harness.routeNativeElement?.querySelectorAll('nav .nav-current').length).toBe(1));const active=harness.routeNativeElement?.querySelector('nav .nav-current');expect(active?.getAttribute('aria-label')).toBe('Usuarios');expect(active?.getAttribute('aria-current')).toBe('page');} finally {fetchMock.mockRestore();}
  });

  it('agrupa monitoreo antes de administración y conserva accesibilidad al contraer', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
      const url=String(input); const data=url.includes('/auth/session')?{username:'usuario_prueba',permissions:['metrics.read','hardware.read','users.read'],superadmin:false}:url.includes('/preferences')?{widgets:[]}:[];
      return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
    });
    try {await TestBed.configureTestingModule({imports:[Home],providers:[provideRouter([])]}).compileComponents();const fixture=TestBed.createComponent(Home);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.querySelectorAll('.sidebar nav').length).toBe(3));
      const page=fixture.nativeElement as HTMLElement;const groups=[...page.querySelectorAll('.sidebar nav')];expect(groups.map(n=>n.getAttribute('aria-label'))).toEqual(['Inicio','Monitoreo','Administración']);
      expect([...groups[1].querySelectorAll('a')].map(a=>a.getAttribute('aria-label'))).toEqual(['Hardware','Almacenamiento','Red del host','Procesos']);expect([...groups[2].querySelectorAll('a')].map(a=>a.getAttribute('aria-label'))).toEqual(['Usuarios']);
      fixture.componentInstance.collapsed=true;fixture.detectChanges();expect(page.querySelector('.sidebar a[aria-label="Procesos"]')?.getAttribute('title')).toBe('Procesos');expect(page.querySelectorAll('.sidebar .nav-label').length).toBe(0);fixture.destroy();
    }finally{fetchMock.mockRestore();}
  });
  it('no muestra grupos vacíos cuando faltan permisos', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({username:'usuario_prueba',permissions:[],superadmin:false}),{status:200,headers:{'Content-Type':'application/json'}}));
    try {await TestBed.configureTestingModule({imports:[Home],providers:[provideRouter([])]}).compileComponents();const fixture=TestBed.createComponent(Home);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.querySelector('.account-trigger')).toBeTruthy());expect([...fixture.nativeElement.querySelectorAll('.sidebar nav')].map((n:any)=>n.getAttribute('aria-label'))).toEqual(['Inicio']);fixture.destroy();}finally{fetchMock.mockRestore();}
  });

  it('abre el menú de usuario y permite cerrarlo con Escape', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({username:'usuario_prueba',permissions:[]}),{status:200,headers:{'Content-Type':'application/json'}}));
    try {await TestBed.configureTestingModule({imports:[Home],providers:[provideRouter([])]}).compileComponents();const fixture=TestBed.createComponent(Home);document.body.appendChild(fixture.nativeElement);
      try {fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.querySelector('.account-trigger')).toBeTruthy());const trigger=fixture.nativeElement.querySelector('.account-trigger') as HTMLButtonElement;expect(trigger.textContent).toContain('usuario_prueba');expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();trigger.focus();trigger.click();fixture.detectChanges();expect(trigger.getAttribute('aria-expanded')).toBe('true');const item=fixture.nativeElement.querySelector('[role="menuitem"]') as HTMLButtonElement;expect(item.textContent).toContain('Cerrar sesión');item.focus();item.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));fixture.detectChanges();expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();expect(document.activeElement).toBe(trigger);}finally {fixture.destroy();fixture.nativeElement.remove();}
    } finally {fetchMock.mockRestore();}
  });
  it('muestra cerrar sesión solo dentro del menú y ejecuta la salida', async () => {
    const fetchMock=vi.spyOn(globalThis,'fetch').mockImplementation(async (input,init)=>String(input).includes('/logout')?new Response(null,{status:204}):new Response(JSON.stringify({username:'usuario_prueba',permissions:[]}),{status:200,headers:{'Content-Type':'application/json'}}));
    try {await TestBed.configureTestingModule({imports:[Home],providers:[provideRouter([])]}).compileComponents();const fixture=TestBed.createComponent(Home);fixture.detectChanges();await vi.waitFor(()=>expect(fixture.nativeElement.querySelector('.account-trigger')).toBeTruthy());expect(fixture.nativeElement.textContent).not.toContain('Cerrar sesión');(fixture.nativeElement.querySelector('.account-trigger') as HTMLButtonElement).click();fixture.detectChanges();(fixture.nativeElement.querySelector('[role="menuitem"]') as HTMLButtonElement).click();await vi.waitFor(()=>expect(fetchMock.mock.calls.some(([url,init])=>String(url).includes('/logout')&&init?.method==='POST')).toBe(true));fixture.destroy();}finally{fetchMock.mockRestore();}
  });

});
