import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifModal } from '@akcelik/naif/modal';
import { NaifRadio, NaifRadioGroup } from './radio';

/** Radios written by an @for in a form, in a layer drawn when it opens (K-70). */
@Component({
  imports: [NaifRadio, NaifRadioGroup, ReactiveFormsModule, NaifModal],
  template: `
    <naif-modal heading="Add a source" [open]="open()">
      <form [formGroup]="form">
        <naif-radio-group aria-label="Provider" formControlName="kind">
          @for (t of kinds; track t.value) {
            <naif-radio [value]="t.value">{{ t.label }}</naif-radio>
          }
        </naif-radio-group>
      </form>
    </naif-modal>
  `,
})
class Layered {
  open = signal(false);
  kinds = [
    { value: 'ad', label: 'Active Directory' },
    { value: 'ldap', label: 'LDAP' },
  ];
  form = new FormGroup({ kind: new FormControl<string | null>(null) });
}

/** Values that are numbers, in a form that holds numbers (review R-38). */
@Component({
  imports: [NaifRadio, NaifRadioGroup, ReactiveFormsModule],
  template: `
    <naif-radio-group aria-label="Copies" [formControl]="copies">
      <naif-radio [value]="1">One copy</naif-radio>
      <naif-radio [value]="2">Two copies</naif-radio>
    </naif-radio-group>
    <naif-radio-group aria-label="Written" [formControl]="written">
      <naif-radio value="1">One copy</naif-radio>
      <naif-radio value="2">Two copies</naif-radio>
    </naif-radio-group>
  `,
})
class Typed {
  copies = new FormControl<number | null>(2);
  written = new FormControl<number | null>(2);
}

@Component({
  imports: [NaifRadio, NaifRadioGroup, ReactiveFormsModule],
  template: `
    <naif-radio-group ariaLabel="Migration" [(value)]="migration" [disabled]="disabled()">
      <naif-radio value="live">Live migration</naif-radio>
      <naif-radio value="quick">Quick migration</naif-radio>
      <naif-radio value="cold" [disabled]="coldOff()" [disabledReason]="reason()"
        >Cold migration</naif-radio
      >
    </naif-radio-group>
    <naif-radio-group aria-label="Placement" [formControl]="control">
      <naif-radio value="any">Any host</naif-radio>
      <naif-radio value="preferred">Preferred owners</naif-radio>
    </naif-radio-group>
  `,
})
class Host {
  migration = signal<string | null>('live');
  disabled = signal(false);
  reason = signal('Requires Hyper-V Administrator role');
  coldOff = signal(true);
  control = new FormControl<string | null>('preferred');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const groups = el.querySelectorAll<HTMLElement>('naif-radio-group');
  const radios = (g: number) =>
    Array.from(groups[g].querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  return { fixture, host: fixture.componentInstance, el, groups, radios };
}

describe('NaifRadioGroup and NaifRadio', () => {
  afterEach(() => naifForgetWarnings());

  it('waits for every radio’s value before it compares, in a layer drawn later (K-70)', async () => {
    const fixture = TestBed.createComponent(Layered);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.open.set(true);
    fixture.componentInstance.form.setValue({ kind: 'ldap' });
    await fixture.whenStable();
    const radios = [...document.querySelectorAll<HTMLInputElement>('naif-radio input')];
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
  });

  it('keeps the type of its values: a number in, a number out (R-38)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Typed);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const radios = [
      ...el.querySelectorAll<HTMLInputElement>('naif-radio-group')[0].querySelectorAll('input'),
    ];
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
    radios[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.copies.value).toBe(1);
    expect(
      warn.mock.calls.map((c) => String(c[0])).join('\n'),
      'a string radio never matches a number: it says so',
    ).toMatch(/\[naif-radio-group\] The value 2 \(number\) matches no radio.*\[value\]="2"/);
    warn.mockRestore();
  });

  it('the group is a named radiogroup; its radios are native and share one name', () => {
    const { groups, radios } = setup();
    expect(groups[0].getAttribute('role')).toBe('radiogroup');
    expect(groups[0].getAttribute('aria-label'), 'label input').toBe('Migration');
    expect(groups[1].getAttribute('aria-label'), 'plain aria-label').toBe('Placement');

    const names = new Set(radios(0).map((r) => r.name));
    expect(names.size, 'one name in the group').toBe(1);
    expect(radios(0)[0].name, 'groups do not share a name').not.toBe(radios(1)[0].name);
    expect(radios(0).map((r) => r.value)).toEqual(['live', 'quick', 'cold']);
  });

  it('checks the radio that holds the value, and draws its dot', () => {
    const { groups, radios } = setup();
    expect(radios(0).map((r) => r.checked)).toEqual([true, false, false]);
    const hosts = groups[0].querySelectorAll('naif-radio');
    expect(hosts[0].classList).toContain('naif-radio--checked');
    expect(hosts[1].classList).not.toContain('naif-radio--checked');
  });

  it('choosing a radio sets the group value; the page setting it moves the check', () => {
    const { fixture, host, radios } = setup();
    radios(0)[1].click();
    fixture.detectChanges();
    expect(host.migration(), 'value after click').toBe('quick');
    expect(radios(0).map((r) => r.checked)).toEqual([false, true, false]);

    host.migration.set('live');
    fixture.detectChanges();
    expect(radios(0).map((r) => r.checked)).toEqual([true, false, false]);

    host.migration.set(null);
    fixture.detectChanges();
    expect(
      radios(0).some((r) => r.checked),
      'nothing checked',
    ).toBe(false);
  });

  it('a reason keeps the radio focusable, says why and the choice does not move', () => {
    const { fixture, host, groups, radios } = setup();
    const cold = radios(0)[2];
    expect(cold.disabled, 'stays focusable').toBe(false);
    expect(cold.getAttribute('aria-disabled')).toBe('true');
    // The reason is the Naif tooltip's, for the whole row (spec §17).
    expect(cold.hasAttribute('title'), 'no native title').toBe(false);
    const tips = TestBed.inject(NaifTooltips);
    expect(cold.getAttribute('aria-describedby'), 'described by the tooltip').toBe(tips.id);
    (cold.closest('label') as HTMLElement).dispatchEvent(new MouseEvent('pointerenter'));
    expect(tips.element!.textContent).toBe('Requires Hyper-V Administrator role');
    (cold.closest('label') as HTMLElement).dispatchEvent(new MouseEvent('pointerleave'));
    expect(groups[0].querySelectorAll('naif-radio')[2].classList).toContain('naif-radio--off');

    cold.click();
    fixture.detectChanges();
    expect(host.migration(), 'value unchanged').toBe('live');
    expect(radios(0).map((r) => r.checked)).toEqual([true, false, false]);
  });

  it('a reason alone never disables the radio (K-64)', () => {
    const { fixture, host, radios } = setup();
    host.coldOff.set(false);
    fixture.detectChanges();
    const cold = radios(0)[2];
    expect(cold.getAttribute('aria-disabled')).toBeNull();
    expect(cold.hasAttribute('aria-describedby')).toBe(false);
    cold.click();
    fixture.detectChanges();
    expect(host.migration()).toBe('cold');
  });

  it('a disabled group disables every radio natively', () => {
    const { fixture, host, radios } = setup();
    host.disabled.set(true);
    host.reason.set('');
    fixture.detectChanges();
    expect(radios(0).every((r) => r.disabled)).toBe(true);
  });

  it('works with a FormControl: reads, writes and disables', () => {
    const { fixture, host, radios } = setup();
    expect(
      radios(1).map((r) => r.checked),
      'initial value',
    ).toEqual([false, true]);

    radios(1)[0].click();
    fixture.detectChanges();
    expect(host.control.value).toBe('any');

    host.control.setValue('preferred');
    fixture.detectChanges();
    expect(radios(1).map((r) => r.checked)).toEqual([false, true]);

    host.control.disable();
    fixture.detectChanges();
    expect(radios(1).every((r) => r.disabled)).toBe(true);
  });
});

/** Two groups of one name, and names the page writes on the element (K-73). */
@Component({
  imports: [NaifRadio, NaifRadioGroup, NaifField, FormsModule],
  template: `
    <form>
      <naif-radio-group class="one" name="policy" [(ngModel)]="first">
        <naif-radio value="a">A</naif-radio>
        <naif-radio value="b">B</naif-radio>
      </naif-radio-group>
      <naif-radio-group class="two" name="policy" [(value)]="second">
        <naif-radio value="a">A</naif-radio>
        <naif-radio value="b">B</naif-radio>
      </naif-radio-group>
    </form>
    <span id="policy-word">Policy</span>
    <naif-radio-group class="static" aria-labelledby="policy-word">
      <naif-radio value="a">A</naif-radio>
    </naif-radio-group>
    <naif-radio-group class="bound" [attr.aria-labelledby]="labelId()">
      <naif-radio value="a">A</naif-radio>
    </naif-radio-group>
    <naif-field class="field" label="Policy" hint="Where it goes">
      <naif-radio-group aria-describedby="policy-word" [(value)]="second">
        <naif-radio value="a">A</naif-radio>
      </naif-radio-group>
    </naif-field>
  `,
})
class Named {
  first = 'a';
  second = signal<string | null>('b');
  labelId = signal<string | null>('policy-word');
}

describe('NaifRadioGroup: its name and the page’s (K-73)', () => {
  async function named() {
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const group = (cls: string) =>
      el.querySelector<HTMLElement>(`.${cls} naif-radio-group, naif-radio-group.${cls}`)!;
    const radios = (cls: string) => [...group(cls).querySelectorAll<HTMLInputElement>('input')];
    return { fixture, group, radios, host: fixture.componentInstance, el };
  }

  it('two groups of one name keep their own radios; the form still hears its own', async () => {
    const { fixture, radios, host } = await named();
    expect(radios('one')[0].name).not.toBe(radios('two')[0].name);
    expect(radios('one')[0].name.startsWith('policy-')).toBe(true);
    expect(radios('one')[0].checked).toBe(true);
    expect(radios('two')[1].checked).toBe(true);
    radios('one')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.first).toBe('b');
    expect(radios('two')[1].checked, 'the other group keeps its check').toBe(true);
    radios('two')[0].click();
    fixture.detectChanges();
    expect(radios('one')[1].checked).toBe(true);
    expect(host.second()).toBe('a');
  });

  it('keeps the page’s aria-labelledby, written or bound, and its aria-describedby', async () => {
    const { fixture, group, host, el } = await named();
    expect(group('static').getAttribute('aria-labelledby')).toBe('policy-word');
    expect(group('bound').getAttribute('aria-labelledby')).toBe('policy-word');
    host.labelId.set('elsewhere');
    fixture.detectChanges();
    expect(group('bound').getAttribute('aria-labelledby')).toBe('elsewhere');
    const hint = el.querySelector('naif-field.field .naif-field__hint')!;
    expect(group('field').getAttribute('aria-describedby')).toBe(`policy-word ${hint.id}`);
  });
});
