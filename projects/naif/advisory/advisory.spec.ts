import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifAlert, NaifAlertActions, NaifAlertType } from './advisory';

@Component({
  imports: [NaifAlert, NaifAlertActions, NaifButton],
  template: `
    <naif-alert
      [type]="type()"
      [label]="label()"
      [icon]="icon()"
      [live]="live()"
      [closable]="closable()"
      (closed)="closings = closings + 1"
    >
      No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
      <span naifAlertActions><button naif-button variant="quiet">Assign policy</button></span>
    </naif-alert>
    <naif-alert id="plain">Witness disk is on the same CSV as the VMs.</naif-alert>
  `,
})
class Host {
  type = signal<NaifAlertType>('warning');
  label = signal<string | null>(null);
  icon = signal<string | null>(null);
  live = signal(true);
  closable = signal(false);
  closings = 0;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const el = root.querySelector('naif-alert') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, root };
}

describe('NaifAlert', () => {
  it('info by default, with no LABEL, a status', () => {
    const { root } = setup();
    const plain = root.querySelector('#plain')!;
    expect(plain.classList).toContain('naif-alert--info');
    expect(plain.getAttribute('role')).toBe('status');
    expect(plain.querySelector('.naif-alert__label')).toBeNull();
  });

  it('a type class for each of the four types', () => {
    const { fixture, host, el } = setup();
    for (const type of ['info', 'success', 'warning', 'critical'] as const) {
      host.type.set(type);
      fixture.detectChanges();
      expect(el.classList).toContain(`naif-alert--${type}`);
      expect([...el.classList].filter((c) => c.startsWith('naif-alert--'))).toEqual([
        `naif-alert--${type}`,
      ]);
    }
  });

  it('a status, and an alert when critical', () => {
    const { fixture, host, el } = setup();
    expect(el.getAttribute('role')).toBe('status');
    host.type.set('critical');
    fixture.detectChanges();
    expect(el.getAttribute('role')).toBe('alert');
  });

  it('gives up its live region when a container announces for it', () => {
    const { fixture, host, el } = setup();
    host.type.set('critical');
    host.live.set(false);
    fixture.detectChanges();
    expect(el.getAttribute('role')).toBe('group');
  });

  it('the mark of its type, at 16 px; an icon of its own replaces it', () => {
    const { fixture, host, el } = setup();
    const icon = el.querySelector('naif-icon')!;
    expect(icon.getAttribute('style')).toContain('16px');
    expect(icon.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    const warning = icon.querySelector('svg')!.innerHTML;
    host.type.set('critical');
    fixture.detectChanges();
    const critical = el.querySelector('naif-icon svg')!.innerHTML;
    expect(critical, 'another mark').not.toBe(warning);
    host.icon.set('lock');
    fixture.detectChanges();
    expect(el.querySelector('naif-icon svg')!.innerHTML).not.toBe(critical);
    host.icon.set(null);
    fixture.detectChanges();
    expect(el.querySelector('naif-icon svg')!.innerHTML).toBe(critical);
  });

  it('warning and critical: the LABEL “Advisory”, in English for its capitals', () => {
    const { fixture, host, el } = setup();
    const label = () => el.querySelector('.naif-alert__label');
    expect(label()!.textContent!.trim()).toBe('Advisory');
    expect(label()!.getAttribute('lang')).toBe('en');
    host.type.set('critical');
    fixture.detectChanges();
    expect(label()!.textContent!.trim()).toBe('Advisory');
    host.type.set('success');
    fixture.detectChanges();
    expect(label(), 'none on success').toBeNull();
  });

  it('a label of its own replaces the word, in the page’s language; empty, none', () => {
    const { fixture, host, el } = setup();
    host.label.set('Öneri');
    fixture.detectChanges();
    const label = el.querySelector('.naif-alert__label')!;
    expect(label.textContent!.trim()).toBe('Öneri');
    expect(label.hasAttribute('lang')).toBe(false);
    host.label.set('');
    fixture.detectChanges();
    expect(el.querySelector('.naif-alert__label')).toBeNull();
  });

  it('the sentence in its place, the actions on the right', () => {
    const { el } = setup();
    expect(el.querySelector('.naif-alert__text')!.textContent).toContain(
      'No Storage QoS policy is assigned',
    );
    const action = el.querySelector('.naif-alert__action')!;
    expect(action.querySelector('button[naif-button]')!.textContent).toContain('Assign policy');
    expect(el.querySelector('.naif-alert__text button'), 'not inside the sentence').toBeNull();
  });

  it('without an action the slot is empty', () => {
    const { root } = setup();
    expect(root.querySelector('#plain .naif-alert__action')!.children.length).toBe(0);
  });

  it('closable: a × after the actions that says closed, and stays', () => {
    const { fixture, host, el } = setup();
    expect(el.querySelector('.naif-alert__close')).toBeNull();
    host.closable.set(true);
    fixture.detectChanges();
    const close = el.querySelector<HTMLButtonElement>('.naif-alert__close')!;
    expect(close.getAttribute('aria-label')).toBe('Dismiss');
    expect(close.previousElementSibling!.classList).toContain('naif-alert__action');
    close.click();
    fixture.detectChanges();
    expect(host.closings).toBe(1);
    expect(el.isConnected, 'the page removes it').toBe(true);
  });
});
