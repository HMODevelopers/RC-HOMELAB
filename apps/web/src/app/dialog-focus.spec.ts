import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogFocus } from './dialog-focus';

@Component({imports:[DialogFocus],template:`<button id="opener" (click)="open=true">Abrir</button>@if(open){<div appDialogFocus (dialogDismiss)="open=false" tabindex="-1"><button id="first">Primero</button><button id="last">Último</button></div>}`})
class DialogHost {open=false;}

describe('Diálogos administrativos',()=>{
 it('mantiene el foco en el diálogo y lo devuelve al control de apertura',async()=>{
  await TestBed.configureTestingModule({imports:[DialogHost]}).compileComponents();
  const fixture=TestBed.createComponent(DialogHost);document.body.appendChild(fixture.nativeElement);fixture.detectChanges();
  try {
   const root=fixture.nativeElement as HTMLElement;const opener=root.querySelector<HTMLButtonElement>('#opener')!;opener.focus();opener.click();fixture.detectChanges();await Promise.resolve();
   const first=root.querySelector<HTMLButtonElement>('#first')!,last=root.querySelector<HTMLButtonElement>('#last')!;expect(document.activeElement).toBe(first);
   first.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true}));expect(document.activeElement).toBe(last);
   last.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));expect(document.activeElement).toBe(first);
   first.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));fixture.detectChanges();expect(root.querySelector('#first')).toBeNull();expect(document.activeElement).toBe(opener);
  } finally {fixture.destroy();fixture.nativeElement.remove();}
 });
});
