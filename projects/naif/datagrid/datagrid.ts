import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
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
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifLoadingLine, naifDelayed } from '@akcelik/naif/loading';
import { NaifMenu, NaifMenuItem, NaifMenuTrigger } from '@akcelik/naif/menu';
import { NaifMeter } from '@akcelik/naif/meter';
import { NaifSegmented, NaifSegmentedOption } from '@akcelik/naif/segmented';
import {
  ɵnaifBrowserMenu as naifBrowserMenu,
  ɵnaifIsEmpty as naifIsEmpty,
  ɵnaifMenuKey as naifMenuKey,
  ɵnaifWarn as naifWarn,
} from '@akcelik/naif/core';
import { NaifProblem, NaifState, NAIF_STATE_TEXT } from '@akcelik/naif/state';
import { NAIF_STALE } from '@akcelik/naif/status';
import { NaifDensityMode } from '@akcelik/naif/theme';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NAIF_DATAGRID_TEXT, naifDatagridStateText } from './datagrid-text';
import {
  NAIF_DATAGRID_CLIENT_LIMIT,
  NaifDatagridBulkAction,
  NaifDatagridBulkEvent,
  NaifDatagridColumn,
  NaifDatagridFilter,
  NaifDatagridGroup,
  NaifDatagridId,
  NaifDatagridMode,
  NaifDatagridQuery,
  NaifDatagridSegment,
  NaifDatagridSort,
  NaifDatagridTone,
  naifDatagridKeepOrder,
  naifDatagridSegments,
  naifDatagridSort,
  naifDatagridValueOf,
} from './datagrid-model';
import {
  NaifDatagridActionCell,
  NaifDatagridCell,
  NaifDatagridEmpty,
  NaifDatagridEmptyContext,
  NaifDatagridEmptyReason,
  NaifDatagridFooter,
  NaifDatagridGroupHeader,
  NaifDatagridRowAction,
  NaifDatagridToolbar,
  NaifDatagridToolbarEnd,
} from './datagrid-slots';

/** Above this many shown rows the header is held and the rows scroll inside the sheet (spec §12). */
const FIXED_HEADER_ROWS = 20;

/** What a cell says, worked out once per row and column. */
interface CellView {
  /** The words; null draws the quiet "—". */
  text: string | null;
  unit: string | null;
  sub: string | null;
  tone: NaifDatagridTone | null;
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

/**
 * The datagrid (spec §12): a list of data on a sheet — `surface-sheet` inside
 * a `line-frame` — in five layers, top to bottom: the toolbar, the selection
 * band (only with a selection), the header on the band, the rows on
 * `line-row`, the footer band with the pages.
 *
 *   <naif-datagrid label="Virtual machines" noun="virtual machines"
 *       [columns]="columns" [rows]="vms()" [trackBy]="byId"
 *       selectable [(selection)]="selected" [bulkActions]="bulk" (bulkAction)="run($event)"
 *       searchable searchLabel="Filter virtual machines" [filters]="filters"
 *       [(sort)]="sort" [pageSize]="8" [loading]="loading()">
 *     <ng-template naifDatagridCell="state" let-vm>
 *       <naif-status [state]="vm.state">{{ vm.stateText }}</naif-status>
 *     </ng-template>
 *     <ng-template naifDatagridRowAction let-vm>
 *       <naif-menu naifDatagridRowMenu [context]="'VM · ' + vm.name"> … </naif-menu>
 *     </ng-template>
 *   </naif-datagrid>
 *
 * - A real `<table>`: `th scope="col"`, a group row of `scope="colgroup"`
 *   over `<colgroup>`s, the first column as the row's header, `aria-sort`
 *   on the sorted column; sorting is a native button in its `th`.
 * - Numbers right-aligned and tabular, the unit in its own quiet span; host,
 *   ID and path mono 12.5; an empty value is a quiet "—". A threshold breach
 *   colours only its own cell, the meter's fill too.
 * - Density (K-15, K-17): `density` writes `data-naif-density` on the grid;
 *   the body cells read `--nf-grid-cell-y` and `--nf-type-cell` from the
 *   nearest one.
 * - Large data (mandatory): up to 500 rows the grid sorts, filters, searches
 *   and pages on the client; above that, or with `mode="server"`, it shows
 *   the rows it is given and asks for others with one `(query)`.
 * - Live data (mandatory): rows are tracked by `trackBy`, so new rows and
 *   values keep the selection, the focus and the scroll; while the pointer or
 *   the focus is on the rows, an update does not move them — the sort is
 *   applied again when the user leaves.
 * - Loading and nothing (spec §19): after `--nf-delay-loading` a 2 px line
 *   runs under the header band. The rows keep the last data ("Refreshing…"
 *   in the footer). With no rows the state component (`naif-state`) stands
 *   in their place under the head, politely: "Loading virtual machines…" on
 *   the first load; "No virtual machines yet" in its dashed glyph box;
 *   "No virtual machines match “zzz” in Running." and Clear filter. A
 *   `naifDatagridEmpty` template replaces the last two — a page's own
 *   `naif-state` with its sentence and buttons, an error, a 403.
 * - Over 20 rows the header is held (`position: sticky`) and the rows scroll
 *   inside the sheet, at most 20 rows high unless `maxHeight` says.
 *
 * `rowState` fixes a row's look (`hover`, `focus`) for documentation, as
 * `data-naif-state` does elsewhere.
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
    NaifField,
    NaifInput,
    NaifLoadingLine,
    NaifMenu,
    NaifMenuItem,
    NaifMenuTrigger,
    NaifMeter,
    NaifSegmented,
    NaifState,
    NaifTooltip,
    NaifDatagridActionCell,
  ],
  viewProviders: [{ provide: NAIF_STATE_TEXT, useFactory: naifDatagridStateText }],
  template: `@if (hasToolbar()) {
      <div class="naif-datagrid__toolbar">
        @if (searchable()) {
          <naif-field
            class="naif-datagrid__search"
            [label]="searchLabel() || text.search"
            labelHidden
          >
            <input
              naif-input
              type="search"
              autocomplete="off"
              spellcheck="false"
              [placeholder]="searchPlaceholder()"
              [value]="search()"
              (input)="onSearch($event)"
            />
          </naif-field>
        }
        @if (filters().length) {
          <naif-segmented
            class="naif-datagrid__filters"
            [label]="filterLabel() || text.filterBy"
            [options]="filterOptions()"
            [value]="activeFilter()"
            (valueChange)="setFilter($event)"
          />
        }
        <ng-content select="[naifDatagridToolbar]" />
        <div class="naif-datagrid__tools">
          @if (!hasFooter()) {
            <span class="naif-datagrid__note" aria-live="polite">{{ note() }}</span>
          }
          <ng-content select="[naifDatagridToolbarEnd]" />
          @if (tools()) {
            @if (hideable().length) {
              <button
                naif-button
                variant="ghost"
                icon="columns"
                iconOnly
                [attr.aria-label]="text.chooseColumns"
                [naifTooltip]="text.chooseColumns"
                [naifMenuTrigger]="columnsMenu"
              ></button>
            }
            <button
              naif-button
              variant="ghost"
              icon="density"
              iconOnly
              [attr.aria-label]="text.compactRows"
              [naifTooltip]="text.compactRows"
              [attr.aria-pressed]="compact() ? 'true' : 'false'"
              (click)="toggleDensity()"
            ></button>
          }
        </div>
        <naif-menu
          #columnsMenu
          [attr.aria-label]="text.columns"
          [placement]="{ side: 'below', align: 'end' }"
        >
          @for (c of hideable(); track c.key) {
            <button
              naif-menu-item
              class="naif-datagrid__column-item"
              [attr.role]="'menuitemcheckbox'"
              [attr.aria-checked]="isShown(c) ? 'true' : 'false'"
              [icon]="isShown(c) ? 'check' : undefined"
              (click)="toggleColumn(c.key)"
            >
              {{ c.label }}
            </button>
          }
        </naif-menu>
      </div>
    }
    @if (selectable() && selectedCount() > 0) {
      <div class="naif-datagrid__band" role="group" [attr.aria-label]="text.selection">
        <span class="naif-datagrid__count">
          @for (part of selectedWords(); track $index) {
            @if (part.n) {
              <span class="naif-datagrid__count-n">{{ part.text }}</span>
            } @else {
              {{ part.text }}
            }
          }
        </span>
        @for (a of bulkActions(); track a.id) {
          <button
            naif-button
            [variant]="a.tone === 'danger' ? 'danger' : 'secondary'"
            [disabledReason]="a.disabledReason ?? ''"
            (click)="runBulk(a)"
          >
            {{ a.label }}
          </button>
        }
        <button naif-button variant="quiet" class="naif-datagrid__clear" (click)="clearSelection()">
          {{ text.clearSelection }}
        </button>
      </div>
    }
    @if (problemLine(); as p) {
      <div class="naif-datagrid__problem">
        <naif-state
          [state]="p.kind === 'partial' ? 'partial' : 'stale'"
          [noun]="noun()"
          [source]="p.source ?? ''"
          [since]="p.since ?? null"
          [asOf]="p.asOf ?? null"
          [sentence]="p.sentence ?? ''"
          [retryable]="p.retryable ?? true"
          [live]="false"
          (retry)="retry.emit()"
        />
      </div>
    }
    <div class="naif-datagrid__body">
      <div
        #scroll
        class="naif-datagrid__scroll"
        [class.naif-datagrid__scroll--fixed]="fixed()"
        [style.max-height]="fixed() && maxHeight() ? maxHeight() : null"
        [attr.tabindex]="scrollFocusable() ? 0 : null"
        [attr.role]="scrollFocusable() ? 'region' : null"
        [attr.aria-label]="scrollFocusable() ? label() || null : null"
        [attr.aria-labelledby]="scrollFocusable() && !label() ? labelledby() || null : null"
        (pointerenter)="pointerIn.set(true)"
        (pointerleave)="pointerIn.set(false)"
      >
        <table
          class="naif-datagrid__table"
          [style.min-width]="minWidth() || null"
          [attr.aria-label]="label() || null"
          [attr.aria-labelledby]="labelledby() || null"
          [attr.aria-busy]="loading() ? 'true' : null"
        >
          @if (selectable()) {
            <colgroup>
              <col class="naif-datagrid__col-check" />
            </colgroup>
          }
          @for (run of runs(); track $index) {
            <colgroup>
              @for (c of run.columns; track c.key) {
                <col [style.width]="c.width ?? null" />
              }
            </colgroup>
          }
          @if (hasActions()) {
            <colgroup>
              <col class="naif-datagrid__col-action" />
            </colgroup>
          }
          <thead #head>
            @if (grouped()) {
              <tr class="naif-datagrid__groups">
                @if (selectable()) {
                  <td class="naif-datagrid__check"></td>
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
                @if (hasActions()) {
                  <td class="naif-datagrid__action"></td>
                }
              </tr>
            }
            <tr class="naif-datagrid__head">
              @if (selectable()) {
                <th scope="col" class="naif-datagrid__check">
                  <naif-checkbox
                    #all
                    [checked]="pageState() === 'all'"
                    [indeterminate]="pageState() === 'some'"
                    [aria-label]="selectAllLabel()"
                    (checkedChange)="selectPage($event)"
                  />
                </th>
              }
              @for (c of shownColumns(); track c.key) {
                <th
                  scope="col"
                  [class.naif-datagrid__start]="starts(c)"
                  [class.naif-datagrid__end]="align(c) === 'end'"
                  [class.naif-datagrid__sorted]="sortMark() && sort()?.key === c.key"
                  [class.naif-datagrid__sortable]="c.sortable"
                  [attr.aria-sort]="ariaSort(c)"
                >
                  @if (c.sortable) {
                    <button type="button" class="naif-datagrid__sort" (click)="sortBy(c)">
                      @if (align(c) === 'end') {
                        <span class="naif-datagrid__arrow" aria-hidden="true">{{ arrow(c) }}</span>
                      }
                      <span>{{ c.label }}</span>
                      @if (align(c) !== 'end') {
                        <span class="naif-datagrid__arrow" aria-hidden="true">{{ arrow(c) }}</span>
                      }
                    </button>
                  } @else if (c.labelHidden) {
                    <span class="naif-datagrid__sr">{{ c.label }}</span>
                  } @else {
                    {{ c.label }}
                  }
                </th>
              }
              @if (hasActions()) {
                <th scope="col" class="naif-datagrid__action">
                  <span class="naif-datagrid__sr">{{ actionsLabel() || text.actions }}</span>
                </th>
              }
            </tr>
          </thead>
          @for (segment of segments(); track segment.key) {
            <tbody>
              @if (segment.group; as group) {
                <tr class="naif-datagrid__group">
                  <th scope="rowgroup" [attr.colspan]="span()">
                    @if (groupTemplate(); as tpl) {
                      <ng-container
                        [ngTemplateOutlet]="tpl"
                        [ngTemplateOutletContext]="{ $implicit: group, group, rows: segment.rows }"
                      />
                    } @else {
                      <span class="naif-datagrid__group-label">{{ group.label }}</span>
                      @if (group.meta) {
                        <span class="naif-datagrid__sr">{{ ' ' }}</span>
                        <span class="naif-datagrid__group-meta">{{ group.meta }}</span>
                      }
                    }
                  </th>
                </tr>
              }
              @for (row of segment.rows; track idOf(row)) {
                @let id = idOf(row);
                @let picked = isSelected(id);
                @let tone = toneOf(row);
                <tr
                  class="naif-datagrid__row"
                  [class.naif-datagrid__row--selected]="picked"
                  [class.naif-datagrid__tone--muted]="tone === 'muted' || failed()"
                  [class.naif-datagrid__tone--accent]="tone === 'accent'"
                  [class.naif-datagrid__tone--watch]="tone === 'watch'"
                  [class.naif-datagrid__tone--critical]="tone === 'critical'"
                  [attr.data-naif-id]="id"
                  [attr.data-naif-state]="stateOf(row)"
                  [attr.tabindex]="activatable() ? (id === activeId() ? 0 : -1) : null"
                >
                  @if (selectable()) {
                    <td class="naif-datagrid__check">
                      <naif-checkbox
                        [checked]="picked"
                        [aria-label]="text.select(nameOf(row))"
                        (checkedChange)="selectRow(id, $event)"
                      />
                    </td>
                  }
                  @for (c of shownColumns(); track c.key; let first = $first) {
                    @let v = cell(row, c);
                    @if (first) {
                      <th
                        scope="row"
                        [class]="cellClass(c, v)"
                        [class.naif-datagrid__start]="starts(c)"
                      >
                        @if (c.wrap) {
                          <div class="naif-datagrid__wrapbox">
                            <ng-container
                              [ngTemplateOutlet]="content"
                              [ngTemplateOutletContext]="{
                                $implicit: row,
                                column: c,
                                view: v,
                                selected: picked,
                              }"
                            />
                          </div>
                        } @else {
                          <ng-container
                            [ngTemplateOutlet]="content"
                            [ngTemplateOutletContext]="{
                              $implicit: row,
                              column: c,
                              view: v,
                              selected: picked,
                            }"
                          />
                        }
                      </th>
                    } @else {
                      <td [class]="cellClass(c, v)" [class.naif-datagrid__start]="starts(c)">
                        @if (c.wrap) {
                          <div class="naif-datagrid__wrapbox">
                            <ng-container
                              [ngTemplateOutlet]="content"
                              [ngTemplateOutletContext]="{
                                $implicit: row,
                                column: c,
                                view: v,
                                selected: picked,
                              }"
                            />
                          </div>
                        } @else {
                          <ng-container
                            [ngTemplateOutlet]="content"
                            [ngTemplateOutletContext]="{
                              $implicit: row,
                              column: c,
                              view: v,
                              selected: picked,
                            }"
                          />
                        }
                      </td>
                    }
                  }
                  @if (hasActions()) {
                    <td
                      class="naif-datagrid__action"
                      naifDatagridActionCell
                      #slot="naifDatagridActionCell"
                    >
                      @if (rowAction(); as action) {
                        <ng-container
                          [ngTemplateOutlet]="action"
                          [ngTemplateOutletContext]="{
                            $implicit: row,
                            row,
                            id,
                            name: nameOf(row),
                            label: text.actionsFor(nameOf(row)),
                          }"
                          ngTemplateOutletInjector="outlet"
                        />
                      }
                      @if (slot.menu(); as menu) {
                        <button
                          naif-button
                          variant="ghost"
                          size="s"
                          icon="more"
                          iconOnly
                          [attr.aria-label]="text.actionsFor(nameOf(row))"
                          [naifTooltip]="text.actionsFor(nameOf(row))"
                          [naifMenuTrigger]="menu"
                        ></button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          }
        </table>
      </div>
      <naif-loading-line
        class="naif-datagrid__loading"
        [active]="loadingShown()"
        [delayed]="false"
        [label]="firstLoad() ? text.loadingLine(noun()) : text.refreshingLine"
      />
    </div>
    <span class="naif-datagrid__sr naif-datagrid__said" aria-live="polite">{{ said() }}</span>
    <div class="naif-datagrid__message" aria-live="polite">
      @switch (message()) {
        @case ('error') {
          @let p = problem()!;
          <naif-state
            state="error"
            [noun]="noun()"
            [sentence]="p.sentence ?? ''"
            [source]="p.source ?? ''"
            [errorKind]="p.errorKind ?? ''"
            [requestId]="p.requestId ?? ''"
            [retryable]="p.retryable ?? true"
            [live]="false"
            (retry)="retry.emit()"
          />
        }
        @case ('loading') {
          <naif-state
            state="loading"
            [noun]="noun()"
            [delayed]="false"
            [line]="false"
            [live]="false"
          />
        }
        @case ('empty') {
          @if (emptyTemplate(); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="emptyContext()" />
          } @else {
            <naif-state state="empty" [noun]="noun()" [live]="false" />
          }
        }
        @case ('no-match') {
          @if (emptyTemplate(); as tpl) {
            <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="emptyContext()" />
          } @else {
            <naif-state
              state="no-match"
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
    @if (hasFooter()) {
      <div class="naif-datagrid__footer">
        <div class="naif-datagrid__footer-words">
          @if (paged() && !(loading() && firstLoad())) {
            <span
              ><span class="naif-datagrid__range" dir="ltr">{{ range() }}</span
              >{{ text.rangeOf(number(count())) }}</span
            >
          }
          <ng-content select="[naifDatagridFooter]" />
          <span class="naif-datagrid__note" aria-live="polite">{{ note() }}</span>
        </div>
        @if (paged()) {
          <div class="naif-datagrid__pager" role="group" [attr.aria-label]="text.pages">
            <button
              naif-button
              variant="ghost"
              size="s"
              icon="chev-l"
              iconOnly
              [attr.aria-label]="text.previousPage"
              [naifTooltip]="text.previousPage"
              [disabledReason]="currentPage() <= 1 ? text.firstPage : ''"
              (click)="goTo(currentPage() - 1)"
            ></button>
            <span class="naif-datagrid__page"
              ><span aria-hidden="true" dir="ltr">{{ currentPage() }} / {{ pageCount() }}</span
              ><span class="naif-datagrid__sr">{{
                text.pageOf(number(currentPage()), number(pageCount()))
              }}</span></span
            >
            <button
              naif-button
              variant="ghost"
              size="s"
              icon="chev-r"
              iconOnly
              [attr.aria-label]="text.nextPage"
              [naifTooltip]="text.nextPage"
              [disabledReason]="currentPage() >= pageCount() ? text.lastPage : ''"
              (click)="goTo(currentPage() + 1)"
            ></button>
          </div>
        }
      </div>
    }
    <ng-template #content let-row let-c="column" let-v="view" let-selected="selected">
      @if (cellTemplate(c.key); as tpl) {
        <ng-container
          [ngTemplateOutlet]="tpl"
          [ngTemplateOutletContext]="{
            $implicit: row,
            row,
            value: valueOf(c, row),
            column: c,
            selected,
            tone: v.tone,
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
        <span class="naif-datagrid__empty">—</span>
      } @else {
        <!-- A number and its unit read left to right in every language (D-3). -->
        <span class="naif-datagrid__figure" [attr.dir]="v.unit ? 'ltr' : null"
          ><span class="naif-datagrid__value">{{ v.text }}</span>
          @if (v.unit) {
            <span class="naif-datagrid__unit">{{ v.unit === '%' ? '' : ' ' }}{{ v.unit }}</span>
          }
        </span>
        @if (v.over) {
          <span class="naif-datagrid__sr">{{ text.aboveThreshold(number(v.threshold!)) }}</span>
        }
      }
      @if (v.sub) {
        <span class="naif-datagrid__sub">{{ v.sub }}</span>
      }
    </ng-template>`,
  host: {
    class: 'naif-datagrid',
    '[class.naif-datagrid--frameless]': '!framed()',
    '[class.naif-datagrid--top]': "verticalAlign() === 'top'",
    '[class.naif-datagrid--activatable]': 'activatable()',
    '[attr.data-naif-density]': 'density() ?? null',
    '(click)': 'onClick($event)',
    '(contextmenu)': 'onContextMenu($event)',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocus($event, true)',
    '(focusout)': 'onFocus($event, false)',
  },
  styles: [
    `
      /* A list of data rises off the ground onto a sheet: surface-sheet,
         closed on four sides by the frame (spec §6, §12). */
      .naif-datagrid {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-datagrid--frameless {
        border: 0;
      }
      .naif-datagrid__sr {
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

      /* 1. The toolbar: search, the filter, the slots; tools at the end. */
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
      .naif-datagrid__tools {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
      }
      .naif-datagrid__note {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__tools > .naif-datagrid__note:not(:empty) {
        margin-inline-end: 8px;
      }
      .naif-datagrid__column-item:not(:has(.naif-icon)) {
        padding-inline-start: 36px;
      }

      /* 2. The selection band: the selected tone, its own line under it. */
      .naif-datagrid__band {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-bottom: 1px solid var(--nf-line-selected);
        background: var(--nf-surface-selected);
        font: var(--nf-type-body);
      }
      .naif-datagrid__count {
        margin-inline-end: 8px;
      }
      .naif-datagrid__count-n {
        font-family: var(--nf-font-mono);
        font-weight: 600;
      }
      .naif-datagrid__clear {
        margin-inline-start: auto;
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
      .naif-datagrid__table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
      }
      .naif-datagrid__table :is(th, td) {
        padding: var(--nf-grid-cell-y) 14px;
        text-align: start;
        white-space: nowrap;
      }
      .naif-datagrid__table :is(th, td):first-child {
        padding-inline-start: 16px;
      }
      .naif-datagrid__table :is(th, td):last-child {
        padding-inline-end: 16px;
      }

      /* 3. The header, on the band; its lower edge is the frame's tone. */
      .naif-datagrid__table thead :is(th, td) {
        padding-block: 9px;
        background: var(--nf-surface-band);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        vertical-align: bottom;
        color: var(--nf-text-secondary);
      }
      .naif-datagrid__head > * {
        border-bottom: 1px solid var(--nf-line-frame);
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
      .naif-datagrid__table .naif-datagrid__end {
        text-align: end;
      }
      .naif-datagrid__table .naif-datagrid__sorted {
        color: var(--nf-text-primary);
      }
      /* Sorting is a native button that fills its header cell. */
      .naif-datagrid__table thead th.naif-datagrid__sortable {
        padding: 0;
      }
      .naif-datagrid__sort {
        display: inline-flex;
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
      .naif-datagrid__end > .naif-datagrid__sort {
        justify-content: flex-end;
      }
      th:first-child > .naif-datagrid__sort {
        padding-inline-start: 16px;
      }
      th:last-child > .naif-datagrid__sort {
        padding-inline-end: 16px;
      }
      /* WCAG 2.2 target size (2.5.8, spacing): the header's select-all box is
         16 px, flush with the column after it. That column's sort button
         starts 4 px further on, so a 24 px circle round the box meets no
         other target; its words stay where they were (4 + 10 = 14). */
      .naif-datagrid__check + th > .naif-datagrid__sort {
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

      /* 4. The body: line-row under each row, none under the last — the
         frame or the footer closes it. */
      .naif-datagrid__table tbody :is(th, td) {
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-cell);
        vertical-align: middle;
      }
      .naif-datagrid--top tbody :is(th, td) {
        vertical-align: top;
      }
      .naif-datagrid__table tbody:last-of-type > tr:last-child > * {
        border-bottom: 0;
      }
      .naif-datagrid__table .naif-datagrid__start {
        border-inline-start: 1px solid var(--nf-line-row);
      }
      .naif-datagrid__table .naif-datagrid__check {
        width: 16px;
        padding-inline-end: 0;
      }
      .naif-datagrid__check .naif-checkbox__row {
        margin: -4px -8px;
      }
      .naif-datagrid__table :is(th, td).naif-datagrid__action {
        width: 28px;
        padding-block: 0;
        padding-inline: 0 12px;
        text-align: end;
      }
      /* A row action that is a plate (a 28px secondary "Apply") stands 16px
         from the frame, under the toolbar's buttons; the ghost ⋯ keeps 12. */
      .naif-datagrid__table:has(td.naif-datagrid__action .naif-button:not(.naif-button--ghost))
        :is(th, td).naif-datagrid__action {
        padding-inline-end: 16px;
      }
      .naif-datagrid__row:is(:hover, [data-naif-state~='hover']) > * {
        background: var(--nf-surface-hover);
      }
      .naif-datagrid__row--selected > *,
      .naif-datagrid__row--selected:is(:hover, [data-naif-state~='hover']) > * {
        border-bottom-color: var(--nf-line-selected);
        background: var(--nf-surface-selected);
      }
      .naif-datagrid__table .naif-datagrid__row--selected > .naif-datagrid__start {
        border-inline-start-color: var(--nf-line-selected);
      }
      /* A row that takes the focus turns the halo inward (K-14). */
      .naif-datagrid--activatable .naif-datagrid__row {
        cursor: pointer;
      }
      .naif-datagrid__row:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      /* Cells: numbers to the right, mono for names of machines, the unit
         quieter, the sub-line under the name, a quiet dash for nothing. */
      .naif-datagrid__table .naif-datagrid__mono {
        font: var(--nf-type-mono);
      }
      .naif-datagrid__table .naif-datagrid__wrap {
        white-space: normal;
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
      .naif-datagrid__unit,
      .naif-datagrid__empty {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      .naif-datagrid__empty {
        font-family: var(--nf-font-sans);
      }
      .naif-datagrid__sub {
        display: block;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__table .naif-datagrid__tone--muted {
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__table .naif-datagrid__tone--accent {
        color: var(--nf-accent);
        font-weight: 500;
      }
      .naif-datagrid__table .naif-datagrid__tone--watch {
        color: var(--nf-status-watch);
        font-weight: 500;
      }
      .naif-datagrid__table .naif-datagrid__tone--critical {
        color: var(--nf-status-critical);
        font-weight: 500;
      }
      :is(.naif-datagrid__tone--accent, .naif-datagrid__tone--watch, .naif-datagrid__tone--critical)
        .naif-datagrid__unit {
        color: inherit;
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

      /* A group of rows: its header spans the table. */
      .naif-datagrid__table .naif-datagrid__group > th {
        padding: 14px 16px 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-datagrid__group-label {
        margin-inline-end: 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-primary);
      }

      /* The loading line lies on the header's lower edge. */
      .naif-datagrid__body > .naif-datagrid__loading {
        position: absolute;
        top: var(--naif-datagrid-head, 0px);
        right: 0;
        left: 0;
        z-index: 3;
      }

      /* In place of the rows: the state component (spec §19) — loading,
         nothing, no match — or the page's own template. */
      .naif-datagrid__message {
        min-width: 0;
      }

      /* 5. The footer band: the range, the pages. */
      .naif-datagrid__footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px 24px;
        padding-block: 8px;
        padding-inline: 16px 12px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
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
      .naif-datagrid__pager .naif-icon:dir(rtl) {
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
        .naif-datagrid__band,
        .naif-datagrid__footer,
        .naif-datagrid__head > * {
          border-color: CanvasText;
        }
        .naif-datagrid__row:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        .naif-datagrid__row--selected {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-datagrid__row:is(:focus-visible, [data-naif-state~='focus']),
        .naif-datagrid__sort:focus-visible,
        .naif-datagrid__scroll:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -3px;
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
    `,
  ],
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class NaifDatagrid<T = any> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = inject(NAIF_DATAGRID_TEXT);
  private readonly numbers = new Intl.NumberFormat(this.locale);
  private readonly percents = new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 });
  private readonly collator = new Intl.Collator(this.locale, {
    numeric: true,
    sensitivity: 'base',
  });

  // ── data ──
  /** The columns, in order. */
  readonly columns = input<readonly NaifDatagridColumn<T>[]>([]);
  /** The rows: all of them on the client, the current page on the server. */
  readonly rows = input<readonly T[]>([]);
  /** A row's identity; `row.id` by default. */
  readonly trackBy = input<(row: T) => NaifDatagridId>((row) => (row as { id: NaifDatagridId }).id);
  /** A row's name, for "Select <name>" and "Actions for <name>"; the first column's words by default. */
  readonly rowName = input<((row: T) => string) | null>(null);
  /** The table's accessible name ("Virtual machines"). */
  readonly label = input('');
  /** Or the id of the heading that names it. */
  readonly labelledby = input('');
  /** What the rows are, in the plural: "Loading virtual machines…", "No virtual machines." */
  readonly noun = input('rows');

  // ── selection ──
  /** A checkbox on every row, and the band for what is chosen. */
  readonly selectable = input(false, { transform: booleanAttribute });
  /** Two-way: `[(selection)]`, the ids of the chosen rows. */
  readonly selection = model<ReadonlySet<NaifDatagridId>>(new Set());
  /** What the band offers for the selection. */
  readonly bulkActions = input<readonly NaifDatagridBulkAction[]>([]);
  /** A bulk action ran on the selected ids. */
  readonly bulkAction = output<NaifDatagridBulkEvent>();

  // ── toolbar ──
  /** A search field in the toolbar, 260px. */
  readonly searchable = input(false, { transform: booleanAttribute });
  /** Two-way: `[(search)]`, the search text. */
  readonly search = model('');
  /** The search field's name. Empty: the words' "Filter". */
  readonly searchLabel = input('');
  readonly searchPlaceholder = input('');
  /** The filter segmented of the toolbar, with counts. */
  readonly filters = input<readonly NaifDatagridFilter<T>[]>([]);
  /** Two-way: `[(filter)]`, the chosen filter's id; the first filter when null. */
  readonly filter = model<string | null>(null);
  /** The filter segmented's name. Empty: the words' "Filter by state". */
  readonly filterLabel = input('');
  /** The columns and density buttons at the toolbar's end. */
  readonly tools = input(true, { transform: booleanAttribute });
  /** Two-way: `[(hiddenColumns)]`, the keys of columns the user put away. */
  readonly hiddenColumns = model<readonly string[]>([]);
  /** Two-way: `[(density)]`; written as `data-naif-density` on the grid. Unset follows the page. */
  readonly density = model<NaifDensityMode | undefined>(undefined);

  // ── order and pages ──
  /** Two-way: `[(sort)]`. */
  readonly sort = model<NaifDatagridSort | null>(null);
  /** Two-way: `[(page)]`, from 1. */
  readonly page = model(1);
  /** Rows per page; 0 shows every row with no pages and no footer of its own. */
  readonly pageSize = input(0);
  /** On the server, how many rows there are in all. */
  readonly total = input<number | null>(null);
  /**
   * Where sorting, filtering and paging happen. `auto` hands them to the
   * server once there are more than 500 rows, and keeps them there: a
   * filtered answer of nine rows is still the server's answer. It hands them
   * over only when the page listens to `(query)`; with nobody to ask, the
   * client keeps them, and says so in development (review R-28).
   */
  readonly mode = input<NaifDatagridMode>('auto');
  private readonly asked = new Subject<NaifDatagridQuery>();
  /** On the server: what to fetch, whenever the sort, filter, search or page changes. */
  readonly query = outputFromObservable(this.asked);

  // ── look ──
  /** Something is loading: the line after the delay; the rows stay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * A read that failed or answered in part (spec §19, review R-29): with no
   * rows the error stands in their place; with rows on screen they stay,
   * grey and stale under a line with Retry now; a partial answer warns
   * above the rows that came. `(retry)` asks again.
   */
  readonly problem = input<NaifProblem | null>(null);
  /** Retry, from the error or the line above the rows. */
  readonly retry = output<void>();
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
  /** Hold the header and scroll the rows: `auto` over 20 rows. */
  readonly fixedHeader = input<boolean | 'auto'>('auto');
  /** The rows' height when the header is held; 20 rows by default. */
  readonly maxHeight = input('');
  /** The table's own minimum width; it scrolls sideways inside the sheet below it. */
  readonly minWidth = input('max-content');
  /** Cells aligned to the top (a ledger), or the middle. */
  readonly verticalAlign = input<'middle' | 'top'>('middle');
  /**
   * Whether the sorted column's head says so (text-primary, the arrow). A
   * grid whose order is what it is — a ledger, newest first — sorts without
   * marking a head the user never chose.
   */
  readonly sortMark = input(true, { transform: booleanAttribute });
  /** The sheet's own frame; false when the grid lies in another sheet or a layer. */
  readonly framed = input(true, { transform: booleanAttribute });
  /** A row's tone, over all its cells: `muted` for stale data. */
  readonly rowTone = input<((row: T) => NaifDatagridTone | null | undefined) | null>(null);
  /** A row's documented state, `hover` or `focus`, written as `data-naif-state`. */
  readonly rowState = input<((row: T) => string | null | undefined) | null>(null);
  /** Rows that are cut into groups, each under a header row spanning the table. */
  readonly groupBy = input<((row: T) => NaifDatagridGroup | null | undefined) | null>(null);
  /** The hidden header of the actions column. Empty: the words' "Actions". */
  readonly actionsLabel = input('');
  /** Rows take the focus (↑ ↓ Home End), Enter or a click activates, Space selects. */
  readonly activatable = input(false, { transform: booleanAttribute });
  /** A row was activated. */
  readonly rowActivate = output<T>();

  // ── templates ──
  private readonly cellTemplates = contentChildren(NaifDatagridCell);
  protected readonly emptyTemplate = computed(() => this.emptySlot()?.template ?? null);
  private readonly emptySlot = contentChild(NaifDatagridEmpty);
  private readonly actionSlot = contentChild(NaifDatagridRowAction);
  private readonly groupSlot = contentChild(NaifDatagridGroupHeader);
  private readonly toolbarSlot = contentChild(NaifDatagridToolbar);
  private readonly toolbarEndSlot = contentChild(NaifDatagridToolbarEnd);
  private readonly footerSlot = contentChild(NaifDatagridFooter);
  protected readonly rowAction = computed(() => this.actionSlot()?.template ?? null);
  protected readonly groupTemplate = computed(() => this.groupSlot()?.template ?? null);
  private readonly cellMap = computed(() => {
    const map = new Map<string, TemplateRef<unknown>>();
    for (const c of this.cellTemplates()) map.set(c.key(), c.template);
    return map;
  });

  private readonly scrollEl = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly actionCells = viewChildren(NaifDatagridActionCell);
  private readonly headEl = viewChild<ElementRef<HTMLElement>>('head');
  private readonly allBox = viewChild<NaifCheckbox, ElementRef<HTMLElement>>('all', {
    read: ElementRef,
  });

  // ── state ──
  /** The pointer is over the table. */
  protected readonly pointerIn = signal(false);
  /** The focus is in the rows. */
  private readonly focusIn = signal(false);
  /** The user is working in the rows: a live update does not reorder them. */
  private readonly holding = computed(() => this.pointerIn() || this.focusIn());
  /** The row that holds the tab stop, when rows take the focus. */
  protected readonly activeId = signal<NaifDatagridId | null>(null);
  /** The page's density, read from the nearest `data-naif-density` above the grid. */
  private readonly inheritedCompact = signal(false);

  /**
   * On the server: the grid shows what it is given and asks for the rest.
   * In `auto` the first time the data runs past the limit decides it for
   * good (UIStruct e2ea5b5: a mode that turns back by itself stops asking).
   */
  private readonly big = computed(
    () =>
      this.rows().length > NAIF_DATAGRID_CLIENT_LIMIT ||
      (this.total() ?? 0) > NAIF_DATAGRID_CLIENT_LIMIT,
  );
  private readonly server = linkedSignal<{ mode: NaifDatagridMode; big: boolean }, boolean>({
    source: () => ({ mode: this.mode(), big: this.big() }),
    computation: (src, prev) =>
      src.mode !== 'auto'
        ? src.mode === 'server'
        : (src.big && this.asked.observed) || (prev?.source.mode === 'auto' && prev.value),
  });
  /** @internal */
  readonly serverSide = this.server.asReadonly();

  protected readonly shownColumns = computed(() => {
    const hidden = new Set(this.hiddenColumns());
    return this.columns().filter((c) => !hidden.has(c.key));
  });
  /** The columns the user may put away: all but the first, unless a column says otherwise. */
  protected readonly hideable = computed(() =>
    this.columns().filter((c, i) => c.hideable ?? i > 0),
  );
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
  /** The first column of each group, and every `separated` column, carry a line on their left. */
  private readonly startKeys = computed(() => {
    const keys = new Set<string>();
    for (const run of this.runs()) if (run.group) keys.add(run.columns[0].key);
    for (const c of this.shownColumns()) if (c.separated) keys.add(c.key);
    return keys;
  });
  protected readonly hasActions = computed(() => !!this.rowAction());
  protected readonly span = computed(
    () => this.shownColumns().length + (this.selectable() ? 1 : 0) + (this.hasActions() ? 1 : 0),
  );

  protected readonly activeFilter = computed(() => {
    const filters = this.filters();
    const id = this.filter();
    return filters.some((f) => f.id === id) ? id : (filters[0]?.id ?? null);
  });
  private readonly chosenFilter = computed(() =>
    this.filters().find((f) => f.id === this.activeFilter()),
  );
  /** The chosen filter's words, unless it is the first, which filters nothing. */
  protected readonly filterName = computed(() => {
    const f = this.chosenFilter();
    return f && f !== this.filters()[0] ? f.label : null;
  });
  protected readonly filterOptions = computed<NaifSegmentedOption[]>(() => {
    const rows = this.rows();
    const client = !this.serverSide();
    return this.filters().map((f) => ({
      value: f.id,
      label: f.label,
      count:
        f.count ??
        (client ? (f.predicate ? rows.filter(f.predicate).length : rows.length) : undefined),
      tone: f.tone,
    }));
  });

  /** The client's rows after the filter and the search. */
  private readonly matched = computed(() => {
    const rows = this.rows();
    if (this.serverSide()) return rows;
    const predicate = this.chosenFilter()?.predicate;
    const words = this.search().trim().toLocaleLowerCase(this.locale);
    if (!predicate && !words) return rows;
    return rows.filter(
      (row) => (!predicate || predicate(row)) && (!words || this.searchText(row).includes(words)),
    );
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
      rows: this.matched(),
      sort: this.serverSide() ? null : this.sort(),
      key: `${this.activeFilter()}\u0000${this.search()}\u0000${this.serverSide()}`,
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
      return naifDatagridKeepOrder(prev.value, src.rows, (row) => this.idOf(row));
    },
  });

  protected readonly paged = computed(() => this.pageSize() > 0);
  /** How many rows there are in all, after the filter: the footer's "of 214". */
  protected readonly count = computed(() =>
    this.serverSide() ? (this.total() ?? this.rows().length) : this.ordered().length,
  );
  protected readonly pageCount = computed(() =>
    this.paged() ? Math.max(1, Math.ceil(this.count() / this.pageSize())) : 1,
  );
  protected readonly currentPage = computed(() =>
    Math.min(Math.max(1, Math.floor(this.page()) || 1), this.pageCount()),
  );
  /** The rows on screen. */
  readonly shownRows = computed<readonly T[]>(() => {
    const rows = this.ordered();
    if (this.serverSide() || !this.paged()) return rows;
    const start = (this.currentPage() - 1) * this.pageSize();
    return rows.slice(start, start + this.pageSize());
  });
  protected readonly range = computed(() => {
    const shown = this.shownRows().length;
    if (!shown) return this.number(0);
    const first = this.paged() ? (this.currentPage() - 1) * this.pageSize() + 1 : 1;
    return `${this.number(first)}–${this.number(first + shown - 1)}`;
  });
  protected readonly segments = computed<NaifDatagridSegment<T>[]>(() =>
    naifDatagridSegments(this.shownRows(), this.groupBy()),
  );
  protected readonly fixed = computed(() => {
    const fixed = this.fixedHeader();
    // A height given is a height to scroll in, however few the rows.
    return fixed === 'auto'
      ? this.shownRows().length > FIXED_HEADER_ROWS || !!this.maxHeight()
      : fixed;
  });

  // ── selection ──
  protected readonly selectedCount = computed(() => this.selection().size);
  /** "2 selected", with the count apart for its mono weight. */
  protected readonly selectedWords = computed(() => {
    const n = this.number(this.selectedCount());
    const said = this.text.selected(n);
    const at = said.indexOf(n);
    if (at < 0) return [{ text: said, n: false }];
    return [
      { text: said.slice(0, at), n: false },
      { text: n, n: true },
      { text: said.slice(at + n.length), n: false },
    ].filter((part) => part.text);
  });
  /** The shown page against the selection: all of it, some, or none. */
  protected readonly pageState = computed<'all' | 'some' | 'none'>(() => {
    const ids = this.shownRows().map((r) => this.idOf(r));
    const picked = this.selection();
    const n = ids.filter((id) => picked.has(id)).length;
    return n === 0 ? 'none' : n === ids.length ? 'all' : 'some';
  });
  protected readonly selectAllLabel = computed(() =>
    this.paged() && this.pageCount() > 1
      ? this.text.selectAllOnPage(this.noun())
      : this.text.selectAll(this.noun()),
  );

  // ── loading and the words in place of rows ──
  protected readonly loadingShown = naifDelayed(() => this.loading());
  /** Nothing has come yet: the first load. */
  protected readonly firstLoad = computed(() => this.rows().length === 0);
  /**
   * What a screen reader is told when the order, the match or the page
   * changes and settles (WCAG 4.1.3; UIStruct cac79b6). Nothing matching is
   * said by the state in the rows' place.
   */
  protected readonly said = signal('');
  protected readonly note = computed(() =>
    this.loadingShown() && !this.firstLoad() ? this.text.refreshing : '',
  );
  protected readonly message = computed<'loading' | 'error' | NaifDatagridEmptyReason | null>(
    () => {
      if (this.shownRows().length) return null;
      if (this.problem()?.kind === 'error' && !this.rows().length && !this.loading())
        return 'error';
      // Rows the client's filter hides: no match, refresh or not (§6).
      if (!this.serverSide() && this.rows().length) return 'no-match';
      if (this.loading()) return this.loadingShown() ? 'loading' : null;
      const searching = !!this.search().trim() || this.filterName() !== null;
      return searching ? 'no-match' : 'empty';
    },
  );
  protected readonly emptyContext = computed<NaifDatagridEmptyContext>(() => {
    const reason = this.message() === 'no-match' ? 'no-match' : 'empty';
    return {
      $implicit: reason,
      reason,
      search: this.search(),
      filter: this.filterName(),
      clear: () => this.clearFilters(),
    };
  });

  // ── layout ──
  protected readonly hasToolbar = computed(
    () =>
      this.searchable() ||
      this.filters().length > 0 ||
      !!this.toolbarSlot() ||
      !!this.toolbarEndSlot(),
  );
  protected readonly hasFooter = computed(() => this.paged() || !!this.footerSlot());
  protected readonly compact = computed(() => {
    const own = this.density();
    return own ? own === 'compact' : this.inheritedCompact();
  });
  /**
   * The scroll area is a named region that takes the focus, so the keyboard
   * can scroll it: whenever the columns run past the sheet sideways — even
   * with focusable things inside, for the columns out of sight may hold
   * none — and when the rows run past it downwards with nothing inside that
   * takes the focus.
   */
  protected readonly scrollFocusable = computed(
    () =>
      this.overflowingX() ||
      (this.overflowing() &&
        !this.selectable() &&
        !this.hasActions() &&
        !this.activatable() &&
        !this.columns().some((c) => c.sortable)),
  );
  /** The rows run past the sheet, sideways or down. */
  private readonly overflowing = signal(false);
  /** The columns run past the sheet sideways. */
  private readonly overflowingX = signal(false);

  /**
   * Each row's identity: its `trackBy` id; a row with none, or with one an
   * earlier row took, gets a key of its own, held by its object — rows never
   * merge (UIStruct 93ed0cc: a set holds `undefined` once, so selecting one
   * row selected every row without an id).
   */
  private readonly identity = computed(() => {
    const by = this.trackBy();
    const ids = new Map<T, NaifDatagridId>();
    const taken = new Set<NaifDatagridId>();
    let missing = 0;
    const repeated: NaifDatagridId[] = [];
    for (const row of this.rows()) {
      let id: NaifDatagridId | null | undefined = by(row);
      const none = id === null || id === undefined || (typeof id === 'number' && Number.isNaN(id));
      if (none) missing++;
      else if (taken.has(id!)) repeated.push(id!);
      if (none || taken.has(id!)) id = this.ownKey(row, ids.size);
      taken.add(id!);
      ids.set(row, id!);
    }
    return { ids, missing, repeated };
  });
  private readonly ownKeys = new WeakMap<object, string>();
  private ownNext = 0;
  /** A key for a row with no id of its own: the same for the same object across updates. */
  private ownKey(row: T, at: number): string {
    if (row === null || typeof row !== 'object') return `naif-row-at-${at}`;
    let key = this.ownKeys.get(row);
    if (!key) this.ownKeys.set(row, (key = `naif-row-${++this.ownNext}`));
    return key;
  }

  /**
   * Each row's cells, worked out once per row object, column list and rows
   * array: a new array is a new reading, even of objects changed in place.
   */
  private cache = new WeakMap<object, Map<string, CellView>>();
  private cacheColumns: readonly NaifDatagridColumn<T>[] | null = null;
  private cacheRows: readonly T[] | null = null;
  private lastQuery = '';

  constructor() {
    // On the server, one (query) whenever what is asked changes — and once at the start.
    effect(() => {
      if (!this.serverSide()) {
        this.lastQuery = '';
        return;
      }
      const q: NaifDatagridQuery = {
        sort: this.sort(),
        filter: this.activeFilter(),
        search: this.search(),
        // Once the total is known a page past the end is asked as the last one.
        page:
          this.total() === null ? Math.max(1, Math.floor(this.page()) || 1) : this.currentPage(),
        pageSize: this.pageSize(),
      };
      const key = JSON.stringify(q);
      if (key === this.lastQuery) return;
      this.lastQuery = key;
      untracked(() => this.asked.next(q));
    });

    // Say the new order, the match and the page once they settle: a search
    // is said once, not at every key; on the server, once the answer came.
    let sayTimer: ReturnType<typeof setTimeout> | null = null;
    let last: { sort: string; match: string; page: number } | null = null;
    const changed = new Set<'sort' | 'match' | 'page'>();
    effect(() => {
      const now = {
        sort: JSON.stringify(this.sort()),
        match: `${this.activeFilter()}\u0000${this.search().trim()}`,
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
    inject(DestroyRef).onDestroy(() => {
      if (sayTimer !== null) clearTimeout(sayTimer);
    });

    // On the server a page that no longer exists (its last row was deleted)
    // becomes the last one that does: `[(page)]` says where the grid is.
    effect(() => {
      if (!this.serverSide() || this.total() === null || !this.paged()) return;
      const page = this.page();
      const last = this.currentPage();
      if (page !== last) untracked(() => this.page.set(last));
    });

    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const { missing, repeated } = this.identity();
        if (missing)
          naifWarn(
            'naif-datagrid',
            `${missing} rows have no id; each is kept apart by its object. ` +
              'Give the rows an id or [trackBy], or the selection cannot follow them.',
            'no-id',
          );
        if (repeated.length)
          naifWarn(
            'naif-datagrid',
            'Row ids must be unique; each repeat is kept apart by its object: ' +
              repeated.slice(0, 5).join(', '),
            'repeated',
          );
      });

    // Past the limit with nobody to ask, or a server page longer than a
    // page: the grid does what it can, and says what it could not.
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const n = this.rows().length;
        if (this.mode() === 'auto' && this.big() && !this.serverSide())
          naifWarn(
            'naif-datagrid',
            `${n} rows, and nobody listens to (query): sorting, filtering, searching and ` +
              'paging stay on the client. Listen to (query) to hand them to the server, or ' +
              'set mode="client" to keep them here.',
            'unasked',
          );
        const size = this.pageSize();
        if (this.serverSide() && size > 0 && n > size)
          naifWarn(
            'naif-datagrid',
            `On the server a page of ${size} came with ${n} rows; the grid shows the rows it ` +
              'is given. Answer (query) with the page it asks for.',
            'long-page',
          );
      });

    // The line lies under the header band, wherever its lower edge is; a
    // held second header row stands under the group row.
    const view = this.host.ownerDocument.defaultView;
    let observer: ResizeObserver | null = null;
    afterNextRender(() => {
      const parent = this.host.parentElement?.closest('[data-naif-density]');
      this.inheritedCompact.set(parent?.getAttribute('data-naif-density') === 'compact');
      const head = this.headEl()?.nativeElement;
      const scroll = this.scrollEl()?.nativeElement;
      if (!head || !scroll || !view || typeof view.ResizeObserver !== 'function') return;
      const measure = () => {
        const groups = head.querySelector<HTMLElement>('.naif-datagrid__groups');
        this.host.style.setProperty('--naif-datagrid-head', `${head.offsetHeight}px`);
        // Rounded down: the held header row overlaps the group row by a hair
        // rather than leaving one for the rows to show through.
        const under = Math.floor(groups?.getBoundingClientRect().height ?? 0);
        this.host.style.setProperty('--naif-datagrid-groups', `${under}px`);
        const sideways = scroll.scrollWidth > scroll.clientWidth;
        this.overflowingX.set(sideways);
        this.overflowing.set(sideways || scroll.scrollHeight > scroll.clientHeight);
      };
      observer = new view.ResizeObserver(measure);
      observer.observe(head);
      observer.observe(scroll);
      const table = scroll.querySelector('table');
      if (table) observer.observe(table);
      measure();
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());

    // Rows take the focus: one tab stop, on the first shown row until another
    // is chosen. A live update that deletes the focused row hands the focus
    // to the row now in its place, never to <body> (review R-22).
    const injector = inject(Injector);
    let lastIds: NaifDatagridId[] = [];
    effect(() => {
      if (!this.activatable()) return;
      const ids = this.shownRows().map((r) => this.idOf(r));
      const active = untracked(() => this.activeId());
      const was = active === null ? -1 : lastIds.indexOf(active);
      lastIds = ids;
      if (active !== null && ids.includes(active)) return;
      const next = ids.length ? ids[Math.min(Math.max(was, 0), ids.length - 1)] : null;
      const doc = this.host.ownerDocument;
      const focused = doc.activeElement;
      const held =
        active !== null &&
        focused instanceof Element &&
        !!this.rowOf(focused) &&
        focused.isConnected;
      this.activeId.set(next);
      if (held && next !== null)
        afterNextRender(
          () => {
            const now = doc.activeElement;
            if (now && now !== doc.body && now.isConnected) return;
            this.rowEl(next)?.focus();
          },
          { injector },
        );
    });
  }

  // ── template helpers ──
  protected toneOf(row: T): NaifDatagridTone | null {
    return this.rowTone()?.(row) ?? null;
  }
  protected stateOf(row: T): string | null {
    return this.rowState()?.(row) || null;
  }
  protected idOf(row: T): NaifDatagridId {
    return this.identity().ids.get(row) ?? this.trackBy()(row);
  }
  protected isSelected(id: NaifDatagridId): boolean {
    return this.selection().has(id);
  }
  protected number(n: number): string {
    return this.numbers.format(n);
  }
  protected align(c: NaifDatagridColumn<T>): 'start' | 'end' {
    return c.align ?? (c.numeric ? 'end' : 'start');
  }
  protected starts(c: NaifDatagridColumn<T>): boolean {
    return this.startKeys().has(c.key);
  }
  protected isShown(c: NaifDatagridColumn<T>): boolean {
    return !this.hiddenColumns().includes(c.key);
  }
  protected cellTemplate(key: string): TemplateRef<unknown> | null {
    return this.cellMap().get(key) ?? null;
  }
  protected valueOf(c: NaifDatagridColumn<T>, row: T): unknown {
    return naifDatagridValueOf(c, row);
  }
  protected ariaSort(c: NaifDatagridColumn<T>): string | null {
    const sort = this.sort();
    // The order is said for the column it follows, sortable by the user or
    // not: a ledger is newest first by its time (K-18).
    if (sort?.key !== c.key) return null;
    return sort.dir === 'asc' ? 'ascending' : 'descending';
  }
  protected arrow(c: NaifDatagridColumn<T>): string {
    const sort = this.sort();
    if (!this.sortMark()) return '';
    return sort?.key === c.key ? (sort.dir === 'asc' ? '↑' : '↓') : '';
  }

  /** The row's name: `rowName`, else the first column's words. */
  protected nameOf(row: T): string {
    const named = this.rowName();
    const first = this.columns()[0];
    const name = named ? named(row) : first ? (this.cell(row, first).text ?? '') : '';
    // A row with no name is named by its place: "Select row 2" (§6).
    return name.trim() || this.text.rowAt(this.number((this.places().get(row) ?? 0) + 1));
  }
  /** Each row's place in the whole order, from 0, for a row with no name. */
  private readonly places = computed(() => new Map(this.ordered().map((r, i) => [r, i])));

  private searchText(row: T): string {
    const words: string[] = [];
    for (const c of this.columns()) {
      const v = this.cell(row, c);
      if (v.text) words.push(v.text);
      if (v.sub) words.push(v.sub);
    }
    return words.join('\u0000').toLocaleLowerCase(this.locale);
  }

  protected cellClass(c: NaifDatagridColumn<T>, v: CellView): string {
    let cls = '';
    if (this.align(c) === 'end') cls += ' naif-datagrid__end';
    if (c.mono) cls += ' naif-datagrid__mono';
    if (c.strong) cls += ' naif-datagrid__strong';
    if (c.wrap) cls += ' naif-datagrid__wrap';
    // A stale cell is never past its threshold: no breach colour (§9).
    if (v.tone && !this.failed()) cls += ` naif-datagrid__tone--${v.tone}`;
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
    } else if (naifIsEmpty(raw)) text = null;
    else if (c.meter && num !== null) text = this.percents.format(num);
    else if (num !== null) text = this.numbers.format(num);
    else text = String(raw);
    const over = threshold !== null && num !== null && num > threshold;
    const meter = c.meter && num !== null ? num : null;
    return {
      text,
      unit: text === null ? null : unit,
      sub: c.sub?.(row) || null,
      tone: c.tone?.(row) ?? (over ? 'watch' : null),
      meter,
      threshold,
      over: over && meter === null,
    };
  }

  // ── actions ──
  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected setFilter(id: string | null): void {
    this.filter.set(id);
    this.page.set(1);
  }

  /** Back to every row: no search, the first filter. */
  clearFilters(): void {
    this.search.set('');
    this.filter.set(this.filters()[0]?.id ?? null);
    this.page.set(1);
  }

  protected sortBy(c: NaifDatagridColumn<T>): void {
    const sort = this.sort();
    this.sort.set({ key: c.key, dir: sort?.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' });
  }

  protected goTo(page: number): void {
    const next = Math.min(Math.max(1, page), this.pageCount());
    if (next !== this.currentPage()) this.page.set(next);
  }

  protected selectRow(id: NaifDatagridId, on: boolean): void {
    const next = new Set(this.selection());
    if (on) next.add(id);
    else next.delete(id);
    this.selection.set(next);
  }

  /** The header box: the shown page, all or none. */
  protected selectPage(on: boolean): void {
    const next = new Set(this.selection());
    for (const row of this.shownRows()) {
      const id = this.idOf(row);
      if (on) next.add(id);
      else next.delete(id);
    }
    this.selection.set(next);
  }

  /** Clear the selection; the focus, which was on the band's button, goes to the header box. */
  clearSelection(): void {
    this.selection.set(new Set());
    const box = this.allBox()?.nativeElement.querySelector('input');
    box?.focus({ preventScroll: true });
  }

  protected runBulk(a: NaifDatagridBulkAction): void {
    if (a.disabledReason) return;
    this.bulkAction.emit({ id: a.id, ids: [...this.selection()] });
  }

  protected toggleColumn(key: string): void {
    const hidden = this.hiddenColumns();
    this.hiddenColumns.set(
      hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key],
    );
  }

  protected toggleDensity(): void {
    this.density.set(this.compact() ? 'comfortable' : 'compact');
  }

  // ── rows that take the focus ──
  private rowOf(target: EventTarget | null): HTMLTableRowElement | null {
    if (!(target instanceof Element)) return null;
    const tr = target.closest<HTMLTableRowElement>('tr.naif-datagrid__row');
    return tr && this.host.contains(tr) ? tr : null;
  }

  private rowById(id: string | null): T | undefined {
    if (id === null) return undefined;
    return this.shownRows().find((r) => String(this.idOf(r)) === id);
  }

  /** The words for what changed: the order, how many match (else the page). */
  private announcement(changed: ReadonlySet<'sort' | 'match' | 'page'>): string {
    const t = this.text;
    const parts: string[] = [];
    if (changed.has('sort')) {
      const sort = this.sort();
      const column = sort ? this.columns().find((c) => c.key === sort.key) : undefined;
      parts.push(sort ? t.sortedBy(column?.label ?? sort.key, sort.dir) : t.unsorted);
    }
    if (changed.has('match')) {
      const count = this.count();
      const all = this.serverSide() ? (this.total() ?? this.rows().length) : this.rows().length;
      if (count > 0) parts.push(t.matching(this.number(count), this.number(all), this.noun()));
    } else if (changed.has('page') && this.paged()) {
      parts.push(`${t.pageOf(this.number(this.currentPage()), this.number(this.pageCount()))}.`);
    }
    return parts.join(' ');
  }

  /** A shown row's element, by id. */
  private rowEl(id: NaifDatagridId): HTMLElement | null {
    return (
      [...this.host.querySelectorAll<HTMLElement>('tr.naif-datagrid__row')].find(
        (tr) => tr.getAttribute('data-naif-id') === String(id),
      ) ?? null
    );
  }

  protected onFocus(event: FocusEvent, entering: boolean): void {
    const body = (el: EventTarget | null) =>
      el instanceof Element && !!el.closest('tbody') && this.host.contains(el);
    if (entering) {
      if (body(event.target)) this.focusIn.set(true);
      const tr = this.rowOf(event.target);
      const row = tr && this.activatable() ? this.rowById(tr.getAttribute('data-naif-id')) : null;
      if (row !== null && row !== undefined) this.activeId.set(this.idOf(row));
    } else if (!body(event.relatedTarget)) {
      this.focusIn.set(false);
    }
  }

  protected onClick(event: MouseEvent): void {
    if (!this.activatable()) return;
    const tr = this.rowOf(event.target);
    if (!tr) return;
    // A press on a control in the row is the control's.
    const target = event.target as Element;
    if (target.closest('button, a, input, label, select, textarea, [role="menu"]')) return;
    const row = this.rowById(tr.getAttribute('data-naif-id'));
    if (row !== undefined) this.rowActivate.emit(row);
  }

  /** A row's menu and the ⋯ that opens it, if the row has one. */
  private rowMenuOf(tr: Element): { menu: NaifMenu; opener: HTMLElement } | null {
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
    if (!found) return;
    event.preventDefault();
    found.menu.openAt(found.opener, { x: event.clientX, y: event.clientY });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.activatable()) return;
    const tr = this.rowOf(event.target);
    // Keys on a control inside the row are the control's.
    if (!tr || event.target !== tr) return;
    // Shift+F10 or the Menu key on the row: its ⋯ menu, beside the ⋯.
    if (naifMenuKey(event)) {
      const found = this.rowMenuOf(tr);
      if (!found) return;
      event.preventDefault();
      found.menu.open(found.opener, 'first');
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = [...this.host.querySelectorAll<HTMLTableRowElement>('tr.naif-datagrid__row')];
    const at = rows.indexOf(tr);
    const row = this.rowById(tr.getAttribute('data-naif-id'));
    let to = -1;
    switch (event.key) {
      case 'ArrowDown':
        to = Math.min(at + 1, rows.length - 1);
        break;
      case 'ArrowUp':
        to = Math.max(at - 1, 0);
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = rows.length - 1;
        break;
      case 'Enter':
        if (row !== undefined) this.rowActivate.emit(row);
        event.preventDefault();
        return;
      case ' ':
        if (row !== undefined && this.selectable()) {
          const id = this.idOf(row);
          this.selectRow(id, !this.isSelected(id));
        }
        event.preventDefault();
        return;
      default:
        return;
    }
    event.preventDefault();
    rows[to]?.focus();
  }

  /**
   * The grid's own scroll element, for a page that restores or reads it.
   * @internal
   */
  get scrollElement(): HTMLElement | undefined {
    return this.scrollEl()?.nativeElement;
  }
}
