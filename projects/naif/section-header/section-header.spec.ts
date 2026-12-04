import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifSectionHeader,
  NaifSectionHeaderActions,
  NaifSectionHeaderMeta,
} from './section-header';

function make(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(NaifSectionHeader);
  fixture.componentRef.setInput('heading', 'Proxy');
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

@Component({
  imports: [NaifSectionHeader, NaifSectionHeaderMeta, NaifSectionHeaderActions],
  template: `
    <naif-section-header heading="Proxy" [headingLevel]="3">
      <span naifSectionHeaderMeta class="meta">Tested</span>
      <button naifSectionHeaderActions class="act">Edit…</button>
      <p class="more">Applies to updates and telemetry.</p>
    </naif-section-header>
  `,
})
class SlotHost {}

describe('NaifSectionHeader', () => {
  it('is a real heading at the given level, h2 by default', () => {
    expect(make({}).querySelector('h2')?.textContent?.trim()).toBe('Proxy');
    expect(make({ headingLevel: 3 }).querySelector('h3')).toBeTruthy();
    expect(make({ headingLevel: 6 }).querySelector('h6')).toBeTruthy();
    // Not a div with a role, and never a separator.
    expect(make({ headingLevel: 4 }).querySelector('[role]')).toBeNull();
  });

  it('keeps the level apart from the look', () => {
    const el = make({ headingLevel: 3, appearance: 'overline' });
    expect(el.querySelector('h3')).toBeTruthy();
    expect(el.classList).toContain('naif-section-header--overline');
  });

  it('writes the description as a paragraph, and nothing when empty', () => {
    expect(
      make({ description: 'How the appliance reaches the internet.' }).querySelector('p')
        ?.textContent,
    ).toContain('How the appliance');
    expect(make({}).querySelector('p')).toBeNull();
  });

  it('draws the rule under it only when asked', () => {
    expect(make({}).classList).not.toContain('naif-section-header--divider');
    expect(make({ divider: true }).classList).toContain('naif-section-header--divider');
  });

  it('puts meta on the heading line, actions at its end, the rest after', () => {
    const fixture = TestBed.createComponent(SlotHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(
      el.querySelector('.naif-section-header__row .naif-section-header__meta .meta'),
    ).toBeTruthy();
    expect(
      el.querySelector('.naif-section-header__row .naif-section-header__actions .act'),
    ).toBeTruthy();
    const more = el.querySelector('.more')!;
    expect(more.parentElement?.classList).toContain('naif-section-header');
  });
});
