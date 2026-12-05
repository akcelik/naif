import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import {
  NaifConfirmObject,
  NaifConfirmOptions,
  NaifConfirmOutlet,
  NaifConfirmRequest,
  NaifConfirmService,
} from './confirm';

const vms = (n: number): NaifConfirmObject[] =>
  Array.from({ length: n }, (_, i) => ({
    glyph: 'vm',
    name: `VM-${String(i + 1).padStart(2, '0')}`,
    context: `HV-DC2-N0${(i % 4) + 1}`,
  }));

const SHUT_DOWN: NaifConfirmOptions = {
  title: 'Shut down 2 virtual machines?',
  message: 'The guest OS receives a shutdown request.',
  confirmLabel: 'Shut down 2 VMs',
  tone: 'critical',
  objects: vms(2),
  description: 'Recorded in the audit log',
};

describe('NaifConfirmService', () => {
  let opener: HTMLButtonElement;
  let wrap: HTMLDivElement;
  let confirm: NaifConfirmService;
  let appRef: ApplicationRef;

  beforeEach(() => {
    wrap = document.createElement('div');
    wrap.lang = 'en';
    opener = document.createElement('button');
    opener.textContent = 'Shut down…';
    wrap.append(opener);
    document.body.append(wrap);
    opener.focus();
    confirm = TestBed.inject(NaifConfirmService);
    appRef = TestBed.inject(ApplicationRef);
  });

  afterEach(() => {
    wrap.remove();
    document.querySelectorAll('naif-confirm').forEach((el) => el.remove());
  });

  const settle = () => appRef.whenStable();
  const dialog = () => document.querySelector('naif-confirm dialog') as HTMLDialogElement;
  const cancel = () => dialog().querySelector('[data-naif-confirm-cancel]') as HTMLButtonElement;
  const action = () => dialog().querySelector('[data-naif-confirm-action]') as HTMLButtonElement;

  it('asks with the question as heading, and opens on Cancel', async () => {
    const answer = confirm.confirm(SHUT_DOWN);
    await settle();
    expect(dialog().hasAttribute('open')).toBe(true);
    const heading = document.getElementById(dialog().getAttribute('aria-labelledby')!);
    expect(heading?.textContent).toBe('Shut down 2 virtual machines?');
    const desc = document.getElementById(dialog().getAttribute('aria-describedby')!);
    expect(desc?.textContent).toBe('The guest OS receives a shutdown request.');
    expect(document.activeElement, 'focus on Cancel').toBe(cancel());
    expect(cancel().textContent?.trim()).toBe('Cancel');
    expect(action().textContent?.trim(), 'the action and its count').toBe('Shut down 2 VMs');
    expect(action().classList, 'irreversible: critical').toContain('naif-button--critical');
    expect(dialog().classList, 'the confirmation width').toContain('naif-modal--sm');
    expect(dialog().querySelector('.naif-modal-footer__description')?.textContent).toBe(
      'Recorded in the audit log',
    );
    cancel().click();
    await settle();
    expect(await answer).toBe(false);
  });

  it('resolves true on the action, and gives focus back', async () => {
    const answer = confirm.confirm(SHUT_DOWN);
    await settle();
    action().click();
    await settle();
    expect(await answer).toBe(true);
    expect(document.querySelector('naif-confirm'), 'gone from the body').toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('resolves false on Esc and on the ×', async () => {
    let answer = confirm.confirm(SHUT_DOWN);
    await settle();
    cancel().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await settle();
    expect(await answer, 'Esc').toBe(false);

    answer = confirm.confirm(SHUT_DOWN);
    await settle();
    (dialog().querySelector('[data-naif-modal-close]') as HTMLButtonElement).click();
    await settle();
    expect(await answer, '×').toBe(false);
  });

  it('is primary, not critical, when the action can be undone', async () => {
    const answer = confirm.confirm({ ...SHUT_DOWN, tone: 'default', confirmLabel: 'Start 2 VMs' });
    await settle();
    expect(action().classList).toContain('naif-button--primary');
    cancel().click();
    await settle();
    await answer;
  });

  it('lists the objects: glyph, name, context', async () => {
    const answer = confirm.confirm(SHUT_DOWN);
    await settle();
    const rows = dialog().querySelectorAll('.naif-confirm__object');
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('naif-icon')).toBeTruthy();
    expect(rows[0].querySelector('.naif-confirm__name')?.textContent).toBe('VM-01');
    expect(rows[0].querySelector('.naif-confirm__context')?.textContent).toBe('HV-DC2-N01');
    cancel().click();
    await settle();
    await answer;
  });

  it('shows five objects and "+N more" past five', async () => {
    const answer = confirm.confirm({
      ...SHUT_DOWN,
      objects: vms(7),
      confirmLabel: 'Shut down 7 VMs',
    });
    await settle();
    const names = dialog().querySelectorAll('.naif-confirm__name');
    expect(names.length).toBe(5);
    expect(dialog().querySelector('.naif-confirm__more')?.textContent?.trim()).toBe('+2 more');
    cancel().click();
    await settle();
    await answer;
  });

  it('keeps the action aria-disabled, with the reason, until the name is typed', async () => {
    const answer = confirm.confirm({
      title: 'Delete SQL-PRD-01 and its disks?',
      message: 'The VM and its 3 virtual disks are deleted. This cannot be undone.',
      confirmLabel: 'Delete VM and disks',
      tone: 'critical',
      objects: [{ glyph: 'vm', name: 'SQL-PRD-01', context: 'HV-DC2-N03' }],
      typeToConfirm: 'SQL-PRD-01',
    });
    await settle();
    expect(document.activeElement, 'still on Cancel').toBe(cancel());
    const field = dialog().querySelector('input') as HTMLInputElement;
    const label = dialog().querySelector(`label[for="${field.id}"]`);
    expect(label?.textContent).toBe('Type SQL-PRD-01 to confirm');
    expect(action().getAttribute('aria-disabled')).toBe('true');
    expect(action().hasAttribute('disabled'), 'not the native attribute').toBe(false);
    // The reason is the Naif tooltip's (spec §17), not a native title.
    expect(action().hasAttribute('title'), 'no native title').toBe(false);
    action().dispatchEvent(new MouseEvent('pointerenter'));
    const tips = TestBed.inject(NaifTooltips);
    expect(action().getAttribute('aria-describedby'), 'described by the tooltip').toBe(
      tips.element!.id,
    );
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(tips.element!.textContent, 'the reason').toBe('Type SQL-PRD-01 to confirm');
    action().dispatchEvent(new MouseEvent('pointerleave'));

    action().click();
    await settle();
    expect(document.querySelector('naif-confirm'), 'a click does nothing yet').toBeTruthy();

    field.value = 'SQL-PRD-0';
    field.dispatchEvent(new Event('input'));
    await settle();
    expect(action().getAttribute('aria-disabled'), 'not yet').toBe('true');

    field.value = 'SQL-PRD-01';
    field.dispatchEvent(new Event('input'));
    await settle();
    expect(action().hasAttribute('aria-disabled')).toBe(false);
    action().click();
    await settle();
    expect(await answer).toBe(true);
  });

  it('takes the language of the place that asked, and a theme when given', async () => {
    const answer = confirm.confirm({ ...SHUT_DOWN, colorScheme: 'dark' });
    await settle();
    const host = document.querySelector('naif-confirm') as HTMLElement;
    expect(host.parentElement).toBe(document.body);
    expect(host.getAttribute('lang')).toBe('en');
    expect(host.style.getPropertyValue('color-scheme')).toBe('dark');
    cancel().click();
    await settle();
    await answer;
  });

  it('changes while open: a notice and a new count, no new dialog', async () => {
    const ref = confirm.open(SHUT_DOWN);
    await settle();
    ref.update({
      notice: 'MQ-PRD-01 is already off.',
      confirmLabel: 'Shut down 1 VM',
      objects: vms(1),
    });
    await settle();
    expect(document.querySelectorAll('naif-confirm').length).toBe(1);
    expect(dialog().querySelector('.naif-confirm__notice')?.textContent).toContain(
      'MQ-PRD-01 is already off.',
    );
    expect(action().textContent?.trim()).toBe('Shut down 1 VM');
    ref.close();
    await settle();
    expect(await ref.result).toBe(false);
  });

  it('asks one question at a time: a new one answers the one before false', async () => {
    const first = confirm.confirm(SHUT_DOWN);
    await settle();
    const second = confirm.confirm({ ...SHUT_DOWN, confirmLabel: 'Shut down 3 VMs' });
    expect(await first).toBe(false);
    await settle();
    expect(document.querySelectorAll('naif-confirm').length).toBe(1);
    expect(action().textContent?.trim()).toBe('Shut down 3 VMs');
    expect(confirm.active()?.confirmLabel, 'the question on screen').toBe('Shut down 3 VMs');
    confirm.settle(true);
    await settle();
    expect(await second, 'settled from outside').toBe(true);
    expect(confirm.active()).toBeNull();
    expect(document.querySelector('naif-confirm'), 'closed and gone').toBeNull();
  });

  it('active holds UIStruct’s request: resolve answers the question and closes it', async () => {
    const answer = confirm.confirm(SHUT_DOWN);
    await settle();
    const request: NaifConfirmRequest | null = confirm.active();
    expect(request?.title).toBe(SHUT_DOWN.title);
    request!.resolve(true);
    await settle();
    expect(await answer).toBe(true);
    expect(confirm.active()).toBeNull();
    expect(document.querySelector('naif-confirm'), 'closed and gone').toBeNull();
    request!.resolve(false);
    expect(confirm.active(), 'a stale request answers nothing').toBeNull();
  });

  it('without confirmLabel says Confirm, and warns that the action has no name', async () => {
    naifForgetWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const answer = confirm.confirm({ title: 'Delete the row?', message: 'It cannot be undone.' });
    await settle();
    expect(action().textContent?.trim()).toBe('Confirm');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[naif-confirm] No confirmLabel'));
    warn.mockRestore();
    cancel().click();
    await settle();
    expect(await answer).toBe(false);
  });
});

@Component({
  imports: [NaifConfirmOutlet],
  template: `<section lang="tr">
    <naif-confirm-outlet confirmLabel="Onayla" cancelLabel="Vazgeç" />
  </section>`,
})
class Outlet {}

describe('NaifConfirmOutlet (UIStruct strct-confirm-outlet)', () => {
  it('draws the questions in place, with its own words; focus on Cancel, then back', async () => {
    const fixture = TestBed.createComponent(Outlet);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    const appRef = TestBed.inject(ApplicationRef);
    const confirm = TestBed.inject(NaifConfirmService);
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    naifForgetWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const answer = confirm.confirm({ title: 'Satırı sil?', message: 'Geri alınamaz.' });
    await appRef.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const dialog = el.querySelector('naif-confirm-outlet naif-confirm dialog') as HTMLDialogElement;
    expect(dialog, 'in the outlet, not in the body').toBeTruthy();
    const cancel = dialog.querySelector('[data-naif-confirm-cancel]') as HTMLButtonElement;
    const action = dialog.querySelector('[data-naif-confirm-action]') as HTMLButtonElement;
    expect(cancel.textContent?.trim()).toBe('Vazgeç');
    expect(action.textContent?.trim(), 'the outlet’s word').toBe('Onayla');
    expect(warn, 'the outlet named it').not.toHaveBeenCalled();
    warn.mockRestore();
    expect(document.activeElement).toBe(cancel);
    action.click();
    await appRef.whenStable();
    expect(await answer).toBe(true);
    expect(confirm.active()).toBeNull();
    expect(document.activeElement).toBe(opener);
    opener.remove();
    fixture.destroy();
  });
});
