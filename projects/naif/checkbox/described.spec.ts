import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifControlDescription } from '@akcelik/naif/core';
import { NaifRadio, NaifRadioGroup } from '@akcelik/naif/radio';
import { NaifToggle } from '@akcelik/naif/toggle';
import { NaifCheckbox } from './checkbox';

/**
 * A choice that says more than its name: a description line under it, and
 * the page's own `aria-describedby` reaching the native control (review R-37).
 */
@Component({
  imports: [NaifCheckbox, NaifToggle, NaifRadio, NaifRadioGroup],
  template: `
    <p id="policy-note">Set by the cluster's maintenance policy.</p>
    <naif-checkbox
      description="Running VMs move first; saved VMs follow."
      aria-describedby="policy-note"
      >Live migrate on maintenance</naif-checkbox
    >
    <naif-toggle
      description="Fixes drift without asking."
      aria-describedby="policy-note"
      disabled
      disabledReason="Requires Compute Operator role"
      >Auto-remediate</naif-toggle
    >
    <naif-radio-group aria-label="Placement">
      <naif-radio value="any" description="The least-loaded node.">Any host</naif-radio>
      <naif-radio value="preferred" aria-describedby="policy-note">Preferred owners</naif-radio>
    </naif-radio-group>
  `,
})
class Described {}

function setup() {
  const fixture = TestBed.createComponent(Described);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const said = (input: HTMLInputElement) =>
    (input.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? `#${id}?`);
  return { el, said };
}

describe('Choices that describe themselves (R-37)', () => {
  it('a checkbox draws its description and says it, with the page’s own', () => {
    const { el, said } = setup();
    const host = el.querySelector('naif-checkbox')!;
    const input = host.querySelector('input')!;
    expect(said(input)).toEqual([
      "Set by the cluster's maintenance policy.",
      'Running VMs move first; saved VMs follow.',
    ]);
    expect(host.getAttribute('aria-describedby'), 'not left on the wrapper').toBeNull();
    const line = host.querySelector('.naif-checkbox__description')!;
    expect(line.closest('label'), 'outside the label: not part of the name').toBeNull();
  });

  it('a switch says its description, then why it cannot change', () => {
    const { el, said } = setup();
    const host = el.querySelector('naif-toggle')!;
    const input = host.querySelector('input')!;
    const words = said(input);
    expect(words.slice(0, 2)).toEqual([
      "Set by the cluster's maintenance policy.",
      'Fixes drift without asking.',
    ]);
    expect(words).toHaveLength(3);
    expect(host.getAttribute('aria-describedby')).toBeNull();
  });

  it('a radio does the same, each one its own', () => {
    const { el, said } = setup();
    const [any, preferred] = [...el.querySelectorAll<HTMLInputElement>('naif-radio input')];
    expect(said(any)).toEqual(['The least-loaded node.']);
    expect(said(preferred)).toEqual(["Set by the cluster's maintenance policy."]);
    expect(el.querySelector('naif-radio .naif-radio__description')?.closest('label')).toBeNull();
  });
});

/** UIStruct's own shape of the choices (K-61): the name, the slot, the card, the sizes. */
@Component({
  imports: [NaifCheckbox, NaifToggle, NaifRadio, NaifRadioGroup, NaifControlDescription],
  template: `
    <naif-checkbox class="named" [ariaLabel]="name()" aria-label="Written" />
    <naif-checkbox class="written" aria-label="Written" />
    <naif-checkbox class="slot" [tabIndex]="-1"
      >Open the ports
      <span naifControlDescription>The <strong>host firewall</strong> rules.</span></naif-checkbox
    >
    <naif-toggle class="slot" ariaLabel="Auto-remediate"
      ><span naifControlDescription>Fixes <em>drift</em>.</span></naif-toggle
    >
    <naif-radio-group class="cards" ariaLabel="Placement" variant="card" [(value)]="placement">
      <naif-radio value="any" icon="host" description="The least-loaded node.">Any host</naif-radio>
      <naif-radio value="preferred" icon="pin"
        >Preferred <span naifControlDescription>The <strong>owner list</strong>.</span></naif-radio
      >
    </naif-radio-group>
    <naif-radio-group class="plain" aria-label="Copies" [(value)]="copies">
      <naif-radio [value]="1" icon="host">One</naif-radio>
    </naif-radio-group>
  `,
})
class Uistruct {
  name = signal<string | null>('Select HV-01');
  placement = signal<string | null>('any');
  copies = signal<number | null>(null);
}

describe('The choices in UIStruct’s shape (K-61)', () => {
  function setup() {
    const fixture = TestBed.createComponent(Uistruct);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const said = (input: HTMLInputElement) =>
      (input.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? `#${id}?`);
    return { fixture, el, host: fixture.componentInstance, said };
  }

  it('ariaLabel names the input; the HTML aria-label still does, and ariaLabel wins', () => {
    const { fixture, el, host } = setup();
    const named = el.querySelector('naif-checkbox.named input')!;
    expect(named.getAttribute('aria-label')).toBe('Select HV-01');
    host.name.set(null);
    fixture.detectChanges();
    expect(named.getAttribute('aria-label'), 'the attribute when the input is empty').toBe(
      'Written',
    );
    expect(el.querySelector('naif-checkbox.written input')!.getAttribute('aria-label')).toBe(
      'Written',
    );
    expect(el.querySelector('naif-toggle input')!.getAttribute('aria-label')).toBe(
      'Auto-remediate',
    );
    expect(el.querySelector('naif-radio-group.cards')!.getAttribute('aria-label')).toBe(
      'Placement',
    );
    expect(el.querySelector('naif-radio-group.plain')!.getAttribute('aria-label')).toBe('Copies');
  });

  it('[naifControlDescription] is the description, with its markup, outside the label', () => {
    const { el, said } = setup();
    const box = el.querySelector('naif-checkbox.slot')!;
    expect(said(box.querySelector('input')!)).toEqual(['The host firewall rules.']);
    const line = box.querySelector('.naif-checkbox__description')!;
    expect(line.querySelector('strong')).toBeTruthy();
    expect(line.closest('label')).toBeNull();
    expect(box.querySelector('.naif-checkbox__label')?.textContent?.trim()).toBe('Open the ports');
    const toggle = el.querySelector('naif-toggle.slot')!;
    expect(said(toggle.querySelector('input')!)).toEqual(['Fixes drift.']);
    const [, preferred] = [...el.querySelectorAll<HTMLInputElement>('.cards input')];
    expect(said(preferred)).toEqual(['The owner list.']);
  });

  it('tabIndex takes the box out of the tab order', () => {
    const { el } = setup();
    expect(el.querySelector('naif-checkbox.slot input')!.getAttribute('tabindex')).toBe('-1');
    expect(el.querySelector('naif-checkbox.named input')!.hasAttribute('tabindex')).toBe(false);
  });

  it('variant card: tiles with their icon; a press anywhere on a tile chooses it', () => {
    const { fixture, el, host } = setup();
    const group = el.querySelector('naif-radio-group.cards')!;
    expect(group.classList).toContain('naif-radio-group--card');
    const tiles = [...group.querySelectorAll<HTMLElement>('naif-radio')];
    expect(tiles.every((t) => t.classList.contains('naif-radio--card'))).toBe(true);
    expect(tiles[0].querySelector('.naif-radio__icon svg')).toBeTruthy();
    expect(
      el.querySelector('naif-radio-group.plain .naif-radio__icon'),
      'no icon outside a card',
    ).toBeNull();
    (tiles[1].querySelector('.naif-radio__description') as HTMLElement).click();
    fixture.detectChanges();
    expect(host.placement()).toBe('preferred');
  });

  it('the group chooses with select(), and is touched; isDisabled merges the form', () => {
    const fixture = TestBed.createComponent(NaifRadioGroup<string>);
    const group = fixture.componentInstance;
    let changed: unknown;
    let touched = false;
    group.registerOnChange((v) => (changed = v));
    group.registerOnTouched(() => (touched = true));
    group.select('b');
    expect(group.value()).toBe('b');
    expect(changed).toBe('b');
    expect(touched).toBe(true);
    expect(group.isDisabled()).toBe(false);
    group.setDisabledState(true);
    expect(group.isDisabled()).toBe(true);
  });

  it('checkbox and toggle: isDisabled, and onToggle takes the native state', () => {
    for (const type of [NaifCheckbox, NaifToggle]) {
      const fixture = TestBed.createComponent<NaifCheckbox | NaifToggle>(type);
      fixture.detectChanges();
      const control = fixture.componentInstance;
      let changed: unknown;
      control.registerOnChange((v) => (changed = v));
      const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
      input.checked = true;
      control.onToggle({ target: input } as unknown as Event);
      expect(control.checked()).toBe(true);
      expect(changed).toBe(true);
      expect(control.isDisabled()).toBe(false);
      control.setDisabledState(true);
      expect(control.isDisabled()).toBe(true);
    }
  });
});
