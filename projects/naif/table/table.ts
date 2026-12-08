import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  LOCALE_ID,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  ɵNAIF_TABLE_STYLES as NAIF_TABLE_STYLES,
  ɵnaifIsEmpty as naifIsEmpty,
} from '@akcelik/naif/core';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A column of the table: its key in the row, its header word, its alignment and width. */
export interface NaifColumn {
  key: string;
  label: string;
  /** `end` for numbers; unset, a column of numbers aligns to the end on its own. */
  align?: 'start' | 'center' | 'end';
  /** The column's CSS width (`120px`, `22%`). */
  width?: string;
}

/** A row of the table: a record, read by the columns' keys. */
export type NaifRow = Record<string, unknown>;

/** What a cell template is given. */
export interface NaifCellContext {
  /** The row: `let-row`. */
  $implicit: NaifRow;
  /** The row again, by name: `let-row="row"`. */
  row: NaifRow;
  /** `row[column.key]`. */
  value: unknown;
  /** The column. */
  column: NaifColumn;
}

/**
 * A column's own cell, in place of its value as text, in `naif-table` and
 * `naif-datagrid` alike (UIStruct `[strctCell]`, K-61). The column's key is
 * the directive's value:
 *
 *   <ng-template naifCell="state" let-row let-value="value">
 *     <naif-badge [status]="row['ok'] ? 'success' : 'critical'">{{ value }}</naif-badge>
 *   </ng-template>
 */
@Directive({ selector: '[naifCell]' })
export class NaifCellDef {
  /** The column's key. */
  readonly key = input.required<string>({ alias: 'naifCell' });
  /** @internal */
  readonly template = inject<TemplateRef<NaifCellContext>>(TemplateRef);
}

/**
 * A simple table (UIStruct `strct-table`, decision K-53): a few columns, the
 * rows as they come — no sorting, selection, paging or tools; the datagrid
 * (`naif-datagrid`) is the one for those. It reads as the datagrid does
 * (spec §12): a sheet lifted by its shadow, the head on the band in LABELs, the rows
 * on `line-row`, the cells on the datagrid's padding and type, which follow
 * the density.
 *
 *   <naif-table label="Hosts" [columns]="columns" [rows]="hosts" hover />
 *   <naif-table [columns]="columns" [rows]="rows">
 *     <ng-template naifCell="state" let-row>…</ng-template>
 *   </naif-table>
 *
 * - A cell says `row[key]`: a number through `Intl.NumberFormat`, nothing as
 *   a quiet "—". A column of numbers with no `align` aligns to the end.
 *   The first column is the row's header (`th scope="row"`).
 * - `hover` gives the row under the pointer the hover tone. `striped` is
 *   kept from UIStruct's API and draws nothing: rows are told apart by
 *   `line-row`, and the band's tone belongs to the head (K-53).
 * - `loading`: the 2 px line under the head; with no rows yet, "Loading
 *   items…" in their place (`naif-empty-state`); with rows, they stay. No skeleton.
 * - No rows: `naif-empty-state` in their place, saying `emptyText`.
 * - Wider than its place, the table scrolls sideways inside the frame, and
 *   the scroll is then a named region that takes the keyboard.
 *
 * `rowState` fixes a row's look (`hover`) for documentation, as
 * `data-naif-state` does elsewhere.
 */
@Component({
  selector: 'naif-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifLoadingLine, NaifEmptyState],
  template: `<div
      #scroll
      class="naif-table__scroll"
      [attr.tabindex]="scrolls() ? 0 : null"
      [attr.role]="scrolls() ? 'region' : null"
      [attr.aria-label]="scrolls() ? name() : null"
    >
      <table
        class="naif-datagrid__table"
        [attr.aria-label]="name()"
        [attr.aria-busy]="loading() ? 'true' : null"
      >
        <colgroup>
          @for (c of columns(); track c.key) {
            <col [style.width]="c.width ?? null" />
          }
        </colgroup>
        <thead #head>
          <tr class="naif-datagrid__head">
            @for (c of columns(); track c.key) {
              <th
                scope="col"
                [class.naif-datagrid__end]="alignOf(c) === 'end'"
                [class.naif-table__center]="alignOf(c) === 'center'"
              >
                {{ c.label }}
              </th>
            }
          </tr>
        </thead>
        @if (rows().length) {
          <tbody>
            @for (row of rows(); track $index) {
              <tr
                [class.naif-datagrid__row]="hover()"
                [attr.data-naif-state]="rowState()?.(row, $index) || null"
              >
                @for (c of columns(); track c.key; let first = $first) {
                  @if (first) {
                    <th
                      scope="row"
                      [class.naif-datagrid__end]="alignOf(c) === 'end'"
                      [class.naif-table__center]="alignOf(c) === 'center'"
                    >
                      <ng-container
                        [ngTemplateOutlet]="cell"
                        [ngTemplateOutletContext]="{ $implicit: row, column: c }"
                      />
                    </th>
                  } @else {
                    <td
                      [class.naif-datagrid__end]="alignOf(c) === 'end'"
                      [class.naif-table__center]="alignOf(c) === 'center'"
                    >
                      <ng-container
                        [ngTemplateOutlet]="cell"
                        [ngTemplateOutletContext]="{ $implicit: row, column: c }"
                      />
                    </td>
                  }
                }
              </tr>
            }
          </tbody>
        }
      </table>
    </div>
    <naif-loading-line class="naif-table__loading" [active]="loading()" [label]="words.loading" />
    @if (!rows().length) {
      <div class="naif-table__message">
        @if (loading()) {
          <naif-empty-state [level]="null" variant="loading" [delayed]="false" [line]="false" />
        } @else if (emptyText() !== '') {
          <naif-empty-state [level]="null" variant="empty" [title]="emptyText() ?? words.noData" />
        }
      </div>
    }
    <ng-template #cell let-row let-c="column">
      @if (templateOf(c.key); as tpl) {
        <ng-container
          [ngTemplateOutlet]="tpl"
          [ngTemplateOutletContext]="{ $implicit: row, row, value: row[c.key], column: c }"
        />
      } @else if (isEmpty(row[c.key])) {
        <span class="naif-datagrid__empty">—</span>
      } @else {
        <!-- A value is data and reads in its own direction (D-3, K-58). -->
        <bdi>{{ textOf(row[c.key]) }}</bdi>
      }
    </ng-template>`,
  host: {
    class: 'naif-table',
  },
  styles: [
    NAIF_TABLE_STYLES,
    `
      /* A list of data on a sheet, lifted by its shadow (spec §6, §12, K-80). */
      .naif-table {
        position: relative;
        display: block;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-table__scroll {
        overflow-x: auto;
        font: var(--nf-type-cell);
      }
      .naif-table__scroll:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-datagrid__table .naif-table__center {
        text-align: center;
      }
      /* The loading line lies on the head's lower edge. */
      .naif-table > .naif-table__loading {
        position: absolute;
        top: var(--naif-table-head, 0px);
        right: 0;
        left: 0;
        z-index: 1;
      }
      .naif-table__message {
        min-width: 0;
      }

      @media (forced-colors: active) {
        .naif-table,
        .naif-datagrid__head > * {
          border-color: CanvasText;
        }
        .naif-datagrid__row:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-table__scroll:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -3px;
        }
      }
    `,
  ],
})
export class NaifTable {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** The columns, in order. */
  readonly columns = input.required<NaifColumn[]>();
  /** The rows, as they are to be shown. */
  readonly rows = input.required<NaifRow[]>();
  /** Kept from UIStruct's API; draws nothing: rows are told apart by their line (K-53). */
  readonly striped = input(false, { transform: booleanAttribute });
  /** The row under the pointer takes the hover tone. */
  readonly hover = input(false, { transform: booleanAttribute });
  /**
   * Said in the rows' place when there are none. Unset: the words' "No
   * data"; `''`: nothing, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** The data is on its way: the line under the head; with no rows, the loading state. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The table's name, and its scroll's when it scrolls. Empty: the words' "Table". */
  readonly label = input('');
  /** A row's fixed look (`hover`), for documentation. */
  readonly rowState = input<((row: NaifRow, index: number) => string | null) | null>(null);

  private readonly cells = contentChildren(NaifCellDef);
  private readonly cellMap = computed(() => {
    const map = new Map<string, TemplateRef<NaifCellContext>>();
    for (const c of this.cells()) map.set(c.key(), c.template);
    return map;
  });
  private readonly number = computed(() => new Intl.NumberFormat(this.locale));
  private readonly scrollEl = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly headEl = viewChild<ElementRef<HTMLElement>>('head');
  /** Wider than its place: the scroll takes the keyboard, so it can be read. */
  protected readonly scrolls = signal(false);
  protected readonly name = computed(() => this.label() || this.words.table);

  /** Columns whose every value is a number, and that say no alignment of their own. */
  private readonly numeric = computed(() => {
    const out = new Set<string>();
    const rows = this.rows();
    for (const c of this.columns()) {
      if (c.align) continue;
      const values = rows.map((r) => r[c.key]).filter((v) => !naifIsEmpty(v));
      if (values.length && values.every((v) => typeof v === 'number')) out.add(c.key);
    }
    return out;
  });

  constructor() {
    const view = this.host.ownerDocument.defaultView;
    let observer: ResizeObserver | null = null;
    afterNextRender(() => {
      const scroll = this.scrollEl()?.nativeElement;
      const head = this.headEl()?.nativeElement;
      if (!scroll || !head || !view || typeof view.ResizeObserver !== 'function') return;
      const measure = () => {
        this.host.style.setProperty('--naif-table-head', `${head.offsetHeight}px`);
        this.scrolls.set(scroll.scrollWidth > scroll.clientWidth);
      };
      observer = new view.ResizeObserver(measure);
      observer.observe(scroll);
      observer.observe(head);
      const table = scroll.querySelector('table');
      if (table) observer.observe(table);
      measure();
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }

  protected alignOf(column: NaifColumn): 'start' | 'center' | 'end' {
    return column.align ?? (this.numeric().has(column.key) ? 'end' : 'start');
  }

  protected templateOf(key: string): TemplateRef<NaifCellContext> | null {
    return this.cellMap().get(key) ?? null;
  }

  protected isEmpty(value: unknown): boolean {
    return naifIsEmpty(value);
  }

  protected textOf(value: unknown): string {
    return typeof value === 'number' ? this.number().format(value) : String(value);
  }
}
