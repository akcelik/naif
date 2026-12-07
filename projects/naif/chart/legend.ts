import { type NaifStatus } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NaifIcon } from '@akcelik/naif/icon';

import { NaifTooltip } from '@akcelik/naif/tooltip';
import { naifChartInkAt, naifChartSlotPlace } from './chart-model';

/**
 * One of the four inks a drawing's neutral parts are told apart by: 1 the
 * primary text's, 2 the secondary's, 3 the tertiary's, 4 the control
 * line's. Not a palette — colour is a state (spec §20); a part with no
 * state is ink, and its shape or its place says which.
 */
export type NaifChartInk = 1 | 2 | 3 | 4;

/** One row of a key: a swatch, what it is and, often, how many. */
export interface NaifLegendItem {
  label: string;
  /** The count or reading at the row's end, as it should be read. */
  value?: string | number;
  /** A state's colour for the swatch: a green "Running", a red "Failed". */
  status?: NaifStatus;
  /** With no status, which ink (default 1). */
  ink?: NaifChartInk;
  /**
   * UIStruct's free colour for the swatch. Taken and not drawn: colour is a
   * state (spec §2), so the swatch is `status`'s colour or an `ink`.
   * UIStruct's palette slot (`chart-N`, `var(--chart-N)`) is read as the
   * ink a chart draws its Nth series in, so the key matches the line (K-73).
   */
  color?: string;
  /** What the swatch looks like: a fill, a dot, a solid line, a dashed line. */
  shape?: 'square' | 'dot' | 'line' | 'dash';
  /** A quiet row: a category with nothing in it, which is still information. */
  muted?: boolean;
  /** Only with `interactive`: the row is switched off. */
  off?: boolean;
  /**
   * Only with `interactive`: the row cannot be switched — a counter the host
   * does not collect. Give `disabledReason`: what cannot be picked says why.
   */
  disabled?: boolean;
  /** Why a `disabled` row cannot be picked, in a Naif tooltip. */
  disabledReason?: string;
  /** UIStruct's name for {@link disabledReason}. */
  reason?: string;
  /** What the row is ("vm.cpu.wait — CPU ready, written by the agent"), in a Naif tooltip. */
  description?: string;
}

/**
 * A drawing's key (UIStruct `strct-legend`, decision K-56): swatch · label ·
 * value rows, for what cannot carry its name on itself — a donut's slices,
 * a flow's edge styles, a picker of counters. A line chart needs none: its
 * series are named at their end (spec §20).
 *
 *   <naif-legend [items]="states" orientation="vertical" />
 *   <naif-legend [items]="series" interactive (itemToggle)="toggle($event)" />
 *
 * The swatch is a state's colour or one of four inks, never a colour of its
 * own. A category with nothing in it stays in the key, `muted`: "0 failed"
 * is information. `interactive` makes each row a toggle button
 * (`aria-pressed`); in a `legend` an off row is struck through and hollow —
 * a series hidden — in a `picker` it is simply not picked, and the picked
 * ones carry a check. A row that cannot be switched is `aria-disabled` with
 * its reason in a tooltip, never hidden.
 */
@Component({
  selector: 'naif-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifIcon, NaifTooltip],
  template: `<ul class="naif-legend__list" role="list">
      @for (item of items(); track item.label) {
        <li class="naif-legend__row" [class.naif-legend__row--muted]="item.muted">
          @if (interactive()) {
            <button
              type="button"
              class="naif-legend__hit"
              [class.naif-legend__hit--off]="item.off"
              [attr.aria-pressed]="!item.off"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              [naifTooltip]="
                item.disabled
                  ? item.disabledReason || item.reason || item.description
                  : item.description
              "
              [attr.aria-description]="
                (item.disabled
                  ? item.disabledReason || item.reason || item.description
                  : item.description) || null
              "
              (click)="toggle(item)"
            >
              <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
              @if (shownVariant() === 'picker') {
                <span class="naif-legend__check" aria-hidden="true">
                  @if (!item.off) {
                    <naif-icon name="check" [size]="12" />
                  }
                </span>
              }
              @if (item.value !== undefined) {
                <span class="naif-legend__value">{{ item.value }}</span>
              }
            </button>
          } @else {
            <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
            @if (item.value !== undefined) {
              <span class="naif-legend__value">{{ item.value }}</span>
            }
            @if (item.description) {
              <span class="naif-legend__said">, {{ item.description }}</span>
            }
          }
        </li>
      }
    </ul>
    <ng-template #row let-item>
      <span
        class="naif-legend__swatch naif-legend__swatch--{{ item.shape ?? 'square' }} {{
          tone(item)
        }}"
        aria-hidden="true"
      ></span>
      @if (!interactive() && item.description) {
        <span class="naif-legend__label" tabindex="0" [naifTooltip]="item.description">{{
          item.label
        }}</span>
      } @else {
        <span class="naif-legend__label">{{ item.label }}</span>
      }
    </ng-template>`,
  host: {
    class: 'naif-legend',
    '[class.naif-legend--vertical]': "orientation() === 'vertical'",
    '[class.naif-legend--picker]': "shownVariant() === 'picker'",
  },
  styles: [
    `
      .naif-legend {
        display: block;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-secondary);
      }
      .naif-legend__list {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .naif-legend--vertical .naif-legend__list {
        flex-direction: column;
        flex-wrap: nowrap;
        gap: 2px;
      }
      .naif-legend__row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      /* A category with nothing in it stays in the key, quietly. */
      .naif-legend__row--muted {
        color: var(--nf-text-tertiary);
      }
      .naif-legend__row--muted .naif-legend__swatch {
        --naif-legend-ink: var(--nf-text-disabled);
      }
      .naif-legend--vertical .naif-legend__hit {
        flex: 1;
      }
      /* A toggle is a quiet plate: none at rest, the plate's tone under the pointer. */
      .naif-legend__hit {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin: -2px -6px;
        padding: 2px 6px;
        border: 0;
        background: transparent;
        font: inherit;
        color: inherit;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-legend__hit:hover {
        background: var(--nf-fill-plate-hover);
      }
      .naif-legend__hit:active {
        background: var(--nf-fill-plate-pressed);
        transition: none;
      }
      /* Off in a key: a series hidden — struck through, the swatch hollow. */
      .naif-legend__hit--off {
        color: var(--nf-text-tertiary);
      }
      .naif-legend__hit--off .naif-legend__label {
        text-decoration: line-through;
      }
      .naif-legend__hit--off .naif-legend__swatch {
        background: transparent;
        box-shadow: inset 0 0 0 1px var(--naif-legend-ink);
      }
      .naif-legend__hit--off .naif-legend__swatch--line,
      .naif-legend__hit--off .naif-legend__swatch--dash {
        box-shadow: none;
        background: var(--nf-line-dashed);
      }
      /* In a picker each row is a control: a small control's height, the
         rows apart, so each is a target of its own (WCAG 2.5.8). */
      .naif-legend--picker .naif-legend__hit {
        min-height: var(--nf-control-s);
        margin-block: 0;
      }
      /* Off in a picker: not picked, plain; the check marks the picked ones. */
      .naif-legend--picker .naif-legend__hit--off {
        color: var(--nf-text-secondary);
      }
      .naif-legend--picker .naif-legend__hit--off .naif-legend__label {
        text-decoration: none;
      }
      .naif-legend--picker .naif-legend__hit--off .naif-legend__swatch {
        background: var(--naif-legend-ink);
        box-shadow: none;
      }
      .naif-legend__check {
        display: inline-flex;
        flex: none;
        width: 12px;
        color: var(--nf-accent);
      }
      /* Cannot be switched: still worth reading, the reason in its tooltip. */
      .naif-legend__hit[aria-disabled='true'] {
        color: var(--nf-text-disabled);
        cursor: not-allowed;
      }
      .naif-legend__hit[aria-disabled='true']:hover {
        background: transparent;
      }
      .naif-legend__swatch {
        flex: none;
        width: 8px;
        height: 8px;
        background: var(--naif-legend-ink);
        --naif-legend-ink: var(--nf-text-primary);
      }
      .naif-legend__swatch--dot {
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
      }
      .naif-legend__swatch--line,
      .naif-legend__swatch--dash {
        width: 14px;
        height: var(--nf-meter);
      }
      /* A dashed edge reads dashed in the key too: two dashes, no gradient. */
      .naif-legend__swatch--dash {
        background: transparent;
        box-shadow:
          inset 4px 0 0 var(--naif-legend-ink),
          inset -4px 0 0 var(--naif-legend-ink);
      }
      .naif-legend__swatch--ink-2 {
        --naif-legend-ink: var(--nf-text-secondary);
      }
      .naif-legend__swatch--ink-3 {
        --naif-legend-ink: var(--nf-text-tertiary);
      }
      .naif-legend__swatch--ink-4 {
        --naif-legend-ink: var(--nf-line-control);
      }
      .naif-legend__swatch--success {
        --naif-legend-ink: var(--nf-status-ok);
      }
      .naif-legend__swatch--accent {
        --naif-legend-ink: var(--nf-accent);
      }
      .naif-legend__swatch--neutral {
        --naif-legend-ink: var(--nf-text-tertiary);
      }
      .naif-legend__swatch--warning {
        --naif-legend-ink: var(--nf-status-watch);
      }
      .naif-legend__swatch--critical {
        --naif-legend-ink: var(--nf-status-critical);
      }
      /* The description, for a screen reader reading the list (K-71). */
      .naif-legend__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-legend__label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-legend__value {
        margin-inline-start: auto;
        padding-inline-start: 8px;
        color: var(--nf-text-tertiary);
      }
      @media (forced-colors: active) {
        .naif-legend__swatch {
          forced-color-adjust: none;
          --naif-legend-ink: CanvasText;
        }
        .naif-legend__hit--off .naif-legend__swatch,
        .naif-legend__row--muted .naif-legend__swatch {
          --naif-legend-ink: GrayText;
        }
      }
    `,
  ],
})
export class NaifLegend {
  /** The rows of the key. */
  readonly items = input.required<readonly NaifLegendItem[]>();
  /** `vertical` stacks the rows and aligns their values at the end. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Rows become toggle buttons carrying `aria-pressed`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * `legend` (the default) is the key of what is drawn: an off row is a
   * hidden series, struck through. `picker` is a catalogue — the counters a
   * host could show — where an off row is simply not picked, and the picked
   * carry a check.
   */
  readonly variant = input<'legend' | 'picker' | undefined>(undefined);
  /** UIStruct's name for {@link variant}. */
  readonly appearance = input<'legend' | 'picker' | undefined>(undefined);
  /** The label of the row switched. */
  readonly itemToggle = output<string>();

  /** The variant in force: `variant`, else UIStruct's `appearance`, else `legend`. */
  protected readonly shownVariant = computed(() => this.variant() ?? this.appearance() ?? 'legend');

  protected tone(item: NaifLegendItem): string {
    if (item.status) return `naif-legend__swatch--${item.status}`;
    const slot = naifChartSlotPlace(item.color);
    const ink = item.ink ?? (slot !== null ? naifChartInkAt(slot) : 1);
    return ink > 1 ? `naif-legend__swatch--ink-${ink}` : '';
  }

  protected toggle(item: NaifLegendItem): void {
    if (!item.disabled) this.itemToggle.emit(item.label);
  }
}
