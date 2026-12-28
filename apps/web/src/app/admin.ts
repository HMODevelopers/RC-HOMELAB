import { Component, Input, OnChanges, SimpleChanges, ChangeDetectorRef, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, UpperCasePipe } from '@angular/common';
import { DialogFocus } from './dialog-focus';
import { LucidePlus, LucideSearch, LucideUsersRound, LucideShieldCheck, LucideMonitor, LucideClipboardList, LucideKeyRound, LucideEye, LucidePencil, LucideTrash2, LucideLockKeyhole, LucideLogOut, LucideChevronLeft, LucideChevronRight, LucideInbox, LucideEllipsis, LucideX } from '@lucide/angular';

type Section = 'users'|'roles'|'sessions'|'audit'|'secrets';
@Component({selector:'app-admin', imports:[FormsModule,DatePipe,UpperCasePipe,DialogFocus,LucidePlus,LucideSearch,LucideUsersRound,LucideShieldCheck,LucideMonitor,LucideClipboardList,LucideKeyRound,LucideEye,LucidePencil,LucideTrash2,LucideLockKeyhole,LucideLogOut,LucideChevronLeft,LucideChevronRight,LucideInbox,LucideEllipsis,LucideX], templateUrl:'./admin.html'})
export class Admin implements OnChanges {
 private loadVersion=0;
 private modalVersion=0;
 menuKey=''; menuTop=0; menuRight=0; menuUp=false; menuMaxHeight=240;
 private menuTrigger:HTMLElement|null=null;
 private menuFor(item:any){return this.section+':'+String(item.id??item.public_id);}
 hasActions(item:any){return this.section==='users'||this.section==='roles'||this.section==='audit'||(this.section==='sessions'&&this.can('sessions.revoke'))||(this.section==='secrets'&&(this.can('secrets.edit')||this.can('secrets.delete')));}
 isMenuOpen(item:any){return this.menuKey===this.menuFor(item);}
 toggleActionMenu(event:MouseEvent,item:any){
  const trigger=event.currentTarget as HTMLElement,key=this.menuFor(item);
  if(this.menuKey===key){this.closeActionMenu();return;}
  const rect=trigger.getBoundingClientRect(),below=window.innerHeight-rect.bottom,above=rect.top;
  this.menuTrigger=trigger;this.menuKey=key;this.menuUp=below<230&&above>below;
  this.menuTop=this.menuUp?rect.top-6:rect.bottom+6;this.menuRight=Math.min(Math.max(8,window.innerWidth-rect.right),Math.max(8,window.innerWidth-240));
  this.menuMaxHeight=Math.max(80,Math.min(320,(this.menuUp?above:below)-14));
 }
 openMenuKeyboard(event:Event,item:any){event.preventDefault();if(!this.isMenuOpen(item))this.toggleActionMenu(event as unknown as MouseEvent,item);setTimeout(()=>{if(this.isMenuOpen(item))document.querySelector<HTMLButtonElement>('.row-action-menu [role="menuitem"]')?.focus();},0);}
 closeActionMenu(restoreFocus=false){const trigger=this.menuTrigger;this.menuKey='';this.menuTrigger=null;if(restoreFocus&&trigger?.isConnected)trigger.focus();}
 @HostListener('document:click',['$event']) documentClick(event:MouseEvent){if(this.menuKey && !(event.target as Element).closest?.('.row-action-menu, .actions-trigger'))this.closeActionMenu();}
 @HostListener('document:focusin',['$event']) documentFocus(event:FocusEvent){if(this.menuKey && !(event.target as Element).closest?.('.row-action-menu, .actions-trigger'))this.closeActionMenu();}
 @HostListener('document:keydown',['$event']) escapeMenu(event:Event){if(this.menuKey&&(event as KeyboardEvent).key==='Escape'){event.preventDefault();event.stopPropagation();this.closeActionMenu(true);}}
 @HostListener('window:resize') @HostListener('window:scroll') repositionMenu(){if(this.menuKey)this.closeActionMenu();}
 menuKeys(event:KeyboardEvent){if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;const menu=event.currentTarget as HTMLElement;const items=Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));if(!items.length)return;event.preventDefault();const current=items.indexOf(document.activeElement as HTMLButtonElement);const next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(current+1)%items.length:(current<=0?items.length-1:current-1);items[next].focus();}

 @Input() section:Section='users'; @Input() permissions:string[]=[]; @Input() superadmin=false;
 items:any[]=[]; total=0; page=1; pageSize=20; q=''; active=''; auditModule=''; auditResult=''; busy=false; loadError=false; error=''; notice=''; modal=''; saving=false;
 roles:any[]=[]; catalog:any[]=[]; detail:any=null; form:any={}; originalActive=true;
 readonly singular:Record<Section,string>={users:'usuario',roles:'rol',sessions:'sesión',audit:'evento',secrets:'secreto'};
 readonly permissionModules:Record<string,string>={users:'Usuarios',roles:'Roles',sessions:'Sesiones',audit:'Auditoría',secrets:'Secretos'};
 readonly permissionActions:Record<string,string>={read:'Consultar',create:'Crear',edit:'Editar',revoke:'Revocar',delete:'Eliminar'};
 readonly descriptions:Record<Section,string>={users:'Gestiona las personas que pueden acceder a tu centro de control.',roles:'Define los permisos de acceso para cada responsabilidad.',sessions:'Consulta y administra las sesiones que están activas.',audit:'Revisa la actividad y los cambios de seguridad.',secrets:'Administra los valores protegidos de tu plataforma.'};
 readonly listTitles:Record<Section,string>={users:'Directorio de usuarios',roles:'Roles de acceso',sessions:'Sesiones activas',audit:'Registro de actividad',secrets:'Secretos protegidos'};
 readonly titles:Record<Section,string>={users:'Usuarios',roles:'Roles y permisos',sessions:'Sesiones activas',audit:'Auditoría',secrets:'Secretos'};
 constructor(private changes:ChangeDetectorRef) {}
 can(permission:string) {return this.superadmin || this.permissions.includes(permission);}
 ngOnChanges(changes:SimpleChanges){ if(changes['section']){this.closeActionMenu();this.page=1;this.q='';this.active='';this.auditModule='';this.auditResult='';this.closeModal();} if(!this.can(this.section+'.read')){this.loadVersion++;this.busy=false;this.items=[];this.closeModal();return;} if(changes['section']||changes['permissions']||changes['superadmin']) void this.load(); }
 async request(path:string,method='GET',body?:unknown):Promise<any> {
  const r=await fetch('/api/v1/admin/'+path,{method,signal:AbortSignal.timeout(10000),headers: method==='GET'?{}:{'Content-Type':'application/json','X-Requested-With':'rc-homelab'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(!r.ok){let message='No se pudo completar la operación.'; try{const e=await r.json(); message=Array.isArray(e.message)?e.message.join(', '):e.message||message;}catch{} throw Error(r.status===403?'No tienes permiso para esta acción.':r.status===401?'La sesión ha terminado. Vuelve a iniciar sesión.':message);}
  return r.status===204?null:r.json();
 }
 async load(){
  if(!this.can(this.section+'.read')) return;
  this.closeActionMenu();
  const version=++this.loadVersion; const section=this.section;
  this.busy=true;this.loadError=false;this.error='';
  try {
   let url=section+'?page='+this.page+'&q='+encodeURIComponent(this.q);
   if(section==='users'&&this.active) url+='&active='+this.active;
   if(section==='audit') url+='&module='+encodeURIComponent(this.auditModule)+'&result='+encodeURIComponent(this.auditResult);
   const result=await this.request(url);
   if(version!==this.loadVersion) return;
   this.items=Array.isArray(result)?result:result.items;this.total=Array.isArray(result)?result.length:result.total;
  } catch(e:any) {if(version===this.loadVersion){this.error=e.message;this.loadError=true;}}
  finally {if(version===this.loadVersion){this.busy=false;this.changes.markForCheck();}}
 }

 closeModal(){this.closeActionMenu();this.modalVersion++;this.modal='';this.form={};this.detail=null;this.saving=false;}
 async loadOptions(section:Section){
  if(section==='users'&&this.can('roles.read')) return {roles:await this.request('roles')};
  if(section==='roles') return {catalog:await this.request('permissions')};
  return {};
 }
 async openCreate(){
  this.closeModal();this.error='';const version=this.modalVersion, section=this.section;
  const form=section==='users'?{username:'',password:'',roles:[],active:true}:section==='roles'?{name:'',description:'',active:true,permissions:[]}:{name:'',description:'',value:''};
  try {const options=await this.loadOptions(section);if(version!==this.modalVersion)return;if(options.roles)this.roles=options.roles;if(options.catalog)this.catalog=options.catalog;this.form=form;this.modal='create';}
  catch(e:any){if(version===this.modalVersion)this.error=e.message;}
  this.changes.markForCheck();
 }
 async edit(item:any){
  this.closeModal();this.error='';const version=this.modalVersion,section=this.section;
  try {
   const form=section==='users'||section==='roles'?await this.request(section+'/'+item.id):{...item,value:''};
   const options=await this.loadOptions(section);if(version!==this.modalVersion)return;
   if(options.roles)this.roles=options.roles;if(options.catalog)this.catalog=options.catalog;
   if(section==='users'||section==='roles'){form.active=!!form.active;this.originalActive=form.active;}
   this.form=form;this.modal='edit';
  } catch(e:any){if(version===this.modalVersion)this.error=e.message;}
  this.changes.markForCheck();
 }
 async show(item:any){this.closeModal();const version=this.modalVersion,section=this.section;try{const detail=await this.request(section+'/'+item.id);if(version!==this.modalVersion)return;this.detail=detail;this.modal='detail';}catch(e:any){if(version===this.modalVersion)this.error=e.message;}this.changes.markForCheck();}
 resetPassword(item:any){this.closeModal();this.form={id:item.id,username:item.username,password:''};this.modal='password';}

 toggle(array:any[],v:any,on:boolean){const i=array.indexOf(v);if(on&&i<0)array.push(v);if(!on&&i>=0)array.splice(i,1);}
 async save(){if(this.section==='users'&&this.modal==='edit'&&this.originalActive&&!this.form.active&&!confirm('¿Desactivar este usuario y revocar sus sesiones?')) return; if(this.section==='roles'&&this.modal==='edit'&&this.originalActive&&!this.form.active&&!confirm('¿Desactivar este rol y retirar sus permisos efectivos?')) return; if(this.modal==='password'&&!confirm('¿Restablecer la contraseña y revocar todas las sesiones?')) return; const version=this.modalVersion,section=this.section;this.saving=true;this.error='';try{let body:any;let path=this.section;let method='POST';if(this.modal==='password'){path='users/'+this.form.id+'/password';body={password:this.form.password};}else if(this.section==='users'){body=this.modal==='create'?{username:this.form.username,password:this.form.password,roles:this.form.roles}:{username:this.form.username,active:this.form.active,...(this.can('roles.read')?{roles:this.form.roles}:{})};}else if(this.section==='roles'){body={name:this.form.name,description:this.form.description,active:this.form.active,permissions:this.form.permissions};}else{body={name:this.form.name,description:this.form.description,...(this.form.value?{value:this.form.value}:{})};} if(this.modal==='edit'){path+='/'+this.form.id;method='PATCH';} await this.request(path,method,body);if(version!==this.modalVersion)return;this.closeModal();this.notice='Cambios guardados.';if(this.section===section)await this.load();}catch(e:any){if(version===this.modalVersion)this.error=e.message;}finally{if(version===this.modalVersion)this.saving=false;this.changes.markForCheck();}}
 async remove(item:any){if(!confirm('¿Eliminar este secreto? Esta acción no se puede deshacer.'))return;try{await this.request('secrets/'+item.id,'DELETE');this.notice='Secreto eliminado.';await this.load();}catch(e:any){this.error=e.message;}this.changes.markForCheck();}
 async revoke(item:any){if(!confirm('¿Revocar esta sesión?'))return;try{await this.request('sessions/'+item.public_id,'DELETE');if(item.current){location.href='/acceso';return;}this.notice='Sesión revocada.';await this.load();}catch(e:any){this.error=e.message;}this.changes.markForCheck();}
 async revokeUser(item:any){if(!confirm('¿Revocar todas las sesiones de '+item.username+'?'))return;try{await this.request('users/'+item.id+'/sessions','DELETE');this.notice='Sesiones revocadas.';await this.load();}catch(e:any){this.error=e.message;}this.changes.markForCheck();}
}
