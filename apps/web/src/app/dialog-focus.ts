import { AfterViewInit, Directive, ElementRef, EventEmitter, HostListener, OnDestroy, Output } from '@angular/core';

/** Keep keyboard focus inside a modal and restore it to the opener on close. */
@Directive({selector:'[appDialogFocus]'})
export class DialogFocus implements AfterViewInit, OnDestroy {
 @Output() dialogDismiss = new EventEmitter<void>();
 private previous:HTMLElement|null=null;
 private alive=true;
 constructor(private element:ElementRef<HTMLElement>) {}
 ngAfterViewInit(){
  this.previous=document.activeElement instanceof HTMLElement ? document.activeElement : null;
  queueMicrotask(()=>{if(this.alive) (this.focusable()[0] || this.element.nativeElement).focus();});
 }
 ngOnDestroy(){this.alive=false;if(this.previous?.isConnected)this.previous.focus();}
 private focusable(){
  return Array.from(this.element.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')).filter(el=>!el.hidden && el.getAttribute('aria-hidden')!=='true');
 }
 @HostListener('keydown',['$event']) keydown(event:KeyboardEvent){
  if(event.key==='Escape'){event.preventDefault();this.dialogDismiss.emit();return;}
  if(event.key!=='Tab')return;
  const items=this.focusable();if(!items.length){event.preventDefault();this.element.nativeElement.focus();return;}
  const index=items.indexOf(document.activeElement as HTMLElement);
  if(event.shiftKey && index<=0){event.preventDefault();items[items.length-1].focus();}
  else if(!event.shiftKey && (index<0 || index===items.length-1)){event.preventDefault();items[0].focus();}
 }
}
