import { DestroyRef, Directive, ElementRef, TemplateRef, inject, signal } from '@angular/core';
import { NaifDropdown } from '@akcelik/naif/dropdown';
import { NaifDatagridGroup, NaifDatagridSection } from './datagrid-model';

/** Why the grid has no rows to show. */
export type NaifDatagridEmptyReason = 'empty' | 'no-match';

/** What an empty-state template is given. */
export interface NaifDatagridEmptyContext {
  /** `empty`: nothing at all; `no-match`: the search or the filter left nothing. */
  $implicit: NaifDatagridEmptyReason;
  reason: NaifDatagridEmptyReason;
  /** The search text. */
  search: string;
  /** The chosen filter's label, unless it is the first (All). */
  filter: string | null;
  /** Clears the search and the filter. */
  clear: () => void;
}

/**
 * What the grid says when it has no rows (spec §19), in place of its own
 * state component — usually a `naif-empty-state` of the page's, with its glyph,
 * its sentence and its buttons, or another state (an error, a 403):
 *
 *   <ng-template naifDatagridEmpty let-reason let-search="search" let-filter="filter" let-clear="clear">
 *     @if (reason === 'empty') {
 *       <naif-empty-state variant="empty" noun="virtual machines" icon="vm" description="…">
 *         <button naif-button variant="primary" icon="plus">Create VM</button>
 *       </naif-empty-state>
 *     } @else {
 *       <naif-empty-state variant="no-match" noun="VMs" [query]="search" [filter]="filter" (clear)="clear()" />
 *     }
 *   </ng-template>
 *
 * Without one, the grid's own: "No virtual machines yet" in the dashed glyph
 * box, or "No virtual machines match “zzz” in Running." with a quiet Clear
 * filter. The template stands in the rows' place, under the head; the grid's
 * message there is a polite live region (give its `naif-empty-state` `[live]="false"`).
 */
@Directive({ selector: 'ng-template[naifDatagridEmpty]' })
export class NaifDatagridEmpty {
  /** @internal */
  readonly template = inject<TemplateRef<NaifDatagridEmptyContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridEmptyContext {
    return true;
  }
}

/** What a row action template is given. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridRowActionContext<T = any> {
  $implicit: T;
  row: T;
  /** The row's identity: its `rowId` value, or the row itself. */
  id: unknown;
  /** The row's name ("SQL-PRD-01"), unique among the rows by default (the grid's `rowName`). */
  name: string;
  /** "Actions for SQL-PRD-01": the name the ⋯ button carries. */
  label: string;
}

/**
 * The row's action, in its last column (spec §12). Put a `naif-menu` in it
 * with `naifDatagridRowMenu` and the grid draws the 28 px flat ⋯ that opens
 * it, named "Actions for <name>":
 *
 *   <ng-template naifDatagridRowAction let-vm>
 *     <naif-dropdown naifDatagridRowMenu [title]="'VM · ' + vm.name">
 *       <button naifDropdownItem icon="console" (click)="open(vm)">Open console</button>
 *     </naif-dropdown>
 *   </ng-template>
 *
 * Anything else is drawn as written, right-aligned — a 28 px secondary
 * "Apply" in a state comparison.
 */
@Directive({ selector: 'ng-template[naifDatagridRowAction]' })
export class NaifDatagridRowAction {
  /** @internal */
  readonly template = inject<TemplateRef<NaifDatagridRowActionContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridRowActionContext {
    return true;
  }
}

/** What a section header template is given. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridSectionContext<T = any> {
  $implicit: NaifDatagridSection;
  section: NaifDatagridSection;
  /** The section's rows on this page. */
  rows: T[];
}

/**
 * The words of a section header row (`sections`), in place of the grid's
 * title and description:
 *
 *   <ng-template naifDatagridSection let-day> {{ day.title }} … </ng-template>
 */
@Directive({ selector: 'ng-template[naifDatagridSection]' })
export class NaifDatagridSectionHeader {
  /** @internal */
  readonly template = inject<TemplateRef<NaifDatagridSectionContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridSectionContext {
    return true;
  }
}

/** A group header as the grid draws it: the value, its words, the count, folded or not. */
export interface NaifDatagridGroupView {
  key: unknown;
  label: string;
  count: number;
  collapsed: boolean;
  status?: NaifDatagridGroup['status'];
  note?: string;
}

/** What a group header template is given (UIStruct's `strctGroupHeader` context). */
export interface NaifGroupHeaderContext {
  $implicit: NaifDatagridGroupView;
  group: NaifDatagridGroupView;
  count: number;
}

/**
 * A group header row of the page's own (UIStruct `strctGroupHeader`,
 * `grouping`). The button that folds it, its `aria-expanded` and its keys
 * stay the grid's; the template draws what is inside:
 *
 *   <ng-template naifGroupHeader let-group let-count="count">
 *     {{ group.label }} · {{ count }}
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[naifGroupHeader]' })
export class NaifGroupHeaderDef {
  /** @internal */
  readonly template = inject<TemplateRef<NaifGroupHeaderContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifGroupHeaderContext {
    return true;
  }
}

/** What a row detail template is given (UIStruct `strctRowDetail`): the row. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifRowDetailContext<T = any> {
  $implicit: T;
  row: T;
}

/**
 * A row's detail (UIStruct `strctRowDetail`): under the row when the grid is
 * `expandable`, or in the side pane when it has a `pane`.
 *
 *   <ng-template naifRowDetail let-row> … {{ row.name }} … </ng-template>
 */
@Directive({ selector: '[naifRowDetail]' })
export class NaifRowDetailDef {
  /** @internal */
  readonly template = inject<TemplateRef<NaifRowDetailContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifRowDetailContext {
    return true;
  }
}

/** The pane header's own title, instead of the first column's value (UIStruct `strctDetailPaneTitle`). */
@Directive({ selector: '[naifDetailPaneTitle]' })
export class NaifDetailPaneTitle {}

/** What the row is, beside its title: status, category (UIStruct `strctDetailPaneMeta`). */
@Directive({ selector: '[naifDetailPaneMeta]' })
export class NaifDetailPaneMeta {}

/** Controls at the pane header's end; the close button stays the grid's (UIStruct `strctDetailPaneActions`). */
@Directive({ selector: '[naifDetailPaneActions]' })
export class NaifDetailPaneActions {}

/**
 * The cell of a row's action. The grid puts it on the last cell; a
 * `naifDatagridRowMenu` written in the row action template finds it and
 * gives it its menu, and the cell draws the ⋯ that opens it.
 */
@Directive({ selector: '[naifDatagridActionCell]', exportAs: 'naifDatagridActionCell' })
export class NaifDatagridActionCell {
  /**
   * The menu written in this row's action template, if any.
   * @internal
   */
  readonly menu = signal<NaifDropdown | null>(null);
  /**
   * The cell, where its ⋯ is: the right button on the row opens its menu.
   * @internal
   */
  readonly cell = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

/**
 * Marks a `naif-menu` in a row action template as the row's menu: the grid
 * draws the ⋯ flat button for it, `aria-label="Actions for <name>"`.
 */
@Directive({ selector: 'naif-dropdown[naifDatagridRowMenu]' })
export class NaifDatagridRowMenu {
  constructor() {
    const cell = inject(NaifDatagridActionCell, { optional: true });
    const menu = inject(NaifDropdown);
    cell?.menu.set(menu);
    inject(DestroyRef).onDestroy(() => {
      if (cell?.menu() === menu) cell.menu.set(null);
    });
  }
}

/**
 * The toolbar's own content (UIStruct `strctDatagridActionBar`): buttons
 * and fields at its start, after the quick filter and the scopes. Buttons
 * that act on the selection go here too.
 */
@Directive({ selector: '[naifDatagridActionBar]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridActionBar {}

/**
 * A quiet note in the toolbar, before its buttons (UIStruct
 * `strctDatagridActionBarCaption`): a read-only grid's "Updated every 30 s".
 */
@Directive({
  selector: '[naifDatagridActionBarCaption]',
  host: { class: 'naif-datagrid__slot naif-datagrid__caption-note' },
})
export class NaifDatagridActionBarCaption {}

/** Buttons at the end of the toolbar, before the column chooser and refresh. */
@Directive({ selector: '[naifDatagridToolbarEnd]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridToolbarEnd {}

/** Words in the footer band, after the range ("tick on each bar = 70% guardrail"). */
@Directive({ selector: '[naifDatagridFooter]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridFooter {}
