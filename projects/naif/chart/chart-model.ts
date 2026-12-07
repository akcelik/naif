/*
 * The charts' arithmetic (spec §20): time, sampling, gaps, the threshold cut,
 * the scales and the label layout. No chart library and no d3 (K-1: nothing
 * beyond Angular) — small pure functions, kept apart from the components so
 * they can be read, and tested, alone.
 */

/**
 * At most four series share one chart (spec §20): the four inks — the
 * primary, secondary and tertiary text's and the control line's — tell
 * them apart. More go to small multiples.
 */
export const NAIF_CHART_INKS = 4;

/**
 * The ink of the series at `place` (0 the first): the four inks in turn,
 * so a fifth is drawn in the first's. UIStruct's palette slot `chart-N` is
 * place N − 1, and `--chart-N` of its theme is this ink (K-73).
 */
export function naifChartInkAt(place: number): 1 | 2 | 3 | 4 {
  return ((((place % NAIF_CHART_INKS) + NAIF_CHART_INKS) % NAIF_CHART_INKS) + 1) as 1 | 2 | 3 | 4;
}

/**
 * UIStruct's palette slot named by a colour — `chart-3`, `var(--chart-3)` —
 * as its place (2), or null for any other colour.
 */
export function naifChartSlotPlace(color: string | null | undefined): number | null {
  const m = color ? /^(?:chart-(\d+)|var\(\s*--chart-(\d+)\s*\))$/.exec(color.trim()) : null;
  const n = m ? Number(m[1] ?? m[2]) : 0;
  return n >= 1 ? n - 1 : null;
}

/** A moment: a `Date`, epoch milliseconds, or an ISO 8601 string. */
export type NaifChartTime = Date | number | string;

/** One observation of a series; `v: null` is a sample that was not taken. */
export interface NaifChartPoint {
  t: NaifChartTime;
  v: number | null;
}

/**
 * A named series of timed observations (raw: the chart samples them itself),
 * for the time series and small multiples. UIStruct's index-based series is
 * `NaifChartSeries` (`naif-chart`).
 */
export interface NaifTimedSeries {
  name: string;
  /** What the series is known by when names repeat (two hosts of one name); its name otherwise. */
  id?: string;
  points: readonly NaifChartPoint[];
  /**
   * From this moment this series alone is stale (its last good observation):
   * one host's cell in small multiples greys while the others stay live.
   */
  staleFrom?: NaifChartTime | null;
}

/**
 * Something that happened at a moment: a 1px line with its words on top.
 * A problem (a host lost, a failover) is `critical`, red, as §20 draws an
 * event; `warning` is amber; a `note` — a deploy, a patch window, a
 * migration — is no state, so it is a dashed `text-secondary` line (K-57).
 */
export interface NaifChartEvent {
  t: NaifChartTime;
  label: string;
  /** How serious it is; `critical` when not given. */
  status?: NaifChartStatus | 'note';
}

/**
 * The time series' kind: lines, or a column for each sampling bucket
 * (K-57). UIStruct's chart kinds (with `area`) are `NaifChartType`.
 */
export type NaifTimeSeriesType = 'line' | 'bar';

/** The three ranges of the range control (spec §20). */
export type NaifChartRange = '24h' | '7d' | '30d';

/**
 * What the values are (spec §20, decision D-4):
 * - `percent` — on a fixed 0–100 axis;
 * - `bytes` — capacity, 1024-based, from 0 (GB, TB);
 * - `rate` — bytes a second, 1024-based: network in and out, disk throughput (MB/s);
 * - `count` — a plain number on round lines: IOPS, sessions (the heading names it);
 * - `duration` — milliseconds, written in seconds from a thousand: latency.
 */
export type NaifChartUnit = 'percent' | 'bytes' | 'rate' | 'count' | 'duration';

/**
 * A chart's status (UIStruct's `StrctChartStatus`): how serious a threshold
 * or an event is. Past a `warning` one the line is amber, past a `critical`
 * one red; `success` draws in the ok green and `accent` in the accent.
 */
export type NaifChartStatus = 'accent' | 'success' | 'warning' | 'critical';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Each range's span and its sampling step (spec §20, mandatory): 24 h in
 * 5 min buckets, 7 d in 30 min, 30 d in 2 h.
 */
export const NAIF_CHART_RANGES: Readonly<Record<NaifChartRange, { span: number; bucket: number }>> =
  {
    '24h': { span: DAY, bucket: 5 * MINUTE },
    '7d': { span: 7 * DAY, bucket: 30 * MINUTE },
    '30d': { span: 30 * DAY, bucket: 2 * HOUR },
  };

/** A moment as epoch milliseconds; `NaN` when it cannot be read. */
export function naifChartTime(t: NaifChartTime | null | undefined): number {
  if (t === null || t === undefined || t === '') return NaN;
  if (t instanceof Date) return t.getTime();
  if (typeof t === 'number') return t;
  return new Date(t).getTime();
}

/** A sample in numbers: time in ms, value or null. */
export interface NaifChartSample {
  t: number;
  v: number | null;
}

/** The newest sample's time; -Infinity with none. */
export function naifChartNewest(series: readonly (readonly NaifChartSample[])[]): number {
  let newest = -Infinity;
  for (const samples of series)
    if (samples.length && samples[samples.length - 1].t > newest)
      newest = samples[samples.length - 1].t;
  return newest;
}

/**
 * When data went stale by §19's rule: its last observation (a sample with a
 * value), once that is more than three collection intervals before `now`.
 * `null` while it is fresh, with nothing observed, or when the interval
 * cannot be told (review R-40).
 */
export function naifChartStaleFrom(
  series: readonly (readonly NaifChartSample[])[],
  interval: number,
  now: number,
): number | null {
  if (!(interval > 0)) return null;
  let last = -Infinity;
  for (const samples of series)
    for (let i = samples.length - 1; i >= 0; i--)
      if (samples[i].v !== null) {
        if (samples[i].t > last) last = samples[i].t;
        break;
      }
  return Number.isFinite(last) && now - last > 3 * interval ? last : null;
}

/** A series' points as numbers, in time order, unreadable times left out. */
export function naifChartSamples(points: readonly NaifChartPoint[]): NaifChartSample[] {
  const out: NaifChartSample[] = [];
  let sorted = true;
  for (const p of points) {
    const t = naifChartTime(p.t);
    if (!Number.isFinite(t)) continue;
    const v = typeof p.v === 'number' && Number.isFinite(p.v) ? p.v : null;
    if (out.length && t < out[out.length - 1].t) sorted = false;
    out.push({ t, v });
  }
  if (!sorted) out.sort((a, b) => a.t - b.t);
  return out;
}

/** The first index whose time is at or after `t` (binary search on sorted samples). */
function lowerBound(samples: readonly { t: number }[], t: number): number {
  let lo = 0;
  let hi = samples.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * The collection interval of raw samples: the median spacing between
 * consecutive samples of every series (0 when it cannot be told).
 */
export function naifChartInterval(series: readonly (readonly NaifChartSample[])[]): number {
  const gaps: number[] = [];
  for (const samples of series)
    for (let i = 1; i < samples.length; i++) {
      const d = samples[i].t - samples[i - 1].t;
      if (d > 0) gaps.push(d);
    }
  if (!gaps.length) return 0;
  gaps.sort((a, b) => a - b);
  return gaps[gaps.length >> 1];
}

/**
 * One sampling bucket (spec §20): the samples of `[t, t + bucket)`, thinned
 * to their mean — the line — and their maximum, which the threshold breach
 * and the tooltip read, so a short peak is never averaged away. `last` is
 * the bucket's latest sample.
 */
export interface NaifChartBucket {
  t: number;
  avg: number;
  max: number;
  last: number;
  count: number;
}

/**
 * The samples of `[from, to]` thinned into buckets of `bucket` ms, aligned
 * to the epoch so they stay where they are as time moves on. Empty buckets
 * are left out (a gap); so is a first bucket that began before `from`.
 */
export function naifChartSample(
  samples: readonly NaifChartSample[],
  from: number,
  to: number,
  bucket: number,
): NaifChartBucket[] {
  const out: NaifChartBucket[] = [];
  if (!(bucket > 0) || !(to >= from)) return out;
  let cur: NaifChartBucket | null = null;
  let sum = 0;
  const close = () => {
    if (cur && cur.count) {
      cur.avg = sum / cur.count;
      if (cur.t >= from) out.push(cur);
    }
  };
  for (let i = lowerBound(samples, from); i < samples.length; i++) {
    const s = samples[i];
    if (s.t > to) break;
    if (s.v === null) continue;
    const start = Math.floor(s.t / bucket) * bucket;
    if (!cur || cur.t !== start) {
      close();
      cur = { t: start, avg: 0, max: -Infinity, last: s.v, count: 0 };
      sum = 0;
    }
    cur.count++;
    sum += s.v;
    if (s.v > cur.max) cur.max = s.v;
    cur.last = s.v;
  }
  close();
  return out;
}

/**
 * Where a bucket is drawn (spec §20): at its mean — unless its maximum is
 * past the threshold, then at the maximum. The breach is computed with the
 * bucket's maximum, so it is drawn with it: a five-minute peak inside a
 * two-hour bucket still rises over the guardrail and takes its colour.
 */
export function naifChartDrawn(bucket: NaifChartBucket, threshold: number | null): number {
  return threshold !== null && bucket.max > threshold ? bucket.max : bucket.avg;
}

/**
 * The longest silence a line is drawn across: a bucket, or two collection
 * intervals when the samples are sparser than the buckets (one late sample is
 * not a gap; two missing ones are). Anything longer breaks the line (§20).
 */
export function naifChartJoin(bucket: number, interval: number): number {
  return Math.max(bucket, 2 * interval);
}

/**
 * Items cut into runs wherever two neighbours are more than `join` ms apart:
 * each run is one unbroken line, and nothing is drawn — or made up — between
 * runs (spec §20, data gaps).
 */
export function naifChartRuns<T extends { t: number }>(items: readonly T[], join: number): T[][] {
  const runs: T[][] = [];
  let run: T[] = [];
  for (const item of items) {
    if (run.length && item.t - run[run.length - 1].t > join) {
      runs.push(run);
      run = [];
    }
    run.push(item);
  }
  if (run.length) runs.push(run);
  return runs;
}

/** A point of a line in data space: time and value. */
export interface NaifChartXY {
  t: number;
  v: number;
}

/** A stretch of a line drawn one way: past the threshold or not, stale or not. */
export interface NaifChartPiece {
  points: NaifChartXY[];
  over: boolean;
  stale: boolean;
}

/**
 * A line cut at the threshold (spec §20): the parts past it apart from the
 * rest, each crossing computed exactly — the point between two samples
 * where the line meets the threshold, by linear interpolation — and shared
 * by the pieces on both sides, so the line stays whole. A value equal to the
 * threshold is not past it.
 */
export function naifChartCut(
  points: readonly NaifChartXY[],
  threshold: number | null,
): { points: NaifChartXY[]; over: boolean }[] {
  if (!points.length) return [];
  if (threshold === null) return [{ points: [...points], over: false }];
  const pieces: { points: NaifChartXY[]; over: boolean }[] = [];
  let cur = { points: [points[0]], over: points[0].v > threshold };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const over = b.v > threshold;
    if (over === cur.over) {
      cur.points.push(b);
      continue;
    }
    // a and b lie on either side (or a on it): the crossing is between them.
    const f = (threshold - a.v) / (b.v - a.v);
    const c = { t: a.t + f * (b.t - a.t), v: threshold };
    cur.points.push(c);
    pieces.push(cur);
    cur = { points: [c, b], over };
  }
  pieces.push(cur);
  return pieces;
}

/**
 * A line cut at a moment: the points up to it and the points after it, the
 * interpolated point at `t` closing the first and opening the second.
 */
export function naifChartSplit(
  points: readonly NaifChartXY[],
  t: number,
): [NaifChartXY[], NaifChartXY[]] {
  const i = lowerBound(points, t);
  if (i >= points.length) return [[...points], []];
  if (i === 0) return [[], [...points]];
  const a = points[i - 1];
  const b = points[i];
  if (b.t === t) return [points.slice(0, i + 1), points.slice(i)];
  const v = a.v + ((t - a.t) / (b.t - a.t)) * (b.v - a.v);
  const at = { t, v };
  return [
    [...points.slice(0, i), at],
    [at, ...points.slice(i)],
  ];
}

/**
 * One run of a line in pieces (spec §20): what follows `staleFrom` is stale
 * and drawn as such whatever its value — stale data never looks like a
 * breach or like health; the fresh part is cut at the threshold.
 */
export function naifChartPieces(
  run: readonly NaifChartXY[],
  threshold: number | null,
  staleFrom: number | null,
): NaifChartPiece[] {
  const [fresh, stale] =
    staleFrom === null || !Number.isFinite(staleFrom)
      ? [[...run], []]
      : naifChartSplit(run, staleFrom);
  const out: NaifChartPiece[] = naifChartCut(fresh, threshold).map((p) => ({
    ...p,
    stale: false,
  }));
  if (stale.length) out.push({ points: stale, over: false, stale: true });
  return out;
}

/** A linear scale from a domain onto a range. */
export function naifChartLinear(
  domain: readonly [number, number],
  range: readonly [number, number],
): (v: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}

/** A value axis from 0: its top and its round tick values. */
export interface NaifChartScale {
  max: number;
  step: number;
  ticks: number[];
}

/**
 * A value axis from 0 to a round value with 4–5 lines, the zero line among
 * them (spec §20): steps of 1, 2, 2.5 or 5 times a power of ten, the first
 * that reaches `max` in at most four steps — always three or four.
 */
export function naifChartNice(max: number): NaifChartScale {
  const top = Number.isFinite(max) && max > 0 ? max : 1;
  let base = Math.pow(10, Math.floor(Math.log10(top)) - 1);
  const factors = [1, 2, 2.5, 5];
  for (;;) {
    for (const f of factors) {
      const step = f * base;
      const n = Math.ceil(top / step - 1e-9);
      if (n <= 4) {
        const ticks = Array.from({ length: n + 1 }, (_, i) => round(i * step));
        return { max: round(n * step), step: round(step), ticks };
      }
    }
    base *= 10;
  }
}

/** Away from the binary-fraction noise of `0.1 * 3`. */
function round(v: number): number {
  return Number(v.toPrecision(12));
}

const CAPACITY_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];

/** A capacity axis: round values in one 1024-based unit, the bytes they stand for. */
export interface NaifChartCapacityScale {
  /** The top, in bytes. */
  max: number;
  /** Each line: its value in bytes and its figure in `unit` ("1.5"). */
  ticks: { value: number; label: string }[];
  /** "TB": written once, apart, on the top line. */
  unit: string;
}

/** A unit as written after its value: "%" close, any other a space away, none for nothing. */
export function naifChartUnitText(unit: string | null | undefined): string {
  return unit === '%' ? '%' : unit ? ` ${unit}` : '';
}

/**
 * The y axis for a unit, from 0 (spec §20, D-4): percent 0–100; bytes and
 * rates 1024-based in the unit of the largest value ("MB/s"); counts on
 * round lines; durations in ms, in s from a thousand. The unit is written
 * once, apart, on the top line ("" for a count).
 */
export function naifChartAxis(
  max: number,
  unit: NaifChartUnit,
  locale?: string,
): NaifChartCapacityScale {
  if (unit === 'percent')
    return {
      max: 100,
      ticks: [0, 25, 50, 75, 100].map((v) => ({ value: v, label: String(v) })),
      unit: '%',
    };
  if (unit === 'bytes') return naifChartCapacity(max, locale);
  if (unit === 'rate') {
    const scale = naifChartCapacity(max, locale);
    return { ...scale, unit: `${scale.unit}/s` };
  }
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const top = Number.isFinite(max) && max > 0 ? max : 1;
  const k = unit === 'duration' && top >= 1000 ? 1000 : 1;
  // A count is whole: no line at 0.25 of an operation (review §6).
  const nice = unit === 'count' ? wholeNice(top) : naifChartNice(top / k);
  return {
    max: nice.max * k,
    ticks: nice.ticks.map((t) => ({ value: t * k, label: format.format(t) })),
    unit: unit === 'duration' ? (k === 1000 ? 's' : 'ms') : '',
  };
}

/** Round lines on whole numbers: four at least, never a fraction. */
function wholeNice(top: number): NaifChartScale {
  const nice = naifChartNice(Math.max(top, 4));
  if (Number.isInteger(nice.step)) return nice;
  const step = Math.ceil(nice.step);
  const n = Math.ceil(Math.max(top, 4) / step - 1e-9);
  return { max: n * step, step, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) };
}

/**
 * A capacity axis from 0 (spec §9, §20): 1024-based like Windows, in the
 * unit of its largest value, with 4–5 round lines — 0 · 1 · 2 · 3 · 4 TB.
 */
export function naifChartCapacity(maxBytes: number, locale?: string): NaifChartCapacityScale {
  // A byte has no fraction: the axis reaches 1 KB at least (review §6).
  let n = Number.isFinite(maxBytes) && maxBytes > 1024 ? maxBytes : 1024;
  let u = 0;
  while (n >= 1024 && u < CAPACITY_UNITS.length - 1) {
    n /= 1024;
    u++;
  }
  let nice = naifChartNice(n);
  // A top that rounds past 1024 goes up a unit: 1,020 GB is a TB axis.
  if (nice.max >= 1024 && u < CAPACITY_UNITS.length - 1) {
    n /= 1024;
    u++;
    nice = naifChartNice(n);
  }
  const factor = Math.pow(1024, u);
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return {
    max: nice.max * factor,
    ticks: nice.ticks.map((t) => ({ value: t * factor, label: format.format(t) })),
    unit: CAPACITY_UNITS[u],
  };
}

/** A logarithmic value axis: its floor and top, and a line at each decade, each with its unit. */
export interface NaifChartLogAxis {
  min: number;
  max: number;
  ticks: { value: number; label: string; unit: string }[];
}

/**
 * A logarithmic axis for values that span decades (K-57): counts and
 * durations on powers of ten, rates on powers of ten in each 1024-based unit
 * (1 · 10 · 100 KB/s · 1 MB/s). The floor is the decade at or under the
 * smallest positive value, the top the one at or over the largest; an axis of
 * one decade gets its 2 and 5 lines too. A unit is written on every line,
 * for a decade may change it (100 ms · 1 s). Percent and bytes are not
 * drawn on it: §20 keeps them linear from 0.
 */
export function naifChartLogAxis(
  min: number,
  max: number,
  unit: 'count' | 'duration' | 'rate',
  locale?: string,
): NaifChartLogAxis {
  const base = unit === 'rate' ? 1024 : 1;
  const floor = unit === 'count' ? 1 : unit === 'rate' ? 1 : 1e-3;
  const lo = Number.isFinite(min) && min > 0 ? Math.max(min, floor) : floor;
  const hi = Number.isFinite(max) && max > lo ? max : lo;
  // The decades, and in a rate each unit's 1, 10 and 100.
  const decades = (mids: boolean): number[] => {
    const out: number[] = [];
    const steps = mids ? [1, 2, 5] : [1];
    if (base === 1)
      for (let k = Math.log10(floor); k <= 18; k++)
        for (const s of steps) out.push(round(s * Math.pow(10, k)));
    else
      for (let u = 0; u < CAPACITY_UNITS.length; u++)
        for (const k of [1, 10, 100]) for (const s of steps) out.push(s * k * Math.pow(1024, u));
    return out;
  };
  const pick = (mids: boolean) => {
    const all = decades(mids);
    let a = 0;
    while (a + 1 < all.length && all[a + 1] <= lo) a++;
    let b = a + 1;
    while (b < all.length - 1 && all[b] < hi) b++;
    return all.slice(a, b + 1);
  };
  let values = pick(false);
  if (values.length < 3) values = pick(true);
  // More than six lines crowd the axis: every other one, both ends kept.
  if (values.length > 6) {
    const last = values[values.length - 1];
    values = values.filter((_, i) => i % 2 === 0);
    if (values[values.length - 1] !== last) values.push(last);
  }
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const ticks = values.map((v) => {
    if (unit === 'count') return { value: v, label: format.format(v), unit: '' };
    if (unit === 'duration')
      return v >= 1000
        ? { value: v, label: format.format(round(v / 1000)), unit: ' s' }
        : { value: v, label: format.format(v), unit: ' ms' };
    let u = 0;
    while (u < CAPACITY_UNITS.length - 1 && v >= Math.pow(1024, u + 1)) u++;
    return {
      value: v,
      label: format.format(round(v / Math.pow(1024, u))),
      unit: ` ${CAPACITY_UNITS[u]}/s`,
    };
  });
  return { min: values[0], max: values[values.length - 1], ticks };
}

/**
 * The sampling step of a zoomed window (K-57): the first of 1 min, 5 min,
 * 30 min and 2 h that leaves at most 360 buckets — 24 h is 5 min, as §20
 * samples it; an hour is 1 min.
 */
export function naifChartZoomBucket(span: number): number {
  return [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR].find((b) => span / b <= 360) ?? 2 * HOUR;
}

/**
 * Round moments for the time axis between `from` and `to`, in the user's
 * time zone (spec §9): whole hours for a day — every 1, 2, 3, 4, 6, 8 or 12,
 * the first that leaves `spacing` px between labels across `width` px — and
 * local midnights for longer spans, every 1, 2, 3, 5, 7 or 14 days.
 */
export function naifChartTimeTicks(
  from: number,
  to: number,
  width: number,
  spacing = 64,
): number[] {
  const span = to - from;
  if (!(span > 0) || !(width > 0)) return [];
  const perMs = width / span;
  const out: number[] = [];
  // A zoomed window of an hour or two: round minutes, on the local clock.
  const minutes = [5, 10, 15, 30].find((m) => m * MINUTE * perMs >= spacing);
  if (minutes !== undefined && span <= 6 * HOUR) {
    const d = new Date(from);
    d.setSeconds(0, 0);
    if (d.getTime() < from) d.setMinutes(d.getMinutes() + 1);
    while (d.getTime() <= to) {
      if (d.getMinutes() % minutes === 0) out.push(d.getTime());
      d.setMinutes(d.getMinutes() + 1);
    }
    return out;
  }
  if (span <= 2 * DAY) {
    const step = [1, 2, 3, 4, 6, 8, 12, 24].find((h) => h * HOUR * perMs >= spacing) ?? 24;
    const d = new Date(from);
    d.setMinutes(0, 0, 0);
    if (d.getTime() < from) d.setHours(d.getHours() + 1);
    while (d.getTime() <= to) {
      if (d.getHours() % step === 0) out.push(d.getTime());
      d.setHours(d.getHours() + 1);
    }
    return out;
  }
  const step = [1, 2, 3, 5, 7, 14, 28].find((n) => n * DAY * perMs >= spacing) ?? 28;
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  if (d.getTime() < from) d.setDate(d.getDate() + 1);
  while (d.getTime() <= to) {
    // Days since the epoch in local time: the same days stay marked as time moves on.
    const day = Math.round((d.getTime() - d.getTimezoneOffset() * MINUTE) / DAY);
    if (day % step === 0) out.push(d.getTime());
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** The SVG path of a polyline, to a tenth of a pixel. */
export function naifChartPath(points: readonly { x: number; y: number }[]): string {
  let d = '';
  for (let i = 0; i < points.length; i++)
    d += `${i ? 'L' : 'M'}${tenth(points[i].x)} ${tenth(points[i].y)}`;
  return d;
}

function tenth(v: number): string {
  return String(Math.round(v * 10) / 10);
}

/** The length of a polyline, in its own units. */
export function naifChartLength(points: readonly { x: number; y: number }[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++)
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return len;
}

/** Labels set `gap` apart from `top`, for the layout below. */
interface LabelCluster {
  top: number;
  wants: number[];
}

/**
 * Direct labels set apart (spec §20): each wants to stand at its own `y`;
 * where they would come closer than `gap`, they are pushed apart vertically —
 * a crowd spreads evenly round the mean of where its labels wanted to be —
 * and kept between `min` and `max` where there is room. The order is kept.
 */
export function naifChartLabelLayout(
  ys: readonly number[],
  gap: number,
  min = -Infinity,
  max = Infinity,
): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  // Clusters of labels set gap apart; each is placed where its labels
  // move least: the mean of (wanted y − its place in the cluster × gap).
  const clusters: LabelCluster[] = [];
  const place = (c: LabelCluster) => {
    let s = 0;
    c.wants.forEach((w, k) => (s += w - k * gap));
    const n = c.wants.length;
    const top = s / n;
    const hi = max - (n - 1) * gap;
    c.top = Math.max(Math.min(top, hi), min);
  };
  for (const o of order) {
    clusters.push({ top: o.y, wants: [o.y] });
    place(clusters[clusters.length - 1]);
    while (clusters.length > 1) {
      const b = clusters[clusters.length - 1];
      const a = clusters[clusters.length - 2];
      if (a.top + a.wants.length * gap <= b.top + 1e-9) break;
      a.wants.push(...b.wants);
      clusters.pop();
      place(a);
    }
  }
  const out = new Array<number>(ys.length);
  let k = 0;
  for (const c of clusters) c.wants.forEach((_, j) => (out[order[k++].i] = c.top + j * gap));
  return out;
}

/** The index of the time nearest to `t` in sorted `times` (−1 when there are none). */
export function naifChartNearest(times: readonly number[], t: number): number {
  if (!times.length) return -1;
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  const i = lo;
  if (i <= 0) return 0;
  if (i >= times.length) return times.length - 1;
  return t - times[i - 1] <= times[i] - t ? i - 1 : i;
}
