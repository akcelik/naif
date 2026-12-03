import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifRadio, NaifRadioGroup } from '@akcelik/naif/radio';
import { NaifSwitch } from '@akcelik/naif/switch';
import { NaifCheckbox } from './checkbox';

/**
 * A choice that says more than its name: a description line under it, and
 * the page's own `aria-describedby` reaching the native control (review R-37).
 */
@Component({
  imports: [NaifCheckbox, NaifSwitch, NaifRadio, NaifRadioGroup],
  template: `
    <p id="policy-note">Set by the cluster's maintenance policy.</p>
    <naif-checkbox
      description="Running VMs move first; saved VMs follow."
      aria-describedby="policy-note"
      >Live migrate on maintenance</naif-checkbox
    >
    <naif-switch
      description="Fixes drift without asking."
      aria-describedby="policy-note"
      disabledReason="Requires Compute Operator role"
      >Auto-remediate</naif-switch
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
    const host = el.querySelector('naif-switch')!;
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
