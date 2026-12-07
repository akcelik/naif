import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifAlert, NaifAlertActions, NaifAlertType } from './alert';

@Component({
  imports: [NaifAlert, NaifAlertActions, NaifButton],
  template: `
    <naif-alert
      [status]="type()"
      [label]="label()"
      [icon]="icon()"
      [live]="live()"
      [dismissible]="closable()"
      (closed)="closings = closings + 1"
    >
      No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
      <span naifAlertActions><button naif-button variant="flat">Assign policy</button></span>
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

  it('no LABEL unless asked, on any type: UIStruct’s alert had none (K-60, K-73)', () => {
    const { fixture, host, el } = setup();
    for (const type of ['info', 'success', 'warning', 'critical'] as const) {
      host.type.set(type);
      fixture.detectChanges();
      expect(el.querySelector('.naif-alert__label'), type).toBeNull();
      expect(el.textContent, type).not.toMatch(/Advisory/i);
    }
  });

  it('without a LABEL, a warning and a critical say their type first, to the ear', () => {
    const { fixture, host, el } = setup();
    const said = () => el.querySelector('.naif-alert__sr')?.textContent?.trim() ?? null;
    expect(said()).toBe('Warning');
    const row = el.querySelector('.naif-alert__row')!;
    expect(row.children[1].classList, 'right after the mark').toContain('naif-alert__sr');
    host.type.set('critical');
    fixture.detectChanges();
    expect(said()).toBe('Critical');
    host.type.set('info');
    fixture.detectChanges();
    expect(said(), 'info says nothing more, as before').toBeNull();
  });

  it('a label draws the LABEL, which then speaks for it; empty, none', () => {
    const { fixture, host, el } = setup();
    host.label.set('Advisory');
    fixture.detectChanges();
    const label = el.querySelector('.naif-alert__label')!;
    expect(label.textContent!.trim()).toBe('Advisory');
    expect(el.querySelector('.naif-alert__sr'), 'said once').toBeNull();
    host.label.set('Öneri');
    host.type.set('info');
    fixture.detectChanges();
    expect(el.querySelector('.naif-alert__label')!.textContent!.trim(), 'any type').toBe('Öneri');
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

  it('dismissible: a × after the actions that says closed, and stays', () => {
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

  it('takes UIStruct’s names too: type, closable and dismissLabel; the canonical ones win', () => {
    @Component({
      imports: [NaifAlert],
      template: `
        <naif-alert id="ui" type="critical" closable dismissLabel="Hide">Witness lost.</naif-alert>
        <naif-alert
          id="both"
          status="success"
          type="critical"
          [dismissible]="false"
          closable
          closeLabel="Close"
          dismissLabel="Hide"
          >Done.</naif-alert
        >
        <naif-alert id="label" dismissible closeLabel="Close" dismissLabel="Hide">Done.</naif-alert>
      `,
    })
    class UiHost {}
    const fixture = TestBed.createComponent(UiHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const ui = root.querySelector('#ui')!;
    expect(ui.classList).toContain('naif-alert--critical');
    expect(ui.getAttribute('role')).toBe('alert');
    expect(ui.querySelector('.naif-alert__close')!.getAttribute('aria-label')).toBe('Hide');
    const both = root.querySelector('#both')!;
    expect(both.classList).toContain('naif-alert--success');
    expect(both.classList).not.toContain('naif-alert--critical');
    expect(both.querySelector('.naif-alert__close'), 'dismissible false wins').toBeNull();
    expect(root.querySelector('#label .naif-alert__close')!.getAttribute('aria-label')).toBe(
      'Close',
    );
  });

  it('draws its line in a row of its own: the host stays a block, as UIStruct’s', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const alert = (fixture.nativeElement as HTMLElement).querySelector('naif-alert')!;
    const row = alert.firstElementChild!;
    expect(row.classList).toContain('naif-alert__row');
    expect(row.querySelector('.naif-alert__icon')).toBeTruthy();
    expect(row.querySelector('.naif-alert__text')).toBeTruthy();
  });

  it('tells in development when the page changes its display; block is fine', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Displayed);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('display'));
    expect(said, 'only the flex one').toHaveLength(1);
    expect(said[0]).toContain('<naif-alert> needs display: block, but it computes to flex');
    warn.mockRestore();
    naifForgetWarnings();
  });
});

@Component({
  imports: [NaifAlert],
  template: `<naif-alert style="display: flex">Spaced by flex</naif-alert>
    <naif-alert style="display: block; margin-block-end: 16px">Spaced by a margin</naif-alert>`,
})
class Displayed {}
