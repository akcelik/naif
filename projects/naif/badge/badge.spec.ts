import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NaifBadge, NaifBadgeStatus } from './badge';
import { NaifStatusExtra, ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';

@Component({
  imports: [NaifBadge],
  template: `
    <naif-badge
      [status]="state()"
      [solid]="solid()"
      [tone]="tone()"
      [rollup]="rollup()"
      [stale]="stale()"
      [asOf]="asOf()"
      [label]="label()"
      >{{ words() }}</naif-badge
    >
  `,
})
class Host {
  state = signal<NaifBadgeStatus | NaifStatusExtra>('success');
  solid = signal(false);
  tone = signal('');
  rollup = signal(false);
  stale = signal(false);
  asOf = signal<Date | string | null>(null);
  label = signal('');
  words = signal('Running');
}

const STATES: (NaifBadgeStatus | NaifStatusExtra)[] = [
  'neutral',
  'accent',
  'success',
  'warning',
  'critical',
  'off',
  'pending',
  'unknown',
];

@Component({
  imports: [NaifBadge],
  template: `<naif-badge>Draft</naif-badge>`,
})
class Bare {}

@Component({
  imports: [NaifBadge, NaifStatusDot],
  template: `<naif-badge status="warning"><naif-status-dot status="warning" />Drift</naif-badge>`,
})
class WithDot {}

@Component({
  imports: [NaifBadge],
  template: `<naif-badge variant="warning">Drift</naif-badge
    ><naif-badge status="warning" tone="var(--x)" label="Drift">Drift</naif-badge>`,
})
class Borrowed {}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const status = (fixture.nativeElement as HTMLElement).querySelector('naif-badge') as HTMLElement;
  return { fixture, host: fixture.componentInstance, status };
}

describe('NaifBadge', () => {
  it('draws a hidden mark before the words', () => {
    const { status } = setup();
    const mark = status.querySelector('.naif-badge__mark') as HTMLElement;
    expect(mark, 'the mark').toBeTruthy();
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(status.firstElementChild, 'the mark comes first').toBe(mark);
    expect(status.textContent?.trim()).toBe('Running');
  });

  it('marks each state with its class, and only that one', () => {
    const { fixture, host, status } = setup();
    for (const state of STATES) {
      host.state.set(state);
      fixture.detectChanges();
      expect(status.classList, `${state} has its class`).toContain(`naif-badge--${state}`);
      const others = STATES.filter((s) => s !== state).map((s) => `naif-badge--${s}`);
      for (const other of others)
        expect(status.classList.contains(other), `${state} is not ${other}`).toBe(false);
    }
  });

  it("is neutral by default, as UIStruct's badge is", () => {
    const fixture = TestBed.createComponent(Bare);
    fixture.detectChanges();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('naif-badge')!;
    expect(badge.classList).toContain('naif-badge--neutral');
  });

  it('takes solid and tone and draws neither: no fill, no colour of its own', () => {
    const { fixture, host, status } = setup();
    host.state.set('critical');
    host.solid.set(true);
    host.tone.set('var(--prod-acc)');
    fixture.detectChanges();
    expect(status.classList, 'the state still draws').toContain('naif-badge--critical');
    expect(status.getAttribute('style'), 'no colour reaches the mark').toBeNull();
    expect(status.querySelector('.naif-badge__mark'), 'the dot stays').toBeTruthy();
  });

  it('a badge that holds its own icon or dot draws no mark of its own', () => {
    const fixture = TestBed.createComponent(WithDot);
    fixture.detectChanges();
    document.body.appendChild(fixture.nativeElement);
    const badge = (fixture.nativeElement as HTMLElement).querySelector('naif-badge')!;
    const mark = badge.querySelector('.naif-badge__mark') as HTMLElement;
    expect(getComputedStyle(mark).display).toBe('none');
    fixture.nativeElement.remove();
  });

  it('a rollup keeps the state class and adds the ring', () => {
    const { fixture, host, status } = setup();
    host.state.set('critical');
    host.rollup.set(true);
    fixture.detectChanges();
    expect(status.classList).toContain('naif-badge--critical');
    expect(status.classList).toContain('naif-badge--rollup');
  });

  it('stale data is never green: ok is drawn as unknown', () => {
    const { fixture, host, status } = setup();
    host.asOf.set(new Date(2026, 11, 1, 11, 46));
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.classList, 'stale ok is unknown').toContain('naif-badge--unknown');
    expect(status.classList.contains('naif-badge--success'), 'stale ok is not ok').toBe(false);
    expect(status.classList).toContain('naif-badge--stale');

    host.stale.set(false);
    fixture.detectChanges();
    expect(status.classList, 'fresh again, ok again').toContain('naif-badge--success');
  });

  it('stale data of any state is drawn as unknown', () => {
    const { fixture, host, status } = setup();
    host.state.set('critical');
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.classList).toContain('naif-badge--unknown');
    expect(status.classList.contains('naif-badge--critical')).toBe(false);
  });

  it('asOf reads "· as of HH:mm" in local time, with the ISO UTC instant on hover', () => {
    const { fixture, host, status } = setup();
    const day = new Date();
    const when = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 11, 46, 0);
    host.asOf.set(when);
    fixture.detectChanges();
    const asOf = status.querySelector('.naif-badge__as-of') as HTMLElement;
    const time = asOf.querySelector('time') as HTMLTimeElement;
    expect(asOf.textContent, 'local wall-clock time, 24-hour').toBe(' · as of 11:46');
    const iso = when.toISOString().replace('.000Z', 'Z');
    // The UTC instant is the Naif tooltip's (spec §9, §17), not a native title.
    expect(time.hasAttribute('title'), 'no native title').toBe(false);
    time.dispatchEvent(new MouseEvent('pointerenter'));
    const tip = TestBed.inject(NaifTooltips).element!;
    expect(tip.textContent, 'ISO 8601 in UTC').toBe(iso);
    expect(tip.textContent).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    time.dispatchEvent(new MouseEvent('pointerleave'));
    expect(time.getAttribute('datetime')).toBe(iso);
  });

  it('asOf takes an ISO string, and midnight is 00', () => {
    const { fixture, host, status } = setup();
    const day = new Date();
    const when = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 5, 0);
    host.asOf.set(when.toISOString());
    fixture.detectChanges();
    expect(status.querySelector('time')?.textContent).toBe('00:05');
  });

  it('no asOf, or an unreadable one, draws no time', () => {
    const { fixture, host, status } = setup();
    expect(status.querySelector('.naif-badge__as-of')).toBeNull();
    host.asOf.set('not a date');
    fixture.detectChanges();
    expect(status.querySelector('.naif-badge__as-of')).toBeNull();
  });

  it('stale with no time still says so, in words: never only "Running"', () => {
    const { fixture, host, status } = setup();
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.querySelector('.naif-badge__as-of')?.textContent?.trim()).toBe('· out of date');
    expect(
      status.textContent?.replace(/\s+/g, ' ').trim(),
      'a space before the dot: never "Running· out of date"',
    ).toMatch(/\S · out of date$/);
  });

  it('label adds the state word for a screen reader only', () => {
    const { fixture, host, status } = setup();
    expect(status.querySelector('.naif-badge__sr')).toBeNull();
    host.state.set('warning');
    host.words.set('CPU 71%');
    host.label.set('Watch');
    fixture.detectChanges();
    const sr = status.querySelector('.naif-badge__sr') as HTMLElement;
    expect(sr.textContent).toBe('Watch: ');
    expect(status.textContent?.trim()).toBe('Watch: CPU 71%');
  });

  it("tells in development when it is written as a sibling is: variant is the button's, status is its own", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Borrowed);
    fixture.detectChanges();
    await fixture.whenStable();
    const said = warn.mock.calls.map((c) => String(c[0]));
    expect(said, 'only the borrowed name is told; its own inputs are not').toHaveLength(1);
    expect(said[0]).toContain('<naif-badge> has no "variant" input');
    expect(said[0]).toContain('did you mean "status"');
    warn.mockRestore();
    naifForgetWarnings();
  });
});
