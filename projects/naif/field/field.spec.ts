import { Component, Type, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import {
  NaifField,
  NaifFieldGroup,
  NaifFieldHint,
  NaifFieldPrefix,
  NaifFieldSuffix,
  NaifFieldValue,
  NaifInput,
  provideNaifFieldDefaults,
} from './field';

/** The three heights (review R-43). */
@Component({
  imports: [NaifField, NaifInput],
  template: `
    <naif-field label="Small" size="sm"><input naif-input /></naif-field>
    <naif-field label="Medium"><input naif-input /></naif-field>
    <naif-field label="Large" size="lg"><input naif-input /></naif-field>
  `,
})
class Sized {}

/** A component with a native control of its own, as a grid's filter or a segmented's radios. */
@Component({ selector: 'app-own-input', template: '<input aria-label="Own" />' })
class OwnInput {}

/** Spellings that look right and wire nothing (review R-44), and fields that hold other things (K-69). */
@Component({
  imports: [NaifField, NaifInput, OwnInput],
  template: `
    <naif-field label="Plain"><input id="plain" /></naif-field>
    <naif-field label="Select"
      ><select>
        <option>One</option>
      </select></naif-field
    >
    <naif-field label="Wired"><input naif-input /></naif-field>
    <naif-field label="Words"><code>hs-01</code></naif-field>
    <naif-field label="Inside"><app-own-input /></naif-field>
    <naif-field label="Later">
      @if (later()) {
        <input naif-input />
      }
    </naif-field>
  `,
})
class Unwired {
  readonly later = signal(false);
}

@Component({
  imports: [NaifField, NaifInput, ReactiveFormsModule],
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
      <select naif-input [formControl]="policy">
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

  it('says so in development when it holds a native control it cannot wire (R-44), and only then (K-69)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Unwired);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls.map((c) => String(c[0]));
    expect(said.filter((w) => w.startsWith('[naif-field]'))).toHaveLength(2);
    expect(said.join('\n')).toMatch(
      /\[naif-field\] The field "Plain" holds a native control without naif-input/,
    );
    expect(said.join('\n')).toMatch(/"Select"/);
    expect(said.join('\n'), 'a wired field says nothing').not.toMatch(/"Wired"/);
    expect(said.join('\n'), 'words read here').not.toMatch(/"Words"/);
    expect(said.join('\n'), 'a component’s own input').not.toMatch(/"Inside"/);
    expect(said.join('\n'), 'a control still to come').not.toMatch(/"Later"/);
    warn.mockRestore();
  });

  it('draws no plate round what is not a field control, and keeps the label for one (K-69)', async () => {
    const fixture = TestBed.createComponent(Unwired);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const field = (label: string) =>
      [...el.querySelectorAll('naif-field')].find(
        (f) => f.querySelector('label')?.textContent?.trim() === label,
      )!;
    expect(field('Words').classList).toContain('naif-field--value');
    expect(field('Words').querySelector('label')!.hasAttribute('for'), 'for nothing').toBe(false);
    expect(field('Words').querySelector('label')!.id, 'an id to be named by').toMatch(/-label$/);
    expect(field('Wired').classList).not.toContain('naif-field--value');
    expect(field('Wired').querySelector('label')!.getAttribute('for')).toBe(
      field('Wired').querySelector('input')!.id,
    );
    fixture.componentInstance.later.set(true);
    fixture.detectChanges();
    expect(field('Later').classList, 'its control came').not.toContain('naif-field--value');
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
    expect(fields.map((f) => f.getAttribute('data-naif-size'))).toEqual(['sm', null, 'lg']);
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
    expect(select.classList).toContain('naif-input');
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

/** UIStruct's strct-field, after the prefix swap (K-61). */
@Component({
  imports: [
    NaifField,
    NaifInput,
    NaifFieldPrefix,
    NaifFieldSuffix,
    NaifFieldHint,
    NaifFieldValue,
    NaifFieldGroup,
  ],
  template: `
    <naif-field class="memory" label="Minimum memory">
      <input naifInput type="number" />
      <span naifFieldSuffix>MB</span>
    </naif-field>
    <naif-field class="ask" label="Ask">
      <input naif-input />
      <button naifFieldSuffix type="button">Send</button>
    </naif-field>
    <naif-field class="path" label="Path">
      <span naifFieldPrefix>/var</span>
      <input naif-input />
    </naif-field>
    <naif-field class="rich" label="Switch name" hint="plain">
      <input naif-input />
      <ng-template naifFieldHint>Hosts with <strong>vSwitch0</strong> join it.</ng-template>
    </naif-field>
    <div naifFieldGroup>
      <naif-field class="owner" layout="inline" label="Owner node">
        <span naifFieldValue>TND-HV-04</span>
      </naif-field>
      <naif-field class="scope" layout="inline" label="Scope">
        <span naifFieldValue="control"><button type="button">All</button></span>
      </naif-field>
    </div>
    <naif-field class="nameless"><input naif-input aria-label="Filter" /></naif-field>
    <naif-field class="errors" label="Name" [error]="errors()">
      <input naif-input [mono]="mono()" />
    </naif-field>
  `,
})
class UiStructField {
  errors = signal<string[] | null>(['Required.', 'Too short.']);
  mono = signal(false);
}

@Component({
  imports: [NaifField, NaifInput],
  template: `
    <naif-field layout="inline" label="vCPUs" hint="Cores for the guest.">
      <input naif-input />
    </naif-field>
    <naif-field layout="inline" density="comfortable" label="Memory">
      <input naif-input />
    </naif-field>
  `,
})
class Density {}

@Component({
  imports: [NaifField, NaifInput, NaifControlSizeDirective],
  template: `
    <div naifControlSize="sm">
      <naif-field class="inherits" label="Filter"><input naif-input /></naif-field>
      <naif-field class="field-own" label="Filter" size="lg"><input naif-input /></naif-field>
      <naif-field class="control-own" label="Filter"><input naif-input size="md" /></naif-field>
      <input class="alone" naif-input aria-label="Quick filter" />
    </div>
    <input class="alone-own" naif-input aria-label="Name" size="lg" />
    <select class="alone-select" naifInput aria-label="Policy">
      <option>Least-loaded node</option>
    </select>
  `,
})
class Sizes {}

@Component({ imports: [NaifInput], template: '<input naif-input />' })
class Nameless {}

@Component({
  imports: [NaifInput],
  template: `
    <input naif-input placeholder="e.g. 192.0.2.10" />
    <textarea naif-input title="Notes"></textarea>
  `,
})
class LastResortNames {}

@Component({ imports: [NaifInput], template: '<input naif-input placeholder="  " />' })
class BlankPlaceholder {}

describe('NaifField — UIStruct strct-field (K-61)', () => {
  afterEach(() => naifForgetWarnings());

  function build() {
    const fixture = TestBed.createComponent(UiStructField);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const field = (name: string) => el.querySelector(`naif-field.${name}`) as HTMLElement;
    return { fixture, el, field };
  }

  it('draws words and controls before and after the value, on the plate', () => {
    const { field } = build();
    expect(field('memory').classList).toContain('naif-field--suffix');
    expect(field('memory').classList).not.toContain('naif-field--prefix');
    const suffix = field('memory').querySelector('.naif-field__addon--suffix') as HTMLElement;
    expect(suffix.textContent?.trim()).toBe('MB');
    expect(suffix.closest('.naif-field__plate')).toBeTruthy();
    expect(field('path').classList).toContain('naif-field--prefix');
    const plate = field('path').querySelector('.naif-field__plate') as HTMLElement;
    const prefix = plate.querySelector('.naif-field__addon--prefix') as HTMLElement;
    expect(prefix.textContent?.trim()).toBe('/var');
    const after = prefix.compareDocumentPosition(plate.querySelector('input')!);
    expect(after & Node.DOCUMENT_POSITION_FOLLOWING, 'the prefix comes first').toBeTruthy();
  });

  it('words beside the value describe the control; a control there does not', () => {
    const { field } = build();
    const memory = field('memory').querySelector('input') as HTMLInputElement;
    const unitId = field('memory').querySelector('.naif-field__addon--suffix')!.id;
    expect(memory.getAttribute('aria-describedby')?.split(' ')).toContain(unitId);
    const ask = field('ask').querySelector('input') as HTMLInputElement;
    const sendId = field('ask').querySelector('.naif-field__addon--suffix')!.id;
    expect(ask.getAttribute('aria-describedby')?.split(' ') ?? []).not.toContain(sendId);
  });

  it('a press on a control beside the value is its own', () => {
    const { field } = build();
    const send = field('ask').querySelector('button') as HTMLButtonElement;
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    send.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  });

  it('a hint template is drawn where the hint is, with its id, over the string', () => {
    const { field } = build();
    const hint = field('rich').querySelector('.naif-field__hint') as HTMLElement;
    expect(hint.querySelector('strong')?.textContent).toBe('vSwitch0');
    expect(hint.textContent).not.toContain('plain');
    const input = field('rich').querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
  });

  it('a value read here takes the control’s place, on no plate, and warns of nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, field } = build();
    await fixture.whenStable();
    const owner = field('owner');
    expect(owner.classList).toContain('naif-field--value');
    expect(owner.classList).toContain('naif-field--inline');
    const value = owner.querySelector('[naifFieldValue]') as HTMLElement;
    expect(value.classList).toContain('naif-field__value');
    expect(value.classList).not.toContain('naif-field__value--control');
    expect(value.closest('.naif-field__plate')).toBeTruthy();
    expect(owner.querySelector('label')?.hasAttribute('for'), 'nothing to point at').toBe(false);
    const scope = field('scope').querySelector('[naifFieldValue]') as HTMLElement;
    expect(scope.classList, 'a control slot is marked apart').toContain(
      'naif-field__value--control',
    );
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/Owner node/);
    warn.mockRestore();
  });

  it('a field without a label draws none; its control keeps its own name', () => {
    const { field } = build();
    expect(field('nameless').querySelector('label')).toBeNull();
    expect(field('nameless').querySelector('input')?.getAttribute('aria-label')).toBe('Filter');
  });

  it('an error list says its first', () => {
    const { fixture, field } = build();
    const error = () => field('errors').querySelector('.naif-field__error');
    expect(error()?.textContent?.trim()).toBe('Required.');
    fixture.componentInstance.errors.set(null);
    fixture.detectChanges();
    expect(error()).toBeNull();
  });

  it('[mono] sets the mono face, opt-in', () => {
    const { fixture, field } = build();
    const input = field('errors').querySelector('input') as HTMLInputElement;
    expect(input.classList).not.toContain('naif-input--mono');
    fixture.componentInstance.mono.set(true);
    fixture.detectChanges();
    expect(input.classList).toContain('naif-input--mono');
  });

  it('stacked by default; inline marks the host', () => {
    const fixture = TestBed.createComponent(NaifField);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).not.toContain('naif-field--inline');
    fixture.componentRef.setInput('layout', 'inline');
    fixture.detectChanges();
    expect(el.classList).toContain('naif-field--inline');
  });

  it('comfortable is the default density; compact marks the host', () => {
    const f = TestBed.createComponent(Density);
    f.detectChanges();
    const host = f.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.naif-field--compact').length).toBe(0);
    const one = TestBed.createComponent(NaifField);
    one.componentRef.setInput('layout', 'inline');
    one.componentRef.setInput('density', 'compact');
    one.detectChanges();
    expect((one.nativeElement as HTMLElement).classList).toContain('naif-field--compact');
    expect(one.componentInstance.density()).toBe('compact');
  });

  it('provideNaifFieldDefaults sets it for a whole form; a row opts back out', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideNaifFieldDefaults({ density: 'compact' })],
    });
    const f = TestBed.createComponent(Density);
    f.detectChanges();
    const rows = (f.nativeElement as HTMLElement).querySelectorAll('naif-field');
    expect(rows[0].classList).toContain('naif-field--compact');
    expect(rows[1].classList).not.toContain('naif-field--compact');
  });

  it('the hint still describes its control in an inline row', () => {
    const f = TestBed.createComponent(Density);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const hint = el.querySelector('.naif-field__hint') as HTMLElement;
    const described = el.querySelector('input')?.getAttribute('aria-describedby') ?? '';
    expect(described.split(' ')).toContain(hint.id);
  });
});

describe('NaifInput and NaifControlSizeDirective (K-61)', () => {
  afterEach(() => naifForgetWarnings());

  it('a size comes from the control, else the field, else a [naifControlSize] round them', () => {
    const fixture = TestBed.createComponent(Sizes);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const size = (cls: string) =>
      el.querySelector(`naif-field.${cls}`)?.getAttribute('data-naif-size');
    expect(size('inherits')).toBe('sm');
    expect(size('field-own')).toBe('lg');
    expect(size('control-own')).toBe('md');
    const block = el.querySelector('[naifControlSize]') as HTMLElement;
    expect(block.style.getPropertyValue('--naif-control-h')).toBe('var(--nf-control-s)');
  });

  it('outside a field the control draws the plate itself, at its size', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Sizes);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const alone = el.querySelector('input.alone') as HTMLInputElement;
    expect(alone.classList).toContain('naif-alone');
    expect(alone.getAttribute('data-naif-size')).toBe('sm');
    expect(el.querySelector('input.alone-own')?.getAttribute('data-naif-size')).toBe('lg');
    const inField = el.querySelector('naif-field input') as HTMLInputElement;
    expect(inField.classList).not.toContain('naif-alone');
    expect(inField.hasAttribute('data-naif-size')).toBe(false);
    const select = el.querySelector('select.alone-select') as HTMLSelectElement;
    expect(select.classList).toContain('naif-input');
    expect(select.options.length, 'its options are given back').toBe(1);
    const said = warn.mock.calls.map((c) => String(c[0]));
    expect(
      said.filter((w) => w.startsWith('[naif-field]')),
      'named: no word',
    ).toEqual([]);
    warn.mockRestore();
  });

  it('a nameless control outside a field says so in development', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Nameless);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/has no label/);
    warn.mockRestore();
  });

  it('a placeholder or a title names an input or a textarea; a blank one does not', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const said = async (type: Type<unknown>) => {
      naifForgetWarnings();
      warn.mockClear();
      const fixture = TestBed.createComponent(type);
      fixture.detectChanges();
      await fixture.whenStable();
      return warn.mock.calls.map((c) => String(c[0])).filter((w) => /has no label/.test(w));
    };
    expect(await said(LastResortNames)).toEqual([]);
    expect((await said(BlankPlaceholder)).length).toBe(1);
    warn.mockRestore();
  });
});
