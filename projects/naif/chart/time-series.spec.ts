import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifProblem } from '@akcelik/naif/empty-state';
import { NaifChartState } from './chart-state';
import {
  NaifChartEvent,
  NaifChartPoint,
  NaifChartRange,
  NaifTimedSeries,
  NaifChartUnit,
} from './chart-model';
import { NAIF_CHART_TEXT, NAIF_CHART_TEXT_EN, provideNaifChartText } from './chart-text';
import { NaifTimeSeries } from './time-series';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 10, 1);
const NOW = T0 + DAY;
const clock = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
/** A moment with its day, as the keyboard's reading says it over a window of two days. */
const dayClock = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Every `step` over the last day, `at(t)` the value. */
function day(step: number, at: (t: number) => number | null): NaifChartPoint[] {
  const out: NaifChartPoint[] = [];
  for (let t = NOW - DAY + step; t <= NOW; t += step) out.push({ t, v: at(t) });
  return out;
}

/** Memory 50%, 80% from 08:00 to 12:00 (of the day before NOW); CPU 30%. Every 5 min: unsampled. */
const MEMORY = day(5 * MIN, (t) => (t >= T0 + 8 * HOUR && t < T0 + 12 * HOUR ? 80 : 50));
const CPU = day(5 * MIN, () => 30);
/** 07:55 at 50, 08:00 at 80: the line meets 70 two thirds of the way. */
const CROSSING = T0 + 7 * HOUR + 55 * MIN + (2 / 3) * 5 * MIN;
const LOST = NOW - 2 * HOUR - 20 * MIN;

@Component({
  imports: [NaifTimeSeries, NaifChartState],
  template: `<naif-time-series
    title="Memory and CPU"
    context="DC2.TnD.CL.01"
    [series]="series()"
    [unit]="unit()"
    [guardrail]="guardrail()"
    [guardrailStatus]="status()"
    [events]="events()"
    [now]="now"
    [staleFrom]="stale()"
    [interval]="interval()"
    [loading]="loading()"
    [problem]="problem()"
    (retry)="retried = retried + 1"
    [(range)]="range"
    [(scrub)]="scrub"
    [(table)]="table"
  >
    @if (state()) {
      <p naifChartState class="projected">Collector unreachable <button>Retry</button></p>
    }
  </naif-time-series>`,
})
class Host {
  now = NOW;
  series = signal<NaifTimedSeries[]>([
    { name: 'Memory', points: MEMORY },
    { name: 'CPU', points: CPU },
  ]);
  unit = signal<NaifChartUnit>('percent');
  guardrail = signal<number | null>(70);
  status = signal<'warning' | 'critical'>('warning');
  events = signal<NaifChartEvent[]>([{ t: LOST, label: 'HV-DC2-N05 lost' }]);
  stale = signal<number | null>(null);
  interval = signal<number | null>(null);
  loading = signal(false);
  problem = signal<NaifProblem | null>(null);
  retried = 0;
  state = signal(false);
  range = signal<NaifChartRange>('24h');
  scrub = signal<number | null>(null);
  table = signal(false);
}

/** A page that gives no `now`, whose server's clock runs ahead of the browser's (review §6). */
@Component({
  imports: [NaifTimeSeries],
  template: `<naif-time-series title="CPU" [series]="series" />`,
})
class Ahead {
  // Five-minute samples to 90 s past the browser's now; the last one is 44%.
  series: NaifTimedSeries[] = [
    {
      name: 'CPU',
      points: Array.from({ length: 12 }, (_, i) => ({
        t: Date.now() + 90_000 - (11 - i) * 5 * MIN,
        v: i === 11 ? 44 : 20,
      })),
    },
  ];
}

/** A chart whose read fails, on a page that never listens to (retry) (K-73). */
@Component({
  imports: [NaifTimeSeries],
  template: `<naif-time-series
    title="Memory"
    [series]="series()"
    [now]="now"
    [problem]="problem"
  />`,
})
class Unheard {
  now = NOW;
  series = signal<NaifTimedSeries[]>([]);
  problem: NaifProblem = { kind: 'error', source: 'HV-DC2-N05', errorKind: 'WinRM timeout' };
}

function setup(init: (h: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  render();
  const el = fixture.nativeElement as HTMLElement;
  const words = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const plot = () => el.querySelector<HTMLElement>('.naif-time-series__plot')!;
  const key = (k: string) => {
    plot().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    render();
  };
  const paths = (cls = '') =>
    [...el.querySelectorAll<SVGPathElement>(`path.naif-time-series__line${cls}`)].map((p) =>
      p.getAttribute('class')!,
    );
  const labels = () => [...el.querySelectorAll('.naif-time-series__label')];
  return { fixture, host: fixture.componentInstance, el, render, words, plot, key, paths, labels };
}

describe('NaifTimeSeries', () => {
  it('is an image named by its summary: what it shows, the crossing, the event (§20)', () => {
    const { plot } = setup();
    expect(plot().getAttribute('role')).toBe('img');
    expect(plot().getAttribute('tabindex'), 'focusable').toBe('0');
    const label = plot().getAttribute('aria-label')!;
    expect(label).toContain('Memory and CPU of DC2.TnD.CL.01 over the last 24 hours.');
    expect(label, 'the crossing, computed exactly').toContain(
      `Memory crosses the 70% guardrail at ${clock.format(CROSSING)}.`,
    );
    expect(label).toContain(`HV-DC2-N05 lost at ${clock.format(LOST)}.`);
    expect(label).toContain('arrow keys');
    expect(
      plot().querySelector('svg')!.getAttribute('aria-hidden'),
      'the drawing itself is hidden',
    ).toBe('true');
  });

  it('says so when no series crosses the guardrail', () => {
    const { plot } = setup((h) => h.guardrail.set(90));
    expect(plot().getAttribute('aria-label')).toContain('No series crosses the 90% guardrail.');
  });

  it('draws series in ink, telling them apart by form; cuts the breach out in the status colour', () => {
    const { paths, host, render } = setup();
    expect(paths('--1').length, 'memory: under, over, under').toBe(3);
    expect(paths('--2').length, 'CPU: one line').toBe(1);
    expect(paths('--warning').length, 'one breach').toBe(1);
    expect(paths('--warning')[0]).toContain('naif-time-series__line--1');
    host.status.set('critical');
    render();
    expect(paths('--critical').length, 'a critical guardrail breaches red').toBe(1);
    expect(paths('--warning').length).toBe(0);
  });

  it('keeps the dashes running across the cut', () => {
    const { el } = setup();
    const offsets = [...el.querySelectorAll('path.naif-time-series__line--1')].map((p) =>
      Number(p.getAttribute('stroke-dashoffset')),
    );
    expect(offsets[0]).toBe(0);
    expect(offsets[1]).toBeGreaterThan(0);
    expect(offsets[2]).toBeGreaterThan(offsets[1]);
  });

  it('draws the guardrail with its label on the left, and the breach peak in words', () => {
    const { el, words } = setup();
    expect(el.querySelector('.naif-time-series__guardrail')).not.toBeNull();
    expect(words(el.querySelector('.naif-time-series__guardrail-label'))).toBe('Guardrail 70%');
    const peak = el.querySelector('.naif-time-series__peak')!;
    expect(words(peak), 'colour never alone: the value too').toBe('80%');
    expect(peak.getAttribute('class')).toContain('naif-time-series__peak--warning');
  });

  it('marks an event with a line and its words on top', () => {
    const { el, words } = setup();
    expect(el.querySelectorAll('.naif-time-series__event').length).toBe(1);
    expect(words(el.querySelector('.naif-time-series__event-label'))).toBe(
      `HV-DC2-N05 lost · ${clock.format(LOST)}`,
    );
  });

  it('leaves an event’s words to the table and the tooltip when they fit on neither side', () => {
    // jsdom has no layout: an observer that calls back at once, a 160 px plot.
    const view = window as unknown as { ResizeObserver?: unknown };
    const had = view.ResizeObserver;
    view.ResizeObserver = class {
      constructor(private readonly done: () => void) {}
      observe(): void {
        this.done();
      }
      disconnect(): void {
        // nothing to let go
      }
    };
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('naif-time-series__plot') ? 160 : 0;
      });
    try {
      const { el, words } = setup();
      expect(el.querySelectorAll('.naif-time-series__event').length, 'the line stays').toBe(1);
      expect(words(el.querySelector('.naif-time-series__event-label'))).toBe('');
      expect(el.querySelector('.naif-time-series__plot')!.getAttribute('aria-label')).toContain(
        `HV-DC2-N05 lost at ${clock.format(LOST)}.`,
      );
    } finally {
      width.mockRestore();
      view.ResizeObserver = had;
    }
  });

  it('names each series at its right end, with its latest value, no legend', () => {
    const { labels, words, el } = setup();
    expect(labels().map((l) => words(l))).toEqual(['Memory 50%', 'CPU 30%']);
    expect(labels()[0].getAttribute('class')).toContain('naif-time-series__label--1');
    expect(labels()[1].getAttribute('class')).toContain('naif-time-series__label--2');
    expect(el.querySelector('.naif-time-series__label .naif-chart__unit')?.textContent).toBe('%');
  });

  it('pushes colliding labels at least 14 px apart', () => {
    const { labels } = setup((h) =>
      h.series.set([
        { name: 'Memory', points: day(5 * MIN, () => 50) },
        { name: 'CPU', points: day(5 * MIN, () => 50.5) },
      ]),
    );
    const [a, b] = labels().map((l) => Number(l.getAttribute('y')));
    expect(Math.abs(a - b)).toBeGreaterThanOrEqual(14);
  });

  it('holds percentages on a fixed 0–100 axis, and writes "now" at the right end', () => {
    const { el, words } = setup((h) => h.series.set([{ name: 'CPU', points: CPU }]));
    expect([...el.querySelectorAll('.naif-chart__ylabel')].map((t) => words(t))).toEqual([
      '0',
      '25',
      '50',
      '75',
      '100%',
    ]);
    expect(el.querySelectorAll('.naif-chart__base').length, 'only the zero base').toBe(1);
    expect(words(el.querySelector('.naif-chart__now'))).toBe('now');
    expect(el.querySelectorAll('.naif-chart__xlabel').length).toBeGreaterThan(2);
  });

  it('scales capacity from 0 to round values, 1024-based, the unit on the top line', () => {
    const TB = 1024 ** 4;
    const { el, words } = setup((h) => {
      h.unit.set('bytes');
      h.guardrail.set(3 * TB);
      h.events.set([]);
      h.series.set([
        { name: 'Used', points: day(HOUR, (t) => 2 * TB + ((t - T0) / DAY) * 1.4 * TB) },
      ]);
    });
    expect([...el.querySelectorAll('.naif-chart__ylabel')].map((t) => words(t))).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4 TB',
    ]);
    expect(words(el.querySelector('.naif-time-series__guardrail-label'))).toBe('Guardrail 3.00 TB');
  });

  it('reads the data with the keyboard: ← → Home End, said politely; Esc puts it away', () => {
    const { key, host, el, words } = setup();
    const live = () => words(el.querySelector('.naif-time-series__figure > .naif-chart__sr'));
    expect(el.querySelector('.naif-time-series__figure > [aria-live]')).not.toBeNull();
    key('ArrowLeft');
    const last = MEMORY[MEMORY.length - 1].t as number;
    expect(host.scrub(), 'from the latest moment').toBe(last);
    expect(live(), 'the 24 h window holds two days: the reading says which').toBe(
      `${dayClock.format(last)}: Memory 50%, CPU 30%.`,
    );
    expect(el.querySelector('.naif-time-series__scrub'), 'the reading line').not.toBeNull();
    key('ArrowLeft');
    expect(host.scrub()).toBe(last - 5 * MIN);
    key('ArrowRight');
    expect(host.scrub()).toBe(last);
    key('Home');
    expect(host.scrub()).toBe(MEMORY[0].t as number);
    key('End');
    expect(host.scrub()).toBe(last);
    key('Escape');
    expect(host.scrub()).toBeNull();
    expect(el.querySelector('.naif-time-series__tip')).toBeNull();
  });

  it('says a value past the guardrail in words, and an event at its moment', () => {
    const { key, host, render, el, words } = setup();
    host.scrub.set(T0 + 9 * HOUR);
    render();
    key('ArrowRight');
    expect(words(el.querySelector('.naif-time-series__figure > .naif-chart__sr'))).toContain(
      'Memory 80% above the guardrail, CPU 30%',
    );
    host.scrub.set(Math.floor(LOST / (5 * MIN)) * 5 * MIN);
    render();
    key('ArrowRight');
    key('ArrowLeft');
    expect(words(el.querySelector('.naif-time-series__figure > .naif-chart__sr'))).toContain(
      'HV-DC2-N05 lost',
    );
  });

  it('shows the time, its UTC and every series in the tooltip, in the inverse ink', () => {
    const { host, render, el, words } = setup();
    host.scrub.set(T0 + 9 * HOUR);
    render();
    const tip = el.querySelector('.naif-time-series__tip')!;
    expect(tip.classList).toContain('naif-tooltip');
    expect(tip.getAttribute('aria-hidden'), 'the live region speaks instead').toBe('true');
    const utc = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'UTC',
    }).format(T0 + 9 * HOUR);
    expect(words(tip)).toContain(`${clock.format(T0 + 9 * HOUR)} · ${utc} UTC`);
    expect(words(tip)).toContain('Memory 80% · above the guardrail');
    expect(words(tip)).toContain('CPU 30%');
    expect(words(tip), 'unsampled: no bucket note').not.toContain('max of');
  });

  it('samples long data itself and reads a bucket by its maximum: a short peak stays (mandatory)', () => {
    // One sample a minute, 50%, with a two-minute spike to 95% at 07:12.
    const spike = T0 + 7 * HOUR + 12 * MIN;
    const raw = day(MIN, (t) => (t >= spike && t < spike + 2 * MIN ? 95 : 50));
    const { host, render, el, words, paths } = setup((h) => {
      h.events.set([]);
      h.series.set([{ name: 'CPU', points: raw }]);
    });
    expect(paths('--warning').length, 'the peak is past the guardrail, drawn and coloured').toBe(1);
    expect(words(el.querySelector('.naif-time-series__peak'))).toBe('95%');
    host.scrub.set(T0 + 7 * HOUR + 10 * MIN);
    render();
    const tip = words(el.querySelector('.naif-time-series__tip'));
    expect(tip).toContain('max of 5 min');
    expect(tip, 'the tooltip reads the maximum, not the mean (68)').toContain('CPU 95%');
    for (const range of ['7d', '30d'] as NaifChartRange[]) {
      host.range.set(range);
      host.scrub.set(null);
      render();
      expect(paths('--warning').length, `${range}: still there`).toBe(1);
    }
  });

  it('breaks the line at a gap and makes nothing up', () => {
    const gappy = MEMORY.filter(
      (p) => (p.t as number) < T0 + 3 * HOUR || (p.t as number) >= T0 + 4 * HOUR,
    );
    const { paths } = setup((h) => {
      h.guardrail.set(null);
      h.series.set([{ name: 'Memory', points: gappy }]);
    });
    expect(paths('--1').length, 'two runs').toBe(2);
  });

  it('draws stale data grey and dashed, never healthy; the band says "as of"', () => {
    const { paths, labels, el, words, plot } = setup((h) => h.stale.set(NOW - 30 * MIN));
    expect(paths('--stale').length, 'each series has a stale tail').toBe(2);
    expect(labels()[0].getAttribute('class')).toContain('naif-time-series__label--stale');
    const status = el.querySelector('naif-badge')!;
    expect(words(status)).toContain('Stale · as of');
    expect(status.classList).toContain('naif-badge--unknown');
    expect(plot().getAttribute('aria-label')).toContain(
      `Data is stale since ${clock.format(NOW - 30 * MIN)}.`,
    );
  });

  it('applies §19 itself: three intervals with no reading and the data is stale (R-40)', () => {
    const lastGood = NOW - 30 * MIN;
    const { el, words, plot } = setup((h) =>
      h.series.set([
        { name: 'Memory', points: MEMORY.filter((p) => (p.t as number) <= lastGood) },
        { name: 'CPU', points: CPU.filter((p) => (p.t as number) <= lastGood) },
      ]),
    );
    expect(words(el.querySelector('naif-badge')), 'five-minute data, silent for thirty').toContain(
      'Stale · as of',
    );
    expect(plot().getAttribute('aria-label')).toContain(
      `Data is stale since ${clock.format(lastGood)}.`,
    );
  });

  it('two intervals late is late, not yet stale', () => {
    const lastGood = NOW - 10 * MIN;
    const { el } = setup((h) =>
      h.series.set([{ name: 'Memory', points: MEMORY.filter((p) => (p.t as number) <= lastGood) }]),
    );
    expect(el.querySelector('naif-badge')).toBeNull();
  });

  it('a read that failed: the error in the plot’s place, and Retry asks again (R-29)', () => {
    const { el, host, words } = setup((h) => {
      h.series.set([]);
      h.problem.set({ kind: 'error', source: 'HV-DC2-N05', errorKind: 'WinRM timeout' });
    });
    const state = el.querySelector('naif-empty-state')!;
    expect(state.classList).toContain('naif-empty-state--error');
    expect(words(el), 'never "No data"').not.toContain('No data');
    [...state.querySelectorAll('button')].find((b) => b.textContent?.includes('Retry'))!.click();
    expect(host.retried).toBe(1);
  });

  it('offers Retry, in the plot or the band, only to a page that listens (K-73)', () => {
    const fixture = TestBed.createComponent(Unheard);
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    const retries = () =>
      [...el.querySelectorAll('button')].filter((b) => b.textContent?.trim().startsWith('Retry'));
    expect(el.querySelector('naif-empty-state')?.classList).toContain('naif-empty-state--error');
    expect(retries(), 'none in the plot').toHaveLength(0);
    fixture.componentInstance.series.set([{ name: 'Memory', points: MEMORY }]);
    render();
    expect(el.querySelector('naif-badge'), 'drawn stale').not.toBeNull();
    expect(retries(), 'none in the band').toHaveLength(0);
  });

  it('a refresh that failed: the lines drawn stale, the band offers Retry', () => {
    const { el, host, words } = setup((h) =>
      h.problem.set({ kind: 'error', asOf: NOW - 30 * MIN }),
    );
    expect(words(el.querySelector('naif-badge'))).toContain('Stale · as of');
    const retry = [...el.querySelectorAll<HTMLButtonElement>('.naif-chart__aside button')].find(
      (b) => b.textContent?.trim() === 'Retry',
    )!;
    retry.click();
    expect(host.retried).toBe(1);
  });

  it('keeps the newest sample when the server’s clock runs ahead of the browser’s (§6)', () => {
    const fixture = TestBed.createComponent(Ahead);
    fixture.detectChanges();
    TestBed.tick();
    const label = (fixture.nativeElement as HTMLElement).querySelector('.naif-time-series__label');
    expect(label?.textContent?.replace(/\s+/g, ' ')).toContain('44%');
  });

  it('draws at most four series, and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const five = ['A', 'B', 'C', 'D', 'E'].map((name, i) => ({
      name,
      points: day(5 * MIN, () => 10 + i * 15),
    }));
    const { labels, paths } = setup((h) => {
      h.guardrail.set(null);
      h.series.set(five);
    });
    expect(labels().length).toBe(4);
    expect(paths('--3').length).toBe(1);
    expect(paths('--4').length).toBe(1);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('offers 24 h · 7 d · 30 d in the band; choosing one sets the range', () => {
    const { el, host, render, words } = setup();
    const radios = [...el.querySelectorAll<HTMLInputElement>('naif-segmented input[type=radio]')];
    expect(radios.map((r) => r.value)).toEqual(['24h', '7d', '30d']);
    expect(el.querySelector('naif-segmented')!.getAttribute('aria-label')).toBe('Range');
    expect(words(el.querySelector('.naif-chart__context'))).toBe('DC2.TnD.CL.01 · last 24 h');
    radios[1].click();
    render();
    expect(host.range()).toBe('7d');
    expect(words(el.querySelector('.naif-chart__context'))).toBe('DC2.TnD.CL.01 · last 7 d');
  });

  it('shows the same data as a datagrid in place; the button turns back', () => {
    const { el, host, render, words } = setup();
    const button = () => el.querySelector<HTMLButtonElement>('.naif-chart__view')!;
    expect(words(button())).toBe('View as table');
    button().click();
    render();
    expect(host.table()).toBe(true);
    expect(words(button())).toBe('View as chart');
    expect(el.querySelector('.naif-time-series__plot'), 'the drawing makes way').toBeNull();
    const grid = el.querySelector('naif-datagrid table')!;
    expect(grid).not.toBeNull();
    const heads = [...grid.querySelectorAll('thead th')].map((th) => words(th));
    expect(heads).toEqual(['Time', 'Memory', 'CPU', 'Event']);
    expect(grid.querySelectorAll('tbody tr').length, 'a page of 20').toBe(20);
    expect(words(el.querySelector('naif-datagrid')), 'one row a moment, paged').toContain(
      `of ${MEMORY.length}`,
    );
    expect(words(grid.querySelector('tbody tr')), 'newest first').toContain(
      clock.format(MEMORY[MEMORY.length - 1].t as number),
    );
    button().click();
    render();
    expect(el.querySelector('.naif-time-series__plot')).not.toBeNull();
  });

  it('stale from the last good sample: the value at the end is grey, never the guardrail colour', () => {
    // Both series held until the last good poll an hour ago; nothing since.
    const lastGood = NOW - HOUR;
    const { labels } = setup((h) => {
      h.series.set([
        { name: 'Memory', points: day(5 * MIN, (t) => (t <= lastGood ? 91 : null)) },
        { name: 'CPU', points: day(5 * MIN, (t) => (t <= lastGood ? 30 : null)) },
      ]);
      h.stale.set(lastGood);
    });
    expect(labels()[0].getAttribute('class')).toContain('naif-time-series__label--stale');
    expect(labels()[0].getAttribute('class')).not.toContain('naif-time-series__label--warning');
  });

  it('a slower series stays one line beside a faster one: each joins at its own pace', () => {
    const { paths } = setup((h) =>
      h.series.set([
        { name: 'Fast', points: day(MIN, () => 30) },
        { name: 'Slow', points: day(15 * MIN, () => 50) },
      ]),
    );
    expect(paths('--1').length).toBe(1);
    expect(paths('--2').length, 'not 96 dashes').toBe(1);
  });

  it('says a breach in the table in words, and greys stale rows', () => {
    const { el, words } = setup((h) => {
      h.events.set([]);
      h.stale.set(NOW - 15 * MIN);
      h.series.set([{ name: 'Memory', points: day(5 * MIN, (t) => (t > NOW - HOUR ? 80 : 50)) }]);
      h.table.set(true);
    });
    const rows = [...el.querySelectorAll('naif-datagrid tbody tr')];
    expect(words(rows[0]), 'stale: no breach').not.toContain('above');
    expect(rows[0].classList, 'a stale row is muted').toContain('naif-datagrid__tone--muted');
    expect(words(rows[5].querySelector('.naif-datagrid__sub'))).toBe('above the guardrail');
  });

  it('gives a sampled series an Avg and a Max column in the table', () => {
    const { el, words } = setup((h) => {
      h.events.set([]);
      h.series.set([{ name: 'CPU', points: day(MIN, () => 40) }]);
      h.table.set(true);
    });
    const heads = [...el.querySelectorAll('naif-datagrid thead th')].map((th) => words(th));
    expect(heads).toEqual(['CPU', 'Time', 'Avg', 'Max']);
  });

  describe('states (§19)', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('keeps the axes and says "No data in this range." where there is nothing to draw', () => {
      const { el, plot, words } = setup((h) => h.series.set([]));
      expect(plot().getAttribute('role'), 'no image of nothing').toBeNull();
      expect(plot().hasAttribute('tabindex')).toBe(false);
      expect(words(el.querySelector('.naif-chart__instead'))).toBe('No data in this range.');
      expect(el.querySelectorAll('.naif-chart__ylabel').length, 'the axis stays').toBe(5);
      expect(el.querySelectorAll('path.naif-time-series__line').length).toBe(0);
    });

    it('says "Loading…" on the first load, politely, only after the delay', () => {
      const { el, render, words } = setup((h) => {
        h.series.set([]);
        h.loading.set(true);
      });
      const said = () => el.querySelector('.naif-chart__instead [aria-live]');
      expect(words(said()), 'a short load shows nothing').toBe('');
      vi.advanceTimersByTime(400);
      render();
      expect(words(said())).toBe('Loading…');
      expect(el.querySelector('naif-loading-line')!.getAttribute('aria-label')).toBe('Loading');
    });

    it('keeps the lines while refreshing; the band says "Refreshing…"', () => {
      const { el, words, paths } = setup((h) => h.loading.set(true));
      expect(paths().length).toBeGreaterThan(0);
      expect(words(el.querySelector('.naif-chart__note'))).toBe('Refreshing…');
    });

    it('stands a projected state where the lines would be, outside the image', () => {
      const { el, plot } = setup((h) => {
        h.series.set([]);
        h.state.set(true);
      });
      const state = el.querySelector('.naif-chart__instead .projected')!;
      expect(state).not.toBeNull();
      expect(state.classList).toContain('naif-chart__state');
      expect(plot().getAttribute('role')).toBeNull();
      expect(plot().contains(state), 'a button may not live in an image').toBe(false);
    });
  });

  it('takes its words from provideNaifChartText()', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifChartText({
          lang: 'tr',
          viewAsTable: 'Tablo olarak göster',
          now: 'şimdi',
          guardrail: (v) => `Eşik ${v}`,
        }),
      ],
    });
    const { el, words } = setup();
    expect(words(el.querySelector('.naif-chart__view'))).toBe('Tablo olarak göster');
    expect(words(el.querySelector('.naif-chart__now'))).toBe('şimdi');
    expect(words(el.querySelector('.naif-time-series__guardrail-label'))).toBe('Eşik 70%');
    expect(el.querySelector('.naif-chart__heading')!.getAttribute('lang')).toBe('tr');
  });

  it('lays a group’s words over English one by one', () => {
    TestBed.configureTestingModule({
      providers: [provideNaifChartText({ ranges: { '7d': '7 g' }, buckets: { '30d': '2 sa' } })],
    });
    const text = TestBed.inject(NAIF_CHART_TEXT);
    expect(text.ranges).toEqual({ ...NAIF_CHART_TEXT_EN.ranges, '7d': '7 g' });
    expect(text.buckets).toEqual({ ...NAIF_CHART_TEXT_EN.buckets, '30d': '2 sa' });
    expect(text.rangeLong).toBe(NAIF_CHART_TEXT_EN.rangeLong);
    expect(text.ago, 'a function is given whole').toBe(NAIF_CHART_TEXT_EN.ago);
  });
});
