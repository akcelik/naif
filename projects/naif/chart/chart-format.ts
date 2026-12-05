/*
 * What the charts share inside the library: how values and moments are
 * written (spec §9), the sampled lines of a time chart, and the datagrid
 * that "View as table" opens. Not part of the public API.
 */
import {
  NaifDatagridColumn,
  NaifDatagridStatus,
  NaifDatagridValue,
  naifCapacity,
} from '@akcelik/naif/datagrid';
import {
  NaifChartBucket,
  NaifChartEvent,
  NaifChartStatus,
  NaifChartSample,
  NaifTimedSeries,
  NaifChartUnit,
  naifChartNearest,
  naifChartSample,
  naifChartSamples,
  naifChartTime,
} from './chart-model';
import { NaifChartText } from './chart-text';

/** Values and moments as the charts write them (spec §9). */
export class ChartFormat {
  private readonly percents: Intl.NumberFormat;
  private readonly counts: Intl.NumberFormat;
  private readonly clock: Intl.DateTimeFormat;
  private readonly clockUtc: Intl.DateTimeFormat;
  private readonly day: Intl.DateTimeFormat;
  private readonly dayUtc: Intl.DateTimeFormat;
  private readonly dayClock: Intl.DateTimeFormat;
  private readonly dayClockUtc: Intl.DateTimeFormat;
  private readonly date: Intl.DateTimeFormat;

  private readonly limits: Intl.NumberFormat;
  /** Seconds of a duration: three figures (2.35 s, 12.4 s). */
  private readonly seconds: Intl.NumberFormat;

  constructor(readonly locale: string) {
    this.limits = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    this.seconds = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 });
    // At most one decimal (§9, K-21): 74%, 2.4% — as the grid, the stat strip and the meter.
    this.percents = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    this.counts = new Intl.NumberFormat(locale);
    const hm = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
    this.clock = new Intl.DateTimeFormat(locale, hm);
    this.clockUtc = new Intl.DateTimeFormat(locale, { ...hm, timeZone: 'UTC' });
    this.day = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
    this.dayUtc = new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const dhm = { month: 'short', day: 'numeric', ...hm } as const;
    this.dayClock = new Intl.DateTimeFormat(locale, dhm);
    this.dayClockUtc = new Intl.DateTimeFormat(locale, { ...dhm, timeZone: 'UTC' });
    this.date = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  /**
   * A value and its unit apart: "74.2" "%", "147" "GB" (three figures,
   * 1024-based), "1.50" "MB/s", "8,734" with none, "12.3" "ms", "2.35" "s".
   */
  value(v: number, unit: NaifChartUnit): NaifDatagridValue {
    switch (unit) {
      case 'bytes':
        return naifCapacity(v, this.locale);
      case 'rate': {
        const c = naifCapacity(v, this.locale);
        return { value: c.value, unit: c.unit ? `${c.unit}/s` : null };
      }
      case 'count':
        return { value: this.limits.format(v), unit: null };
      case 'duration':
        return Math.abs(v) >= 1000
          ? { value: this.seconds.format(v / 1000), unit: 's' }
          : { value: this.limits.format(v), unit: 'ms' };
      default:
        return { value: this.percents.format(v), unit: '%' };
    }
  }

  /** A value in one string, for words: "74.2%", "147 GB". */
  said(v: number, unit: NaifChartUnit): string {
    const f = this.value(v, unit);
    return f.unit === '%' ? `${f.value}%` : f.unit ? `${f.value} ${f.unit}` : f.value;
  }

  /** A threshold as policy writes it: "70%", "72.5%", "4.00 TB". */
  limit(v: number, unit: NaifChartUnit): string {
    return unit === 'percent' ? `${this.limits.format(v)}%` : this.said(v, unit);
  }

  count(n: number): string {
    return this.counts.format(n);
  }

  /** A moment in the user's time zone: "14:20", or "Dec 2, 14:20" over a longer range. */
  moment(t: number, long: boolean): string {
    return (long ? this.dayClock : this.clock).format(t);
  }

  /**
   * True when two moments fall on different days in the user's time zone:
   * a window like that needs the day said with each moment ("Dec 1, 16:40"),
   * or "16:40" could be either day.
   */
  spansDays(from: number, to: number): boolean {
    return this.date.format(from) !== this.date.format(to);
  }

  /** The same moment in UTC. */
  utc(t: number, long: boolean): string {
    return (long ? this.dayClockUtc : this.clockUtc).format(t);
  }

  /** The day of a moment in UTC, as `tick` writes a local one. */
  utcDay(t: number): string {
    return this.dayUtc.format(t);
  }

  /** A label of the time axis: "14:00", or "Dec 2" over a longer range. */
  tick(t: number, long: boolean): string {
    return (long ? this.day : this.clock).format(t);
  }
}

/** A series ready to draw: its samples in order, its buckets, and its latest value. */
export interface ChartLine {
  name: string;
  samples: NaifChartSample[];
  buckets: NaifChartBucket[];
  byTime: Map<number, NaifChartBucket>;
  /** The latest sample in the range: the value the series carries at its end. */
  last: NaifChartSample | null;
}

/** The samples of each series, in order — kept while only the range changes. */
export function chartSamples(series: readonly NaifTimedSeries[]): NaifChartSample[][] {
  return series.map((s) => naifChartSamples(s.points));
}

/** Each series sampled into the range's buckets (spec §20). */
export function chartLines(
  series: readonly NaifTimedSeries[],
  samples: readonly NaifChartSample[][],
  from: number,
  to: number,
  bucket: number,
): ChartLine[] {
  return series.map((s, i) => {
    const own = samples[i] ?? [];
    const buckets = naifChartSample(own, from, to, bucket);
    let last: NaifChartSample | null = null;
    for (let k = own.length - 1; k >= 0; k--) {
      const p = own[k];
      if (p.t > to) continue;
      if (p.t < from) break;
      if (p.v !== null) {
        last = p;
        break;
      }
    }
    return {
      name: s.name,
      samples: own,
      buckets,
      byTime: new Map(buckets.map((b) => [b.t, b])),
      last,
    };
  });
}

/** Every moment at which any line has a bucket, in order. */
export function chartPositions(lines: readonly ChartLine[]): number[] {
  const set = new Set<number>();
  for (const l of lines) for (const b of l.buckets) set.add(b.t);
  return [...set].sort((a, b) => a - b);
}

/** A row of a chart's table: one moment, each series' bucket there. */
export interface ChartTableRow {
  id: number;
  t: number;
  cells: (NaifChartBucket | null)[];
  over: boolean[];
  stale: boolean;
  event: string | null;
}

/**
 * A chart status as the datagrid's cell tone, for the table "View as table"
 * opens: the nearest tone it has; success is no alarm, so it is plain.
 */
export function chartGridTone(status: NaifChartStatus): NaifDatagridStatus | null {
  return GRID_TONE[status];
}

const GRID_TONE: Record<NaifChartStatus, NaifDatagridStatus | null> = {
  accent: 'accent',
  success: null,
  warning: 'warning',
  critical: 'critical',
};

/** The table "View as table" opens for a time chart: one row per moment, newest first. */
export function chartSeriesTable(o: {
  lines: readonly ChartLine[];
  /** The buckets hold several samples: each series gets an Avg and a Max column. */
  sampled: boolean;
  unit: NaifChartUnit;
  threshold: number | null;
  status: NaifChartStatus;
  /** The words after a value past the threshold. */
  above: string;
  staleFrom: number | null;
  events: readonly NaifChartEvent[];
  long: boolean;
  format: ChartFormat;
  text: NaifChartText;
}): { columns: NaifDatagridColumn<ChartTableRow>[]; rows: ChartTableRow[] } {
  const positions = chartPositions(o.lines);
  const rows: ChartTableRow[] = positions.map((t) => {
    const cells = o.lines.map((l) => l.byTime.get(t) ?? null);
    const stale = o.staleFrom !== null && t > o.staleFrom;
    return {
      id: t,
      t,
      cells,
      over: cells.map((b) => !stale && !!b && o.threshold !== null && b.max > o.threshold),
      stale,
      event: null,
    };
  });
  for (const e of o.events) {
    const t = naifChartTime(e.t);
    const i = naifChartNearest(positions, t);
    if (i < 0) continue;
    const row = rows[i];
    row.event = row.event ? `${row.event}; ${e.label}` : e.label;
  }
  rows.reverse();

  const value = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? o.format.value(v, o.unit) : null;
  const columns: NaifDatagridColumn<ChartTableRow>[] = [
    {
      key: 'time',
      label: o.text.time,
      mono: true,
      sortable: true,
      value: (r) => r.t,
      format: (v) => o.format.moment(v as number, o.long),
      // Stale once, in words, on the row's own header; the row is muted.
      description: (r) => (r.stale ? o.text.staleValue : null),
    },
  ];
  const gridTone = chartGridTone(o.status);
  o.lines.forEach((l, i) => {
    const tone = (r: ChartTableRow) => (r.over[i] ? gridTone : null);
    const description = (r: ChartTableRow) => (r.over[i] ? o.above : null);
    if (o.sampled) {
      columns.push(
        {
          key: `avg${i}`,
          label: o.text.avg,
          group: l.name,
          numeric: true,
          sortable: true,
          value: (r) => r.cells[i]?.avg ?? null,
          format: value,
        },
        {
          key: `max${i}`,
          label: o.text.max,
          group: l.name,
          numeric: true,
          sortable: true,
          value: (r) => r.cells[i]?.max ?? null,
          format: value,
          status: tone,
          description,
        },
      );
    } else {
      columns.push({
        key: `v${i}`,
        label: l.name,
        numeric: true,
        sortable: true,
        value: (r) => r.cells[i]?.max ?? null,
        format: value,
        status: tone,
        description,
      });
    }
  });
  if (rows.some((r) => r.event))
    columns.push({ key: 'event', label: o.text.event, value: (r) => r.event, wrap: true });
  return { columns, rows };
}
