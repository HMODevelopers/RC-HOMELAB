import { ChangeDetectorRef, Component, OnInit, OnDestroy, HostListener, ElementRef, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Admin } from './admin';
import { Dashboard } from './dashboard';
import { Hardware } from './hardware';
import { LucideHouse, LucideMenu, LucideSun, LucideMoon, LucideShieldCheck, LucideLogOut, LucidePanelLeftClose, LucidePanelLeftOpen, LucideArrowRight, LucideUserRound, LucideLockKeyhole, LucideLayers, LucideUsersRound, LucideKeyRound, LucideMonitor, LucideClipboardList, LucideChevronDown, LucideHardDrive, LucideNetwork, LucideCpu, LucideList } from '@lucide/angular';
@Component({ selector:'app-root', imports:[RouterOutlet], template:'<router-outlet />' }) export class App { constructor() { document.documentElement.classList.toggle('dark',localStorage.getItem('theme') === 'dark'); } }
@Component({ selector:'app-login', imports:[FormsModule,LucideShieldCheck,LucideArrowRight,LucideLockKeyhole,LucideLayers], templateUrl:'./login.html' })
export class Login {
 username = ''; password = ''; busy = false; error = '';
 constructor(private router: Router, private changes: ChangeDetectorRef) {}
 async submit() { this.busy = true; this.error = ''; try { const r = await fetch('/api/v1/auth/login', { method:'POST', signal: AbortSignal.timeout(10000), headers:{'Content-Type':'application/json','X-Requested-With':'rc-homelab'}, body:JSON.stringify({username:this.username,password:this.password}) }); this.password = ''; if (!r.ok) { this.error = r.status === 403 ? 'Demasiados intentos. Espera 15 minutos.' : r.status === 401 ? 'Usuario o contraseña incorrectos.' : 'No fue posible iniciar sesión.'; return; } await this.router.navigateByUrl('/'); } catch { this.error = 'No fue posible conectar con el servicio.'; } finally { this.busy = false; this.changes.markForCheck(); } }
}
@Component({ selector:'app-home', imports:[RouterLink,Admin,Dashboard,Hardware,LucideHouse,LucideMenu,LucideSun,LucideMoon,LucideShieldCheck,LucideLogOut,LucidePanelLeftClose,LucidePanelLeftOpen,LucideLayers,LucideUsersRound,LucideKeyRound,LucideMonitor,LucideClipboardList,LucideChevronDown,LucideHardDrive,LucideNetwork,LucideCpu,LucideList], templateUrl:'./home.html' })
export class Home implements OnInit, OnDestroy {
 private refreshTimer?:ReturnType<typeof setInterval>;
 @ViewChild('accountButton') accountButton?:ElementRef<HTMLButtonElement>;
 accountOpen=false;
 infrastructure:string|null=null;
 username = ''; section: 'users'|'roles'|'sessions'|'audit'|'secrets'|null = null; permissions:string[]=[]; superadmin=false; collapsed = false; mobileOpen = false; dark = signal(localStorage.getItem('theme') === 'dark'); busy = true; error = '';
 constructor(private router: Router, private changes: ChangeDetectorRef, private route: ActivatedRoute) { this.applyTheme(); this.route.paramMap.subscribe(params => { const section=params.get('section'); this.infrastructure=['hardware','almacenamiento','red','procesos'].includes(section || '') ? section : null; this.section = ['users','roles','sessions','audit','secrets'].includes(section || '') ? section as typeof this.section : null; this.changes.markForCheck(); }); }
 async ngOnInit() { this.busy = true; this.error = ''; try { const r = await fetch('/api/v1/auth/session', { signal: AbortSignal.timeout(10000) }); if (r.status === 401) { await this.router.navigateByUrl('/acceso'); return; } if (!r.ok) throw Error(); const account = await r.json(); this.username = account.username; this.permissions=account.permissions || []; this.superadmin=!!account.superadmin; if(!this.refreshTimer) this.refreshTimer=setInterval(()=>void this.refreshAccess(),15000); } catch { this.error = 'No se pudo comprobar la sesión. Comprueba la conexión y vuelve a intentarlo.'; } finally { this.busy = false; this.changes.markForCheck(); } }
 async refreshAccess() { try { const r=await fetch('/api/v1/auth/session',{signal:AbortSignal.timeout(10000)}); if(r.status===401){await this.router.navigateByUrl('/acceso');return;} if(!r.ok)return; const account=await r.json(); const next:string[]=account.permissions||[]; if(JSON.stringify(next)!==JSON.stringify(this.permissions)) this.permissions=next; this.superadmin=!!account.superadmin; this.changes.markForCheck(); } catch {} }
 ngOnDestroy(){if(this.refreshTimer) clearInterval(this.refreshTimer);}
 toggleAccount(_event:Event){this.accountOpen=!this.accountOpen;}
 openAccountKeyboard(event:Event){event.preventDefault();this.accountOpen=true;this.changes.markForCheck();setTimeout(()=>{if(this.accountOpen)document.querySelector<HTMLButtonElement>('.account-dropdown [role="menuitem"]')?.focus();},0);}
 closeAccount(restoreFocus=false){this.accountOpen=false;if(restoreFocus)this.accountButton?.nativeElement.focus();this.changes.markForCheck();}
 @HostListener('document:click',['$event']) accountOutside(event:Event){if(this.accountOpen&&!(event.target as Element)?.closest?.('.account-menu-wrapper'))this.closeAccount();}
 @HostListener('document:focusin',['$event']) accountFocus(event:Event){if(this.accountOpen&&!(event.target as Element)?.closest?.('.account-menu-wrapper'))this.closeAccount();}
 @HostListener('document:keydown',['$event']) accountEscape(event:Event){if(this.accountOpen&&(event as KeyboardEvent).key==='Escape'){event.preventDefault();event.stopPropagation();this.closeAccount(true);}}
 get hasAdministrationAccess() { return ['users','roles','sessions','audit','secrets'].some(section => this.can(section + '.read')); }
 can(permission:string) {return this.superadmin || this.permissions.includes(permission);}
 toggleTheme() { this.dark.update(v => !v); localStorage.setItem('theme',this.dark() ? 'dark' : 'light'); this.applyTheme(); }
 applyTheme() { document.documentElement.classList.toggle('dark',this.dark()); }
 async logout() { this.closeAccount(); try { const r = await fetch('/api/v1/auth/logout', { method:'POST', signal: AbortSignal.timeout(10000), headers:{'X-Requested-With':'rc-homelab'} }); if (!r.ok && r.status !== 401) throw Error(); await this.router.navigateByUrl('/acceso'); } catch { this.error = 'No se pudo cerrar la sesión. Inténtalo de nuevo.'; this.changes.markForCheck(); } }
}
