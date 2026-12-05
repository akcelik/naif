import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { ChartFormat } from './chart-format';
import { NaifChartStatus, NaifChartUnit } from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';

/** The drawing's own box (spec §9): 240 × 40, stretched to the size given. */
const W = 240;
const H = 40;
/** The line keeps this far off the top and the bottom, so its stroke is whole. */
const INSET = 1.5;

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * A small trend line, inline with words or in a cell (UIStruct
 * `strct-sparkline`, decision K-56; spec §9).
 *
 *   <naif-sparkline [data]="cpu" unit="percent" [min]="0" [max]="100" [threshold]="70" />
 *   <naif-sparkline [data]="iops" area ariaLabel="IOPS" />
 *
 * A 240 × 40 drawing stretched to `width` × `height`; the line 1.25 px in
 * ink whatever its size. Colour is a state: `status` turns the line amber
 * or red, nothing else does. A threshold is a dashed `line-dashed` line, an
 * event (an index of `data`) a 1 px `status-critical` mark. `area` lays the
 * grid's tone under the line. A `null` is a gap: the line breaks, nothing
 * is made up. Stale data is the tertiary ink, dashed — never healthy.
 *
 * An image to assistive technology, named by `ariaLabel` and a sentence —
 * the latest, the lowest and the highest value — in the unit's words.
 */
@Component({
  selector: 'naif-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<svg
    class="naif-sparkline__svg"
    role="img"
    [attr.aria-label]="label()"
    [attr.viewBox]="viewBox"
    preserveAspectRatio="none"
    [style.width.px]="width()"
    [style.height.px]="height()"
  >
    @if (area()) {
      <path class="naif-sparkline__area" [attr.d]="geometry().area" />
    }
    @if (geometry().threshold !== null) {
      <line
        class="naif-sparkline__threshold"
        x1="0"
        [attr.x2]="w"
        [attr.y1]="geometry().threshold"
        [attr.y2]="geometry().threshold"
      />
    }
    @for (x of geometry().events; track $index) {
      <line class="naif-sparkline__event" [attr.x1]="x" [attr.x2]="x" y1="0" [attr.y2]="h" />
    }
    <path class="naif-sparkline__line" [attr.d]="geometry().line" />
  </svg>`,
  host: {
    class: 'naif-sparkline',
    '[class.naif-sparkline--accent]': "!stale() && status() === 'accent'",
    '[class.naif-sparkline--success]': "!stale() && status() === 'success'",
    '[class.naif-sparkline--warning]': "!stale() && status() === 'warning'",
    '[class.naif-sparkline--critical]': "!stale() && status() === 'critical'",
    '[class.naif-sparkline--stale]': 'stale()',
    '[class.naif-sparkline--fill]': 'width() === null',
  },
  styles: [
    `
      .naif-sparkline {
        display: inline-block;
        line-height: 0;
        vertical-align: middle;
      }
      .naif-sparkline__svg {
        display: block;
        overflow: visible;
      }
      /* No width: the container's. */
      .naif-sparkline--fill {
        display: block;
      }
      .naif-sparkline--fill .naif-sparkline__svg {
        width: 100%;
      }
      .naif-sparkline__line {
        fill: none;
        stroke: var(--nf-text-primary);
        stroke-width: 1.25;
        stroke-linejoin: round;
        vector-effect: non-scaling-stroke;
      }
      .naif-sparkline--accent .naif-sparkline__line {
        stroke: var(--nf-accent);
      }
      .naif-sparkline--success .naif-sparkline__line {
        stroke: var(--nf-status-ok);
      }
      .naif-sparkline--warning .naif-sparkline__line {
        stroke: var(--nf-status-watch);
      }
      .naif-sparkline--critical .naif-sparkline__line {
        stroke: var(--nf-status-critical);
      }
      /* Stale: grey and dashed, never healthy (spec §9). */
      .naif-sparkline--stale .naif-sparkline__line {
        stroke: var(--nf-text-tertiary);
        stroke-dasharray: 2 3;
      }
      .naif-sparkline__area {
        fill: var(--nf-line-divider);
        stroke: none;
      }
      .naif-sparkline__threshold {
        stroke: var(--nf-line-dashed);
        stroke-width: 1;
        stroke-dasharray: 2 3;
        vector-effect: non-scaling-stroke;
      }
      .naif-sparkline__event {
        stroke: var(--nf-status-critical);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }
      @media (forced-colors: active) {
        .naif-sparkline__svg {
          forced-color-adjust: none;
        }
        .naif-sparkline__line,
        .naif-sparkline__event {
          stroke: CanvasText;
        }
        .naif-sparkline--warning .naif-sparkline__line,
        .naif-sparkline--critical .naif-sparkline__line {
          stroke: Highlight;
        }
        .naif-sparkline--stale .naif-sparkline__line,
        .naif-sparkline__threshold {
          stroke: GrayText;
        }
        .naif-sparkline__area {
          fill: Canvas;
        }
      }
    `,
  ],
})
export class NaifSparkline {
  private readonly text = inject(NAIF_CHART_TEXT);
  private readonly format = new ChartFormat(inject(LOCALE_ID));
  protected readonly w = W;
  protected readonly h = H;
  protected readonly viewBox = `0 0 ${W} ${H}`;

  /** The values, oldest first; `null` is a gap. */
  readonly data = input.required<readonly (number | null)[]>();
  /** The line's colour once its value says so; none keeps the ink. */
  readonly status = input<NaifChartStatus | null>(null);
  /** The grid's tone under the line. */
  readonly area = input(false, { transform: booleanAttribute });
  /** Width in px; `null` fills the container's width (Naif's). */
  readonly width = input<number | null>(W);
  /** Height in px. */
  readonly height = input(H);
  /** What the line is ("CPU"), said before the values. */
  readonly ariaLabel = input('');
  /** How the values are written in the sentence: a percentage, bytes, a count… */
  readonly unit = input<NaifChartUnit>('count');
  /** The scale's ends; null: the data's (and the threshold's) own. A percentage reads 0–100. */
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  /** A threshold, policy data (§9): a dashed line across. */
  readonly threshold = input<number | null>(null);
  /** Moments to mark, as indexes of `data`: a 1 px critical line each. */
  readonly events = input<readonly number[]>([]);
  /** The values are old: the line grey and dashed. */
  readonly stale = input(false, { transform: booleanAttribute });

  /** The numbers, NaN and undefined read as gaps. */
  private readonly values = computed(() =>
    this.data().map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)),
  );
  private readonly known = computed(() => this.values().filter((v): v is number => v !== null));

  protected readonly geometry = computed(() => {
    const values = this.values();
    const known = this.known();
    const t = this.threshold();
    const limit = typeof t === 'number' && Number.isFinite(t) ? t : null;
    const ends = limit === null ? known : [...known, limit];
    const lo = this.min() ?? (ends.length ? Math.min(...ends) : 0);
    const hi = this.max() ?? (ends.length ? Math.max(...ends) : 1);
    const span = hi - lo || 1;
    const y = (v: number) => round(H - INSET - ((v - lo) / span) * (H - 2 * INSET));
    const step = values.length > 1 ? W / (values.length - 1) : 0;
    const x = (i: number) => round(i * step);

    // Runs of values between the gaps; a lone value is a short flat stroke.
    const runs: { x: number; y: number }[][] = [];
    let run: { x: number; y: number }[] = [];
    values.forEach((v, i) => {
      if (v === null) {
        if (run.length) runs.push(run);
        run = [];
      } else run.push({ x: x(i), y: y(v) });
    });
    if (run.length) runs.push(run);
    const line = runs
      .map((r) =>
        r.length === 1
          ? `M${values.length === 1 ? 0 : r[0].x},${r[0].y}H${values.length === 1 ? W : r[0].x + 1}`
          : `M${r[0].x},${r[0].y}` +
            r
              .slice(1)
              .map((p) => `L${p.x},${p.y}`)
              .join(''),
      )
      .join('');
    const area = runs
      .filter((r) => r.length > 1)
      .map(
        (r) =>
          `M${r[0].x},${H}` +
          r.map((p) => `L${p.x},${p.y}`).join('') +
          `L${r[r.length - 1].x},${H}Z`,
      )
      .join('');
    const events = this.events()
      .filter((i) => Number.isInteger(i) && i >= 0 && i < values.length)
      .map((i) => x(i));
    return { line, area, events, threshold: limit === null ? null : y(limit) };
  });

  protected readonly label = computed(() => {
    const known = this.known();
    const own = this.ariaLabel().trim();
    if (!known.length) return [own, this.text.noData].filter(Boolean).join('. ');
    const unit = this.unit();
    const said = (v: number) => this.format.said(v, unit);
    const latest = [...this.values()].reverse().find((v) => v !== null) as number;
    const sentence = this.text.sparkline(
      said(latest),
      said(Math.min(...known)),
      said(Math.max(...known)),
    );
    const words = [own, sentence];
    if (this.stale()) words.push(this.text.staleUnknown);
    return words.filter(Boolean).join('. ');
  });
}
