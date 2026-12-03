import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDialog } from './dialog';

/** A dialog opened from an item of a menu that has since closed (review §6). */
@Component({
  imports: [NaifDialog],
  template: `
    <button id="trigger" aria-controls="row-menu">Actions</button>
    <div id="row-menu" [hidden]="menuClosed()">
      <button id="item">Delete…</button>
    </div>
    <naif-dialog heading="Delete SQL-PRD-01?" [(open)]="open"
      ><p>It cannot be undone.</p></naif-dialog
    >
  `,
})
class FromMenu {
  open = signal(false);
  menuClosed = signal(false);
}

describe('NaifDialog gives the focus back (review §6)', () => {
  afterEach(() => document.documentElement.style.removeProperty('overflow'));

  it('to the control that opened the closed menu its opener was in', async () => {
    const fixture = TestBed.createComponent(FromMenu);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('#item')!.focus();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.menuClosed.set(true);
    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('trigger');
  });
});
