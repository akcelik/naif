import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NaifHotkeysService, NaifHotkeysHelp } from './hotkeys';

function key(init: KeyboardEventInit & { key: string }, target?: HTMLElement): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
  (target ?? document.body).dispatchEvent(event);
  return event;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('NaifHotkeysService', () => {
  it('fires on its combo, mod is Ctrl and ⌘ both, and the dispose takes it back', () => {
    const hotkeys = TestBed.inject(NaifHotkeysService);
    let fired = 0;
    const dispose = hotkeys.register({
      combo: 'mod+k',
      description: 'Open the command palette',
      handler: () => fired++,
    });
    expect(key({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(true);
    key({ key: 'k', metaKey: true });
    expect(key({ key: 'k' }).defaultPrevented, 'no modifier, no match').toBe(false);
    expect(fired).toBe(2);
    dispose();
    key({ key: 'k', ctrlKey: true });
    expect(fired).toBe(2);
    expect(hotkeys.hotkeys().length).toBe(0);
  });

  it('counts Shift: Ctrl+Shift+K is not Ctrl+K', () => {
    const hotkeys = TestBed.inject(NaifHotkeysService);
    let plain = 0;
    let shifted = 0;
    const d1 = hotkeys.register({ combo: 'ctrl+k', description: 'Plain', handler: () => plain++ });
    const d2 = hotkeys.register({
      combo: 'ctrl+shift+k',
      description: 'Shifted',
      handler: () => shifted++,
    });
    key({ key: 'k', ctrlKey: true, shiftKey: true });
    expect([plain, shifted]).toEqual([0, 1]);
    key({ key: 'K', ctrlKey: true });
    expect([plain, shifted]).toEqual([1, 1]);
    d1();
    d2();
  });

  it('a plain key waits while typing; a combo with a modifier does not', () => {
    const hotkeys = TestBed.inject(NaifHotkeysService);
    let plain = 0;
    let mod = 0;
    const d1 = hotkeys.register({ combo: 'g', description: 'Go', handler: () => plain++ });
    const d2 = hotkeys.register({ combo: 'ctrl+s', description: 'Save', handler: () => mod++ });
    const field = document.createElement('input');
    document.body.appendChild(field);
    key({ key: 'g' }, field);
    key({ key: 's', ctrlKey: true }, field);
    expect([plain, mod]).toEqual([0, 1]);
    key({ key: 'g' });
    expect(plain).toBe(1);
    field.remove();
    d1();
    d2();
  });

  it('leaves alone a key something else already took', () => {
    const hotkeys = TestBed.inject(NaifHotkeysService);
    let fired = 0;
    const dispose = hotkeys.register({ combo: 'g', description: 'Go', handler: () => fired++ });
    const taken = new KeyboardEvent('keydown', { key: 'g', bubbles: true, cancelable: true });
    taken.preventDefault();
    document.body.dispatchEvent(taken);
    expect(fired).toBe(0);
    dispose();
  });
});

describe('NaifHotkeysHelp', () => {
  @Component({
    imports: [NaifHotkeysHelp],
    template: `<naif-hotkeys-help />`,
  })
  class Host {}

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const dialog = () => el.querySelector('dialog')!;
    return { fixture, el, dialog, hotkeys: TestBed.inject(NaifHotkeysService) };
  }

  it('registers ?, opens on it, and lists the hotkeys by group with their keys', async () => {
    const { fixture, el, dialog, hotkeys } = await setup();
    const dispose = hotkeys.register({
      combo: 'mod+k',
      description: 'Open the command palette',
      group: 'Global',
      handler: () => {},
    });
    expect(dialog(), 'nothing drawn while closed').toBeNull();
    key({ key: '?', shiftKey: true });
    await settle(fixture);
    expect(dialog().hasAttribute('open')).toBe(true);
    expect(dialog().getAttribute('aria-modal')).toBe('true');
    const heading = el.querySelector(`#${dialog().getAttribute('aria-labelledby')}`)!;
    expect(heading.textContent).toBe('Keyboard shortcuts');
    const groups = Array.from(el.querySelectorAll('section'));
    expect(groups.map((g) => g.querySelector('h3')!.textContent!.trim())).toEqual([
      'General',
      'Global',
    ]);
    expect(groups[0].getAttribute('aria-labelledby')).toBe(groups[0].querySelector('h3')!.id);
    const rows = Array.from(el.querySelectorAll('.naif-hotkeys-help__row'));
    expect(rows[0].textContent).toContain('Show this help');
    expect(Array.from(rows[0].querySelectorAll('kbd')).map((k) => k.textContent)).toEqual([
      'Shift',
      '?',
    ]);
    expect(Array.from(rows[1].querySelectorAll('kbd')).map((k) => k.textContent)).toEqual([
      '⌘/Ctrl',
      'K',
    ]);
    dispose();
  });

  it('? again, Esc and the × close it; the focus goes in and back', async () => {
    const { fixture, el, dialog } = await setup();
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    key({ key: '?', shiftKey: true });
    await settle(fixture);
    expect(dialog().contains(document.activeElement)).toBe(true);
    const close = el.querySelector<HTMLButtonElement>('[data-naif-modal-close]')!;
    expect(close.getAttribute('aria-label')).toBe('Close');
    close.click();
    await settle(fixture);
    expect(dialog(), 'nothing drawn while closed').toBeNull();
    expect(document.activeElement).toBe(opener);
    key({ key: '?', shiftKey: true });
    await settle(fixture);
    dialog().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect(dialog(), 'nothing drawn while closed').toBeNull();
    key({ key: '?', shiftKey: true });
    await settle(fixture);
    key({ key: '?', shiftKey: true }, opener);
    await settle(fixture);
    expect(dialog(), '? closes it too').toBeNull();
    opener.remove();
  });

  it('inline is a picture: drawn open, it takes no key and says when there is none', async () => {
    const fixture = TestBed.createComponent(NaifHotkeysHelp);
    fixture.componentRef.setInput('inline', true);
    fixture.componentRef.setInput('title', 'Kısayollar');
    fixture.componentRef.setInput('emptyText', 'Kısayol yok.');
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const hotkeys = TestBed.inject(NaifHotkeysService);
    expect(el.querySelector('dialog')!.hasAttribute('open')).toBe(true);
    expect(el.querySelector('h2')!.textContent).toBe('Kısayollar');
    expect(hotkeys.hotkeys().length).toBe(0);
    expect(el.querySelector('.naif-hotkeys-help__empty')!.textContent).toBe('Kısayol yok.');
    const dispose = hotkeys.register({ combo: 'r', description: 'Refresh', handler: () => {} });
    await settle(fixture);
    expect(el.querySelector('.naif-hotkeys-help__row')!.textContent).toContain('Refresh');
    dispose();
  });

  it('an empty emptyText says nothing, as UIStruct drew (K-73)', async () => {
    const fixture = TestBed.createComponent(NaifHotkeysHelp);
    fixture.componentRef.setInput('inline', true);
    fixture.componentRef.setInput('emptyText', '');
    await settle(fixture);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.naif-hotkeys-help__empty'),
    ).toBeNull();
  });

  it('gives its key back when it goes', async () => {
    const fixture = TestBed.createComponent(NaifHotkeysHelp);
    await settle(fixture);
    const hotkeys = TestBed.inject(NaifHotkeysService);
    expect(hotkeys.hotkeys().map((h) => h.combo)).toEqual(['shift+?']);
    fixture.destroy();
    expect(hotkeys.hotkeys().length).toBe(0);
  });
});
