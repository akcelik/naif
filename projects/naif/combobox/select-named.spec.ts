import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵnaifForgetWarnings } from '@akcelik/naif/core';
import { NaifDatepicker } from '@akcelik/naif/datepicker';
import { NaifNumber } from '@akcelik/naif/number';
import { NaifCombobox } from './combobox';
import { NaifSelect } from './select';

/**
 * A control that holds its native control, named on its own element (K-69):
 * `aria-label` there names nothing, so it moves to the control. UIStruct's
 * applications write it so; Naif honours it rather than only warning.
 */
@Component({
  imports: [NaifSelect, NaifNumber, NaifCombobox, NaifDatepicker],
  template: `
    <naif-select class="fixed" aria-label="Region" [options]="regions" />
    <naif-select class="bound" [attr.aria-label]="name()" [options]="regions" />
    <naif-select class="own" ariaLabel="Own name" aria-label="Host name" [options]="regions" />
    <naif-select class="list" listLabel="Port profile for esx-01" [options]="regions" />
    <naif-number class="hours" aria-label="Hours" [min]="1" [max]="168" />
    <naif-combobox class="tags" aria-label="Tags" [options]="regions" />
    <naif-datepicker class="day" aria-label="Start day" />
  `,
})
class Named {
  regions = [
    { value: 'eu', label: 'Europe' },
    { value: 'us', label: 'Americas' },
  ];
  name = signal('Where nic-0 connects');
}

@Component({
  imports: [NaifSelect],
  template: `<naif-select class="pick-zone" [options]="regions" />`,
})
class Bare {
  regions = [{ value: 'eu', label: 'Europe' }];
}

describe('a name written on the control’s element (K-69)', () => {
  beforeEach(() => ɵnaifForgetWarnings());

  async function render() {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const trigger = (cls: string) =>
      el.querySelector<HTMLElement>(`naif-select.${cls} button[role="combobox"]`)!;
    return { fixture, el, trigger, warn };
  }

  it('moves an aria-label from the select to its trigger', async () => {
    const { el, trigger, warn } = await render();
    expect(trigger('fixed').getAttribute('aria-label')).toBe('Region');
    expect(el.querySelector('naif-select.fixed')!.hasAttribute('aria-label')).toBe(false);
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/has no label/);
    warn.mockRestore();
  });

  it('follows a bound one as it changes', async () => {
    const { fixture, el, trigger, warn } = await render();
    expect(trigger('bound').getAttribute('aria-label')).toBe('Where nic-0 connects');
    fixture.componentInstance.name.set('Where nic-1 connects');
    fixture.detectChanges();
    expect(trigger('bound').getAttribute('aria-label')).toBe('Where nic-1 connects');
    expect(el.querySelector('naif-select.bound')!.hasAttribute('aria-label')).toBe(false);
    warn.mockRestore();
  });

  it('leaves the control’s own name in place', async () => {
    const { trigger, warn } = await render();
    expect(trigger('own').getAttribute('aria-label')).toBe('Own name');
    warn.mockRestore();
  });

  it('names the trigger by the list’s name outside a field', async () => {
    const { el, trigger, warn } = await render();
    expect(trigger('list').getAttribute('aria-label')).toBe('Port profile for esx-01');
    expect(el.querySelector('naif-select.list [role="listbox"]')!.getAttribute('aria-label')).toBe(
      'Port profile for esx-01',
    );
    warn.mockRestore();
  });

  it('does the same for any control that holds its native one', async () => {
    const { el, warn } = await render();
    expect(el.querySelector('naif-number.hours input')!.getAttribute('aria-label')).toBe('Hours');
    expect(el.querySelector('naif-number.hours')!.hasAttribute('aria-label')).toBe(false);
    expect(el.querySelector('naif-combobox.tags input')!.getAttribute('aria-label')).toBe('Tags');
    expect(el.querySelector('naif-datepicker.day input')!.getAttribute('aria-label')).toBe(
      'Start day',
    );
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/has no label/);
    warn.mockRestore();
  });

  it('names the first unnamed control when it warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Bare);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls.map((c) => String(c[0])).join('\n');
    expect(said).toMatch(/has no label/);
    expect(said).toContain('The first: <naif-select class="pick-zone">.');
    warn.mockRestore();
  });
});
