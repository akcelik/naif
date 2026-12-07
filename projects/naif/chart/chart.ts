import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NAIF_TOOLTIP_STYLES } from '@akcelik/naif/tooltip';
import {
  NAIF_CHART_INKS,
  NaifChartStatus,
  naifChartCut,
  naifChartInkAt,
  naifChartPath,
} from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';
import { NaifChartInk, NaifLegend, NaifLegendItem } from './legend';

/** What a chart draws (UIStruct's `StrctChartType`): lines, lines over an area, or bars. */
export type NaifChartType = 'line' | 'area' | 'bar';

/**
 * How a line runs from point to point (UIStruct's `StrctChartCurve`).
 * `step` holds a value and then steps; `smooth` is drawn straight, as
 * `linear` is: a curve between samples shows values that were never read
 * (spec §20).
 */
export type NaifChartCurve = 'smooth' | 'linear' | 'step';

/**
 * A categorical slot (UIStruct's `StrctChartSlot`). Naif has no palette for
 * entities — colour is a state (spec §2) — so slot n draws in ink
 * ((n − 1) mod 4) + 1, solid or dashed as its series.
 */
export type NaifChartSlot =
  'chart-1' | 'chart-2' | 'chart-3' | 'chart-4' | 'chart-5' | 'chart-6' | 'chart-7' | 'chart-8';

/** A series' colour (UIStruct's `StrctChartColor`): a status, or a slot. */
export type NaifChartColor = NaifChartStatus | NaifChartSlot;

/** One series of a chart of several (UIStruct's `StrctChartSeries`). */
export interface NaifChartSeries {
  /** The values, one a slot; `null` (or `NaN`) is a gap: the line breaks, nothing is made up. */
  data: (number | null)[];
  /** Its name, in the key, the tooltip and the summary. */
  label?: string;
  /** A status's colour, or a slot (an ink); before `status`. */
  color?: NaifChartColor;
  /** The series' status colour; else the chart's `status`, else an ink. */
  status?: NaifChartStatus;
  /** The grid's tone under this line. */
  area?: boolean;
  /** This line's `curve`; else the chart's. */
  curve?: NaifChartCurve;
  /**
   * Dashed — a second channel besides the ink, so two series stay apart in
   * grey print. Any truthy value draws Naif's one dash (4 3).
   */
  dash?: boolean | string;
  /**
   * Each point's lower and upper bound (a sampled bucket's min and max): the
   * band between them is filled flat behind the line, so a peak inside a
   * bucket stays in sight; the tooltip reads "avg (min–max)".
   */
  lower?: (number | null)[];
  upper?: (number | null)[];
}

/** A moment to mark, at a data index (UIStruct's `StrctChartAnnotation`). */
export interface NaifChartAnnotation {
  /** Where, as an index of the data. */
  index: number;
  /** Its words, at the top of its line and in the tooltip at that index. */
  label?: string;
  /** Its status colour; with none, ink (`text-secondary`): a mark is not an interaction (spec §2). */
  status?: NaifChartStatus;
  /** Dashed; `true` when not given. */
  dashed?: boolean;
}

/** A horizontal reference line (UIStruct's `StrctChartThreshold`). */
export interface NaifChartThreshold {
  value: number;
  /** Its words, over the line at its start. */
  label?: string;
  /** The colour a line takes past it; `warning` when not given. */
  status?: NaifChartStatus;
  /** Dashed; `true` when not given. */
  dashed?: boolean;
}

/** What `summaryFormat` is given to write the chart's name (UIStruct's `StrctChartSummaryInfo`). */
export interface NaifChartSummaryInfo {
  /** The number of series (several) or of points (one). */
  count: number;
  /** Each series' label and latest value, written (several series). */
  series?: { label: string; latest: string }[];
  /** The lowest, highest and latest value, written (one series). */
  min?: string;
  max?: string;
  latest?: string;
}

interface Pt {
  x: number;
  y: number;
}

/** A stretch of a line as drawn. */
interface Stroke {
  key: string;
  d: string;
  cls: string;
}

/** A filled shape: an area, a band, a bar or the part of one past a threshold. */
interface Shape {
  key: string;
  d: string;
  cls: string;
}

/** A series ready to draw. */
interface Drawn {
  label: string;
  ink: NaifChartInk;
  dashed: boolean;
  status: NaifChartStatus | null;
  /** Its points by global index; `null` a gap or outside the series. */
  pts: (Pt | null)[];
  strokes: Stroke[];
  shapes: Shape[];
  /** The index of its first value: a shorter series is set against the right. */
  offset: number;
  data: (number | null)[];
  lower?: (number | null)[];
  upper?: (number | null)[];
}

/** The size drawn before the element is measured (and on the server). */
const W0 = 600;
const PAD_INLINE = 8;
const TOP = 10;
/** Room above the drawing for an annotation's words. */
const TOP_WORDS = 26;
const BOTTOM = 6;
/** The x labels' row under the drawing. */
const LABEL_ROW = 20;
/** Rough width of a 12 px character, for room (no layout to measure in every host). */
const SANS = 6.8;

const tenth = (n: number): number => Math.round(n * 10) / 10;

/** A real value: `null`, `NaN` and the infinities are gaps. */
function isVal(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Runs of points between the gaps. */
function runsOf(pts: readonly (Pt | null)[]): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (const p of pts) {
    if (p) cur.push(p);
    else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

/** A run as its line goes: straight, or held and then stepped. */
function shaped(run: readonly Pt[], curve: NaifChartCurve): Pt[] {
  if (curve !== 'step' || run.length < 2) return [...run];
  const out: Pt[] = [run[0]];
  for (let i = 1; i < run.length; i++) out.push({ x: run[i].x, y: run[i - 1].y }, run[i]);
  return out;
}

/** A polyline's path; a lone point between gaps is a short flat stroke. */
function pathOf(pts: readonly Pt[]): string {
  if (pts.length === 1) return `M${tenth(pts[0].x - 1)} ${tenth(pts[0].y)}H${tenth(pts[0].x + 1)}`;
  return naifChartPath(pts);
}

/**
 * A run cut at the thresholds' heights (in px, from the lowest threshold up):
 * each piece with the index of the highest threshold it is past, −1 for
 * none. The crossings are exact and shared, so the line stays whole; a point
 * on a threshold is not past it.
 */
function cutRun(run: readonly Pt[], ys: readonly number[]): { pts: Pt[]; level: number }[] {
  let pieces = [{ pts: [...run], level: -1 }];
  ys.forEach((ty, k) => {
    const next: { pts: Pt[]; level: number }[] = [];
    for (const piece of pieces) {
      if (piece.level !== k - 1) {
        next.push(piece);
        continue;
      }
      // Up the screen is up the scale: cut −y at −ty.
      for (const c of naifChartCut(
        piece.pts.map((q) => ({ t: q.x, v: -q.y })),
        -ty,
      ))
        next.push({ pts: c.points.map((q) => ({ x: q.t, y: -q.v })), level: c.over ? k : k - 1 });
    }
    pieces = next;
  });
  return pieces;
}

/** The first of 1, 2, 2.5 and 5 times a power of ten at or over `raw`. */
function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw - 1e-9 * p) return m * p;
  return 10 * p;
}

/** Away from binary-fraction noise (0.1 × 3). */
const clean = (v: number): number => Number(v.toPrecision(12));

/**
 * A chart over an index (UIStruct's `strct-chart`, K-61): one series in
 * `data` or several in `series`, as lines, lines over an area, or bars,
 * with `labels` under them — or, with `times`, at their real moments.
 *
 *   <naif-chart [data]="cpu" [labels]="hours" yAxis [thresholds]="[{ value: 80, label: 'Limit' }]" />
 *   <naif-chart [series]="[{ data: rx, label: 'In' }, { data: tx, label: 'Out' }]" legend />
 *   <naif-chart type="bar" [data]="perDay" [labels]="days" status="warning" />
 *
 * It speaks Naif's line language (spec §20). Series are ink — the first
 * `text-primary`, then `text-secondary`, `text-tertiary`, `line-control`,
 * every second one dashed — and take a colour only from a status: their
 * own, the chart's `status`, or a threshold's where they pass it. A
 * threshold is a 1 px dashed `text-tertiary` line; the part of a line or a
 * bar past it is cut out at the exact crossing and drawn in its status
 * colour. An annotation is a 1 px dashed line, `text-secondary` or its
 * status colour, with its words at the top. The grid is horizontal only,
 * `line-divider`, the base `line-frame`; an area, a band (`lower`/`upper`)
 * and every other stacked layer are the grid's tone, flat, so they read on
 * the page's ground and on a sheet alike. No gradient, glow, smoothing,
 * dots or motion: `live` redraws in place.
 *
 * Reading: the pointer or ← → (Home, End) move a 1 px `text-primary` line
 * over the points; the Naif tooltip's ink gives the label (or how long ago,
 * `live`), the value and its change, or each series'; the keyboard's
 * readings are also said. `activeIndex` drives the line from outside and
 * `(hoverIndex)` follows it, so charts can follow one another. `brush`
 * selects a stretch by dragging (`(brushChange)`); `zoom` zooms into it —
 * double-click, Esc or "Reset zoom" zoom out.
 *
 * The drawing is `role="img"` named by a summary sentence (`summaryFormat`
 * writes your own) and takes the focus. With nothing to draw it is the
 * empty state, in place, at its height.
 */
@Component({
  selector: 'naif-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifEmptyState, NaifLegend],
  template: `@if (legend() && legendItems().length) {
      <naif-legend class="naif-chart__legend" [items]="legendItems()" />
    }
    <!-- Index and time run left to right in every language, as numbers are
         written (D-3); the page around them follows its own direction. -->
    <div #figure class="naif-chart__figure" dir="ltr" [style.height.px]="boxHeight()">
      @if (isEmpty()) {
        <div class="naif-chart__empty">
          @if (emptyText() !== '') {
            <naif-empty-state
              [titleLevel]="null"
              variant="empty"
              icon="chart"
              [title]="emptyText() ?? text.chartEmpty"
              [line]="false"
            />
          }
        </div>
      } @else {
        @let g = geo();
        <div
          class="naif-chart__plot"
          role="img"
          [attr.aria-label]="summary()"
          [attr.tabindex]="interactive() ? 0 : null"
          (pointerdown)="onDown($event)"
          (pointermove)="onMove($event)"
          (pointerup)="onUp()"
          (lostpointercapture)="onUp()"
          (pointerleave)="onLeave()"
          (dblclick)="onDblClick()"
          (keydown)="onKey($event)"
          (blur)="onLeave()"
        >
          <svg
            #svg
            class="naif-chart__svg"
            aria-hidden="true"
            focusable="false"
            [attr.viewBox]="'0 0 ' + g.w + ' ' + g.h"
            [attr.width]="g.w"
            [attr.height]="g.h"
          >
            @if (grid()) {
              @for (t of ticks(); track $index) {
                <line
                  class="naif-chart__gridline"
                  [class.naif-chart__baseline]="t.base"
                  [attr.x1]="g.left"
                  [attr.x2]="g.right"
                  [attr.y1]="t.y"
                  [attr.y2]="t.y"
                />
              }
            }
            @if (yAxis()) {
              @for (t of ticks(); track $index) {
                <text
                  class="naif-chart__ytick"
                  text-anchor="end"
                  [attr.x]="g.left - 6"
                  [attr.y]="t.y + 4"
                >
                  {{ t.text }}
                </text>
              }
            }
            @for (l of xLabels(); track l.i) {
              <text
                class="naif-chart__label"
                [class.naif-chart__label--active]="interactive() && dispIdx() === l.i"
                [attr.text-anchor]="l.anchor"
                [attr.x]="l.x"
                [attr.y]="g.bottom + 16"
              >
                {{ l.text }}
              </text>
            }
            @for (s of fills(); track s.key) {
              <path [attr.class]="s.cls" [attr.d]="s.d" />
            }
            @if (brushRect(); as r) {
              <rect
                class="naif-chart__brush"
                [attr.x]="r.x"
                [attr.y]="g.top"
                [attr.width]="r.w"
                [attr.height]="g.bottom - g.top"
              />
              @for (x of [r.x, r.x + r.w]; track $index) {
                <line
                  class="naif-chart__brush-edge"
                  [attr.x1]="x"
                  [attr.x2]="x"
                  [attr.y1]="g.top"
                  [attr.y2]="g.bottom"
                />
              }
            }
            @for (t of thresholdLines(); track $index) {
              <line
                class="naif-chart__threshold"
                [class.naif-chart__threshold--solid]="!t.dashed"
                [attr.x1]="g.left"
                [attr.x2]="g.right"
                [attr.y1]="t.y"
                [attr.y2]="t.y"
              />
              @if (t.label) {
                <text class="naif-chart__threshold-label" [attr.x]="g.left + 6" [attr.y]="t.y - 5">
                  {{ t.label }}
                </text>
              }
            }
            @for (a of annotationLines(); track $index) {
              <line
                [attr.class]="a.cls"
                [attr.x1]="a.x"
                [attr.x2]="a.x"
                [attr.y1]="g.top - (a.words ? 6 : 0)"
                [attr.y2]="g.bottom"
              />
              @if (a.words) {
                <text
                  [attr.class]="
                    'naif-chart__annotation-label naif-chart__annotation-label--' + a.status
                  "
                  [attr.text-anchor]="a.end ? 'end' : 'start'"
                  [attr.x]="a.end ? a.x - 6 : a.x + 6"
                  [attr.y]="g.top - 10"
                >
                  {{ a.words }}
                </text>
              }
            }
            @for (s of strokes(); track s.key) {
              <path [attr.class]="s.cls" [attr.d]="s.d" />
            }
            @if (interactive() && crossX() !== null) {
              <line
                class="naif-chart__cross"
                [attr.x1]="crossX()"
                [attr.x2]="crossX()"
                [attr.y1]="g.top"
                [attr.y2]="g.bottom"
              />
            }
          </svg>
        </div>
        @if (interactive() && tip(); as t) {
          <div
            class="naif-tooltip naif-tooltip--inline naif-chart__tip"
            aria-hidden="true"
            [style.left.px]="t.left"
            [style.right.px]="t.right"
            [style.top.px]="g.top + 8"
          >
            @if (t.meta) {
              <div class="naif-chart__tip-meta">{{ t.meta }}</div>
            }
            @if (t.note) {
              <div>{{ t.note }}</div>
            }
            @for (r of t.rows; track $index) {
              <div>
                @if (r.label) {
                  {{ r.label }}
                }
                <b>{{ r.value }}</b>
                @if (r.after) {
                  · {{ r.after }}
                }
              </div>
            }
          </div>
        }
        @if (zoomed()) {
          <button
            naif-button
            class="naif-chart__reset"
            variant="flat"
            size="sm"
            (click)="resetZoom()"
          >
            {{ resetLabel() || text.resetZoom }}
          </button>
        }
        @if (interactive()) {
          <div class="naif-chart__live" aria-live="polite">{{ said() }}</div>
        }
      }
    </div>`,
  host: {
    class: 'naif-chart',
    '[class.naif-chart--brush]': 'brush() || zoom()',
  },
  styles: [
    NAIF_TOOLTIP_STYLES,
    `
      .naif-chart {
        display: block;
        min-width: 0;
      }
      .naif-chart__legend {
        margin-block-end: 8px;
      }
      .naif-chart__figure {
        position: relative;
      }
      .naif-chart__plot {
        position: absolute;
        inset: 0;
      }
      /* The drawing takes the focus: the soft halo, turned inward over no
         neighbour (K-14). */
      .naif-chart__plot:focus-visible,
      .naif-chart[data-naif-state~='focus'] .naif-chart__plot {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* A drag selects; the page still scrolls up and down under a finger. */
      .naif-chart--brush .naif-chart__plot {
        touch-action: pan-y;
      }
      .naif-chart__svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .naif-chart__empty {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
      }

      /* The grid: horizontal only, the faintest line inside an object; the
         base in the frame's tone. */
      .naif-chart__gridline {
        stroke: var(--nf-line-divider);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      .naif-chart__baseline {
        stroke: var(--nf-line-frame);
      }
      .naif-chart__ytick,
      .naif-chart__label {
        font: var(--nf-type-small);
        fill: var(--nf-text-tertiary);
      }
      .naif-chart__label--active {
        font-weight: 500;
        fill: var(--nf-text-primary);
      }

      /* The series: ink, apart by tone and by dash. */
      .naif-chart__line {
        fill: none;
        stroke: var(--nf-text-primary);
        stroke-width: 1.5;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .naif-chart__line--ink-2 {
        stroke: var(--nf-text-secondary);
      }
      .naif-chart__line--ink-3 {
        stroke: var(--nf-text-tertiary);
      }
      .naif-chart__line--ink-4 {
        stroke: var(--nf-line-control);
      }
      .naif-chart__line--dash {
        stroke-dasharray: 4 3;
      }
      .naif-chart__line--accent {
        stroke: var(--nf-accent);
      }
      .naif-chart__line--success {
        stroke: var(--nf-status-ok);
      }
      .naif-chart__line--warning {
        stroke: var(--nf-status-watch);
      }
      .naif-chart__line--critical {
        stroke: var(--nf-status-critical);
      }

      /* Bars: the ranking bar's ink (§20), a status's colour, or the
         threshold's past it. */
      .naif-chart__bar {
        fill: var(--nf-text-secondary);
        shape-rendering: crispEdges;
      }
      .naif-chart__bar--accent {
        fill: var(--nf-accent);
      }
      .naif-chart__bar--success {
        fill: var(--nf-status-ok);
      }
      .naif-chart__bar--warning {
        fill: var(--nf-status-watch);
      }
      .naif-chart__bar--critical {
        fill: var(--nf-status-critical);
      }
      /* An area and a band — a bucket's min to max, a stacked layer — are
         the grid's tone, flat (no gradient, §2): the chart stands on the
         ground or on a sheet, and the band strip's tone is lost on the
         ground. */
      .naif-chart__area,
      .naif-chart__range {
        fill: var(--nf-line-divider);
      }

      .naif-chart__threshold {
        stroke: var(--nf-text-tertiary);
        stroke-width: 1;
        stroke-dasharray: 4 3;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      .naif-chart__threshold--solid {
        stroke-dasharray: none;
      }
      .naif-chart__threshold-label {
        font: var(--nf-type-small);
        fill: var(--nf-text-tertiary);
      }
      .naif-chart__annotation {
        stroke: var(--nf-text-secondary);
        stroke-width: 1;
        stroke-dasharray: 4 3;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      .naif-chart__annotation--solid {
        stroke-dasharray: none;
      }
      .naif-chart__annotation--accent {
        stroke: var(--nf-accent);
      }
      .naif-chart__annotation--success {
        stroke: var(--nf-status-ok);
      }
      .naif-chart__annotation--warning {
        stroke: var(--nf-status-watch);
      }
      .naif-chart__annotation--critical {
        stroke: var(--nf-status-critical);
      }
      .naif-chart__annotation-label {
        font: var(--nf-type-small);
        font-weight: 500;
        fill: var(--nf-text-secondary);
      }
      .naif-chart__annotation-label--accent {
        fill: var(--nf-accent);
      }
      .naif-chart__annotation-label--success {
        fill: var(--nf-status-ok);
      }
      .naif-chart__annotation-label--warning {
        fill: var(--nf-status-watch);
      }
      .naif-chart__annotation-label--critical {
        fill: var(--nf-status-critical);
      }
      .naif-chart__cross {
        stroke: var(--nf-text-primary);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      /* The stretch being selected: interaction, so the soft accent plate,
         its two ends in the accent itself (WCAG 1.4.11). */
      .naif-chart__brush {
        fill: var(--nf-fill-accent-plate);
      }
      .naif-chart__brush-edge {
        stroke: var(--nf-accent);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }

      /* The reading: the Naif tooltip's inverse ink beside the line. */
      .naif-chart__tip.naif-tooltip--inline {
        position: absolute;
        display: block;
        max-width: none;
        overflow-wrap: anywhere;
        pointer-events: none;
      }
      .naif-chart__tip b {
        font-weight: 600;
      }
      .naif-chart__tip-meta {
        font-weight: 500;
      }
      .naif-chart__reset {
        position: absolute;
        top: 0;
        inset-inline-end: 0;
      }
      .naif-chart__live {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Forced colours: lines keep their forms in the system's colours; a
         part past a threshold takes the highlight. */
      @media (forced-colors: active) {
        .naif-chart__svg {
          forced-color-adjust: none;
        }
        .naif-chart__gridline {
          stroke: GrayText;
        }
        .naif-chart__baseline,
        .naif-chart__line,
        .naif-chart__threshold,
        .naif-chart__annotation,
        .naif-chart__cross {
          stroke: CanvasText;
        }
        .naif-chart__line--warning,
        .naif-chart__line--critical,
        .naif-chart__brush-edge {
          stroke: Highlight;
        }
        .naif-chart__bar {
          fill: CanvasText;
        }
        .naif-chart__bar--warning,
        .naif-chart__bar--critical {
          fill: Highlight;
        }
        .naif-chart__area,
        .naif-chart__range,
        .naif-chart__brush {
          fill: Canvas;
        }
        .naif-chart__svg text {
          fill: CanvasText;
        }
      }
    `,
  ],
})
export class NaifChart {
  private static next = 0;
  protected readonly text = inject(NAIF_CHART_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID), {
    maximumFractionDigits: 2,
  });

  /** One series' values; `null` (or `NaN`) is a gap — the line breaks. Or use `series`. */
  readonly data = input<(number | null)[]>([]);
  /** Several series; given, it is drawn instead of `data`. */
  readonly series = input<NaifChartSeries[] | null>(null);
  /** Lines, lines over the grid's tone (`area`), or bars (one series). */
  readonly type = input<NaifChartType>('line');
  /** How a line runs between points; `smooth` is drawn straight (spec §20). */
  readonly curve = input<NaifChartCurve>('smooth');
  /** The grid's tone under the line, flat. */
  readonly area = input(false, { transform: booleanAttribute });
  /** UIStruct's glow. Taken, not drawn: no glow, no shadow (spec §2). */
  readonly glow = input(false, { transform: booleanAttribute });
  /** The data streams in: the tooltip says how long ago a point came. Redrawn in place, no scroll. */
  readonly live = input(false, { transform: booleanAttribute });
  /** With `live`: the ms between points. */
  readonly interval = input(1000);
  /** The reading line and its tooltip, by pointer and by keyboard. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** UIStruct's pen. Taken, not drawn: a series is 1.5 px in every chart (spec §20). */
  readonly strokeWidth = input<number | undefined>(undefined);
  /** The horizontal grid. */
  readonly grid = input(true, { transform: booleanAttribute });
  /** UIStruct's point dots. Taken, not drawn: the reading names each point (spec §20). */
  readonly dots = input(false, { transform: booleanAttribute });
  /** The key over the drawing, for labelled `series`. */
  readonly legend = input(false, { transform: booleanAttribute });
  /** The x labels, one a point. */
  readonly labels = input<string[]>([]);
  /** About how many x labels to write; `null` writes every one. */
  readonly xTicks = input<number | null>(null);
  /** Writes an x label. */
  readonly xFormat = input<((label: string, index: number) => string) | null>(null);
  /** The series' status colour; none keeps the ink (colour is a state, spec §2). */
  readonly status = input<NaifChartStatus | null>(null);
  /** The drawing's height in px; the x labels' row comes under it. */
  readonly height = input(160);
  /** The value axis' top; by default a round value over the data. */
  readonly max = input<number | null>(null);
  /** The value axis' floor; by default 0 (or the lowest value, under 0). */
  readonly min = input<number | null>(null);
  /** The value axis' words, at the grid lines. */
  readonly yAxis = input(false, { transform: booleanAttribute });
  /** How many grid lines (and axis values), the floor and the top among them. */
  readonly yTicks = input(3);
  /** Writes an axis value; else `valueFormat`, else the locale's number. */
  readonly axisFormat = input<((v: number) => string) | null>(null);
  /** Reference lines; a line past one takes its status colour there. */
  readonly thresholds = input<NaifChartThreshold[]>([]);
  /** The sentence of the empty state; unset: "No data"; `''`: nothing, as UIStruct drew. */
  readonly emptyText = input<string>();
  /** With `live`: writes how long ago a point came (seconds). */
  readonly agoFormat = input<((seconds: number) => string) | null>(null);
  /** Writes a value in the tooltip and the summary; else the locale's number. */
  readonly valueFormat = input<((v: number) => string) | null>(null);
  /** Moments to mark, at data indexes. */
  readonly annotations = input<NaifChartAnnotation[]>([]);
  /** Drives the reading line from outside (another chart's `hoverIndex`); the pointer wins over it. */
  readonly activeIndex = input<number | null>(null);
  /** Dragging selects a stretch, given in `(brushChange)`. */
  readonly brush = input(false, { transform: booleanAttribute });
  /** Dragging zooms into the stretch (implies `brush`); double-click, Esc or Reset zoom out. */
  readonly zoom = input(false, { transform: booleanAttribute });
  /** Each series stands on the ones before it; the top line is the total. */
  readonly stacked = input(false, { transform: booleanAttribute });
  /** The value axis: `log` for values that span decades (positive only). */
  readonly scale = input<'linear' | 'log'>('linear');
  /** Each point's moment (epoch ms or Date): uneven sampling is drawn as it is. */
  readonly times = input<(number | Date)[] | null>(null);
  /** The tooltip's words for a gap; unset: "no data"; `''`: none, as UIStruct drew. */
  readonly gapText = input<string>();
  /** The zoom's way out; by default "Reset zoom". */
  readonly resetLabel = input('');
  /** With `live`: the newest point's words; unset: "now"; `''`: none, as UIStruct drew. */
  readonly nowLabel = input<string>();
  /** Writes the drawing's name from its facts; by default a sentence from `NaifChartText`. */
  readonly summaryFormat = input<((info: NaifChartSummaryInfo) => string) | null>(null);
  /** What the chart shows ("CPU of HV-DC2-N03"), said before the summary. */
  readonly ariaLabel = input('');

  /** The index read (pointer or keyboard), `null` when it leaves. */
  readonly hoverIndex = output<number | null>();
  /** The stretch selected, first and last index; `null` when cleared or zoomed out. */
  readonly brushChange = output<[number, number] | null>();

  private readonly figure = viewChild<ElementRef<HTMLElement>>('figure');
  private readonly svgRef = viewChild<ElementRef<SVGSVGElement>>('svg');

  /** The measured width; the drawing is 1:1 with it. */
  protected readonly width = signal(W0);

  /** The index under the pointer or the keys. */
  private readonly hoverIdx = signal<number | null>(null);
  /** What is read: the local index, else `activeIndex`, inside the window. */
  protected readonly dispIdx = computed<number | null>(() => {
    const i = this.hoverIdx() ?? this.activeIndex();
    if (i == null) return null;
    const [s, e] = this.domain();
    return i >= s && i <= e ? i : null;
  });

  /** The zoomed window, in indexes of the whole data. */
  private readonly viewRange = signal<[number, number] | null>(null);
  private readonly brushDrag = signal<{ a: number; b: number } | null>(null);
  private readonly brushOn = computed(() => this.brush() || this.zoom());
  protected readonly zoomed = computed(() => this.viewRange() !== null);

  constructor() {
    // Four series at most share one chart (spec §20). Past the fourth the
    // inks come round again and the fifth is drawn as the first, which no
    // one can tell apart: said once a chart, in development.
    if (typeof ngDevMode !== 'undefined' && ngDevMode) {
      const id = NaifChart.next++;
      effect(() => {
        const n = this.seriesGiven()?.length ?? 0;
        if (n > NAIF_CHART_INKS)
          naifWarn(
            'naif-chart',
            `At most four series share one chart (spec §20); ${n} given. Past the fourth ` +
              'the inks come round again: series 5 is drawn as series 1, and --chart-5 is ' +
              "series 1's ink. Use naif-small-multiples.",
            `too-many-series-${id}`,
          );
      });
    }
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.figure()?.nativeElement;
      if (!el) return;
      const measure = () => this.width.set(el.clientWidth || W0);
      measure();
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        destroyRef.onDestroy(() => ro.disconnect());
      }
    });
  }

  // ── the data ──
  private readonly seriesGiven = computed<NaifChartSeries[] | null>(() => {
    const s = this.series();
    return s && s.length ? s : null;
  });
  protected readonly isMulti = computed(() => this.seriesGiven() !== null);
  private readonly allData = computed<(number | null)[][]>(() => {
    const s = this.seriesGiven();
    return s ? s.map((x) => x.data ?? []) : [this.data() ?? []];
  });
  protected readonly isEmpty = computed(() => this.allData().every((d) => d.length === 0));
  /** The number of slots on the x axis. */
  private readonly nx = computed(() => Math.max(1, ...this.allData().map((d) => d.length)));
  private readonly isStacked = computed(
    () => this.stacked() && (this.seriesGiven()?.length ?? 0) > 1,
  );
  /** Bars: one series, in bands; several series are drawn as lines (UIStruct's). */
  private readonly isBand = computed(() => this.type() === 'bar' && !this.isMulti());

  /** The window drawn: the zoom, or the whole data. */
  private readonly domain = computed<[number, number]>(() => {
    const n = this.nx();
    const vr = this.viewRange();
    if (!vr) return [0, n - 1];
    const s = Math.max(0, Math.min(vr[0], n - 1));
    const e = Math.max(s, Math.min(vr[1], n - 1));
    return e > s ? [s, e] : [0, n - 1];
  });

  private readonly timesMs = computed<number[] | null>(() => {
    const t = this.times();
    return t?.length ? t.map((v) => +v) : null;
  });

  /** Every value in the window the scale must hold (a stack's totals, a band's tops). */
  private readonly visible = computed<number[]>(() => {
    const [s, e] = this.domain();
    const ser = this.seriesGiven();
    const out: number[] = [];
    if (ser) {
      const N = this.nx();
      if (this.isStacked()) {
        const totals = new Array<number>(N).fill(0);
        const has = new Array<boolean>(N).fill(false);
        for (const x of ser) {
          const data = x.data ?? [];
          const offset = N - data.length;
          data.forEach((v, li) => {
            if (isVal(v)) {
              totals[offset + li] += v;
              has[offset + li] = true;
            }
          });
        }
        for (let gi = s; gi <= Math.min(e, N - 1); gi++) if (has[gi]) out.push(totals[gi]);
        return out;
      }
      for (const x of ser) {
        const data = x.data ?? [];
        const offset = N - data.length;
        for (let gi = Math.max(s, offset); gi <= e; gi++) {
          const li = gi - offset;
          if (li >= data.length) continue;
          for (const v of [data[li], x.upper?.[li], x.lower?.[li]]) if (isVal(v)) out.push(v);
        }
      }
      return out;
    }
    const d = this.data() ?? [];
    for (let i = s; i <= Math.min(e, d.length - 1); i++) if (isVal(d[i])) out.push(d[i] as number);
    return out;
  });

  // ── the scale ──
  /** The value axis: floor, top, and its lines' values. */
  private readonly yScale = computed(() => {
    const values = this.visible();
    const n = Math.max(2, Math.round(this.yTicks()) || 2);
    if (this.scale() === 'log') {
      const positives = values.filter((v) => v > 0);
      const given = this.min();
      const lowest =
        given != null && given > 0 ? given : positives.length ? Math.min(...positives) : 1;
      const lo = 10 ** Math.floor(Math.log10(lowest));
      const highest = this.max() ?? (positives.length ? Math.max(...positives) : lo * 10);
      let hi = 10 ** Math.ceil(Math.log10(Math.max(highest, lo)));
      if (hi <= lo) hi = lo * 10;
      const lines: number[] = [];
      for (let p = Math.round(Math.log10(lo)); p <= Math.round(Math.log10(hi)); p++)
        lines.push(clean(10 ** p));
      return { log: true, lo, hi, lines };
    }
    const dataLo = values.length ? Math.min(...values) : 0;
    const dataHi = values.length ? Math.max(...values) : 0;
    const lo = this.min() ?? Math.min(0, dataLo);
    const given = this.max();
    let hi: number;
    let step: number;
    if (given != null) {
      hi = given > lo ? given : lo + 1;
      step = (hi - lo) / (n - 1);
    } else {
      step = niceStep(Math.max(dataHi - lo, 0) / (n - 1) || 1);
      hi = lo + step * (n - 1);
    }
    const lines = Array.from({ length: n }, (_, k) => clean(lo + step * k));
    return { log: false, lo, hi, lines };
  });

  /** Words of a value; `valueFormat`'s when given. */
  private fmt(v: number): string {
    const f = this.valueFormat();
    return f ? f(v) : this.numbers.format(v);
  }

  private fmtAxis(v: number): string {
    const f = this.axisFormat() ?? this.valueFormat();
    return f ? f(v) : this.numbers.format(v);
  }

  // ── the geometry ──
  /** The drawing's box: its edges, and where the plot sits in it. */
  protected readonly geo = computed(() => {
    const w = Math.max(this.width(), 40);
    const plotH = Math.max(this.height(), 24);
    const words = this.annotations().some((a) => !!a.label);
    const top = words ? TOP_WORDS : TOP;
    const bottom = plotH - BOTTOM;
    const left = this.yAxis()
      ? Math.max(
          28,
          ...this.yScale().lines.map((v) => Math.ceil(this.fmtAxis(v).length * SANS) + 12),
        )
      : PAD_INLINE;
    const right = w - PAD_INLINE;
    const h = plotH + (this.labels().length ? LABEL_ROW : 0);
    return { w, h, top, bottom, left, right };
  });

  /** The height of the whole box: the drawing and its label row. */
  protected readonly boxHeight = computed(() =>
    this.isEmpty() ? Math.max(this.height(), 24) : this.geo().h,
  );

  /** A value's height. */
  private yOf(v: number): number {
    const { top, bottom } = this.geo();
    const sc = this.yScale();
    let f: number;
    if (sc.log) {
      const c = Math.max(sc.lo, Math.min(sc.hi, v));
      f = (Math.log10(c) - Math.log10(sc.lo)) / (Math.log10(sc.hi) - Math.log10(sc.lo) || 1);
    } else {
      const c = Math.max(sc.lo, Math.min(sc.hi, v));
      f = (c - sc.lo) / (sc.hi - sc.lo || 1);
    }
    return tenth(bottom - f * (bottom - top));
  }

  /** A slot's width in a bar chart. */
  private bandSlot(): number {
    const [s, e] = this.domain();
    const { left, right } = this.geo();
    return (right - left) / Math.max(1, e - s + 1);
  }

  /** The x of a data index: the band's centre for bars, its moment with `times`, else its place. */
  protected xOf(i: number): number {
    const [s, e] = this.domain();
    const { left, right } = this.geo();
    if (this.isBand()) {
      const slot = this.bandSlot();
      return tenth(left + (i - s) * slot + slot / 2);
    }
    const t = this.timesMs();
    if (t && e > s) {
      const at = (k: number) => t[Math.min(Math.max(k, 0), t.length - 1)];
      const span = at(e) - at(s) || 1;
      return tenth(left + ((at(i) - at(s)) / span) * (right - left));
    }
    return tenth(e > s ? left + ((i - s) / (e - s)) * (right - left) : (left + right) / 2);
  }

  protected readonly ticks = computed(() => {
    const sc = this.yScale();
    return sc.lines.map((v, k) => ({
      y: Math.round(this.yOf(v)) + 0.5,
      text: this.fmtAxis(v),
      base: k === 0,
    }));
  });

  /** The thresholds from the lowest up, with their height. */
  private readonly levels = computed(() =>
    [...(this.thresholds() ?? [])]
      .filter((t) => isVal(t.value))
      .sort((a, b) => a.value - b.value)
      .map((t) => ({
        y: this.yOf(t.value),
        status: t.status ?? 'warning',
        dashed: t.dashed ?? true,
        label: t.label ?? '',
      })),
  );

  protected readonly thresholdLines = computed(() =>
    this.levels().map((t) => ({ ...t, y: Math.round(t.y) + 0.5 })),
  );

  /** The series, each in its form, its points and its pieces. */
  protected readonly drawn = computed<Drawn[]>(() => {
    const [s, e] = this.domain();
    const N = this.nx();
    const levels = this.levels();
    const ys = levels.map((l) => l.y);
    const inWindow = (gi: number) => gi >= s && gi <= e;
    const ser = this.seriesGiven();
    const given: NaifChartSeries[] = ser ?? [{ data: this.data() ?? [] }];
    const running = new Array<number>(N).fill(0);
    const stacked = this.isStacked();
    return given.map((x, si) => {
      const data = x.data ?? [];
      const offset = N - data.length;
      const { ink, dashed, status } = this.formOf(x, si);
      const curve = x.curve ?? this.curve();
      const pts: (Pt | null)[] = new Array<Pt | null>(N).fill(null);
      const below: (Pt | null)[] = new Array<Pt | null>(N).fill(null);
      data.forEach((v, li) => {
        const gi = offset + li;
        if (!isVal(v) || !inWindow(gi)) return;
        const x0 = this.xOf(gi);
        if (stacked) {
          const lo = running[gi];
          running[gi] = lo + v;
          below[gi] = { x: x0, y: this.yOf(lo) };
          pts[gi] = { x: x0, y: this.yOf(lo + v) };
        } else pts[gi] = { x: x0, y: this.yOf(v) };
      });
      const base = status ? `naif-chart__line--${status}` : `naif-chart__line--ink-${ink}`;
      const dash = dashed ? ' naif-chart__line--dash' : '';
      const strokes: Stroke[] = [];
      const shapes: Shape[] = [];
      if (!this.isBand()) {
        runsOf(pts).forEach((run, ri) => {
          const line = shaped(run, curve);
          cutRun(line, ys).forEach((p, pi) =>
            strokes.push({
              key: `${si}-${ri}-${pi}`,
              d: pathOf(p.pts),
              cls:
                'naif-chart__line ' +
                (p.level >= 0 ? `naif-chart__line--${levels[p.level].status}` : base) +
                dash,
            }),
          );
          const area = x.area ?? (!ser && (this.area() || this.type() === 'area'));
          if (area && !stacked && line.length > 1)
            shapes.push({
              key: `a${si}-${ri}`,
              d:
                naifChartPath(line) +
                `L${tenth(line[line.length - 1].x)} ${this.geo().bottom}L${tenth(line[0].x)} ${this.geo().bottom}Z`,
              cls: 'naif-chart__area',
            });
        });
        // A band: a stacked layer (every other one, so neighbours part), or min to max.
        const band = (upper: (Pt | null)[], lower: (Pt | null)[]) => {
          let d = '';
          let u: Pt[] = [];
          let l: Pt[] = [];
          const flush = () => {
            if (u.length > 1) {
              const up = shaped(u, curve);
              const down = shaped(l, curve).reverse();
              d += naifChartPath(up) + naifChartPath(down).replace(/^M/, 'L') + 'Z';
            }
            u = [];
            l = [];
          };
          for (let gi = 0; gi < N; gi++) {
            if (upper[gi] && lower[gi]) {
              u.push(upper[gi]!);
              l.push(lower[gi]!);
            } else flush();
          }
          flush();
          return d;
        };
        if (stacked && si % 2 === 0) {
          const d = band(pts, below);
          if (d) shapes.unshift({ key: `b${si}`, d, cls: 'naif-chart__range' });
        } else if (!stacked && x.lower && x.upper) {
          const at = (arr: (number | null)[]) => {
            const out: (Pt | null)[] = new Array<Pt | null>(N).fill(null);
            arr.forEach((v, li) => {
              const gi = offset + li;
              if (isVal(v) && inWindow(gi)) out[gi] = { x: this.xOf(gi), y: this.yOf(v) };
            });
            return out;
          };
          const d = band(at(x.upper), at(x.lower));
          if (d) shapes.unshift({ key: `b${si}`, d, cls: 'naif-chart__range' });
        }
      }
      return {
        label: x.label ?? '',
        ink,
        dashed,
        status,
        pts,
        strokes,
        shapes,
        offset,
        data,
        lower: x.lower,
        upper: x.upper,
      };
    });
  });

  /**
   * A series' form: its status colour (its `color` when that is a status,
   * its `status`, the chart's), else an ink — its slot's, else its place's —
   * and every second one dashed unless it says.
   */
  private formOf(
    x: NaifChartSeries,
    i: number,
  ): { ink: NaifChartInk; dashed: boolean; status: NaifChartStatus | null } {
    const color = x.color;
    const slot = color?.startsWith('chart-') ? Number(color.slice(6)) : NaN;
    const status =
      color && !Number.isFinite(slot)
        ? (color as NaifChartStatus)
        : (x.status ?? (Number.isFinite(slot) ? null : this.status()));
    const place = Number.isFinite(slot) ? slot - 1 : i;
    const ink: NaifChartInk = naifChartInkAt(place);
    const dashed = x.dash !== undefined ? !!x.dash : this.isMulti() && i % 2 === 1;
    return { ink, dashed, status };
  }

  /** The bars of one series, each cut at the thresholds it passes. */
  private readonly bars = computed<Shape[]>(() => {
    if (!this.isBand()) return [];
    const d = this.data() ?? [];
    const [s, e] = this.domain();
    const levels = this.levels();
    const ys = levels.map((l) => l.y);
    const status = this.status();
    const sc = this.yScale();
    const zero = this.yOf(Math.max(sc.lo, Math.min(sc.hi, sc.log ? sc.lo : 0)));
    const w = Math.max(1, this.bandSlot() * 0.6);
    const out: Shape[] = [];
    const base = status ? `naif-chart__bar naif-chart__bar--${status}` : 'naif-chart__bar';
    for (let i = s; i <= Math.min(e, d.length - 1); i++) {
      const v = d[i];
      if (!isVal(v)) continue;
      const x = tenth(this.xOf(i) - w / 2);
      const yv = this.yOf(v);
      const rect = (y0: number, y1: number, cls: string, k: string) =>
        out.push({
          key: `${i}-${k}`,
          d: `M${x} ${tenth(y0)}H${tenth(x + w)}V${tenth(y1)}H${x}Z`,
          cls,
        });
      if (yv >= zero) {
        // Under the base (a value under 0): no threshold to pass.
        if (yv > zero) rect(zero, yv, base, 'n');
        continue;
      }
      let lower = zero;
      for (let k = 0; k <= ys.length && lower > yv; k++) {
        const upper = k < ys.length ? Math.max(yv, Math.min(ys[k], lower)) : yv;
        if (lower - upper > 0)
          rect(
            upper,
            lower,
            k === 0 ? base : `naif-chart__bar naif-chart__bar--${levels[k - 1].status}`,
            String(k),
          );
        lower = upper;
      }
    }
    return out;
  });

  /** Under the thresholds and the lines: areas, bands, bars. */
  protected readonly fills = computed<Shape[]>(() => [
    ...this.drawn().flatMap((s) => s.shapes),
    ...this.bars(),
  ]);

  protected readonly strokes = computed<Stroke[]>(() => this.drawn().flatMap((s) => s.strokes));

  protected readonly legendItems = computed<NaifLegendItem[]>(() =>
    this.isMulti()
      ? this.drawn()
          .filter((s) => s.label)
          .map((s) => ({
            label: s.label,
            ink: s.ink,
            ...(s.status ? { status: s.status } : {}),
            shape: s.dashed ? ('dash' as const) : ('line' as const),
          }))
      : [],
  );

  /** The x labels shown: every one, or about `xTicks` of them, spread evenly. */
  protected readonly xLabels = computed(() => {
    const ls = this.labels() ?? [];
    const fmt = this.xFormat();
    const xt = this.xTicks();
    const [s, e] = this.domain();
    const last = Math.min(e, ls.length - 1);
    let idxs: number[];
    if (xt && xt > 1 && last - s + 1 > xt) {
      const step = (last - s) / (xt - 1);
      idxs = [...new Set(Array.from({ length: xt }, (_, k) => s + Math.round(k * step)))];
    } else idxs = Array.from({ length: Math.max(0, last - s + 1) }, (_, k) => s + k);
    const { left, right } = this.geo();
    idxs = idxs.filter((i) => i >= 0 && i < ls.length);
    // A bar's label stays in its band (UIStruct's bound), widened by the
    // bands whose labels xTicks leaves out: cut, with an ellipsis.
    const apart = idxs.slice(1).reduce((m, v, k) => Math.min(m, v - idxs[k]), Infinity);
    const room = this.isBand() ? this.bandSlot() * (Number.isFinite(apart) ? apart : 1) : Infinity;
    const all = idxs.map((i) => {
      let text = fmt ? fmt(ls[i], i) : ls[i];
      const fits = Math.floor((room - 4) / SANS);
      if (text.length > fits && fits > 1) text = text.slice(0, fits - 1) + '…';
      const x = this.xOf(i);
      const width = text.length * SANS;
      const anchor: 'start' | 'middle' | 'end' = this.isBand()
        ? 'middle'
        : x - width / 2 < left - PAD_INLINE
          ? 'start'
          : x + width / 2 > right + PAD_INLINE
            ? 'end'
            : 'middle';
      const from = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
      return { i, text, x, anchor, from, to: from + width };
    });
    // Labels never run into one another (uneven `times` bring them close):
    // one that would is left out, the last one kept over its neighbour.
    const shown: typeof all = [];
    for (const l of all) {
      const prev = shown[shown.length - 1];
      if (!prev || l.from >= prev.to + 4 - 0.01) shown.push(l);
      else if (l === all[all.length - 1] && shown.length > 1) shown[shown.length - 1] = l;
    }
    return shown;
  });

  protected readonly annotationLines = computed(() => {
    const [s, e] = this.domain();
    const { w } = this.geo();
    let free = -Infinity;
    return (this.annotations() ?? [])
      .filter((a) => a.index >= s && a.index <= e)
      .sort((a, b) => a.index - b.index)
      .map((a) => {
        const x = Math.round(this.xOf(a.index)) + 0.5;
        const label = a.label ?? '';
        const width = label.length * SANS;
        const end = x + 6 + width > w;
        const start = end ? x - 6 - width : x + 6;
        // Words over the last one's are left to the tooltip.
        const words = label && start >= free && start >= 0 ? label : '';
        if (words) free = start + width + 12;
        const status = a.status ?? 'note';
        return {
          x,
          index: a.index,
          label,
          words,
          end,
          status,
          cls:
            `naif-chart__annotation naif-chart__annotation--${status}` +
            ((a.dashed ?? true) ? '' : ' naif-chart__annotation--solid'),
        };
      });
  });

  // ── the reading ──
  protected readonly crossX = computed<number | null>(() => {
    const i = this.dispIdx();
    return i == null ? null : Math.round(this.xOf(i)) + 0.5;
  });

  /** The label of index i, or how long ago it came while live. */
  private metaOf(i: number): string {
    if (this.live()) {
      const ago = Math.round(((this.nx() - 1 - i) * this.interval()) / 1000);
      const fmt = this.agoFormat();
      if (fmt) return fmt(ago);
      return ago <= 0
        ? (this.nowLabel() ?? this.text.now)
        : this.text.ago(this.numbers.format(ago));
    }
    const l = this.labels() ?? [];
    if (i < 0 || i >= l.length) return '';
    const fmt = this.xFormat();
    return fmt ? fmt(l[i], i) : l[i];
  }

  private gap(): string {
    return this.gapText() ?? this.text.noValue;
  }

  /** Each series' reading at i (several series): its value, a band as "avg (min–max)". */
  private rowsAt(i: number): { label: string; value: string; after: string }[] {
    const drawn = this.drawn();
    const rows = drawn.map((x, si) => {
      const li = i - x.offset;
      const raw = li >= 0 && li < x.data.length ? x.data[li] : null;
      const lo = x.lower?.[li];
      const hi = x.upper?.[li];
      const band = isVal(raw) && isVal(lo) && isVal(hi) ? ` (${this.fmt(lo)}–${this.fmt(hi)})` : '';
      return {
        label: x.label || this.text.seriesName(String(si + 1)),
        value: isVal(raw) ? this.fmt(raw) + band : this.gap(),
        after: '',
      };
    });
    if (this.isStacked()) {
      let total = 0;
      let any = false;
      for (const x of drawn) {
        const v = x.data[i - x.offset];
        if (isVal(v)) {
          total += v;
          any = true;
        }
      }
      if (any) rows.push({ label: this.text.total, value: this.fmt(total), after: '' });
    }
    return rows;
  }

  /** One series' value at i, its change from the point before, or the gap's words. */
  private valueAt(i: number): { value: string; delta: string } | null {
    const d = this.data() ?? [];
    if (i < 0 || i >= d.length) return null;
    const v = d[i];
    if (!isVal(v)) return { value: this.gap(), delta: '' };
    const prev = i > 0 ? d[i - 1] : null;
    let delta = '';
    if (isVal(prev)) {
      const change = v - prev;
      const sign = change > 0 ? '+' : change < 0 ? '−' : '±';
      delta = sign + this.fmt(Math.abs(change));
    }
    return { value: this.fmt(v), delta };
  }

  protected readonly tip = computed(() => {
    const i = this.dispIdx();
    const x = this.crossX();
    if (i == null || x == null) return null;
    const { w } = this.geo();
    const meta = this.metaOf(i);
    const note = this.annotationLines().find((a) => a.index === i && a.label)?.label ?? '';
    let rows: { label: string; value: string; after: string }[];
    if (this.isMulti()) rows = this.rowsAt(i);
    else {
      const at = this.valueAt(i);
      if (!at) return null;
      rows = [{ label: '', value: at.value, after: at.delta }];
    }
    // Beside the line, on the side with room; never off the drawing.
    const right = x > w / 2;
    return {
      meta,
      note,
      rows,
      left: right ? null : x + 8,
      right: right ? w - x + 8 : null,
    };
  });

  /** What a screen reader hears at the index read. */
  protected readonly said = computed(() => {
    const i = this.dispIdx();
    if (i == null) return '';
    const meta = this.metaOf(i) || this.text.pointName(String(i + 1));
    if (this.isMulti())
      return `${meta}: ${this.rowsAt(i)
        .map((r) => `${r.label} ${r.value}`)
        .join(', ')}`;
    const at = this.valueAt(i);
    // An empty gapText leaves a gap without words: the point's name alone.
    return at?.value ? `${meta}: ${at.value}` : meta;
  });

  /** The drawing's name: `ariaLabel`, then the summary. */
  protected readonly summary = computed(() => {
    const custom = this.summaryFormat();
    let sentence: string;
    if (this.isMulti()) {
      const series = this.drawn().map((s, i) => {
        const reals = s.data.filter(isVal);
        return {
          label: s.label || this.text.seriesName(String(i + 1)),
          latest: reals.length ? this.fmt(reals[reals.length - 1]) : this.gap(),
        };
      });
      sentence = custom
        ? custom({ count: series.length, series })
        : this.text.chartSeries(
            this.numbers.format(series.length),
            series.map((p) => this.text.latest(p.label, p.latest)),
          );
    } else {
      const d = this.data() ?? [];
      const reals = d.filter(isVal);
      if (!reals.length) sentence = this.emptyText() ?? this.text.chartEmpty;
      else {
        const info: NaifChartSummaryInfo = {
          count: d.length,
          min: this.fmt(Math.min(...reals)),
          max: this.fmt(Math.max(...reals)),
          latest: this.fmt(reals[reals.length - 1]),
        };
        sentence = custom
          ? custom(info)
          : this.text.chartPoints(
              this.numbers.format(info.count),
              info.min!,
              info.max!,
              info.latest!,
            );
      }
    }
    return [this.ariaLabel().trim(), sentence].filter(Boolean).join('. ');
  });

  // ── the selection ──
  protected readonly brushRect = computed(() => {
    const d = this.brushDrag();
    if (!d) return null;
    const x1 = this.xOf(Math.min(d.a, d.b));
    const x2 = this.xOf(Math.max(d.a, d.b));
    return { x: Math.round(x1) + 0.5, w: Math.max(1, Math.round(x2 - x1)) };
  });

  /** Zooms back out to the whole data (and says so in `brushChange`). */
  resetZoom(): void {
    this.brushDrag.set(null);
    if (this.viewRange() !== null) {
      this.viewRange.set(null);
      this.brushChange.emit(null);
    }
  }

  private setHover(i: number | null): void {
    if (i === this.hoverIdx()) return;
    this.hoverIdx.set(i);
    this.hoverIndex.emit(i);
  }

  protected onLeave(): void {
    this.setHover(null);
  }

  /** ← → Home End read the points; Esc lets go of the selection, the zoom, then the reading. */
  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.brushDrag()) this.brushDrag.set(null);
      else if (this.zoomed()) this.resetZoom();
      else this.setHover(null);
      return;
    }
    if (!this.interactive()) return;
    const [s, e] = this.domain();
    const cur = this.hoverIdx();
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = cur == null ? s : Math.min(e, cur + 1);
        break;
      case 'ArrowLeft':
        next = cur == null ? e : Math.max(s, cur - 1);
        break;
      case 'Home':
        next = s;
        break;
      case 'End':
        next = e;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.setHover(next);
  }

  /** The index under the pointer, inside the window. */
  private idxAt(event: PointerEvent): number | null {
    const el = this.figure()?.nativeElement;
    if (!el || this.isEmpty()) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return null;
    const [s, e] = this.domain();
    const px = ((event.clientX - rect.left) / rect.width) * this.geo().w;
    let best = s;
    let bestDist = Infinity;
    for (let i = s; i <= e; i++) {
      const d = Math.abs(this.xOf(i) - px);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  protected onDown(event: PointerEvent): void {
    if (!this.brushOn() || this.isEmpty()) return;
    const i = this.idxAt(event);
    if (i == null) return;
    (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
    this.brushDrag.set({ a: i, b: i });
    this.setHover(null);
    event.preventDefault();
    (event.currentTarget as HTMLElement | null)?.focus?.({ preventScroll: true });
  }

  protected onMove(event: PointerEvent): void {
    const drag = this.brushDrag();
    if (drag) {
      const i = this.idxAt(event);
      if (i != null && i !== drag.b) this.brushDrag.set({ a: drag.a, b: i });
      return;
    }
    if (!this.interactive()) return;
    const i = this.idxAt(event);
    if (i != null) this.setHover(i);
  }

  protected onUp(): void {
    const d = this.brushDrag();
    if (!d) return;
    this.brushDrag.set(null);
    const lo = Math.min(d.a, d.b);
    const hi = Math.max(d.a, d.b);
    if (hi - lo < 1) return; // a click, not a selection
    if (this.zoom()) this.viewRange.set([lo, hi]);
    this.brushChange.emit([lo, hi]);
  }

  protected onDblClick(): void {
    if (this.brushOn()) this.resetZoom();
  }

  // ── export ──
  /**
   * The drawing as a standalone SVG string: the theme's colours and type
   * resolved to literals, the sheet's tone behind it, the axis and x labels
   * in it. Empty before it is drawn (and on the server).
   */
  toSVG(): string {
    const svg = this.svgRef()?.nativeElement;
    if (!svg || typeof getComputedStyle === 'undefined') return '';
    const NS = 'http://www.w3.org/2000/svg';
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', NS);
    clone.removeAttribute('class');
    clone.removeAttribute('aria-hidden');
    clone.removeAttribute('focusable');
    const props = [
      'stroke',
      'fill',
      'stroke-width',
      'stroke-dasharray',
      'stroke-linejoin',
      'font-family',
      'font-size',
      'font-weight',
    ];
    const src = Array.from(svg.querySelectorAll<SVGElement>('*'));
    const dst = Array.from(clone.querySelectorAll<SVGElement>('*'));
    src.forEach((el, i) => {
      const cs = getComputedStyle(el);
      for (const p of props) {
        const v = cs.getPropertyValue(p);
        if (v) dst[i].setAttribute(p, v);
      }
      dst[i].removeAttribute('class');
    });
    const paper = getComputedStyle(svg).getPropertyValue('--nf-surface-sheet').trim();
    if (paper) {
      const { w, h } = this.geo();
      const rect = svg.ownerDocument.createElementNS(NS, 'rect');
      rect.setAttribute('width', String(w));
      rect.setAttribute('height', String(h));
      rect.setAttribute('fill', paper);
      clone.insertBefore(rect, clone.firstChild);
    }
    return new XMLSerializer().serializeToString(clone);
  }

  /** The drawing as a PNG data URL, at `scale` times its size (2 by default). */
  toPNG(scale = 2): Promise<string> {
    const s = this.toSVG();
    const { w, h } = this.geo();
    return new Promise((resolve, reject) => {
      if (!s) {
        reject(new Error('naif-chart: not drawn yet'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('naif-chart: no 2d canvas'));
          return;
        }
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('naif-chart: the SVG could not be drawn'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    });
  }
}
