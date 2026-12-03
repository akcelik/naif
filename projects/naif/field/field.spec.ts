import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifField, NaifInput, NaifSelect } from './field';

/** The three heights (review R-43). */
@Component({
  imports: [NaifField, NaifInput],
  template: `
    <naif-field label="Small" size="s"><input naif-input /></naif-field>
    <naif-field label="Medium"><input naif-input /></naif-field>
    <naif-field label="Large" size="l"><input naif-input /></naif-field>
  `,
})
class Sized {}

/** Spellings that look right and wire nothing (review R-44). */
@Component({
  imports: [NaifField, NaifInput],
  template: `
    <naif-field label="Plain"><input id="plain" /></naif-field>
    <naif-field label="Select"
      ><select>
        <option>One</option>
      </select></naif-field
    >
    <naif-field label="Wired"><input naif-input /></naif-field>
  `,
})
class Unwired {}

@Component({
  imports: [NaifField, NaifInput, NaifSelect, ReactiveFormsModule],
  template: `
    <naif-field class="name" label="Name" [hint]="hint()" [error]="error()">
      <input naif-input [formControl]="name" />
    </naif-field>
    <naif-field class="size" label="Size" unit="GB" icon="ssd">
      <input naif-input id="size-input" aria-describedby="size-note" />
    </naif-field>
    <naif-field class="filter" label="Filter" labelHidden>
      <input naif-input type="search" [formControl]="filter" />
    </naif-field>
    <naif-field class="policy" label="On owner failure">
      <select naif-select [formControl]="policy">
        <option value="least">Least-loaded node</option>
        <option value="preferred">Preferred owner</option>
      </select>
    </naif-field>
    <naif-field class="notes" label="Notes">
      <textarea naif-input></textarea>
    </naif-field>
    <span id="own-note">Shown on the invoice</span>
    <naif-field class="bound" label="Reference" hint="Six digits">
      <input naif-input [id]="boundId()" [aria-describedby]="boundNote()" />
    </naif-field>
  `,
})
class Host {
  hint = signal<string | null>('Letters, digits and dots.');
  error = signal<string | null>(null);
  name = new FormControl('DC2.TnD.VG.01');
  filter = new FormControl('');
  policy = new FormControl('least');
  boundId = signal('reference');
  boundNote = signal<string | null>('own-note');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const field = (name: string) => el.querySelector(`naif-field.${name}`) as HTMLElement;
  const control = <T extends Element = HTMLInputElement>(name: string) =>
    field(name).querySelector('input, select, textarea') as unknown as T;
  return { fixture, host: fixture.componentInstance, el, field, control };
}

const escape = () =>
  new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

describe('NaifField', () => {
  afterEach(() => naifForgetWarnings());

  it('says so in development when it holds no Naif control: its label names nothing (R-44)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Unwired);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls.map((c) => String(c[0]));
    expect(said.filter((w) => w.startsWith('[naif-field]'))).toHaveLength(2);
    expect(said.join('\n')).toMatch(/\[naif-field\] The field "Plain" holds no Naif control/);
    expect(said.join('\n')).toMatch(/"Select"/);
    expect(said.join('\n'), 'a wired field says nothing').not.toMatch(/"Wired"/);
    warn.mockRestore();
  });

  it('keeps an id and a description the page binds, and follows them', () => {
    const { fixture, host, field, control } = setup();
    const input = control('bound');
    const label = field('bound').querySelector('label') as HTMLLabelElement;
    const hint = field('bound').querySelector('.naif-field__hint') as HTMLElement;
    expect(input.id).toBe('reference');
    expect(label.htmlFor).toBe('reference');
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual(['own-note', hint.id]);
    host.boundId.set('ref-2');
    host.boundNote.set(null);
    fixture.detectChanges();
    expect(input.id).toBe('ref-2');
    expect(label.htmlFor).toBe('ref-2');
    expect(input.getAttribute('aria-describedby')).toBe(hint.id);
  });

  it('says an error the moment it appears (UIStruct strct-field)', () => {
    const { fixture, host, field } = setup();
    host.error.set('Name is taken.');
    fixture.detectChanges();
    expect(field('name').querySelector('.naif-field__error')?.getAttribute('role')).toBe('alert');
  });

  it('comes in the buttons’ three heights, to stand in one line with them (R-43)', () => {
    const fixture = TestBed.createComponent(Sized);
    fixture.detectChanges();
    const fields = [...(fixture.nativeElement as HTMLElement).querySelectorAll('naif-field')];
    expect(fields.map((f) => f.getAttribute('data-naif-size'))).toEqual(['s', 'm', 'l']);
  });

  it('gives its control an id and a real label for it', () => {
    const { field, control } = setup();
    const input = control('name');
    const label = field('name').querySelector('label') as HTMLLabelElement;
    expect(input.id, 'the field gives the control an id').toMatch(/^naif-field-\d+-control$/);
    expect(label.htmlFor, 'the label points at the control').toBe(input.id);
    expect(label.textContent?.trim()).toBe('Name');
    expect(input.labels?.[0], 'the browser sees the label').toBe(label);
    expect(input.classList).toContain('naif-input');
  });

  it('keeps an id the control already has', () => {
    const { field, control } = setup();
    expect(control('size').id).toBe('size-input');
    expect((field('size').querySelector('label') as HTMLLabelElement).htmlFor).toBe('size-input');
  });

  it('ids are unique across fields', () => {
    const { el } = setup();
    const ids = [...el.querySelectorAll('input, select, textarea')].map((c) => c.id);
    expect(new Set(ids).size, ids.join(', ')).toBe(ids.length);
  });

  it('describes the control by its hint, and by its error once there is one', () => {
    const { fixture, host, field, control } = setup();
    const input = control('name');
    const hint = field('name').querySelector('.naif-field__hint') as HTMLElement;
    expect(hint.textContent?.trim()).toBe('Letters, digits and dots.');
    expect(input.getAttribute('aria-describedby')).toBe(hint.id);
    expect(input.getAttribute('aria-invalid'), 'no error, no aria-invalid').toBeNull();
    expect(field('name').classList).not.toContain('naif-field--error');

    host.error.set('Use letters, digits and dots only.');
    fixture.detectChanges();
    const error = field('name').querySelector('.naif-field__error') as HTMLElement;
    expect(error.textContent?.trim()).toBe('Use letters, digits and dots only.');
    expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual([hint.id, error.id]);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(field('name').classList).toContain('naif-field--error');

    host.error.set(null);
    host.hint.set(null);
    fixture.detectChanges();
    expect(field('name').querySelector('.naif-field__error')).toBeNull();
    expect(input.getAttribute('aria-describedby'), 'nothing to describe it').toBeNull();
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('draws the unit and the icon on the plate, and keeps a describedby of its own', () => {
    const { field, control } = setup();
    const plate = field('size').querySelector('.naif-field__plate') as HTMLElement;
    const unit = plate.querySelector('.naif-field__unit') as HTMLElement;
    expect(unit.textContent?.trim()).toBe('GB');
    expect(control('size').getAttribute('aria-describedby')).toBe(`size-note ${unit.id}`);
    const icon = plate.querySelector('naif-icon.naif-field__icon') as HTMLElement;
    expect(icon, 'leading icon').toBeTruthy();
    expect(icon.style.getPropertyValue('--naif-icon-size')).toBe('14px');
    expect(plate.firstElementChild, 'the icon comes first').toBe(icon);
  });

  it('a hidden label is still the label', () => {
    const { field, control } = setup();
    const label = field('filter').querySelector('label') as HTMLLabelElement;
    expect(label.classList).toContain('naif-field__label--hidden');
    expect(control('filter').labels?.[0]).toBe(label);
  });

  it('Esc clears a search and tells the form', () => {
    const { host, control } = setup();
    const input = control('filter');
    const seen: string[] = [];
    input.addEventListener('input', () => seen.push(input.value));
    input.value = 'tnd-hv';
    input.dispatchEvent(new Event('input'));
    expect(host.filter.value).toBe('tnd-hv');

    const key = escape();
    input.dispatchEvent(key);
    expect(input.value, 'the value is cleared').toBe('');
    expect(host.filter.value, 'the form control sees it').toBe('');
    expect(seen, 'an input event was dispatched').toEqual(['tnd-hv', '']);
    expect(key.defaultPrevented, 'the Esc was used').toBe(true);

    const again = escape();
    input.dispatchEvent(again);
    expect(again.defaultPrevented, 'an empty search lets Esc through').toBe(false);
  });

  it('Esc leaves a plain text field alone', () => {
    const { host, control } = setup();
    const key = escape();
    control('name').dispatchEvent(key);
    expect(host.name.value).toBe('DC2.TnD.VG.01');
    expect(key.defaultPrevented).toBe(false);
  });

  it('a search gets the magnifier unless it has an icon of its own', () => {
    const { field } = setup();
    const icon = field('filter').querySelector('.naif-field__icon svg') as SVGElement;
    expect(icon.innerHTML).toContain('circle');
    expect(field('name').querySelector('.naif-field__icon'), 'a text field has none').toBeNull();
  });

  it('a select gets the 12px chevron, drawn by the field', () => {
    const { field, control } = setup();
    const select = control<HTMLSelectElement>('policy');
    expect(select.classList).toContain('naif-select');
    expect(field('policy').classList).toContain('naif-field--select');
    const chevron = field('policy').querySelector('naif-icon.naif-field__chevron') as HTMLElement;
    expect(chevron, 'chevron').toBeTruthy();
    expect(chevron.classList, 'drawn with the chevron pen').toContain('naif-icon--chevron');
    expect(chevron.style.getPropertyValue('--naif-icon-size')).toBe('12px');
    expect(chevron.querySelector('svg')?.innerHTML).toContain('m4 6 4 4 4-4');
    expect(chevron.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(
      field('name').querySelector('.naif-field__chevron'),
      'no chevron on a text field',
    ).toBeNull();
  });

  it('the select stays native, bound to the form directly', () => {
    const { fixture, host, control } = setup();
    const select = control<HTMLSelectElement>('policy');
    expect(select.value).toBe('least');
    select.value = 'preferred';
    select.dispatchEvent(new Event('change'));
    expect(host.policy.value).toBe('preferred');
    host.policy.setValue('least');
    fixture.detectChanges();
    expect(select.value).toBe('least');
  });

  it('disabled is the native attribute, from the form; the plate shows it', () => {
    const { fixture, host, field, control } = setup();
    const plate = field('name').querySelector('.naif-field__plate') as HTMLElement;
    expect(plate.matches(':has(:disabled)')).toBe(false);
    host.name.disable();
    fixture.detectChanges();
    expect(control('name').disabled).toBe(true);
    expect(control('name').getAttribute('aria-disabled'), 'no aria-disabled added').toBeNull();
    expect(plate.matches(':has(:disabled)'), 'the plate selector sees it').toBe(true);

    control('name').focus();
    plate.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect(document.activeElement, 'a disabled control is not focused').not.toBe(control('name'));
  });

  it('a press on the plate focuses the control', () => {
    const { field, control } = setup();
    const plate = field('size').querySelector('.naif-field__plate') as HTMLElement;
    const unit = plate.querySelector('.naif-field__unit') as HTMLElement;
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    unit.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(control('size'));
  });

  it('a textarea is a multiline field', () => {
    const { field, control } = setup();
    expect(field('notes').classList).toContain('naif-field--multiline');
    expect(control<HTMLTextAreaElement>('notes').classList).toContain('naif-input');
  });
});
