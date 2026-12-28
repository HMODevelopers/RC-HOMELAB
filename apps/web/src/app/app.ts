import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { LucideHouse, LucideMenu, LucideSun, LucideMoon, LucideShieldCheck, LucideLogOut, LucidePanelLeftClose, LucidePanelLeftOpen, LucideArrowRight, LucideUserRound, LucideLockKeyhole, LucideLayers } from '@lucide/angular';
@Component({ selector:'app-root', imports:[RouterOutlet], template:'<router-outlet />' }) export class App { constructor() { document.documentElement.classList.toggle('dark',localStorage.getItem('theme') === 'dark'); } }
@Component({ selector:'app-login', imports:[FormsModule,LucideShieldCheck,LucideArrowRight,LucideLockKeyhole,LucideLayers], templateUrl:'./login.html' })
export class Login {
 username = ''; password = ''; busy = false; error = '';
 constructor(private router: Router, private changes: ChangeDetectorRef) {}
 async submit() { this.busy = true; this.error = ''; try { const r = await fetch('/api/v1/auth/login', { method:'POST', signal: AbortSignal.timeout(10000), headers:{'Content-Type':'application/json','X-Requested-With':'rc-homelab'}, body:JSON.stringify({username:this.username,password:this.password}) }); this.password = ''; if (!r.ok) { this.error = r.status === 403 ? 'Demasiados intentos. Espera 15 minutos.' : r.status === 401 ? 'Usuario o contraseña incorrectos.' : 'No fue posible iniciar sesión.'; return; } await this.router.navigateByUrl('/'); } catch { this.error = 'No fue posible conectar con el servicio.'; } finally { this.busy = false; this.changes.markForCheck(); } }
}
@Component({ selector:'app-home', imports:[RouterLink,LucideHouse,LucideMenu,LucideSun,LucideMoon,LucideShieldCheck,LucideLogOut,LucidePanelLeftClose,LucidePanelLeftOpen,LucideUserRound,LucideLockKeyhole,LucideLayers], templateUrl:'./home.html' })
export class Home implements OnInit {
 username = ''; collapsed = false; mobileOpen = false; dark = signal(localStorage.getItem('theme') === 'dark'); busy = true; error = '';
 constructor(private router: Router, private changes: ChangeDetectorRef) { this.applyTheme(); }
 async ngOnInit() { this.busy = true; this.error = ''; try { const r = await fetch('/api/v1/auth/session', { signal: AbortSignal.timeout(10000) }); if (r.status === 401) { await this.router.navigateByUrl('/acceso'); return; } if (!r.ok) throw Error(); this.username = (await r.json()).username; } catch { this.error = 'No se pudo comprobar la sesión. Comprueba la conexión y vuelve a intentarlo.'; } finally { this.busy = false; this.changes.markForCheck(); } }
 toggleTheme() { this.dark.update(v => !v); localStorage.setItem('theme',this.dark() ? 'dark' : 'light'); this.applyTheme(); }
 applyTheme() { document.documentElement.classList.toggle('dark',this.dark()); }
 async logout() { try { const r = await fetch('/api/v1/auth/logout', { method:'POST', signal: AbortSignal.timeout(10000), headers:{'X-Requested-With':'rc-homelab'} }); if (!r.ok && r.status !== 401) throw Error(); await this.router.navigateByUrl('/acceso'); } catch { this.error = 'No se pudo cerrar la sesión. Inténtalo de nuevo.'; this.changes.markForCheck(); } }
}
