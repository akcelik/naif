import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifConfirm, NaifConfirmObject, NaifConfirmOptions } from './confirm';

const vms = (n: number): NaifConfirmObject[] =>
  Array.from({ length: n }, (_, i) => ({
    glyph: 'vm',
    name: `VM-${String(i + 1).padStart(2, '0')}`,
    context: `HV-DC2-N0${(i % 4) + 1}`,
  }));

const SHUT_DOWN: NaifConfirmOptions = {
  title: 'Shut down 2 virtual machines?',
  body: 'The guest OS receives a shutdown request.',
  action: 'Shut down 2 VMs',
  tone: 'critical',
  objects: vms(2),
  note: 'Recorded in the audit log',
};

describe('NaifConfirm', () => {
  let opener: HTMLButtonElement;
  let wrap: HTMLDivElement;
  let confirm: NaifConfirm;
  let appRef: ApplicationRef;

  beforeEach(() => {
    wrap = document.createElement('div');
    wrap.lang = 'en';
    opener = document.createElement('button');
    opener.textContent = 'Shut down…';
    wrap.append(opener);
    document.body.append(wrap);
    opener.focus();
    confirm = TestBed.inject(NaifConfirm);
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
    expect(dialog().querySelector('.naif-modal-footer__note')?.textContent).toBe(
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
    const answer = confirm.confirm({ ...SHUT_DOWN, tone: 'default', action: 'Start 2 VMs' });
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
    const answer = confirm.confirm({ ...SHUT_DOWN, objects: vms(7), action: 'Shut down 7 VMs' });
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
      body: 'The VM and its 3 virtual disks are deleted. This cannot be undone.',
      action: 'Delete VM and disks',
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
      action: 'Shut down 1 VM',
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
});
