import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NaifState } from '@akcelik/naif/state';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** One value where a row meets a column. */
export interface NaifHeatmapCell {
  row: string;
  col: string;
  value: number;
}

/** What `summaryFormat` is handed, to write the grid's name. */
export interface NaifHeatmapSummaryInfo {
  rows: number;
  cols: number;
  /** The values' range; the top is the scale's ceiling (`max`, else the data's). */
  min: number;
  max: number;
}

/**
 * Where a value becomes a state: at or above `watch` it is watched, at or
 * above `critical` critical. `watch` is UIStruct's `warning`.
 */
export interface NaifHeatmapThresholds {
  watch?: number;
  critical?: number;
}

/**
 * What the scale's top means, when there are no thresholds, in Naif's state
 * words (spec §9): `info` is UIStruct's `accent`, `ok` its `success`, `watch`
 * its `warning`.
 */
export type NaifHeatmapStatus = 'info' | 'ok' | 'watch' | 'critical';

/** A cell's tone: none, zero, four steps of the scale, or a state. */
type Tone = 'none' | 'zero' | 'l1' | 'l2' | 'l3' | 'l4' | 'ok' | 'watch' | 'critical';

interface CellView {
  key: string;
  row: string;
  col: string;
  r: number;
  c: number;
  value: number | undefined;
  tone: Tone;
  tip: string;
}

/** Keys in first-seen order: an axis's order when none is given. */
function uniqueOrder(values: string[]): string[] {
  return [...new Set(values)];
}

/**
 * A grid of values, rows by columns (UIStruct `strct-heatmap`, decision
 * K-53): hosts by hour, queues by weekday.
 *
 *   <naif-heatmap [data]="cells" [rows]="hosts" [cols]="hours"
 *     [thresholds]="{ watch: 80, critical: 90 }" [valueFormat]="cpu" />
 *
 * Colour is state (spec §9), never a ramp of hue: a value is shown by how
 * deep a neutral it is, in four steps from the plate's tone to the tertiary
 * ink, and only past a threshold does it take the watch or the critical
 * colour — flat, as a state is, whatever its distance past. A zero is the
 * plate; a cell with no data is an empty dashed box, so it never reads as a
 * quiet value. Without thresholds `status` says what the top of the scale
 * is: `critical` draws the scale in the critical tones, `watch` and `ok`
 * give its top step their colour, `info` stays neutral (its mark is the
 * accent's, and the accent is interaction's).
 *
 * The cells are the page's own grid, not a drawing: they flex with the
 * width, and the columns run left to right in every language, as time does.
 * Each says its value in a Naif tooltip on hover. The grid is `role="img"`
 * named by a summary — its size, its range, how many cells are past each
 * threshold; it takes the focus, the arrows walk the cells (Home / End to a
 * row's ends, Ctrl with them to the corners, Escape lets go) and each is said
 * politely.
 */
@Component({
  selector: 'naif-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifState, NaifTooltip],
  template: `@if (isEmpty()) {
      <naif-state
        state="empty"
        icon="chart"
        [heading]="emptyText() || words.noData"
        [line]="false"
      />
    } @else {
      <div
        class="naif-heatmap__plot"
        dir="ltr"
        role="img"
        tabindex="0"
        [attr.aria-label]="aria()"
        [style.grid-template-columns]="columns()"
        [style.grid-auto-rows.px]="cellHeight()"
        [style.gap.px]="gap()"
        (keydown)="onKeydown($event)"
        (blur)="onBlur()"
      >
        @for (row of rowOrder(); track $index; let r = $index) {
          <span class="naif-heatmap__label naif-heatmap__label--row" [style.grid-row]="r + 1">{{
            row
          }}</span>
        }
        @for (c of cells(); track c.key) {
          <span
            class="naif-heatmap__cell naif-heatmap__cell--{{ c.tone }}"
            [class.naif-heatmap__cell--active]="c.key === active()"
            [style.grid-row]="c.r + 1"
            [style.grid-column]="c.c + 2"
            [naifTooltip]="c.tip"
          ></span>
        }
        @for (l of colLabels(); track $index) {
          <span
            class="naif-heatmap__label naif-heatmap__label--col"
            [style.grid-row]="rowOrder().length + 1"
            [style.grid-column]="l.c + 2"
            >{{ l.text }}</span
          >
        }
      </div>
      <div class="naif-heatmap__said" aria-live="polite">{{ said() }}</div>
    }`,
  host: {
    class: 'naif-heatmap',
    '[class.naif-heatmap--critical]': "status() === 'critical' && !thresholds()",
  },
  styles: [
    `
      .naif-heatmap {
        display: block;
        position: relative;
        min-width: 0;
      }
      .naif-heatmap__plot {
        display: grid;
        align-items: center;
        padding-block: 4px;
      }
      .naif-heatmap__plot:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-heatmap__label {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      /* A host's name in mono, at the cells' edge. */
      .naif-heatmap__label--row {
        grid-column: 1;
        padding-inline-end: 6px;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        text-overflow: ellipsis;
        text-align: end;
      }
      /* A column's label under its column, free to run over the thinned ones
         beside it. */
      .naif-heatmap__label--col {
        justify-self: center;
        overflow: visible;
        padding-block-start: 2px;
      }
      .naif-heatmap__cell {
        align-self: stretch;
        min-width: 1px;
      }
      /* The scale: four steps of a neutral, from the plate's tone down. */
      .naif-heatmap__cell--zero {
        background: var(--nf-fill-plate);
      }
      .naif-heatmap__cell--l1 {
        background: var(--nf-fill-plate-pressed);
      }
      .naif-heatmap__cell--l2 {
        background: var(--nf-line-dashed);
      }
      .naif-heatmap__cell--l3 {
        background: var(--nf-line-control);
      }
      .naif-heatmap__cell--l4 {
        background: var(--nf-text-tertiary);
      }
      /* Past a threshold, the state's colour. */
      .naif-heatmap__cell--ok {
        background: var(--nf-status-ok);
      }
      .naif-heatmap__cell--watch {
        background: var(--nf-status-watch);
      }
      .naif-heatmap__cell--critical {
        background: var(--nf-status-critical);
      }
      /* Critical's own scale, when the top of the scale is critical. */
      .naif-heatmap--critical .naif-heatmap__cell--l1 {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-heatmap--critical .naif-heatmap__cell--l2 {
        background: var(--nf-fill-critical-pressed);
      }
      .naif-heatmap--critical .naif-heatmap__cell--l3 {
        background: var(--nf-status-critical);
      }
      .naif-heatmap--critical .naif-heatmap__cell--l4 {
        background: var(--nf-status-critical-pressed);
      }
      /* No data: an empty box, never a quiet value. */
      .naif-heatmap__cell--none {
        box-sizing: border-box;
        border: 1px dashed var(--nf-line-dashed);
      }
      /* The cell under the pointer or the keys: a ring of the ink. */
      .naif-heatmap__cell:hover,
      .naif-heatmap__cell--active {
        box-shadow: 0 0 0 1px var(--nf-text-primary);
      }
      .naif-heatmap__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Forced colours: the tones are gone. The values stay in the
         tooltips and the summary; a cell keeps an edge, the ring is the
         system's highlight. */
      @media (forced-colors: active) {
        .naif-heatmap__cell {
          border: 1px solid CanvasText;
        }
        .naif-heatmap__cell--none {
          border: 1px dashed GrayText;
        }
        .naif-heatmap__cell:hover,
        .naif-heatmap__cell--active {
          outline: 1px solid Highlight;
          outline-offset: 1px;
        }
        .naif-heatmap__plot:focus-visible {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifHeatmap {
  protected readonly words = inject(NAIF_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID), {
    maximumFractionDigits: 1,
  });

  /** The values; a row and column that do not meet in it are a cell with no data. */
  readonly data = input<NaifHeatmapCell[]>([]);
  /** The rows' order, top to bottom. Unset: first seen in `data`. */
  readonly rows = input<string[] | null>(null);
  /** The columns' order, left to right. Unset: first seen in `data`. */
  readonly cols = input<string[] | null>(null);
  /** The scale's ceiling. Unset: the data's largest value. */
  readonly max = input<number | null>(null);
  /** Label every n-th column: 24 hours in a narrow card cannot all carry one. */
  readonly colLabelEvery = input(1);
  /** A column's label, from its key: an ISO time shown "14:00". '' drops it. */
  readonly colLabel = input<((col: string, index: number) => string) | null>(null);
  /** A cell's words in its tooltip: "hv-05 · 14:00 — 47% CPU". Unset: "row × col: value". */
  readonly valueFormat = input<((value: number, row: string, col: string) => string) | null>(null);
  /** The thresholds: at or above them a cell takes the watch or the critical colour. */
  readonly thresholds = input<NaifHeatmapThresholds | null>(null);
  /** What the top of the scale is, without thresholds. */
  readonly status = input<NaifHeatmapStatus>('info');
  /** What is said with no data. Empty: the words' "No data". */
  readonly emptyText = input('');
  /** The grid's name, leading its summary. Empty: the words' "Heatmap". */
  readonly ariaLabel = input('');
  /** The summary, written by the consumer. Unset: name, size and range, and the counts past the thresholds. */
  readonly summaryFormat = input<((info: NaifHeatmapSummaryInfo) => string) | null>(null);
  /** A row's height in px; the cells' widths share what is left. */
  readonly cellHeight = input(18);
  /** The gap between cells in px. */
  readonly gap = input(3);
  /** The row labels' column in px. */
  readonly rowLabelWidth = input(96);

  /** The cell the keys are on. */
  protected readonly active = signal<string | null>(null);
  protected readonly said = signal('');

  protected readonly rowOrder = computed(
    () => this.rows() ?? uniqueOrder(this.data().map((d) => d.row)),
  );
  protected readonly colOrder = computed(
    () => this.cols() ?? uniqueOrder(this.data().map((d) => d.col)),
  );
  protected readonly isEmpty = computed(() => !this.rowOrder().length || !this.colOrder().length);

  protected readonly columns = computed(
    () => `${this.rowLabelWidth()}px repeat(${this.colOrder().length}, minmax(0, 1fr))`,
  );

  /** The last value wins where a pair comes twice. */
  private readonly valueMap = computed(() => {
    const map = new Map<string, number>();
    for (const d of this.data()) map.set(`${d.row}\n${d.col}`, d.value);
    return map;
  });

  /** The ceiling: `max`, else the data's own. */
  private readonly maxVal = computed(() => {
    const m = this.max();
    if (m != null) return m;
    const vals = this.data().map((d) => d.value);
    return vals.length ? Math.max(...vals) : 0;
  });

  protected readonly cells = computed<CellView[]>(() => {
    const out: CellView[] = [];
    const map = this.valueMap();
    this.rowOrder().forEach((row, r) => {
      this.colOrder().forEach((col, c) => {
        const value = map.get(`${row}\n${col}`);
        out.push({
          key: `${r}:${c}`,
          row,
          col,
          r,
          c,
          value,
          tone: value === undefined ? 'none' : this.toneFor(value),
          tip: value === undefined ? '' : this.tipFor(value, row, col),
        });
      });
    });
    return out;
  });

  protected readonly colLabels = computed(() => {
    const every = Math.max(1, Math.trunc(this.colLabelEvery()));
    const format = this.colLabel();
    const out: { c: number; text: string }[] = [];
    this.colOrder().forEach((col, c) => {
      if (c % every !== 0) return;
      const text = format ? format(col, c) : col;
      if (text !== '') out.push({ c, text });
    });
    return out;
  });

  /** The grid's name: what, how big, the range, and the cells past each threshold. */
  protected readonly aria = computed(() => {
    const values = this.data().map((d) => d.value);
    const info: NaifHeatmapSummaryInfo = {
      rows: this.rowOrder().length,
      cols: this.colOrder().length,
      min: values.length ? Math.min(...values) : 0,
      max: this.maxVal(),
    };
    const custom = this.summaryFormat();
    if (custom) return custom(info);
    const n = (v: number) => this.numbers.format(v);
    let text = this.words.heatmapSummary(
      this.ariaLabel() || this.words.heatmap,
      n(info.rows),
      n(info.cols),
      n(info.min),
      n(info.max),
    );
    const t = this.thresholds();
    for (const at of [t?.critical, t?.watch]) {
      if (at == null) continue;
      const count = values.filter((v) => v >= at).length;
      text += `. ${this.words.atOrAbove(n(count), n(at))}`;
    }
    return text;
  });

  /** The consumer's words for a cell, or "row × col: value". */
  private tipFor(value: number, row: string, col: string): string {
    const format = this.valueFormat();
    return format ? format(value, row, col) : `${row} × ${col}: ${this.numbers.format(value)}`;
  }

  /**
   * A value's tone. Past a threshold, the state's colour, flat. Below, one of
   * four steps by where the value lies under the lowest threshold (or the
   * ceiling); the top step is the status's colour where it has one to give.
   */
  private toneFor(value: number): Tone {
    const t = this.thresholds();
    if (t?.critical != null && value >= t.critical) return 'critical';
    if (t?.watch != null && value >= t.watch) return 'watch';
    if (value <= 0) return 'zero';
    const top = t?.watch ?? t?.critical ?? this.maxVal();
    const ratio = top > 0 ? Math.min(value / top, 1) : 1;
    const step = ratio <= 0.25 ? 'l1' : ratio <= 0.5 ? 'l2' : ratio <= 0.75 ? 'l3' : 'l4';
    if (step === 'l4' && !t) {
      if (this.status() === 'watch') return 'watch';
      if (this.status() === 'ok') return 'ok';
    }
    return step;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const rows = this.rowOrder().length;
    const cols = this.colOrder().length;
    if (!rows || !cols) return;
    const at = this.active();
    const [r0, c0] = at ? at.split(':').map(Number) : [-1, -1];
    let r = Math.max(r0, 0);
    let c = Math.max(c0, 0);
    // The columns run left to right in every language: → is the next one.
    switch (event.key) {
      case 'ArrowRight':
        if (at) c = Math.min(cols - 1, c0 + 1);
        break;
      case 'ArrowLeft':
        if (at) c = Math.max(0, c0 - 1);
        break;
      case 'ArrowDown':
        if (at) r = Math.min(rows - 1, r0 + 1);
        break;
      case 'ArrowUp':
        if (at) r = Math.max(0, r0 - 1);
        break;
      case 'Home':
        c = 0;
        if (event.ctrlKey) r = 0;
        break;
      case 'End':
        c = cols - 1;
        if (event.ctrlKey) r = rows - 1;
        break;
      case 'Escape':
        if (at === null) return;
        event.preventDefault();
        this.onBlur();
        return;
      default:
        return;
    }
    event.preventDefault();
    const cell = this.cells()[r * cols + c];
    this.active.set(cell.key);
    this.said.set(
      cell.value === undefined ? `${cell.row} × ${cell.col}: ${this.words.noData}` : cell.tip,
    );
  }

  protected onBlur(): void {
    this.active.set(null);
    this.said.set('');
  }
}
