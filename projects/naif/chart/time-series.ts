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
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifProblem, NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifButton } from '@akcelik/naif/button';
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
  NaifChartStatus,
  NaifChartRange,
  NaifTimedSeries,
  NaifChartTime,
  NaifTimeSeriesType,
  NaifChartUnit,
  naifChartAxis,
  naifChartLogAxis,
  naifChartZoomBucket,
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
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** A point as drawn: the value (the running total when stacked) and where its column starts. */
interface Drawn {
  t: number;
  v: number;
  lo: number;
}

/** The value axis in either form: its floor and top, its lines with their units. */
interface YScale {
  log: boolean;
  min: number;
  max: number;
  ticks: { value: number; label: string; unit: string }[];
}

/** A column, or the part of one past the guardrail. */
interface Bar {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cls: string;
}

/** To a tenth of a pixel. */
function tenth(v: number): number {
  return Math.round(v * 10) / 10;
}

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
 *   <naif-time-series title="CPU and memory" context="DC2.TnD.CL.01"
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
 *   with `guardrailStatus="critical"`); each breach carries its peak value in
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
  imports: [NaifButton, NaifChartFrame, NaifSegmented, NaifEmptyState],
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
    @if (isZoomed()) {
      <button naif-button naifChartBand variant="flat" size="sm" (click)="zoomOut()">
        {{ text.resetZoom }}
      </button>
    }
    @if (rangeOptions().length > 1) {
      <naif-segmented
        naifChartBand
        class="naif-time-series__range"
        [ariaLabel]="text.range"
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
        (pointerdown)="onDown($event)"
        (pointermove)="onPointer($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onCancel()"
        (pointerleave)="onLeave()"
        (dblclick)="onDouble()"
        (keydown)="onKeydown($event)"
        (blur)="onBlur()"
      >
        <svg
          class="naif-time-series__svg"
          aria-hidden="true"
          focusable="false"
          [attr.viewBox]="'0 0 ' + g.w + ' ' + g.h"
        >
          @if (drawn()) {
            @for (b of bands(); track b.key) {
              <path class="naif-time-series__band" [attr.d]="b.d" />
            }
            @if (brushRect(); as r) {
              <rect
                class="naif-time-series__brush"
                [attr.x]="r.x"
                [attr.y]="g.top"
                [attr.width]="r.w"
                [attr.height]="g.bottom - g.top"
              />
              @for (x of [r.x, r.x + r.w]; track $index) {
                <line
                  class="naif-time-series__brush-edge"
                  [attr.x1]="x"
                  [attr.x2]="x"
                  [attr.y1]="g.top"
                  [attr.y2]="g.bottom"
                />
              }
            }
          }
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
          @if (showsNow()) {
            <text class="naif-chart__now" text-anchor="end" [attr.x]="g.right" [attr.y]="g.h - 8">
              {{ text.now }}
            </text>
          }
          @if (drawn()) {
            <!-- Columns under the guardrail and the events: those lines cross them. -->
            @for (b of bars(); track b.key) {
              <rect
                [attr.class]="b.cls"
                [attr.x]="b.x"
                [attr.y]="b.y"
                [attr.width]="b.w"
                [attr.height]="b.h"
              />
            }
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
                [attr.class]="'naif-time-series__event naif-time-series__event--' + e.cls"
                [attr.x1]="e.x"
                [attr.x2]="e.x"
                [attr.y1]="g.top - 6"
                [attr.y2]="g.bottom"
              />
              <text
                [attr.class]="
                  'naif-time-series__event-label naif-time-series__event-label--' + e.cls
                "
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
            <naif-empty-state
              [titleLevel]="null"
              class="naif-chart__state"
              variant="error"
              [noun]="'points'"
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
      }
      <div class="naif-chart__sr" aria-live="polite">{{ said() }}</div>
    </div>
  </naif-chart-frame>`,
  host: {
    class: 'naif-time-series',
    // `title` is the band's heading, never the native tooltip (K-13).
    '[attr.title]': 'null',
    '[class.naif-time-series--brush]': 'brushing()',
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
      .naif-time-series__line--accent {
        stroke: var(--nf-accent);
      }
      .naif-time-series__line--success {
        stroke: var(--nf-status-ok);
      }
      .naif-time-series__line--warning {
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

      /* Columns (K-57): the ranking bar's ink for the first series (§20),
         three more tones for the others; the part past the guardrail in
         the status colour, as a line's; stale ones empty and dashed. */
      .naif-time-series__bar {
        shape-rendering: crispEdges;
      }
      .naif-time-series__bar--1 {
        fill: var(--nf-text-secondary);
      }
      .naif-time-series__bar--2 {
        fill: var(--nf-line-control);
      }
      .naif-time-series__bar--3 {
        fill: var(--nf-text-tertiary);
      }
      .naif-time-series__bar--4 {
        fill: var(--nf-text-primary);
      }
      .naif-time-series__bar--accent {
        fill: var(--nf-accent);
      }
      .naif-time-series__bar--success {
        fill: var(--nf-status-ok);
      }
      .naif-time-series__bar--warning {
        fill: var(--nf-status-watch);
      }
      .naif-time-series__bar--critical {
        fill: var(--nf-status-critical);
      }
      /* Stale: grey and dashed, never healthy (spec §9) — an empty column. */
      .naif-time-series__bar--stale {
        fill: none;
        stroke: var(--nf-text-tertiary);
        stroke-width: 1;
        stroke-dasharray: 2 2;
        vector-effect: non-scaling-stroke;
      }
      /* A stacked line's share: every other band in the band strip's tone,
         flat — no gradient (§2). */
      .naif-time-series__band {
        fill: var(--nf-surface-band);
      }
      /* The stretch being selected: interaction, so the soft accent plate,
         its two ends in the accent itself (the plate alone is too faint to
         tell a state by, WCAG 1.4.11). */
      .naif-time-series__brush {
        fill: var(--nf-fill-accent-plate);
      }
      .naif-time-series__brush-edge {
        stroke: var(--nf-accent);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
        shape-rendering: crispEdges;
      }
      /* A drag selects: the page still scrolls up and down under a finger. */
      .naif-time-series--brush .naif-time-series__plot {
        touch-action: pan-y;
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
      /* An amber event; a note — no state — dashed, in the secondary ink. */
      .naif-time-series__event--accent {
        stroke: var(--nf-accent);
      }
      .naif-time-series__event-label--accent {
        fill: var(--nf-accent);
      }
      .naif-time-series__event--success {
        stroke: var(--nf-status-ok);
      }
      .naif-time-series__event-label--success {
        fill: var(--nf-status-ok);
      }
      .naif-time-series__event--warning {
        stroke: var(--nf-status-watch);
      }
      .naif-time-series__event-label--warning {
        fill: var(--nf-status-watch);
      }
      .naif-time-series__event--note {
        stroke: var(--nf-text-secondary);
        stroke-dasharray: 2 3;
        shape-rendering: auto;
      }
      .naif-time-series__event-label--note {
        fill: var(--nf-text-secondary);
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
      .naif-time-series__label--accent,
      .naif-time-series__peak--accent {
        fill: var(--nf-accent);
      }
      .naif-time-series__label--success,
      .naif-time-series__peak--success {
        fill: var(--nf-status-ok);
      }
      .naif-time-series__label--warning,
      .naif-time-series__peak--warning {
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
        .naif-time-series__line--warning,
        .naif-time-series__line--critical {
          stroke: Highlight;
        }
        .naif-time-series__line--stale {
          stroke: GrayText;
        }
        .naif-time-series__bar {
          fill: CanvasText;
        }
        .naif-time-series__bar--warning,
        .naif-time-series__bar--critical {
          fill: Highlight;
        }
        .naif-time-series__bar--stale {
          fill: none;
          stroke: GrayText;
        }
        .naif-time-series__band {
          fill: Canvas;
        }
        .naif-time-series__brush {
          fill: Canvas;
        }
        .naif-time-series__brush-edge {
          stroke: Highlight;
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
  private static next = 0;
  protected readonly text = inject(NAIF_CHART_TEXT);
  private readonly format = new ChartFormat(inject(LOCALE_ID));
  private readonly doc = inject(DOCUMENT);

  // ── what is drawn ──
  /** The band's name for what is drawn ("CPU and memory"); also the summary's subject. */
  readonly title = input('');
  /** The heading level of `title`. */
  readonly level = input<NaifHeadingLevel>(3);
  /** Whose data it is, mono after the heading ("DC2.TnD.CL.01"); the band adds "· last 24 h". */
  readonly context = input('');
  /** The series, raw — at most four (spec §20); the chart samples them. */
  readonly series = input<readonly NaifTimedSeries[]>([]);
  /** Percentages on 0–100, or bytes on a 1024-based axis from 0. */
  readonly unit = input<NaifChartUnit>('percent');
  /** The guardrail's value, in the series' unit: policy data from the API (spec §9). */
  readonly guardrail = input<number | null>(null);
  /** Past a `critical` guardrail the breach is red, past a `warning` one amber. */
  readonly guardrailStatus = input<NaifChartStatus>('warning');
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
  /** The frame is not drawn: the chart stands in a sheet of its own. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** Data is on its way (spec §19). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Two-way: `[(scrub)]`, the moment being read (ms), or null. */
  readonly scrub = model<number | null>(null);
  /** Two-way: `[(table)]`, the data shown as a table. */
  readonly table = model(false);
  // ── UIStruct's general chart (K-57) ──
  /** Lines, or a column for each sampling bucket (UIStruct `type`; `area` is not drawn, K-56). */
  readonly type = input<NaifTimeSeriesType>('line');
  /** Each series stands on the one below: lines at running totals over quiet bands, columns piled. */
  readonly stacked = input(false, { transform: booleanAttribute });
  /** `log` for counts, durations and rates that span decades; percent and bytes stay linear from 0 (§20). */
  readonly scale = input<'linear' | 'log'>('linear');
  /** A drag — or Shift + ← → — selects a stretch of time; `(brushChange)` gives it. */
  readonly brush = input(false, { transform: booleanAttribute });
  /** The selection zooms in (implies `brush`); Esc, a double click or "Reset zoom" zooms out. */
  readonly zoom = input(false, { transform: booleanAttribute });
  /** Two-way: `[(zoomed)]`, the window zoomed into (ms, from and to), or null for the whole range. */
  readonly zoomed = model<readonly [number, number] | null>(null);
  /** The selected stretch's first and last moments (ms), or null when it is cleared. */
  readonly brushChange = output<readonly [number, number] | null>();

  private readonly plotRef = viewChild<ElementRef<HTMLElement>>('plot');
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

  /** The drawing's measured width; 640 until a layout has measured it. */
  private readonly width = signal(640);
  /** What the keyboard last read, said politely. */
  protected readonly said = signal('');

  protected readonly rowId = (r: ChartTableRow) => r.id;
  protected readonly rowStatus = (r: ChartTableRow) => (r.stale ? 'muted' : null);

  constructor() {
    // Said once a chart, as naif-chart and naif-donut say theirs (K-73).
    if (typeof ngDevMode !== 'undefined' && ngDevMode) {
      const id = NaifTimeSeries.next++;
      effect(() => {
        const n = this.series().length;
        if (n > MAX_SERIES)
          naifWarn(
            'naif-time-series',
            `At most four series share one chart (spec §20); ${n} given, the first ` +
              'four are drawn. Use naif-small-multiples.',
            `too-many-series-${id}`,
          );
      });
    }
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        if (this.scale() === 'log' && !this.log())
          naifWarn(
            'naif-time-series',
            `A ${this.unit()} axis is linear from 0 (spec §20); scale="log" is for counts, durations and rates.`,
            'log-axis',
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
  /** The window drawn: the range, or the stretch zoomed into, inside it (K-57). */
  private readonly view = computed<readonly [number, number]>(() => {
    const from = this.from();
    const to = this.to();
    const z = this.zoomed();
    if (!z) return [from, to];
    const a = Math.max(from, Math.min(z[0], z[1]));
    const b = Math.min(to, Math.max(z[0], z[1]));
    return b - a >= MINUTE ? [a, b] : [from, to];
  });
  protected readonly isZoomed = computed(() => {
    const [a, b] = this.view();
    return a !== this.from() || b !== this.to();
  });
  /** The right end is "now" unless a zoomed window ends earlier. */
  protected readonly showsNow = computed(() => this.view()[1] === this.to());
  /** The sampling step: the range's (§20), or a zoomed window's finer one. */
  private readonly bucket = computed(() => {
    const [a, b] = this.view();
    return this.isZoomed() ? naifChartZoomBucket(b - a) : this.spec().bucket;
  });
  /** Times are written with their day once the window holds more than two. */
  private readonly long = computed(() => this.view()[1] - this.view()[0] > 2 * DAY);
  /** The keyboard's reading says the day when the window holds more than one. */
  private readonly saysDay = computed(
    () => this.long() || this.format.spansDays(this.view()[0], this.view()[1]),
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
    chartLines(this.shown(), this.samples(), this.view()[0], this.view()[1], this.bucket()),
  );
  private readonly rawInterval = computed(() => {
    const given = this.interval();
    return given && given > 0 ? given : naifChartInterval(this.samples());
  });
  /** Each series' own collection interval. */
  private readonly paces = computed(() => {
    const given = this.interval();
    return this.lines().map((l) => (given && given > 0 ? given : naifChartInterval([l.samples])));
  });
  /**
   * How far apart two buckets of each series may be and still be one line:
   * each series at its own pace, so a 15-minute series beside a 1-minute one
   * is not cut into dashes (UIStruct FR-CHART-08: a gap must mean a gap).
   */
  private readonly joins = computed(() =>
    this.paces().map((iv) => naifChartJoin(this.bucket(), iv)),
  );
  /** How long each series' column lasts: a bucket, or its own interval when that is longer. */
  private readonly widths = computed(() => this.paces().map((iv) => Math.max(this.bucket(), iv)));
  /** Columns are read at their middle: half the narrowest one's time. */
  private readonly half = computed(() => {
    const w = this.widths();
    return this.type() === 'bar' && w.length ? Math.min(...w) / 2 : 0;
  });
  /** The buckets hold several samples: what is drawn is thinned. */
  private readonly sampled = computed(() => {
    const iv = this.rawInterval();
    return iv > 0
      ? this.bucket() > iv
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

  /**
   * Each series as drawn, in its runs (gaps break them): the bucket's drawn
   * value — or, stacked, the running total of the means (K-57: peaks at
   * different moments add up to a total that never was). A moment missing
   * below breaks the stack above it; `lo` is where a column starts.
   */
  private readonly runs = computed<Drawn[][][]>(() => {
    const thr = this.threshold();
    const joins = this.joins();
    const lines = this.lines();
    if (!this.stacked())
      return lines.map((l, i) =>
        naifChartRuns(
          l.buckets.map((b) => ({ t: b.t, v: naifChartDrawn(b, thr), lo: 0 })),
          joins[i],
        ),
      );
    let below: Map<number, number> | null = null;
    return lines.map((l, i) => {
      const under: Map<number, number> | null = below;
      const next = new Map<number, number>();
      const points: Drawn[] = [];
      for (const b of l.buckets) {
        const lo = under ? under.get(b.t) : 0;
        if (lo === undefined) continue;
        next.set(b.t, lo + b.avg);
        points.push({ t: b.t, v: lo + b.avg, lo });
      }
      below = next;
      return naifChartRuns(points, joins[i]);
    });
  });

  // ── geometry ──
  /** Log only where §20 lets the axis leave 0: counts, durations, rates. */
  private readonly log = computed(
    () => this.scale() === 'log' && this.unit() !== 'percent' && this.unit() !== 'bytes',
  );

  private readonly yScale = computed<YScale>(() => {
    const thr = this.threshold();
    let top = thr ?? 0;
    let low = thr !== null && thr > 0 ? thr : Infinity;
    // Unstacked, the tooltip reads each bucket's maximum: the axis holds it.
    if (!this.stacked())
      for (const l of this.lines()) for (const b of l.buckets) if (b.max > top) top = b.max;
    for (const runs of this.runs())
      for (const run of runs)
        for (const p of run) {
          if (p.v > top) top = p.v;
          if (p.v > 0 && p.v < low) low = p.v;
        }
    const unit = this.unit();
    if (this.log() && unit !== 'percent' && unit !== 'bytes') {
      const axis = naifChartLogAxis(low, top, unit, this.format.locale);
      return { log: true, min: axis.min, max: axis.max, ticks: axis.ticks };
    }
    const axis = naifChartAxis(top, unit, this.format.locale);
    const last = axis.ticks.length - 1;
    return {
      log: false,
      min: 0,
      max: axis.max,
      ticks: axis.ticks.map((t, i) => ({
        ...t,
        unit: i === last ? naifChartUnitText(axis.unit) : '',
      })),
    };
  });

  protected readonly geo = computed(() => {
    const w = Math.max(this.width(), 160);
    const h = Math.max(this.height(), 120);
    const scale = this.yScale();
    // The unit's letters, not the space before it: the room the axis has always had.
    const widest = Math.max(
      ...scale.ticks.map((t) => (t.label.length + t.unit.trim().length) * SANS),
    );
    // 16 px from the sheet's edge to the axis words, 8 more to the plot.
    const left = Math.max(40, Math.ceil(widest) + 24);
    const labels = this.labelTexts();
    const longest = Math.max(0, ...labels.map((l) => (l.text.length + l.unit.length) * SANS));
    const right = w - Math.max(16, Math.ceil(longest) + 26);
    const top = TOP;
    const bottom = h - BOTTOM;
    const [from, to] = this.view();
    const x = naifChartLinear([from, to], [left, right]);
    const lo = scale.log ? Math.log10(scale.min) : 0;
    const hi = scale.log ? Math.log10(scale.max) : scale.max;
    const y = naifChartLinear([lo, hi], [bottom, top]);
    return { w, h, left, right, top, bottom, x, y, lo, hi };
  });

  /** A value in the axis's own space: itself, or its logarithm on a log axis. */
  private toAxis(v: number): number {
    const s = this.yScale();
    return s.log ? Math.log10(Math.max(v, s.min)) : v;
  }

  /** A value back from the axis's space. */
  private fromAxis(v: number): number {
    return this.yScale().log ? Math.pow(10, v) : v;
  }

  /** A value in the axis's space on the drawing: inside the axis, whatever it is. */
  private yOf(v: number): number {
    const g = this.geo();
    return g.y(Math.min(Math.max(v, g.lo), g.hi));
  }

  /** A value as given, on the drawing. */
  private yAt(v: number): number {
    return this.yOf(this.toAxis(v));
  }

  protected readonly yTicks = computed(() => {
    const scale = this.yScale();
    // With no bytes to scale there are no values to write; the base stays.
    const quiet = this.unit() !== 'percent' && !this.hasData();
    return scale.ticks
      .filter((t) => !quiet || t.value === scale.min)
      .map((t) => ({
        key: t.value,
        y: Math.round(this.yAt(t.value)) + 0.5,
        base: t.value === scale.min,
        text: quiet ? '' : t.label,
        unit: quiet ? '' : t.unit,
      }));
  });

  protected readonly xTicks = computed(() => {
    const g = this.geo();
    const long = this.long();
    const [from, to] = this.view();
    const now = this.showsNow();
    return naifChartTimeTicks(from, to, g.right - g.left)
      .map((t) => ({ key: t, x: g.x(t), text: this.format.tick(t, long) }))
      .filter((t) => {
        const half = (t.text.length * MONO) / 2;
        return t.x - half >= g.left - 8 && (now ? t.x < g.right - 44 : t.x + half <= g.right + 8);
      });
  });

  protected readonly guard = computed(() => {
    const thr = this.threshold();
    if (thr === null) return null;
    return {
      y: Math.round(this.yAt(thr)) + 0.5,
      text: this.text.guardrail(this.limitText(thr)),
    };
  });

  private limitText(v: number): string {
    return this.format.limit(v, this.unit());
  }

  private readonly eventsIn = computed(() => {
    const [from, to] = this.view();
    return this.events()
      .map((e) => ({ t: naifChartTime(e.t), label: e.label, status: e.status ?? 'critical' }))
      .filter((e) => Number.isFinite(e.t) && e.t >= from && e.t <= to)
      .sort((a, b) => a.t - b.t);
  });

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
      out.push({ key: `${e.t}-${e.label}`, x, y: 0, text: words, unit: '', cls: e.status, end });
    }
    return out;
  });

  /** Each series cut into its runs and pieces (spec §20), in the axis's space. */
  private readonly pieces = computed(() => {
    const thr = this.threshold();
    const cut = thr === null ? null : this.toAxis(thr);
    const stale = this.stale();
    return this.runs().map((runs) =>
      runs.map((run) =>
        naifChartPieces(
          run.map((p) => ({ t: p.t, v: this.toAxis(p.v) })),
          cut,
          stale,
        ),
      ),
    );
  });

  protected readonly strokes = computed<Stroke[]>(() => {
    if (this.type() === 'bar') return [];
    const g = this.geo();
    const level = this.guardrailStatus();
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

  /** A stacked line's share: every other band filled, so neighbours differ (K-57). */
  protected readonly bands = computed(() => {
    if (!this.stacked() || this.type() === 'bar') return [];
    const g = this.geo();
    const out: { key: string; d: string }[] = [];
    this.runs().forEach((runs, i) => {
      if (i % 2) return;
      runs.forEach((run, r) => {
        if (run.length < 2) return;
        const top = run.map((p) => ({ x: g.x(p.t), y: this.yAt(p.v) }));
        const base = run.map((p) => ({ x: g.x(p.t), y: this.yAt(p.lo) })).reverse();
        out.push({ key: `${i}:${r}`, d: `${naifChartPath([...top, ...base])}Z` });
      });
    });
    return out;
  });

  /**
   * Columns (K-57): each bucket's, as wide as its time less a hair of the
   * sheet; side by side, or piled when stacked. The part past the guardrail
   * is cut off and drawn in the status colour, as a line's is (§20).
   */
  protected readonly bars = computed<Bar[]>(() => {
    if (this.type() !== 'bar') return [];
    const g = this.geo();
    const thr = this.threshold();
    const level = this.guardrailStatus();
    const stale = this.stale();
    const stacked = this.stacked();
    const widths = this.widths();
    const runs = this.runs();
    const n = runs.length;
    const out: Bar[] = [];
    runs.forEach((list, i) => {
      for (const p of list.flat()) {
        let a = g.x(p.t);
        let b = Math.min(g.x(p.t + widths[i]), g.right);
        if (!stacked && n > 1) {
          const w = (b - a) / n;
          a += i * w;
          b = a + w;
        }
        if (b - a >= 3) b -= 1;
        b = Math.max(b, a + 1);
        const top = this.yAt(p.v);
        let base = this.yAt(p.lo);
        if (stacked && i > 0 && base - top >= 3) base -= 1;
        const old = stale !== null && p.t > stale;
        const ink = old ? 'stale' : String(i + 1);
        const rect = (y0: number, y1: number, tone: string, k: string) => {
          if (y1 - y0 <= 0) return;
          out.push({
            key: `${i}:${p.t}${k}`,
            x: tenth(a),
            y: tenth(y0),
            w: tenth(b - a),
            h: tenth(y1 - y0),
            cls: `naif-time-series__bar naif-time-series__bar--${tone}`,
          });
        };
        if (!old && thr !== null && p.v > thr) {
          const cut = Math.max(top, Math.min(base, this.yAt(thr)));
          rect(top, cut, level, ':over');
          rect(cut, base, ink, '');
        } else rect(top, base, ink, '');
      }
    });
    return out;
  });

  /** The words at each series' right end: its name and latest value. */
  private readonly labelTexts = computed(() => {
    const thr = this.threshold();
    // Stale data has no current value: whatever the line ends on is as of
    // `staleFrom`, the last good poll — grey, never the guardrail's colour.
    const old = this.staleAt() !== null;
    const level = this.guardrailStatus();
    // Stacked, a series' own value says nothing of the guardrail: the total does.
    const stacked = this.stacked();
    return this.lines().map((l, i) => {
      const last = l.last;
      if (!last || last.v === null) return { text: l.name, unit: '', cls: `--${i + 1}`, v: null };
      const f = this.format.value(last.v, this.unit());
      const over = !old && !stacked && thr !== null && last.v > thr;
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
    const ends = this.runs().map((runs) => {
      const run = runs[runs.length - 1];
      const p = run?.[run.length - 1];
      return p ? this.yAt(p.v) : g.bottom;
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
   * Stacked, only the total's.
   */
  protected readonly peaks = computed<Mark[]>(() => {
    const g = this.geo();
    const level = this.guardrailStatus();
    const texts = this.labelTexts();
    const stacked = this.stacked();
    const widths = this.widths();
    const bars = this.type() === 'bar';
    const all = this.pieces();
    const found: { x: number; y: number; v: number; i: number }[] = [];
    all.forEach((runs, i) => {
      if (stacked && i !== all.length - 1) return;
      runs.forEach((pieces) =>
        pieces.forEach((p) => {
          if (!p.over || p.stale) return;
          let peak = p.points[0];
          for (const q of p.points) if (q.v > peak.v) peak = q;
          const t = bars ? peak.t + widths[i] / 2 : peak.t;
          found.push({ x: g.x(t), y: this.yOf(peak.v), v: this.fromAxis(peak.v), i });
        }),
      );
    });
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
    return Math.round(this.geo().x(this.positions()[i] + this.half())) + 0.5;
  });

  /**
   * Every series at one moment: the bucket's maximum (spec §20), and what it
   * means. Stacked, each series' mean and their total (K-57).
   */
  private readingAt(t: number) {
    const thr = this.threshold();
    const stale = this.stale();
    const old = stale !== null && t > stale;
    const above = this.text.aboveGuardrail;
    const stacked = this.stacked();
    const row = (name: string, v: number | null, judged: boolean) => {
      if (v === null)
        return {
          name,
          value: this.text.noValue,
          unit: '',
          note: '',
          said: `${name} ${this.text.noValue}`,
        };
      const f = this.format.value(v, this.unit());
      const over = judged && !old && thr !== null && v > thr;
      const note = old ? this.text.staleValue : over ? above : '';
      const unit = naifChartUnitText(f.unit);
      return {
        name,
        value: f.value,
        unit,
        note,
        said: `${name} ${f.value}${unit}${note ? ` ${note}` : ''}`,
      };
    };
    const found = this.lines().map((l) => l.byTime.get(t) ?? null);
    const rows = this.lines().map((l, i) => {
      const b = found[i];
      return row(l.name, b ? (stacked ? b.avg : b.max) : null, !stacked);
    });
    if (stacked && rows.length > 1) {
      const whole = found.every((b) => b !== null);
      rows.push(row(this.text.total, whole ? found.reduce((s, b) => s + b!.avg, 0) : null, true));
    }
    const bucket = this.bucket();
    const events = this.eventsIn()
      .filter((e) => e.t >= t && e.t < t + bucket)
      .map((e) => `${e.label} · ${this.format.moment(e.t, this.long())}`);
    return { rows, events };
  }

  /** The sampling step in words: the range's, or a zoomed window's. */
  private readonly stepText = computed(() =>
    this.isZoomed() ? this.text.step(this.bucket()) : this.text.buckets[this.range()],
  );

  protected readonly tip = computed(() => {
    const i = this.scrubIndex();
    if (i < 0 || !this.drawn()) return null;
    const t = this.positions()[i];
    const g = this.geo();
    const x = g.x(t + this.half());
    const long = this.long();
    const { rows, events } = this.readingAt(t);
    const right = x > (g.left + g.right) / 2;
    const step = this.stepText();
    return {
      time: this.format.moment(t, long),
      // The UTC beside it: its date only when the day differs from the local one.
      utc: this.text.utc(
        this.format.utc(t, long && this.format.tick(t, true) !== this.format.utcDay(t)),
      ),
      note: this.sampled() ? (this.stacked() ? this.text.meanOf(step) : this.text.maxOf(step)) : '',
      rows,
      events,
      left: right ? null : Math.round(x + 10),
      right: right ? Math.round(g.w - x + 10) : null,
    };
  });

  /** The zoomed window in words: "14:20–15:40". */
  private readonly windowText = computed(() => {
    const [a, b] = this.view();
    const long = this.long();
    return this.text.between(this.format.moment(a, long), this.format.moment(b, long));
  });

  /** The summary sentence (spec §20): what it shows, when the guardrail is crossed, what happened. */
  protected readonly label = computed(() => {
    const given = this.summary().trim();
    if (given) return given;
    const t = this.text;
    const long = this.long();
    const span = this.isZoomed() ? this.windowText() : t.rangeLong[this.range()];
    const words = [t.summary(this.title(), this.context(), span)];
    const stacked = this.stacked();
    if (stacked) words.push(t.stackedNote);
    if (this.yScale().log) words.push(t.logNote);
    const thr = this.threshold();
    if (thr !== null) {
      const g = this.limitText(thr);
      let any = false;
      const all = this.pieces();
      all.forEach((runs, i) => {
        if (stacked && i !== all.length - 1) return;
        const first = runs.flat().find((p) => p.over && !p.stale);
        if (!first) return;
        any = true;
        const name = stacked && all.length > 1 ? t.total : this.lines()[i].name;
        words.push(t.crosses(name, g, this.format.moment(first.points[0].t, long)));
      });
      if (!any) words.push(t.stays(g));
    }
    for (const e of this.eventsIn()) words.push(t.eventAt(e.label, this.format.moment(e.t, long)));
    const s = this.staleAt();
    if (s !== null) words.push(t.staleSince(this.format.moment(s, long)));
    words.push(t.keys);
    if (this.brushing()) words.push(t.brushKeys(this.zoom()));
    return words.join(' ');
  });

  protected readonly bandContext = computed(() => {
    const last = this.isZoomed()
      ? this.windowText()
      : this.text.last(this.text.ranges[this.range()]);
    return this.context() ? `${this.context()} · ${last}` : last;
  });

  protected readonly rangeOptions = computed<NaifSegmentedOption<string>[]>(() =>
    this.ranges().map((r) => ({ value: r, label: this.text.ranges[r] })),
  );

  protected readonly tableLabel = computed(() =>
    [this.title(), this.bandContext()].filter(Boolean).join(' · '),
  );

  protected readonly tableData = computed(() =>
    this.table()
      ? chartSeriesTable({
          lines: this.lines(),
          sampled: this.sampled(),
          unit: this.unit(),
          threshold: this.threshold(),
          status: this.guardrailStatus(),
          above: this.text.aboveGuardrail,
          staleFrom: this.stale(),
          events: this.events(),
          long: this.long(),
          format: this.format,
          text: this.text,
        })
      : { columns: [], rows: [] },
  );

  // ── selecting and zooming (K-57) ──
  protected readonly brushing = computed(() => this.brush() || this.zoom());
  /** The stretch being selected: where it began and where it is now (ms), or null. */
  protected readonly selection = signal<readonly [number, number] | null>(null);
  /** Where a drag began; null when none is under way. */
  private anchor: number | null = null;
  /** A selection was on screen when the drag began: a click clears it. */
  private hadSelection = false;

  protected readonly brushRect = computed(() => {
    const s = this.selection();
    if (!s) return null;
    const g = this.geo();
    const a = Math.min(s[0], s[1]);
    const b = Math.max(s[0], s[1]) + 2 * this.half();
    const x0 = Math.max(g.left, g.x(a));
    const x1 = Math.min(g.right, g.x(b));
    return { x: tenth(x0), w: tenth(Math.max(1, x1 - x0)) };
  });

  private ordered(s: readonly [number, number]): readonly [number, number] {
    return s[0] <= s[1] ? s : [s[1], s[0]];
  }

  /** A selection made: given out; zooming, the window becomes it. */
  private commit(s: readonly [number, number]): void {
    const range = this.ordered(s);
    this.brushChange.emit(range);
    if (!this.zoom()) {
      this.selection.set(range);
      return;
    }
    // The last bucket is taken whole.
    const end = range[1] + Math.max(this.bucket(), 2 * this.half());
    this.selection.set(null);
    this.scrub.set(null);
    this.zoomed.set([range[0], end]);
    this.said.set(this.text.zoomedTo(this.windowText()));
  }

  protected zoomOut(): void {
    if (!this.isZoomed()) return;
    this.zoomed.set(null);
    this.selection.set(null);
    this.scrub.set(null);
    this.said.set(this.text.zoomedOut);
  }

  // ── events ──
  protected setRange(value: string | null): void {
    if (!value || !(value in NAIF_CHART_RANGES)) return;
    this.range.set(value as NaifChartRange);
    this.scrub.set(null);
    this.zoomed.set(null);
    if (this.selection()) {
      this.selection.set(null);
      this.brushChange.emit(null);
    }
  }

  /** The moment under the pointer, at a bucket; null off the plot unless `clamp`. */
  private timeAt(event: PointerEvent, clamp: boolean): number | null {
    const el = this.plotRef()?.nativeElement;
    const positions = this.positions();
    if (!el || !positions.length || !this.drawn()) return null;
    const g = this.geo();
    const rect = el.getBoundingClientRect();
    let px = (event.clientX - rect.left) * (rect.width > 0 ? g.w / rect.width : 1);
    if (px < g.left || px > g.right) {
      if (!clamp) return null;
      px = Math.min(Math.max(px, g.left), g.right);
    }
    const [from, to] = this.view();
    const t = from + ((px - g.left) / (g.right - g.left)) * (to - from) - this.half();
    return positions[naifChartNearest(positions, t)];
  }

  protected onDown(event: PointerEvent): void {
    if (!this.brushing() || event.button !== 0) return;
    const t = this.timeAt(event, false);
    if (t === null) return;
    // The drag selects time, not the words on the drawing.
    event.preventDefault();
    const el = this.plotRef()!.nativeElement;
    el.focus({ preventScroll: true });
    try {
      el.setPointerCapture?.(event.pointerId);
    } catch {
      // A pointer that is not down (a synthetic event): the drag goes on uncaptured.
    }
    this.anchor = t;
    this.hadSelection = this.selection() !== null;
    this.selection.set(null);
  }

  protected onPointer(event: PointerEvent): void {
    const dragging = this.anchor !== null;
    const t = this.timeAt(event, dragging);
    this.scrub.set(t);
    if (dragging && t !== null && t !== this.anchor) this.selection.set([this.anchor!, t]);
  }

  protected onUp(event: PointerEvent): void {
    if (this.anchor === null) return;
    const el = this.plotRef()?.nativeElement;
    if (el?.hasPointerCapture?.(event.pointerId)) el.releasePointerCapture(event.pointerId);
    this.anchor = null;
    const s = this.selection();
    if (s) this.commit(s);
    else if (this.hadSelection) this.brushChange.emit(null);
  }

  protected onCancel(): void {
    if (this.anchor === null) return;
    this.anchor = null;
    this.selection.set(null);
    if (this.hadSelection) this.brushChange.emit(null);
  }

  protected onDouble(): void {
    this.zoomOut();
  }

  protected onLeave(): void {
    if (this.anchor !== null) return;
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
    const sel = this.selection();
    // Shift + ← →: the selection grows from where the reading stood.
    if (
      this.brushing() &&
      event.shiftKey &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      event.preventDefault();
      const from = at < 0 ? last : at;
      const anchor = sel ? sel[0] : positions[from];
      const i = event.key === 'ArrowLeft' ? Math.max(0, from - 1) : Math.min(last, from + 1);
      const t = positions[i];
      this.scrub.set(t);
      const next = [anchor, t] as const;
      this.selection.set(t === anchor ? null : next);
      if (!this.zoom()) this.brushChange.emit(t === anchor ? null : this.ordered(next));
      const [a, b] = this.ordered(next);
      const day = this.saysDay();
      this.said.set(this.text.selected(this.format.moment(a, day), this.format.moment(b, day)));
      return;
    }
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
      case 'Enter':
        if (!this.zoom() || !sel) return;
        event.preventDefault();
        this.commit(sel);
        return;
      case 'Escape':
        // One thing at a time: the selection, the reading, the zoom.
        if (sel) {
          this.selection.set(null);
          this.brushChange.emit(null);
        } else if (this.scrub() !== null) this.scrub.set(null);
        else if (this.isZoomed()) this.zoomOut();
        else return;
        event.preventDefault();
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
