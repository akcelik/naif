import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifProblem, NaifState } from '@akcelik/naif/state';
import { NaifSegmented, NaifSegmentedOption } from '@akcelik/naif/segmented';
import { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifChartFrame } from './chart-frame';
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
  NaifChartEvent,
  NaifChartLevel,
  NaifChartRange,
  NaifChartSeries,
  NaifChartTime,
  NaifChartUnit,
  naifChartAxis,
  naifChartUnitText,
  naifChartDrawn,
  naifChartInterval,
  naifChartStaleFrom,
  naifChartJoin,
  naifChartLabelLayout,
  naifChartLength,
  naifChartLinear,
  naifChartNearest,
  naifChartNewest,
  naifChartPath,
  naifChartPieces,
  naifChartRuns,
  naifChartTime,
  naifChartTimeTicks,
} from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';

/** At most four series share one chart (spec §20); more go to small multiples. */
const MAX_SERIES = 4;
/** Direct labels at least this far apart (spec §20). */
const LABEL_GAP = 14;
/** Rough widths of 12 px type, for room at the edges (no layout to measure in every host). */
const SANS = 6.8;
const MONO = 7.3;
const TOP = 26;
const BOTTOM = 26;

/** A drawn stretch of a series: its path, its look, where its dashes carry on from. */
interface Stroke {
  key: string;
  d: string;
  cls: string;
  offset: number;
}

/** A word on the drawing. */
interface Mark {
  key: string;
  x: number;
  y: number;
  text: string;
  unit: string;
  cls: string;
  end: boolean;
}

/**
 * A time series (spec §20): up to four series over 24 h, 7 d or 30 d, drawn
 * in ink on a horizontal grid, with the guardrail, the breaches, the events
 * and each series' name at its right end — no legend.
 *
 *   <naif-time-series heading="CPU and memory" context="DC2.TnD.CL.01"
 *       [series]="[memory, cpu]" [guardrail]="70" [events]="events"
 *       [(range)]="range" [staleFrom]="lastGoodPoll" />
 *
 * - Ink: the first series `text-primary` 1.5 solid, the second
 *   `text-secondary` 1.5 dashed 4 3, the third `text-primary` dotted, the
 *   fourth `text-secondary` dash-dot — the line's form tells them apart
 *   without colour, in grey print and to colour-blind eyes.
 * - The guardrail is policy data (§9): a 1px dashed `text-tertiary` line,
 *   "Guardrail 70%" on its left. The part of a series past it is cut out at
 *   the exact crossings and drawn again in `status-watch` (`status-critical`
 *   with `guardrailLevel="critical"`); each breach carries its peak value in
 *   words, so colour is never alone.
 * - Sampling (mandatory): the chart thins raw samples itself — 24 h into
 *   5 min buckets, 7 d into 30 min, 30 d into 2 h — drawing each bucket's
 *   mean, but the breach and the tooltip read the bucket's maximum: a
 *   bucket whose maximum is past the guardrail is drawn at that maximum, so a
 *   short peak stays visible at every range.
 * - Gaps break the line, nothing is interpolated; from `staleFrom` on the
 *   line is `text-tertiary` dashed and the band says "Stale · as of …".
 * - Axes: percentages 0–100 fixed; bytes from 0 to round values, 1024-based,
 *   4–5 lines. Times mono 12 in the user's time zone, the right end "now".
 *   The grid is horizontal only, `line-divider`; the zero base `line-frame`.
 * - Reading: the pointer or ← → (Home, End, Esc) move a 1px `text-primary`
 *   line along the data; a tooltip in the Naif tooltip's inverse ink gives
 *   the time (and its UTC) and every series' value; the keyboard's values
 *   are also said, politely. `[(scrub)]` holds the moment, so charts can
 *   follow one another.
 * - The drawing is `role="img"` named by a summary sentence (what it shows,
 *   when a series crosses the guardrail, the events) and takes the focus.
 *   "View as table" shows the same data as a datagrid in place.
 *
 * States (spec §19): `loading` keeps the frame, band and axes — the loading
 * line on the band's edge, "Loading…" where the lines would be on the first
 * load, "Refreshing…" in the band after it; with no data "No data in this
 * range."; anything projected with `naifChartState` stands there instead.
 */
@Component({
  selector: 'naif-time-series',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifChartFrame, NaifSegmented, NaifState],
  template: `<naif-chart-frame
    [heading]="heading()"
    [headingLevel]="headingLevel()"
    [context]="bandContext()"
    [framed]="framed()"
    [loading]="loading()"
    [hasData]="hasData()"
    [asOf]="staleAt()"
    [stale]="failed()"
    [retryable]="failed() && (problem()?.retryable ?? true)"
    (retry)="retry.emit()"
    [(table)]="table"
    [tableLabel]="tableLabel()"
    [noun]="text.points"
    [columns]="tableData().columns"
    [rows]="tableData().rows"
    [trackBy]="rowId"
    [rowTone]="rowTone"
  >
    @if (rangeOptions().length > 1) {
      <naif-segmented
        naifChartBand
        class="naif-time-series__range"
        [label]="text.range"
        [options]="rangeOptions()"
        [value]="range()"
        (valueChange)="setRange($event)"
      />
    }
    <!-- Time runs left to right in every language, as numbers are written;
         the band around it follows the page's direction (D-3). -->
    <div class="naif-time-series__figure" dir="ltr" [style.height.px]="height()">
      @let g = geo();
      <div
        #plot
        class="naif-time-series__plot"
        [attr.role]="drawn() ? 'img' : null"
        [attr.tabindex]="drawn() ? 0 : null"
        [attr.aria-label]="drawn() ? label() : null"
        (pointermove)="onPointer($event)"
        (pointerleave)="onLeave()"
        (keydown)="onKeydown($event)"
        (blur)="onBlur()"
      >
        <svg
          class="naif-time-series__svg"
          aria-hidden="true"
          focusable="false"
          [attr.viewBox]="'0 0 ' + g.w + ' ' + g.h"
        >
          @for (tick of yTicks(); track tick.key) {
            <line
              class="naif-chart__grid"
              [class.naif-chart__base]="tick.base"
              [attr.x1]="g.left"
              [attr.x2]="g.right"
              [attr.y1]="tick.y"
              [attr.y2]="tick.y"
            />
            @if (tick.text) {
              <!-- prettier-ignore -->
              <text class="naif-chart__ylabel" text-anchor="end" [attr.x]="g.left - 8" [attr.y]="tick.y + 4">{{ tick.text }}<tspan class="naif-chart__unit">{{ tick.unit }}</tspan></text>
            }
          }
          @for (tick of xTicks(); track tick.key) {
            <text
              class="naif-chart__xlabel"
              text-anchor="middle"
              [attr.x]="tick.x"
              [attr.y]="g.h - 8"
            >
              {{ tick.text }}
            </text>
          }
          <text class="naif-chart__now" text-anchor="end" [attr.x]="g.right" [attr.y]="g.h - 8">
            {{ text.now }}
          </text>
          @if (drawn()) {
            @if (guard(); as gr) {
              <line
                class="naif-time-series__guardrail"
                [attr.x1]="g.left"
                [attr.x2]="g.right"
                [attr.y1]="gr.y"
                [attr.y2]="gr.y"
              />
              <text
                class="naif-time-series__guardrail-label"
                [attr.x]="g.left + 6"
                [attr.y]="gr.y - 6"
              >
                {{ gr.text }}
              </text>
            }
            @for (e of eventMarks(); track e.key) {
              <line
                class="naif-time-series__event"
                [attr.x1]="e.x"
                [attr.x2]="e.x"
                [attr.y1]="g.top - 6"
                [attr.y2]="g.bottom"
              />
              <text
                class="naif-time-series__event-label"
                [attr.text-anchor]="e.end ? 'end' : 'start'"
                [attr.x]="e.end ? e.x - 6 : e.x + 6"
                [attr.y]="g.top - 10"
              >
                {{ e.text }}
              </text>
            }
            @for (s of strokes(); track s.key) {
              <path [attr.class]="s.cls" [attr.d]="s.d" [attr.stroke-dashoffset]="s.offset" />
            }
            @for (p of peaks(); track p.key) {
              <!-- prettier-ignore -->
              <text [attr.class]="p.cls" text-anchor="middle" [attr.x]="p.x" [attr.y]="p.y">{{ p.text }}<tspan class="naif-chart__unit">{{ p.unit }}</tspan></text>
            }
            @for (l of directLabels(); track l.key) {
              <!-- prettier-ignore -->
              <text [attr.class]="l.cls" [attr.x]="l.x" [attr.y]="l.y">{{ l.text }}<tspan class="naif-chart__unit">{{ l.unit }}</tspan></text>
            }
            @if (scrubX(); as x) {
              <line
                class="naif-time-series__scrub"
                [attr.x1]="x"
                [attr.x2]="x"
                [attr.y1]="g.top"
                [attr.y2]="g.bottom"
              />
            }
          }
        </svg>
        @if (tip(); as t) {
          <div
            class="naif-tooltip naif-tooltip--inline naif-time-series__tip"
            aria-hidden="true"
            [style.left.px]="t.left"
            [style.right.px]="t.right"
            [style.top.px]="g.top + 8"
          >
            <div class="naif-time-series__tip-time">
              <b>{{ t.time }}</b> · {{ t.utc }}
            </div>
            @if (t.note) {
              <div class="naif-time-series__tip-note">{{ t.note }}</div>
            }
            @for (r of t.rows; track $index) {
              <div>
                {{ r.name }} <b>{{ r.value }}</b>{{ r.unit }}
                @if (r.note) {
                  · {{ r.note }}
                }
              </div>
            }
            @for (e of t.events; track $index) {
              <div>{{ e }}</div>
            }
          </div>
        }
      </div>
      @if (instead(); as why) {
        <div
          class="naif-chart__instead"
          [style.top.px]="g.top"
          [style.left.px]="g.left"
          [style.right.px]="g.w - g.right"
          [style.bottom.px]="g.h - g.bottom"
        >
          @if (why === 'state') {
            <ng-content select="[naifChartState]" />
          } @else if (why === 'error') {
            @let p = problem()!;
            <naif-state
              class="naif-chart__state"
              state="error"
              [noun]="'points'"
              [sentence]="p.sentence ?? ''"
              [source]="p.source ?? ''"
              [errorKind]="p.errorKind ?? ''"
              [requestId]="p.requestId ?? ''"
              [retryable]="p.retryable ?? true"
              [live]="false"
              (retry)="retry.emit()"
            />
          } @else if (why === 'empty') {
            <naif-state
              class="naif-chart__state"
              state="empty"
              icon="chart"
              [heading]="text.noData"
              [line]="false"
            />
          } @else {
            <naif-state
              class="naif-chart__state"
              state="loading"
              [heading]="text.loading"
              [line]="false"
            />
          }
        </div>
      }
      <div class="naif-chart__sr" aria-live="polite">{{ said() }}</div>
    </div>
  </naif-chart-frame>`,
  host: {
    class: 'naif-time-series',
  },
  styles: [
    `
      .naif-time-series {
        display: block;
        min-width: 0;
      }
      .naif-time-series__figure {
        position: relative;
        margin: 8px 0;
      }
      .naif-time-series__plot {
        position: absolute;
        inset: 0;
      }
      /* Inside the sheet the focus turns inward (K-14): the soft halo
         within the drawing's edge, over no neighbour. */
      .naif-time-series__plot:focus-visible,
      .naif-time-series[data-naif-state~='focus'] .naif-time-series__plot {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-time-series__svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }

      /* The grid: horizontal only, the faintest line inside an object; the
         zero base in the frame's tone. No vertical grid, no axis line. */
      .naif-chart__grid {
        stroke: var(--nf-line-divider);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      .naif-chart__base {
        stroke: var(--nf-line-frame);
      }
      .naif-chart__ylabel,
      .naif-chart__xlabel,
      .naif-chart__now {
        font: var(--nf-type-small);
        fill: var(--nf-text-tertiary);
      }
      /* Times are mono 12 (spec §20); the right end, "now", in the ink. */
      .naif-chart__xlabel,
      .naif-chart__now {
        font-family: var(--nf-font-mono);
      }
      .naif-chart__now {
        font-weight: 500;
        fill: var(--nf-text-primary);
      }
      .naif-time-series__svg .naif-chart__unit {
        font-weight: 400;
        fill: var(--nf-text-tertiary);
      }

      /* The series: ink, the line's form telling them apart. */
      .naif-time-series__line {
        fill: none;
        stroke-width: 1.5;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .naif-time-series__line--1 {
        stroke: var(--nf-text-primary);
      }
      .naif-time-series__line--2 {
        stroke: var(--nf-text-secondary);
        stroke-dasharray: 4 3;
      }
      .naif-time-series__line--3 {
        stroke: var(--nf-text-primary);
        stroke-dasharray: 1.5 2.5;
      }
      .naif-time-series__line--4 {
        stroke: var(--nf-text-secondary);
        stroke-dasharray: 8 3 1.5 3;
      }
      /* Past the guardrail: the cut-out part in the status colour, its own
         dash kept. */
      .naif-time-series__line--watch {
        stroke: var(--nf-status-watch);
      }
      .naif-time-series__line--critical {
        stroke: var(--nf-status-critical);
      }
      /* Stale: grey and dashed, never healthy (spec §9). */
      .naif-time-series__line--stale {
        stroke: var(--nf-text-tertiary);
      }
      .naif-time-series__line--1.naif-time-series__line--stale {
        stroke-dasharray: 2 3;
      }

      .naif-time-series__guardrail {
        stroke: var(--nf-text-tertiary);
        stroke-width: 1;
        stroke-dasharray: 4 3;
        vector-effect: non-scaling-stroke;
      }
      .naif-time-series__guardrail-label {
        font: var(--nf-type-small);
        fill: var(--nf-text-tertiary);
      }
      .naif-time-series__event {
        stroke: var(--nf-status-critical);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      .naif-time-series__event-label {
        font: var(--nf-type-small);
        font-weight: 500;
        fill: var(--nf-status-critical);
      }
      /* Words drawn over the grid keep it off their letters: a stroke of
         the sheet's own tone behind each glyph, so a grid line stops at the
         word instead of running through it. */
      .naif-time-series__guardrail-label,
      .naif-time-series__event-label,
      .naif-time-series__peak {
        paint-order: stroke;
        stroke: var(--nf-surface-sheet);
        stroke-width: 3px;
        stroke-linejoin: round;
      }
      .naif-time-series__scrub {
        stroke: var(--nf-text-primary);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }

      /* Words on the drawing: 12/500 in the series' ink; a value past the
         guardrail in the status colour; a stale one grey. */
      .naif-time-series__label,
      .naif-time-series__peak {
        font: var(--nf-type-small);
        font-weight: 500;
      }
      .naif-time-series__label--1,
      .naif-time-series__label--3 {
        fill: var(--nf-text-primary);
      }
      .naif-time-series__label--2,
      .naif-time-series__label--4 {
        fill: var(--nf-text-secondary);
      }
      .naif-time-series__label--watch,
      .naif-time-series__peak--watch {
        fill: var(--nf-status-watch);
      }
      .naif-time-series__label--critical,
      .naif-time-series__peak--critical {
        fill: var(--nf-status-critical);
      }
      .naif-time-series__label--stale {
        fill: var(--nf-text-tertiary);
      }

      /* The scrub's tooltip: the Naif tooltip's inverse ink, beside the
         line, under the row of words at the top (events, peaks). It takes
         the width its words need, up to the chart's edge on its side; only
         a chart too narrow for them (320 px, 400% zoom) makes a line wrap,
         so the tooltip never runs off the page (WCAG 1.4.10). */
      .naif-time-series__tip.naif-tooltip--inline {
        position: absolute;
        display: block;
        max-width: none;
        overflow-wrap: anywhere;
        pointer-events: none;
      }
      .naif-time-series__tip b {
        font-weight: 600;
      }
      .naif-time-series__tip-time b {
        font-weight: 500;
      }
      .naif-time-series__tip-note {
        margin-bottom: 2px;
      }

      /* Forced colours: the lines keep their forms in the system's colours;
         the breach takes the highlight and keeps its value in words; the
         event its line and its words; stale data the grey text. */
      @media (forced-colors: active) {
        .naif-time-series__svg {
          forced-color-adjust: none;
        }
        .naif-chart__grid {
          stroke: GrayText;
        }
        .naif-chart__base,
        .naif-time-series__line,
        .naif-time-series__guardrail,
        .naif-time-series__event,
        .naif-time-series__scrub {
          stroke: CanvasText;
        }
        .naif-time-series__line--watch,
        .naif-time-series__line--critical {
          stroke: Highlight;
        }
        .naif-time-series__line--stale {
          stroke: GrayText;
        }
        .naif-time-series__svg text,
        .naif-time-series__svg .naif-chart__unit {
          fill: CanvasText;
        }
        .naif-time-series__guardrail-label,
        .naif-time-series__event-label,
        .naif-time-series__peak {
          stroke: Canvas;
        }
        .naif-time-series__label--stale {
          fill: GrayText;
        }
      }
    `,
  ],
})
export class NaifTimeSeries {
  protected readonly text = inject(NAIF_CHART_TEXT);
  private readonly format = new ChartFormat(inject(LOCALE_ID));
  private readonly doc = inject(DOCUMENT);

  // ── what is drawn ──
  /** The band's name for what is drawn ("CPU and memory"); also the summary's subject. */
  readonly heading = input('');
  readonly headingLevel = input<NaifHeadingLevel>(3);
  /** Whose data it is, mono after the heading ("DC2.TnD.CL.01"); the band adds "· last 24 h". */
  readonly context = input('');
  /** The series, raw — at most four (spec §20); the chart samples them. */
  readonly series = input<readonly NaifChartSeries[]>([]);
  /** Percentages on 0–100, or bytes on a 1024-based axis from 0. */
  readonly unit = input<NaifChartUnit>('percent');
  /** The guardrail's value, in the series' unit: policy data from the API (spec §9). */
  readonly guardrail = input<number | null>(null);
  /** Past a `critical` guardrail the breach is red, past a `watch` one amber. */
  readonly guardrailLevel = input<NaifChartLevel>('watch');
  /** What happened, and when: a host lost, a failover. */
  readonly events = input<readonly NaifChartEvent[]>([]);
  /** Two-way: `[(range)]`, 24 h · 7 d · 30 d. */
  readonly range = model<NaifChartRange>('24h');
  /** The ranges the band offers; one or none hides the control. */
  readonly ranges = input<readonly NaifChartRange[]>(['24h', '7d', '30d']);
  /** The right end of the axis; the current time when not given. */
  readonly now = input<NaifChartTime | null>(null);
  /** The collection interval in ms, for telling a gap from sparse data; read from the samples when not given. */
  readonly interval = input<number | null>(null);
  /** From this moment on the data is stale (the last good observation): grey, dashed, "as of". */
  readonly staleFrom = input<NaifChartTime | null>(null);
  /** The summary sentence, when the page says it better than the chart would. */
  readonly summary = input('');
  /** The drawing's height, px. */
  readonly height = input(300);
  /** The sheet's own frame; false when the chart lies in another sheet or a card. */
  readonly framed = input(true, { transform: booleanAttribute });
  /** Data is on its way (spec §19). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Two-way: `[(scrub)]`, the moment being read (ms), or null. */
  readonly scrub = model<number | null>(null);
  /** Two-way: `[(table)]`, the data shown as a table. */
  readonly table = model(false);

  private readonly plotRef = viewChild<ElementRef<HTMLElement>>('plot');
  /**
   * A read that failed (spec §19, review R-29): with nothing to draw the
   * error stands in the plot's place; with data on screen it is drawn
   * stale — "as of" `asOf` — and the band offers Retry. `(retry)` asks again.
   */
  readonly problem = input<NaifProblem | null>(null);
  readonly retry = output<void>();
  /** A refresh failed with data on screen. */
  protected readonly failed = computed(() => this.problem()?.kind === 'error' && this.hasData());
  private readonly stateSlot = contentChild(NaifChartState);

  /** The drawing's measured width; 640 until a layout has measured it. */
  private readonly width = signal(640);
  /** What the keyboard last read, said politely. */
  protected readonly said = signal('');

  protected readonly rowId = (r: ChartTableRow) => r.id;
  protected readonly rowTone = (r: ChartTableRow) => (r.stale ? 'muted' : null);

  constructor() {
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const n = this.series().length;
        if (n > MAX_SERIES)
          naifWarn(
            'naif-time-series',
            `At most ${MAX_SERIES} series share one chart (spec §20); ` +
              `${n} given, the first ${MAX_SERIES} are drawn. Use naif-small-multiples.`,
            'too-many',
          );
      });

    // The drawing follows its width; jsdom and old hosts have no observer.
    const view = this.doc.defaultView;
    effect((onCleanup) => {
      const el = this.plotRef()?.nativeElement;
      if (!el || !view || typeof view.ResizeObserver !== 'function') return;
      const measure = () => {
        const w = Math.round(el.clientWidth);
        if (w > 0) this.width.set(w);
      };
      const observer = new view.ResizeObserver(measure);
      observer.observe(el);
      measure();
      onCleanup(() => observer.disconnect());
    });
  }

  // ── data ──
  private readonly shown = computed(() => this.series().slice(0, MAX_SERIES));
  private readonly samples = computed(() => chartSamples(this.shown()));
  private readonly to = computed(() => {
    const t = naifChartTime(this.now());
    if (Number.isFinite(t)) return t;
    // Read again whenever the data changes: the right end is the time of the
    // data — its newest sample too, where the browser's clock is behind the
    // server's (review §6).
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
  private readonly threshold = computed(() => {
    const g = this.guardrail();
    return typeof g === 'number' && Number.isFinite(g) ? g : null;
  });
  /**
   * From when the data is stale: the page's `staleFrom`, else §19's rule —
   * the last observation, once three collection intervals have passed with
   * none (review R-40).
   */
  private readonly stale = computed(() => {
    const t = naifChartTime(this.staleFrom());
    if (Number.isFinite(t)) return t;
    // A refresh that failed: the data is as of its last good read.
    const p = this.problem();
    const at = p?.kind === 'error' ? naifChartTime(p.asOf ?? null) : Number.NaN;
    if (Number.isFinite(at) && this.hasData()) return at;
    return naifChartStaleFrom(this.samples(), this.rawInterval(), this.to());
  });
  private readonly lines = computed(() =>
    chartLines(this.shown(), this.samples(), this.from(), this.to(), this.spec().bucket),
  );
  private readonly rawInterval = computed(() => {
    const given = this.interval();
    return given && given > 0 ? given : naifChartInterval(this.samples());
  });
  /**
   * How far apart two buckets of each series may be and still be one line:
   * each series at its own pace, so a 15-minute series beside a 1-minute one
   * is not cut into dashes (UIStruct FR-CHART-08: a gap must mean a gap).
   */
  private readonly joins = computed(() => {
    const given = this.interval();
    const bucket = this.spec().bucket;
    return this.lines().map((l) =>
      naifChartJoin(bucket, given && given > 0 ? given : naifChartInterval([l.samples])),
    );
  });
  /** The buckets hold several samples: what is drawn is thinned. */
  private readonly sampled = computed(() => {
    const iv = this.rawInterval();
    return iv > 0
      ? this.spec().bucket > iv
      : this.lines().some((l) => l.buckets.some((b) => b.count > 1));
  });
  protected readonly hasData = computed(() => this.lines().some((l) => l.buckets.length > 0));
  private readonly positions = computed(() => chartPositions(this.lines()));

  /** What stands where the lines would: the page's state, loading, or nothing to draw. */
  protected readonly instead = computed<'state' | 'error' | 'loading' | 'empty' | null>(() => {
    if (this.stateSlot()) return 'state';
    if (this.problem()?.kind === 'error' && !this.hasData() && !this.loading()) return 'error';
    if (this.hasData()) return null;
    return this.loading() ? 'loading' : 'empty';
  });
  protected readonly drawn = computed(() => this.instead() === null);
  protected readonly staleAt = computed(() => {
    const s = this.stale();
    return s !== null && s <= this.to() ? s : null;
  });

  // ── geometry ──
  private readonly yScale = computed(() => {
    let top = this.threshold() ?? 0;
    for (const l of this.lines()) for (const b of l.buckets) if (b.max > top) top = b.max;
    return naifChartAxis(top, this.unit(), this.format.locale);
  });

  protected readonly geo = computed(() => {
    const w = Math.max(this.width(), 160);
    const h = Math.max(this.height(), 120);
    const scale = this.yScale();
    const widest = Math.max(
      ...scale.ticks.map(
        (t, i) => (t.label.length + (i === scale.ticks.length - 1 ? scale.unit.length : 0)) * SANS,
      ),
    );
    // 16 px from the sheet's edge to the axis words, 8 more to the plot.
    const left = Math.max(40, Math.ceil(widest) + 24);
    const labels = this.labelTexts();
    const longest = Math.max(0, ...labels.map((l) => (l.text.length + l.unit.length) * SANS));
    const right = w - Math.max(16, Math.ceil(longest) + 26);
    const top = TOP;
    const bottom = h - BOTTOM;
    const x = naifChartLinear([this.from(), this.to()], [left, right]);
    const y = naifChartLinear([0, scale.max], [bottom, top]);
    return { w, h, left, right, top, bottom, x, y, max: scale.max };
  });

  /** A value on the drawing: inside the axis, whatever it is. */
  private yOf(v: number): number {
    const g = this.geo();
    return g.y(Math.min(Math.max(v, 0), g.max));
  }

  protected readonly yTicks = computed(() => {
    const scale = this.yScale();
    const g = this.geo();
    // With no bytes to scale there are no values to write; the base stays.
    const quiet = this.unit() !== 'percent' && !this.hasData();
    return scale.ticks
      .filter((t) => !quiet || t.value === 0)
      .map((t, i, all) => ({
        key: t.value,
        y: Math.round(g.y(t.value)) + 0.5,
        base: t.value === 0,
        text: quiet ? '' : t.label,
        unit: i === all.length - 1 && !quiet ? naifChartUnitText(scale.unit) : '',
      }));
  });

  protected readonly xTicks = computed(() => {
    const g = this.geo();
    const long = this.long();
    return naifChartTimeTicks(this.from(), this.to(), g.right - g.left)
      .map((t) => ({ key: t, x: g.x(t), text: this.format.tick(t, long) }))
      .filter((t) => t.x - (t.text.length * MONO) / 2 >= g.left - 8 && t.x < g.right - 44);
  });

  protected readonly guard = computed(() => {
    const thr = this.threshold();
    if (thr === null) return null;
    return {
      y: Math.round(this.yOf(thr)) + 0.5,
      text: this.text.guardrail(this.limitText(thr)),
    };
  });

  private limitText(v: number): string {
    return this.format.limit(v, this.unit());
  }

  private readonly eventsIn = computed(() =>
    this.events()
      .map((e) => ({ t: naifChartTime(e.t), label: e.label }))
      .filter((e) => Number.isFinite(e.t) && e.t >= this.from() && e.t <= this.to())
      .sort((a, b) => a.t - b.t),
  );

  protected readonly eventMarks = computed<Mark[]>(() => {
    const g = this.geo();
    const long = this.long();
    let free = -Infinity;
    const out: Mark[] = [];
    for (const e of this.eventsIn()) {
      const x = Math.round(g.x(e.t)) + 0.5;
      const text = `${e.label} · ${this.format.moment(e.t, long)}`;
      const width = text.length * SANS;
      const end = x + 6 + width > g.w;
      const start = end ? x - 6 - width : x + 6;
      // Words that would run over the last event's, or that fit on neither
      // side of their line (a narrow chart), are left to the table and the tooltip.
      const words = start >= free && start >= 0 ? text : '';
      if (words) free = start + width + 12;
      out.push({ key: `${e.t}-${e.label}`, x, y: 0, text: words, unit: '', cls: '', end });
    }
    return out;
  });

  /** Each series cut into its runs and pieces (spec §20), in data space. */
  private readonly pieces = computed(() => {
    const thr = this.threshold();
    const stale = this.stale();
    const joins = this.joins();
    return this.lines().map((l, i) =>
      naifChartRuns(l.buckets, joins[i]).map((run) =>
        naifChartPieces(
          run.map((b) => ({ t: b.t, v: naifChartDrawn(b, thr) })),
          thr,
          stale,
        ),
      ),
    );
  });

  protected readonly strokes = computed<Stroke[]>(() => {
    const g = this.geo();
    const level = this.guardrailLevel();
    const out: Stroke[] = [];
    this.pieces().forEach((runs, i) => {
      let offset = 0;
      runs.forEach((pieces, r) =>
        pieces.forEach((p, k) => {
          let pts = p.points.map((q) => ({ x: g.x(q.t), y: this.yOf(q.v) }));
          // A lone sample between two gaps: a short stroke, so it is seen.
          if (pts.length === 1)
            pts = [
              { ...pts[0], x: pts[0].x - 1 },
              { ...pts[0], x: pts[0].x + 1 },
            ];
          const tone = p.stale
            ? ' naif-time-series__line--stale'
            : p.over
              ? ` naif-time-series__line--${level}`
              : '';
          out.push({
            key: `${i}:${r}:${k}`,
            d: naifChartPath(pts),
            cls: `naif-time-series__line naif-time-series__line--${i + 1}${tone}`,
            offset: Math.round(offset * 10) / 10,
          });
          offset += naifChartLength(pts);
        }),
      );
    });
    return out;
  });

  /** The words at each series' right end: its name and latest value. */
  private readonly labelTexts = computed(() => {
    const thr = this.threshold();
    // Stale data has no current value: whatever the line ends on is as of
    // `staleFrom`, the last good poll — grey, never the guardrail's colour.
    const old = this.staleAt() !== null;
    const level = this.guardrailLevel();
    return this.lines().map((l, i) => {
      const last = l.last;
      if (!last || last.v === null) return { text: l.name, unit: '', cls: `--${i + 1}`, v: null };
      const f = this.format.value(last.v, this.unit());
      const over = !old && thr !== null && last.v > thr;
      return {
        text: `${l.name} ${f.value}`,
        unit: naifChartUnitText(f.unit),
        cls: old ? '--stale' : over ? `--${level}` : `--${i + 1}`,
        v: last.v,
      };
    });
  });

  protected readonly directLabels = computed<Mark[]>(() => {
    const g = this.geo();
    const texts = this.labelTexts();
    const ends = this.lines().map((l) => {
      const b = l.buckets[l.buckets.length - 1];
      return b ? this.yOf(naifChartDrawn(b, this.threshold())) : g.bottom;
    });
    const ys = naifChartLabelLayout(
      ends.map((y) => y + 4),
      LABEL_GAP,
      g.top + 4,
      g.bottom + 4,
    );
    return texts.map((t, i) => ({
      key: `${i}`,
      x: g.right + 10,
      y: Math.round(ys[i] * 10) / 10,
      text: t.text,
      unit: t.unit,
      cls: `naif-time-series__label naif-time-series__label${t.cls}`,
      end: false,
    }));
  });

  /**
   * Each breach's peak in words (spec §20: colour never alone) — the
   * highest first; one whose words would touch another's is left out, as is
   * one at the right end where the series' own label already says it.
   */
  protected readonly peaks = computed<Mark[]>(() => {
    const g = this.geo();
    const level = this.guardrailLevel();
    const texts = this.labelTexts();
    const found: { x: number; y: number; v: number; i: number }[] = [];
    this.pieces().forEach((runs, i) =>
      runs.forEach((pieces) =>
        pieces.forEach((p) => {
          if (!p.over || p.stale) return;
          let peak = p.points[0];
          for (const q of p.points) if (q.v > peak.v) peak = q;
          found.push({ x: g.x(peak.t), y: this.yOf(peak.v), v: peak.v, i });
        }),
      ),
    );
    found.sort((a, b) => b.v - a.v);
    const kept: typeof found = [];
    for (const f of found) {
      if (kept.some((k) => Math.abs(k.x - f.x) < 72)) continue;
      if (f.x > g.right - 28 && texts[f.i]?.cls === `--${level}`) continue;
      kept.push(f);
    }
    return kept.map((k) => {
      const f = this.format.value(k.v, this.unit());
      return {
        key: `${k.i}:${k.x}`,
        x: Math.round(k.x * 10) / 10,
        y: Math.max(11, Math.round((k.y - 6) * 10) / 10),
        text: f.value,
        unit: naifChartUnitText(f.unit),
        cls: `naif-time-series__peak naif-time-series__peak--${level}`,
        end: false,
      };
    });
  });

  // ── reading ──
  private readonly scrubIndex = computed(() => {
    const s = this.scrub();
    return s === null ? -1 : naifChartNearest(this.positions(), s);
  });

  protected readonly scrubX = computed(() => {
    const i = this.scrubIndex();
    if (i < 0 || !this.drawn()) return null;
    return Math.round(this.geo().x(this.positions()[i])) + 0.5;
  });

  /** Every series at one moment: the bucket's maximum (spec §20), and what it means. */
  private readingAt(t: number) {
    const thr = this.threshold();
    const stale = this.stale();
    const old = stale !== null && t > stale;
    const above = this.text.aboveGuardrail;
    const rows = this.lines().map((l) => {
      const b = l.byTime.get(t);
      if (!b)
        return {
          name: l.name,
          value: this.text.noValue,
          unit: '',
          note: '',
          said: `${l.name} ${this.text.noValue}`,
        };
      const f = this.format.value(b.max, this.unit());
      const over = !old && thr !== null && b.max > thr;
      const note = old ? this.text.staleValue : over ? above : '';
      const unit = naifChartUnitText(f.unit);
      return {
        name: l.name,
        value: f.value,
        unit,
        note,
        said: `${l.name} ${f.value}${unit}${note ? ` ${note}` : ''}`,
      };
    });
    const bucket = this.spec().bucket;
    const events = this.eventsIn()
      .filter((e) => e.t >= t && e.t < t + bucket)
      .map((e) => `${e.label} · ${this.format.moment(e.t, this.long())}`);
    return { rows, events };
  }

  protected readonly tip = computed(() => {
    const i = this.scrubIndex();
    if (i < 0 || !this.drawn()) return null;
    const t = this.positions()[i];
    const g = this.geo();
    const x = g.x(t);
    const long = this.long();
    const { rows, events } = this.readingAt(t);
    const right = x > (g.left + g.right) / 2;
    return {
      time: this.format.moment(t, long),
      // The UTC beside it: its date only when the day differs from the local one.
      utc: this.text.utc(
        this.format.utc(t, long && this.format.tick(t, true) !== this.format.utcDay(t)),
      ),
      note: this.sampled() ? this.text.maxOf(this.text.buckets[this.range()]) : '',
      rows,
      events,
      left: right ? null : Math.round(x + 10),
      right: right ? Math.round(g.w - x + 10) : null,
    };
  });

  /** The summary sentence (spec §20): what it shows, when the guardrail is crossed, what happened. */
  protected readonly label = computed(() => {
    const given = this.summary().trim();
    if (given) return given;
    const t = this.text;
    const long = this.long();
    const words = [t.summary(this.heading(), this.context(), t.rangeLong[this.range()])];
    const thr = this.threshold();
    if (thr !== null) {
      const g = this.limitText(thr);
      let any = false;
      this.pieces().forEach((runs, i) => {
        const first = runs.flat().find((p) => p.over && !p.stale);
        if (!first) return;
        any = true;
        words.push(t.crosses(this.lines()[i].name, g, this.format.moment(first.points[0].t, long)));
      });
      if (!any) words.push(t.stays(g));
    }
    for (const e of this.eventsIn()) words.push(t.eventAt(e.label, this.format.moment(e.t, long)));
    const s = this.staleAt();
    if (s !== null) words.push(t.staleSince(this.format.moment(s, long)));
    words.push(t.keys);
    return words.join(' ');
  });

  protected readonly bandContext = computed(() => {
    const last = this.text.last(this.text.ranges[this.range()]);
    return this.context() ? `${this.context()} · ${last}` : last;
  });

  protected readonly rangeOptions = computed<NaifSegmentedOption[]>(() =>
    this.ranges().map((r) => ({ value: r, label: this.text.ranges[r] })),
  );

  protected readonly tableLabel = computed(() =>
    [this.heading(), this.bandContext()].filter(Boolean).join(' · '),
  );

  protected readonly tableData = computed(() =>
    this.table()
      ? chartSeriesTable({
          lines: this.lines(),
          sampled: this.sampled(),
          unit: this.unit(),
          threshold: this.threshold(),
          level: this.guardrailLevel(),
          above: this.text.aboveGuardrail,
          staleFrom: this.stale(),
          events: this.events(),
          long: this.long(),
          format: this.format,
          text: this.text,
        })
      : { columns: [], rows: [] },
  );

  // ── events ──
  protected setRange(value: string | null): void {
    if (!value || !(value in NAIF_CHART_RANGES)) return;
    this.range.set(value as NaifChartRange);
    this.scrub.set(null);
  }

  protected onPointer(event: PointerEvent): void {
    const el = this.plotRef()?.nativeElement;
    const positions = this.positions();
    if (!el || !positions.length || !this.drawn()) return;
    const g = this.geo();
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (rect.width > 0 ? g.w / rect.width : 1);
    if (px < g.left || px > g.right) {
      this.scrub.set(null);
      return;
    }
    const t = this.from() + ((px - g.left) / (g.right - g.left)) * (this.to() - this.from());
    this.scrub.set(positions[naifChartNearest(positions, t)]);
  }

  protected onLeave(): void {
    if (this.doc.activeElement !== this.plotRef()?.nativeElement) this.scrub.set(null);
  }

  protected onBlur(): void {
    this.scrub.set(null);
    this.said.set('');
  }

  protected onKeydown(event: KeyboardEvent): void {
    const positions = this.positions();
    if (!positions.length || !this.drawn()) return;
    const last = positions.length - 1;
    const at = this.scrubIndex();
    let i: number;
    switch (event.key) {
      case 'ArrowLeft':
        i = at < 0 ? last : Math.max(0, at - 1);
        break;
      case 'ArrowRight':
        i = at < 0 ? last : Math.min(last, at + 1);
        break;
      case 'Home':
        i = 0;
        break;
      case 'End':
        i = last;
        break;
      case 'Escape':
        if (this.scrub() === null) return;
        event.preventDefault();
        this.scrub.set(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    const t = positions[i];
    this.scrub.set(t);
    const { rows, events } = this.readingAt(t);
    const values = [...rows.map((r) => r.said), ...events].join(', ');
    this.said.set(this.text.point(this.format.moment(t, this.saysDay()), values));
  }
}
