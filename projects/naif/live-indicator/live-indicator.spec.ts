import { TestBed } from '@angular/core/testing';
import { NaifLiveIndicator } from './live-indicator';

function build(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifLiveIndicator);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('NaifLiveIndicator', () => {
  it('is a polite status region', () => {
    const { el } = build();
    expect(el.getAttribute('role')).toBe('status');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });

  it('changes its words and its status mark with the state', () => {
    const cases: [string, string, string][] = [
      ['live', 'Live', 'naif-status--ok'],
      ['connecting', 'Connecting…', 'naif-status--pending'],
      ['reconnecting', 'Reconnecting…', 'naif-status--watch'],
      ['paused', 'Paused', 'naif-status--off'],
    ];
    for (const [state, text, status] of cases) {
      const { el } = build({ state });
      expect(el.querySelector('.naif-live__text')?.textContent?.trim()).toBe(text);
      expect(el.querySelector('naif-status')?.classList).toContain(status);
      expect(el.getAttribute('data-state')).toBe(state);
    }
  });

  it('never draws stale as healthy: the unknown ring, with the time it was read', () => {
    const { el } = build({ state: 'stale', updatedAt: Date.now() - 3 * 60_000 });
    const status = el.querySelector('naif-status')!;
    expect(status.classList).toContain('naif-status--unknown');
    expect(status.querySelector('time')).toBeTruthy();
    expect(el.querySelector('naif-status time')?.getAttribute('datetime')).toMatch(/Z$/);
  });

  it('says how often a live view updates', () => {
    expect(build({ state: 'live', interval: 5000 }).el.textContent).toContain(
      'Live · updates every 5 s',
    );
  });

  it('reads a stale view as a relative time', () => {
    const at = (min: number) => Date.now() - min * 60_000;
    expect(build({ state: 'stale', updatedAt: at(3) }).el.textContent).toContain(
      'Last updated 3 min ago',
    );
    expect(build({ state: 'stale', updatedAt: at(125) }).el.textContent).toContain(
      'Last updated 2 h ago',
    );
    expect(build({ state: 'stale', updatedAt: Date.now() - 5_000 }).el.textContent).toContain(
      'Last updated just now',
    );
  });

  it('takes any word from labels', () => {
    const { el } = build({
      state: 'reconnecting',
      labels: { reconnecting: 'Yeniden bağlanıyor…' },
    });
    expect(el.textContent).toContain('Yeniden bağlanıyor…');
  });
});
