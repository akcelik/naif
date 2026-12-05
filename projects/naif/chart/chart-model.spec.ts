import {
  NAIF_CHART_RANGES,
  NaifChartRange,
  NaifChartSample,
  naifChartAxis,
  naifChartCapacity,
  naifChartCut,
  naifChartDrawn,
  naifChartInterval,
  naifChartJoin,
  naifChartLabelLayout,
  naifChartLength,
  naifChartLinear,
  naifChartLogAxis,
  naifChartNearest,
  naifChartNice,
  naifChartPath,
  naifChartPieces,
  naifChartRuns,
  naifChartSample,
  naifChartSamples,
  naifChartSplit,
  naifChartTime,
  naifChartTimeTicks,
  naifChartZoomBucket,
} from './chart-model';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** A moment on a bucket boundary of every range (2 h divides a day). */
const T0 = Date.UTC(2026, 10, 1);

/** One sample a minute for `minutes`, `at(i)` giving each value. */
function minutes(count: number, at: (i: number) => number | null, start = T0): NaifChartSample[] {
  return Array.from({ length: count }, (_, i) => ({ t: start + i * MIN, v: at(i) }));
}

describe('naifChartTime and naifChartSamples', () => {
  it('reads a Date, epoch milliseconds and an ISO string alike', () => {
    expect(naifChartTime(new Date(T0))).toBe(T0);
    expect(naifChartTime(T0)).toBe(T0);
    expect(naifChartTime(new Date(T0).toISOString())).toBe(T0);
    expect(naifChartTime('not a time'), 'unreadable').toBeNaN();
    expect(naifChartTime(null)).toBeNaN();
  });

  it('puts samples in time order, leaves out unreadable times, keeps a missing value as null', () => {
    const s = naifChartSamples([
      { t: T0 + 2 * MIN, v: 3 },
      { t: 'never', v: 9 },
      { t: T0, v: 1 },
      { t: T0 + MIN, v: Number.NaN },
    ]);
    expect(s).toEqual([
      { t: T0, v: 1 },
      { t: T0 + MIN, v: null },
      { t: T0 + 2 * MIN, v: 3 },
    ]);
  });

  it('reads the collection interval as the median spacing', () => {
    const a = minutes(10, () => 1);
    const b = [
      { t: T0, v: 1 },
      { t: T0 + 5 * MIN, v: 1 },
    ];
    expect(naifChartInterval([a, b]), 'nine 1 min gaps outweigh one of 5').toBe(MIN);
    expect(naifChartInterval([[]]), 'nothing to tell').toBe(0);
  });
});

describe('naifChartSample (spec §20 sampling)', () => {
  it('has the mandated steps: 24 h → 5 min, 7 d → 30 min, 30 d → 2 h', () => {
    expect(NAIF_CHART_RANGES['24h']).toEqual({ span: DAY, bucket: 5 * MIN });
    expect(NAIF_CHART_RANGES['7d']).toEqual({ span: 7 * DAY, bucket: 30 * MIN });
    expect(NAIF_CHART_RANGES['30d']).toEqual({ span: 30 * DAY, bucket: 2 * HOUR });
  });

  it('thins samples into epoch-aligned buckets: mean, maximum, latest, count', () => {
    const s = minutes(10, (i) => i);
    const b = naifChartSample(s, T0, T0 + DAY, 5 * MIN);
    expect(b.length).toBe(2);
    expect(b[0]).toEqual({ t: T0, avg: 2, max: 4, last: 4, count: 5 });
    expect(b[1]).toEqual({ t: T0 + 5 * MIN, avg: 7, max: 9, last: 9, count: 5 });
  });

  it('skips missing values, leaves out empty buckets, samples outside the range and a bucket begun before it', () => {
    const s = minutes(20, (i) => (i >= 5 && i < 10 ? null : 10));
    const b = naifChartSample(s, T0 + 2 * MIN, T0 + 17 * MIN, 5 * MIN);
    expect(
      b.map((x) => x.t),
      'the bucket at T0 began before `from`; 5–9 had no values',
    ).toEqual([T0 + 10 * MIN, T0 + 15 * MIN]);
    expect(b[1].count, 'only up to `to`').toBe(3);
  });

  it('keeps a short peak at every range: the breach and the tooltip read the maximum (mandatory)', () => {
    const threshold = 70;
    // A flat 50% month with a two-minute spike to 95% in the middle.
    const spike = 25 * DAY + 7 * HOUR + 12 * MIN;
    const raw = minutes(30 * 24 * 60, (i) =>
      i * MIN >= spike && i * MIN < spike + 2 * MIN ? 95 : 50,
    );
    const to = T0 + 30 * DAY;
    for (const range of ['24h', '7d', '30d'] as NaifChartRange[]) {
      const { span, bucket } = NAIF_CHART_RANGES[range];
      const from = range === '24h' ? T0 + 25 * DAY : to - span;
      const buckets = naifChartSample(raw, from, from + Math.min(span, to - from), bucket);
      const hot = buckets.find((b) => b.t <= T0 + spike && T0 + spike < b.t + bucket)!;
      expect(hot, range).toBeDefined();
      expect(hot.avg, `${range}: the mean alone hides the peak`).toBeLessThan(threshold);
      expect(hot.max, `${range}: the maximum keeps it`).toBe(95);
      expect(naifChartDrawn(hot, threshold), `${range}: drawn at the maximum`).toBe(95);
      const line = buckets.map((b) => ({ t: b.t, v: naifChartDrawn(b, threshold) }));
      const over = naifChartCut(line, threshold).filter((p) => p.over);
      expect(over.length, `${range}: one breach, cut out of the line`).toBe(1);
      expect(Math.max(...over[0].points.map((p) => p.v)), range).toBe(95);
      // Elsewhere the line is the mean.
      expect(naifChartDrawn(buckets[0], threshold), range).toBe(50);
    }
  });

  it('draws a bucket at its mean unless its maximum is past the threshold', () => {
    const b = { t: 0, avg: 60, max: 72, last: 61, count: 6 };
    expect(naifChartDrawn(b, 70)).toBe(72);
    expect(naifChartDrawn(b, 72), 'equal is not past').toBe(60);
    expect(naifChartDrawn(b, null)).toBe(60);
  });
});

describe('naifChartRuns (gaps)', () => {
  it('breaks the line on a silence longer than a bucket or two intervals', () => {
    expect(naifChartJoin(5 * MIN, MIN)).toBe(5 * MIN);
    expect(naifChartJoin(5 * MIN, 15 * MIN), 'sparse samples: one late one is no gap').toBe(
      30 * MIN,
    );
    const t = (m: number) => ({ t: m * MIN });
    const runs = naifChartRuns([t(0), t(5), t(10), t(25), t(30), t(45)], 5 * MIN);
    expect(runs.map((r) => r.map((x) => x.t / MIN))).toEqual([[0, 5, 10], [25, 30], [45]]);
    expect(naifChartRuns([], MIN)).toEqual([]);
  });
});

describe('naifChartCut (threshold crossings)', () => {
  it('cuts at the exact crossing, by linear interpolation, the point shared by both pieces', () => {
    const pieces = naifChartCut(
      [
        { t: 0, v: 60 },
        { t: 10, v: 80 },
      ],
      70,
    );
    expect(pieces).toEqual([
      {
        over: false,
        points: [
          { t: 0, v: 60 },
          { t: 5, v: 70 },
        ],
      },
      {
        over: true,
        points: [
          { t: 5, v: 70 },
          { t: 10, v: 80 },
        ],
      },
    ]);
  });

  it('finds every crossing, up and down, at its own fraction of the segment', () => {
    const pieces = naifChartCut(
      [
        { t: 0, v: 50 },
        { t: 100, v: 90 }, // up through 70 at 50
        { t: 200, v: 80 },
        { t: 300, v: 40 }, // down through 70 at 225
        { t: 400, v: 76 }, // up through 70 at 383.33…
      ],
      70,
    );
    expect(pieces.map((p) => p.over)).toEqual([false, true, false, true]);
    expect(pieces[1].points[0]).toEqual({ t: 50, v: 70 });
    expect(pieces[2].points[0]).toEqual({ t: 225, v: 70 });
    expect(pieces[3].points[0].t).toBeCloseTo(383.333, 3);
    expect(pieces[3].points[0].v).toBe(70);
    // The pieces meet: each ends where the next begins.
    for (let i = 1; i < pieces.length; i++)
      expect(pieces[i].points[0]).toEqual(pieces[i - 1].points[pieces[i - 1].points.length - 1]);
  });

  it('counts a value equal to the threshold as not past it', () => {
    const pieces = naifChartCut(
      [
        { t: 0, v: 60 },
        { t: 10, v: 70 },
        { t: 20, v: 80 },
      ],
      70,
    );
    expect(pieces.map((p) => p.over)).toEqual([false, true]);
    expect(pieces[1].points[0], 'the crossing is the sample on the threshold').toEqual({
      t: 10,
      v: 70,
    });
  });

  it('leaves a line whole without a threshold, or wholly on one side', () => {
    const line = [
      { t: 0, v: 80 },
      { t: 10, v: 90 },
    ];
    expect(naifChartCut(line, null)).toEqual([{ over: false, points: line }]);
    expect(naifChartCut(line, 70)).toEqual([{ over: true, points: line }]);
    expect(naifChartCut([], 70)).toEqual([]);
  });
});

describe('naifChartSplit and naifChartPieces (stale data)', () => {
  const line = [
    { t: 0, v: 60 },
    { t: 10, v: 80 },
    { t: 20, v: 90 },
  ];

  it('splits at a moment, the interpolated point closing one side and opening the other', () => {
    expect(naifChartSplit(line, 5)).toEqual([
      [
        { t: 0, v: 60 },
        { t: 5, v: 70 },
      ],
      [{ t: 5, v: 70 }, ...line.slice(1)],
    ]);
    expect(naifChartSplit(line, 10)[0].at(-1)).toEqual({ t: 10, v: 80 });
    expect(naifChartSplit(line, 30)).toEqual([line, []]);
    expect(naifChartSplit(line, -1)).toEqual([[], line]);
  });

  it('draws what follows staleFrom as stale whatever its value: never a breach, never health', () => {
    const pieces = naifChartPieces(line, 70, 15);
    expect(pieces.map((p) => [p.over, p.stale])).toEqual([
      [false, false],
      [true, false],
      [false, true],
    ]);
    expect(pieces[2].points[0]).toEqual({ t: 15, v: 85 });
    expect(naifChartPieces(line, 70, null).every((p) => !p.stale)).toBe(true);
  });
});

describe('naifChartNice (round axes)', () => {
  it('starts at 0 and reaches the top in round steps', () => {
    expect(naifChartNice(100).ticks).toEqual([0, 25, 50, 75, 100]);
    expect(naifChartNice(4.26).ticks).toEqual([0, 2, 4, 6]);
    expect(naifChartNice(900).ticks).toEqual([0, 250, 500, 750, 1000]);
    expect(naifChartNice(1.1).ticks).toEqual([0, 0.5, 1, 1.5]);
    expect(naifChartNice(0.042).ticks).toEqual([0, 0.02, 0.04, 0.06]);
    expect(naifChartNice(0).ticks, 'nothing to scale: a unit axis').toEqual([
      0, 0.25, 0.5, 0.75, 1,
    ]);
  });

  it('always draws 4–5 lines, the zero among them, the top at or above the value', () => {
    for (let i = 1; i < 400; i++) {
      const max = Math.pow(10, (i % 13) - 4) * (1 + ((i * 7919) % 997) / 100);
      const s = naifChartNice(max);
      expect(s.ticks.length, `max ${max}`).toBeGreaterThanOrEqual(4);
      expect(s.ticks.length, `max ${max}`).toBeLessThanOrEqual(5);
      expect(s.ticks[0]).toBe(0);
      expect(s.max, `max ${max}`).toBeGreaterThanOrEqual(max);
      const mantissa = s.step / Math.pow(10, Math.floor(Math.log10(s.step)));
      expect([1, 2, 2.5, 5], `step ${s.step}`).toContain(Number(mantissa.toPrecision(6)));
    }
  });

  it('writes capacity 1024-based, in the unit of the largest value', () => {
    const TB = 1024 ** 4;
    const GB = 1024 ** 3;
    const t = naifChartCapacity(3.4 * TB, 'en');
    expect(t.unit).toBe('TB');
    expect(t.ticks.map((x) => x.label)).toEqual(['0', '1', '2', '3', '4']);
    expect(t.ticks[2].value).toBe(2 * TB);
    expect(t.max).toBe(4 * TB);
    const g = naifChartCapacity(900 * GB, 'en');
    expect(g.unit).toBe('GB');
    expect(g.ticks.map((x) => x.label)).toEqual(['0', '250', '500', '750', '1,000']);
    expect(naifChartCapacity(1.1 * TB, 'en').ticks.map((x) => x.label)).toEqual([
      '0',
      '0.5',
      '1',
      '1.5',
    ]);
  });
});

describe('naifChartLogAxis (K-57)', () => {
  const said = (a: ReturnType<typeof naifChartLogAxis>) => a.ticks.map((t) => t.label + t.unit);

  it('puts counts on powers of ten, from the decade under the least to the one over the most', () => {
    const a = naifChartLogAxis(3, 4000, 'count', 'en-US');
    expect(said(a)).toEqual(['1', '10', '100', '1,000', '10,000']);
    expect([a.min, a.max]).toEqual([1, 10_000]);
  });

  it('changes a duration’s unit at a second, and keeps six lines at most', () => {
    expect(said(naifChartLogAxis(0.5, 20_000, 'duration', 'en-US'))).toEqual([
      '0.1 ms',
      '10 ms',
      '1 s',
      '100 s',
    ]);
  });

  it('puts rates on each 1024-based unit’s 1, 10 and 100', () => {
    expect(said(naifChartLogAxis(2048, 50 * 1024 * 1024, 'rate', 'en-US'))).toEqual([
      '1 KB/s',
      '10 KB/s',
      '100 KB/s',
      '1 MB/s',
      '10 MB/s',
      '100 MB/s',
    ]);
  });

  it('gives an axis of one decade its 2 and 5 lines; nothing positive is one decade from 1', () => {
    expect(said(naifChartLogAxis(12, 80, 'count', 'en-US'))).toEqual(['10', '20', '50', '100']);
    expect(said(naifChartLogAxis(Infinity, 0, 'count', 'en-US'))[0]).toBe('1');
  });
});

describe('naifChartZoomBucket (K-57)', () => {
  it('samples a zoomed window as finely as 360 buckets allow; the ranges as §20 does', () => {
    expect(naifChartZoomBucket(HOUR)).toBe(MIN);
    expect(naifChartZoomBucket(6 * HOUR)).toBe(MIN);
    expect(naifChartZoomBucket(12 * HOUR)).toBe(5 * MIN);
    for (const r of ['24h', '7d', '30d'] as NaifChartRange[])
      expect(naifChartZoomBucket(NAIF_CHART_RANGES[r].span)).toBe(NAIF_CHART_RANGES[r].bucket);
  });
});

describe('naifChartTimeTicks (user time zone)', () => {
  it('marks round minutes over a zoomed hour or two (K-57)', () => {
    const from = T0 + 7 * MIN;
    const ticks = naifChartTimeTicks(from, from + 2 * HOUR, 600, 64);
    expect(ticks.length).toBeGreaterThan(4);
    for (const t of ticks) expect(new Date(t).getMinutes() % 15, 'every quarter hour').toBe(0);
  });

  it('marks whole local hours over a day, every few hours, at least `spacing` px apart', () => {
    const from = T0 + 13 * MIN;
    const to = from + DAY;
    const ticks = naifChartTimeTicks(from, to, 900, 64);
    const px = 900 / DAY;
    expect(ticks.length).toBeGreaterThan(4);
    const step = (ticks[1] - ticks[0]) / HOUR;
    for (let i = 0; i < ticks.length; i++) {
      const d = new Date(ticks[i]);
      expect(d.getMinutes(), 'a whole hour').toBe(0);
      expect(ticks[i]).toBeGreaterThanOrEqual(from);
      expect(ticks[i]).toBeLessThanOrEqual(to);
      if (i) expect((ticks[i] - ticks[i - 1]) * px).toBeGreaterThanOrEqual(64);
      expect(d.getHours() % step, 'on the step').toBe(0);
    }
    expect(naifChartTimeTicks(from, to, 300, 64).length, 'fewer when narrow').toBeLessThan(
      ticks.length,
    );
  });

  it('marks local midnights over a week or a month', () => {
    const from = T0 + 5 * HOUR;
    for (const [span, width] of [
      [7 * DAY, 900],
      [30 * DAY, 900],
    ]) {
      const ticks = naifChartTimeTicks(from, from + span, width, 64);
      expect(ticks.length).toBeGreaterThan(2);
      for (const t of ticks) {
        const d = new Date(t);
        expect(d.getHours() + d.getMinutes(), 'midnight').toBe(0);
      }
    }
    expect(naifChartTimeTicks(0, 0, 900)).toEqual([]);
  });
});

describe('paths, scales and labels', () => {
  it('writes a polyline to a tenth of a pixel, and measures it', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 3, y: 4 },
      { x: 3.04, y: 10.06 },
    ];
    expect(naifChartPath(pts)).toBe('M0 0L3 4L3 10.1');
    expect(naifChartLength(pts)).toBeCloseTo(5 + Math.hypot(0.04, 6.06), 6);
    expect(naifChartPath([])).toBe('');
  });

  it('maps a domain onto a range, upside down when asked', () => {
    const y = naifChartLinear([0, 100], [274, 26]);
    expect(y(0)).toBe(274);
    expect(y(100)).toBe(26);
    expect(y(50)).toBe(150);
  });

  it('leaves labels that do not collide where they want to be', () => {
    expect(naifChartLabelLayout([20, 80, 140], 14)).toEqual([20, 80, 140]);
  });

  it('pushes colliding labels at least 14 px apart, keeping their order, round the mean', () => {
    const out = naifChartLabelLayout([100, 104, 60, 101], 14);
    const sorted = [...out].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++)
      expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(14 - 1e-9);
    expect(out[2], 'alone').toBe(60);
    // 100, 101, 104 in that order down the column, centred on where they wanted to be.
    expect(out[0]).toBeLessThan(out[3]);
    expect(out[3]).toBeLessThan(out[1]);
    expect((out[0] + out[3] + out[1]) / 3).toBeCloseTo((100 + 101 + 104) / 3, 6);
  });

  it('keeps a crowd inside its bounds where there is room', () => {
    const out = naifChartLabelLayout([270, 272, 274], 14, 30, 274);
    expect(Math.max(...out)).toBeLessThanOrEqual(274);
    expect(out).toEqual([246, 260, 274]);
    const top = naifChartLabelLayout([10, 11], 14, 30, 274);
    expect(top).toEqual([30, 44]);
  });

  it('finds the nearest moment', () => {
    const times = [0, 10, 20, 30];
    expect(naifChartNearest(times, -5)).toBe(0);
    expect(naifChartNearest(times, 14)).toBe(1);
    expect(naifChartNearest(times, 15), 'halfway goes back').toBe(1);
    expect(naifChartNearest(times, 16)).toBe(2);
    expect(naifChartNearest(times, 99)).toBe(3);
    expect(naifChartNearest([], 5)).toBe(-1);
  });
});

describe('naifChartAxis: the units an infrastructure chart draws (D-4)', () => {
  it('percent stays 0–100; bytes stay 1024-based', () => {
    expect(naifChartAxis(37, 'percent', 'en').ticks.map((t) => t.label)).toEqual([
      '0',
      '25',
      '50',
      '75',
      '100',
    ]);
    expect(naifChartAxis(3.4 * 1024 ** 4, 'bytes', 'en').unit).toBe('TB');
  });

  it('a rate is bytes a second, 1024-based: network in and out', () => {
    const a = naifChartAxis(1.4 * 1024 ** 2, 'rate', 'en');
    expect(a.unit).toBe('MB/s');
    expect(a.ticks.map((t) => t.label)).toEqual(['0', '0.5', '1', '1.5']);
  });

  it('a count is a plain number on round lines: IOPS', () => {
    const a = naifChartAxis(8_700, 'count', 'en');
    expect(a.unit).toBe('');
    expect(a.ticks.map((t) => t.label)).toEqual(['0', '2,500', '5,000', '7,500', '10,000']);
  });

  it('a duration is milliseconds, seconds from a thousand: latency', () => {
    const ms = naifChartAxis(14, 'duration', 'en');
    expect(ms.unit).toBe('ms');
    expect(ms.ticks.at(-1)?.label).toBe('15');
    const s = naifChartAxis(3_400, 'duration', 'en');
    expect(s.unit).toBe('s');
    expect(s.ticks.map((t) => t.label)).toEqual(['0', '1', '2', '3', '4']);
    expect(s.max).toBe(4_000);
  });
});

describe('axes with nothing much to show (review §6)', () => {
  it('a byte axis never counts fractions of a byte: zeros draw 0–1 KB', () => {
    const a = naifChartAxis(0, 'bytes', 'en');
    expect(a.unit).toBe('KB');
    expect(a.ticks.at(-1)?.label).toBe('1');
    expect(naifChartAxis(0, 'rate', 'en').unit).toBe('KB/s');
  });

  it('a top that rounds past 1024 goes up a unit: 1,020 GB is a TB axis', () => {
    const a = naifChartAxis(1020 * 1024 ** 3, 'bytes', 'en');
    expect(a.unit).toBe('TB');
    expect(a.ticks.at(-1)?.label).toBe('1');
  });

  it('a count is whole: zeros draw 0–4', () => {
    expect(naifChartAxis(0, 'count', 'en').ticks.map((t) => t.label)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
    ]);
  });
});
