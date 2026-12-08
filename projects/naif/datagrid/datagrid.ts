import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  NgZone,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { Subject } from 'rxjs';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCheckbox } from '@akcelik/naif/checkbox';
import { NaifSelect } from '@akcelik/naif/combobox';
import { NaifField, NaifFieldSuffix, NaifInput } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifLoadingLine, naifDelayed } from '@akcelik/naif/loading-line';
import {
  NaifDropdown,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifMenuItem,
  NaifMenuService,
} from '@akcelik/naif/dropdown';
import { NaifMeter } from '@akcelik/naif/meter';
import { NaifPopover, NaifPopoverTrigger } from '@akcelik/naif/popover';
import { NaifSegmented, NaifSegmentedOption } from '@akcelik/naif/segmented';
import {
  type NaifControlSize,
  ɵnaifBrowserMenu as naifBrowserMenu,
  ɵnaifIsEmpty as naifIsEmpty,
  ɵnaifMenuKey as naifMenuKey,
  ɵNAIF_TABLE_STYLES as NAIF_TABLE_STYLES,
  ɵnaifWarn as naifWarn,
  ɵnaifStored as naifStored,
  ɵnaifWriteUiStruct as naifWriteUiStruct,
  ɵNAIF_UISTRUCT_WRITE_BACK as NAIF_UISTRUCT_WRITE_BACK,
  ɵnaifLocalStorage as naifLocalStorage,
  NAIF_STALE,
  ɵnaifHeard as naifHeard,
} from '@akcelik/naif/core';
import { NaifProblem, NaifEmptyState, NAIF_EMPTY_STATE_TEXT } from '@akcelik/naif/empty-state';

import { NaifCellContext, NaifCellDef } from '@akcelik/naif/table';
import { NaifTooltip, NaifTooltipHandle, NaifTooltips } from '@akcelik/naif/tooltip';
import {
  NAIF_DATAGRID_TEXT,
  NAIF_DATAGRID_TEXT_EN,
  NaifDatagridLabels,
  naifDatagridStateText,
} from './datagrid-text';
import {
  NAIF_DATAGRID_CLIENT_LIMIT,
  NAIF_DATAGRID_DEFAULTS,
  NaifDatagridBulkAction,
  NaifDatagridBulkEvent,
  NaifDatagridCellEdit,
  NaifDatagridColumn,
  NaifDatagridColumnState,
  NaifDatagridFilters,
  NaifDatagridFiltering,
  NaifDatagridGrouping,
  NaifDatagridLazyState,
  NaifDatagridPane,
  NaifDatagridPaging,
  NaifDatagridScope,
  NaifDatagridSection,
  NaifDatagridSegment,
  NaifDatagridSelection,
  NaifDatagridSort,
  NaifDatagridState,
  NaifDatagridStatus,
  NaifDatagridVirtual,
  NaifRowId,
  naifDatagridCompare,
  naifDatagridKeepOrder,
  naifDatagridSegments,
  naifDatagridSort,
  naifDatagridSortValueOf,
  naifDatagridValueOf,
} from './datagrid-model';
import {
  NaifDatagridActionBar,
  NaifDatagridActionBarCaption,
  NaifDatagridActionCell,
  NaifDatagridEmpty,
  NaifDatagridEmptyContext,
  NaifDatagridEmptyReason,
  NaifDatagridFooter,
  NaifDatagridGroupView,
  NaifDatagridRowAction,
  NaifDatagridSectionHeader,
  NaifDatagridToolbarEnd,
  NaifDetailPaneTitle,
  NaifGroupHeaderDef,
  NaifRowDetailDef,
} from './datagrid-slots';
import { XlsxValue, buildXlsx } from './xlsx';
import { NaifFillWatch, naifFillRoom } from './datagrid-fill';

/** Above this many shown rows the header is held and the rows scroll inside the sheet (spec §12). */
const FIXED_HEADER_ROWS = 20;
/** The narrowest a column can be dragged, px. */
const MIN_COLUMN_WIDTH = 40;
/** A stated column width that can cap a `singleLine` cell: a length, not a share. */
const CAP_LENGTH = /^\d+(?:\.\d+)?(?:px|r?em|ch)$/;
/** The cells of a row that hold an affordance, not a value: never cut. */
const UNCUT =
  '.naif-datagrid__check, .naif-datagrid__util, .naif-datagrid__action, .naif-datagrid__filler';

/** A cell's or its own line's words run past its edge. */
function isCut(cell: HTMLElement): boolean {
  if (cell.scrollWidth > cell.clientWidth) return true;
  // The sub-line and a link clip their own words, past the cell's sight.
  for (const part of cell.querySelectorAll<HTMLElement>('.naif-datagrid__sub, .naif-button--link'))
    if (part.scrollWidth > part.clientWidth) return true;
  return false;
}

/** The focus came from the keyboard (a pointer's focus shows no tooltip). */
function keyboardFocus(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** What a cell shows, on one line: not its words for the ear alone; the sub-line after a space. */
function cellWords(cell: Element): string {
  let out = '';
  const walk = (node: Node): void => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) out += child.textContent ?? '';
      else if (child instanceof Element && !child.classList.contains('naif-datagrid__sr')) {
        if (child.classList.contains('naif-datagrid__sub')) out += ' ';
        walk(child);
      }
    }
  };
  walk(cell);
  return out.replace(/\s+/g, ' ').trim();
}

/** Layers inside the grid whose Esc is their own: a menu, a panel, a dialog. */
const INNER_LAYERS =
  'dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [popover], .naif-layer';

/** What a cell says, worked out once per row and column. */
interface CellView {
  /** The words; null draws the quiet "—" (or the column's `emptyText`). */
  text: string | null;
  unit: string | null;
  sub: string | null;
  status: NaifDatagridStatus | null;
  /** The meter's percentage, when the column draws one. */
  meter: number | null;
  threshold: number | null;
  /** Past the threshold: said in words too, not only in colour. */
  over: boolean;
}

/** A run of consecutive columns: one `<colgroup>`, one cell of the group row. */
interface ColumnRun<T> {
  group: string | null;
  columns: NaifDatagridColumn<T>[];
}

/** One body item: a data row, or a group header (`grouping`). */
interface BodyItem<T> {
  key: unknown;
  row?: T;
  group?: NaifDatagridGroupView;
}

/** One `<tbody>`: an optional section header row, then its items. */
interface BodySegment<T> {
  key: string;
  section: NaifDatagridSection | null;
  items: BodyItem<T>[];
  rows: T[];
}

/** Tree mode: each shown row's depth, whether it has children and whether they show. */
interface TreeMeta {
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** `virtual` and `pane` take the bare flag, `true`, or the object that configures them. */
function objectOrBoolean<O extends object>(
  value: boolean | '' | O | null | undefined,
): boolean | O {
  return typeof value === 'object' && value !== null ? value : booleanAttribute(value);
}

let nextGrid = 0;

/**
 * The datagrid (spec §12, UIStruct `strct-datagrid`, K-61): a list of data
 * on a sheet — `surface-sheet` lifted by `sheet-shadow` — in four layers, top to
 * bottom: the toolbar, the header on the band, the rows on `line-row`, the
 * footer band with the range, the selection and the pages. Picking a row
 * opens nothing over the rows: the footer says how many are picked and holds
 * their actions, and stays in sight while they are (K-82).
 * UIStruct's inputs, outputs, slots and methods, drawn the Naif way:
 *
 *   <naif-datagrid caption="Virtual machines" [columns]="columns" [rows]="vms()" rowId="id"
 *       [selection]="{ enabled: true }" [(selectedIds)]="picked" [paging]="{ pageSize: 10 }"
 *       [filtering]="{ quick: true }" [state]="{ sync: true }" (syncChange)="reload()">
 *     <button naif-button naifDatagridActionBar (click)="migrate()">Live migrate</button>
 *     <ng-template naifCell="state" let-vm> … </ng-template>
 *     <ng-template naifRowDetail let-vm> … </ng-template>
 *   </naif-datagrid>
 *
 * - A real `<table>`: `th scope="col"`, a group row of `scope="colgroup"`
 *   over `<colgroup>`s, the first column as the row's header, `aria-sort`
 *   on the sorted column; sorting is a native button in its `th`.
 * - Numbers right-aligned and tabular, the unit in its own quiet span; host,
 *   ID and path mono 12.5; an empty value is a quiet "—". A threshold breach
 *   colours only its own cell, the meter's fill too.
 * - Density (K-15, K-17): `dense` (UIStruct's `compact`) writes
 *   `data-naif-density="compact"` on the grid; without it the grid follows
 *   the page.
 * - Large data (mandatory): up to 500 rows the grid sorts, filters, searches
 *   and pages on the client; above that, when the page listens to
 *   `(lazyLoad)`, or with `paging.lazy`, it shows the rows it is given and
 *   asks for others with one `(lazyLoad)`.
 * - Live data (mandatory): rows keep their identity by `rowId`, so new rows
 *   and values keep the selection, the focus and the scroll; while the
 *   pointer or the focus is on the rows, an update does not move them — the
 *   sort is applied again when the user leaves.
 * - Loading and nothing (spec §19): after `--nf-delay-loading` a 2 px line
 *   runs under the header band; no skeleton. The rows keep the last data
 *   ("Refreshing…" in the footer). With no rows the state component stands in
 *   their place under the head.
 * - Over 20 rows the header is held (`position: sticky`) and the rows scroll
 *   inside the sheet, at most 20 rows high unless `maxHeight` says.
 *
 * `rowState` fixes a row's look (`hover`, `focus`) for documentation, as
 * `data-naif-state` does elsewhere.
 *
 * UIStruct's own class names (`naif-dg`, `naif-dg__sortbtn`, `naif-dg__pane` …)
 * ride as second classes on the elements that do the same job, for pages
 * and tests written on UIStruct (K-69). They are hooks only: no style reads
 * them, and they are not public API.
 */
@Component({
  selector: 'naif-datagrid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // A refresh that failed leaves stale rows: what draws a value in them —
  // a meter, a status — draws it stale (review R-29).
  providers: [{ provide: NAIF_STALE, useFactory: () => inject(NaifDatagrid).failed }],
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    NaifButton,
    NaifCheckbox,
    NaifSelect,
    NaifField,
    NaifFieldSuffix,
    NaifIcon,
    NaifInput,
    NaifLoadingLine,
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownTrigger,
    NaifMeter,
    NaifPopover,
    NaifPopoverTrigger,
    NaifSegmented,
    NaifEmptyState,
    NaifTooltip,
    NaifDatagridActionCell,
  ],
  viewProviders: [{ provide: NAIF_EMPTY_STATE_TEXT, useFactory: naifDatagridStateText }],
  template: `<span class="naif-datagrid__sr naif-datagrid__said" aria-live="polite">{{
      said()
    }}</span>
    <!-- K-83: the quick filter is a quiet field — no plate at rest, the
         plate under the pointer, the accent's tint in the hand, the plate
         kept while it holds words. "12 / 214" stands inside it, at its end:
         the field keeps its width, nothing beside it moves. -->
    <ng-template #quickFilterField>
      <naif-field
        class="naif-datagrid__search"
        [class.naif-datagrid__search--end]="quickFilterAlign() === 'end'"
        [class.naif-datagrid__search--on]="!!search()"
        [label]="L().quickFilter"
        [size]="fieldSize()"
        labelHidden
      >
        <input
          naif-input
          type="search"
          role="searchbox"
          autocomplete="off"
          spellcheck="false"
          [placeholder]="L().quickFilter"
          [value]="quickFilter()"
          (input)="onQuickFilter($event)"
        />
        @if (filterNote(); as note) {
          <span naifFieldSuffix class="naif-datagrid__filter-note" dir="ltr">{{ note }}</span>
        }
      </naif-field>
    </ng-template>
    @if (hasToolbar()) {
      <div class="naif-datagrid__toolbar">
        @if (quickFilterable() && quickFilterAlign() === 'start') {
          <ng-container [ngTemplateOutlet]="quickFilterField" />
        }
        @if (scopes().length) {
          <naif-segmented
            class="naif-datagrid__filters"
            [ariaLabel]="scopeAriaLabel() || L().filterBy"
            [options]="scopeOptions()"
            [value]="activeScope()"
            (valueChange)="setScope($event)"
          />
        }
        <ng-content select="[naifDatagridActionBarCaption]" />
        <ng-content select="[naifDatagridActionBar]" />
        @if (hasBulkGroup()) {
          <!-- K-82: the selection's actions stand in the toolbar at all times,
               on while rows they apply to are picked, off with the reason
               otherwise; nothing comes or goes, nothing moves. -->
          <div class="naif-datagrid__bulk" role="group" [attr.aria-label]="L().selection">
            @for (b of bulkState(); track b.action.id) {
              <button
                naif-button
                [variant]="b.action.tone === 'critical' ? 'critical' : 'neutral'"
                [disabled]="b.off"
                [disabledReason]="b.reason"
                (click)="runBulk(b.action)"
              >
                {{ b.action.label }}
              </button>
            }
            @if (selectAllOffer(); as offer) {
              <button
                naif-button
                variant="flat"
                class="naif-datagrid__select-all"
                [disabled]="offer.off"
                [disabledReason]="offer.reason"
                [attr.aria-label]="offer.label"
                (click)="selectAllFiltered()"
              >
                <!-- As wide as its widest count: typing in the quick filter
                     changes the number, never the button's width (K-83). -->
                <span class="naif-datagrid__steady" [attr.data-widest]="offer.widest"
                  ><span>{{ offer.label }}</span></span
                >
              </button>
            }
            <button
              naif-button
              variant="flat"
              class="naif-datagrid__clear"
              [disabled]="!selecting()"
              [disabledReason]="selecting() ? '' : nothingSelected()"
              (click)="clearSelection()"
            >
              {{ L().clearSelection }}
            </button>
          </div>
        }
        @if (quickFilterable() && quickFilterAlign() === 'end') {
          <!-- At the end, with the tools: a way to look at the rows, as the
               columns and the density are; the actions keep the start. -->
          <ng-container [ngTemplateOutlet]="quickFilterField" />
        }
        <div class="naif-datagrid__tools naif-dg__actions">
          @if (!hasFooter()) {
            <span class="naif-datagrid__note" aria-live="polite">{{ note() }}</span>
          }
          <ng-content select="[naifDatagridToolbarEnd]" />
          @if (columnChooser()) {
            <button
              naif-button
              variant="flat"
              icon="columns"
              iconOnly
              [disabled]="footerActionsDisabled()"
              [attr.aria-label]="L().chooseColumns"
              [naifTooltip]="L().chooseColumns"
              [naifDropdownTrigger]="columnsMenu"
            ></button>
          }
          @if (densityToggle()) {
            <button
              naif-button
              variant="flat"
              icon="density"
              iconOnly
              [attr.aria-label]="L().compactRows"
              [naifTooltip]="L().compactRows"
              [attr.aria-pressed]="isCompact() ? 'true' : 'false'"
              (click)="toggleDensity()"
            ></button>
          }
          @if (sync()) {
            <button
              naif-button
              variant="flat"
              icon="refresh"
              iconOnly
              [disabled]="footerActionsDisabled()"
              [attr.aria-label]="L().refresh"
              [naifTooltip]="L().refresh"
              (click)="syncChange.emit()"
            ></button>
          }
        </div>
        <naif-dropdown
          #columnsMenu
          [ariaLabel]="L().columns"
          [placement]="{ side: 'below', align: 'end' }"
        >
          @for (c of hideable(); track c.key) {
            <button
              naifDropdownItem
              class="naif-datagrid__column-item"
              [attr.role]="'menuitemcheckbox'"
              [attr.aria-checked]="isShown(c) ? 'true' : 'false'"
              [icon]="isShown(c) ? 'check' : undefined"
              (click)="toggleColumn(c.key, !isShown(c))"
            >
              {{ c.label }}
            </button>
          }
        </naif-dropdown>
      </div>
    }
    @if (problemLine(); as p) {
      <div class="naif-datagrid__problem">
        <naif-empty-state
          [level]="null"
          [variant]="p.kind === 'partial' ? 'partial' : 'stale'"
          [noun]="noun()"
          [source]="p.source ?? ''"
          [since]="p.since ?? null"
          [asOf]="p.asOf ?? null"
          [description]="p.description ?? ''"
          [retryable]="(p.retryable ?? true) && retryHeard()"
          [live]="false"
          (retry)="retry.emit()"
        />
      </div>
    }
    @if (hasEditableColumn()) {
      <span class="naif-datagrid__sr" [id]="editHintId">{{ L().editCellInstructions }}</span>
    }
    <div
      class="naif-datagrid__layout naif-dg__layout"
      [class.naif-datagrid__layout--paned]="paneOpen()"
      [class.naif-datagrid__layout--takeover]="paneOpen() && narrowPane()"
      [style.--naif-datagrid-list-w]="paneListWidth()"
    >
      <!-- UIStruct's __scroll is the list beside the pane, the layout's
           child: here that is the list, which holds the scroll. -->
      <div class="naif-datagrid__list naif-dg__scroll">
        <div class="naif-datagrid__body">
          <div
            #scroll
            class="naif-datagrid__scroll"
            [class.naif-datagrid__scroll--fixed]="fixed()"
            [style.max-height]="scrollMaxHeight()"
            [attr.tabindex]="scrollFocusable() ? 0 : null"
            [attr.role]="scrollFocusable() ? 'region' : null"
            [attr.aria-label]="scrollFocusable() ? scrollName() || null : null"
            [attr.aria-labelledby]="
              scrollFocusable() && !scrollName() ? ariaLabelledby() || null : null
            "
            (pointerenter)="pointerIn.set(true)"
            (pointerleave)="pointerIn.set(false)"
            (scroll)="onScroll($event)"
          >
            <table
              class="naif-datagrid__table naif-dg"
              [class.naif-datagrid__table--fixed]="widthsApplied()"
              [style.min-width]="widthsApplied() ? '100%' : tableMinWidth()"
              [style.width.px]="widthsApplied() ? fixedWidth() : null"
              [attr.role]="tableRole()"
              [attr.aria-rowcount]="ariaRowCount()"
              [attr.aria-label]="ariaLabel() || null"
              [attr.aria-labelledby]="tableLabelledBy()"
              [attr.aria-busy]="loading() || loadingMore() ? 'true' : null"
            >
              @if (caption()) {
                <caption class="naif-datagrid__caption" [id]="captionId">
                  {{
                    caption()
                  }}
                </caption>
              }
              @for (u of utilityCols(); track u) {
                <colgroup>
                  <col
                    [class]="'naif-datagrid__col-' + u.slice(1)"
                    [style.width.px]="utilWidth(u)"
                  />
                </colgroup>
              }
              @for (run of runs(); track $index) {
                <colgroup>
                  @for (c of run.columns; track c.key) {
                    <col [style.width]="colWidth(c)" />
                  }
                </colgroup>
              }
              @if (canActions()) {
                <colgroup>
                  <col class="naif-datagrid__col-action" [style.width.px]="utilWidth('@actions')" />
                </colgroup>
              }
              @if (widthsApplied()) {
                <colgroup>
                  <col class="naif-datagrid__col-filler" />
                </colgroup>
              }
              <thead #head>
                @if (grouped()) {
                  <tr class="naif-datagrid__groups">
                    @for (u of utilityCols(); track u) {
                      <td class="naif-datagrid__util"></td>
                    }
                    @for (run of runs(); track $index) {
                      @if (run.group) {
                        <!-- A group's name starts where the group does, whatever its
                             first column's alignment (the reference; K-21). -->
                        <th
                          scope="colgroup"
                          class="naif-datagrid__start"
                          [attr.colspan]="run.columns.length"
                        >
                          {{ run.group }}
                        </th>
                      } @else {
                        <td [attr.colspan]="run.columns.length"></td>
                      }
                    }
                    @if (canActions()) {
                      <td class="naif-datagrid__action"></td>
                    }
                    @if (widthsApplied()) {
                      <td class="naif-datagrid__filler" aria-hidden="true"></td>
                    }
                  </tr>
                }
                <tr class="naif-datagrid__head">
                  @if (canDetail()) {
                    <th
                      scope="col"
                      class="naif-datagrid__util"
                      data-col="@detail"
                      [class.naif-datagrid__sticky]="stickyActive()"
                      [style.inset-inline-start.px]="stickyStart('@detail')"
                    >
                      <span class="naif-datagrid__sr">{{ L().detailColumn }}</span>
                    </th>
                  }
                  @if (canExpand()) {
                    <th
                      scope="col"
                      class="naif-datagrid__util"
                      data-col="@expand"
                      [class.naif-datagrid__sticky]="stickyActive()"
                      [style.inset-inline-start.px]="stickyStart('@expand')"
                    >
                      <span class="naif-datagrid__sr">{{ L().expandColumn }}</span>
                    </th>
                  }
                  @if (hasSelectionColumn()) {
                    <th
                      scope="col"
                      class="naif-datagrid__check naif-dg__sel"
                      data-col="@sel"
                      [class.naif-datagrid__sticky]="stickyActive()"
                      [style.inset-inline-start.px]="stickyStart('@sel')"
                    >
                      @if (mode() === 'multiple') {
                        <naif-checkbox
                          #all
                          [checked]="allPageSelected()"
                          [indeterminate]="somePageSelected()"
                          [aria-label]="L().selectAll"
                          (checkedChange)="toggleAll()"
                        />
                      } @else {
                        <span class="naif-datagrid__sr">{{ L().selectColumn }}</span>
                      }
                    </th>
                  }
                  @for (c of shownColumns(); track c.key) {
                    <th
                      scope="col"
                      [attr.data-col]="c.key"
                      [class.naif-datagrid__start]="starts(c)"
                      [class.naif-datagrid__end]="align(c) === 'end'"
                      [class.naif-datagrid__center]="align(c) === 'center'"
                      [class.naif-datagrid__sorted]="sortMark() && sort()?.key === c.key"
                      [class.naif-datagrid__sortable]="c.sortable"
                      [class.naif-datagrid__drop]="c.key === dropKey()"
                      [class.naif-datagrid__sticky]="isSticky(c)"
                      [class.naif-datagrid__sticky-last]="c.key === lastStickyKey()"
                      [style.inset-inline-start.px]="stickyStart(c.key)"
                      [attr.aria-sort]="ariaSort(c)"
                      [attr.draggable]="reorderable() ? 'true' : null"
                      (dragstart)="onColumnDragStart(c.key, $event)"
                      (dragover)="onColumnDragOver(c.key, $event)"
                      (drop)="onColumnDrop(c.key, $event)"
                      (dragend)="onColumnDragEnd()"
                    >
                      <span class="naif-datagrid__hd naif-dg__hd">
                        @if (c.sortable) {
                          <button
                            type="button"
                            class="naif-datagrid__sort naif-dg__sortbtn"
                            (click)="sortBy(c.key)"
                          >
                            @if (align(c) === 'end') {
                              <span
                                class="naif-datagrid__arrow"
                                [attr.data-dir]="arrow(c)"
                                aria-hidden="true"
                              ></span>
                            }
                            <span>{{ c.label }}</span>
                            @if (align(c) !== 'end') {
                              <span
                                class="naif-datagrid__arrow"
                                [attr.data-dir]="arrow(c)"
                                aria-hidden="true"
                              ></span>
                            }
                          </button>
                        } @else if (c.labelHidden) {
                          <span class="naif-datagrid__sr">{{ c.label }}</span>
                        } @else {
                          <span class="naif-datagrid__hd-label">{{ c.label }}</span>
                        }
                        @if (c.filterable || c.filterOptions) {
                          <naif-popover
                            class="naif-datagrid__filter"
                            placement="bottom-start"
                            trap
                            [ariaLabel]="L().filterColumn + ': ' + c.label"
                          >
                            <button
                              naifPopoverTrigger
                              type="button"
                              class="naif-datagrid__filter-button"
                              [class.naif-datagrid__filter-button--on]="hasFilter(c.key)"
                              [attr.aria-label]="L().filterColumn + ': ' + c.label"
                            >
                              <naif-icon name="filter" />
                            </button>
                            <div class="naif-datagrid__filter-panel">
                              @if (c.filterOptions; as opts) {
                                @for (opt of opts; track $index) {
                                  <naif-checkbox
                                    [checked]="optionChecked(c.key, opt)"
                                    (checkedChange)="toggleFilterOption(c.key, opt)"
                                    >{{ opt }}</naif-checkbox
                                  >
                                }
                              } @else {
                                <naif-field
                                  [label]="L().filterColumn + ': ' + c.label"
                                  labelHidden
                                  size="sm"
                                >
                                  <input
                                    naif-input
                                    type="text"
                                    autocomplete="off"
                                    [placeholder]="L().filterPlaceholder"
                                    [value]="textFilter(c.key)"
                                    (input)="onTextFilter(c.key, $event)"
                                  />
                                </naif-field>
                              }
                              <button
                                naif-button
                                variant="flat"
                                size="sm"
                                [disabled]="!hasFilter(c.key)"
                                (click)="clearFilter(c.key)"
                              >
                                {{ L().clearFilter }}
                              </button>
                            </div>
                          </naif-popover>
                        }
                      </span>
                      @if (canResize(c)) {
                        <!-- A separator, not a bare div: a column is resized
                             with the keys too. -->
                        <div
                          class="naif-datagrid__resize"
                          role="separator"
                          aria-orientation="vertical"
                          tabindex="0"
                          [attr.aria-label]="L().resizeColumn(c.label)"
                          [attr.aria-valuenow]="separatorValue(c.key)"
                          [attr.aria-valuemin]="minColumnWidth"
                          (pointerdown)="onResizeStart($event, c.key)"
                          (keydown)="onResizeKey($event, c.key)"
                          (dblclick)="resetWidth(c.key)"
                        ></div>
                      }
                    </th>
                  }
                  @if (canActions()) {
                    <th scope="col" class="naif-datagrid__action" data-col="@actions">
                      <span class="naif-datagrid__sr">{{ L().actions }}</span>
                    </th>
                  }
                  @if (widthsApplied()) {
                    <td class="naif-datagrid__filler" aria-hidden="true"></td>
                  }
                </tr>
              </thead>
              @if (topPad() > 0) {
                <tbody class="naif-datagrid__spacer" aria-hidden="true">
                  <tr>
                    <td [attr.colspan]="span()" [style.height.px]="topPad()"></td>
                  </tr>
                </tbody>
              }
              @for (segment of segments(); track segment.key) {
                <tbody>
                  @if (segment.section; as section) {
                    <tr class="naif-datagrid__section">
                      <th scope="rowgroup" [attr.colspan]="span()">
                        @if (sectionTemplate(); as tpl) {
                          <ng-container
                            [ngTemplateOutlet]="tpl"
                            [ngTemplateOutletContext]="{
                              $implicit: section,
                              section,
                              rows: segment.rows,
                            }"
                          />
                        } @else {
                          <span class="naif-datagrid__section-label">{{ section.title }}</span>
                          @if (section.description) {
                            <span class="naif-datagrid__sr">{{ ' ' }}</span>
                            <span class="naif-datagrid__section-meta">{{
                              section.description
                            }}</span>
                          }
                        }
                      </th>
                    </tr>
                  }
                  @for (it of segment.items; track it.key) {
                    @if (it.group; as grp) {
                      <tr class="naif-datagrid__group naif-dg__grouprow">
                        @if (groupSelect() && mode() === 'multiple') {
                          <td class="naif-datagrid__check naif-dg__sel">
                            <naif-checkbox
                              [checked]="groupAllSelected(grp.key)"
                              [indeterminate]="groupSomeSelected(grp.key)"
                              [aria-label]="L().selectAllInGroup(grp.label)"
                              (checkedChange)="toggleGroupSelection(grp.key)"
                            />
                          </td>
                        }
                        <th
                          scope="rowgroup"
                          [attr.colspan]="
                            groupSelect() && mode() === 'multiple' ? span() - 1 : span()
                          "
                        >
                          <button
                            type="button"
                            class="naif-datagrid__group-button"
                            [class.naif-datagrid__twist--open]="!grp.collapsed"
                            [attr.aria-expanded]="!grp.collapsed"
                            (click)="toggleGroup(grp.key)"
                          >
                            <span class="naif-datagrid__twist" aria-hidden="true"
                              ><naif-icon name="chev-r" [size]="12"
                            /></span>
                            @if (groupHeaderTemplate(); as tpl) {
                              <ng-container
                                [ngTemplateOutlet]="tpl"
                                [ngTemplateOutletContext]="{
                                  $implicit: grp,
                                  group: grp,
                                  count: grp.count,
                                }"
                              />
                            } @else {
                              <span
                                class="naif-datagrid__group-label naif-dg__grouplabel"
                                [class]="'naif-datagrid__ink--' + (grp.status ?? 'neutral')"
                                >{{ grp.label }}</span
                              >
                              <span class="naif-datagrid__sr">, </span>
                              <span
                                class="naif-datagrid__group-count naif-dg__groupcount"
                                dir="ltr"
                                >{{ number(grp.count) }}</span
                              >
                              <span class="naif-datagrid__sr">
                                {{ grp.count === 1 ? L().row : L().rows }}</span
                              >
                              @if (grp.note) {
                                <span class="naif-datagrid__sr">. </span>
                                <span class="naif-datagrid__group-note naif-dg__groupnote">{{
                                  grp.note
                                }}</span>
                              }
                            }
                          </button>
                        </th>
                      </tr>
                    } @else {
                      @let row = it.row!;
                      @let id = idOf(row);
                      @let picked = isSelected(row);
                      @let tone = toneOf(row);
                      @let locked = lockedReason(row);
                      <tr
                        class="naif-datagrid__row"
                        [class.naif-datagrid__row--selected]="picked"
                        [class.naif-datagrid__row--locked]="locked !== null"
                        [class.naif-datagrid__row--active]="paneOpen() && row === activeRow()"
                        [class.naif-datagrid__tone--muted]="tone === 'muted' || failed()"
                        [class.naif-datagrid__tone--accent]="tone === 'accent'"
                        [class.naif-datagrid__tone--warning]="tone === 'warning'"
                        [class.naif-datagrid__tone--critical]="tone === 'critical'"
                        [attr.data-naif-id]="keyOf(row)"
                        [attr.data-naif-state]="stateOf(row)"
                        [attr.aria-rowindex]="ariaRowIndex(row)"
                        [attr.aria-selected]="mode() === 'none' ? null : picked"
                        [attr.aria-disabled]="locked !== null ? 'true' : null"
                        [attr.aria-level]="childrenKey() ? treeDepth(row) + 1 : null"
                        [attr.aria-expanded]="
                          childrenKey() && treeHasChildren(row) ? treeExpanded(row) : null
                        "
                        [attr.tabindex]="rowTabindex(row)"
                        (click)="onRowPick(row)"
                        (dblclick)="onRowActivate(row)"
                        (keydown)="onRowKeydown(row, $event)"
                      >
                        @if (canDetail()) {
                          <td
                            class="naif-datagrid__util"
                            [class.naif-datagrid__sticky]="stickyActive()"
                            [style.inset-inline-start.px]="stickyStart('@detail')"
                          >
                            <button
                              naif-button
                              variant="flat"
                              size="sm"
                              iconOnly
                              class="naif-datagrid__detail-button naif-dg__detailbtn"
                              [class.naif-datagrid__detail-button--open]="detailOpen(row)"
                              [icon]="detailOpen(row) ? 'chev-double-l' : 'chev-double-r'"
                              [attr.tabindex]="controlTabindex()"
                              [attr.aria-expanded]="detailOpen(row)"
                              [attr.aria-label]="detailOpen(row) ? L().closeDetail : L().openDetail"
                              (click)="openDetail(row, $event)"
                            ></button>
                          </td>
                        }
                        @if (canExpand()) {
                          <td
                            class="naif-datagrid__util"
                            [class.naif-datagrid__sticky]="stickyActive()"
                            [style.inset-inline-start.px]="stickyStart('@expand')"
                          >
                            <button
                              type="button"
                              class="naif-datagrid__expand"
                              [class.naif-datagrid__twist--open]="isExpanded(row)"
                              [attr.tabindex]="controlTabindex()"
                              [attr.aria-expanded]="isExpanded(row)"
                              [attr.aria-label]="L().toggleDetail"
                              (click)="toggleExpand(row); $event.stopPropagation()"
                            >
                              <span class="naif-datagrid__twist" aria-hidden="true"
                                ><naif-icon name="chev-r" [size]="12"
                              /></span>
                            </button>
                          </td>
                        }
                        @if (hasSelectionColumn()) {
                          <td
                            class="naif-datagrid__check naif-dg__sel"
                            [class.naif-datagrid__sticky]="stickyActive()"
                            [style.inset-inline-start.px]="stickyStart('@sel')"
                          >
                            @if (mode() === 'single') {
                              <!-- A native radio group: one name per grid, so the
                                   arrows move between rows and Space picks. -->
                              <span
                                class="naif-datagrid__radio"
                                [class.naif-datagrid__radio--on]="picked"
                                [class.naif-datagrid__radio--off]="locked !== null"
                                [naifTooltip]="locked || ''"
                              >
                                <input
                                  type="radio"
                                  [name]="radioName"
                                  [attr.aria-label]="selectLabel(row)"
                                  [attr.aria-disabled]="locked !== null ? 'true' : null"
                                  [attr.aria-description]="locked || null"
                                  [checked]="picked"
                                  [attr.tabindex]="controlTabindex()"
                                  (click)="onRadioClick(row, $event)"
                                />
                                <span class="naif-datagrid__radio-dot" aria-hidden="true"></span>
                              </span>
                            } @else {
                              <naif-checkbox
                                [checked]="picked"
                                [aria-label]="selectLabel(row)"
                                [disabled]="locked !== null"
                                [disabledReason]="locked || ''"
                                [attr.tabindex]="null"
                                (click)="noteRangeIntent($event); $event.stopPropagation()"
                                (checkedChange)="toggleRow(row)"
                              />
                            }
                          </td>
                        }
                        @for (
                          c of shownColumns();
                          track c.key;
                          let first = $first;
                          let i = $index
                        ) {
                          @let v = cell(row, c);
                          @if (first) {
                            <th
                              scope="row"
                              [class]="cellClass(c, v)"
                              [class.naif-datagrid__start]="starts(c)"
                              [class.naif-datagrid__sticky]="isSticky(c)"
                              [class.naif-datagrid__sticky-last]="c.key === lastStickyKey()"
                              [class.naif-datagrid__editable]="c.editable"
                              [class.naif-datagrid__editing]="c.editable && isEditingCell(row, c)"
                              [style.inset-inline-start.px]="stickyStart(c.key)"
                              [style.--naif-datagrid-cap]="caps().get(c.key) ?? null"
                              [attr.data-edit]="c.editable ? '' : null"
                              [attr.tabindex]="c.editable ? editCellTabindex(row, c) : null"
                              [attr.aria-describedby]="c.editable ? editHintId : null"
                              (dblclick)="c.editable && startEdit(row, c)"
                              (focus)="c.editable && onEditCellFocus(row, c)"
                              (keydown)="c.editable && onEditCellKeydown(row, c, $event)"
                            >
                              <ng-container
                                [ngTemplateOutlet]="c.wrap && !singleLine() ? wrapBody : cellBody"
                                [ngTemplateOutletContext]="{
                                  $implicit: row,
                                  column: c,
                                  view: v,
                                  index: i,
                                }"
                              />
                            </th>
                          } @else {
                            <td
                              [class]="cellClass(c, v)"
                              [class.naif-datagrid__start]="starts(c)"
                              [class.naif-datagrid__sticky]="isSticky(c)"
                              [class.naif-datagrid__sticky-last]="c.key === lastStickyKey()"
                              [class.naif-datagrid__editable]="c.editable"
                              [class.naif-datagrid__editing]="c.editable && isEditingCell(row, c)"
                              [style.inset-inline-start.px]="stickyStart(c.key)"
                              [style.--naif-datagrid-cap]="caps().get(c.key) ?? null"
                              [attr.data-edit]="c.editable ? '' : null"
                              [attr.tabindex]="c.editable ? editCellTabindex(row, c) : null"
                              [attr.aria-describedby]="c.editable ? editHintId : null"
                              (dblclick)="c.editable && startEdit(row, c)"
                              (focus)="c.editable && onEditCellFocus(row, c)"
                              (keydown)="c.editable && onEditCellKeydown(row, c, $event)"
                            >
                              <ng-container
                                [ngTemplateOutlet]="c.wrap && !singleLine() ? wrapBody : cellBody"
                                [ngTemplateOutletContext]="{
                                  $implicit: row,
                                  column: c,
                                  view: v,
                                  index: i,
                                }"
                              />
                            </td>
                          }
                        }
                        @if (canActions()) {
                          <td
                            class="naif-datagrid__action"
                            naifDatagridActionCell
                            #slot="naifDatagridActionCell"
                          >
                            @if (actionTemplate(); as action) {
                              <ng-container
                                [ngTemplateOutlet]="action"
                                [ngTemplateOutletContext]="{
                                  $implicit: row,
                                  row,
                                  id,
                                  name: nameOf(row),
                                  label: L().actionsFor(nameOf(row)),
                                }"
                                ngTemplateOutletInjector="outlet"
                              />
                            }
                            @if (slot.menu(); as menu) {
                              <button
                                naif-button
                                variant="flat"
                                size="sm"
                                icon="more"
                                iconOnly
                                [attr.tabindex]="controlTabindex()"
                                [attr.aria-label]="L().actionsFor(nameOf(row))"
                                [naifTooltip]="L().actionsFor(nameOf(row))"
                                [naifDropdownTrigger]="menu"
                              ></button>
                            } @else if (rowActions() && !actionTemplate()) {
                              <button
                                naif-button
                                variant="flat"
                                size="sm"
                                icon="more"
                                iconOnly
                                aria-haspopup="menu"
                                [attr.tabindex]="controlTabindex()"
                                [attr.aria-label]="L().actionsFor(nameOf(row))"
                                [naifTooltip]="L().actionsFor(nameOf(row))"
                                (click)="onRowActionsClick(row, $event)"
                              ></button>
                            }
                          </td>
                        }
                        @if (widthsApplied()) {
                          <td class="naif-datagrid__filler" aria-hidden="true"></td>
                        }
                      </tr>
                      @if (canExpand() && isExpanded(row)) {
                        <tr class="naif-datagrid__detail-row">
                          <td [attr.colspan]="span()">
                            <div class="naif-datagrid__detail">
                              <ng-container
                                [ngTemplateOutlet]="detailTemplate()!"
                                [ngTemplateOutletContext]="{ $implicit: row, row }"
                              />
                            </div>
                          </td>
                        </tr>
                      }
                    }
                  }
                </tbody>
              }
              @if (bottomPad() > 0) {
                <tbody class="naif-datagrid__spacer" aria-hidden="true">
                  <tr>
                    <td [attr.colspan]="span()" [style.height.px]="bottomPad()"></td>
                  </tr>
                </tbody>
              }
            </table>
          </div>
          <naif-loading-line
            class="naif-datagrid__loading"
            [active]="loadingShown()"
            [delayed]="false"
            [label]="firstLoad() ? L().loadingLine(noun()) : L().refreshingLine"
          />
        </div>
        <div class="naif-datagrid__message" aria-live="polite">
          @switch (message()) {
            @case ('error') {
              @let p = problem()!;
              <naif-empty-state
                [level]="null"
                variant="error"
                [noun]="noun()"
                [description]="p.description ?? ''"
                [source]="p.source ?? ''"
                [errorKind]="p.errorKind ?? ''"
                [requestId]="p.requestId ?? ''"
                [retryable]="(p.retryable ?? true) && retryHeard()"
                [live]="false"
                (retry)="retry.emit()"
              />
            }
            @case ('loading') {
              <naif-empty-state
                [level]="null"
                variant="loading"
                [noun]="noun()"
                [delayed]="false"
                [line]="false"
                [live]="false"
              />
            }
            @case ('empty') {
              @if (emptyTemplate(); as tpl) {
                <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="emptyContext()" />
              } @else if (emptyText() === '') {
                <!-- The page's '' is silence, as UIStruct's untitled state
                     was: nothing drawn, nothing said, and the place keeps
                     the height it has with words in it. -->
                <naif-empty-state
                  class="naif-datagrid__silence"
                  aria-hidden="true"
                  [level]="null"
                  variant="empty"
                  title="&nbsp;"
                  [live]="false"
                />
              } @else if (emptyText()) {
                <naif-empty-state
                  [level]="null"
                  variant="empty"
                  [title]="emptyText()!"
                  [live]="false"
                />
              } @else {
                <naif-empty-state [level]="null" variant="empty" [noun]="noun()" [live]="false" />
              }
            }
            @case ('no-match') {
              @if (emptyTemplate(); as tpl) {
                <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="emptyContext()" />
              } @else {
                <naif-empty-state
                  [level]="null"
                  variant="no-match"
                  [noun]="noun()"
                  [query]="search()"
                  [filter]="filterName()"
                  [live]="false"
                  (clear)="clearFilters()"
                />
              }
            }
          }
        </div>
      </div>
      @if (paneOpen()) {
        <aside
          class="naif-datagrid__pane naif-dg__pane"
          [style.max-height]="scrollMaxHeight()"
          [attr.aria-label]="paneTitle()"
        >
          <div class="naif-datagrid__pane-head">
            @if (narrowPane()) {
              <button
                naif-button
                variant="flat"
                size="sm"
                icon="chev-l"
                iconOnly
                class="naif-datagrid__pane-back"
                [attr.aria-label]="L().backToList"
                [naifTooltip]="L().backToList"
                (click)="closePane()"
              ></button>
            }
            <span class="naif-datagrid__pane-title naif-dg__pane-title">
              <ng-content select="[naifDetailPaneTitle]" />
              @if (!paneTitleSlot()) {
                {{ paneTitle() }}
              }
            </span>
            <span class="naif-datagrid__pane-meta naif-dg__pane-meta"
              ><ng-content select="[naifDetailPaneMeta]"
            /></span>
            <span class="naif-datagrid__pane-actions"
              ><ng-content select="[naifDetailPaneActions]"
            /></span>
            <button
              naif-button
              variant="flat"
              size="sm"
              icon="close"
              iconOnly
              class="naif-datagrid__pane-close naif-dg__pane-close"
              [attr.aria-label]="L().closeDetail"
              [naifTooltip]="L().closeDetail"
              (click)="closePane()"
            ></button>
          </div>
          <div class="naif-datagrid__pane-body">
            <ng-container
              [ngTemplateOutlet]="detailTemplate()!"
              [ngTemplateOutletContext]="{ $implicit: activeRow(), row: activeRow() }"
            />
          </div>
        </aside>
      }
    </div>
    @if (hasFooter()) {
      <div class="naif-datagrid__footer naif-dg__foot">
        <div class="naif-datagrid__footer-words">
          @if (pagingMode() === 'more') {
            <span class="naif-dg__count">{{
              L().showing(rows().length, moreTotal() ?? undefined)
            }}</span>
          } @else if (paged() && pageCount() > 1 && !(loading() && firstLoad())) {
            <!-- One page says its count, as UIStruct's footer did: "1–2 of 2"
                 says the same thing twice (K-69). -->
            <span class="naif-dg__count"
              ><span class="naif-datagrid__range" dir="ltr">{{ range() }}</span
              >{{ L().rangeOf(number(count())) }}</span
            >
          } @else if (!(loading() && firstLoad())) {
            <span class="naif-dg__count"
              ><span class="naif-datagrid__range" dir="ltr">{{ number(count()) }}</span>
              {{ count() === 1 ? L().row : L().rows }}</span
            >
          }
          <ng-content select="[naifDatagridFooter]" />
          <span class="naif-datagrid__note" aria-live="polite">{{ note() }}</span>
        </div>
        @if (selecting()) {
          <!-- K-82: the footer says what there is — the range, the total, how
               many are picked — and nothing else; the actions are in the
               toolbar. The count comes after the words: none of them moves. -->
          <span class="naif-datagrid__count naif-dg__count-sel"
            ><span class="naif-datagrid__count-n">{{ number(selectedCount()) }}</span>
            {{ L().selected }}</span
          >
        }
        @if (pagingMode() === 'more') {
          @if (hasMore()) {
            <button
              naif-button
              size="sm"
              class="naif-datagrid__more naif-dg__more"
              [loading]="loadingMore()"
              (click)="onLoadMore()"
            >
              {{ L().loadMore }}
            </button>
          }
        } @else if (paged() && !groupBy()) {
          <div
            class="naif-datagrid__pager"
            role="group"
            [attr.aria-label]="regionName(L().pagination)"
          >
            <button
              naif-button
              variant="flat"
              size="sm"
              icon="chev-l"
              iconOnly
              [attr.aria-label]="L().previousPage"
              [naifTooltip]="L().previousPage"
              [disabled]="currentPage() <= 1"
              [disabledReason]="currentPage() <= 1 ? L().firstPage : ''"
              (click)="goTo(currentPage() - 1)"
            ></button>
            <span class="naif-datagrid__page"
              ><span aria-hidden="true" dir="ltr">{{ currentPage() }} / {{ pageCount() }}</span
              ><span class="naif-datagrid__sr">{{
                L().pageOf(currentPage(), pageCount())
              }}</span></span
            >
            <button
              naif-button
              variant="flat"
              size="sm"
              icon="chev-r"
              iconOnly
              [attr.aria-label]="L().nextPage"
              [naifTooltip]="L().nextPage"
              [disabled]="currentPage() >= pageCount()"
              [disabledReason]="currentPage() >= pageCount() ? L().lastPage : ''"
              (click)="goTo(currentPage() + 1)"
            ></button>
          </div>
        }
      </div>
    }
    <!-- A column that wraps lends the table 24 characters, not its words' one
         long line (review R-39): its content sits in a contained box. -->
    <ng-template #wrapBody let-row let-c="column" let-v="view" let-i="index">
      <div class="naif-datagrid__wrapbox">
        <ng-container
          [ngTemplateOutlet]="cellBody"
          [ngTemplateOutletContext]="{ $implicit: row, column: c, view: v, index: i }"
        />
      </div>
    </ng-template>
    <ng-template #cellBody let-row let-c="column" let-v="view" let-i="index">
      @let pencil = c.editable && editHint() && !isEditingCell(row, c);
      @if (pencil && align(c) === 'end') {
        <naif-icon class="naif-datagrid__pencil naif-datagrid__pencil--lead" name="pencil" />
      }
      @if (childrenKey() && i === 0) {
        <span class="naif-datagrid__tree" [style.--naif-datagrid-depth]="treeDepth(row)">
          @if (treeHasChildren(row)) {
            <button
              type="button"
              class="naif-datagrid__expand"
              [class.naif-datagrid__twist--open]="treeExpanded(row)"
              [attr.tabindex]="controlTabindex()"
              [attr.aria-expanded]="treeExpanded(row)"
              [attr.aria-label]="L().toggleChildren"
              (click)="toggleTreeRow(row); $event.stopPropagation()"
            >
              <span class="naif-datagrid__twist" aria-hidden="true"
                ><naif-icon name="chev-r" [size]="12"
              /></span>
            </button>
          } @else {
            <span
              class="naif-datagrid__expand naif-datagrid__expand--leaf"
              aria-hidden="true"
            ></span>
          }
        </span>
      }
      @if (isEditingCell(row, c)) {
        @switch (c.editor ?? 'text') {
          @case ('select') {
            <!-- The library's select, as UIStruct's grid opens its own (K-69):
                 choosing is the commit; Esc, or leaving it, closes it. -->
            <naif-select
              class="naif-datagrid__picker"
              size="sm"
              [options]="editorOptionsFor(row, c)"
              [ariaLabel]="L().editCell + ': ' + c.label"
              [listLabel]="L().editCell + ': ' + c.label"
              [value]="rawOf(row, c)"
              (valueChange)="commitSelect(row, c, $event)"
              (keydown.escape)="cancelEdit($event)"
              (focusout)="closeOnLeave($event)"
              (click)="$event.stopPropagation()"
            />
          }
          @case ('number') {
            <input
              class="naif-datagrid__editor"
              type="number"
              [attr.aria-label]="L().editCell + ': ' + c.label"
              [attr.min]="c.editorMin ?? null"
              [attr.max]="c.editorMax ?? null"
              [attr.step]="c.editorStep ?? 1"
              [value]="rawOf(row, c) ?? ''"
              (keydown.enter)="commitNumber(row, c, $event)"
              (keydown.escape)="cancelEdit($event)"
              (blur)="commitNumber(row, c, $event)"
              (click)="$event.stopPropagation()"
            />
          }
          @default {
            <input
              class="naif-datagrid__editor"
              type="text"
              [attr.aria-label]="L().editCell + ': ' + c.label"
              [value]="rawOf(row, c) ?? ''"
              (keydown.enter)="commitEdit(row, c, $event)"
              (keydown.escape)="cancelEdit($event)"
              (blur)="commitEdit(row, c, $event)"
              (click)="$event.stopPropagation()"
            />
          }
        }
      } @else if (cellTemplate(c.key); as tpl) {
        <ng-container
          [ngTemplateOutlet]="tpl"
          [ngTemplateOutletContext]="{
            $implicit: row,
            row,
            value: valueOf(c, row),
            column: c,
          }"
        />
      } @else if (v.meter !== null) {
        <span class="naif-datagrid__meter">
          <naif-meter
            quiet
            [stale]="toneOf(row) === 'muted'"
            [showValue]="false"
            [value]="v.meter"
            [threshold]="v.threshold"
            [label]="c.label"
          />
          <span class="naif-datagrid__meter-value" dir="ltr" aria-hidden="true"
            >{{ v.text }}<span class="naif-datagrid__unit">%</span></span
          >
        </span>
      } @else if (v.text === null) {
        <!-- An emptyText of '' says nothing, as UIStruct's blank cell did;
             unset, the quiet "—". -->
        @if (c.emptyText !== '') {
          <span class="naif-datagrid__empty" [attr.aria-label]="c.emptyLabel || null">{{
            c.emptyText ?? '—'
          }}</span>
        }
      } @else {
        <!-- A number and its unit read left to right in every language (D-3);
             a name or a path keeps its own direction (K-58). -->
        <span class="naif-datagrid__figure" [attr.dir]="v.unit ? 'ltr' : 'auto'"
          ><span class="naif-datagrid__value">{{ v.text }}</span>
          @if (v.unit) {
            <span class="naif-datagrid__unit">{{ v.unit === '%' ? '' : ' ' }}{{ v.unit }}</span>
          }
        </span>
        @if (v.over) {
          <span class="naif-datagrid__sr">{{ L().aboveThreshold(number(v.threshold!)) }}</span>
        }
      }
      @if (v.sub && !isEditingCell(row, c)) {
        <!-- In a tree the sub-line stands under the name, past the arrow. -->
        <span
          class="naif-datagrid__sub naif-dg__celldesc"
          [class.naif-datagrid__sub--tree]="childrenKey() && i === 0"
          [style.--naif-datagrid-depth]="childrenKey() && i === 0 ? treeDepth(row) : null"
          ><bdi>{{ v.sub }}</bdi></span
        >
      }
      @if (pencil && align(c) !== 'end') {
        <naif-icon class="naif-datagrid__pencil" name="pencil" />
      }
    </ng-template>`,
  host: {
    class: 'naif-datagrid',
    '[class.naif-datagrid--frameless]': 'flush()',
    '[class.naif-datagrid--top]': "verticalAlign() === 'top'",
    '[class.naif-datagrid--single-line]': 'singleLine()',
    '[class.naif-datagrid--wrap]': 'wraps()',
    '[class.naif-datagrid--grid]': "interactionMode() === 'grid'",
    '[class.naif-datagrid--picks]': "mode() === 'single'",
    '[attr.data-naif-density]': "isCompact() ? 'compact' : null",
    '[attr.aria-busy]': 'loading() || loadingMore() ? "true" : null',
    '(contextmenu)': 'onContextMenu($event)',
    '(focusin)': 'onFocus($event, true)',
    '(focusout)': 'onFocus($event, false)',
    '(keydown.escape)': 'onEscape($event)',
  },
  styles: [
    // The table itself — cells, head, rows, the quiet unit — is the simple
    // table's too (core, K-53).
    NAIF_TABLE_STYLES,
    `
      /* A list of data rises off the ground onto a sheet: surface-sheet,
         lifted by its shadow, no line round it (spec §6, §12, K-80). */
      /* Its held head and columns stack inside it, never over what lies on
         the page: a drawer's scrim, a header (K-70). Its menus and pickers
         are in the top layer. */
      .naif-datagrid {
        isolation: isolate;
        display: flex;
        flex-direction: column;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-datagrid--frameless {
        border: 0;
        box-shadow: none;
      }

      /* 1. The toolbar: search, the scopes, the slots; tools at the end. */
      .naif-datagrid__toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 16px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-datagrid__search {
        width: 260px;
        max-width: 100%;
      }
      /* At the end: after the slots and the selection's actions, before the
         tools — in the order the keyboard meets them too. */
      .naif-datagrid__toolbar > .naif-datagrid__search--end {
        order: 2;
      }
      .naif-datagrid__search.naif-datagrid__search--end {
        margin-inline-start: auto;
      }
      /* Quiet (K-83): the magnifier and the quiet words on the sheet, as a
         flat button stands; under the pointer the plate soaks in, in the
         hand the accent's tint (the field's own), and while it holds words
         the plate stays — a filter is on. */
      .naif-datagrid__search:not(.naif-datagrid__search--on) > .naif-field__plate {
        background: transparent;
      }
      .naif-datagrid__search:not(.naif-datagrid__search--on)
        > .naif-field__plate:is(:hover, [data-naif-state~='hover'] > *) {
        background: var(--nf-fill-plate);
      }
      .naif-datagrid__search.naif-field
        > .naif-field__plate:is(:focus-within, [data-naif-state~='focus'] > *) {
        background: var(--nf-fill-accent-plate-hover);
      }
      /* "12 / 214": inside the field, at its end, in its quiet ink. */
      .naif-datagrid__filter-note {
        font: var(--nf-type-meta);
      }
      .naif-datagrid__caption-note {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .naif-datagrid__tools {
        order: 3;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
      }
      .naif-datagrid__search--end ~ .naif-datagrid__tools {
        margin-inline-start: 0;
      }
      .naif-datagrid__note {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__tools > .naif-datagrid__note:not(:empty) {
        margin-inline-end: 8px;
      }
      /* The selection's actions (K-82): a group of their own in the toolbar,
         after the page's slots, before the tools. */
      .naif-datagrid__bulk {
        order: 2;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      /* The words and, hidden in the same cell, the widest they get. */
      .naif-datagrid__steady {
        display: inline-grid;
        justify-items: start;
      }
      .naif-datagrid__steady > span,
      .naif-datagrid__steady::after {
        grid-area: 1 / 1;
      }
      .naif-datagrid__steady::after {
        content: attr(data-widest);
        visibility: hidden;
      }
      .naif-datagrid__column-item:not(:has(.naif-icon)) {
        padding-inline-start: 36px;
      }

      /* The list and, beside it, the detail pane: one sheet. */
      .naif-datagrid__layout {
        display: flex;
        align-items: stretch;
        min-width: 0;
      }
      .naif-datagrid__list {
        flex: 1 1 auto;
        min-width: 0;
      }
      .naif-datagrid__layout--paned > .naif-datagrid__list {
        flex: 0 0 var(--naif-datagrid-list-w, 260px);
        max-width: 50%;
      }
      .naif-datagrid__pane {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-width: 0;
        overflow: auto;
        border-inline-start: 1px solid var(--nf-line-row);
      }
      .naif-datagrid__layout--takeover > .naif-datagrid__list {
        display: none;
      }
      .naif-datagrid__layout--takeover > .naif-datagrid__pane {
        border-inline-start: 0;
      }
      .naif-datagrid__pane-head {
        display: flex;
        align-items: center;
        gap: 8px 12px;
        min-height: calc(18px + 1lh);
        padding-block: 4px;
        padding-inline: 16px 12px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-body);
      }
      .naif-datagrid__pane-title {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 600;
      }
      .naif-datagrid__pane-meta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        color: var(--nf-text-secondary);
      }
      .naif-datagrid__pane-meta:empty,
      .naif-datagrid__pane-actions:empty {
        display: none;
      }
      .naif-datagrid__pane-actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
      }
      .naif-datagrid__pane-close {
        flex: none;
      }
      .naif-datagrid__pane-actions:empty + .naif-datagrid__pane-close {
        margin-inline-start: auto;
      }
      .naif-datagrid__pane-body {
        padding: 16px;
        font: var(--nf-type-body);
      }

      /* The table in its own horizontal scroll; over 20 rows it holds its
         head and scrolls inside the sheet. */
      .naif-datagrid__body {
        position: relative;
        min-width: 0;
      }
      /* Positioned, so what is hidden for the eye inside the table stays
         inside its scroll. */
      .naif-datagrid__scroll {
        position: relative;
        overflow-x: auto;
        font: var(--nf-type-cell);
      }
      .naif-datagrid__scroll--fixed {
        overflow: auto;
        overscroll-behavior: contain;
        max-height: calc(${FIXED_HEADER_ROWS + 1} * (2 * var(--nf-grid-cell-y) + 1lh + 1px));
      }
      .naif-datagrid__scroll:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* A dragged column is exact: the widths lay the table out, and the
         filler cell takes what is left. */
      .naif-datagrid__table--fixed {
        table-layout: fixed;
      }
      .naif-datagrid__table--fixed :is(th, td) {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* singleLine, as UIStruct's: a value that does not fit ends in an
         ellipsis at its inline end. A cell asks the table for no more than
         its column's stated length, else 360 px (UIStruct's measure, a
         layout base like the wrap column's 24ch), so one long path no
         longer widens its column and scrolls the table sideways; where the
         sheet has room the column still takes it, and a dragged column is
         exact. The cells that hold an affordance — the pick, the detail
         and expand arrows, the row's ⋯ — are left alone: an ellipsis there
         drew a speck of dots in UIStruct. So are the group, section and
         detail rows, and the field of a cell being edited. */
      .naif-datagrid--single-line
        .naif-datagrid__row
        > :not(
          .naif-datagrid__check,
          .naif-datagrid__util,
          .naif-datagrid__action,
          .naif-datagrid__filler
        ) {
        box-sizing: border-box;
        max-width: var(--naif-datagrid-cap, 360px);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-datagrid--single-line .naif-datagrid__row > .naif-datagrid__editing {
        overflow: visible;
      }
      .naif-datagrid--single-line .naif-datagrid__sub {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* A link is a word in running text, so it wraps: here it takes the
         cell's one line and ends in the same ellipsis. */
      .naif-datagrid--single-line .naif-datagrid__row .naif-button--link {
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        white-space: inherit;
        text-overflow: ellipsis;
        vertical-align: bottom;
      }
      .naif-datagrid__table .naif-datagrid__filler {
        padding: 0;
      }
      .naif-datagrid__caption {
        caption-side: top;
        padding: 12px 16px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        text-align: start;
        color: var(--nf-text-primary);
      }
      .naif-datagrid__table .naif-datagrid__groups > * {
        padding-bottom: 0;
        color: var(--nf-text-primary);
      }
      .naif-datagrid__scroll--fixed thead :is(th, td) {
        position: sticky;
        top: 0;
        z-index: 2;
      }
      .naif-datagrid__scroll--fixed .naif-datagrid__head > * {
        top: var(--naif-datagrid-groups, 0px);
      }
      .naif-datagrid__table .naif-datagrid__sorted {
        color: var(--nf-text-primary);
      }
      /* The header cell: its words (or its sort button), then its filter. */
      .naif-datagrid__table thead th {
        position: relative;
      }
      .naif-datagrid__hd {
        display: flex;
        align-items: baseline;
        gap: 4px;
      }
      .naif-datagrid__end > .naif-datagrid__hd {
        justify-content: flex-end;
      }
      .naif-datagrid__center > .naif-datagrid__hd {
        justify-content: center;
      }
      /* Sorting is a native button that fills its header cell. */
      .naif-datagrid__table thead th.naif-datagrid__sortable {
        padding: 0;
      }
      .naif-datagrid__sort {
        display: inline-flex;
        flex: 1 1 auto;
        align-items: baseline;
        gap: 4px;
        width: 100%;
        margin: 0;
        padding: 9px 14px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-transform: inherit;
        cursor: pointer;
      }
      .naif-datagrid__end .naif-datagrid__sort {
        justify-content: flex-end;
      }
      .naif-datagrid__center .naif-datagrid__sort {
        justify-content: center;
      }
      th:first-child .naif-datagrid__sort {
        padding-inline-start: 16px;
      }
      th:last-child .naif-datagrid__sort {
        padding-inline-end: 16px;
      }
      /* WCAG 2.2 target size (2.5.8, spacing): the header's select-all box is
         16 px, flush with the column after it. That column's sort button
         starts 4 px further on, so a 24 px circle round the box meets no
         other target; its words stay where they were (4 + 10 = 14). */
      .naif-datagrid__check + th .naif-datagrid__sort {
        width: calc(100% - 4px);
        margin-inline-start: 4px;
        padding-inline-start: 10px;
      }
      .naif-datagrid__sort:hover {
        color: var(--nf-text-primary);
      }
      .naif-datagrid__sort:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-datagrid__arrow {
        letter-spacing: 0;
      }
      .naif-datagrid__arrow[data-dir='asc']::before {
        content: '↑';
        content: '↑' / '';
      }
      .naif-datagrid__arrow[data-dir='desc']::before {
        content: '↓';
        content: '↓' / '';
      }
      /* The header filter: a quiet funnel at the end of the words; on, it is
         the accent — the user's own choice. */
      .naif-datagrid__filter {
        flex: none;
        align-self: center;
      }
      .naif-datagrid__sortable .naif-datagrid__filter {
        margin-inline-end: 10px;
      }
      .naif-datagrid__filter-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-tertiary);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-datagrid__filter-button:hover {
        background: var(--nf-fill-plate-hover);
        color: var(--nf-text-primary);
      }
      .naif-datagrid__filter-button--on {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
      }
      .naif-datagrid__filter-button:focus-visible {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-datagrid__filter-panel {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 4px;
        min-width: 200px;
        text-transform: none;
        letter-spacing: normal;
      }
      .naif-datagrid__filter-panel > .naif-button {
        align-self: flex-start;
        margin-top: 4px;
      }
      /* The resize handle: the column's edge, wide enough to take. */
      .naif-datagrid__resize {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-end: 0;
        width: 8px;
        cursor: col-resize;
        touch-action: none;
      }
      .naif-datagrid__resize:hover,
      .naif-datagrid__resize:focus-visible {
        outline: 1px solid transparent;
        box-shadow: inset -1px 0 0 0 var(--nf-line-control);
      }
      .naif-datagrid__resize:dir(rtl):hover,
      .naif-datagrid__resize:dir(rtl):focus-visible {
        box-shadow: inset 1px 0 0 0 var(--nf-line-control);
      }
      .naif-datagrid__resize:focus-visible {
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* Reorder: the column a header is dropped before says so. */
      .naif-datagrid__table thead th.naif-datagrid__drop {
        box-shadow: inset 2px 0 0 0 var(--nf-accent);
      }
      .naif-datagrid__table thead th.naif-datagrid__drop:dir(rtl) {
        box-shadow: inset -2px 0 0 0 var(--nf-accent);
      }

      /* Held columns: they stay at the start while the rest scroll. */
      .naif-datagrid__table .naif-datagrid__sticky {
        position: sticky;
        z-index: 1;
        background: var(--nf-surface-sheet);
      }
      .naif-datagrid__table thead .naif-datagrid__sticky {
        z-index: 3;
        background: var(--nf-surface-band);
      }
      .naif-datagrid__table .naif-datagrid__sticky-last {
        border-inline-end: 1px solid var(--nf-line-row);
      }

      .naif-datagrid--top tbody :is(th, td) {
        vertical-align: top;
      }
      .naif-datagrid__table .naif-datagrid__start {
        border-inline-start: 1px solid var(--nf-line-row);
      }
      .naif-datagrid__table .naif-datagrid__center {
        text-align: center;
      }
      .naif-datagrid__table .naif-datagrid__check {
        width: 16px;
        padding-inline-end: 0;
      }
      .naif-datagrid__check .naif-checkbox__row {
        margin: -4px -8px;
      }
      .naif-datagrid__table .naif-datagrid__util {
        width: 28px;
        padding-block: 0;
        padding-inline-end: 0;
      }
      .naif-datagrid__table :is(th, td).naif-datagrid__action {
        width: 28px;
        padding-block: 0;
        padding-inline: 0 12px;
        text-align: end;
      }
      /* A row action that is a plate (a 28px secondary "Apply") stands 16px
         from the frame, under the toolbar's buttons; the flat ⋯ keeps 12. */
      .naif-datagrid__table:has(td.naif-datagrid__action .naif-button:not(.naif-button--flat))
        :is(th, td).naif-datagrid__action {
        padding-inline-end: 16px;
      }
      .naif-datagrid__row--selected > *,
      .naif-datagrid__row--selected:is(:hover, [data-naif-state~='hover']) > *,
      .naif-datagrid__row--active > * {
        border-bottom-color: var(--nf-line-selected);
        background: var(--nf-surface-selected);
      }
      .naif-datagrid__table .naif-datagrid__row--selected > .naif-datagrid__start {
        border-inline-start-color: var(--nf-line-selected);
      }
      /* A row that takes the focus turns the halo inward (K-14). */
      .naif-datagrid--grid .naif-datagrid__row,
      .naif-datagrid--picks .naif-datagrid__row {
        cursor: pointer;
      }
      .naif-datagrid__row:is(:focus-visible, [data-naif-state~='focus']),
      .naif-datagrid__table [data-edit]:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
    `,
    // The rows and all below them: a second sheet, after the first, so that
    // neither runs past the build's budget for one component sheet (16 kB).
    `
      /* The single pick: a native radio on a round plate (K-8), the dot on it. */
      .naif-datagrid__radio {
        position: relative;
        display: block;
        width: 16px;
        height: 16px;
      }
      .naif-datagrid__radio > input {
        appearance: none;
        display: block;
        width: 100%;
        height: 100%;
        margin: 0;
        border: 0;
        border-radius: 50%;
        background: var(--nf-fill-plate-pressed);
        cursor: pointer;
      }
      .naif-datagrid__radio > input:focus-visible {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-datagrid__radio-dot {
        display: none;
        position: absolute;
        top: 5px;
        inset-inline-start: 5px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--nf-text-primary);
        pointer-events: none;
      }
      .naif-datagrid__radio--on > .naif-datagrid__radio-dot {
        display: block;
      }
      .naif-datagrid__radio--off > input {
        background: var(--nf-fill-plate);
        cursor: default;
      }
      .naif-datagrid__radio--off > .naif-datagrid__radio-dot {
        background: var(--nf-text-disabled);
      }

      /* The turning arrow of a group, a tree row and a detail row (140 ms). */
      .naif-datagrid__expand,
      .naif-datagrid__group-button {
        display: inline-flex;
        align-items: center;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .naif-datagrid__expand {
        justify-content: center;
        width: 20px;
        height: 20px;
        color: var(--nf-text-secondary);
        vertical-align: middle;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-datagrid__expand:hover {
        background: var(--nf-fill-plate-hover);
        color: var(--nf-text-primary);
      }
      .naif-datagrid__expand--leaf {
        cursor: default;
      }
      .naif-datagrid__expand:focus-visible,
      .naif-datagrid__group-button:focus-visible {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-datagrid__twist > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-datagrid__twist:dir(rtl) > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-datagrid__twist--open .naif-datagrid__twist > .naif-icon,
      .naif-datagrid__twist--open .naif-datagrid__twist:dir(rtl) > .naif-icon {
        transform: rotate(90deg);
      }
      .naif-datagrid__tree {
        display: inline-flex;
        align-items: center;
        margin-inline-end: 4px;
        padding-inline-start: calc(var(--naif-datagrid-depth, 0) * 18px);
        vertical-align: middle;
      }
      .naif-datagrid__sub--tree {
        padding-inline-start: calc(var(--naif-datagrid-depth, 0) * 18px + 24px);
      }
      .naif-datagrid__detail-row > td {
        padding: 0;
        background: var(--nf-surface-band);
      }
      .naif-datagrid__detail {
        padding: 12px 16px 16px;
        white-space: normal;
        font: var(--nf-type-body);
      }

      /* Cells: numbers to the right, mono for names of machines, the unit
         quieter, the sub-line under the name, a quiet dash for nothing. */
      .naif-datagrid__table .naif-datagrid__wrap {
        white-space: normal;
      }
      .naif-datagrid--single-line .naif-datagrid__table .naif-datagrid__wrap {
        white-space: nowrap;
      }
      /* The app's values wrap (K-78): a value takes more lines where the
         sheet is narrower than its one, as UIStruct's did. A number stays
         with its unit; a name of a machine, the cells that hold a control
         and a column that says wrap: false keep one line. */
      .naif-datagrid--wrap
        .naif-datagrid__table
        tbody
        :is(th, td):not(
          .naif-datagrid__check,
          .naif-datagrid__util,
          .naif-datagrid__action,
          .naif-datagrid__filler,
          .naif-datagrid__mono,
          .naif-datagrid__nowrap
        ) {
        white-space: normal;
      }
      .naif-datagrid--wrap .naif-datagrid__figure:has(> .naif-datagrid__unit) {
        white-space: nowrap;
      }
      /* A column that wraps lends the table 24 characters, not its words'
         one long line: size containment keeps that line out of the
         table's max-content, so the table fits its sheet and the words
         wrap in the room the other columns leave (review R-39). */
      .naif-datagrid__wrapbox {
        contain: inline-size;
        min-width: 24ch;
      }
      .naif-datagrid__strong .naif-datagrid__value {
        font-weight: 500;
      }
      .naif-datagrid__table .naif-datagrid__muted {
        color: var(--nf-text-secondary);
      }
      .naif-datagrid__table .naif-datagrid__tone--muted {
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__table .naif-datagrid__tone--accent {
        color: var(--nf-accent);
        font-weight: 500;
      }
      .naif-datagrid__table .naif-datagrid__tone--warning {
        color: var(--nf-status-watch);
        font-weight: 500;
      }
      .naif-datagrid__table .naif-datagrid__tone--critical {
        color: var(--nf-status-critical);
        font-weight: 500;
      }
      :is(
          .naif-datagrid__tone--accent,
          .naif-datagrid__tone--warning,
          .naif-datagrid__tone--critical
        )
        .naif-datagrid__unit {
        color: inherit;
      }
      /* Editable: the pencil when asked, and the field in the cell. */
      .naif-datagrid__pencil {
        margin-inline-start: 6px;
        color: var(--nf-text-tertiary);
        opacity: 0;
      }
      .naif-datagrid__pencil--lead {
        margin-inline: 0 6px;
      }
      .naif-datagrid__editable:is(:hover, :focus-visible) > .naif-datagrid__pencil {
        opacity: 1;
      }
      .naif-datagrid__editor {
        box-sizing: border-box;
        width: 100%;
        min-width: 6ch;
        height: calc(1lh + 2 * var(--nf-grid-cell-y) - 2px);
        margin-block: calc(-1 * var(--nf-grid-cell-y) + 1px);
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-accent-plate);
        color: var(--nf-text-primary);
        font: inherit;
      }
      .naif-datagrid__editor:focus-visible {
        outline: 1px solid transparent;
      }
      /* The select editor is the library's select on its own plate, as
         tall as the cell, so the row does not move while it is open. */
      .naif-datagrid .naif-datagrid__picker.naif-alone {
        height: calc(1lh + 2 * var(--nf-grid-cell-y) - 2px);
        min-width: 6ch;
        margin-block: calc(-1 * var(--nf-grid-cell-y) + 1px);
        font: inherit;
        letter-spacing: inherit;
      }
      /* The meter: 48px, 10px air, the value right-aligned in 32px. */
      .naif-datagrid__meter {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .naif-datagrid__meter > .naif-meter {
        flex: none;
        width: 48px;
      }
      .naif-datagrid__meter .naif-meter__head {
        display: none;
      }
      .naif-datagrid__meter .naif-meter__notch {
        top: -3px;
        height: 8px;
      }
      .naif-datagrid__meter-value {
        min-width: 32px;
        text-align: end;
      }

      /* A section of rows: its header spans the table. */
      .naif-datagrid__table .naif-datagrid__section > th {
        padding: 14px 16px 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__section-label,
      .naif-datagrid__group-label {
        margin-inline-end: 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-primary);
      }
      /* A group of rows (grouping): the same header, folding, with its count. */
      .naif-datagrid__table .naif-datagrid__group > th {
        padding-block: 10px 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__group-button {
        gap: 8px;
        align-items: baseline;
      }
      .naif-datagrid__group-button > .naif-datagrid__twist {
        align-self: center;
      }
      .naif-datagrid__group-label {
        margin-inline-end: 0;
      }
      .naif-datagrid__group-count {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .naif-datagrid__group-note {
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__table .naif-datagrid__ink--success {
        color: var(--nf-status-ok);
      }
      .naif-datagrid__table .naif-datagrid__ink--warning {
        color: var(--nf-status-watch);
      }
      .naif-datagrid__table .naif-datagrid__ink--critical {
        color: var(--nf-status-critical);
      }
      .naif-datagrid__table .naif-datagrid__ink--accent {
        color: var(--nf-accent);
      }
      .naif-datagrid__spacer td {
        padding: 0;
        border: 0;
      }

      /* The loading line lies on the header's lower edge. */
      .naif-datagrid__body > .naif-datagrid__loading {
        position: absolute;
        top: var(--naif-datagrid-head, 0px);
        right: 0;
        left: 0;
        z-index: 4;
      }

      /* In place of the rows: the state component (spec §19) — loading,
         nothing, no match — or the page's own template. */
      .naif-datagrid__message {
        min-width: 0;
      }
      .naif-datagrid__silence {
        visibility: hidden;
      }

      /* 4. The footer band: what there is — the range, the total, how many
         are picked — and the pages at the end (K-82). The count comes after
         the words, so nothing in it moves when rows are picked. */
      .naif-datagrid__footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 24px;
        min-height: var(--nf-control-s);
        padding-block: 8px;
        padding-inline: 16px 12px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__footer > :is(.naif-datagrid__pager, .naif-datagrid__more) {
        margin-inline-start: auto;
      }
      .naif-datagrid__count {
        white-space: nowrap;
        color: var(--nf-text-primary);
      }
      .naif-datagrid__count-n {
        font-family: var(--nf-font-mono);
        font-weight: 600;
      }
      .naif-datagrid__footer-words {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 24px;
      }
      .naif-datagrid__range {
        color: var(--nf-text-primary);
      }
      .naif-datagrid__pager {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      /* Right to left, previous points right and next left. */
      .naif-datagrid__pager .naif-icon:dir(rtl),
      .naif-datagrid__pane-back .naif-icon:dir(rtl),
      .naif-datagrid__detail-button .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-datagrid__page {
        padding: 0 8px;
        font: var(--nf-type-mono);
        color: var(--nf-text-primary);
      }

      /* Forced colours: the tones are gone; the lines stay in the text
         colour, the selected and hovered rows are outlined, the focus too. */
      @media (forced-colors: active) {
        .naif-datagrid,
        .naif-datagrid__toolbar,
        .naif-datagrid__footer,
        .naif-datagrid__pane,
        .naif-datagrid__pane-head,
        .naif-datagrid__head > * {
          border-color: CanvasText;
        }
        .naif-datagrid__row:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-datagrid__row--selected,
        .naif-datagrid__row--active {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-datagrid__row:is(:focus-visible, [data-naif-state~='focus']),
        .naif-datagrid__table [data-edit]:focus-visible,
        .naif-datagrid__sort:focus-visible,
        .naif-datagrid__resize:focus-visible,
        .naif-datagrid__scroll:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -3px;
        }
        .naif-datagrid__resize:hover {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-datagrid__table thead th.naif-datagrid__drop {
          outline: 2px solid Highlight;
          outline-offset: -2px;
        }
        .naif-datagrid__filter-button--on {
          outline: 1px solid Highlight;
        }
        .naif-datagrid__radio > input {
          border: 1px solid CanvasText;
        }
        .naif-datagrid__radio-dot {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-datagrid__editor {
          border: 1px solid CanvasText;
        }
        /* Stale data stays apart from live data: the system's grey, on its
           words and the grid's own quiet parts (controls keep theirs). */
        .naif-datagrid__table .naif-datagrid__tone--muted,
        .naif-datagrid__table
          .naif-datagrid__tone--muted
          :is(
            .naif-datagrid__unit,
            .naif-datagrid__sub,
            .naif-datagrid__empty,
            .naif-datagrid__meter-value
          ) {
          color: GrayText;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-datagrid__twist > .naif-icon {
          transition: none;
        }
      }
    `,
  ],
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class NaifDatagrid<T = any> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = inject(LOCALE_ID);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly text = inject(NAIF_DATAGRID_TEXT);
  private readonly menus = inject(NaifMenuService);
  private readonly tips = inject(NaifTooltips);
  private readonly defaults = inject(NAIF_DATAGRID_DEFAULTS, { optional: true }) ?? {};
  private readonly numbers = new Intl.NumberFormat(this.locale);
  private readonly percents = new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 });
  private readonly collator = new Intl.Collator(this.locale, {
    numeric: true,
    sensitivity: 'base',
  });
  private readonly gridNo = ++nextGrid;
  /** @internal */
  protected readonly minColumnWidth = MIN_COLUMN_WIDTH;

  // ── data ──
  /** The columns, in order. */
  readonly columns = input<readonly NaifDatagridColumn<T>[]>([]);
  /** The rows: all of them on the client, the current page on the server. */
  readonly rows = input<readonly T[]>([]);
  /**
   * A row's identity: a key (`rowId="id"`) or a function. Set it for live
   * data, so the selection, the open detail and the focus follow a row across
   * refreshes that replace its object. Without it a row is its object.
   */
  readonly rowId = input<NaifRowId<T> | null>(null);
  /** Any of the grid's words, for this grid (merged over the app's). */
  readonly labels = input<Partial<NaifDatagridLabels>>({});
  /** The grid's title, drawn above the header; it names the table and its regions. */
  readonly caption = input('');
  /**
   * A row's name, for "Select <name>" and "Actions for <name>", taken as
   * given. By default the first column's words; where rows share them, the
   * words of the next columns that tell them apart follow until no other row
   * has the name ("web-01, 8080"), and the row's place if none does
   * ("web-01, row 3").
   */
  readonly rowName = input<((row: T) => string) | null>(null);
  /** The table's accessible name, when there is no `caption` to read ("Virtual machines"). */
  readonly ariaLabel = input('');
  /** Or the id of the heading that names it. */
  readonly ariaLabelledby = input('');
  /**
   * The field it is written in, if any — a grid a choice is made in: its
   * label names the table when nothing else does (K-69). Only the field of
   * the same template (`host`).
   */
  private readonly field = inject(NaifField, { optional: true, host: true });
  protected readonly tableLabelledBy = computed(
    () =>
      this.ariaLabelledby() ||
      (!this.ariaLabel() && !this.caption() && this.field?.label() ? this.field.labelId : null),
  );
  /** What the rows are, in the plural: "Loading virtual machines…", "No virtual machines yet". */
  readonly noun = input('rows');

  // ── look ──
  /** Dense rows (K-15): `data-naif-density="compact"`; without it the grid follows the page. */
  readonly dense = input<boolean | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
  });
  /** UIStruct's name for {@link dense}. */
  readonly compact = input(false, { transform: booleanAttribute });
  /**
   * Every value on one line: a `wrap` column does not wrap, and a value that
   * does not fit ends in an ellipsis — cut at the column's stated width, else
   * at 360 px — and says itself whole in the tooltip.
   */
  readonly singleLine = input(false, { transform: booleanAttribute });
  /** No frame of its own: the grid lies in another sheet or a layer. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** The toolbar's control size: the quick filter's (`sm`, `md`, `lg`). */
  readonly toolbarSize = input<'sm' | 'md' | 'lg' | undefined>(undefined);
  /**
   * Said in the rows' place when there are none. Unset: "No <noun> yet".
   * `''` says nothing: the place stays, empty and silent (UIStruct's
   * untitled state).
   */
  readonly emptyText = input<string | null | undefined>(undefined);
  /** Cells aligned to the top (a ledger), or the middle. */
  readonly verticalAlign = input<'middle' | 'top'>('middle');
  /**
   * Whether the sorted column's head says so (text-primary, the arrow). A
   * grid whose order is what it is — a ledger, newest first — sorts without
   * marking a head the user never chose.
   */
  readonly sortMark = input(true, { transform: booleanAttribute });
  /** A row's status, over all its cells: `muted` for stale data. */
  readonly rowStatus = input<((row: T) => NaifDatagridStatus | null | undefined) | null>(null);
  /** A row's documented state, `hover` or `focus`, written as `data-naif-state`. */
  readonly rowState = input<((row: T) => string | null | undefined) | null>(null);
  /** Rows cut into sections, each under a header row spanning the table (the ledger's days). */
  readonly sections = input<((row: T) => NaifDatagridSection | null | undefined) | null>(null);
  /** Hold the header and scroll the rows: `auto` over 20 rows. */
  readonly fixedHeader = input<boolean | 'auto'>('auto');
  /**
   * The rows' height: px, any CSS length, or `'fill'` — the room left in the
   * nearest scrolling ancestor. `undefined` takes `provideNaifDatagridDefaults`;
   * `null` takes one grid out of it.
   */
  /* eslint-disable @angular-eslint/no-input-rename -- UIStruct's input name; the class keeps it for what it computes */
  readonly maxHeightInput = input<
    number | 'fill' | string | null | undefined,
    number | 'fill' | string | null | undefined
  >(undefined, { alias: 'maxHeight', transform: (v) => (v === '' ? 'fill' : v) });
  /** The least a `'fill'` grid is given, px; 280 by default. */
  readonly fillMinInput = input<number | null>(null, { alias: 'fillMin' });
  /* eslint-enable @angular-eslint/no-input-rename */
  /**
   * The table's own minimum width; it scrolls sideways inside the sheet
   * below it. Unset, `max-content` — its one-line width — unless the app's
   * `fit` is `'sheet'` or its values wrap (`provideNaifDatagridDefaults`,
   * K-78); `''` none.
   */
  readonly minWidth = input<string | undefined>(undefined);
  /** A density button among the tools, beside the column chooser. */
  readonly densityToggle = input(false, { transform: booleanAttribute });

  // ── state ──
  /** Something is loading: the line after the delay; the rows stay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * The read failed, and what to say. With no rows it stands in their place;
   * with rows they stay, grey and stale, under a line that says so.
   */
  readonly error = input<string | null>(null);
  /**
   * A read that failed or answered in part, said in full (spec §19, review
   * R-29): the source, since when, as of when, a request id. Wins over `error`.
   */
  /* eslint-disable @angular-eslint/no-input-rename -- UIStruct's input name; the class keeps it for what it computes */
  readonly problemInput = input<NaifProblem | null>(null, { alias: 'problem' });
  /* eslint-enable @angular-eslint/no-input-rename */
  /**
   * Retry, from the error or the line above the rows. Offered only while the
   * page listens: the grid's own binding on its state is not a listener.
   */
  readonly retry = output<void>();
  protected readonly heard = naifHeard(this.retry);
  /** The page listens to `(retry)`; read at each check, listeners come before it. */
  protected retryHeard(): boolean {
    return this.heard.observed;
  }
  /** Remembered state: `key` keeps the columns in local storage, `sync` draws refresh. */
  readonly state = input<NaifDatagridState>({});
  /** The refresh button was pressed (`state.sync`). */
  readonly syncChange = output<void>();
  /** The column chooser among the tools. */
  readonly columnChooser = input(false, { transform: booleanAttribute });
  /** The tools (column chooser, refresh) stay, unavailable. */
  readonly footerActionsDisabled = input(false, { transform: booleanAttribute });
  /** Two-way: the user's column widths, hidden columns, order and sort. */
  readonly columnState = model<NaifDatagridColumnState | null>(null);

  // ── selection ──
  /** How rows are picked: `{ enabled, mode, column, rowSelectable, groupSelect, initial }`. */
  readonly selection = input<NaifDatagridSelection<T>>({});
  /** Two-way, several rows: their ids (by `rowId`), in the order they were picked. */
  readonly selectedIds = model<readonly unknown[] | null>(null);
  /** Two-way, one row: its id, or null. */
  readonly selectedId = model<unknown>(null);
  /** The picked rows changed: all of them, also those on other pages. */
  readonly selectionChange = output<T[]>();
  /** What the band offers for the selection. */
  readonly bulkActions = input<readonly NaifDatagridBulkAction<T>[]>([]);
  /** A bulk action ran on the selected ids. */
  readonly bulkAction = output<NaifDatagridBulkEvent>();
  /**
   * Each row's menu, as data (UIStruct's `rowActions`): every row takes a ⋯
   * at its end that opens these entries, and the right button and Shift+F10
   * on the row open them too. An entry runs its `action` with the row, then
   * `rowAction` says which. A row given no entries opens nothing. A
   * `naifDatagridRowAction` template, where there is one, is the menu instead.
   *
   *   [rowActions]="(vm) => [{ label: 'Open console', action: () => open(vm) }, …]"
   */
  readonly rowActions = input<((row: T) => NaifMenuItem[]) | null>(null);
  /** An entry of a row's `rowActions` menu was chosen: the row and the entry. */
  readonly rowAction = output<{ row: T; item: NaifMenuItem }>();

  // ── filtering ──
  /** The quick filter: `{ quick, fields, align }`. */
  readonly filtering = input<NaifDatagridFiltering>({});
  /** Two-way: the quick filter's words. */
  readonly quickFilter = model('');
  /** Two-way: the header filters, `key → words` or `key → checked values`. */
  readonly filters = model<NaifDatagridFilters>({});
  /** The scopes of the toolbar's segmented, with counts (Naif's own, spec §12). */
  readonly scopes = input<readonly NaifDatagridScope<T>[]>([]);
  /** Two-way: the chosen scope's id; the first when null. */
  readonly scope = model<string | null>(null);
  /** The scopes' accessible name. Empty: the words' "Filter by state". */
  readonly scopeAriaLabel = input('');

  // ── order and pages ──
  /** How rows are paged: `'pages'`, `'more'`, or `{ mode, pageSize, hasMore, loadingMore, moreTotal, lazy, total }`. */
  /* eslint-disable @angular-eslint/no-input-rename -- UIStruct's input name; the class keeps it for what it computes */
  readonly pagingInput = input<'pages' | 'more' | NaifDatagridPaging>('pages', { alias: 'paging' });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** Two-way: the page, from 1. */
  readonly page = model(1);
  /** On the server (`paging.lazy`): what to load whenever the page, sort or filters change. */
  private readonly asked = new Subject<NaifDatagridLazyState>();
  readonly lazyLoad = outputFromObservable(this.asked);
  /** `paging.mode: 'more'`: the user asked for the next slice. */
  readonly loadMore = output<void>();
  /** Render only the rows in view: `virtual`, or `{ viewportHeight, rowHeight }`. */
  /* eslint-disable @angular-eslint/no-input-rename -- UIStruct's input name; the class keeps it for what it computes */
  readonly virtualInput = input<
    boolean | NaifDatagridVirtual,
    boolean | '' | NaifDatagridVirtual | null | undefined
  >(false, { alias: 'virtual', transform: objectOrBoolean });
  /* eslint-enable @angular-eslint/no-input-rename */

  // ── features ──
  /** Rows open in place to show their `naifRowDetail` template below them. */
  readonly expandable = input(false, { transform: booleanAttribute });
  /** The detail pane beside the rows: `pane`, or `{ listWidth, takeoverWidth }`. */
  /* eslint-disable @angular-eslint/no-input-rename -- UIStruct's input name; the class keeps it for what it computes */
  readonly paneInput = input<
    boolean | NaifDatagridPane,
    boolean | '' | NaifDatagridPane | null | undefined
  >(false, { alias: 'pane', transform: objectOrBoolean });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** Two-way: the row whose pane is open (its id), or null. */
  readonly activeRowId = model<unknown>(null);
  /** How rows are grouped: `{ by, groups, showEmpty, childrenKey }`. */
  readonly grouping = input<NaifDatagridGrouping>({});
  /** Two-way: the values of the folded groups. */
  readonly collapsedGroups = model<readonly unknown[]>([]);
  /** The user may drag a column's edge (or step it with the arrows). */
  readonly resizable = input(false, { transform: booleanAttribute });
  /** The user may drag a header to move its column. */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /** A pencil on an editable cell under the pointer or the focus. */
  readonly editHint = input(false, { transform: booleanAttribute });
  /** An editable cell was committed. */
  readonly cellEdit = output<NaifDatagridCellEdit<T>>();
  /**
   * `table`: each control takes a tab stop. `grid`: the grid is one tab stop
   * (`role="grid"`), ↑ ↓ Home End move between rows, → ← through a row's
   * controls, Space picks, Enter opens, Esc comes back.
   */
  readonly interactionMode = input<'table' | 'grid'>('table');
  /** A row was opened: a double-click, or Enter on the focused row. */
  readonly rowActivate = output<T>();

  // ── templates ──
  private readonly cellTemplates = contentChildren(NaifCellDef);
  private readonly emptySlot = contentChild(NaifDatagridEmpty);
  private readonly actionSlot = contentChild(NaifDatagridRowAction);
  private readonly sectionSlot = contentChild(NaifDatagridSectionHeader);
  private readonly groupHeaderSlot = contentChild(NaifGroupHeaderDef);
  private readonly detailSlot = contentChild(NaifRowDetailDef);
  private readonly actionBarSlot = contentChild(NaifDatagridActionBar);
  private readonly captionSlot = contentChild(NaifDatagridActionBarCaption);
  private readonly toolbarEndSlot = contentChild(NaifDatagridToolbarEnd);
  private readonly footerSlot = contentChild(NaifDatagridFooter);
  protected readonly paneTitleSlot = contentChild(NaifDetailPaneTitle);
  protected readonly emptyTemplate = computed(() => this.emptySlot()?.template ?? null);
  protected readonly actionTemplate = computed(() => this.actionSlot()?.template ?? null);
  protected readonly sectionTemplate = computed(() => this.sectionSlot()?.template ?? null);
  protected readonly groupHeaderTemplate = computed(() => this.groupHeaderSlot()?.template ?? null);
  protected readonly detailTemplate = computed(() => this.detailSlot()?.template ?? null);
  private readonly cellMap = computed(() => {
    const map = new Map<string, TemplateRef<NaifCellContext>>();
    for (const c of this.cellTemplates()) map.set(c.key(), c.template);
    return map;
  });

  private readonly scrollEl = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly actionCells = viewChildren(NaifDatagridActionCell);
  private readonly headEl = viewChild<ElementRef<HTMLElement>>('head');
  private readonly allBox = viewChild<NaifCheckbox, ElementRef<HTMLElement>>('all', {
    read: ElementRef,
  });

  // ── words ──
  /** The words: the app's, then this grid's `labels`. */
  protected readonly L = computed(() => ({ ...this.text, ...this.labels() }));
  protected readonly captionId = `naif-datagrid-caption-${this.gridNo}`;
  protected readonly editHintId = `naif-datagrid-edit-${this.gridNo}`;
  protected readonly radioName = `naif-datagrid-pick-${this.gridNo}`;
  /** A landmark's name, after the caption when the grid has one. */
  protected regionName(base: string): string {
    const caption = this.caption().trim();
    return caption ? `${caption} ${base}` : base;
  }
  protected readonly scrollName = computed(
    () => this.ariaLabel() || (this.caption() ? this.regionName(this.L().rows) : ''),
  );

  // ── the feature objects, read ──
  protected readonly pagingCfg = computed<NaifDatagridPaging>(() => {
    const v = this.pagingInput();
    return typeof v === 'string' ? { mode: v } : v;
  });
  protected readonly pagingMode = computed(() => this.pagingCfg().mode ?? 'pages');
  /** Rows per page (`paging.pageSize`); 0 shows every row. */
  readonly pageSize = computed(() => this.pagingCfg().pageSize ?? 0);
  protected readonly hasMore = computed(() => this.pagingCfg().hasMore ?? false);
  protected readonly loadingMore = computed(() => this.pagingCfg().loadingMore ?? false);
  protected readonly moreTotal = computed(() => this.pagingCfg().moreTotal ?? null);
  /** The server's row count (`paging.total`). */
  readonly total = computed(() => this.pagingCfg().total ?? null);
  protected readonly virtualCfg = computed<NaifDatagridVirtual>(() => {
    const v = this.virtualInput();
    return typeof v === 'boolean' ? (v ? { enabled: true } : {}) : { enabled: true, ...v };
  });
  /** Whether the grid draws only the rows in view. */
  readonly virtual = computed(() => this.virtualCfg().enabled ?? false);
  protected readonly viewportHeight = computed(() => this.virtualCfg().viewportHeight ?? 360);
  protected readonly paneCfg = computed<NaifDatagridPane>(() => {
    const v = this.paneInput();
    return typeof v === 'boolean' ? (v ? { enabled: true } : {}) : { enabled: true, ...v };
  });
  protected readonly paneListWidth = computed(() => this.paneCfg().listWidth ?? '260px');
  protected readonly paneTakeoverWidth = computed(() => this.paneCfg().takeoverWidth ?? 900);
  protected readonly groupBy = computed(() => this.grouping().by ?? null);
  protected readonly childrenKey = computed(() =>
    this.groupBy() ? null : (this.grouping().childrenKey ?? null),
  );
  protected readonly quickFilterable = computed(() => this.filtering().quick ?? false);
  /** Where the quick filter sits: at the end, with the tools (K-83), unless told `start`. */
  protected readonly quickFilterAlign = computed(() => this.filtering().align ?? 'end');
  protected readonly sync = computed(() => this.state().sync ?? false);
  private readonly stateKey = computed(() => this.state().key ?? null);
  /** Whether the columns go under UIStruct's key too (K-75). */
  private readonly writeBack = inject(NAIF_UISTRUCT_WRITE_BACK);
  protected readonly groupSelect = computed(() => this.selection().groupSelect ?? false);

  /** How rows are picked: `selection.mode`, else `multiple` when `selection.enabled`. */
  protected readonly mode = computed<'none' | 'multiple' | 'single'>(() => {
    const s = this.selection();
    const explicit = s.mode ?? 'none';
    if (explicit !== 'none') return explicit;
    return s.enabled ? 'multiple' : 'none';
  });
  protected readonly hasSelectionColumn = computed(
    () => this.mode() !== 'none' && (this.selection().column ?? 'auto') !== 'none',
  );
  protected readonly gridMode = computed(() => this.interactionMode() === 'grid');
  protected readonly tableRole = computed(() =>
    this.childrenKey() ? 'treegrid' : this.gridMode() ? 'grid' : null,
  );

  // ── density ──
  /** The density button's own choice, until the input changes. */
  private readonly compactChoice = linkedSignal(() => this.dense() ?? this.compact());
  protected readonly isCompact = computed(() => this.compactChoice());
  protected readonly fieldSize = computed<NaifControlSize>(() => this.toolbarSize() ?? 'md');

  // ── the failure ──
  /** The failure said: `problem`, else `error` as an error's sentence. */
  protected readonly problem = computed<NaifProblem | null>(() => {
    const p = this.problemInput();
    if (p) return p;
    const e = this.error();
    return e ? { kind: 'error', description: e } : null;
  });
  /**
   * A refresh failed with rows on screen: they are stale.
   * @internal
   */
  readonly failed = computed(() => this.problem()?.kind === 'error' && this.rows().length > 0);
  /** The line above the rows: a partial answer, or a failed refresh. */
  protected readonly problemLine = computed(() => {
    const p = this.problem();
    return p && (p.kind === 'partial' || this.rows().length > 0) ? p : null;
  });

  // ── height ──
  protected readonly maxHeightSetting = computed<number | 'fill' | string | null>(() => {
    const asked = this.maxHeightInput();
    if (asked !== undefined) return asked;
    return this.defaults.maxHeight ?? null;
  });
  protected readonly fillMin = computed(() => this.fillMinInput() ?? this.defaults.fillMin ?? 280);

  // ── width and wrapping (K-78) ──
  /** Every value may wrap: the app's policy, on a grid that is not singleLine. */
  protected readonly wraps = computed(
    () => this.defaults.wrap === 'unless-single-line' && !this.singleLine(),
  );
  /**
   * The table's least width: the grid's own; else its one-line width, unless
   * the app fits tables to their sheet or this one's values wrap — then
   * none, and the browser's table layout gives each stated width way toward
   * its column's content where the row does not fit.
   */
  protected readonly tableMinWidth = computed(() => {
    const own = this.minWidth();
    if (own !== undefined) return own || null;
    return this.defaults.fit === 'sheet' || this.wraps() ? null : 'max-content';
  });
  private readonly fillCap = signal<number | null>(null);
  /** What a 'fill' grid watches; made the first time it fills. */
  private fill: NaifFillWatch | null = null;
  /** The rows' height cap in px, when it is one; `'fill'` once measured. */
  readonly maxHeight = computed<number | null>(() => {
    const asked = this.maxHeightSetting();
    if (asked === 'fill') return this.fillCap();
    return typeof asked === 'number' ? asked : null;
  });
  protected readonly scrollMaxHeight = computed<string | null>(() => {
    if (this.virtual()) return `${this.viewportHeight()}px`;
    const asked = this.maxHeightSetting();
    if (asked === 'fill') return this.fillCap() === null ? null : `${this.fillCap()}px`;
    if (typeof asked === 'number') return `${asked}px`;
    return asked || null;
  });

  // ── state ──
  /** The pointer is over the table. */
  protected readonly pointerIn = signal(false);
  /** The focus is in the rows. */
  private readonly focusIn = signal(false);
  /** The user is working in the rows: a live update does not reorder them. */
  private readonly holding = computed(() => this.pointerIn() || this.focusIn());
  private readonly sortState = signal<NaifDatagridSort | null>(null);
  /** The sort the rows are in: a column and a direction, or none. */
  readonly sort = this.sortState.asReadonly();
  private readonly selected = signal<ReadonlySet<unknown>>(new Set());
  protected readonly selectedCount = computed(() => this.selected().size);
  private readonly expandedRows = signal<ReadonlySet<unknown>>(new Set());
  private readonly expandedTree = signal<ReadonlySet<unknown>>(new Set());
  protected readonly columnWidths = signal<ReadonlyMap<string, number>>(new Map());
  protected readonly hiddenColumns = signal<ReadonlySet<string>>(new Set());
  private readonly columnOrder = signal<readonly string[] | null>(null);
  /** The header cells' widths, measured whenever the grid changes size. */
  private readonly measured = signal<ReadonlyMap<string, number>>(new Map());
  protected readonly narrowPane = signal(false);
  /** The rows run past the sheet, sideways or down. */
  private readonly overflowing = signal(false);
  /** The columns run past the sheet sideways. */
  private readonly overflowingX = signal(false);
  private readonly scrollTop = signal(0);
  private readonly measuredRowHeight = signal<number | null>(null);
  /** The row the grid's one tab stop is on (grid, tree and pane keys). */
  private readonly cursorKey = signal<string | null>(null);

  /**
   * On the server: the grid shows what it is given and asks for the rest.
   * Unset `paging.lazy` decides by itself the first time the data runs past
   * 500 rows, and keeps it (UIStruct e2ea5b5: a mode that turns back by
   * itself stops asking).
   */
  private readonly big = computed(
    () =>
      this.rows().length > NAIF_DATAGRID_CLIENT_LIMIT ||
      (this.total() ?? 0) > NAIF_DATAGRID_CLIENT_LIMIT,
  );
  private readonly server = linkedSignal<{ lazy: boolean | undefined; big: boolean }, boolean>({
    source: () => ({ lazy: this.pagingCfg().lazy, big: this.big() }),
    computation: (src, prev) =>
      src.lazy !== undefined
        ? src.lazy
        : (src.big && this.asked.observed) || (prev?.source.lazy === undefined && !!prev?.value),
  });
  /**
   * The grid sorts, filters and pages on the server.
   * @internal
   */
  readonly lazy = this.server.asReadonly();

  // ── columns ──
  /** The declared columns in the user's order. */
  private readonly orderedColumns = computed(() => {
    const cols = this.columns();
    const order = this.columnOrder();
    if (!order?.length) return cols;
    const byKey = new Map(cols.map((c) => [c.key, c]));
    const out: NaifDatagridColumn<T>[] = [];
    for (const key of order) {
      const c = byKey.get(key);
      if (c) {
        out.push(c);
        byKey.delete(key);
      }
    }
    for (const c of cols) if (byKey.has(c.key)) out.push(c);
    return out;
  });
  /** The columns drawn: not put away; while the pane is open, those it keeps (or the first). */
  protected readonly shownColumns = computed(() => {
    const hidden = this.hiddenColumns();
    const shown = this.orderedColumns().filter((c) => !hidden.has(c.key));
    if (!this.paneOpen()) return shown;
    const kept = shown.filter((c) => c.keepInPane);
    return kept.length ? kept : shown.slice(0, 1);
  });
  /** The columns the chooser lists: all but the first, the row's header, unless they say otherwise. */
  protected readonly hideable = computed(() => {
    const first = this.columns()[0]?.key;
    return this.orderedColumns().filter((c) => c.hideable ?? c.key !== first);
  });
  protected readonly runs = computed<ColumnRun<T>[]>(() => {
    const out: ColumnRun<T>[] = [];
    for (const c of this.shownColumns()) {
      const group = c.group ?? null;
      const last = out[out.length - 1];
      if (last && last.group === group && group !== null) last.columns.push(c);
      else if (last && last.group === null && group === null) last.columns.push(c);
      else out.push({ group, columns: [c] });
    }
    return out;
  });
  protected readonly grouped = computed(() => this.runs().some((r) => r.group !== null));
  /** The first column of each group, and every `separated` column, carry a line on their start side. */
  private readonly startKeys = computed(() => {
    const keys = new Set<string>();
    for (const run of this.runs()) if (run.group) keys.add(run.columns[0].key);
    for (const c of this.shownColumns()) if (c.separated) keys.add(c.key);
    return keys;
  });

  // ── the utility columns ──
  protected readonly canExpand = computed(
    () => this.expandable() && !this.paneCfg().enabled && !!this.detailTemplate(),
  );
  protected readonly canDetail = computed(
    () => (this.paneCfg().enabled ?? false) && !!this.detailTemplate(),
  );
  protected readonly activeRow = computed(() => {
    const id = this.activeRowId();
    if (id === null || id === undefined) return null;
    return this.rows().find((r) => this.idOf(r) === id) ?? null;
  });
  protected readonly paneOpen = computed(() => this.canDetail() && this.activeRow() !== null);
  protected readonly canActions = computed(
    () => (!!this.actionTemplate() || !!this.rowActions()) && !this.paneOpen(),
  );
  /** The utility columns before the data, in UIStruct's order: detail, expand, select. */
  protected readonly utilityCols = computed(() => {
    const out: string[] = [];
    if (this.canDetail()) out.push('@detail');
    if (this.canExpand()) out.push('@expand');
    if (this.hasSelectionColumn()) out.push('@sel');
    return out;
  });
  protected readonly span = computed(
    () =>
      this.shownColumns().length +
      this.utilityCols().length +
      (this.canActions() ? 1 : 0) +
      (this.widthsApplied() ? 1 : 0),
  );

  // ── widths ──
  /** A column has been dragged (or a saved width restored): the widths lay the table out. */
  protected readonly widthsApplied = computed(
    () => this.columnWidths().size > 0 && this.measured().size > 0,
  );
  protected colWidth(c: NaifDatagridColumn<T>): string | null {
    const dragged = this.columnWidths().get(c.key);
    if (dragged !== undefined) return `${dragged}px`;
    if (this.widthsApplied()) {
      const px = this.measured().get(c.key);
      if (px !== undefined) return `${px}px`;
    }
    return c.width ?? null;
  }
  protected utilWidth(key: string): number | null {
    if (!this.widthsApplied()) return null;
    return this.measured().get(key) ?? null;
  }
  /**
   * singleLine: where a column's cells are cut, by column — its stated width
   * when that is a length. A percentage is not a cap (it would be the
   * table's share of itself); the stylesheet's 360 px stands in for it.
   */
  protected readonly caps = computed(() => {
    const out = new Map<string, string>();
    if (!this.singleLine()) return out;
    for (const c of this.shownColumns()) {
      const width = c.width?.trim();
      if (width && CAP_LENGTH.test(width)) out.set(c.key, width);
    }
    return out;
  });
  /** The fixed table's width: every column's, so a wider one scrolls and a narrower leaves the filler. */
  protected readonly fixedWidth = computed(() => {
    let px = 0;
    const m = this.measured();
    for (const key of this.utilityCols()) px += m.get(key) ?? 0;
    for (const c of this.shownColumns())
      px += this.columnWidths().get(c.key) ?? m.get(c.key) ?? MIN_COLUMN_WIDTH;
    if (this.canActions()) px += m.get('@actions') ?? 0;
    return px;
  });
  protected canResize(c: NaifDatagridColumn<T>): boolean {
    return c.resizable ?? this.resizable();
  }
  protected separatorValue(key: string): number {
    return this.columnWidths().get(key) ?? this.measured().get(key) ?? MIN_COLUMN_WIDTH;
  }

  // ── held columns ──
  protected readonly stickyActive = computed(
    () => !this.paneOpen() && this.shownColumns().some((c) => c.sticky),
  );
  private readonly stickyOffsets = computed(() => {
    const map = new Map<string, number>();
    if (!this.stickyActive()) return map;
    const m = this.measured();
    let x = 0;
    for (const key of this.utilityCols()) {
      map.set(key, x);
      x += m.get(key) ?? 0;
    }
    for (const c of this.shownColumns()) {
      if (!c.sticky) continue;
      map.set(c.key, x);
      const stated = /^(\d+(?:\.\d+)?)px$/.exec((c.width ?? '').trim());
      x += this.columnWidths().get(c.key) ?? m.get(c.key) ?? (stated ? Number(stated[1]) : 120);
    }
    return map;
  });
  protected stickyStart(key: string): number | null {
    return this.stickyOffsets().get(key) ?? null;
  }
  protected isSticky(c: NaifDatagridColumn<T>): boolean {
    return !!c.sticky && this.stickyActive();
  }
  protected readonly lastStickyKey = computed(() => {
    if (!this.stickyActive()) return null;
    let last: string | null = null;
    for (const c of this.shownColumns()) if (c.sticky) last = c.key;
    return last;
  });

  // ── scopes, quick filter, header filters ──
  protected readonly activeScope = computed(() => {
    const scopes = this.scopes();
    const id = this.scope();
    return scopes.some((f) => f.id === id) ? id : (scopes[0]?.id ?? null);
  });
  private readonly chosenScope = computed(() =>
    this.scopes().find((f) => f.id === this.activeScope()),
  );
  /** The chosen scope's words, unless it is the first, which filters nothing. */
  protected readonly filterName = computed(() => {
    const f = this.chosenScope();
    return f && f !== this.scopes()[0] ? f.label : null;
  });
  protected readonly scopeOptions = computed<NaifSegmentedOption<string>[]>(() => {
    const rows = this.rows();
    const client = !this.lazy();
    return this.scopes().map((f) => ({
      value: f.id,
      label: f.label,
      count:
        f.count ??
        (client ? (f.predicate ? rows.filter(f.predicate).length : rows.length) : undefined),
      status: f.status,
    }));
  });
  /** The quick filter's words, as the server is told them. */
  private readonly quickTerm = computed(() => this.quickFilter().trim().toLowerCase());
  /** The search words, for the no-match sentence. */
  protected readonly search = computed(() => this.quickFilter().trim());
  private readonly activeFilters = computed(() =>
    Object.entries(this.filters()).filter(([, v]) =>
      Array.isArray(v) ? v.length > 0 : String(v ?? '').trim() !== '',
    ),
  );
  private readonly anyFilter = computed(
    () => !!this.quickTerm() || this.activeFilters().length > 0 || this.filterName() !== null,
  );
  private matches(row: T): boolean {
    const predicate = this.chosenScope()?.predicate;
    if (predicate && !predicate(row)) return false;
    const term = this.quickTerm();
    if (term && !this.quickText(row).includes(term)) return false;
    for (const [key, v] of this.activeFilters()) {
      const col = this.columnOf(key);
      const value = col ? naifDatagridValueOf(col, row) : this.rawKey(row, key);
      if (Array.isArray(v)) {
        if (!v.some((opt) => opt === value)) return false;
      } else if (
        !String(value ?? '')
          .toLowerCase()
          .includes(String(v).trim().toLowerCase())
      )
        return false;
    }
    return true;
  }
  /** The client's rows after the scope, the quick filter and the header filters. */
  private readonly filteredRows = computed(() => {
    const rows = this.rows();
    if (this.lazy() || !this.anyFilter()) return rows;
    return rows.filter((row) => this.matches(row));
  });
  /** "12 / 480" beside the quick filter while a client filter narrows the rows. */
  protected readonly filterNote = computed(() => {
    if (this.lazy() || !this.anyFilter()) return null;
    return `${this.number(this.filteredRows().length)} / ${this.number(this.rows().length)}`;
  });

  // ── order ──
  /** Tree mode: the shown rows, each sibling level sorted, and their depth. */
  private readonly treeFlat = computed<{ rows: T[]; meta: Map<unknown, TreeMeta> }>(() => {
    const ck = this.childrenKey();
    const meta = new Map<unknown, TreeMeta>();
    if (!ck) return { rows: [], meta };
    const sort = this.sortState();
    const filtering = this.anyFilter();
    const kidsOf = (r: T) => ((r as Record<string, unknown> | null)?.[ck] as T[] | undefined) ?? [];
    const survives = (r: T): boolean => this.matches(r) || kidsOf(r).some(survives);
    const out: T[] = [];
    const walk = (rs: readonly T[], depth: number) => {
      for (const r of naifDatagridSort(rs, sort, this.columns(), this.collator)) {
        const kids = filtering ? kidsOf(r).filter(survives) : kidsOf(r);
        // A filter opens every branch, so a match is never hidden under a fold.
        const expanded = filtering || this.expandedTree().has(this.idOf(r));
        meta.set(this.idOf(r), { depth, hasChildren: kids.length > 0, expanded });
        out.push(r);
        if (kids.length && expanded) walk(kids, depth + 1);
      }
    };
    walk(filtering ? this.rows().filter(survives) : this.rows(), 0);
    return { rows: out, meta };
  });

  /**
   * The rows in order. While the user works in the rows, a live update keeps
   * the order they had (spec §9); a new sort, filter or search orders them
   * afresh, and so does leaving.
   */
  private readonly ordered = linkedSignal<
    { rows: readonly T[]; sort: NaifDatagridSort | null; key: string; hold: boolean },
    readonly T[]
  >({
    source: () => ({
      rows: this.filteredRows(),
      sort: this.lazy() ? null : this.sortState(),
      key: `${this.activeScope()}\u0000${this.quickTerm()}\u0000${JSON.stringify(this.filters())}\u0000${this.lazy()}`,
      hold: this.holding(),
    }),
    computation: (src, prev) => {
      const sorted = () => naifDatagridSort(src.rows, src.sort, this.columns(), this.collator);
      if (!src.hold || !prev) return sorted();
      const same =
        prev.source.key === src.key &&
        prev.source.sort?.key === src.sort?.key &&
        prev.source.sort?.dir === src.sort?.dir;
      if (!same) return sorted();
      // New rows find their place in the fresh order, sorted as it is.
      return naifDatagridKeepOrder(prev.value, sorted(), (row) => this.idOf(row));
    },
  });
  /** Every row the filters allow, in order: the tree flattened, the server's as given. */
  private readonly sorted = computed<readonly T[]>(() => {
    if (this.lazy()) return this.rows();
    if (this.childrenKey()) return this.treeFlat().rows;
    return this.ordered();
  });

  // ── pages ──
  protected readonly paged = computed(() => this.pageSize() > 0 && this.pagingMode() === 'pages');
  /** How many rows there are in all, after the filters: the footer's "of 214". */
  protected readonly count = computed(() =>
    this.lazy() ? (this.total() ?? this.rows().length) : this.sorted().length,
  );
  protected readonly pageCount = computed(() =>
    this.paged() ? Math.max(1, Math.ceil(this.count() / this.pageSize())) : 1,
  );
  protected readonly currentPage = computed(() =>
    Math.min(Math.max(1, Math.floor(this.page()) || 1), this.pageCount()),
  );
  private readonly pagedRows = computed<readonly T[]>(() => {
    const rows = this.sorted();
    if (this.lazy() || !this.paged() || this.groupBy()) return rows;
    const start = (this.currentPage() - 1) * this.pageSize();
    return rows.slice(start, start + this.pageSize());
  });

  // ── virtual ──
  private readonly rowPitch = computed(
    () => this.virtualCfg().rowHeight ?? this.measuredRowHeight() ?? 38,
  );
  private readonly vRange = computed(() => {
    const rh = Math.max(1, this.rowPitch());
    const n = this.sorted().length;
    const start = Math.max(0, Math.floor(this.scrollTop() / rh) - 6);
    const count = Math.ceil(this.viewportHeight() / rh) + 12;
    return { start, end: Math.min(n, start + count) };
  });
  /** The rows on screen: the virtual window, or the page. */
  readonly shownRows = computed<readonly T[]>(() =>
    this.virtual() ? this.sorted().slice(this.vRange().start, this.vRange().end) : this.pagedRows(),
  );
  protected readonly topPad = computed(() =>
    this.virtual() ? this.vRange().start * this.rowPitch() : 0,
  );
  protected readonly bottomPad = computed(() =>
    this.virtual() ? Math.max(0, (this.sorted().length - this.vRange().end) * this.rowPitch()) : 0,
  );
  /** A virtual or server grid draws a few rows of many, and says how many (the header counts). */
  protected readonly ariaRowCount = computed(() => {
    if (!this.virtual() && !this.lazy()) return null;
    return this.count() + 1;
  });
  private readonly shownIndex = computed(() => new Map(this.shownRows().map((r, i) => [r, i])));
  protected ariaRowIndex(row: T): number | null {
    if (this.ariaRowCount() === null) return null;
    const at = this.shownIndex().get(row);
    if (at === undefined) return null;
    const offset = this.virtual()
      ? this.vRange().start
      : this.lazy() && this.paged()
        ? (this.currentPage() - 1) * this.pageSize()
        : 0;
    return offset + at + 2;
  }
  protected readonly range = computed(() => {
    const shown = this.shownRows().length;
    if (!shown) return this.number(0);
    const first = this.paged() ? (this.currentPage() - 1) * this.pageSize() + 1 : 1;
    return `${this.number(first)}–${this.number(first + shown - 1)}`;
  });

  // ── body ──
  private readonly collapsedSet = computed(() => new Set(this.collapsedGroups()));
  private readonly groupItems = computed<BodyItem<T>[]>(() => {
    const by = this.groupBy();
    if (!by) return [];
    const map = new Map<unknown, T[]>();
    for (const row of this.sorted()) {
      const key = this.rawKey(row, by);
      const bucket = map.get(key);
      if (bucket) bucket.push(row);
      else map.set(key, [row]);
    }
    // Declared groups first, in the page's order (a triage page orders by
    // urgency); values nobody declared follow, in the order rows came.
    const declared = this.grouping().groups ?? [];
    const byValue = new Map(declared.map((d) => [d.value, d]));
    const order = [
      ...declared.map((d) => d.value),
      ...[...map.keys()].filter((k) => !byValue.has(k)),
    ];
    const folded = this.collapsedSet();
    const out: BodyItem<T>[] = [];
    for (const key of order) {
      const rows = map.get(key) ?? [];
      const def = byValue.get(key);
      if (!rows.length && (!def || !this.grouping().showEmpty)) continue;
      const collapsed = folded.has(key);
      out.push({
        key: `naif-group:${String(key)}`,
        group: {
          key,
          label: def?.label ?? String(key ?? '—'),
          count: def?.count ?? rows.length,
          collapsed,
          status: def?.status,
          note: def?.note,
        },
      });
      if (!collapsed) for (const row of rows) out.push({ key: this.keyOf(row), row });
    }
    return out;
  });
  protected readonly segments = computed<BodySegment<T>[]>(() => {
    if (this.groupBy() && !this.virtual()) {
      const items = this.groupItems();
      return [
        {
          key: 'groups',
          section: null,
          items,
          rows: items.filter((i) => i.row !== undefined).map((i) => i.row!),
        },
      ];
    }
    return naifDatagridSegments(this.shownRows(), this.sections()).map(
      (s: NaifDatagridSegment<T>) => ({
        key: s.key,
        section: s.section,
        rows: s.rows,
        items: s.rows.map((row) => ({ key: this.keyOf(row), row })),
      }),
    );
  });
  /** The rows the header checkbox picks: the page, or every row of the open groups. */
  private readonly selectionRows = computed<readonly T[]>(() =>
    this.groupBy() && !this.virtual() ? (this.segments()[0]?.rows ?? []) : this.pagedRows(),
  );
  protected readonly fixed = computed(() => {
    const fixed = this.fixedHeader();
    if (this.virtual()) return true;
    // A height given is a height to scroll in, however few the rows.
    return fixed === 'auto'
      ? this.shownRows().length > FIXED_HEADER_ROWS || this.maxHeightSetting() !== null
      : fixed;
  });

  // ── selection ──
  protected readonly allPageSelected = computed(() => {
    const rows = this.selectionRows();
    const picked = this.selected();
    return rows.length > 0 && rows.every((r) => picked.has(this.idOf(r)));
  });
  protected readonly somePageSelected = computed(
    () =>
      !this.allPageSelected() &&
      this.selectionRows().some((r) => this.selected().has(this.idOf(r))),
  );
  /** Whether `selectedId` has ever held a value. */
  private selectedIdDriven = false;
  /** The last row object of each picked id, so rows paged away stay in `selectionChange`. */
  private readonly pickedRows = new Map<unknown, T>();
  /** The row a Shift-click measures from, and whether this click is one. */
  private rangeAnchor: unknown = null;
  private rangeIntent = false;

  // ── loading and the words in place of rows ──
  protected readonly loadingShown = naifDelayed(() => this.loading());
  /** Nothing has come yet: the first load. */
  protected readonly firstLoad = computed(() => this.rows().length === 0);
  /**
   * What a screen reader is told when the order, the match or the page
   * changes and settles (WCAG 4.1.3).
   */
  protected readonly said = signal('');
  protected readonly note = computed(() =>
    this.loadingShown() && !this.firstLoad() ? this.L().refreshing : '',
  );
  protected readonly message = computed<'loading' | 'error' | NaifDatagridEmptyReason | null>(
    () => {
      if (this.shownRows().length || (this.groupBy() && this.groupItems().length)) return null;
      if (this.problem()?.kind === 'error' && !this.rows().length && !this.loading())
        return 'error';
      // Rows the client's filter hides: no match, refresh or not (§6).
      if (!this.lazy() && this.rows().length) return 'no-match';
      if (this.loading()) return this.loadingShown() ? 'loading' : null;
      return this.anyFilter() ? 'no-match' : 'empty';
    },
  );
  protected readonly emptyContext = computed<NaifDatagridEmptyContext>(() => {
    const reason = this.message() === 'no-match' ? 'no-match' : 'empty';
    return {
      $implicit: reason,
      reason,
      search: this.quickFilter(),
      filter: this.filterName(),
      clear: () => this.clearFilters(),
    };
  });

  // ── layout ──
  protected readonly hasToolbar = computed(
    () =>
      this.hasBulkGroup() ||
      this.quickFilterable() ||
      this.scopes().length > 0 ||
      !!this.actionBarSlot() ||
      !!this.captionSlot() ||
      !!this.toolbarEndSlot() ||
      this.columnChooser() ||
      this.densityToggle() ||
      this.sync(),
  );
  /** Rows are picked, several may be: the footer says how many (K-82). */
  protected readonly selecting = computed(
    () => this.mode() === 'multiple' && this.selectedCount() > 0,
  );
  /** The toolbar holds the selection's actions (K-82): a grid that picks several and acts on them. */
  protected readonly hasBulkGroup = computed(
    () => this.mode() === 'multiple' && this.bulkActions().length > 0,
  );
  protected readonly nothingSelected = computed(
    () => this.L().nothingSelected ?? NAIF_DATAGRID_TEXT_EN.nothingSelected!,
  );
  /** The picked rows the grid holds: fresh where the rows have them, the last seen otherwise. */
  private readonly pickedList = computed<readonly T[]>(() => {
    const picked = this.selected();
    const fresh = this.rows().filter((r) => picked.has(this.idOf(r)));
    const freshIds = new Set(fresh.map((r) => this.idOf(r)));
    const elsewhere = [...picked]
      .filter((id) => !freshIds.has(id))
      .map((id) => this.pickedRows.get(id))
      .filter((r): r is T => r !== undefined);
    return [...fresh, ...elsewhere];
  });
  /**
   * Each bulk action, on or off and why: off with nothing picked, off when
   * the page says so (`disabled`), off when it does not fit what is picked
   * (`when` gives the reason).
   */
  protected readonly bulkState = computed(() => {
    const picking = this.selecting();
    const rows = picking ? this.pickedList() : [];
    return this.bulkActions().map((action) => {
      if (!picking) return { action, off: true, reason: this.nothingSelected() };
      if (action.disabled) return { action, off: true, reason: action.disabledReason ?? '' };
      const fit = action.when?.(rows) ?? true;
      if (fit !== true) return { action, off: true, reason: typeof fit === 'string' ? fit : '' };
      return { action, off: false, reason: '' };
    });
  });
  /**
   * "Select all 214": where the grid pages its rows on the client and the
   * filter holds more than a page, every one of them can be picked at once.
   */
  protected readonly selectAllOffer = computed(() => {
    if (this.mode() !== 'multiple' || this.lazy()) return null;
    const all = this.filteredRows();
    // Whether it stands at all is the rows' question, not the filter's: a
    // grid whose rows outrun its page keeps the offer while the quick filter
    // narrows them, so typing never makes it come or go (K-83). A grouped
    // grid offers what its open groups do not show.
    const stands = this.groupBy()
      ? all.length > this.selectionRows().length
      : this.paged() && this.rows().length > this.pageSize();
    if (!stands) return null;
    const l = this.L();
    const picked = this.selected();
    const none = all.length === 0;
    const every = !none && all.every((r) => picked.has(this.idOf(r)));
    return {
      label: l.selectAllCount(all.length),
      widest: l.selectAllCount(Math.max(all.length, this.rows().length)),
      off: none || every,
      reason: none ? l.noMatches : every ? l.allSelected(all.length) : '',
    };
  });
  protected readonly hasFooter = computed(
    () =>
      !(this.loading() && this.firstLoad() && !this.paged()) &&
      (this.paged() ||
        this.pagingMode() === 'more' ||
        this.virtual() ||
        !!this.footerSlot() ||
        this.mode() === 'multiple'),
  );
  /**
   * The scroll area is a named region that takes the focus, so the keyboard
   * can scroll it: whenever the columns run past the sheet sideways, and when
   * the rows run past it downwards with nothing inside that takes the focus.
   */
  protected readonly scrollFocusable = computed(
    () =>
      this.overflowingX() ||
      (this.overflowing() &&
        this.mode() === 'none' &&
        !this.actionTemplate() &&
        !this.rowActions() &&
        !this.gridMode() &&
        !this.columns().some((c) => c.sortable || c.editable)),
  );

  /**
   * Each row's identity: its `rowId` value; a row with none, or with one an
   * earlier row took, is its own object — rows never merge (UIStruct 93ed0cc:
   * a set holds `undefined` once, so selecting one row selected every row
   * without an id).
   */
  private readonly identity = computed(() => {
    const by = this.rowId();
    const ids = new Map<T, unknown>();
    const taken = new Set<unknown>();
    let missing = 0;
    const repeated: unknown[] = [];
    for (const row of this.rows()) {
      let id = by === null ? row : this.resolveId(by, row);
      const none = id === null || id === undefined || (typeof id === 'number' && Number.isNaN(id));
      if (none) missing++;
      else if (by !== null && taken.has(id)) repeated.push(id);
      if (none || (by !== null && taken.has(id))) id = row;
      taken.add(id);
      ids.set(row, id);
    }
    return { ids, missing, repeated };
  });
  private readonly objectKeys = new WeakMap<object, string>();
  private objectNext = 0;

  /**
   * Each row's cells, worked out once per row object, column list and rows
   * array: a new array is a new reading, even of objects changed in place.
   */
  private cache = new WeakMap<object, Map<string, CellView>>();
  private cacheColumns: readonly NaifDatagridColumn<T>[] | null = null;
  private cacheRows: readonly T[] | null = null;
  private lastLazy = '';
  private lastState = '';
  private stateRestored = false;
  private hiddenDecided = false;
  private declaredHiddenRead = false;
  /** The first filter run is the first render: it changes nothing to say. */
  private filterSettled = false;

  constructor() {
    // FIRST, before anything reads the column state: a bound columnState is
    // the page's own word and wins; without one, storage speaks. Read in the
    // first run of an effect, after the inputs are bound.
    effect(() => {
      const key = this.stateKey();
      const bound = this.columnState();
      untracked(() => {
        if (this.stateRestored) return;
        this.stateRestored = true;
        if (bound) {
          this.lastState = JSON.stringify(bound);
          this.applyColumnState(bound);
          return;
        }
        if (!key) return;
        const saved = this.readSavedState(key);
        if (saved) {
          this.lastState = JSON.stringify(saved);
          this.applyColumnState(saved);
        }
      });
    });
    // The columns' own `hidden`, read once they exist; a state that said
    // what is hidden wins.
    effect(() => {
      const cols = this.columns();
      untracked(() => {
        if (this.declaredHiddenRead || this.hiddenDecided || !cols.length) return;
        this.declaredHiddenRead = true;
        const declared = cols.filter((c) => c.hidden).map((c) => c.key);
        if (declared.length) this.hiddenColumns.update((s) => new Set([...s, ...declared]));
      });
    });
    // A columnState the page writes later.
    effect(() => {
      const st = this.columnState();
      untracked(() => {
        if (!st || !this.stateRestored || JSON.stringify(st) === this.lastState) return;
        this.lastState = JSON.stringify(st);
        this.applyColumnState(st);
      });
    });
    // The user's changes go out, and into storage under state.key.
    effect(() => {
      const widths = Object.fromEntries(this.columnWidths());
      const hidden = [...this.hiddenColumns()];
      const order = this.columnOrder() ? [...this.columnOrder()!] : undefined;
      const sort = this.sortState();
      const st: NaifDatagridColumnState = {
        widths,
        hidden,
        order,
        sortKey: sort?.key ?? null,
        sortDir: sort?.dir ?? 'asc',
      };
      const json = JSON.stringify(st);
      untracked(() => {
        // Never write before reading: that would put the defaults over
        // what the user saved.
        if (!this.stateRestored || json === this.lastState) return;
        this.lastState = json;
        this.columnState.set(st);
        const key = this.stateKey();
        if (key && typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem(`naif-dg:${key}`, json);
          } catch {
            // Storage full or denied: keeping state is best effort.
          }
          // The same shape UIStruct keeps, under its key, while the
          // application can go back to it (K-75).
          if (this.writeBack()) naifWriteUiStruct(localStorage, `strct-dg:${key}`, json);
        }
      });
    });

    // On the server, one (lazyLoad) whenever what is asked changes — and
    // once at the start, after the saved sort is read.
    effect(() => {
      if (!this.lazy()) {
        this.lastLazy = '';
        return;
      }
      const sort = this.sortState();
      const q: NaifDatagridLazyState = {
        // Once the total is known a page past the end is asked as the last one.
        page:
          this.total() === null ? Math.max(1, Math.floor(this.page()) || 1) : this.currentPage(),
        pageSize: this.pageSize(),
        sortKey: sort?.key ?? null,
        sortDir: sort?.dir ?? 'asc',
        filters: this.filters(),
        quickFilter: this.quickTerm(),
        scope: this.scopes().length ? this.activeScope() : null,
      };
      const key = JSON.stringify(q);
      untracked(() => {
        if (!this.stateRestored || key === this.lastLazy) return;
        this.lastLazy = key;
        this.asked.next(q);
      });
    });
    // On the server a page that no longer exists (its last row was deleted)
    // becomes the last one that does: `[(page)]` says where the grid is.
    effect(() => {
      if (!this.lazy() || this.total() === null || !this.paged()) return;
      const page = this.page();
      const last = this.currentPage();
      if (page !== last) untracked(() => this.page.set(last));
    });
    // On the client, a page past the end after the rows shrank is the last one.
    effect(() => {
      if (this.lazy() || !this.paged()) return;
      const page = this.page();
      const last = this.pageCount();
      if (page > last) untracked(() => this.page.set(last));
    });
    // A changed filter starts again from the first page.
    effect(() => {
      this.filters();
      this.quickTerm();
      this.activeScope();
      untracked(() => {
        if (!this.filterSettled) {
          this.filterSettled = true;
          return;
        }
        if (this.page() !== 1) this.page.set(1);
      });
    });

    // A declared group that starts folded is folded once, when it is first
    // declared; after that the user's folds and `collapsedGroups` rule.
    const declaredFolds = new Set<unknown>();
    effect(() => {
      const groups = this.grouping().groups ?? [];
      untracked(() => {
        const fold = groups.filter((g) => g.collapsed && !declaredFolds.has(g.value));
        for (const g of groups) declaredFolds.add(g.value);
        if (fold.length)
          this.collapsedGroups.set([
            ...new Set([...this.collapsedGroups(), ...fold.map((g) => g.value)]),
          ]);
      });
    });

    // The selection: seeded by `selection.initial`, followed from
    // `selectedIds` and `selectedId`, pruned of rows that are gone.
    effect(() => {
      const init = this.selection().initial;
      if (init === null || init === undefined) return;
      untracked(() => this.selected.set(new Set(init)));
    });
    effect(() => {
      if (this.mode() === 'single') return;
      const ids = this.selectedIds();
      if (ids === null) return;
      untracked(() => {
        const next = new Set(ids);
        if (sameSet(next, this.selected())) return;
        this.selected.set(next);
        this.pickedRows.clear();
        for (const row of this.rows()) {
          const id = this.idOf(row);
          if (next.has(id)) this.pickedRows.set(id, row);
        }
      });
    });
    effect(() => {
      if (this.mode() !== 'single') return;
      const id = this.selectedId();
      // Until it has once held a value, null means "not driven": the first
      // run must not wipe what `selection.initial` seeded.
      if ((id === null || id === undefined) && !this.selectedIdDriven) return;
      if (id !== null && id !== undefined) this.selectedIdDriven = true;
      // A pick whose row leaves and comes back is picked again.
      this.rows();
      untracked(() => {
        const next = id === null || id === undefined ? new Set<unknown>() : new Set([id]);
        if (sameSet(next, this.selected())) return;
        this.selected.set(next);
        this.pickedRows.clear();
        const row = this.rows().find((r) => this.idOf(r) === id);
        if (row !== undefined) this.pickedRows.set(id, row);
      });
    });
    // A pick must not outlive its row: after a delete the band said "2
    // selected" of rows that were gone. An empty array proves nothing (a
    // reload blanks it), nor does a server page (the row is elsewhere).
    effect(() => {
      const rows = this.rows();
      if (this.lazy() || !rows.length || this.loading()) return;
      untracked(() => {
        const picked = this.selected();
        if (!picked.size) return;
        const present = new Set(rows.map((r) => this.idOf(r)));
        const kept = new Set([...picked].filter((id) => present.has(id)));
        if (kept.size !== picked.size) this.commitSelection(kept);
      });
    });

    // Say the new order, the match and the page once they settle: a search
    // is said once, not at every key; on the server, once the answer came.
    let sayTimer: ReturnType<typeof setTimeout> | null = null;
    let last: { sort: string; match: string; page: number } | null = null;
    const changed = new Set<'sort' | 'match' | 'page'>();
    effect(() => {
      const now = {
        sort: JSON.stringify(this.sortState()),
        match: `${this.activeScope()}\u0000${this.quickTerm()}\u0000${JSON.stringify(this.filters())}`,
        page: this.currentPage(),
      };
      if (last) {
        if (now.sort !== last.sort) changed.add('sort');
        if (now.match !== last.match) changed.add('match');
        if (now.page !== last.page) changed.add('page');
      }
      last = now;
      if (!changed.size) return;
      if (sayTimer !== null) clearTimeout(sayTimer);
      const say = () => {
        sayTimer = untracked(this.loading) ? setTimeout(say, 500) : null;
        if (sayTimer !== null) return;
        this.said.set(untracked(() => this.announcement(changed)));
        changed.clear();
      };
      sayTimer = setTimeout(say, 500);
    });
    this.destroyRef.onDestroy(() => {
      if (sayTimer !== null) clearTimeout(sayTimer);
    });

    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        if (this.rowId() === null) return;
        const { missing, repeated } = this.identity();
        if (missing)
          naifWarn(
            'naif-datagrid',
            `rowId does not resolve for ${missing} rows; each is kept apart by its object, ` +
              'so its selection cannot follow it across a refresh.',
            'no-id',
          );
        if (repeated.length)
          naifWarn(
            'naif-datagrid',
            'Row ids must be unique; each repeat is kept apart by its object: ' +
              repeated
                .slice(0, 5)
                .map((v) => String(v))
                .join(', '),
            'repeated',
          );
      });

    // Past the limit with nobody to ask, or a server page longer than a
    // page: the grid does what it can, and says what it could not.
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const n = this.rows().length;
        if (this.pagingCfg().lazy === undefined && this.big() && !this.lazy())
          naifWarn(
            'naif-datagrid',
            `${n} rows, and nobody listens to (lazyLoad): sorting, filtering, searching and ` +
              'paging stay on the client. Listen to (lazyLoad) to hand them to the server, or ' +
              'set [paging]="{ lazy: false }" to keep them here.',
            'unasked',
          );
        const size = this.pageSize();
        if (this.lazy() && size > 0 && n > size)
          naifWarn(
            'naif-datagrid',
            `On the server a page of ${size} came with ${n} rows; the grid shows the rows it ` +
              'is given. Answer (lazyLoad) with the page it asks for.',
            'long-page',
          );
      });

    // The line lies under the header band, wherever its lower edge is; a
    // held second header row stands under the group row. The header cells'
    // widths are swept for the resize handles, the held columns and a
    // dragged layout; the grid's own width decides when the pane takes over.
    const view = this.host.ownerDocument.defaultView;
    let observer: ResizeObserver | null = null;
    afterNextRender(() => {
      const head = this.headEl()?.nativeElement;
      const scroll = this.scrollEl()?.nativeElement;
      if (!head || !scroll || !view || typeof view.ResizeObserver !== 'function') return;
      const measure = () =>
        this.zone.run(() => {
          const groups = head.querySelector<HTMLElement>('.naif-datagrid__groups');
          this.host.style.setProperty('--naif-datagrid-head', `${head.offsetHeight}px`);
          // Rounded down: the held header row overlaps the group row by a hair
          // rather than leaving one for the rows to show through.
          const under = Math.floor(groups?.getBoundingClientRect().height ?? 0);
          this.host.style.setProperty('--naif-datagrid-groups', `${under}px`);
          const sideways = scroll.scrollWidth > scroll.clientWidth;
          this.overflowingX.set(sideways);
          this.overflowing.set(sideways || scroll.scrollHeight > scroll.clientHeight);
          this.narrowPane.set(this.host.clientWidth < this.paneTakeoverWidth());
          this.sweepWidths();
          // The grid's own size is one of the fill's inputs (a problem band
          // above the rows): measured in the next frame, not in here.
          this.zone.runOutsideAngular(() => this.fill?.schedule());
        });
      observer = new view.ResizeObserver(measure);
      observer.observe(this.host);
      observer.observe(head);
      observer.observe(scroll);
      const table = scroll.querySelector('table');
      if (table) observer.observe(table);
      measure();
    });
    this.destroyRef.onDestroy(() => observer?.disconnect());

    // A 'fill' grid follows its pane, as UIStruct's did: the window, the
    // pane, every holder in between and their other children are watched
    // while it fills, from the first frame; a grid given a height watches
    // nothing.
    afterRenderEffect(() => {
      const fills = this.maxHeightSetting() === 'fill';
      this.fillMin();
      untracked(() => {
        if (!fills) {
          this.fill?.stop();
          return;
        }
        if (!view) return;
        this.fill ??= new NaifFillWatch(this.host, view, () => this.measureFill());
        this.zone.runOutsideAngular(() => this.fill!.start());
        this.measureFill();
      });
    });
    this.destroyRef.onDestroy(() => this.fill?.stop());

    // singleLine: a cut cell says itself whole in the tooltip (K-13: no
    // native title), as UIStruct's did on hover. Lazy and delegated: one
    // listener on the scroll for the pointer, one pair for the focus; a cell
    // has a tooltip only while the pointer or the keyboard is on it, so a
    // big or virtual grid pays nothing for the cells nobody points at. Out
    // of Angular: a pointer crossing the rows runs no change detection.
    afterNextRender(() => {
      const scroll = this.scrollEl()?.nativeElement;
      if (!scroll) return;
      this.zone.runOutsideAngular(() => {
        scroll.addEventListener('pointerover', this.onCutOver);
        scroll.addEventListener('focusin', this.onCutFocusIn);
        scroll.addEventListener('focusout', this.onCutFocusOut);
      });
      this.destroyRef.onDestroy(() => {
        scroll.removeEventListener('pointerover', this.onCutOver);
        scroll.removeEventListener('focusin', this.onCutFocusIn);
        scroll.removeEventListener('focusout', this.onCutFocusOut);
      });
    });
    this.destroyRef.onDestroy(() => {
      for (const tip of this.cutTips.values()) tip.detach();
      this.cutTips.clear();
    });

    // A virtual window is computed from the rows' real pitch, measured once
    // they exist and again when what decides it changes.
    let pitchQueued = false;
    effect(() => {
      this.isCompact();
      this.singleLine();
      this.shownColumns();
      this.shownRows();
      if (!this.virtual() || pitchQueued || typeof requestAnimationFrame === 'undefined') return;
      pitchQueued = true;
      requestAnimationFrame(() => {
        pitchQueued = false;
        this.zone.run(() => untracked(() => this.measurePitch()));
      });
    });

    // Rows that take the focus: one tab stop, on the first shown row until
    // another is chosen. A live update that deletes the focused row hands the
    // focus to the row now in its place, never to <body> (review R-22).
    let lastKeys: string[] = [];
    effect(() => {
      if (!this.rowsFocusable()) return;
      const keys = this.shownRows().map((r) => this.keyOf(r));
      const cursor = untracked(() => this.cursorKey());
      const was = cursor === null ? -1 : lastKeys.indexOf(cursor);
      lastKeys = keys;
      if (cursor !== null && keys.includes(cursor)) return;
      const next = keys.length ? keys[Math.min(Math.max(was, 0), keys.length - 1)] : null;
      const doc = this.host.ownerDocument;
      const focused = doc.activeElement;
      const held =
        cursor !== null &&
        focused instanceof Element &&
        !!this.rowOf(focused) &&
        focused.isConnected;
      this.cursorKey.set(next);
      if (held && next !== null)
        afterNextRender(
          () => {
            const now = doc.activeElement;
            if (now && now !== doc.body && now.isConnected) return;
            this.rowEl(next)?.focus();
          },
          { injector: this.injector },
        );
    });
    this.destroyRef.onDestroy(() => this.endResize());
  }

  // ── identity ──
  private resolveId(by: NaifRowId<T>, row: T): unknown {
    return typeof by === 'function'
      ? by(row)
      : row !== null && typeof row === 'object'
        ? (row as Record<string, unknown>)[by]
        : undefined;
  }
  /** A row's identity: its `rowId` value, else the row itself. */
  protected idOf(row: T): unknown {
    const known = this.identity().ids.get(row);
    if (known !== undefined) return known;
    const by = this.rowId();
    if (by === null) return row;
    return this.resolveId(by, row) ?? row;
  }
  /** A row's key in the page: its id as words, or one of its own for a row that is its object. */
  protected keyOf(row: T): string {
    const id = this.idOf(row);
    if (typeof id === 'string' || typeof id === 'number') return String(id);
    if (id !== null && typeof id === 'object') {
      let key = this.objectKeys.get(id);
      if (!key) this.objectKeys.set(id, (key = `naif-row-${++this.objectNext}`));
      return key;
    }
    return `naif-row-${String(id)}`;
  }

  // ── template helpers ──
  protected toneOf(row: T): NaifDatagridStatus | null {
    return this.rowStatus()?.(row) ?? null;
  }
  protected stateOf(row: T): string | null {
    return this.rowState()?.(row) || null;
  }
  protected isSelected(row: T): boolean {
    return this.selected().has(this.idOf(row));
  }
  protected number(n: number): string {
    return this.numbers.format(n);
  }
  protected align(c: NaifDatagridColumn<T>): 'start' | 'center' | 'end' {
    return c.align ?? (c.numeric ? 'end' : 'start');
  }
  protected starts(c: NaifDatagridColumn<T>): boolean {
    return this.startKeys().has(c.key);
  }
  protected isShown(c: NaifDatagridColumn<T>): boolean {
    return !this.hiddenColumns().has(c.key);
  }
  protected cellTemplate(key: string): TemplateRef<NaifCellContext> | null {
    return this.cellMap().get(key) ?? null;
  }
  protected valueOf(c: NaifDatagridColumn<T>, row: T): unknown {
    return naifDatagridValueOf(c, row);
  }
  /** What the row holds under the column's key: what an editor starts from. */
  protected rawOf(row: T, c: NaifDatagridColumn<T>): unknown {
    return this.rawKey(row, c.key);
  }
  private rawKey(row: T, key: string): unknown {
    return row !== null && typeof row === 'object'
      ? (row as Record<string, unknown>)[key]
      : undefined;
  }
  private columnOf(key: string): NaifDatagridColumn<T> | undefined {
    return this.columns().find((c) => c.key === key);
  }
  protected ariaSort(c: NaifDatagridColumn<T>): string | null {
    const sort = this.sortState();
    // The order is said for the column it follows, sortable by the user or
    // not: a ledger is newest first by its time (K-18).
    if (sort?.key !== c.key) return c.sortable ? 'none' : null;
    return sort.dir === 'asc' ? 'ascending' : 'descending';
  }
  /**
   * Which way the sorted column's arrow points. The stylesheet draws it, so
   * the header's words are the column's label alone, as UIStruct's are (K-69).
   */
  protected arrow(c: NaifDatagridColumn<T>): 'asc' | 'desc' | null {
    const sort = this.sortState();
    if (!this.sortMark()) return null;
    return sort?.key === c.key ? sort.dir : null;
  }

  /**
   * The row's name, for its checkbox, its actions and their menu: `rowName`
   * as the app gives it, else the first column's words, made unique among the
   * rows the grid holds (`rowNames`). A row whose words other rows share to
   * the last column says its place too ("web-01, row 3"); a row with none is
   * its place alone ("row 2").
   */
  protected nameOf(row: T): string {
    const known = this.rowNames().get(row);
    const name = known ? known.name : this.baseName(row, this.rowName(), this.columns()[0]);
    if (name && !known?.place) return name;
    const at = this.L().rowAt(this.number((this.places().get(row) ?? 0) + 1));
    return name ? `${name}, ${at}` : at;
  }
  /** A row checkbox's (or radio's) name: `selectRowFor` with the row's identity, then its name. */
  protected selectLabel(row: T): string {
    return this.L().selectRowFor(this.idWords(row), this.nameOf(row));
  }
  /**
   * A row's identity in words, as UIStruct's `selectRowFor` receives it: its
   * `rowId` value; a row that is its own object (no id, or one an earlier row
   * took), its place among the rows held, from 1.
   */
  private idWords(row: T): string {
    const id = this.idOf(row);
    if (typeof id === 'string' || typeof id === 'number') return String(id);
    return String((this.rowNames().get(row)?.index ?? -1) + 1);
  }
  /** Each row's place in the whole order, from 0, for a row named by its place. */
  private readonly places = computed(() => new Map(this.sorted().map((r, i) => [r, i])));
  /** Every row the grid holds: the rows, and in a tree every row under them, folded or not. */
  private readonly heldRows = computed<readonly T[]>(() => {
    const rows = this.rows();
    const ck = this.childrenKey();
    if (!ck) return rows;
    const out: T[] = [];
    const seen = new Set<T>();
    const walk = (rs: readonly T[]) => {
      for (const r of rs) {
        if (seen.has(r)) continue;
        seen.add(r);
        out.push(r);
        const kids = (r as Record<string, unknown> | null)?.[ck];
        if (Array.isArray(kids)) walk(kids as T[]);
      }
    };
    walk(rows);
    return out;
  });
  /**
   * Every held row's name, worked out once per data or column change, not per
   * cell. `rowName` is taken as given. By default a row whose first-column
   * words no other row has keeps them; rows that share them take the next
   * column's words (the columns not put away, in the user's order), ", "
   * joined, column by column until no other row has the name — a column
   * whose words the namesakes share is passed over. `place`: the
   * columns ran out first, so the row says its place too (`nameOf`; the
   * place follows the order, so it is added there). `index`: the row's place
   * among the rows held, from 0, for its identity in words.
   */
  private readonly rowNames = computed(() => {
    const named = this.rowName();
    const first = this.columns()[0];
    const out = new Map<T, { name: string; place: boolean; index: number }>();
    this.heldRows().forEach((row, index) =>
      out.set(row, { name: this.baseName(row, named, first), place: false, index }),
    );
    if (named || !first) return out;
    const counts = new Map<string, number>();
    for (const { name } of out.values()) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    // The names already told apart; a lengthened name may not take one.
    const taken = new Set<string>();
    let open: [T, { name: string; place: boolean }][] = [];
    for (const [row, entry] of out) {
      if (!entry.name) continue;
      if ((counts.get(entry.name) ?? 0) > 1) open.push([row, entry]);
      else taken.add(entry.name);
    }
    // No namesakes: no other column is read, nor watched for a change.
    if (!open.length) return out;
    const hidden = this.hiddenColumns();
    const next = this.orderedColumns().filter((c) => c.key !== first.key && !hidden.has(c.key));
    for (const c of next) {
      if (!open.length) break;
      // Namesakes take the column only where it tells them apart: words
      // they all share add length, not a difference.
      const groups = new Map<string, typeof open>();
      for (const pair of open) {
        const group = groups.get(pair[1].name);
        if (group) group.push(pair);
        else groups.set(pair[1].name, [pair]);
      }
      for (const group of groups.values()) {
        const words = group.map(([row]) => this.spoken(row, c));
        if (new Set(words).size < 2) continue;
        group.forEach(([, entry], i) => {
          if (words[i]) entry.name += `, ${words[i]}`;
        });
      }
      const now = new Map<string, number>();
      for (const [, { name }] of open) now.set(name, (now.get(name) ?? 0) + 1);
      const still: typeof open = [];
      for (const pair of open) {
        const name = pair[1].name;
        if (now.get(name) === 1 && !taken.has(name)) taken.add(name);
        else still.push(pair);
      }
      open = still;
    }
    for (const [, entry] of open) entry.place = true;
    return out;
  });
  /** A row's own words: `rowName`, else its first column's; '' for none. */
  private baseName(
    row: T,
    named: ((row: T) => string) | null,
    first: NaifDatagridColumn<T> | undefined,
  ): string {
    const name = named ? named(row) : first ? (this.cell(row, first).text ?? '') : '';
    return name.trim();
  }
  /** A cell's words as a row's name takes them: the value with its unit. */
  private spoken(row: T, c: NaifDatagridColumn<T>): string {
    const v = this.cell(row, c);
    const text = v.text?.trim();
    if (!text) return '';
    const unit = v.meter !== null ? '%' : v.unit;
    return unit ? `${text}${unit === '%' ? '' : ' '}${unit}` : text;
  }

  private quickText(row: T): string {
    const fields = this.filtering().fields;
    const words: string[] = [];
    if (fields) {
      for (const key of fields) words.push(String(this.rawKey(row, key) ?? ''));
    } else {
      for (const c of this.columns()) {
        const raw = naifDatagridValueOf(c, row);
        if (!naifIsEmpty(raw)) words.push(String(raw));
        const v = this.cell(row, c);
        if (v.text) words.push(v.text);
        if (v.sub) words.push(v.sub);
      }
    }
    return words.join('\u0000').toLocaleLowerCase(this.locale);
  }

  protected cellClass(c: NaifDatagridColumn<T>, v: CellView): string {
    let cls = '';
    const a = this.align(c);
    if (a === 'end') cls += ' naif-datagrid__end';
    if (a === 'center') cls += ' naif-datagrid__center';
    if (c.mono) cls += ' naif-datagrid__mono';
    if (c.muted) cls += ' naif-datagrid__muted';
    if (c.strong) cls += ' naif-datagrid__strong';
    if (c.wrap) cls += ' naif-datagrid__wrap';
    else if (c.wrap === false) cls += ' naif-datagrid__nowrap';
    // A stale cell is never past its threshold: no breach colour (§9).
    if (v.status && !this.failed()) cls += ` naif-datagrid__tone--${v.status}`;
    return cls.trim();
  }

  /** What a cell says, worked out once per row object. */
  protected cell(row: T, c: NaifDatagridColumn<T>): CellView {
    const columns = this.columns();
    const rows = this.rows();
    if (columns !== this.cacheColumns || rows !== this.cacheRows) {
      this.cache = new WeakMap();
      this.cacheColumns = columns;
      this.cacheRows = rows;
    }
    const isObject = row !== null && typeof row === 'object';
    let byKey = isObject ? this.cache.get(row as object) : undefined;
    const hit = byKey?.get(c.key);
    if (hit) return hit;
    const v = this.view(row, c);
    if (isObject) {
      if (!byKey) this.cache.set(row as object, (byKey = new Map()));
      byKey.set(c.key, v);
    }
    return v;
  }

  private view(row: T, c: NaifDatagridColumn<T>): CellView {
    const raw = naifDatagridValueOf(c, row);
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    const threshold = (typeof c.threshold === 'function' ? c.threshold(row) : c.threshold) ?? null;
    let text: string | null;
    let unit: string | null = c.unit ?? null;
    if (c.format) {
      const f = c.format(raw, row);
      if (f === null || f === undefined || f === '') text = null;
      else if (typeof f === 'string') text = f;
      else {
        text = f.value || null;
        unit = f.unit ?? unit;
      }
    } else if (c.editor === 'select') {
      // A select column reads as its option's words, not its stored value;
      // an option valued '' or null is a choice ("None"), not an empty cell.
      // Only a value no option names is empty, or itself.
      const opt = this.editorOptionsFor(row, c).find((o) => o.value === raw);
      text = opt ? opt.label : naifIsEmpty(raw) ? null : String(raw);
    } else if (naifIsEmpty(raw)) text = null;
    else if (c.meter && num !== null) text = this.percents.format(num);
    // Only a number column groups its thousands: a VLAN, a PID, an MTU or a
    // revision is a name written in figures, and "5,986" misreads it. It is
    // written as UIStruct wrote every value, as it is.
    else if (c.numeric && num !== null) text = this.numbers.format(num);
    else text = String(raw);
    const over = threshold !== null && num !== null && num > threshold;
    const meter = c.meter && num !== null ? num : null;
    const described = c.descriptionKey ? this.rawKey(row, c.descriptionKey) : null;
    return {
      text,
      unit: text === null ? null : unit,
      sub: c.description?.(row) || (naifIsEmpty(described) ? null : String(described)),
      status: c.status?.(row) ?? (over ? 'warning' : null),
      meter,
      threshold,
      over: over && meter === null,
    };
  }

  // ── sorting, pages, filters ──
  /** Sort by a column: ascending, then descending, then the rows' own order. */
  sortBy(key: string): void {
    const current = this.sortState();
    if (current?.key !== key) this.sortState.set({ key, dir: 'asc' });
    else if (current.dir === 'asc') this.sortState.set({ key, dir: 'desc' });
    else this.sortState.set(null);
  }

  protected goTo(page: number): void {
    const next = Math.min(Math.max(1, page), this.pageCount());
    if (next !== this.currentPage()) this.page.set(next);
  }

  protected onQuickFilter(event: Event): void {
    this.quickFilter.set((event.target as HTMLInputElement).value);
  }

  protected setScope(id: string | null): void {
    this.scope.set(id);
  }

  protected onLoadMore(): void {
    if (!this.loadingMore()) this.loadMore.emit();
  }

  /** Back to every row: no quick filter, no header filter, the first scope. */
  clearFilters(): void {
    this.quickFilter.set('');
    this.filters.set({});
    this.scope.set(this.scopes()[0]?.id ?? null);
  }

  protected hasFilter(key: string): boolean {
    const v = this.filters()[key];
    return Array.isArray(v)
      ? v.length > 0
      : v !== null && v !== undefined && String(v).trim() !== '';
  }
  protected textFilter(key: string): string {
    const v = this.filters()[key];
    return typeof v === 'string' ? v : '';
  }
  protected onTextFilter(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.filters.update((f) => ({ ...f, [key]: value }));
  }
  protected optionChecked(key: string, opt: unknown): boolean {
    const v = this.filters()[key];
    return Array.isArray(v) && v.includes(opt);
  }
  protected toggleFilterOption(key: string, opt: unknown): void {
    this.filters.update((f) => {
      const cur = Array.isArray(f[key]) ? [...(f[key] as unknown[])] : [];
      const i = cur.indexOf(opt);
      if (i >= 0) cur.splice(i, 1);
      else cur.push(opt);
      return { ...f, [key]: cur };
    });
  }
  protected clearFilter(key: string): void {
    this.filters.update((f) => {
      const next = { ...f };
      delete next[key];
      return next;
    });
  }

  // ── columns ──
  /** Show or put away a column. */
  toggleColumn(key: string, visible: boolean): void {
    this.hiddenColumns.update((set) => {
      const next = new Set(set);
      if (visible) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  protected toggleDensity(): void {
    this.compactChoice.set(!this.isCompact());
  }

  /**
   * The state kept under `naif-dg:<key>` — or, the first time, under
   * UIStruct's `strct-dg:<key>`, which is copied to Naif's key (K-72): an
   * app that moved by the prefix rename keeps every user's columns, and
   * UIStruct's key stays for the way back (K-75).
   */
  private readSavedState(key: string): NaifDatagridColumnState | null {
    const raw = naifStored(
      naifLocalStorage(typeof window === 'undefined' ? null : window),
      `naif-dg:${key}`,
      `strct-dg:${key}`,
      (old) => naifColumnStateOf(old) !== null,
    );
    return raw === null ? null : naifColumnStateOf(raw);
  }

  private applyColumnState(st: NaifDatagridColumnState): void {
    this.columnWidths.set(new Map(Object.entries(st.widths ?? {}).map(([k, v]) => [k, Number(v)])));
    if (st.hidden) {
      this.hiddenDecided = true;
      this.hiddenColumns.set(new Set(st.hidden));
    }
    this.columnOrder.set(st.order?.length ? [...st.order] : null);
    if (st.sortKey !== undefined)
      this.sortState.set(
        st.sortKey === null ? null : { key: st.sortKey, dir: st.sortDir ?? 'asc' },
      );
  }

  // ── resize ──
  private resizing: { key: string; startX: number; startWidth: number; ltr: boolean } | null = null;
  private readonly onResizeMove = (e: PointerEvent) => {
    if (!this.resizing) return;
    const dx = (e.clientX - this.resizing.startX) * (this.resizing.ltr ? 1 : -1);
    this.setWidth(this.resizing.key, this.resizing.startWidth + dx);
  };
  private readonly onResizeUp = () => this.endResize();

  /** The header cells' widths, kept when they are real (a closed drawer measures 0). */
  private sweepWidths(): void {
    const next = new Map<string, number>();
    for (const th of this.host.querySelectorAll<HTMLElement>('thead th[data-col]')) {
      const key = th.dataset['col'];
      if (key && th.offsetWidth > 0) next.set(key, Math.round(th.offsetWidth));
    }
    if (!next.size) return;
    const current = this.measured();
    if (next.size === current.size && [...next].every(([k, v]) => current.get(k) === v)) return;
    // Once the widths lay the table out, a sweep keeps what it had for the
    // columns it measured before: a share is not a measurement.
    if (this.widthsApplied()) {
      const merged = new Map(current);
      for (const [k, v] of next) if (!merged.has(k)) merged.set(k, v);
      if (merged.size !== current.size) this.measured.set(merged);
      return;
    }
    this.measured.set(next);
  }

  protected onResizeStart(event: PointerEvent, key: string): void {
    event.preventDefault();
    event.stopPropagation();
    const th = (event.target as HTMLElement).closest('th');
    if (!th) return;
    this.sweepWidths();
    const ltr = getComputedStyle(th).direction !== 'rtl';
    this.resizing = { key, startX: event.clientX, startWidth: th.offsetWidth, ltr };
    const doc = this.host.ownerDocument;
    doc.addEventListener('pointermove', this.onResizeMove);
    doc.addEventListener('pointerup', this.onResizeUp);
  }

  private endResize(): void {
    this.resizing = null;
    const doc = this.host.ownerDocument;
    doc.removeEventListener('pointermove', this.onResizeMove);
    doc.removeEventListener('pointerup', this.onResizeUp);
  }

  /** The keys of a resize: the arrows step 16 px (4 with Shift); Home gives the width back. */
  protected onResizeKey(event: KeyboardEvent, key: string): void {
    const step = event.shiftKey ? 4 : 16;
    const th = (event.target as HTMLElement).closest('th');
    const current = this.columnWidths().get(key) ?? th?.offsetWidth ?? 160;
    const rtl = !!th && getComputedStyle(th).direction === 'rtl';
    const grow = rtl ? 'ArrowLeft' : 'ArrowRight';
    const shrink = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === grow || event.key === shrink) {
      event.preventDefault();
      this.sweepWidths();
      this.setWidth(key, current + (event.key === grow ? step : -step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.resetWidth(key);
    }
  }

  /** Give the column back the width its content asks for. */
  protected resetWidth(key: string): void {
    this.columnWidths.update((m) => {
      const next = new Map(m);
      next.delete(key);
      return next;
    });
  }

  private setWidth(key: string, px: number): void {
    this.columnWidths.update((m) =>
      new Map(m).set(key, Math.max(MIN_COLUMN_WIDTH, Math.round(px))),
    );
  }

  // ── reorder ──
  protected readonly dragKey = signal<string | null>(null);
  protected readonly dropKey = signal<string | null>(null);
  protected onColumnDragStart(key: string, event: DragEvent): void {
    if (!this.reorderable()) return;
    if (
      (event.target as Element | null)?.closest?.('.naif-datagrid__resize, .naif-datagrid__filter')
    ) {
      event.preventDefault();
      return;
    }
    this.dragKey.set(key);
    event.dataTransfer?.setData('text/plain', key);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }
  protected onColumnDragOver(key: string, event: DragEvent): void {
    if (!this.reorderable() || !this.dragKey() || key === this.dragKey()) return;
    event.preventDefault();
    this.dropKey.set(key);
  }
  protected onColumnDrop(key: string, event: DragEvent): void {
    event.preventDefault();
    const from = this.dragKey();
    this.dragKey.set(null);
    this.dropKey.set(null);
    if (!from || from === key) return;
    this.moveColumn(from, key);
  }
  protected onColumnDragEnd(): void {
    this.dragKey.set(null);
    this.dropKey.set(null);
  }
  /** Move a column to where another one is. */
  moveColumn(from: string, to: string): void {
    const keys = this.orderedColumns().map((c) => c.key);
    const i = keys.indexOf(from);
    const j = keys.indexOf(to);
    if (i < 0 || j < 0) return;
    keys.splice(j, 0, ...keys.splice(i, 1));
    this.columnOrder.set(keys);
  }

  // ── selection ──
  /** Why a row cannot be picked: null when it can, '' with no reason given, or the reason. */
  lockedReason(row: T): string | null {
    const fn = this.selection().rowSelectable;
    if (!fn) return null;
    const verdict = fn(row);
    if (verdict === true) return null;
    return typeof verdict === 'string' ? verdict : '';
  }

  protected noteRangeIntent(event: MouseEvent): void {
    this.rangeIntent = event.shiftKey;
  }

  /**
   * Toggle one row. Shift with a row checkbox carries the clicked box's new
   * state across every row from the last one toggled alone.
   */
  toggleRow(row: T): void {
    if (this.lockedReason(row) !== null) return;
    const id = this.idOf(row);
    const on = !this.selected().has(id);
    const next = new Set(this.selected());
    const ranged = this.rangeIntent;
    this.rangeIntent = false;
    if (ranged && this.rangeAnchor !== null) {
      const rows = this.selectionRows();
      const from = rows.findIndex((r) => this.idOf(r) === this.rangeAnchor);
      const to = rows.findIndex((r) => this.idOf(r) === id);
      if (from !== -1 && to !== -1) {
        for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
          if (this.lockedReason(rows[i]) !== null) continue;
          if (on) next.add(this.idOf(rows[i]));
          else next.delete(this.idOf(rows[i]));
        }
        this.commitSelection(next);
        return;
      }
    }
    if (on) next.add(id);
    else next.delete(id);
    this.rangeAnchor = id;
    this.commitSelection(next);
  }

  /** The header checkbox: the page (or the open groups), all or none. */
  toggleAll(): void {
    const next = new Set(this.selected());
    const rows = this.selectionRows().filter((r) => this.lockedReason(r) === null);
    const all = this.allPageSelected();
    for (const r of rows) {
      if (all) next.delete(this.idOf(r));
      else next.add(this.idOf(r));
    }
    this.rangeAnchor = null;
    this.commitSelection(next);
  }

  /** Pick every row the filters allow, not only the page. */
  selectAllFiltered(): void {
    const next = new Set(this.selected());
    for (const row of this.filteredRows())
      if (this.lockedReason(row) === null) next.add(this.idOf(row));
    this.commitSelection(next);
  }

  /** Clear the selection; the focus, if it was in the band, goes to the header box. */
  clearSelection(): void {
    this.rangeAnchor = null;
    const inBand = !!this.host
      .querySelector('.naif-datagrid__bulk')
      ?.contains(this.host.ownerDocument.activeElement);
    this.commitSelection(new Set());
    if (inBand) this.allBox()?.nativeElement.querySelector('input')?.focus({ preventScroll: true });
  }

  /** Pick exactly this row (single mode); `selectionChange` says it with one row. */
  selectSingle(row: T): void {
    if (this.mode() !== 'single' || this.lockedReason(row) !== null) return;
    const id = this.idOf(row);
    this.selectedId.set(id);
    this.commitSelection(new Set([id]));
  }

  protected onRadioClick(row: T, event: MouseEvent): void {
    event.stopPropagation();
    if (this.lockedReason(row) !== null) {
      event.preventDefault();
      return;
    }
    this.selectSingle(row);
  }

  private groupRows(key: unknown): T[] {
    const by = this.groupBy();
    if (!by) return [];
    return this.sorted().filter((r) => this.rawKey(r, by) === key && this.lockedReason(r) === null);
  }
  protected groupAllSelected(key: unknown): boolean {
    const rows = this.groupRows(key);
    return rows.length > 0 && rows.every((r) => this.selected().has(this.idOf(r)));
  }
  protected groupSomeSelected(key: unknown): boolean {
    return (
      !this.groupAllSelected(key) &&
      this.groupRows(key).some((r) => this.selected().has(this.idOf(r)))
    );
  }
  protected toggleGroupSelection(key: unknown): void {
    const rows = this.groupRows(key);
    const next = new Set(this.selected());
    const all = this.groupAllSelected(key);
    for (const r of rows) {
      if (all) next.delete(this.idOf(r));
      else next.add(this.idOf(r));
    }
    this.commitSelection(next);
  }

  /** Fold or open one group. */
  toggleGroup(key: unknown): void {
    const next = new Set(this.collapsedGroups());
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this.collapsedGroups.set([...next]);
  }

  /** Every picked row: fresh objects where the rows have them, the last seen otherwise. */
  private commitSelection(next: ReadonlySet<unknown>): void {
    for (const r of this.rows()) {
      const id = this.idOf(r);
      if (next.has(id)) this.pickedRows.set(id, r);
    }
    for (const id of [...this.pickedRows.keys()]) if (!next.has(id)) this.pickedRows.delete(id);
    this.selected.set(next);
    if (this.mode() !== 'single' && this.selectedIds() !== null) this.selectedIds.set([...next]);
    const fresh = this.rows().filter((r) => next.has(this.idOf(r)));
    const freshIds = new Set(fresh.map((r) => this.idOf(r)));
    const elsewhere = [...next]
      .filter((id) => !freshIds.has(id))
      .map((id) => this.pickedRows.get(id))
      .filter((r): r is T => r !== undefined);
    this.selectionChange.emit([...fresh, ...elsewhere]);
  }

  protected runBulk(a: NaifDatagridBulkAction<T>): void {
    if (this.bulkState().find((b) => b.action === a)?.off ?? true) return;
    this.bulkAction.emit({ id: a.id, ids: [...this.selected()] });
  }

  // ── detail ──
  protected isExpanded(row: T): boolean {
    return this.expandedRows().has(this.idOf(row));
  }
  /** Open or close one row's detail in place. */
  toggleExpand(row: T): void {
    const id = this.idOf(row);
    const next = new Set(this.expandedRows());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedRows.set(next);
  }
  protected detailOpen(row: T): boolean {
    return row === this.activeRow();
  }
  /** Open this row's pane, or close it when it is the open one. */
  openDetail(row: T, event?: Event): void {
    event?.stopPropagation();
    const id = this.idOf(row);
    this.activeRowId.set(this.activeRowId() === id ? null : id);
  }
  /**
   * Close the pane; the focus, if it was in the pane, goes back to the row's
   * button, else to the row. Once drawn: a pane that took the list's place
   * gives it back only then, and a hidden button cannot take the focus.
   */
  closePane(): void {
    const inside = !!this.host
      .querySelector('.naif-datagrid__pane')
      ?.contains(this.host.ownerDocument.activeElement);
    const row = this.activeRow();
    const key = row === null ? null : this.keyOf(row);
    this.activeRowId.set(null);
    if (!inside || key === null) return;
    afterNextRender(
      () => {
        const tr = this.rowEl(key);
        const back =
          tr?.querySelector<HTMLElement>('.naif-datagrid__detail-button') ??
          (tr?.hasAttribute('tabindex') ? tr : null);
        back?.focus();
      },
      { injector: this.injector },
    );
  }

  /**
   * Esc anywhere in the grid, the list or the pane, closes an open pane, as
   * UIStruct's did from the document; the focus comes back to its row. A key
   * already used stays used: an editor's, a row control's way back to its
   * row, an inner layer's (a select's panel, a menu, a dialog, a tooltip),
   * a search clearing its words. An Esc outside the grid is not the grid's.
   */
  protected onEscape(event: Event): void {
    if (!this.paneOpen() || event.defaultPrevented || (event as KeyboardEvent).isComposing) return;
    const t = event.target;
    if (t instanceof HTMLInputElement && t.type === 'search' && t.value) return;
    if (t instanceof Element) {
      if (
        t.matches('[aria-expanded="true"][aria-haspopup], [aria-expanded="true"][role="combobox"]')
      )
        return;
      const layer = t.closest(INNER_LAYERS);
      if (layer && layer !== this.host && this.host.contains(layer)) return;
    }
    event.preventDefault();
    this.closePane();
  }
  protected readonly paneTitle = computed(() => {
    const row = this.activeRow();
    const first = this.columns()[0];
    if (row === null || !first) return '';
    return this.cell(row, first).text ?? '';
  });

  // ── tree ──
  protected treeDepth(row: T): number {
    return this.treeFlat().meta.get(this.idOf(row))?.depth ?? 0;
  }
  protected treeHasChildren(row: T): boolean {
    return this.treeFlat().meta.get(this.idOf(row))?.hasChildren ?? false;
  }
  protected treeExpanded(row: T): boolean {
    return this.treeFlat().meta.get(this.idOf(row))?.expanded ?? false;
  }
  /** Open or close one tree row's children. */
  toggleTreeRow(row: T): void {
    const id = this.idOf(row);
    const next = new Set(this.expandedTree());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedTree.set(next);
  }

  // ── keys ──
  /** Rows carry the tab stop: a tree, the grid mode, or a pane to open. */
  protected readonly rowsFocusable = computed(
    () => !!this.childrenKey() || this.gridMode() || this.canDetail(),
  );
  protected rowTabindex(row: T): number | null {
    if (!this.rowsFocusable()) return null;
    const rows = this.shownRows();
    if (!rows.length) return -1;
    const cursor = this.cursorKey();
    const current =
      cursor !== null && rows.some((r) => this.keyOf(r) === cursor) ? cursor : this.keyOf(rows[0]);
    return current === this.keyOf(row) ? 0 : -1;
  }
  /** In grid mode a row's controls leave the tab order: the arrows reach them. */
  protected controlTabindex(): number | null {
    return this.gridMode() ? -1 : null;
  }

  protected onRowPick(row: T): void {
    if (this.rowsFocusable()) this.cursorKey.set(this.keyOf(row));
    // A console opens a row's pane by clicking the row, in grid mode.
    if (this.gridMode() && this.canDetail()) this.activeRowId.set(this.idOf(row));
    if (this.mode() === 'single') this.selectSingle(row);
  }

  /** "Go": a double-click, or Enter on the focused row. It opens the pane where there is one. */
  protected onRowActivate(row: T): void {
    if (this.lockedReason(row) !== null) return;
    if (this.canDetail()) this.openDetail(row);
    this.rowActivate.emit(row);
  }

  protected onRowKeydown(row: T, event: KeyboardEvent): void {
    if (this.childrenKey()) this.onTreeKeydown(row, event);
    else if (this.gridMode()) this.onGridKeydown(row, event);
    else if (this.canDetail()) this.onPaneKeydown(row, event);
  }

  private onTreeKeydown(row: T, event: KeyboardEvent): void {
    if ((event.target as HTMLElement | null)?.tagName === 'INPUT') return;
    const rows = this.shownRows();
    const at = rows.indexOf(row);
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        this.focusRow(at + (event.key === 'ArrowDown' ? 1 : -1));
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const rtl = getComputedStyle(event.currentTarget as Element).direction === 'rtl';
        const open = (event.key === 'ArrowRight') !== rtl;
        if (this.treeHasChildren(row) && this.treeExpanded(row) !== open) {
          event.preventDefault();
          this.toggleTreeRow(row);
        }
        break;
      }
      default:
        if (this.gridMode()) this.onGridKeydown(row, event);
    }
  }

  /** The row's own controls, in the order the arrows visit them. */
  private rowControls(tr: HTMLElement): HTMLElement[] {
    return [
      ...tr.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not(tr)',
      ),
    ].filter((el) => el.tagName !== 'TR');
  }

  private onGridKeydown(row: T, event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const tr = (target?.closest('tr') ?? null) as HTMLElement | null;
    const onRow = target?.tagName === 'TR';
    if (target instanceof HTMLInputElement && target.type !== 'checkbox' && target.type !== 'radio')
      return;
    if (onRow && naifMenuKey(event)) {
      const found = tr ? this.rowMenuOf(tr) : null;
      if (!found) {
        const opener = tr ? this.rowActionsOpener(tr) : null;
        if (opener && this.openRowActions(row, opener)) event.preventDefault();
        return;
      }
      event.preventDefault();
      found.menu.openFrom(found.opener, 'first');
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = this.shownRows();
    const at = rows.indexOf(row);
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!onRow) return;
        const next = at + (event.key === 'ArrowDown' ? 1 : -1);
        event.preventDefault();
        if (next < 0 || next >= rows.length) return;
        if (this.paneOpen()) this.activeRowId.set(this.idOf(rows[next]));
        this.focusRow(next);
        break;
      }
      case 'Home':
      case 'End':
        if (!onRow) return;
        event.preventDefault();
        this.focusRow(event.key === 'Home' ? 0 : rows.length - 1);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        if (!tr || this.childrenKey()) return;
        const controls = this.rowControls(tr);
        if (!controls.length) return;
        event.preventDefault();
        const rtl = getComputedStyle(tr).direction === 'rtl';
        const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
        const i = controls.indexOf(target as HTMLElement);
        if (onRow) controls[step === 1 ? 0 : controls.length - 1]?.focus();
        else if (i + step < 0) tr.focus();
        else controls[i + step]?.focus();
        break;
      }
      case 'Escape':
        if (!onRow && tr) {
          event.preventDefault();
          tr.focus();
          return;
        }
        if (!this.paneOpen()) return;
        event.preventDefault();
        this.closePane();
        break;
      case ' ':
        if (!onRow || this.mode() === 'none') return;
        event.preventDefault();
        if (this.mode() === 'single') this.selectSingle(row);
        else this.toggleRow(row);
        break;
      case 'Enter':
        if (!onRow) return;
        event.preventDefault();
        this.onRowActivate(row);
        break;
    }
  }

  /** A triage list: Enter or Space opens the pane, the arrows move it, Esc closes it. */
  private onPaneKeydown(row: T, event: KeyboardEvent): void {
    if ((event.target as HTMLElement | null)?.closest('input, button, select, textarea')) return;
    const rows = this.shownRows();
    const at = rows.indexOf(row);
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.openDetail(row);
        break;
      case 'Escape':
        if (!this.paneOpen()) return;
        event.preventDefault();
        this.closePane();
        break;
      case 'ArrowDown':
      case 'ArrowUp': {
        const next = at + (event.key === 'ArrowDown' ? 1 : -1);
        if (next < 0 || next >= rows.length) return;
        event.preventDefault();
        if (this.paneOpen()) this.activeRowId.set(this.idOf(rows[next]));
        this.focusRow(next);
        break;
      }
    }
  }

  /** Move the tab stop to the shown row at `at` and focus it once it is drawn. */
  private focusRow(at: number): void {
    const rows = this.shownRows();
    if (at < 0 || at >= rows.length) return;
    const key = this.keyOf(rows[at]);
    this.cursorKey.set(key);
    const drawn = this.rowEl(key);
    if (drawn) drawn.focus();
    else afterNextRender(() => this.rowEl(key)?.focus(), { injector: this.injector });
  }

  // ── editing ──
  protected readonly editing = signal<{ row: string; col: string } | null>(null);
  private readonly activeEditCell = signal<{ row: string; col: string } | null>(null);
  private readonly editableColumns = computed(() => this.shownColumns().filter((c) => c.editable));
  protected readonly hasEditableColumn = computed(() => this.editableColumns().length > 0);
  protected isEditingCell(row: T, c: NaifDatagridColumn<T>): boolean {
    const e = this.editing();
    return !!e && e.col === c.key && e.row === this.keyOf(row);
  }
  protected editCellTabindex(row: T, c: NaifDatagridColumn<T>): number {
    const active = this.activeEditCell();
    const rows = this.shownRows();
    if (active && rows.some((r) => this.keyOf(r) === active.row))
      return active.row === this.keyOf(row) && active.col === c.key ? 0 : -1;
    const first = rows[0];
    const firstCol = this.editableColumns()[0];
    return first !== undefined &&
      firstCol &&
      this.keyOf(first) === this.keyOf(row) &&
      firstCol.key === c.key
      ? 0
      : -1;
  }
  protected onEditCellFocus(row: T, c: NaifDatagridColumn<T>): void {
    this.activeEditCell.set({ row: this.keyOf(row), col: c.key });
  }
  private editCells(): HTMLElement[] {
    return [...this.host.querySelectorAll<HTMLElement>('[data-edit]')];
  }
  private moveEditFocus(from: HTMLElement, delta: number, byRow = false): boolean {
    const cells = this.editCells();
    const i = cells.indexOf(from);
    if (i < 0) return false;
    const step = byRow ? Math.max(1, this.editableColumns().length) : 1;
    const next = cells[i + delta * step];
    if (!next) return false;
    next.focus();
    return true;
  }
  protected onEditCellKeydown(row: T, c: NaifDatagridColumn<T>, event: KeyboardEvent): void {
    const cell = event.currentTarget as HTMLElement;
    if (event.target !== cell) {
      // Tab inside an open editor commits it and opens the next cell.
      if (event.key !== 'Tab' || !this.isEditingCell(row, c)) return;
      event.preventDefault();
      const field = event.target as HTMLInputElement | HTMLSelectElement;
      if ((c.editor ?? 'text') === 'text') this.commitValue(row, c, field.value);
      else if (c.editor === 'number') this.commitValue(row, c, this.numberOf(field.value));
      else this.editing.set(null);
      if (!this.moveEditFocus(cell, event.shiftKey ? -1 : 1)) {
        cell.focus();
        return;
      }
      const next = this.activeEditCell();
      if (next) this.editing.set(next);
      this.focusEditor();
      return;
    }
    const rtl = getComputedStyle(cell).direction === 'rtl';
    switch (event.key) {
      case 'Enter':
      case 'F2':
        event.preventDefault();
        this.startEdit(row, c);
        break;
      case 'ArrowRight':
      case 'ArrowLeft':
        if (this.moveEditFocus(cell, (event.key === 'ArrowRight') !== rtl ? 1 : -1))
          event.preventDefault();
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        if (this.moveEditFocus(cell, event.key === 'ArrowDown' ? 1 : -1, true))
          event.preventDefault();
        break;
    }
  }
  /** Open a cell's editor. */
  startEdit(row: T, c: NaifDatagridColumn<T>): void {
    if (!c.editable) return;
    this.editing.set({ row: this.keyOf(row), col: c.key });
    this.activeEditCell.set({ row: this.keyOf(row), col: c.key });
    this.focusEditor();
  }
  private focusEditor(): void {
    afterNextRender(
      () => {
        const editor = this.host.querySelector<HTMLElement>(
          '.naif-datagrid__editor, .naif-datagrid__picker',
        );
        // The select's own control is its trigger, inside it.
        const field = editor?.matches('input') ? editor : editor?.querySelector('button');
        field?.focus();
        if (field instanceof HTMLInputElement && field.type === 'text') field.select();
      },
      { injector: this.injector },
    );
  }
  /** A column's choices, asked per row when the column gives a function. */
  protected editorOptionsFor(
    row: T,
    c: NaifDatagridColumn<T>,
  ): readonly { value: unknown; label: string; disabled?: boolean }[] {
    const opts = c.editorOptions;
    return typeof opts === 'function' ? opts(row) : (opts ?? []);
  }
  private numberOf(text: string): number | null {
    if (text.trim() === '') return null;
    const n = Number(text);
    return Number.isFinite(n) ? n : null;
  }
  private clamp(c: NaifDatagridColumn<T>, value: unknown): unknown {
    if (c.editor !== 'number' || typeof value !== 'number') return value;
    let v = value;
    if (c.editorMin !== undefined && v < c.editorMin) v = c.editorMin;
    if (c.editorMax !== undefined && v > c.editorMax) v = c.editorMax;
    return v;
  }
  /** Close the editor and say the change, when there is one. */
  private commitValue(row: T, c: NaifDatagridColumn<T>, raw: unknown): void {
    if (!this.isEditingCell(row, c)) return;
    this.editing.set(null);
    const value = this.clamp(c, raw);
    const previous = this.rawOf(row, c);
    const same =
      (c.editor ?? 'text') === 'text' ? String(previous ?? '') === value : previous === value;
    if (same) return;
    this.cellEdit.emit({
      row,
      column: c,
      value: value === null || value === undefined ? '' : String(value),
      typedValue: value,
      previous,
    });
  }
  private refocusCell(from: EventTarget | null): void {
    const cell = (from as HTMLElement | null)?.closest?.('[data-edit]') as HTMLElement | null;
    if (cell) afterNextRender(() => cell.focus(), { injector: this.injector });
  }
  protected commitEdit(row: T, c: NaifDatagridColumn<T>, event: Event): void {
    if (!this.isEditingCell(row, c)) return;
    if (event.type !== 'blur') {
      event.preventDefault();
      this.refocusCell(event.target);
    }
    this.commitValue(row, c, (event.target as HTMLInputElement).value);
  }
  protected commitNumber(row: T, c: NaifDatagridColumn<T>, event: Event): void {
    if (!this.isEditingCell(row, c)) return;
    if (event.type !== 'blur') {
      event.preventDefault();
      this.refocusCell(event.target);
    }
    this.commitValue(row, c, this.numberOf((event.target as HTMLInputElement).value));
  }
  /** Choosing is the commit: there is nothing to confirm once an option is picked. */
  protected commitSelect(row: T, c: NaifDatagridColumn<T>, value: unknown): void {
    this.refocusCell(this.host.querySelector('.naif-datagrid__picker'));
    this.commitValue(row, c, value);
  }
  /** The select closes when the focus leaves it; its panel is inside it. */
  protected closeOnLeave(event: FocusEvent): void {
    const editor = event.currentTarget as HTMLElement;
    const next = event.relatedTarget;
    if (next instanceof Node && editor.contains(next)) return;
    this.cancelEdit();
  }
  protected cancelEdit(event?: Event): void {
    if (!this.editing()) return;
    event?.stopPropagation();
    this.editing.set(null);
    if (event) this.refocusCell(event.target);
  }

  // ── export ──
  private exportColumns(): NaifDatagridColumn<T>[] {
    const hidden = this.hiddenColumns();
    return this.orderedColumns().filter((c) => !hidden.has(c.key));
  }
  private exportValueOf(row: T, c: NaifDatagridColumn<T>): unknown {
    return c.exportValue ? c.exportValue(row) : naifDatagridValueOf(c, row);
  }
  /**
   * The grid as CSV: the header words and every shown column, every row in
   * the current order (on the client the whole sorted set, not the page).
   */
  toCSV(): string {
    const cols = this.exportColumns();
    const esc = (v: unknown): string => {
      let s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
      // A cell that opens with one of these is a formula to a spreadsheet;
      // a leading apostrophe is the spreadsheet's own "this is text".
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const data = this.lazy() ? this.rows() : this.sorted();
    return [
      cols.map((c) => esc(c.label)).join(','),
      ...data.map((r) => cols.map((c) => esc(this.exportValueOf(r, c))).join(',')),
    ].join('\n');
  }
  /** The grid as an .xlsx workbook (no dependency): numbers stay numbers. */
  toXLSX(): Uint8Array {
    const cols = this.exportColumns();
    const data = this.lazy() ? this.rows() : this.sorted();
    return buildXlsx(
      cols.map((c) => c.label),
      data.map((r) =>
        cols.map((c) => {
          const v = this.exportValueOf(r, c);
          return (v instanceof Date ? v.toISOString() : v) as XlsxValue;
        }),
      ),
    );
  }
  /** Download the grid as an .xlsx file. */
  downloadXLSX(filename = 'datagrid.xlsx'): void {
    const bytes = this.toXLSX();
    this.download(
      new Blob([new Uint8Array(bytes)], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      filename,
    );
  }
  /** Download the grid as a CSV file. */
  downloadCSV(filename = 'datagrid.csv'): void {
    this.download(new Blob(['﻿' + this.toCSV()], { type: 'text/csv;charset=utf-8' }), filename);
  }
  private download(blob: Blob, filename: string): void {
    const doc = this.host.ownerDocument;
    const view = doc.defaultView;
    if (!view?.URL?.createObjectURL) return;
    const url = view.URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    view.URL.revokeObjectURL(url);
  }

  // ── measuring ──
  protected onScroll(event: Event): void {
    if (this.virtual()) this.scrollTop.set((event.target as HTMLElement).scrollTop);
  }
  private measurePitch(): void {
    const rows = this.host.querySelectorAll<HTMLElement>('tr.naif-datagrid__row[aria-rowindex]');
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1], rows[i]];
      if (Number(b.getAttribute('aria-rowindex')) - Number(a.getAttribute('aria-rowindex')) !== 1)
        continue;
      const pitch = Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().top);
      if (pitch > 0) {
        const held = this.measuredRowHeight();
        if (held === null || Math.abs(held - pitch) >= 2) this.measuredRowHeight.set(pitch);
        return;
      }
    }
  }
  /**
   * The room left for the rows in the nearest scrolling ancestor; never
   * under `fillMin`. Angular hears of it only when it changes.
   */
  private measureFill(): void {
    const scroll = this.scrollEl()?.nativeElement;
    const view = this.host.ownerDocument.defaultView;
    if (!scroll || !view || this.maxHeightSetting() !== 'fill') return;
    const room = naifFillRoom(this.host, scroll, view);
    if (room === null) return;
    const cap = Math.max(this.fillMin(), Math.round(room));
    if (cap !== untracked(this.fillCap)) this.zone.run(() => this.fillCap.set(cap));
  }

  /** The words for what changed: the order, how many match (else the page). */
  private announcement(changed: ReadonlySet<'sort' | 'match' | 'page'>): string {
    const l = this.L();
    const parts: string[] = [];
    if (changed.has('sort')) {
      const sort = this.sortState();
      const column = sort ? this.columnOf(sort.key) : undefined;
      const name = column?.label ?? sort?.key ?? '';
      parts.push(
        !sort
          ? l.sortCleared
          : sort.dir === 'asc'
            ? l.sortedAscending(name)
            : l.sortedDescending(name),
      );
    }
    if (changed.has('match')) {
      const count = this.count();
      const all = this.lazy() ? (this.total() ?? this.rows().length) : this.rows().length;
      if (count > 0) parts.push(l.rowsMatch(count, all));
    } else if (changed.has('page') && this.paged()) {
      parts.push(l.pageOf(this.currentPage(), this.pageCount()));
    }
    return parts.length ? `${parts.join('. ')}.` : '';
  }

  // ── rows and the pointer ──
  private rowOf(target: EventTarget | null): HTMLTableRowElement | null {
    if (!(target instanceof Element)) return null;
    const tr = target.closest<HTMLTableRowElement>('tr.naif-datagrid__row');
    return tr && this.host.contains(tr) ? tr : null;
  }
  /** A shown row's element, by key. */
  private rowEl(key: string): HTMLElement | null {
    return (
      [...this.host.querySelectorAll<HTMLElement>('tr.naif-datagrid__row')].find(
        (tr) => tr.getAttribute('data-naif-id') === key,
      ) ?? null
    );
  }
  protected onFocus(event: FocusEvent, entering: boolean): void {
    const body = (el: EventTarget | null) =>
      el instanceof Element && !!el.closest('tbody') && this.host.contains(el);
    if (entering) {
      if (body(event.target)) this.focusIn.set(true);
      const tr = this.rowOf(event.target);
      if (tr && this.rowsFocusable()) this.cursorKey.set(tr.getAttribute('data-naif-id'));
    } else if (!body(event.relatedTarget)) {
      this.focusIn.set(false);
    }
  }

  // ── singleLine: a cut value said whole ──
  /** The cells that have a tooltip now: the one under the pointer, the one the keyboard is in. */
  private readonly cutTips = new Map<HTMLElement, NaifTooltipHandle>();
  private pointedCell: HTMLElement | null = null;
  private keyedCell: HTMLElement | null = null;

  /**
   * The cell holding a value that an event lands in: a cell of one of this
   * grid's rows, not one of its affordances. A focused row stands for its
   * header cell — the row's name, as a tree's active row does.
   */
  private valueCell(target: EventTarget | null, focus = false): HTMLElement | null {
    if (!this.singleLine() || !(target instanceof Element)) return null;
    const cell =
      focus && target.classList.contains('naif-datagrid__row')
        ? target.querySelector<HTMLElement>(':scope > th[scope="row"]')
        : target.closest<HTMLElement>('td, th');
    const row = cell?.parentElement;
    if (!cell || !row?.classList.contains('naif-datagrid__row') || cell.matches(UNCUT)) return null;
    return row.closest('.naif-datagrid') === this.host ? cell : null;
  }

  /** The cell's tooltip: its words whole while they are cut, and nothing while they fit. */
  private cutTip(cell: HTMLElement): NaifTooltipHandle {
    let tip = this.cutTips.get(cell);
    if (!tip) {
      tip = this.tips.attach(cell, () =>
        this.singleLine() && !cell.classList.contains('naif-datagrid__editing') && isCut(cell)
          ? cellWords(cell)
          : '',
      );
      this.cutTips.set(cell, tip);
    }
    return tip;
  }

  /** A cell that neither the pointer nor the keyboard is on lets its tooltip go. */
  private releaseCut(cell: HTMLElement | null): void {
    if (!cell || cell === this.pointedCell || cell === this.keyedCell) return;
    this.cutTips.get(cell)?.detach();
    this.cutTips.delete(cell);
  }

  /**
   * The pointer came onto a cell. `pointerover` comes before `pointerenter`,
   * so the tooltip attached here hears the cell's enter, as if it had always
   * been there.
   */
  private readonly onCutOver = (event: Event): void => {
    const cell = this.valueCell(event.target);
    if (cell === this.pointedCell) return;
    const was = this.pointedCell;
    this.pointedCell = cell;
    if (cell) this.cutTip(cell);
    this.releaseCut(was);
  };

  /** The keyboard came to a cell, a control in one, or a row: shown as under the pointer. */
  private readonly onCutFocusIn = (event: FocusEvent): void => {
    const target = event.target;
    const cell = this.valueCell(target, true);
    if (!cell || !(target instanceof Element) || !keyboardFocus(target)) return;
    this.keyedCell = cell;
    this.cutTip(cell).point(true);
  };

  private readonly onCutFocusOut = (): void => {
    const cell = this.keyedCell;
    if (!cell) return;
    this.keyedCell = null;
    this.cutTips.get(cell)?.point(false);
    this.releaseCut(cell);
  };

  /** A row's menu and the ⋯ that opens it, if the row has one. */
  private rowMenuOf(tr: Element): { menu: NaifDropdown; opener: HTMLElement } | null {
    const slot = this.actionCells().find((s) => tr.contains(s.cell));
    const menu = slot?.menu();
    const opener = slot?.cell.querySelector<HTMLElement>('button[aria-haspopup="menu"]');
    return menu && opener ? { menu, opener } : null;
  }

  /**
   * The right button on a row: the row's ⋯ menu, where the pointer pressed
   * (K-46). The ⋯ is what opened it — its aria-expanded says so, and the
   * focus goes back to it. A row with no menu, selected text, a field and
   * Shift keep the browser's menu.
   */
  protected onContextMenu(event: MouseEvent): void {
    const tr = this.rowOf(event.target);
    if (!tr || naifBrowserMenu(event)) return;
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    const found = this.rowMenuOf(tr);
    if (!found) {
      const opener = this.rowActionsOpener(tr);
      const key = tr.getAttribute('data-naif-id');
      const row = opener ? this.shownRows().find((r) => this.keyOf(r) === key) : undefined;
      const point = { x: event.clientX, y: event.clientY };
      if (opener && row !== undefined && this.openRowActions(row, opener, point)) {
        event.preventDefault();
      }
      return;
    }
    event.preventDefault();
    found.menu.openAt(found.opener, { x: event.clientX, y: event.clientY });
  }

  /** The ⋯ a row's `rowActions` menu opens from, if the row has one. */
  private rowActionsOpener(tr: Element): HTMLElement | null {
    if (!this.rowActions() || this.actionTemplate()) return null;
    return tr.querySelector<HTMLElement>('.naif-datagrid__action button[aria-haspopup="menu"]');
  }

  protected onRowActionsClick(row: T, event: MouseEvent): void {
    event.stopPropagation();
    this.openRowActions(row, event.currentTarget as HTMLElement);
  }

  /**
   * Opens a row's `rowActions` menu beside its ⋯, or at the pointer; the ⋯
   * takes the focus back. False when the row has no entries.
   */
  private openRowActions(row: T, opener: HTMLElement, point?: { x: number; y: number }): boolean {
    const items = this.rowActions()?.(row) ?? [];
    if (!items.length) return false;
    this.menus.ɵopen(
      {
        ...(point ?? { anchor: opener, placement: 'bottom-end' as const }),
        items,
        data: row,
        onSelect: (item) => this.rowAction.emit({ row, item }),
      },
      opener,
    );
    return true;
  }

  /**
   * The grid's own scroll element, for a page that restores or reads it.
   * @internal
   */
  get scrollElement(): HTMLElement | undefined {
    return this.scrollEl()?.nativeElement;
  }
}

function sameSet(a: ReadonlySet<unknown>, b: ReadonlySet<unknown>): boolean {
  return a.size === b.size && [...a].every((v) => b.has(v));
}

/**
 * A stored column state as Naif reads it, or `null` when it is not one. UIStruct
 * kept the same shape (`widths`, `hidden`, `order`, `sortKey`, `sortDir`);
 * a part that does not read is dropped, the rest kept.
 */
function naifColumnStateOf(raw: string): NaifDatagridColumnState | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const words = (list: unknown) =>
    Array.isArray(list) ? list.filter((k): k is string => typeof k === 'string') : undefined;
  const state: NaifDatagridColumnState = {};
  if (v['widths'] && typeof v['widths'] === 'object' && !Array.isArray(v['widths']))
    state.widths = Object.fromEntries(
      Object.entries(v['widths'] as Record<string, unknown>).filter(
        (e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]),
      ),
    );
  const hidden = words(v['hidden']);
  if (hidden) state.hidden = hidden;
  const order = words(v['order']);
  if (order) state.order = order;
  if (v['sortKey'] === null || typeof v['sortKey'] === 'string') state.sortKey = v['sortKey'];
  if (v['sortDir'] === 'asc' || v['sortDir'] === 'desc') state.sortDir = v['sortDir'];
  return state;
}

// The comparison the client sorts with, for a column that has no column object.
void naifDatagridCompare;
void naifDatagridSortValueOf;
