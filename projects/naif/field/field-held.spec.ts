import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NaifCheckbox } from '@akcelik/naif/checkbox';
import { NaifDatagrid } from '@akcelik/naif/datagrid';
import { NaifRadio, NaifRadioGroup } from '@akcelik/naif/radio';
import { NaifSegmented } from '@akcelik/naif/segmented';
import { NaifToggle } from '@akcelik/naif/toggle';
import { NaifField } from './field';

/**
 * What a field holds besides its own controls (K-69): a choice of plates, a
 * switch, a checkbox, a grid a row is picked in. UIStruct's field named
 * whatever it found; Naif's names each as its kind is named.
 */
@Component({
  imports: [
    NaifField,
    NaifSegmented,
    NaifRadioGroup,
    NaifRadio,
    NaifToggle,
    NaifCheckbox,
    NaifDatagrid,
    FormsModule,
  ],
  template: `
    <naif-field class="tls" label="Lowest TLS version" hint="Browsers and API clients">
      <naif-segmented [options]="versions" [(ngModel)]="version" name="tls" />
    </naif-field>
    <naif-field class="policy" label="On owner failure" error="Pick one">
      <naif-radio-group [(ngModel)]="policy" name="policy">
        <naif-radio value="least">Least-loaded node</naif-radio>
        <naif-radio value="preferred">Preferred owner</naif-radio>
      </naif-radio-group>
    </naif-field>
    <naif-field class="stamp" label="Timestamping" hint="Signed by the authority">
      <naif-toggle [(ngModel)]="stamp" name="stamp">{{ stamp ? 'On' : 'Off' }}</naif-toggle>
    </naif-field>
    <naif-field class="agree" label="Terms">
      <naif-checkbox [(ngModel)]="agree" name="agree">I have read them</naif-checkbox>
    </naif-field>
    <naif-field class="own" label="Mode">
      <naif-segmented aria-label="Display mode" [options]="versions" [(value)]="version" />
    </naif-field>
    <naif-field class="who" label="Who will hold it">
      <naif-datagrid [columns]="columns" [rows]="rows" rowId="id" />
    </naif-field>
    <naif-segmented class="alone" [options]="versions" [(value)]="version" />
  `,
})
class Held {
  versions = [
    { value: '1.2', label: 'TLS 1.2' },
    { value: '1.3', label: 'TLS 1.3' },
  ];
  version = '1.3';
  policy = 'least';
  stamp = true;
  agree = false;
  columns = [{ key: 'name', label: 'Name' }];
  rows = [{ id: 'a', name: 'ada' }];
}

/** A form that writes to its controls while the page that drew them goes away. */
@Component({
  imports: [NaifSegmented, NaifToggle, ReactiveFormsModule],
  template: `
    @if (shown()) {
      <naif-segmented [options]="versions" [formControl]="version" />
      <naif-toggle [formControl]="on">On</naif-toggle>
    }
  `,
})
class Outlived {
  readonly shown = signal(true);
  versions = [
    { value: '1.2', label: 'TLS 1.2' },
    { value: '1.3', label: 'TLS 1.3' },
  ];
  readonly version = new FormControl('1.2');
  readonly on = new FormControl(false);
}

describe('what a field holds (K-69)', () => {
  async function render() {
    const fixture = TestBed.createComponent(Held);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const field = (cls: string) => el.querySelector<HTMLElement>(`naif-field.${cls}`)!;
    const labelId = (cls: string) => field(cls).querySelector('label')!.id;
    return { fixture, el, field, labelId };
  }

  it('names a segmented and a radio group by the label, and describes them by hint and error', async () => {
    const { field, labelId } = await render();
    const tls = field('tls').querySelector('naif-segmented')!;
    expect(tls.getAttribute('role')).toBe('radiogroup');
    expect(tls.getAttribute('aria-labelledby')).toBe(labelId('tls'));
    expect(document.getElementById(tls.getAttribute('aria-describedby')!)?.textContent).toContain(
      'Browsers and API clients',
    );
    expect(field('tls').querySelector('label')!.hasAttribute('for'), 'no for on a group').toBe(
      false,
    );
    const policy = field('policy').querySelector('naif-radio-group')!;
    expect(policy.getAttribute('aria-labelledby')).toBe(labelId('policy'));
    expect(policy.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(policy.getAttribute('aria-describedby')!)?.textContent,
    ).toContain('Pick one');
  });

  it('names a switch and a checkbox by the label and their own words', async () => {
    const { field, labelId } = await render();
    const stamp = field('stamp').querySelector('input')!;
    const [label, words] = stamp.getAttribute('aria-labelledby')!.split(' ');
    expect(label).toBe(labelId('stamp'));
    expect(document.getElementById(words)?.textContent?.trim()).toBe('On');
    expect(stamp.getAttribute('aria-describedby')).toContain(
      field('stamp').querySelector('.naif-field__hint, [id$="-hint"]')!.id,
    );
    const agree = field('agree').querySelector('input')!;
    expect(agree.getAttribute('aria-labelledby')!.split(' ')[0]).toBe(labelId('agree'));
  });

  it('keeps a name of its own, and names nothing outside a field', async () => {
    const { el, field } = await render();
    const own = field('own').querySelector('naif-segmented')!;
    expect(own.getAttribute('aria-label')).toBe('Display mode');
    expect(own.hasAttribute('aria-labelledby')).toBe(false);
    expect(el.querySelector('naif-segmented.alone')!.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('names a grid a row is picked in by the label', async () => {
    const { field, labelId } = await render();
    const table = field('who').querySelector('table')!;
    expect(table.getAttribute('aria-labelledby')).toBe(labelId('who'));
  });

  it('draws no plate of its own round them', async () => {
    const { field } = await render();
    for (const cls of ['tls', 'policy', 'stamp', 'agree', 'who'])
      expect(field(cls).classList, cls).toContain('naif-field--value');
  });

  it('drops a value the form writes after the control is gone (no emit to no one)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Outlived);
    fixture.detectChanges();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    const segmented = fixture.debugElement.query((d) => d.name === 'naif-segmented')
      .componentInstance as NaifSegmented;
    const toggle = fixture.debugElement.query((d) => d.name === 'naif-toggle')
      .componentInstance as NaifToggle;
    page.shown.set(false);
    fixture.detectChanges();
    segmented.writeValue('1.3');
    toggle.writeValue(true);
    expect(segmented.value(), 'unchanged').toBe('1.2');
    expect(toggle.checked()).toBe(false);
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/NG0953/);
    warn.mockRestore();
  });
});
