import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A judgement: five tones, and the two absences a grid of judgements needs.
 * `unjudged` is a gap in the reading — the check applies here and nothing
 * came back; `off-subject` is the shape of the data — the check means
 * nothing for this subject. They are not one absence, and are not drawn as
 * one.
 */
export type NaifMatrixState =
  'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'unjudged' | 'off-subject';

/** A row or a column of the matrix. */
export interface NaifMatrixAxis {
  /** The key: the consumer's own, stable; a cell names two of these. */
  id: string;
  /**
   * The code printed before a row's label: "H19", "VLAN 711". Unset, the
   * row's `id` (while `rowIds` is on); empty prints nothing for this row.
   */
  code?: string;
  /** What it is called. */
  label: string;
  /** A second line under the label. */
  hint?: string;
  /** A roll-up of the subjects beside it (a "Cluster" column by its nodes), ruled off from them. */
  kind?: 'subject' | 'summary';
}

/** One judgement. */
export interface NaifMatrixCell {
  row: string;
  col: string;
  state: NaifMatrixState;
  /** The reading behind it: "PFC 3 · policy and adapter ≠ 4 · LLDP and link peer". */
  detail?: string;
}

/** Which cell is picked. */
export interface NaifMatrixCellRef {
  row: string;
  col: string;
}

/** What `cellActivate` carries. */
export interface NaifMatrixCellEvent {
  row: NaifMatrixAxis;
  col: NaifMatrixAxis;
  state: NaifMatrixState;
  /** The declared cell, or null where the matrix fell back to its default. */
  cell: NaifMatrixCell | null;
}

/** Where the roll-ups go: a row along the bottom, a column at the end, both or none. */
export type NaifMatrixRollup = 'none' | 'row' | 'col' | 'both';

/**
 * A shape for every state, so none is told by its hue alone: warning against
 * critical is little in luminance. `flag` for a note, not a ring — the ring
 * is critical's. Off-subject has no mark: its empty dashed box is the shape.
 */
const GLYPH: Record<NaifMatrixState, NaifIconKey | null> = {
  success: 'check',
  warning: 'warning',
  critical: 'critical',
  accent: 'flag',
  neutral: 'minus',
  unjudged: 'eye-off',
  'off-subject': null,
};

/**
 * Which state a roll-up takes: severity, with `unjudged` above a note and a
 * pass — a line with an unread check in it is not clean — and `off-subject`
 * last, so a line wholly off the subject rolls up to that, not to a
 * judgement nobody made.
 */
const RANK: Record<NaifMatrixState, number> = {
  critical: 6,
  warning: 5,
  unjudged: 4,
  accent: 3,
  success: 2,
  neutral: 1,
  'off-subject': 0,
};

const ROLLUP_ID = '__naif_rollup__';

/**
 * N checks against M subjects, each cell a judgement (UIStruct
 * `strct-status-matrix`, decision K-53): a compliance grid, a configuration
 * check across a cluster's nodes.
 *
 *   <naif-status-matrix [rows]="checks" [cols]="nodes" [cells]="cells"
 *     rollup="both" navigable legend (cellActivate)="open($event)" />
 *
 * Colour is state (spec §9): a pass is the OK colour, a warning the watch
 * colour, a critical the critical one, a note the accent's (the information
 * colour, §9), no finding a quiet minus. Every state has its own shape, so
 * the grid reads without colour. "Not judged" stands on a plate — an
 * operational gap someone should see — and "not on this subject" is an
 * empty dashed box. Not a heatmap: these states are categories, with no
 * order to invent between a note and a warning.
 *
 * Each cell says its sentence — "H9 Priority flow control, HV-PRD-03:
 * critical — PFC 3 ≠ 4" — which a screen reader hears and which is what a
 * narrow container shows, a line per cell, when the columns stop fitting.
 * `navigable` makes it a grid with one tab stop: the arrows move a cell,
 * Home / End to the line's ends, Ctrl+Home / Ctrl+End to the corners, Enter,
 * Space or a click picks (again: lets go) and emits `cellActivate`.
 */
@Component({
  selector: 'naif-status-matrix',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifEmptyState],
  template: `@if (!rowsView().length || !colsView().length) {
      @if (emptyText() !== '') {
        <naif-empty-state
          [titleLevel]="null"
          variant="empty"
          [title]="emptyText() ?? words.matrix.empty"
        />
      }
    } @else {
      <table
        class="naif-status-matrix__grid"
        [attr.role]="navigable() ? 'grid' : null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-rowcount]="navigable() ? rowsView().length + 1 : null"
        [attr.aria-colcount]="navigable() ? colsView().length + 1 : null"
      >
        <thead>
          <tr>
            <th class="naif-status-matrix__corner" scope="col">{{ rowHeading() }}</th>
            @for (c of colsView(); track c.id) {
              <th
                class="naif-status-matrix__colhead"
                scope="col"
                [class.naif-status-matrix__colhead--summary]="c.kind === 'summary'"
              >
                <span class="naif-status-matrix__colname">{{ c.label }}</span>
                @if (c.hint) {
                  <span class="naif-status-matrix__colhint">{{ c.hint }}</span>
                }
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (r of rowsView(); track r.id; let ri = $index) {
            <tr
              class="naif-status-matrix__row"
              [class.naif-status-matrix__row--summary]="r.kind === 'summary'"
            >
              <th class="naif-status-matrix__rowhead" scope="row">
                @if (rowCode(r); as code) {
                  <span class="naif-status-matrix__rowid">{{ code }}</span>
                }
                <span class="naif-status-matrix__rowtext"
                  ><span class="naif-status-matrix__rowlabel">{{ r.label }}</span>
                  @if (r.hint) {
                    <span class="naif-status-matrix__rowhint">{{ r.hint }}</span>
                  }
                </span>
              </th>
              @for (c of colsView(); track c.id; let ci = $index) {
                <td
                  class="naif-status-matrix__cell"
                  [attr.role]="navigable() ? 'gridcell' : null"
                  [class.naif-status-matrix__cell--summary]="c.kind === 'summary'"
                  [class.naif-status-matrix__cell--picked]="isPicked(r.id, c.id)"
                  [attr.data-matrix-cell]="r.id + '/' + c.id"
                  [attr.tabindex]="navigable() ? (isCursor(ri, ci) ? 0 : -1) : null"
                  [attr.aria-selected]="navigable() ? isPicked(r.id, c.id) : null"
                  (click)="activate(ri, ci)"
                  (focus)="cursor.set({ r: ri, c: ci })"
                  (keydown)="onKeydown($event, ri, ci)"
                >
                  <span
                    class="naif-status-matrix__mark naif-status-matrix__mark--{{
                      stateAt(r.id, c.id)
                    }}"
                    aria-hidden="true"
                  >
                    @if (glyphFor(stateAt(r.id, c.id)); as g) {
                      <naif-icon [name]="g" [size]="12" />
                    }
                  </span>
                  <span class="naif-status-matrix__said">{{ sentence(r, c) }}</span>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
      @if (legend() && statesPresent().length) {
        <ul class="naif-status-matrix__legend">
          @for (s of statesPresent(); track s) {
            <li class="naif-status-matrix__key">
              <span
                class="naif-status-matrix__mark naif-status-matrix__mark--{{ s }}"
                aria-hidden="true"
              >
                @if (glyphFor(s); as g) {
                  <naif-icon [name]="g" [size]="12" />
                }
              </span>
              {{ word(s) }}
            </li>
          }
        </ul>
      }
      @if (label()) {
        <div class="naif-status-matrix__caption">{{ label() }}</div>
      }
    }`,
  host: { class: 'naif-status-matrix' },
  styles: [
    `
      /* Page content (spec §6): no frame, the head's rule under the heads. */
      .naif-status-matrix {
        display: block;
        min-width: 0;
        container-type: inline-size;
        color: var(--nf-text-primary);
      }
      .naif-status-matrix__grid {
        width: 100%;
        border-collapse: collapse;
      }
      .naif-status-matrix__corner,
      .naif-status-matrix__colhead {
        padding: 0 8px 8px;
        border-block-end: 1px solid var(--nf-line-rule);
        vertical-align: bottom;
      }
      /* The corner names the rows: a LABEL, as a table's head is. */
      .naif-status-matrix__corner {
        padding-inline-start: 0;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
        text-align: start;
      }
      /* A subject's name keeps its case: hosts and clusters are names. */
      .naif-status-matrix__colhead {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        font-weight: 500;
        color: var(--nf-text-secondary);
        text-align: center;
      }
      .naif-status-matrix__colname,
      .naif-status-matrix__colhint {
        display: block;
      }
      .naif-status-matrix__colhint {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      /* A roll-up is not another subject: ruled off from the ones it sums. */
      .naif-status-matrix__colhead--summary,
      .naif-status-matrix__cell--summary {
        border-inline-start: 1px solid var(--nf-line-rule);
      }
      .naif-status-matrix__colhead--summary {
        color: var(--nf-text-tertiary);
      }
      .naif-status-matrix__row--summary > * {
        border-block-start: 1px solid var(--nf-line-rule);
      }
      .naif-status-matrix__rowhead {
        padding-block: 4px;
        padding-inline: 0 12px;
        font: var(--nf-type-cell);
        color: var(--nf-text-primary);
        text-align: start;
        vertical-align: middle;
      }
      .naif-status-matrix__row--summary .naif-status-matrix__rowhead {
        color: var(--nf-text-secondary);
      }
      /* The code a column of its own however long, and a gap after it. */
      .naif-status-matrix__rowid {
        display: inline-block;
        min-width: 2.4em;
        margin-inline-end: 8px;
        vertical-align: top;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        line-height: inherit;
        color: var(--nf-text-tertiary);
      }
      /* The label and its hint in one block: the hint starts where the label does. */
      .naif-status-matrix__rowtext {
        display: inline-block;
        vertical-align: top;
      }
      .naif-status-matrix__rowhint {
        display: block;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      /* No line box: the mark's own box is what is centred on the row. */
      .naif-status-matrix__cell {
        padding: 4px 8px;
        text-align: center;
        vertical-align: middle;
        line-height: 0;
      }
      .naif-status-matrix__cell[tabindex] {
        cursor: pointer;
      }
      .naif-status-matrix__cell[tabindex]:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-status-matrix__cell--picked,
      .naif-status-matrix__cell--picked[tabindex]:hover {
        background: var(--nf-surface-selected);
      }
      .naif-status-matrix__cell:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* The mark: a shape as well as a colour. */
      .naif-status-matrix__mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 22px;
        height: 18px;
        vertical-align: middle;
      }
      .naif-status-matrix__mark--success {
        color: var(--nf-status-ok);
      }
      .naif-status-matrix__mark--warning {
        color: var(--nf-status-watch);
      }
      .naif-status-matrix__mark--critical {
        color: var(--nf-status-critical);
      }
      .naif-status-matrix__mark--accent {
        color: var(--nf-accent);
      }
      .naif-status-matrix__mark--neutral {
        color: var(--nf-text-tertiary);
      }
      /* Not judged: a gap in the reading, on a plate so it is seen. */
      .naif-status-matrix__mark--unjudged {
        background: var(--nf-fill-plate);
        color: var(--nf-text-secondary);
      }
      /* Not on this subject: nothing, in an outline that says so. */
      .naif-status-matrix__mark--off-subject {
        border: 1px dashed var(--nf-line-dashed);
      }
      .naif-status-matrix__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        line-height: 1.4;
      }
      .naif-status-matrix__legend {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        margin: 12px 0 0;
        padding: 0;
        list-style: none;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .naif-status-matrix__key {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .naif-status-matrix__caption {
        margin-block-start: 8px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }

      /* Narrow: a row is a block, a cell a line that says its sentence. */
      @container (max-width: 560px) {
        .naif-status-matrix__grid,
        .naif-status-matrix__grid tbody,
        .naif-status-matrix__row,
        .naif-status-matrix__rowhead,
        .naif-status-matrix__cell {
          display: block;
          width: auto;
        }
        .naif-status-matrix__grid thead {
          display: none;
        }
        .naif-status-matrix__row {
          padding-block: 8px;
          border-block-end: 1px solid var(--nf-line-rule);
        }
        .naif-status-matrix__rowhead {
          padding: 0 0 4px;
          font-weight: 500;
        }
        .naif-status-matrix__cell {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 2px 0;
          text-align: start;
          line-height: normal;
        }
        .naif-status-matrix__cell--summary {
          border-inline-start: 0;
        }
        .naif-status-matrix__row--summary > * {
          border-block-start: 0;
        }
        .naif-status-matrix__said {
          position: static;
          width: auto;
          height: auto;
          margin: 0;
          clip-path: none;
          white-space: normal;
          font: var(--nf-type-meta);
          color: var(--nf-text-secondary);
        }
      }

      /* Forced colours: the shapes stay, the plate and the box are edges,
         the picked cell is the system's highlight. */
      @media (forced-colors: active) {
        .naif-status-matrix__mark--unjudged {
          border: 1px solid CanvasText;
        }
        .naif-status-matrix__mark--off-subject {
          border-color: GrayText;
        }
        .naif-status-matrix__cell--picked {
          outline: 1px solid Highlight;
          outline-offset: -2px;
        }
        .naif-status-matrix__cell:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifStatusMatrix {
  protected readonly words = inject(NAIF_TEXT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  /** The checks, in the order they are read. */
  readonly rows = input<NaifMatrixAxis[]>([]);
  /** The subjects they are judged against. */
  readonly cols = input<NaifMatrixAxis[]>([]);
  /** The judgements. A pair with no cell takes `defaultState`. */
  readonly cells = input<NaifMatrixCell[]>([]);
  /**
   * What a pair with no cell means: `off-subject`, the weaker claim, unless
   * a missing cell means the reading never came (`unjudged`).
   */
  readonly defaultState = input<NaifMatrixState>('off-subject');
  /** The heading over the row labels. */
  readonly rowHeading = input('');
  /** A caption under the grid; it also leads the grid's name. */
  readonly label = input('');
  /**
   * What is said when there is nothing to draw. Unset: the words' "No
   * checks to show."; `''`: nothing, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** Roll-ups: the worst of each column along the bottom (`row`), of each row at the end (`col`). */
  readonly rollup = input<NaifMatrixRollup>('none');
  /** A roll-up line's name. Empty: the words' "Worst". */
  readonly rollupLabel = input('');
  /** Print each row's code (its `code`, else its `id`) before its label. */
  readonly rowIds = input(true, { transform: booleanAttribute });
  /** Rename a state, for another vocabulary. Unset: the words' (`provideNaifText`). */
  readonly stateText = input<Partial<Record<NaifMatrixState, string>> | null>(null);
  /** One tab stop with the arrows inside; Enter, Space or a click picks a cell. */
  readonly navigable = input(false, { transform: booleanAttribute });
  /** The picked cell, two-way. */
  readonly selected = model<NaifMatrixCellRef | null>(null);
  /** A key under the grid, naming every state the data uses. */
  readonly legend = input(false, { transform: booleanAttribute });
  /** The cell a click, Enter or Space acted on. */
  readonly cellActivate = output<NaifMatrixCellEvent>();

  /** Where the tab stop is, as indices into the drawn grid. */
  protected readonly cursor = signal<{ r: number; c: number }>({ r: 0, c: 0 });

  /** The declared judgements, by `row|col`. */
  private readonly index = computed(() => {
    const map = new Map<string, NaifMatrixCell>();
    for (const c of this.cells()) map.set(`${c.row}|${c.col}`, c);
    return map;
  });

  private readonly rollupAxis = computed<NaifMatrixAxis>(() => ({
    id: ROLLUP_ID,
    label: this.rollupLabel() || this.words.matrix.worst,
    kind: 'summary',
  }));

  /** The columns as drawn: the declared ones, then a roll-up if asked for. */
  protected readonly colsView = computed<NaifMatrixAxis[]>(() => {
    const cols = this.cols();
    const add = this.rollup() === 'col' || this.rollup() === 'both';
    return add && cols.length ? [...cols, this.rollupAxis()] : cols;
  });

  /** The rows as drawn, with the roll-up row last when asked for. */
  protected readonly rowsView = computed<NaifMatrixAxis[]>(() => {
    const rows = this.rows();
    const add = this.rollup() === 'row' || this.rollup() === 'both';
    return add && rows.length ? [...rows, this.rollupAxis()] : rows;
  });

  /** The states the data uses, worst first. */
  protected readonly statesPresent = computed<NaifMatrixState[]>(() => {
    const seen = new Set<NaifMatrixState>();
    for (const r of this.rowsView())
      for (const c of this.colsView()) seen.add(this.stateAt(r.id, c.id));
    return [...seen].sort((a, b) => RANK[b] - RANK[a]);
  });

  /** The grid's name: the caption, the counts, and what needs a look. */
  protected readonly ariaLabel = computed(() => {
    const counted = new Map<NaifMatrixState, number>();
    for (const row of this.rows())
      for (const col of this.cols()) {
        const s = this.declared(row.id, col.id);
        counted.set(s, (counted.get(s) ?? 0) + 1);
      }
    const worth: NaifMatrixState[] = ['critical', 'warning', 'unjudged'];
    const notes = worth
      .filter((s) => counted.get(s))
      .map((s) => `${this.numbers.format(counted.get(s)!)} ${this.word(s)}`)
      .join(', ');
    const head = this.label() ? `${this.label()}. ` : '';
    const count = this.words.matrix.count(
      this.numbers.format(this.rows().length),
      this.numbers.format(this.cols().length),
    );
    return `${head}${count}${notes ? `: ${notes}` : ''}`;
  });

  /** What is printed before a row's label: its code, its id, or nothing. */
  protected rowCode(row: NaifMatrixAxis): string | null {
    if (row.id === ROLLUP_ID || !this.rowIds()) return null;
    const code = row.code ?? row.id;
    return code.length ? code : null;
  }

  /** A cell's state: declared, rolled up, or the default. */
  protected stateAt(rowId: string, colId: string): NaifMatrixState {
    if (rowId === ROLLUP_ID && colId === ROLLUP_ID) {
      const all: NaifMatrixState[] = [];
      for (const r of this.rows()) for (const c of this.cols()) all.push(this.declared(r.id, c.id));
      return this.worst(all);
    }
    if (rowId === ROLLUP_ID) return this.worst(this.rows().map((r) => this.declared(r.id, colId)));
    if (colId === ROLLUP_ID) return this.worst(this.cols().map((c) => this.declared(rowId, c.id)));
    return this.declared(rowId, colId);
  }

  private declared(rowId: string, colId: string): NaifMatrixState {
    return this.index().get(`${rowId}|${colId}`)?.state ?? this.defaultState();
  }

  private worst(states: NaifMatrixState[]): NaifMatrixState {
    let out: NaifMatrixState = 'off-subject';
    for (const s of states) if (RANK[s] > RANK[out]) out = s;
    return out;
  }

  protected glyphFor(state: NaifMatrixState): NaifIconKey | null {
    return GLYPH[state];
  }

  /** A state's word, the consumer's where it gave one. */
  protected word(state: NaifMatrixState): string {
    return this.stateText()?.[state] ?? this.words.matrix.states[state];
  }

  /**
   * The cell's sentence: what a screen reader hears, and the line a narrow
   * container shows — one source, so the two never drift apart.
   */
  protected sentence(row: NaifMatrixAxis, col: NaifMatrixAxis): string {
    const state = this.stateAt(row.id, col.id);
    const detail = this.index().get(`${row.id}|${col.id}`)?.detail;
    const code = this.rowCode(row);
    const rowName = code ? `${code} ${row.label}` : row.label;
    const colName = col.id === ROLLUP_ID ? this.words.matrix.ofRow(col.label) : col.label;
    const summary =
      col.kind === 'summary' && col.id !== ROLLUP_ID ? ` (${this.words.matrix.summary})` : '';
    return `${rowName}, ${colName}${summary}: ${this.word(state)}${detail ? ` — ${detail}` : ''}`;
  }

  protected isCursor(r: number, c: number): boolean {
    const at = this.cursor();
    return at.r === r && at.c === c;
  }

  protected isPicked(rowId: string, colId: string): boolean {
    const sel = this.selected();
    return !!sel && sel.row === rowId && sel.col === colId;
  }

  protected activate(r: number, c: number): void {
    if (!this.navigable()) return;
    const row = this.rowsView()[r];
    const col = this.colsView()[c];
    if (!row || !col) return;
    this.cursor.set({ r, c });
    // Picking the picked one lets it go: the grid reads whole again.
    const already = this.isPicked(row.id, col.id);
    this.selected.set(already ? null : { row: row.id, col: col.id });
    this.cellActivate.emit({
      row,
      col,
      state: this.stateAt(row.id, col.id),
      cell: this.index().get(`${row.id}|${col.id}`) ?? null,
    });
  }

  protected onKeydown(event: KeyboardEvent, r: number, c: number): void {
    if (!this.navigable()) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.activate(r, c);
      return;
    }
    const rows = this.rowsView().length;
    const cols = this.colsView().length;
    // The arrows follow the reading: right to left, → is the previous column.
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: { r: number; c: number };
    switch (event.key) {
      case forward:
        next = { r, c: Math.min(c + 1, cols - 1) };
        break;
      case back:
        next = { r, c: Math.max(c - 1, 0) };
        break;
      case 'ArrowDown':
        next = { r: Math.min(r + 1, rows - 1), c };
        break;
      case 'ArrowUp':
        next = { r: Math.max(r - 1, 0), c };
        break;
      case 'Home':
        next = event.ctrlKey ? { r: 0, c: 0 } : { r, c: 0 };
        break;
      case 'End':
        next = event.ctrlKey ? { r: rows - 1, c: cols - 1 } : { r, c: cols - 1 };
        break;
      default:
        return;
    }
    event.preventDefault();
    this.focusCell(next.r, next.c);
  }

  private focusCell(r: number, c: number): void {
    this.cursor.set({ r, c });
    const row = this.rowsView()[r];
    const col = this.colsView()[c];
    if (!row || !col) return;
    // By the attribute, not a selector built from the consumer's ids.
    const want = `${row.id}/${col.id}`;
    const el = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-matrix-cell]'),
    ].find((n) => n.getAttribute('data-matrix-cell') === want);
    el?.focus();
  }
}
