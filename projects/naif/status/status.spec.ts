import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifStatus, NaifStatusState } from './status';

@Component({
  imports: [NaifStatus],
  template: `
    <naif-status
      [state]="state()"
      [rollup]="rollup()"
      [stale]="stale()"
      [asOf]="asOf()"
      [srLabel]="srLabel()"
      >{{ words() }}</naif-status
    >
  `,
})
class Host {
  state = signal<NaifStatusState>('ok');
  rollup = signal(false);
  stale = signal(false);
  asOf = signal<Date | string | null>(null);
  srLabel = signal('');
  words = signal('Running');
}

const STATES: NaifStatusState[] = ['ok', 'info', 'pending', 'off', 'watch', 'critical', 'unknown'];

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const status = (fixture.nativeElement as HTMLElement).querySelector('naif-status') as HTMLElement;
  return { fixture, host: fixture.componentInstance, status };
}

describe('NaifStatus', () => {
  it('draws a hidden mark before the words', () => {
    const { status } = setup();
    const mark = status.querySelector('.naif-status__mark') as HTMLElement;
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
      expect(status.classList, `${state} has its class`).toContain(`naif-status--${state}`);
      const others = STATES.filter((s) => s !== state).map((s) => `naif-status--${s}`);
      for (const other of others)
        expect(status.classList.contains(other), `${state} is not ${other}`).toBe(false);
    }
  });

  it('a rollup keeps the state class and adds the ring', () => {
    const { fixture, host, status } = setup();
    host.state.set('critical');
    host.rollup.set(true);
    fixture.detectChanges();
    expect(status.classList).toContain('naif-status--critical');
    expect(status.classList).toContain('naif-status--rollup');
  });

  it('stale data is never green: ok is drawn as unknown', () => {
    const { fixture, host, status } = setup();
    host.asOf.set(new Date(2026, 11, 1, 11, 46));
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.classList, 'stale ok is unknown').toContain('naif-status--unknown');
    expect(status.classList.contains('naif-status--ok'), 'stale ok is not ok').toBe(false);
    expect(status.classList).toContain('naif-status--stale');

    host.stale.set(false);
    fixture.detectChanges();
    expect(status.classList, 'fresh again, ok again').toContain('naif-status--ok');
  });

  it('stale data of any state is drawn as unknown', () => {
    const { fixture, host, status } = setup();
    host.state.set('critical');
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.classList).toContain('naif-status--unknown');
    expect(status.classList.contains('naif-status--critical')).toBe(false);
  });

  it('asOf reads "· as of HH:mm" in local time, with the ISO UTC instant on hover', () => {
    const { fixture, host, status } = setup();
    const day = new Date();
    const when = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 11, 46, 0);
    host.asOf.set(when);
    fixture.detectChanges();
    const asOf = status.querySelector('.naif-status__as-of') as HTMLElement;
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
    expect(status.querySelector('.naif-status__as-of')).toBeNull();
    host.asOf.set('not a date');
    fixture.detectChanges();
    expect(status.querySelector('.naif-status__as-of')).toBeNull();
  });

  it('stale with no time still says so, in words: never only "Running"', () => {
    const { fixture, host, status } = setup();
    host.stale.set(true);
    fixture.detectChanges();
    expect(status.querySelector('.naif-status__as-of')?.textContent?.trim()).toBe('· out of date');
    expect(
      status.textContent?.replace(/\s+/g, ' ').trim(),
      'a space before the dot: never "Running· out of date"',
    ).toMatch(/\S · out of date$/);
  });

  it('srLabel adds the state word for a screen reader only', () => {
    const { fixture, host, status } = setup();
    expect(status.querySelector('.naif-status__sr')).toBeNull();
    host.state.set('watch');
    host.words.set('CPU 71%');
    host.srLabel.set('Watch');
    fixture.detectChanges();
    const sr = status.querySelector('.naif-status__sr') as HTMLElement;
    expect(sr.textContent).toBe('Watch: ');
    expect(status.textContent?.trim()).toBe('Watch: CPU 71%');
  });
});
