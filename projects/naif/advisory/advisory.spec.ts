import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifButton } from '@akcelik/naif/button';
import { NaifAdvisory, NaifAdvisoryTone } from './advisory';

@Component({
  imports: [NaifAdvisory, NaifButton],
  template: `
    <naif-advisory [tone]="tone()" [label]="label()">
      No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
      <button naif-button variant="quiet">Assign policy</button>
    </naif-advisory>
    <naif-advisory id="plain">Witness disk is on the same CSV as the VMs.</naif-advisory>
  `,
})
class Host {
  tone = signal<NaifAdvisoryTone>('watch');
  label = signal('');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const el = root.querySelector('naif-advisory') as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, root };
}

describe('NaifAdvisory', () => {
  it('is a note', () => {
    const { el } = setup();
    expect(el.getAttribute('role')).toBe('note');
    expect(el.hasAttribute('aria-live'), 'not a live region').toBe(false);
  });

  it('the warning triangle and the LABEL “Advisory”, in English for its capitals', () => {
    const { el } = setup();
    const icon = el.querySelector('naif-icon')!;
    expect(icon.querySelector('svg')!.getAttribute('aria-hidden'), 'the label says it').toBe(
      'true',
    );
    expect(icon.getAttribute('style')).toContain('16px');
    const label = el.querySelector('.naif-advisory__label')!;
    expect(label.textContent!.trim()).toBe('Advisory');
    expect(label.getAttribute('lang')).toBe('en');
  });

  it('the sentence in its place, the action on the right', () => {
    const { el } = setup();
    expect(el.querySelector('.naif-advisory__text')!.textContent).toContain(
      'No Storage QoS policy is assigned',
    );
    const action = el.querySelector('.naif-advisory__action')!;
    expect(action.querySelector('button[naif-button]')!.textContent).toContain('Assign policy');
    expect(el.querySelector('.naif-advisory__text button'), 'not inside the sentence').toBeNull();
  });

  it('without an action the slot is empty', () => {
    const { root } = setup();
    expect(root.querySelector('#plain .naif-advisory__action')!.children.length).toBe(0);
  });

  it('critical: its own mark and colour', () => {
    const { fixture, host, el } = setup();
    const watchIcon = el.querySelector('naif-icon svg')!.innerHTML;
    host.tone.set('critical');
    fixture.detectChanges();
    expect(el.classList).toContain('naif-advisory--critical');
    expect(el.querySelector('naif-icon svg')!.innerHTML, 'another mark').not.toBe(watchIcon);
  });

  it('a label of its own replaces the word, in the page’s language', () => {
    const { fixture, host, el } = setup();
    host.label.set('Öneri');
    fixture.detectChanges();
    const label = el.querySelector('.naif-advisory__label')!;
    expect(label.textContent!.trim()).toBe('Öneri');
    expect(label.hasAttribute('lang')).toBe(false);
  });
});
