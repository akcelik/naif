import {
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { NaifMenu } from '@akcelik/naif/menu';
import {
  NaifDatagridColumn,
  NaifDatagridGroup,
  NaifDatagridId,
  NaifDatagridTone,
} from './datagrid-model';

/** What a cell template is given. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridCellContext<T = any> {
  /** The row. */
  $implicit: T;
  row: T;
  /** The column's value for the row (its accessor, or `row[key]`). */
  value: unknown;
  column: NaifDatagridColumn<T>;
  /** The row is selected. */
  selected: boolean;
  /** The cell's tone, from the column's `tone` or its threshold. */
  tone: NaifDatagridTone | null;
}

/**
 * A cell drawn by the page (spec §12, templates): the template for one
 * column, by its key. The grid keeps the cell — padding, alignment, the
 * group line, the tone — and puts this inside it.
 *
 *   <ng-template naifDatagridCell="state" let-vm>
 *     <naif-badge [status]="vm.state">{{ vm.stateText }}</naif-badge>
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[naifDatagridCell]' })
export class NaifDatagridCell {
  /** The column's key. */
  readonly key = input.required<string>({ alias: 'naifDatagridCell' });
  /** @internal */
  readonly template = inject<TemplateRef<NaifDatagridCellContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridCellContext {
    return true;
  }
}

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
  id: NaifDatagridId;
  /** The row's name ("SQL-PRD-01"). */
  name: string;
  /** "Actions for SQL-PRD-01": the name the ⋯ button carries. */
  label: string;
}

/**
 * The row's action, in its last column (spec §12). Put a `naif-menu` in it
 * with `naifDatagridRowMenu` and the grid draws the 28 px ghost ⋯ that opens
 * it, named "Actions for <name>":
 *
 *   <ng-template naifDatagridRowAction let-vm>
 *     <naif-menu naifDatagridRowMenu [context]="'VM · ' + vm.name">
 *       <button naif-menu-item icon="console" (click)="open(vm)">Open console</button>
 *     </naif-menu>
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

/** What a group header template is given. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface NaifDatagridGroupContext<T = any> {
  $implicit: NaifDatagridGroup;
  group: NaifDatagridGroup;
  /** The group's rows on this page. */
  rows: T[];
}

/**
 * The words of a group header row, in place of the grid's LABEL and meta:
 *
 *   <ng-template naifDatagridGroup let-day> {{ day.label }} … </ng-template>
 */
@Directive({ selector: 'ng-template[naifDatagridGroup]' })
export class NaifDatagridGroupHeader {
  /** @internal */
  readonly template = inject<TemplateRef<NaifDatagridGroupContext>>(TemplateRef);

  // Types the template's context for strict templates; the body has nothing to check.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridGroupContext {
    return true;
  }
}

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
  readonly menu = signal<NaifMenu | null>(null);
  /**
   * The cell, where its ⋯ is: the right button on the row opens its menu.
   * @internal
   */
  readonly cell = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

/**
 * Marks a `naif-menu` in a row action template as the row's menu: the grid
 * draws the ⋯ ghost button for it, `aria-label="Actions for <name>"`.
 */
@Directive({ selector: 'naif-menu[naifDatagridRowMenu]' })
export class NaifDatagridRowMenu {
  constructor() {
    const cell = inject(NaifDatagridActionCell, { optional: true });
    const menu = inject(NaifMenu);
    cell?.menu.set(menu);
    inject(DestroyRef).onDestroy(() => {
      if (cell?.menu() === menu) cell.menu.set(null);
    });
  }
}

/** Words or controls at the start of the toolbar, after the search and the filter. */
@Directive({ selector: '[naifDatagridToolbar]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridToolbar {}

/** Buttons at the end of the toolbar, before the columns and density buttons. */
@Directive({ selector: '[naifDatagridToolbarEnd]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridToolbarEnd {}

/** Words in the footer band, after the range ("tick on each bar = 70% guardrail"). */
@Directive({ selector: '[naifDatagridFooter]', host: { class: 'naif-datagrid__slot' } })
export class NaifDatagridFooter {}
