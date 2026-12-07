import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifProblem } from '@akcelik/naif/empty-state';
import { NaifChartPoint, NaifTimedSeries, NaifChartUnit } from './chart-model';
import { NaifSmallMultiples } from './small-multiples';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 10, 1);
const NOW = T0 + DAY;
const TB = 1024 ** 4;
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

function day(step: number, at: (t: number) => number): NaifChartPoint[] {
  const out: NaifChartPoint[] = [];
  for (let t = NOW - DAY + step; t <= NOW; t += step) out.push({ t, v: at(t) });
  return out;
}

/** Six hosts; N06 runs hot at the end, N03 spikes for two minutes at 07:12. */
const SPIKE = T0 + 7 * HOUR + 12 * MIN;
const HOSTS: NaifTimedSeries[] = Array.from({ length: 6 }, (_, k) => ({
  name: `HV-DC2-N0${k + 1}`,
  points: day(MIN, (t) => {
    if (k === 2 && t >= SPIKE && t < SPIKE + 2 * MIN) return 95;
    if (k === 5 && t > NOW - HOUR) return 78;
    return 30 + k * 3;
  }),
}));

@Component({
  imports: [NaifSmallMultiples],
  template: `<naif-small-multiples
    title="Host CPU"
    context="DC2.TnD.CL.01"
    noun="hosts"
    [series]="series()"
    [unit]="unit()"
    [threshold]="threshold()"
    [now]="now"
    [staleFrom]="stale()"
    [(scrub)]="scrub"
    [(active)]="active"
    [(table)]="table"
  />`,
})
class Host {
  now = NOW;
  series = signal<NaifTimedSeries[]>(HOSTS);
  unit = signal<NaifChartUnit>('percent');
  threshold = signal<number | null>(70);
  stale = signal<number | null>(null);
  scrub = signal<number | null>(null);
  active = signal<string | null>(null);
  table = signal(false);
}

/** Small multiples whose read fails, heard or not (K-73). */
@Component({
  imports: [NaifSmallMultiples],
  template: `@if (heard()) {
      <naif-small-multiples
        title="Host CPU"
        [series]="series()"
        [now]="now"
        [problem]="problem"
        (retry)="retried = retried + 1"
      />
    } @else {
      <naif-small-multiples title="Host CPU" [series]="series()" [now]="now" [problem]="problem" />
    }`,
})
class Failing {
  now = NOW;
  heard = signal(false);
  series = signal<NaifTimedSeries[]>([]);
  problem: NaifProblem = { kind: 'error', source: 'HV-DC2-N05', errorKind: 'WinRM timeout' };
  retried = 0;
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
  const cells = () => [...el.querySelectorAll<HTMLElement>('.naif-small-multiples__cell')];
  const value = (i: number) => cells()[i].querySelector('.naif-small-multiples__value')!;
  const figure = () => el.querySelector<HTMLElement>('.naif-small-multiples__clip')!;
  const key = (k: string) => {
    figure().dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    render();
  };
  const live = () => words(el.querySelector('.naif-small-multiples__figure > .naif-chart__sr'));
  /** The y of the first point of a cell's first path. */
  const firstY = (i: number) => {
    const d = cells()[i].querySelector('path')!.getAttribute('d')!;
    return Number(/^M[\d.]+ ([\d.]+)/.exec(d)![1]);
  };
  return {
    host: fixture.componentInstance,
    el,
    render,
    words,
    cells,
    value,
    figure,
    key,
    live,
    firstY,
  };
}

describe('NaifSmallMultiples', () => {
  it('gives every series a cell — more than four are fine here — with its name and last value', () => {
    const { cells, words, value } = setup();
    expect(cells().length).toBe(6);
    expect(words(cells()[0].querySelector('.naif-small-multiples__name'))).toBe('HV-DC2-N01');
    expect(words(value(0))).toBe('30%');
    expect(value(0).querySelector('.naif-chart__unit')!.textContent, 'the unit apart').toBe('%');
  });

  it('draws every cell on one scale (mandatory)', () => {
    // A constant 2 TB, and the same 2 TB with one 4 TB sample: on scales of
    // their own the first would stand at the top and the second at half.
    const { firstY, el, words } = setup((h) => {
      h.unit.set('bytes');
      h.threshold.set(null);
      h.series.set([
        { name: 'L001', points: day(HOUR, () => 2 * TB) },
        { name: 'L002', points: day(HOUR, (t) => (t === T0 + 12 * HOUR ? 4 * TB : 2 * TB)) },
      ]);
    });
    expect(firstY(0)).toBe(firstY(1));
    expect(firstY(0), '2 of 4 TB: half way').toBe(14);
    expect(words(el.querySelector('.naif-chart__band [naifchartband]'))).toBe('0–4 TB');
  });

  it('holds percentages on 0–100, the threshold dashed at the same height in every cell', () => {
    const { el, words } = setup();
    const lines = [...el.querySelectorAll('.naif-small-multiples__threshold')];
    expect(lines.length).toBe(6);
    for (const l of lines) expect(Number(l.getAttribute('y1'))).toBeCloseTo(28 * 0.3, 6);
    expect(words(el.querySelector('.naif-chart__band [naifchartband]'))).toBe('0–100%, dashed 70%');
  });

  it('turns only the value of a cell past the threshold amber; the line stays ink', () => {
    const { value, el } = setup();
    expect(value(5).classList).toContain('naif-small-multiples__value--warning');
    expect(value(0).classList).not.toContain('naif-small-multiples__value--warning');
    const paths = [...el.querySelectorAll('path')];
    expect(paths.every((p) => p.getAttribute('class') === 'naif-small-multiples__line')).toBe(true);
  });

  it('keeps a short peak: the bucket is drawn at its maximum, over the dash', () => {
    const { cells } = setup();
    const ys = cells()[2]
      .querySelector('path')!
      .getAttribute('d')!
      .match(/ ([\d.]+)/g)!
      .map(Number);
    expect(Math.min(...ys), '95% is 1.4 from the top of 28').toBeCloseTo(28 * 0.05, 1);
  });

  it('reads one moment in every cell with ← →, cell by cell with ↑ ↓, said politely', () => {
    const { key, host, live, value, words, el } = setup();
    key('ArrowLeft');
    const last = HOSTS[0].points[HOSTS[0].points.length - 1].t as number;
    const lastBucket = Math.floor(last / (5 * MIN)) * 5 * MIN;
    expect(host.scrub()).toBe(lastBucket);
    expect(host.active()).toBe('HV-DC2-N01');
    expect(live(), 'the 24 h window holds two days: the reading says which').toBe(
      `HV-DC2-N01, ${dayClock.format(lastBucket)}: 30%, 1 of 6.`,
    );
    expect(el.querySelectorAll('.naif-small-multiples__scrub').length, 'in every cell').toBe(6);
    expect(words(el.querySelector('.naif-small-multiples__at'))).toBe(clock.format(lastBucket));
    key('ArrowDown');
    key('ArrowDown');
    expect(host.active()).toBe('HV-DC2-N03');
    host.scrub.set(Math.floor(SPIKE / (5 * MIN)) * 5 * MIN);
    key('ArrowUp');
    key('ArrowDown');
    expect(live(), 'the bucket maximum').toContain('HV-DC2-N03');
    expect(live()).toContain('95% above the threshold, 3 of 6.');
    expect(words(value(2))).toBe('95%');
    key('Escape');
    expect(host.scrub()).toBeNull();
    expect(host.active()).toBeNull();
  });

  it('is one image named by its summary: how many, which are past the threshold', () => {
    const { figure } = setup();
    expect(figure().getAttribute('role')).toBe('img');
    expect(figure().getAttribute('tabindex')).toBe('0');
    const label = figure().getAttribute('aria-label')!;
    expect(label).toContain('Host CPU over the last 24 hours, 6 hosts on one scale.');
    expect(label).toContain('HV-DC2-N06 78% above the 70% threshold.');
  });

  it('stale from the last good sample: the value is grey and no breach, in words too', () => {
    const lastGood = NOW - 30 * MIN;
    const { value, figure } = setup((h) => {
      h.series.set(
        HOSTS.map((s) => ({ ...s, points: s.points.filter((p) => (p.t as number) <= lastGood) })),
      );
      h.stale.set(lastGood);
    });
    expect(value(5).classList).toContain('naif-small-multiples__value--stale');
    expect(value(5).classList).not.toContain('naif-small-multiples__value--warning');
    expect(figure().getAttribute('aria-label')).not.toContain('HV-DC2-N06 78% above');
  });

  it('one host alone can be stale — by its own staleFrom, or by its own silence (R-40)', () => {
    const lastGood = NOW - 30 * MIN;
    const { value, figure, el, words } = setup((h) =>
      h.series.set(
        HOSTS.map((s, k) =>
          k === 5
            ? { ...s, points: s.points.filter((p) => (p.t as number) <= lastGood) }
            : k === 4
              ? { ...s, staleFrom: NOW - HOUR }
              : s,
        ),
      ),
    );
    expect(value(5).classList, 'silent for thirty one-minute intervals').toContain(
      'naif-small-multiples__value--stale',
    );
    expect(value(4).classList, 'its own staleFrom').toContain('naif-small-multiples__value--stale');
    expect(value(0).classList).not.toContain('naif-small-multiples__value--stale');
    expect(
      el
        .querySelectorAll('.naif-small-multiples__cell')[4]
        .querySelector('.naif-small-multiples__line--stale'),
    ).not.toBeNull();
    expect(words(el.querySelector('naif-badge')), 'the others are fresh: no band mark').toBe('');
    const said = figure().getAttribute('aria-label')!;
    expect(said).toContain('Stale: HV-DC2-N05, HV-DC2-N06.');
    expect(said, 'a stale value is no breach').not.toContain('HV-DC2-N06 78%');
  });

  it('two series of one name are two cells, each reached by the keyboard', () => {
    const { key, host, live, cells } = setup((h) =>
      h.series.set([HOSTS[0], { ...HOSTS[1], name: HOSTS[0].name }, HOSTS[2]]),
    );
    key('ArrowDown');
    key('ArrowDown');
    key('ArrowDown');
    expect(live()).toContain('3 of 3');
    expect(host.active()).toBe('HV-DC2-N03');
    expect(
      cells().filter((c) => c.classList.contains('naif-small-multiples__cell--active')),
    ).toHaveLength(1);
  });

  it('knows a cell by its id when it has one', () => {
    const { key, host } = setup((h) =>
      h.series.set(HOSTS.slice(0, 2).map((s, i) => ({ ...s, id: `host-${i + 1}` }))),
    );
    key('ArrowDown');
    expect(host.active()).toBe('host-1');
  });

  it('draws stale data grey and dashed; the band says "as of"', () => {
    const { el, value, words } = setup((h) => h.stale.set(NOW - 2 * HOUR));
    expect(el.querySelectorAll('.naif-small-multiples__line--stale').length).toBe(6);
    expect(value(5).classList).toContain('naif-small-multiples__value--stale');
    expect(value(5).classList, 'stale is never a breach').not.toContain(
      'naif-small-multiples__value--warning',
    );
    expect(words(el.querySelector('naif-badge'))).toContain('Stale · as of');
  });

  it('opens every series as a datagrid in place', () => {
    // The last half hour, a sample a minute: sampled into 5 min buckets.
    const recent = (v: number) => day(MIN, () => v).filter((p) => (p.t as number) > NOW - 30 * MIN);
    const { el, words, host, render } = setup((h) =>
      h.series.set([
        { name: 'HV-DC2-N01', points: recent(30) },
        { name: 'HV-DC2-N02', points: recent(80) },
      ]),
    );
    el.querySelector<HTMLButtonElement>('.naif-chart__view')!.click();
    render();
    expect(host.table()).toBe(true);
    const groups = [...el.querySelectorAll('naif-datagrid thead th[scope="colgroup"]')].map((th) =>
      words(th),
    );
    expect(groups, 'a group of Avg and Max for each series').toEqual(['HV-DC2-N01', 'HV-DC2-N02']);
    expect(el.querySelectorAll('naif-datagrid tbody tr').length, 'a row every 5 min').toBe(7);
    expect(words(el.querySelector('naif-datagrid tbody .naif-datagrid__sub'))).toBe(
      'above the threshold',
    );
  });

  it('says "No data in this range." with no series', () => {
    const { el, words } = setup((h) => h.series.set([]));
    expect(words(el.querySelector('.naif-small-multiples__instead'))).toBe(
      'No data in this range.',
    );
  });

  it('offers Retry, in its place or the band, only to a page that listens (K-73)', () => {
    const fixture = TestBed.createComponent(Failing);
    const host = fixture.componentInstance;
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    const retries = () =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].filter((b) =>
        b.textContent?.trim().startsWith('Retry'),
      );
    expect(retries(), 'nobody listens').toHaveLength(0);
    host.series.set(HOSTS);
    render();
    expect(retries(), 'nor in the band').toHaveLength(0);
    host.heard.set(true);
    render();
    expect(retries()).toHaveLength(1);
    retries()[0].click();
    expect(host.retried).toBe(1);
  });
});
