import { InjectionToken, Provider } from '@angular/core';
import { type NaifTextPart, ɵnaifTextOverlay } from '@akcelik/naif/core';
import { NaifChartRange } from './chart-model';

/**
 * The charts' own words — the band's action and range control, the axis's
 * "now", the guardrail's label, the table's headers, and the pieces of the
 * summary sentence and of what a screen reader hears while the arrow keys
 * move along the data. English by default; an app in another language gives
 * its own with `provideNaifChartText()`. Values, times and names arrive
 * already formatted (`Intl.NumberFormat`, `Intl.DateTimeFormat`).
 */
export interface NaifChartText {
  /** The language the words are in, for `lang` (the band's heading is an uppercase LABEL). */
  lang: string;
  viewAsTable: string;
  viewAsChart: string;
  /** The right end of the time axis. */
  now: string;
  /** The range control's name. */
  range: string;
  /** The range control's words: "24 h", "7 d", "30 d". */
  ranges: Record<NaifChartRange, string>;
  /** The range in the summary sentence: "the last 24 hours". */
  rangeLong: Record<NaifChartRange, string>;
  /** After the context in the band: "last 24 h". */
  last: (range: string) => string;
  /** Each range's sampling step, for the tooltip: "5 min". */
  buckets: Record<NaifChartRange, string>;
  /** The guardrail's label on the line: "Guardrail 70%". */
  guardrail: (value: string) => string;
  /** A ranking's limit, in its band: "limit 80%". */
  limit: (value: string) => string;
  /** Small multiples' scale, in their band: "0–100%, dashed 70%". */
  scale: (top: string, threshold: string | null) => string;
  /** After a sampled time in the tooltip: "max of 5 min". */
  maxOf: (bucket: string) => string;
  /** The UTC beside a local time: "11:20 UTC". */
  utc: (time: string) => string;
  /** After a value past the guardrail (tooltip, table, what is heard). */
  aboveGuardrail: string;
  aboveLimit: string;
  aboveThreshold: string;
  /** After a value that is stale. */
  staleValue: string;
  /** A series with no value at that moment (a gap). */
  noValue: string;
  /** The words of the stale mark in the band, before "· as of 16:05". */
  stale: string;
  /** The sentence in place of the plot on the first load (spec §19). */
  loading: string;
  /** The loading line's name. */
  loadingLine: string;
  /** The band's word while new data is on its way. */
  refreshing: string;
  /** The band's flat button after a refresh failed. */
  retry: string;
  refreshingLine: string;
  /** The sentence in place of the plot when there is nothing to draw. */
  noData: string;
  /** The table's headers. */
  time: string;
  name: string;
  value: string;
  avg: string;
  max: string;
  event: string;
  /** The table's rows, in the plural ("No points."). */
  points: string;
  /** "CPU and memory of DC2.TnD.CL.01 over the last 24 hours." */
  summary: (heading: string, context: string, range: string) => string;
  /** "Memory crosses the 70% guardrail at 08:10." */
  crosses: (series: string, guardrail: string, time: string) => string;
  /** "No series crosses the 70% guardrail." */
  stays: (guardrail: string) => string;
  /** "HV-DC2-N05 lost at 14:20." */
  eventAt: (label: string, time: string) => string;
  /** "Data is stale since 16:05." */
  staleSince: (time: string) => string;
  /** "Data is stale." — when the time of the last good reading is not known. */
  staleUnknown: string;
  /** Small multiples: the series that alone are stale, "Stale: HV-DC2-N05, HV-DC2-N06." */
  staleSeries: (names: string) => string;
  /** How to read the values with the keyboard. */
  keys: string;
  /** "7 volumes, highest DC2.CSV.Prd.T01.L003 at 83.0%." */
  ranking: (heading: string, context: string, count: string, noun: string) => string;
  highest: (name: string, value: string) => string;
  /** "1 above the 80% limit." / "None above the 80% limit." */
  overLimit: (count: number, countText: string, limit: string) => string;
  /** "Host CPU over the last 24 hours, 12 hosts on one scale." */
  multiples: (heading: string, range: string, count: string, noun: string) => string;
  /** "HV-DC2-N07 above the 70% threshold." / "None above the 70% threshold." */
  overThreshold: (names: string[], threshold: string) => string;
  /** What is heard at a moment: "14:20: CPU 62.0%, Memory 74.2% above the guardrail." */
  point: (time: string, values: string) => string;
  /** One item among several: "3 of 7". */
  position: (n: string, of: string) => string;
  // Batch 6b (K-56): the sparkline, the donut and the legend.
  /** A sparkline's summary: "Latest 62%, lowest 31%, highest 74%." */
  sparkline: (latest: string, low: string, high: string) => string;
  /** A donut's summary: "Donut chart: Running 36 (82%), Stopped 8 (18%)." */
  donut: (parts: readonly string[]) => string;
  /** One slice in a donut's summary and centre: "Running 36 (82%)". */
  share: (label: string, value: string, percent: string) => string;
  /** A slice with no label: "Slice 3". */
  slice: (n: string) => string;
  // K-57: the general chart's stacking, log scale, brush and zoom.
  /** A stacked chart's sum, in the tooltip and the summary. */
  total: string;
  /** After a sampled time in a stacked chart's tooltip: "mean of 5 min". */
  meanOf: (bucket: string) => string;
  /** A zoomed window's sampling step: "1 min", "2 h". */
  step: (ms: number) => string;
  /** A stretch of time: "14:20–15:40". */
  between: (from: string, to: string) => string;
  /** Said of a stacked chart: how its lines are read. */
  stackedNote: string;
  /** Said of a log axis. */
  logNote: string;
  /** How to select with the keyboard; `zoom` when Enter zooms in. */
  brushKeys: (zoom: boolean) => string;
  /** What is heard as a selection grows: "Selected 14:20 to 15:40." */
  selected: (from: string, to: string) => string;
  /** What is heard on zooming in: "Zoomed to 14:20–15:40." */
  zoomedTo: (window: string) => string;
  /** What is heard on zooming out. */
  zoomedOut: string;
  /** The band's button while zoomed. */
  resetZoom: string;
  // The general chart, UIStruct's `strct-chart` (K-61).
  /** In place of a chart with nothing to draw. */
  chartEmpty: string;
  /** A one-series chart's summary: "Chart, 12 points. Lowest 3, highest 9, latest 5." */
  chartPoints: (count: string, low: string, high: string, latest: string) => string;
  /** A chart of several series: "Chart, 2 series: In latest 4; Out latest 6." */
  chartSeries: (count: string, parts: readonly string[]) => string;
  /** One series in that summary: "In latest 4". */
  latest: (label: string, value: string) => string;
  /** A series with no label: "Series 2". */
  seriesName: (n: string) => string;
  /** A point with no label, in what is heard: "Point 3". */
  pointName: (n: string) => string;
  /** How long ago a live point came: "12 s ago". */
  ago: (seconds: string) => string;
}

export const NAIF_CHART_TEXT_EN: NaifChartText = {
  lang: 'en',
  viewAsTable: 'View as table',
  viewAsChart: 'View as chart',
  now: 'now',
  range: 'Range',
  ranges: { '24h': '24 h', '7d': '7 d', '30d': '30 d' },
  rangeLong: { '24h': 'the last 24 hours', '7d': 'the last 7 days', '30d': 'the last 30 days' },
  last: (range) => `last ${range}`,
  buckets: { '24h': '5 min', '7d': '30 min', '30d': '2 h' },
  guardrail: (v) => `Guardrail ${v}`,
  limit: (v) => `limit ${v}`,
  scale: (top, threshold) => `0–${top}${threshold ? `, dashed ${threshold}` : ''}`,
  maxOf: (bucket) => `max of ${bucket}`,
  utc: (time) => `${time} UTC`,
  aboveGuardrail: 'above the guardrail',
  aboveLimit: 'above the limit',
  aboveThreshold: 'above the threshold',
  staleValue: 'stale',
  noValue: 'no data',
  stale: 'Stale',
  loading: 'Loading…',
  loadingLine: 'Loading',
  refreshing: 'Refreshing…',
  retry: 'Retry',
  refreshingLine: 'Refreshing',
  noData: 'No data in this range.',
  time: 'Time',
  name: 'Name',
  value: 'Value',
  avg: 'Avg',
  max: 'Max',
  event: 'Event',
  points: 'points',
  summary: (heading, context, range) =>
    `${heading}${context ? ` of ${context}` : ''} over ${range}.`,
  crosses: (series, guardrail, time) => `${series} crosses the ${guardrail} guardrail at ${time}.`,
  stays: (guardrail) => `No series crosses the ${guardrail} guardrail.`,
  eventAt: (label, time) => `${label} at ${time}.`,
  staleSince: (time) => `Data is stale since ${time}.`,
  staleUnknown: 'Data is stale.',
  staleSeries: (names) => `Stale: ${names}.`,
  keys: 'The arrow keys read the values.',
  ranking: (heading, context, count, noun) =>
    `${heading}${context ? `, ${context}` : ''}: ${count} ${noun}.`,
  highest: (name, value) => `Highest ${name} at ${value}.`,
  overLimit: (count, n, limit) =>
    count ? `${n} above the ${limit} limit.` : `None above the ${limit} limit.`,
  multiples: (heading, range, count, noun) =>
    `${heading} over ${range}, ${count} ${noun} on one scale.`,
  overThreshold: (names, threshold) =>
    names.length
      ? `${names.join(', ')} above the ${threshold} threshold.`
      : `None above the ${threshold} threshold.`,
  point: (time, values) => `${time}: ${values}.`,
  position: (n, of) => `${n} of ${of}`,
  // Batch 6b (K-56)
  sparkline: (latest, low, high) => `Latest ${latest}, lowest ${low}, highest ${high}.`,
  donut: (parts) => `Donut chart: ${parts.join(', ')}.`,
  share: (label, value, percent) => `${label} ${value} (${percent})`,
  slice: (n) => `Slice ${n}`,
  // K-57
  total: 'Total',
  meanOf: (bucket) => `mean of ${bucket}`,
  step: (ms) =>
    ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${Math.round(ms / 3_600_000)} h`,
  between: (from, to) => `${from}–${to}`,
  stackedNote: 'Each line stands on the one below; the top line is the total.',
  logNote: 'The value axis is logarithmic.',
  brushKeys: (zoom) =>
    zoom
      ? 'Shift and the arrow keys select a stretch of time; Enter zooms into it, Escape zooms out.'
      : 'Shift and the arrow keys select a stretch of time.',
  selected: (from, to) => `Selected ${from} to ${to}.`,
  zoomedTo: (window) => `Zoomed to ${window}.`,
  zoomedOut: 'Zoomed out.',
  resetZoom: 'Reset zoom',
  // The general chart (K-61)
  chartEmpty: 'No data',
  chartPoints: (count, low, high, latest) =>
    `Chart, ${count} points. Lowest ${low}, highest ${high}, latest ${latest}.`,
  chartSeries: (count, parts) => `Chart, ${count} series: ${parts.join('; ')}.`,
  latest: (label, value) => `${label} latest ${value}`,
  seriesName: (n) => `Series ${n}`,
  pointName: (n) => `Point ${n}`,
  ago: (seconds) => `${seconds} s ago`,
};

export const NAIF_CHART_TEXT = new InjectionToken<NaifChartText>('NAIF_CHART_TEXT', {
  providedIn: 'root',
  factory: () => NAIF_CHART_TEXT_EN,
});

/**
 * The charts' words in the app's language; what is not given stays
 * English, a group's words (`ranges`, `rangeLong`, `buckets`) one by one.
 */
export function provideNaifChartText(text: NaifTextPart<NaifChartText>): Provider {
  return { provide: NAIF_CHART_TEXT, useValue: ɵnaifTextOverlay(NAIF_CHART_TEXT_EN, text) };
}
