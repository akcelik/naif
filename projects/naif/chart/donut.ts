import { type NaifStatus, ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';

import { NAIF_CHART_INKS, naifChartInkAt, naifChartSlotPlace } from './chart-model';
import { NAIF_CHART_TEXT } from './chart-text';
import { NaifChartInk } from './legend';

/** One weighted slice of a donut. */
export interface NaifDonutSegment {
  value: number;
  /** Its name, in the key, the centre and the summary; "Slice 3" without one. */
  label?: string;
  /** A state's colour: a green "Running", a red "Failed". */
  status?: NaifStatus;
  /** With no status, which of the four inks; by default the next one in turn. */
  ink?: NaifChartInk;
  /**
   * UIStruct's free colour for the slice. Taken and not drawn: colour is a
   * state (spec §2), so a slice is `status`'s colour or an `ink`. UIStruct's
   * palette slot (`chart-N`, `var(--chart-N)`) is read as the ink a chart
   * draws its Nth series in, so the slice matches the line (K-73).
   */
  color?: string;
}

/** The outer mark of the slice under the pointer: this far off the ring. */
const MARK_GAP = 3;

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * A ring of weighted slices — VMs by state, capacity by tier (UIStruct
 * `strct-donut`, decision K-56).
 *
 *   <naif-donut [segments]="[{ value: 36, label: 'Running', status: 'success' },
 *                            { value: 8, label: 'Stopped' }]"
 *               centerValue="44" centerLabel="VMs" legend />
 *
 * Colour is a state: a slice with a `status` takes the state's colour, the
 * others the four inks in turn (spec §20), so a donut of more than four
 * neutral parts is a ranking's work. Square ends, a gap between slices, no
 * sweep-in. The pointer on a slice (or its row in the key) draws a 2 px
 * mark outside it and reads its value and share in the centre; nothing
 * else moves. The key (`legend`) beside or under the ring keeps a category
 * with nothing in it, quietly — "0 failed" is information.
 *
 * An image to assistive technology, named by a sentence with every slice,
 * its value and its share.
 */
@Component({
  selector: 'naif-donut',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div class="naif-donut__ring" [style.width.px]="size()" [style.height.px]="size()">
      <svg
        class="naif-donut__svg"
        role="img"
        [attr.aria-label]="summary()"
        [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
        [style.width.px]="size()"
        [style.height.px]="size()"
      >
        <g [attr.transform]="'rotate(-90 ' + half() + ' ' + half() + ')'">
          <circle
            class="naif-donut__track"
            [attr.cx]="half()"
            [attr.cy]="half()"
            [attr.r]="radius()"
            [attr.stroke-width]="thickness()"
          />
          @for (arc of arcs(); track $index) {
            @if (arc.share > 0) {
              <circle
                class="naif-donut__arc naif-donut__arc--{{ arc.tone }}"
                [attr.cx]="half()"
                [attr.cy]="half()"
                [attr.r]="radius()"
                [attr.stroke-width]="thickness()"
                [attr.stroke-dasharray]="arc.dash"
                [attr.stroke-dashoffset]="arc.offset"
                (pointerenter)="enter($index)"
                (pointerleave)="leave()"
              />
            }
          }
          @if (marked(); as m) {
            <circle
              class="naif-donut__mark"
              [attr.cx]="half()"
              [attr.cy]="half()"
              [attr.r]="markRadius()"
              [attr.stroke-dasharray]="m.dash"
              [attr.stroke-dashoffset]="m.offset"
            />
          }
        </g>
      </svg>
      @if (centreValue() !== '' || centreLabel()) {
        <span class="naif-donut__centre" aria-hidden="true">
          <span class="naif-donut__value" dir="ltr">{{ centreValue() }}</span>
          @if (centreLabel()) {
            <span class="naif-donut__label">{{ centreLabel() }}</span>
          }
        </span>
      }
    </div>
    @if (legend()) {
      <ul class="naif-donut__key" role="list">
        @for (arc of keyRows(); track arc.index) {
          <li
            class="naif-donut__row"
            [class.naif-donut__row--on]="hovered() === arc.index"
            [class.naif-donut__row--empty]="arc.share === 0"
            (pointerenter)="enter(arc.index)"
            (pointerleave)="leave()"
          >
            <span
              class="naif-donut__swatch naif-donut__swatch--{{ arc.tone }}"
              aria-hidden="true"
            ></span>
            <span class="naif-donut__name">{{ arc.label }}</span>
            <span class="naif-donut__amount" dir="ltr">{{ arc.valueText }}</span>
            <span class="naif-donut__share" dir="ltr">{{ arc.pct }}</span>
          </li>
        }
      </ul>
    }`,
  host: {
    class: 'naif-donut',
    '[class.naif-donut--below]': "legendPosition() === 'below'",
  },
  styles: [
    `
      .naif-donut {
        display: inline-flex;
        align-items: center;
        gap: 20px;
        max-width: 100%;
      }
      .naif-donut--below {
        flex-direction: column;
        gap: 12px;
      }
      .naif-donut__ring {
        position: relative;
        flex: none;
      }
      .naif-donut__svg {
        display: block;
        overflow: visible;
      }
      .naif-donut__track,
      .naif-donut__arc,
      .naif-donut__mark {
        fill: none;
      }
      .naif-donut__track {
        stroke: var(--nf-line-divider);
      }
      .naif-donut__mark {
        stroke: var(--nf-text-primary);
        stroke-width: var(--nf-meter);
        pointer-events: none;
      }
      .naif-donut__arc,
      .naif-donut__swatch {
        --naif-donut-ink: var(--nf-text-primary);
        stroke: var(--naif-donut-ink);
      }
      .naif-donut__swatch {
        flex: none;
        width: 8px;
        height: 8px;
        background: var(--naif-donut-ink);
      }
      .naif-donut__arc--ink-2,
      .naif-donut__swatch--ink-2 {
        --naif-donut-ink: var(--nf-text-secondary);
      }
      .naif-donut__arc--ink-3,
      .naif-donut__swatch--ink-3 {
        --naif-donut-ink: var(--nf-text-tertiary);
      }
      .naif-donut__arc--ink-4,
      .naif-donut__swatch--ink-4 {
        --naif-donut-ink: var(--nf-line-control);
      }
      .naif-donut__arc--success,
      .naif-donut__swatch--success {
        --naif-donut-ink: var(--nf-status-ok);
      }
      .naif-donut__arc--accent,
      .naif-donut__swatch--accent {
        --naif-donut-ink: var(--nf-accent);
      }
      .naif-donut__arc--neutral,
      .naif-donut__swatch--neutral {
        --naif-donut-ink: var(--nf-text-tertiary);
      }
      .naif-donut__arc--warning,
      .naif-donut__swatch--warning {
        --naif-donut-ink: var(--nf-status-watch);
      }
      .naif-donut__arc--critical,
      .naif-donut__swatch--critical {
        --naif-donut-ink: var(--nf-status-critical);
      }
      .naif-donut__centre {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        pointer-events: none;
      }
      .naif-donut__value {
        font: var(--nf-type-value);
        letter-spacing: var(--nf-type-value-tracking);
        line-height: 1;
        color: var(--nf-text-primary);
      }
      .naif-donut__label {
        max-width: 70%;
        overflow: hidden;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
        text-align: center;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-donut__key {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto auto;
        gap: 2px 0;
        min-width: 0;
        margin: 0;
        padding: 0;
        list-style: none;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-donut__row {
        display: grid;
        grid-column: 1 / -1;
        grid-template-columns: subgrid;
        align-items: center;
        column-gap: 8px;
        padding: 2px 6px;
      }
      .naif-donut__row--on {
        background: var(--nf-surface-hover);
        color: var(--nf-text-primary);
      }
      .naif-donut__row--empty {
        color: var(--nf-text-tertiary);
      }
      .naif-donut__row--empty .naif-donut__swatch {
        --naif-donut-ink: var(--nf-text-disabled);
      }
      .naif-donut__name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-donut__amount {
        font-weight: 500;
        color: var(--nf-text-primary);
        text-align: end;
      }
      .naif-donut__share {
        min-width: 4ch;
        color: var(--nf-text-tertiary);
        text-align: end;
      }
      @media (forced-colors: active) {
        .naif-donut__svg,
        .naif-donut__swatch {
          forced-color-adjust: none;
        }
        .naif-donut__arc,
        .naif-donut__swatch {
          --naif-donut-ink: CanvasText;
        }
        .naif-donut__track {
          stroke: GrayText;
        }
        .naif-donut__mark {
          stroke: Highlight;
        }
        .naif-donut__row--on {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifDonut {
  private static next = 0;
  private readonly text = inject(NAIF_CHART_TEXT);
  private readonly locale = inject(LOCALE_ID);
  private readonly uid = NaifDonut.next++;
  // Four neutral slices at most share one ring (spec §20): past the fourth
  // the inks come round again and two slices read as one. Said once a ring,
  // in development, as naif-chart says it of its series. A field, not a
  // constructor: the ring's public face stays as it was.
  private readonly tooMany =
    typeof ngDevMode !== 'undefined' && ngDevMode
      ? effect(() => {
          const n = this.segments().filter(
            (s) => !s.status && !s.ink && naifChartSlotPlace(s.color) === null,
          ).length;
          if (n > NAIF_CHART_INKS)
            naifWarn(
              'naif-donut',
              `At most four slices without a status share one ring (spec §20); ${n} given. ` +
                'Past the fourth the inks come round again: the fifth is drawn as the first. ' +
                'Give the slices a status, or use naif-bar-ranking.',
              `too-many-slices-${this.uid}`,
            );
        })
      : null;

  /** The slices, in order clockwise from the top. */
  readonly segments = input.required<readonly NaifDonutSegment[]>();
  /** The ring's width and height, in px. */
  readonly size = input(120);
  /** The ring's thickness, in px. */
  readonly thickness = input(8);
  /** The centre's number while no slice is under the pointer ("44"). */
  readonly centerValue = input<string | number>('');
  /** The centre's words under it ("VMs"). */
  readonly centerLabel = input('');
  /** A key — swatch · label · value · share — beside the ring. */
  readonly legend = input(false, { transform: booleanAttribute });
  /** Where the key sits: beside the ring, or under it for a narrow card. */
  readonly legendPosition = input<'side' | 'below'>('side');
  /** A slice of zero keeps its row in the key, quiet; false drops it. */
  readonly keepEmpty = input(true, { transform: booleanAttribute });
  /** The gap between slices, in degrees. */
  readonly gap = input(3);
  /** The pointer reads a slice in the centre. */
  readonly interactive = input(true, { transform: booleanAttribute });

  protected readonly hovered = signal<number | null>(null);

  private readonly number = computed(() => new Intl.NumberFormat(this.locale));
  private readonly percent = computed(
    () => new Intl.NumberFormat(this.locale, { style: 'percent', maximumFractionDigits: 0 }),
  );
  protected readonly half = computed(() => this.size() / 2);
  protected readonly radius = computed(() => Math.max(1, (this.size() - this.thickness()) / 2));
  protected readonly markRadius = computed(() => this.radius() + this.thickness() / 2 + MARK_GAP);
  private readonly total = computed(() =>
    this.segments().reduce((sum, s) => sum + positive(s.value), 0),
  );

  /** Each slice: its tone, its words, and where it lies along the ring (a share of 1). */
  protected readonly arcs = computed(() => {
    const segments = this.segments();
    const total = this.total();
    const drawn = segments.filter((s) => positive(s.value) > 0).length;
    const gap = drawn > 1 ? this.gap() / 360 : 0;
    const c = 2 * Math.PI * this.radius();
    let start = 0;
    let turn = 0;
    return segments.map((s, i) => {
      const share = total ? positive(s.value) / total : 0;
      const slot = naifChartSlotPlace(s.color);
      const ink: NaifChartInk = s.status
        ? 1
        : (s.ink ?? naifChartInkAt(slot !== null ? slot : turn++));
      const length = Math.max(0, share - gap) * c;
      const arc = {
        index: i,
        tone: s.status ?? `ink-${ink}`,
        label: s.label || this.text.slice(this.number().format(i + 1)),
        share,
        start,
        valueText: this.number().format(s.value),
        pct: this.percent().format(share),
        dash: `${round(length)} ${round(c)}`,
        offset: round(-(start + gap / 2) * c),
      };
      start += share;
      return arc;
    });
  });

  protected readonly keyRows = computed(() =>
    this.keepEmpty() ? this.arcs() : this.arcs().filter((a) => a.share > 0),
  );

  /** The 2 px mark outside the slice under the pointer. */
  protected readonly marked = computed(() => {
    const h = this.hovered();
    const arc = h === null ? null : this.arcs()[h];
    if (!arc || arc.share === 0) return null;
    const c = 2 * Math.PI * this.markRadius();
    const gap = this.arcs().filter((a) => a.share > 0).length > 1 ? this.gap() / 360 : 0;
    return {
      dash: `${round(Math.max(0, arc.share - gap) * c)} ${round(c)}`,
      offset: round(-(arc.start + gap / 2) * c),
    };
  });

  protected readonly centreValue = computed(() => {
    const h = this.hovered();
    if (h !== null) return this.arcs()[h]?.valueText ?? '';
    const v = this.centerValue();
    return typeof v === 'number' ? this.number().format(v) : v;
  });
  protected readonly centreLabel = computed(() => {
    const h = this.hovered();
    const arc = h === null ? null : this.arcs()[h];
    return arc ? `${arc.label} · ${arc.pct}` : this.centerLabel();
  });

  protected readonly summary = computed(() =>
    this.text.donut(this.arcs().map((a) => this.text.share(a.label, a.valueText, a.pct))),
  );

  protected enter(i: number): void {
    if (this.interactive()) this.hovered.set(i);
  }

  protected leave(): void {
    this.hovered.set(null);
  }
}

function positive(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}
