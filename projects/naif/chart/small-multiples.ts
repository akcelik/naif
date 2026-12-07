import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { NaifProblem, NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifChartClip, NaifChartFrame } from './chart-frame';
import { NaifChartState } from './chart-state';
import {
  ChartFormat,
  ChartTableRow,
  chartLines,
  chartPositions,
  chartSamples,
  chartSeriesTable,
} from './chart-format';
import {
  NAIF_CHART_RANGES,
  NaifChartStatus,
  NaifChartRange,
  NaifTimedSeries,
  NaifChartTime,
  NaifChartUnit,
  naifChartAxis,
  naifChartUnitText,
  naifChartDrawn,
  naifChartInterval,
  naifChartJoin,
  naifChartNearest,
  naifChartNewest,
  naifChartPath,
  naifChartPieces,
  naifChartRuns,
  naifChartStaleFrom,
  naifChartTime,
} from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';

/** A cell's drawing: the viewBox every cell shares (§9's sparkline width, §20's 28 px). */
const VW = 240;
const VH = 28;

/** One cell as drawn. */
interface Cell {
  key: string;
  name: string;
  paths: { key: string; d: string; stale: boolean }[];
  value: string;
  unit: string;
  over: boolean;
  stale: boolean;
}

/**
 * Small multiples (spec §20): more than four series never share one chart;
 * each gets a small one of its own, all on the same scale.
 *
 *   <naif-small-multiples title="Host CPU" noun="hosts"
 *       [series]="hosts" [threshold]="70" range="24h" />
 *
 * - A grid `repeat(auto-fill, minmax(240px, 1fr))`, the cells parted by
 *   `line-row`. A cell: the name in mono 12, its value 15/600 on the right,
 *   a 28 px line in `text-secondary` and the threshold dashed across it.
 * - One scale for every cell (mandatory): percentages 0–100; bytes from 0
 *   to a round value over all the series together — computed once, or the
 *   comparison would lie.
 * - Only the value of a cell past the threshold turns `status-watch`
 *   (`status-critical` with `thresholdStatus="critical"`); the line stays ink.
 *   The same sampling as the time series: a bucket whose maximum passes the
 *   threshold is drawn at it, so a short peak still rises over the dash.
 * - Gaps break the line; from `staleFrom` on it is `text-tertiary` dashed,
 *   a stale value grey, "Stale · as of …" in the band.
 * - The cells together are `role="img"` named by a summary (how many, which
 *   are past the threshold), and take the focus: ← → move one moment along
 *   every cell at once — the values become that moment's and the band says
 *   when — ↑ ↓ move from cell to cell; what is reached is said politely.
 *   The pointer reads the same way. "View as table" shows every series.
 */
@Component({
  selector: 'naif-small-multiples',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifChartFrame, NaifChartClip, NaifEmptyState],
  template: `<naif-chart-frame
    [title]="title()"
    [level]="level()"
    [context]="bandContext()"
    [flush]="flush()"
    [loading]="loading()"
    [hasData]="hasData()"
    [asOf]="staleAt()"
    [stale]="failed()"
    [retryable]="failed() && (problem()?.retryable ?? true) && retryHeard()"
    (retry)="retried.next()"
    [(table)]="table"
    [tableLabel]="tableLabel()"
    [noun]="text.points"
    [columns]="tableData().columns"
    [rows]="tableData().rows"
    [rowId]="rowId"
    [rowStatus]="rowStatus"
  >
    <span naifChartBand class="naif-chart__note">
      @if (scrubTime(); as at) {
        <span class="naif-small-multiples__at">{{ at }}</span> ·
      }
      {{ scaleText() }}
    </span>
    <div class="naif-small-multiples__figure">
      @if (instead(); as why) {
        <div class="naif-small-multiples__instead">
          @if (why === 'state') {
            <ng-content select="[naifChartState]" />
          } @else if (why === 'error') {
            @let p = problem()!;
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="error"
              [noun]="noun()"
              [description]="p.description ?? ''"
              [source]="p.source ?? ''"
              [errorKind]="p.errorKind ?? ''"
              [requestId]="p.requestId ?? ''"
              [retryable]="(p.retryable ?? true) && retryHeard()"
              [live]="false"
              (retry)="retried.next()"
            />
          } @else if (why === 'empty') {
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="empty"
              icon="chart"
              [title]="text.noData"
              [line]="false"
            />
          } @else {
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="loading"
              [title]="text.loading"
              [line]="false"
            />
          }
        </div>
      } @else {
        <div
          class="naif-small-multiples__clip"
          role="img"
          tabindex="0"
          [attr.aria-label]="label()"
          (keydown)="onKeydown($event)"
          (pointermove)="onPointer($event)"
          (pointerleave)="onLeave()"
          (blur)="onBlur()"
        >
          <div class="naif-small-multiples__grid">
            @for (c of cells(); track c.key) {
              <div
                class="naif-small-multiples__cell"
                [class.naif-small-multiples__cell--active]="c.key === active()"
              >
                <div class="naif-small-multiples__head">
                  <span class="naif-small-multiples__name" naifChartClip>{{ c.name }}</span>
                  <span
                    class="naif-small-multiples__value"
                    [class.naif-small-multiples__value--accent]="
                      c.over && thresholdStatus() === 'accent'
                    "
                    [class.naif-small-multiples__value--success]="
                      c.over && thresholdStatus() === 'success'
                    "
                    [class.naif-small-multiples__value--warning]="
                      c.over && thresholdStatus() === 'warning'
                    "
                    [class.naif-small-multiples__value--critical]="
                      c.over && thresholdStatus() === 'critical'
                    "
                    [class.naif-small-multiples__value--stale]="c.stale"
                    dir="ltr"
                    >{{ c.value }}<span class="naif-chart__unit">{{ c.unit }}</span></span
                  >
                </div>
                <svg
                  class="naif-small-multiples__svg"
                  viewBox="0 0 240 28"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  @if (thresholdY(); as ty) {
                    <line
                      class="naif-small-multiples__threshold"
                      x1="0"
                      x2="240"
                      [attr.y1]="ty"
                      [attr.y2]="ty"
                    />
                  }
                  @for (p of c.paths; track p.key) {
                    <path
                      class="naif-small-multiples__line"
                      [class.naif-small-multiples__line--stale]="p.stale"
                      [attr.d]="p.d"
                    />
                  }
                  @if (scrubX(); as x) {
                    <line
                      class="naif-small-multiples__scrub"
                      y1="0"
                      y2="28"
                      [attr.x1]="x"
                      [attr.x2]="x"
                    />
                  }
                </svg>
              </div>
            }
          </div>
        </div>
      }
      <div class="naif-chart__sr" aria-live="polite">{{ said() }}</div>
    </div>
  </naif-chart-frame>`,
  host: {
    class: 'naif-small-multiples',
    // `title` is the band's heading, never the native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      .naif-small-multiples {
        display: block;
        min-width: 0;
      }
      .naif-small-multiples__figure {
        position: relative;
      }
      .naif-small-multiples__at {
        font-family: var(--nf-font-mono);
        font-weight: 500;
        color: var(--nf-text-primary);
      }
      /* The grid reaches a hair past the clip on the right and below, so the
         outer cells' own lines fall outside: only the lines between cells
         show, and a short last row leaves no grey patch (spec §6). */
      .naif-small-multiples__clip {
        position: relative;
        overflow: hidden;
      }
      .naif-small-multiples__clip:focus-visible,
      .naif-small-multiples[data-naif-state~='focus'] .naif-small-multiples__clip {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-small-multiples__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        margin-block: 0 -1px;
        margin-inline: 0 -1px;
      }
      .naif-small-multiples__cell {
        min-width: 0;
        padding: 12px 16px 10px;
        border-inline-end: 1px solid var(--nf-line-row);
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-small-multiples__cell--active {
        background: var(--nf-surface-hover);
      }
      .naif-small-multiples__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
      }
      .naif-small-multiples__name {
        min-width: 0;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--nf-text-primary);
      }
      .naif-small-multiples__value {
        flex: none;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        white-space: nowrap;
        color: var(--nf-text-primary);
      }
      .naif-small-multiples__value--accent {
        color: var(--nf-accent);
      }
      .naif-small-multiples__value--success {
        color: var(--nf-status-ok);
      }
      .naif-small-multiples__value--warning {
        color: var(--nf-status-watch);
      }
      .naif-small-multiples__value--critical {
        color: var(--nf-status-critical);
      }
      .naif-small-multiples__value--stale {
        color: var(--nf-text-tertiary);
      }
      .naif-small-multiples__svg {
        display: block;
        width: 100%;
        height: 28px;
        margin-top: 6px;
        overflow: visible;
      }
      .naif-small-multiples__line {
        fill: none;
        stroke: var(--nf-text-secondary);
        stroke-width: 1.25;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .naif-small-multiples__line--stale {
        stroke: var(--nf-text-tertiary);
        stroke-dasharray: 2 3;
      }
      .naif-small-multiples__threshold {
        stroke: var(--nf-text-tertiary);
        stroke-width: 1;
        stroke-dasharray: 3 3;
        vector-effect: non-scaling-stroke;
      }
      .naif-small-multiples__scrub {
        stroke: var(--nf-text-primary);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }
      .naif-small-multiples__instead {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 128px;
        padding: 16px;
      }

      @media (forced-colors: active) {
        .naif-small-multiples__svg {
          forced-color-adjust: none;
        }
        .naif-small-multiples__line,
        .naif-small-multiples__threshold,
        .naif-small-multiples__scrub {
          stroke: CanvasText;
        }
        .naif-small-multiples__line--stale {
          stroke: GrayText;
        }
        .naif-small-multiples__cell {
          border-color: CanvasText;
        }
        .naif-small-multiples__cell--active {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifSmallMultiples {
  protected readonly text = inject(NAIF_CHART_TEXT);
  private readonly format = new ChartFormat(inject(LOCALE_ID));

  /** The band's name for what is drawn ("Host CPU"); also the summary's subject. */
  readonly title = input('');
  /** The heading level of `title`. */
  readonly level = input<NaifHeadingLevel>(3);
  /** Whose data, mono after the heading; the band adds "· last 24 h". */
  readonly context = input('');
  /** The series, raw, one cell each; the chart samples them. */
  readonly series = input<readonly NaifTimedSeries[]>([]);
  readonly unit = input<NaifChartUnit>('percent');
  /** The threshold, in the series' unit: policy data (spec §9). */
  readonly threshold = input<number | null>(null);
  readonly thresholdStatus = input<NaifChartStatus>('warning');
  /** The range drawn; sampled as the time series is. */
  readonly range = input<NaifChartRange>('24h');
  readonly now = input<NaifChartTime | null>(null);
  readonly interval = input<number | null>(null);
  readonly staleFrom = input<NaifChartTime | null>(null);
  /** What the series are, in the plural ("hosts"). */
  readonly noun = input('series');
  readonly summary = input('');
  /** The frame is not drawn: the chart stands in a sheet of its own. */
  readonly flush = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  /** Two-way: the moment being read in every cell (ms), or null. */
  readonly scrub = model<number | null>(null);
  /** Two-way: the cell the keyboard is on: its series' `id`, else its name. */
  readonly active = model<string | null>(null);
  /** Two-way: the data shown as a table. */
  readonly table = model(false);

  /**
   * A read that failed (spec §19, review R-29): with nothing to draw the
   * error stands in the plot's place; with data on screen it is drawn
   * stale — "as of" `asOf` — and the band offers Retry. `(retry)` asks
   * again; Retry is offered only while the page listens to it.
   */
  readonly problem = input<NaifProblem | null>(null);
  protected readonly retried = new Subject<void>();
  readonly retry = outputFromObservable(this.retried);
  /** The page listens to `(retry)`; read at each check, listeners come before it. */
  protected retryHeard(): boolean {
    return this.retried.observed;
  }
  /** A refresh failed with data on screen. */
  protected readonly failed = computed(() => this.problem()?.kind === 'error' && this.hasData());
  private readonly stateSlot = contentChild(NaifChartState);
  protected readonly said = signal('');
  protected readonly rowId = (r: ChartTableRow) => r.id;
  protected readonly rowStatus = (r: ChartTableRow) => (r.stale ? 'muted' : null);

  private readonly samples = computed(() => chartSamples(this.series()));
  private readonly to = computed(() => {
    const t = naifChartTime(this.now());
    if (Number.isFinite(t)) return t;
    // The newest sample stays in, where the browser's clock is behind (§6).
    return Math.max(Date.now(), naifChartNewest(this.samples()));
  });
  private readonly spec = computed(
    () => NAIF_CHART_RANGES[this.range()] ?? NAIF_CHART_RANGES['24h'],
  );
  private readonly from = computed(() => this.to() - this.spec().span);
  private readonly long = computed(() => this.range() !== '24h');
  /** The keyboard's reading says the day when the window holds more than one. */
  private readonly saysDay = computed(
    () => this.long() || this.format.spansDays(this.from(), this.to()),
  );
  private readonly limit = computed(() => {
    const v = this.threshold();
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  });
  private readonly stale = computed(() => {
    const t = naifChartTime(this.staleFrom());
    if (Number.isFinite(t)) return t;
    // A refresh that failed: every cell is as of the last good read.
    const p = this.problem();
    const at = p?.kind === 'error' ? naifChartTime(p.asOf ?? null) : Number.NaN;
    return Number.isFinite(at) && this.hasData() ? at : null;
  });
  private readonly lines = computed(() =>
    chartLines(this.series(), this.samples(), this.from(), this.to(), this.spec().bucket),
  );
  private readonly rawInterval = computed(() => {
    const given = this.interval();
    return given && given > 0 ? given : naifChartInterval(this.samples());
  });
  /** Each series joins its buckets at its own pace (see the time series). */
  private readonly joins = computed(() => {
    const given = this.interval();
    const bucket = this.spec().bucket;
    return this.lines().map((l) =>
      naifChartJoin(bucket, given && given > 0 ? given : naifChartInterval([l.samples])),
    );
  });
  /**
   * Each cell's key: the series' `id`, else its name; a name met again is
   * kept apart by its place (UIStruct heatmap FR-43-01: a repeated label is
   * real data, and both cells must be reachable).
   */
  protected readonly keys = computed(() => {
    const seen = new Set<string>();
    return this.series().map((s, i) => {
      let key = s.id ?? s.name;
      if (seen.has(key)) key = `${key} #${i + 1}`;
      seen.add(key);
      return key;
    });
  });
  /**
   * From when each series is stale: its own `staleFrom`, else the chart's,
   * else §19's rule on its own samples — its last observation, once three
   * of its collection intervals have passed with none (review R-40). One
   * host can go grey while the others stay live.
   */
  private readonly staleOf = computed(() => {
    const all = this.stale();
    const given = this.interval();
    const to = this.to();
    const samples = this.samples();
    return this.series().map((s, i) => {
      const own = naifChartTime(s.staleFrom ?? null);
      if (Number.isFinite(own)) return own;
      if (all !== null) return all;
      const iv = given && given > 0 ? given : naifChartInterval([samples[i]]);
      return naifChartStaleFrom([samples[i]], iv, to);
    });
  });
  /** Whether series `i`'s value at `t` (null: the latest) is past its last good poll. */
  private oldAt(i: number, t: number | null): boolean {
    const stale = this.staleOf()[i];
    if (stale === null || stale > this.to()) return false;
    return this.scrubIndex() < 0 ? true : t !== null && t > stale;
  }
  private readonly sampled = computed(() => {
    const iv = this.rawInterval();
    return iv > 0
      ? this.spec().bucket > iv
      : this.lines().some((l) => l.buckets.some((b) => b.count > 1));
  });
  protected readonly hasData = computed(() => this.lines().some((l) => l.buckets.length > 0));
  private readonly positions = computed(() => chartPositions(this.lines()));
  /**
   * The band's "Stale · as of": the chart's own moment, or — when every
   * series with data has gone stale by itself — the newest of their last
   * observations. While one stays live the band says nothing; the cells do.
   */
  protected readonly staleAt = computed(() => {
    const s = this.stale();
    if (s !== null) return s <= this.to() ? s : null;
    const lines = this.lines();
    const each = this.staleOf().filter((_, i) => lines[i]?.last);
    if (!each.length || each.some((t) => t === null || t > this.to())) return null;
    return Math.max(...(each as number[]));
  });

  protected readonly instead = computed<'state' | 'error' | 'loading' | 'empty' | null>(() => {
    if (this.stateSlot()) return 'state';
    if (this.problem()?.kind === 'error' && !this.hasData() && !this.loading()) return 'error';
    if (this.hasData()) return null;
    return this.loading() ? 'loading' : 'empty';
  });

  /**
   * The one scale of every cell (spec §20, mandatory): 0–100 for
   * percentages; for bytes a round top over all the series and the
   * threshold together.
   */
  protected readonly scale = computed(() => {
    let top = this.limit() ?? 0;
    for (const l of this.lines()) for (const b of l.buckets) if (b.max > top) top = b.max;
    const s = naifChartAxis(top, this.unit(), this.format.locale);
    return { max: s.max, top: `${s.ticks[s.ticks.length - 1].label}${naifChartUnitText(s.unit)}` };
  });

  private y(v: number): number {
    const max = this.scale().max;
    return VH * (1 - Math.min(Math.max(v, 0), max) / max);
  }

  private x(t: number): number {
    return ((t - this.from()) / (this.to() - this.from())) * VW;
  }

  protected readonly thresholdY = computed(() => {
    const l = this.limit();
    // A y of 0 is falsy in the template's `as`: keep it a hair inside.
    return l === null ? null : Math.max(this.y(l), 0.01);
  });

  protected readonly scaleText = computed(() => {
    const l = this.limit();
    return this.text.scale(this.scale().top, l === null ? null : this.format.limit(l, this.unit()));
  });

  private readonly scrubIndex = computed(() => {
    const s = this.scrub();
    return s === null ? -1 : naifChartNearest(this.positions(), s);
  });
  protected readonly scrubX = computed(() => {
    const i = this.scrubIndex();
    return i < 0 ? null : Math.max(this.x(this.positions()[i]), 0.01);
  });
  protected readonly scrubTime = computed(() => {
    const i = this.scrubIndex();
    return i < 0 ? null : this.format.moment(this.positions()[i], this.long());
  });

  /** A series' value as a cell shows it: at the scrub, the bucket's maximum; else its latest sample. */
  private valueOf(i: number): { v: number | null; t: number | null } {
    const l = this.lines()[i];
    const s = this.scrubIndex();
    if (s >= 0) {
      const t = this.positions()[s];
      const b = l.byTime.get(t);
      return { v: b ? b.max : null, t };
    }
    return l.last ? { v: l.last.v, t: l.last.t } : { v: null, t: null };
  }

  protected readonly cells = computed<Cell[]>(() => {
    const thr = this.limit();
    const staleOf = this.staleOf();
    const joins = this.joins();
    const keys = this.keys();
    return this.lines().map((l, i) => {
      const paths: Cell['paths'] = [];
      naifChartRuns(l.buckets, joins[i]).forEach((run, r) =>
        // Cut at the stale moment only: past the threshold the line stays ink (§20).
        naifChartPieces(
          run.map((b) => ({ t: b.t, v: naifChartDrawn(b, thr) })),
          null,
          staleOf[i],
        ).forEach((p, k) => {
          let pts = p.points.map((q) => ({ x: this.x(q.t), y: this.y(q.v) }));
          if (pts.length === 1)
            pts = [
              { ...pts[0], x: pts[0].x - 0.5 },
              { ...pts[0], x: pts[0].x + 0.5 },
            ];
          paths.push({ key: `${r}:${k}`, d: naifChartPath(pts), stale: p.stale });
        }),
      );
      const { v, t } = this.valueOf(i);
      const old = this.oldAt(i, t);
      const f = v === null ? null : this.format.value(v, this.unit());
      return {
        key: keys[i],
        name: l.name,
        paths,
        value: f ? f.value : '—',
        unit: f ? naifChartUnitText(f.unit) : '',
        over: !old && v !== null && thr !== null && v > thr,
        stale: old,
      };
    });
  });

  protected readonly label = computed(() => {
    const given = this.summary().trim();
    if (given) return given;
    const t = this.text;
    const lines = this.lines();
    const words = [
      t.multiples(
        this.title(),
        t.rangeLong[this.range()],
        this.format.count(lines.length),
        this.noun(),
      ),
    ];
    const thr = this.limit();
    // Stale values are no breach (§9): the last good poll is not now.
    const old = lines.map((l, i) => this.oldAt(i, null) && !!l.last);
    if (thr !== null) {
      const over = lines
        .filter((l, i) => !old[i] && l.last && l.last.v !== null && l.last.v > thr)
        .map((l) => `${l.name} ${this.format.said(l.last!.v!, this.unit())}`);
      words.push(t.overThreshold(over, this.format.limit(thr, this.unit())));
    }
    const s = this.staleAt();
    if (s !== null) words.push(t.staleSince(this.format.moment(s, this.long())));
    else if (old.some(Boolean))
      words.push(
        t.staleSeries(
          lines
            .filter((_, i) => old[i])
            .map((l) => l.name)
            .join(', '),
        ),
      );
    words.push(t.keys);
    return words.join(' ');
  });

  protected readonly bandContext = computed(() => {
    const last = this.text.last(this.text.ranges[this.range()]);
    return this.context() ? `${this.context()} · ${last}` : last;
  });

  protected readonly tableLabel = computed(() =>
    [this.title(), this.bandContext()].filter(Boolean).join(' · '),
  );

  protected readonly tableData = computed(() =>
    this.table()
      ? chartSeriesTable({
          lines: this.lines(),
          sampled: this.sampled(),
          unit: this.unit(),
          threshold: this.limit(),
          status: this.thresholdStatus(),
          above: this.text.aboveThreshold,
          staleFrom: this.stale(),
          events: [],
          long: this.long(),
          format: this.format,
          text: this.text,
        })
      : { columns: [], rows: [] },
  );

  // ── reading ──
  private sayCell(i: number): void {
    const l = this.lines()[i];
    if (!l) return;
    const { v, t } = this.valueOf(i);
    const thr = this.limit();
    const old = this.oldAt(i, t);
    const value =
      v === null
        ? this.text.noValue
        : this.format.said(v, this.unit()) +
          (old
            ? ` ${this.text.staleValue}`
            : thr !== null && v > thr
              ? ` ${this.text.aboveThreshold}`
              : '');
    const s = this.scrubIndex();
    const when = s < 0 ? this.text.now : this.format.moment(this.positions()[s], this.saysDay());
    const place = this.text.position(
      this.format.count(i + 1),
      this.format.count(this.lines().length),
    );
    this.said.set(this.text.point(`${l.name}, ${when}`, `${value}, ${place}`));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const lines = this.lines();
    const positions = this.positions();
    if (!lines.length) return;
    const keys = this.keys();
    let cell = keys.indexOf(this.active() ?? '');
    const at = this.scrubIndex();
    const lastT = positions.length - 1;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        if (!positions.length) return;
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        const i = at < 0 ? lastT : Math.min(lastT, Math.max(0, at + step));
        this.scrub.set(positions[i]);
        if (cell < 0) cell = 0;
        break;
      }
      case 'Home':
      case 'End':
        if (!positions.length) return;
        this.scrub.set(positions[event.key === 'Home' ? 0 : lastT]);
        if (cell < 0) cell = 0;
        break;
      case 'ArrowUp':
        cell = cell < 0 ? 0 : Math.max(0, cell - 1);
        break;
      case 'ArrowDown':
        cell = cell < 0 ? 0 : Math.min(lines.length - 1, cell + 1);
        break;
      case 'Escape':
        if (this.scrub() === null && this.active() === null) return;
        event.preventDefault();
        this.scrub.set(null);
        this.active.set(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    this.active.set(keys[cell]);
    this.sayCell(cell);
  }

  protected onPointer(event: PointerEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    const svg = target?.closest('.naif-small-multiples__cell')?.querySelector('svg');
    const positions = this.positions();
    if (!svg || !positions.length) return;
    const rect = svg.getBoundingClientRect();
    if (!(rect.width > 0)) return;
    const f = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const t = this.from() + f * (this.to() - this.from());
    this.scrub.set(positions[naifChartNearest(positions, t)]);
  }

  protected onLeave(): void {
    if (this.active() === null) this.scrub.set(null);
  }

  protected onBlur(): void {
    this.scrub.set(null);
    this.active.set(null);
    this.said.set('');
  }
}
