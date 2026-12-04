import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifChange } from './change';

@Component({
  imports: [NaifChange],
  template: `
    <naif-change class="both" from="v10.27" to="v10.28" mono />
    <naif-change class="added" to="1.4.2" />
    <naif-change class="removed" from="LACP" />
    <naif-change class="worded" from="16" to="24" [label]="said" />
  `,
})
class Host {
  said = (from: string, to: string) => `${from} → ${to} GB`;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const change = (name: string) => el.querySelector(`naif-change.${name}`) as HTMLElement;
  const sr = (name: string) => change(name).querySelector('.naif-change__sr')?.textContent?.trim();
  return { el, change, sr };
}

describe('NaifChange', () => {
  it('draws the old value, the arrow and the new one, hidden from a screen reader', () => {
    const { change } = setup();
    const c = change('both');
    expect(c.querySelector('.naif-change__from')?.textContent).toBe('v10.27');
    expect(c.querySelector('.naif-change__to')?.textContent).toBe('v10.28');
    expect(c.querySelector('naif-icon')?.getAttribute('aria-hidden')).toBe('true');
    for (const part of c.querySelectorAll('.naif-change__from, .naif-change__to')) {
      expect(part.getAttribute('aria-hidden')).toBe('true');
      // "16 GB" reads left to right in a right-to-left page too (D-3).
      expect(part.getAttribute('dir')).toBe('auto');
    }
    expect(c.classList).toContain('naif-change--mono');
  });

  it('says a sentence instead: from, to, set, removed', () => {
    const { sr } = setup();
    expect(sr('both')).toBe('from v10.27 to v10.28');
    expect(sr('added')).toBe('set to 1.4.2');
    expect(sr('removed')).toBe('LACP removed');
  });

  it('puts a quiet mark where nothing is left', () => {
    const { change } = setup();
    expect(change('removed').querySelector('.naif-change__gone')?.textContent).toBe('—');
    expect(change('added').querySelector('.naif-change__from')).toBeNull();
  });

  it('takes the consumer’s sentence', () => {
    const { sr } = setup();
    expect(sr('worded')).toBe('16 → 24 GB');
  });
});
