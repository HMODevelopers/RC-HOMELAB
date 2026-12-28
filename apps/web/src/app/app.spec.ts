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
});
