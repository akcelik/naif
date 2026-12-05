import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifDropdown } from '@akcelik/naif/dropdown';
import { NaifProblem, NaifEmptyState, NAIF_EMPTY_STATE_TEXT } from '@akcelik/naif/empty-state';
import { NAIF_KINDS } from '@akcelik/naif/glyph';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NAIF_TREE_ROW_MENU, NaifTreeRowAction } from './tree-slots';
import {
  NaifTreeId,
  NaifTreeIndex,
  NaifTreeNode,
  NaifTreeRow,
  naifTreeIndex,
  naifTreeQuery,
  naifTreeRows,
  naifTreeSeverity,
  naifTreeWindow,
  NAIF_TREE_WAITING,
} from './tree-model';
import { NAIF_TREE_TEXT, naifTreeStateText } from './tree-text';

/** Rows drawn beyond the view on each side, so a quick scroll finds them ready. */
const OVERSCAN = 8;
/** The window moves this many rows at a time: a scroll draws again a quarter as often. */
const STEP = 4;
/** Rows drawn before the tree has been measured (or where nothing is laid out). */
const UNMEASURED = 40;
/** The filter waits this long after the last keystroke (spec §14, mandatory). */
const DEBOUNCE = 120;
/** Quick letters spell a name; a pause this long starts a new one, as in the menu. */
const TYPEAHEAD_RESET = 500;
/** A page of rows where nothing measured the tree (jsdom, before the first layout). */
const PAGE_UNMEASURED = 10;
/** `--nf-tree-row` until the theme has been read. */
const ROW = 30;

/**
 * A name that the row's width cuts short says itself whole in the Naif
 * tooltip (K-13: no native `title`). A name that fits says nothing more.
 */
@Directive({ selector: '[naifTreeName]' })
class NaifTreeName {
  readonly name = input.required<string>({ alias: 'naifTreeName' });
  /**
   * The keyboard is on this row (the tree's active row while the tree has
   * keyboard focus): the cut name shows as it would under the pointer.
   */
  readonly active = input(false, { alias: 'naifTreeNameActive' });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const tip = inject(NaifTooltips).attach(el, () =>
      el.scrollWidth > el.clientWidth ? this.name() : '',
    );
    effect(() => {
      const on = this.active();
      untracked(() => tip.point(on));
    });
    inject(DestroyRef).onDestroy(() => tip.detach());
  }
}

/** A row as drawn: the row and what it shows, worked out once per change. */
interface Drawn {
  row: NaifTreeRow;
  dom: string;
  top: number;
  group: boolean;
  mono: boolean;
  icon: string;
  selected: boolean;
  active: boolean;
  state: string | null;
  /** The signal's mark: a filled dot, a ring (trouble inside), a dashed ring (unknown). */
  mark: 'warning' | 'critical' | 'unknown' | null;
  ring: boolean;
  /** A closed branch with its own state and worse below it: that worse, as a ring beside (D-1). */
  inside: 'warning' | 'critical' | null;
  /** An open lazy branch whose children are asked for: `aria-busy`. */
  busy: boolean;
  /** The object has a menu (a row action is given; not a group, not a waiting line). */
  menu: boolean;
  /** What a screen reader hears after the name: ", Degraded", ", issue inside". */
  said: string;
  count: string | null;
  /** The name around the filter's match. */
  parts: { before: string; hit: string; after: string } | null;
}

/**
 * The inventory tree (spec §14): a deep inventory — datacenter, cluster,
 * host, virtual machine — told with thin joining lines in `line-divider`
 * rather than deep indents, trouble rising to the closed branch that hides
 * it, smooth at a thousand machines and more.
 *
 *   <naif-tree label="Hosts and clusters" [nodes]="inventory"
 *              [(expanded)]="open" [(selectedId)]="selected" [(filter)]="q"
 *              (selectionChange)="show($event)" />
 *
 * Rows are 30 px (`--nf-tree-row`); each level a 16 px column
 * (`--nf-tree-indent`) whose line, at the column's 7th pixel, runs the
 * row's height; the arrow turns over 140 ms (`--nf-motion-twist`); the glyph
 * is the card's (`NAIF_KINDS`); a host's name is mono. On the right the
 * signal: the node's own state as a dot, else — the branch closed — the
 * worst state below as a ring, and the count, while closed.
 *
 * - Selection: a click, Enter or Space selects (`selectedId`,
 *   `selectionChange`); a double click opens or closes. A group node (Nodes,
 *   Storage, Networks) is a label, not an object: choosing it opens or
 *   closes it. The arrow is for the pointer only.
 * - Keyboard (focus stays on the tree, the active row is
 *   `aria-activedescendant`): ↑ ↓ the visible rows, → open then the first
 *   child, ← close then the parent, Home End the ends, Enter Space select.
 * - Filter (`filter`, from the navigator's field): case-insensitive, 120 ms
 *   after the last key; the matches and their ancestors show, the ancestors
 *   held open; the match is a `<mark>`. Nothing found: the state
 *   component's no-match line (spec §19), "No objects match “x”." with a
 *   flat "Clear filter", in the tree's own words (`NAIF_TREE_TEXT`),
 *   said politely.
 * - Only the rows in view are drawn (a scroll area of its own,
 *   `overscroll-behavior: contain`). Give the tree a height — or let a
 *   flex column (the navigator, `naif-tree-panel`) give it one — and it
 *   draws a window of it; without one it grows and draws the rows the page
 *   shows. The data is read once per change: names lower-cased, the rollup
 *   computed, never per render.
 * - `reveal(id)` opens the way to a node, scrolls it to the middle and makes
 *   it the active row; `collapseAll()` and `expandAll()` close and open
 *   every branch.
 *
 * Its scroll area keeps 4 px above the first row and 8 px under the last
 * (`--naif-tree-pad`, the block padding; a holder drawing single rows sets
 * it to 0). `rowState` fixes a row's look (`hover`, `focus`) for
 * documentation, as `data-naif-state` does elsewhere.
 */
@Component({
  selector: 'naif-tree',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifEmptyState, NaifTreeName, NgTemplateOutlet],
  providers: [{ provide: NAIF_TREE_ROW_MENU, useFactory: () => signal<NaifDropdown | null>(null) }],
  viewProviders: [{ provide: NAIF_EMPTY_STATE_TEXT, useFactory: naifTreeStateText }],
  template: `@if (problemLine(); as p) {
      <div class="naif-tree__problem">
        <naif-empty-state
          [titleLevel]="null"
          [variant]="p.kind === 'partial' ? 'partial' : 'stale'"
          noun="objects"
          [source]="p.source ?? ''"
          [since]="p.since ?? null"
          [asOf]="p.asOf ?? null"
          [description]="p.description ?? ''"
          [retryable]="p.retryable ?? true"
          [live]="false"
          (retry)="retry.emit()"
        />
      </div>
    }
    @if (rows().length) {
      <div
        #scroll
        class="naif-tree__scroll"
        [class.naif-tree__scroll--keys]="keys()"
        role="tree"
        tabindex="0"
        [attr.aria-label]="label() || null"
        [attr.aria-activedescendant]="activeDom()"
        (keydown)="onKeydown($event)"
        (click)="onClick($event)"
        (dblclick)="onDblclick($event)"
        (focus)="onFocus()"
        (blur)="focused.set(false)"
        (pointerdown)="keys.set(false)"
        (contextmenu)="onContextMenu($event)"
      >
        <div #sizer class="naif-tree__rows" [style.height.px]="rows().length * rowHeight()">
          @for (d of drawn(); track d.row.id) {
            <div
              class="naif-tree__row"
              role="treeitem"
              [id]="d.dom"
              [attr.data-naif-id]="d.row.id"
              [style.top.px]="d.top"
              [class.naif-tree__row--group]="d.group"
              [class.naif-tree__row--off]="d.row.node.off"
              [class.naif-tree__row--open]="d.row.open"
              [class.naif-tree__row--selected]="d.selected"
              [class.naif-tree__row--active]="d.active"
              [class.naif-tree__row--waiting]="d.row.waiting"
              [class.naif-tree__row--menu]="menuFor() === d.row.id"
              [attr.aria-haspopup]="d.menu ? 'menu' : null"
              [attr.aria-busy]="d.busy ? 'true' : null"
              [attr.data-naif-state]="d.state"
              [attr.aria-level]="d.row.depth + 1"
              [attr.aria-setsize]="d.row.setSize"
              [attr.aria-posinset]="d.row.posInSet"
              [attr.aria-selected]="d.selected"
              [attr.aria-expanded]="d.row.branch ? d.row.open : null"
            >
              @for (g of d.row.cols; track $index) {
                <span
                  class="naif-tree__guide naif-tree__guide--{{ g }}"
                  [class.naif-tree__guide--leaf]="$last && !d.row.branch"
                ></span>
              }
              <span class="naif-tree__twist" [class.naif-tree__twist--on]="d.row.branch">
                @if (d.row.branch) {
                  <naif-icon name="chev-r" [size]="12" />
                }
              </span>
              @if (!d.group && !d.row.waiting) {
                <naif-icon class="naif-tree__glyph" [name]="d.icon" weight="glyph" />
              }
              @if (d.parts; as p) {
                <span
                  class="naif-tree__name"
                  dir="auto"
                  [class.naif-tree__name--mono]="d.mono"
                  [attr.lang]="d.group ? text.lang : null"
                  [naifTreeName]="d.row.node.name"
                  [naifTreeNameActive]="d.active && keys() && focused()"
                  >{{ p.before }}<mark class="naif-tree__mark">{{ p.hit }}</mark
                  >{{ p.after }}</span
                >
              } @else {
                <span
                  class="naif-tree__name"
                  dir="auto"
                  [class.naif-tree__name--mono]="d.mono"
                  [attr.lang]="d.group ? text.lang : null"
                  [naifTreeName]="d.row.node.name"
                  [naifTreeNameActive]="d.active && keys() && focused()"
                  >{{ d.row.node.name }}</span
                >
              }
              @if (d.said) {
                <span class="naif-tree__sr">{{ d.said }}</span>
              }
              @if (d.mark || d.inside || d.count || d.row.node.meta) {
                <span class="naif-tree__signal" aria-hidden="true">
                  @if (d.mark) {
                    <span
                      class="naif-tree__dot naif-tree__dot--{{ d.mark }}"
                      [class.naif-tree__dot--ring]="d.ring"
                    ></span>
                  }
                  @if (d.inside) {
                    <span
                      class="naif-tree__dot naif-tree__dot--{{ d.inside }} naif-tree__dot--ring"
                    ></span>
                  }
                  @if (d.row.node.meta) {
                    <span class="naif-tree__meta">{{ d.row.node.meta }}</span>
                  }
                  @if (d.count) {
                    <span class="naif-tree__count">{{ d.count }}</span>
                  }
                </span>
              }
              @if (d.menu) {
                <button
                  type="button"
                  class="naif-tree__more"
                  tabindex="-1"
                  aria-hidden="true"
                  (click)="openMenuAt(d.row, $event)"
                >
                  <naif-icon name="more" [size]="14" />
                </button>
              }
            </div>
          }
        </div>
      </div>
    }
    @if (rowAction(); as action) {
      @if (menuNode(); as node) {
        <ng-container
          [ngTemplateOutlet]="action.template"
          [ngTemplateOutletContext]="{
            $implicit: node,
            node,
            label: text.actionsFor(node.name),
          }"
        />
      }
    }
    <div class="naif-tree__none" [attr.lang]="text.lang" aria-live="polite">
      @if (!nodes().length && problem()?.kind === 'error') {
        @let p = problem()!;
        <naif-empty-state
          [titleLevel]="null"
          variant="error"
          noun="objects"
          [description]="p.description ?? ''"
          [source]="p.source ?? ''"
          [errorKind]="p.errorKind ?? ''"
          [requestId]="p.requestId ?? ''"
          [retryable]="p.retryable ?? true"
          [live]="false"
          (retry)="retry.emit()"
        />
      } @else if (!rows().length && queryText()) {
        <naif-empty-state
          [titleLevel]="null"
          variant="no-match"
          noun="objects"
          [query]="queryText()"
          [live]="false"
          (clear)="clearFilter(true)"
        />
      }
    </div>`,
  host: { class: 'naif-tree' },
  styles: [
    `
      /* The tree fills what it is given — a flex column's rest (the
         navigator, the panel) or a set height — and scrolls on its own;
         unbounded, it grows with its rows. */
      .naif-tree {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        color: var(--nf-text-primary);
      }
      .naif-tree__scroll {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        padding-block: var(--naif-tree-pad, 4px 8px);
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      /* The focus is told by the active row, not by the whole area. */
      .naif-tree__scroll:focus-visible {
        outline: none;
        box-shadow: none;
      }
      .naif-tree__rows {
        position: relative;
      }

      /* A row: 30 px, 0 12 0 10, type 13 (control's size at 400). Only the
         rows in view are in the page, each set at its own place. */
      .naif-tree__row {
        position: absolute;
        inset-inline: 0;
        display: flex;
        align-items: center;
        height: var(--nf-tree-row);
        padding-block: 0;
        padding-inline: 10px 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        white-space: nowrap;
        cursor: default;
      }
      .naif-tree__row:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      /* Selected: the datagrid's selection tint, the name at 500. */
      .naif-tree__row--selected,
      .naif-tree__row--selected:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-selected);
      }
      .naif-tree__row--selected .naif-tree__name {
        font-weight: 500;
      }
      /* The keyboard's row turns the halo inward (K-14; the spec's 1 px
         accent line is what it becomes under more contrast). */
      .naif-tree__scroll--keys:focus .naif-tree__row--active,
      .naif-tree__row[data-naif-state~='focus'] {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      /* The joining lines: one 16 px column a level, its line at the 7th
         pixel, running the row's whole height (│); a tee runs on and turns
         9 px to the arrow (├), an elbow stops at the middle (└); a leaf's
         turn runs 24 px, past the empty arrow area, to the glyph. */
      .naif-tree__guide {
        position: relative;
        flex: none;
        align-self: stretch;
        width: var(--nf-tree-indent);
      }
      .naif-tree__guide--vertical::before,
      .naif-tree__guide--tee::before,
      .naif-tree__guide--elbow::before {
        content: '';
        position: absolute;
        inset-block: 0;
        inset-inline-start: 7px;
        border-inline-start: 1px solid var(--nf-line-divider);
      }
      .naif-tree__guide--elbow::before {
        inset-block-end: 50%;
      }
      .naif-tree__guide--tee::after,
      .naif-tree__guide--elbow::after {
        content: '';
        position: absolute;
        inset-block-start: 50%;
        inset-inline-start: 7px;
        width: 9px;
        border-block-start: 1px solid var(--nf-line-divider);
      }
      .naif-tree__guide--leaf::after {
        width: 24px;
      }

      /* The arrow: 16 px for the pointer alone, a 12 px chevron at 1.5; it
         turns a quarter when open — one of the three motions. */
      .naif-tree__twist {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        color: var(--nf-text-tertiary);
      }
      .naif-tree__twist--on {
        cursor: pointer;
      }
      .naif-tree__twist > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-tree:dir(rtl) .naif-tree__twist > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-tree__row--open > .naif-tree__twist > .naif-icon,
      .naif-tree:dir(rtl) .naif-tree__row--open > .naif-tree__twist > .naif-icon {
        transform: rotate(90deg);
      }

      .naif-tree__glyph {
        margin-inline: 4px 8px;
        color: var(--nf-text-secondary);
      }
      .naif-tree__name {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* A name is data and reads in its own direction (dir="auto"), so a
         cut Latin name keeps its start in an RTL tree; it still stands at
         the row's start, by its glyph — the right, whatever its own
         direction (D-3). */
      .naif-tree:dir(rtl) .naif-tree__name {
        text-align: right;
      }
      .naif-tree__name--mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .naif-tree__row--off .naif-tree__name {
        color: var(--nf-text-tertiary);
      }
      /* A lazy branch's children asked for: one quiet line, no glyph (§19). */
      .naif-tree__row--waiting .naif-tree__name {
        color: var(--nf-text-tertiary);
      }
      /* A group is a label, not an object: no glyph, the LABEL's type. */
      .naif-tree__row--group .naif-tree__name {
        margin-inline-start: 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      /* The filter's match: no ground, 600, an accent line under it. */
      .naif-tree__mark {
        background: none;
        color: inherit;
        font-weight: 600;
        box-shadow: inset 0 -1px 0 var(--nf-accent);
      }
      .naif-tree__name--mono .naif-tree__mark {
        font-weight: 500;
      }

      /* The signal: 10 px after the name, 8 between its parts. */
      .naif-tree__signal {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 8px;
        margin-inline-start: 10px;
      }
      /* The objects' menu, for the pointer (D-5): a quiet ⋯ at the row's end,
         on the row under the pointer and on the active one; never a tab
         stop — the tree is one, and Shift+F10 opens the menu there. Felt,
         not drawn: a plate on hover, as a flat button (K-7). */
      .naif-tree__more {
        display: none;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin-inline-start: 6px;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-tree__row:is(
          :hover,
          [data-naif-state~='hover'],
          .naif-tree__row--active,
          .naif-tree__row--menu
        )
        .naif-tree__more {
        display: inline-flex;
      }
      .naif-tree__more:hover,
      .naif-tree__row--menu .naif-tree__more {
        background: var(--nf-fill-plate-hover);
      }
      .naif-tree__dot {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-tree-mark);
        --naif-tree-mark: var(--nf-text-tertiary);
      }
      .naif-tree__dot--warning {
        --naif-tree-mark: var(--nf-status-watch);
      }
      .naif-tree__dot--critical {
        --naif-tree-mark: var(--nf-status-critical);
      }
      .naif-tree__dot--ring {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-tree-mark);
      }
      .naif-tree__dot--unknown {
        background: transparent;
        border: 1px dashed var(--naif-tree-mark);
      }
      .naif-tree__count,
      .naif-tree__meta {
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-tree__sr {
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

      /* In place of the rows: the filter found nothing — the state
         component's no-match line (§19), said politely. Empty, it is
         nothing. */
      .naif-tree__none {
        flex: none;
        min-width: 0;
      }

      /* Forced colours: the tones are gone. The joining lines stay (they
         are borders); hover is outlined, the selected row is the system's
         highlight, the keyboard's row an inner line; the marks keep their
         shapes in the text colour; the match is the system's mark. */
      @media (forced-colors: active) {
        .naif-tree__more {
          border: 1px solid ButtonText;
        }
        .naif-tree__row:is(:hover, [data-naif-state~='hover']) {
          outline: 1px solid CanvasText;
          outline-offset: -1px;
        }
        /* An off machine's name is the system's grey, as the theme's grey
           (off is said in words too). On the highlight it is the
           highlight's text. */
        .naif-tree__row--off .naif-tree__name {
          color: GrayText;
        }
        .naif-tree__row--selected,
        .naif-tree__row--selected:is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-tree__row--selected :is(.naif-tree__twist, .naif-tree__glyph, .naif-tree__name),
        .naif-tree__row--selected :is(.naif-tree__count, .naif-tree__meta) {
          color: HighlightText;
        }
        .naif-tree__row--selected .naif-tree__guide::before,
        .naif-tree__row--selected .naif-tree__guide::after {
          border-color: HighlightText;
        }
        .naif-tree__scroll--keys:focus .naif-tree__row--active,
        .naif-tree__row[data-naif-state~='focus'] {
          outline: 1px solid CanvasText;
          outline-offset: -3px;
        }
        /* On the highlight (which keeps its own colours) the lines are the
           highlight's text, and no halo of the theme shows through. */
        .naif-tree__row--selected:is(:hover, [data-naif-state~='hover']),
        .naif-tree__scroll--keys:focus .naif-tree__row--selected.naif-tree__row--active,
        .naif-tree__row--selected[data-naif-state~='focus'] {
          outline-color: HighlightText;
          box-shadow: none;
        }
        .naif-tree__dot {
          forced-color-adjust: none;
          --naif-tree-mark: CanvasText;
        }
        .naif-tree__row--selected .naif-tree__dot {
          --naif-tree-mark: HighlightText;
        }
        /* The system's own pair for a found word, and the line under it. */
        .naif-tree__mark {
          forced-color-adjust: none;
          background: Mark;
          color: MarkText;
          text-decoration: underline;
        }
      }
    `,
  ],
})
export class NaifTree {
  private static next = 0;
  private readonly uid = `naif-tree-${NaifTree.next++}`;
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  protected readonly text = inject(NAIF_TREE_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  // ── inputs ──
  /** The roots; each node's `children` below it. Ids are unique within the tree. */
  readonly nodes = input<readonly NaifTreeNode[]>([]);
  /** Two-way: `[(expanded)]`, the ids of the open nodes. */
  readonly expanded = model<ReadonlySet<NaifTreeId>>(new Set());
  /** Two-way: `[(selectedId)]`, the chosen object. */
  readonly selectedId = model<NaifTreeId | null>(null);
  /** Two-way: `[(filter)]`, what the navigator's field says. "Clear filter" empties it. */
  readonly filter = model('');
  /** The kinds whose names are mono 12.5 (spec §14: hosts). */
  readonly monoKinds = input<readonly string[]>(['host']);
  /** The tree's accessible name: the view's ("Hosts and clusters"). */
  readonly label = input('');
  /** A row's documented look — `hover`, `focus` — written as `data-naif-state`. */
  readonly rowState = input<((node: NaifTreeNode) => string | null | undefined) | null>(null);
  /** An object was chosen — a click, Enter or Space — even the one already selected. */
  readonly selectionChange = output<NaifTreeNode>();
  /**
   * `(loadChildren)`: a lazy branch was opened and has no children yet (D-5): fetch them and
   * give them in `nodes`. Asked once per opening; "Loading…" stands in
   * their place meanwhile.
   */
  readonly loadChildren = output<NaifTreeNode>();
  private readonly asked = new Set<NaifTreeId>();

  // ── the objects' menu (D-5) ──
  protected readonly rowAction = contentChild(NaifTreeRowAction);
  private readonly rowMenu = inject(NAIF_TREE_ROW_MENU, { self: true });
  /** The object the menu is drawn for; the menu is made once it is asked for. */
  protected readonly menuNode = signal<NaifTreeNode | null>(null);
  /** The row whose menu is open. */
  protected readonly menuFor = signal<NaifTreeId | null>(null);
  /**
   * A read that failed or answered in part (spec §19; review R-29, R-7):
   * with no objects the error stands in the tree's place; with the tree on
   * screen a failed refresh keeps it, every mark the dashed ring of the
   * unknown, under a line with "as of" and Retry now; a partial answer
   * warns above the live tree. `(retry)` asks again.
   */
  readonly problem = input<NaifProblem | null>(null);
  readonly retry = output<void>();
  /** A refresh failed with the tree on screen: every state is stale. */
  protected readonly failed = computed(
    () => this.problem()?.kind === 'error' && this.nodes().length > 0,
  );
  protected readonly problemLine = computed(() => {
    const p = this.problem();
    return p && (p.kind === 'partial' || this.nodes().length > 0) ? p : null;
  });

  private readonly scrollRef = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly sizerRef = viewChild<ElementRef<HTMLElement>>('sizer');

  // ── the data, read once per change ──
  /** Parents, depths, lower-cased names and the rollup: per change of `nodes`, never per render. */
  protected readonly index = computed(() => naifTreeIndex(this.nodes()));
  /** The filter in effect: lower-cased, 120 ms after the last key. */
  private readonly query = signal('');
  /** …and as typed, for the no-match line. */
  protected readonly queryText = signal('');
  protected readonly rows = computed(() =>
    naifTreeRows(this.index(), this.expanded(), this.query()),
  );
  /** A visible row's place, by id. */
  private readonly at = computed(() => new Map(this.rows().map((r) => [r.id, r.index])));
  private readonly mono = computed(() => new Set(this.monoKinds()));

  // ── the keyboard's row ──
  private readonly activeId = signal<NaifTreeId | null>(null);
  /** The tree's scroll area holds the focus. */
  protected readonly focused = signal(false);
  /**
   * The active row and its ancestors, nearest first, as the data last knew
   * them: a live update that deletes the row keeps its lineage, so the
   * keyboard stays where it was (UIStruct 4a3c442).
   */
  private readonly lineage = linkedSignal<
    { index: NaifTreeIndex; id: NaifTreeId | null },
    readonly NaifTreeId[]
  >({
    source: () => ({ index: this.index(), id: this.activeId() }),
    computation: (src, prev) => {
      const entries = src.index.entries;
      if (src.id !== null && !entries.has(src.id) && prev?.source.id === src.id) return prev.value;
      const chain: NaifTreeId[] = [];
      let id = src.id;
      // A waiting line belongs to its branch: its lineage goes on from there.
      if (id !== null && !entries.has(id) && id.endsWith(NAIF_TREE_WAITING)) {
        chain.push(id);
        id = id.slice(0, -NAIF_TREE_WAITING.length);
      }
      for (; id !== null && entries.has(id); id = entries.get(id)!.parent) chain.push(id);
      return chain;
    },
  });
  /**
   * The active row; one that closed away — or was deleted — hands over to
   * its nearest visible ancestor.
   */
  protected readonly active = computed<NaifTreeRow | null>(() => {
    const at = this.at();
    const id = this.lineage().find((a) => at.has(a));
    return id === undefined ? null : this.rows()[at.get(id)!];
  });
  protected readonly activeDom = computed(() => {
    const row = this.active();
    return row ? this.domId(row.id) : null;
  });
  /** The keyboard moved last (the pointer clears it): the active row shows the halo. */
  protected readonly keys = signal(false);

  // ── the window ──
  protected readonly rowHeight = signal(ROW);
  /** The part of the rows in view, in px from their top; `null` until measured. */
  private readonly view = signal<{ top: number; height: number } | null>(null);
  /** The rows to draw, `[start, end)`: the window moves in steps, not row by row. */
  private readonly range = computed(
    () => {
      const count = this.rows().length;
      const view = this.view();
      if (!view) return { start: 0, end: Math.min(count, UNMEASURED) };
      const { start, end } = naifTreeWindow(
        view.top,
        view.height,
        count,
        this.rowHeight(),
        OVERSCAN,
      );
      return {
        start: Math.floor(start / STEP) * STEP,
        end: Math.min(count, Math.ceil(end / STEP) * STEP),
      };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );
  protected readonly shown = computed(() => {
    const rows = this.rows();
    const { start, end } = this.range();
    const list = rows.slice(start, end);
    // The active row stays in the page wherever it is: aria-activedescendant names it.
    const active = this.active();
    if (active && active.index < start) list.unshift(active);
    if (active && active.index >= end) list.push(active);
    return list;
  });
  protected readonly drawn = computed<Drawn[]>(() => {
    const selected = this.selectedId();
    const active = this.active()?.id ?? null;
    const mono = this.mono();
    const state = this.rowState();
    const h = this.rowHeight();
    const failed = this.failed();
    const hasMenu = !!this.rowAction();
    const kinds = NAIF_KINDS as Readonly<Record<string, { icon: string }>>;
    return this.shown().map((shownRow) => {
      // The waiting line says the tree's own word.
      const row = shownRow.waiting
        ? { ...shownRow, node: { ...shownRow.node, name: this.text.loading } }
        : shownRow;
      const node = row.node;
      const group = node.kind === 'group';
      let mark: Drawn['mark'] = null;
      let ring = false;
      let inside: Drawn['inside'] = null;
      let said = node.off ? this.text.off : '';
      const own = naifTreeSeverity(node.status);
      if (own) {
        mark = node.status as 'warning' | 'critical' | 'unknown';
        said += this.text.state(node.statusText || this.text.stateWords[mark]);
        // A closed node keeps its own state and still says what worse is
        // under it (D-1; UIStruct d2f0515): the ring stands beside the dot.
        if (row.branch && !row.open && row.worst > own && row.worst >= 2) {
          inside = row.worst === 3 ? 'critical' : 'warning';
          said += this.text.issueInside;
        }
      } else if (row.branch && !row.open && row.worst === 1) {
        // Nothing worse below, but something not known: the dashed ring (K-23).
        mark = 'unknown';
        said += this.text.unknownInside;
      } else if (row.branch && !row.open && row.worst) {
        mark = row.worst === 3 ? 'critical' : 'warning';
        ring = true;
        said += this.text.issueInside;
      }
      // Stale is never healthy, nor alarming: every mark the unknown's ring.
      if (failed && mark) {
        mark = 'unknown';
        ring = false;
        inside = null;
        said = (node.off ? this.text.off : '') + this.text.state(this.text.stateWords.unknown);
      }
      const closed = row.branch && !row.open;
      const m = row.match;
      return {
        row,
        dom: this.domId(row.id),
        top: row.index * h,
        group,
        mono: mono.has(node.kind),
        icon: kinds[node.kind]?.icon ?? node.kind,
        selected: !group && row.id === selected,
        active: row.id === active,
        state: state?.(node) || null,
        mark,
        ring,
        inside,
        busy: row.branch && row.open && !!node.lazy && !node.children?.length,
        menu: hasMenu && !group && !row.waiting,
        said,
        count: closed && node.count !== undefined ? this.numbers.format(node.count) : null,
        parts: m
          ? {
              before: node.name.slice(0, m[0]),
              hit: node.name.slice(m[0], m[1]),
              after: node.name.slice(m[1]),
            }
          : null,
      };
    });
  });

  /** Stable element ids for the rows, by node id: `aria-activedescendant` points at them. */
  private readonly keyOf = new Map<NaifTreeId, number>();
  /** The next dom key: never one given before, so a key forgotten is never reused. */
  private nextKey = 0;
  private frame: number | ReturnType<typeof setTimeout> | null = null;
  private themeRead = false;
  private scrollWanted: 'nearest' | 'center' | null = null;
  private readonly resizer: ResizeObserver | null;

  constructor() {
    const view = this.doc.defaultView;
    this.resizer = view?.ResizeObserver ? new view.ResizeObserver(() => this.schedule()) : null;

    // The filter, 120 ms after the last key; an empty one at once.
    let first = true;
    effect((onCleanup) => {
      const raw = this.filter();
      if (first || !naifTreeQuery(raw)) {
        first = false;
        untracked(() => this.applyQuery(raw));
        return;
      }
      const timer = setTimeout(() => this.applyQuery(raw), DEBOUNCE);
      onCleanup(() => clearTimeout(timer));
    });

    // The dom keys of nodes that are gone are forgotten: an inventory that
    // changes does not grow the map for ever (§6). A waiting line keeps its
    // key while its branch is there.
    effect(() => {
      const entries = this.index().entries;
      untracked(() => {
        for (const id of this.keyOf.keys()) {
          const base = id.endsWith(NAIF_TREE_WAITING) ? id.slice(0, -NAIF_TREE_WAITING.length) : id;
          if (!entries.has(base)) this.keyOf.delete(id);
        }
      });
    });

    // The objects' menu closed: the focus comes back to the tree, unless
    // the user took it elsewhere (a press outside the menu).
    effect((onCleanup) => {
      const menu = this.rowMenu();
      if (!menu) return;
      const sub = menu.closed.subscribe(() => {
        this.menuFor.set(null);
        const at = this.doc.activeElement;
        const tree = this.scrollRef()?.nativeElement;
        if (!tree || at === tree) return;
        if (!at || at === this.doc.body || this.host.contains(at))
          tree.focus({ preventScroll: true });
      });
      onCleanup(() => sub.unsubscribe());
    });

    // A lazy branch opened with nothing in it yet: ask for its children,
    // once per opening (D-5). Forget it when it closes or they come.
    effect(() => {
      const open = this.expanded();
      const entries = this.index().entries;
      untracked(() => {
        for (const id of [...this.asked]) {
          const node = entries.get(id)?.node;
          if (!open.has(id) || !node || node.children?.length) this.asked.delete(id);
        }
        for (const id of open) {
          const node = entries.get(id)?.node;
          if (!node?.lazy || node.children?.length || this.asked.has(id)) continue;
          this.asked.add(id);
          this.loadChildren.emit(node);
        }
      });
    });

    // The scroll area comes and goes with the rows: watch its size.
    effect((onCleanup) => {
      const el = this.scrollRef()?.nativeElement;
      if (!el || !this.resizer) return;
      this.resizer.observe(el);
      onCleanup(() => this.resizer?.unobserve(el));
    });

    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      effect(() => {
        const twice = this.index().duplicates;
        if (twice.length)
          naifWarn(
            'naif-tree',
            `Node ids must be unique within a tree; drawn once only: ${twice.join(', ')}`,
          );
      });

    afterNextRender(() => {
      // Any scroll — the tree's own or the page's — moves the window.
      const onScroll = () => this.schedule();
      this.doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
      view?.addEventListener('resize', onScroll, { passive: true });
      this.measure();
      this.destroyRef.onDestroy(() => {
        this.doc.removeEventListener('scroll', onScroll, { capture: true });
        view?.removeEventListener('resize', onScroll);
      });
    });
    this.destroyRef.onDestroy(() => {
      this.resizer?.disconnect();
      this.cancelFrame();
    });
  }

  // ── public ──

  /** Move the focus to the tree (its active row), or to "Clear filter" when nothing matched. */
  focus(): void {
    const el =
      this.scrollRef()?.nativeElement ??
      this.host.querySelector<HTMLElement>('.naif-tree__none button');
    el?.focus();
  }

  /**
   * Open the way to a node — its ancestors — scroll it to the middle and
   * make it the active row. A filter that hides it gives way. With
   * `focus`, the focus comes to the tree too ("reveal selected"). False
   * when the tree does not hold the node.
   */
  reveal(id: NaifTreeId, options: { focus?: boolean } = {}): boolean {
    if (!this.index().entries.has(id)) return false;
    if (this.query() && !this.at().has(id)) this.clearFilter(false);
    this.openWay(id);
    this.activeId.set(id);
    this.scrollToActive('center');
    if (options.focus) this.afterRender(() => this.focus());
    return true;
  }

  /** Close every branch ("collapse all"). The active row climbs to its root. */
  collapseAll(): void {
    if (this.expanded().size) this.expanded.set(new Set());
    if (this.activeId() !== null) this.scrollToActive('nearest');
  }

  /** Open every branch. */
  expandAll(): void {
    const all = new Set<NaifTreeId>();
    for (const [id, entry] of this.index().entries) if (entry.node.children?.length) all.add(id);
    this.expanded.set(all);
  }

  // ── events ──

  protected onFocus(): void {
    this.focused.set(true);
    const el = this.scrollRef()?.nativeElement;
    let keyboard = true;
    try {
      keyboard = !!el?.matches(':focus-visible');
    } catch {
      // A browser without :focus-visible: take the focus as the keyboard's.
    }
    if (keyboard) this.keys.set(true);
    if (!this.active()) {
      const selected = this.selectedId();
      const pick =
        !this.query() && selected !== null && this.at().has(selected)
          ? selected
          : (this.rows()[0]?.id ?? null);
      this.activeId.set(pick);
    }
    if (keyboard) this.scrollToActive('nearest');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = this.rows();
    if (!rows.length) return;
    const row = this.active();
    // Shift+F10 or the Menu key: the active object's menu (D-5).
    if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
      if (row) this.openMenu(row, null);
      event.preventDefault();
      return;
    }
    const last = rows.length - 1;
    const rtl = this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
    const inward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const outward = rtl ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case 'ArrowDown':
        this.go(row ? Math.min(row.index + 1, last) : 0);
        break;
      case 'ArrowUp':
        this.go(row ? Math.max(row.index - 1, 0) : 0);
        break;
      case 'Home':
        this.go(0);
        break;
      case 'End':
        this.go(last);
        break;
      case 'PageDown':
        this.go(row ? Math.min(row.index + this.page(), last) : 0);
        break;
      case 'PageUp':
        this.go(row ? Math.max(row.index - this.page(), 0) : 0);
        break;
      case inward:
        if (!row) this.go(0);
        else if (row.branch && !row.open) this.toggle(row);
        else if (row.open) this.go(row.index + 1);
        break;
      case outward:
        if (!row) this.go(0);
        else if (row.open && !row.forced) this.toggle(row);
        else {
          const parent = this.index().entries.get(row.id)?.parent;
          const at = parent === null || parent === undefined ? undefined : this.at().get(parent);
          if (at !== undefined) this.go(at);
        }
        break;
      case 'Enter':
      case ' ':
        if (row) this.choose(row);
        else this.go(0);
        break;
      default:
        if (event.key.length !== 1 || event.key === ' ') return;
        this.typeahead(event.key, row ? row.index : -1);
    }
    this.keys.set(true);
    event.preventDefault();
  }

  private typed = '';
  private typedAt = 0;

  /** A page of rows: what the tree shows, less one row of overlap. */
  private page(): number {
    const view = this.view();
    if (!view || view.height <= 0) return PAGE_UNMEASURED;
    return Math.max(1, Math.floor(view.height / this.rowHeight()) - 1);
  }

  /**
   * A letter goes to the next row that begins with it; quick letters spell
   * a name; the same letter again goes round (WAI-ARIA tree; review R-35).
   */
  private typeahead(key: string, at: number): void {
    const now = Date.now();
    if (now - this.typedAt > TYPEAHEAD_RESET) this.typed = '';
    this.typedAt = now;
    const lang = this.text.lang || undefined;
    this.typed += key.toLocaleLowerCase(lang);
    const same = [...this.typed].every((c) => c === this.typed[0]);
    const word = same ? this.typed[0] : this.typed;
    const rows = this.rows();
    const start = same || at < 0 ? at + 1 : at;
    for (let k = 0; k < rows.length; k++) {
      const i = (start + k) % rows.length;
      if (rows[i].node.name.toLocaleLowerCase(lang).startsWith(word)) {
        this.go(i);
        return;
      }
    }
  }

  protected onClick(event: MouseEvent): void {
    const row = this.rowOf(event.target);
    if (!row) return;
    if (row.branch && (event.target as Element).closest('.naif-tree__twist')) {
      this.activeId.set(row.id);
      this.toggle(row);
      return;
    }
    this.choose(row);
  }

  /** The ⋯ of a row, for the pointer: the row's menu, beside it. */
  protected openMenuAt(row: NaifTreeRow, event: MouseEvent): void {
    // Not a press on the row: the row is not chosen.
    event.stopPropagation();
    this.openMenu(row, event.currentTarget as HTMLElement);
  }

  /** The right button on a row: its menu, where the pointer pressed (K-46). */
  protected onContextMenu(event: MouseEvent): void {
    const row = this.rowOf(event.target);
    if (!row || !this.rowAction() || row.waiting || row.node.kind === 'group') return;
    event.preventDefault();
    this.openMenu(row, null, { x: event.clientX, y: event.clientY });
  }

  /**
   * Open the objects' menu for a row, next to `anchor` (its ⋯) or the row
   * itself, or at the pointer's `point`. The row becomes the active one;
   * the menu is made for its object and opened once drawn, the focus on
   * its first item.
   */
  private openMenu(
    row: NaifTreeRow,
    anchor: HTMLElement | null,
    point: { x: number; y: number } | null = null,
  ): void {
    if (!this.rowAction() || row.waiting || row.node.kind === 'group') return;
    this.activeId.set(row.id);
    this.menuNode.set(row.node);
    this.menuFor.set(row.id);
    const dom = this.domId(row.id);
    this.afterRender(() => {
      const at = anchor?.isConnected ? anchor : this.host.querySelector<HTMLElement>(`#${dom}`);
      if (!at) return;
      if (point) this.rowMenu()?.openAt(at, point);
      else this.rowMenu()?.openFrom(at, 'first');
    });
  }

  /** A double click opens or closes an object's branch (a group opens on one click). */
  protected onDblclick(event: MouseEvent): void {
    const row = this.rowOf(event.target);
    if (!row || row.node.kind === 'group' || (event.target as Element).closest('.naif-tree__twist'))
      return;
    this.toggle(row);
  }

  /** "Clear filter": the filter empties at once, and the focus goes to the tree. */
  protected clearFilter(focus: boolean): void {
    this.filter.set('');
    this.applyQuery('');
    if (focus) this.afterRender(() => this.focus());
  }

  // ── inner ──

  private applyQuery(raw: string): void {
    this.queryText.set(raw.trim());
    const q = naifTreeQuery(raw);
    if (q === this.query()) return;
    // The filter goes: what it found — the keyboard's row, else the chosen
    // one it showed — stays in view, its way open (review R-36).
    let found: NaifTreeId | null = null;
    if (this.query() && !q) {
      const selected = this.selectedId();
      found = this.active()?.id ?? (selected !== null && this.at().has(selected) ? selected : null);
    }
    this.query.set(q);
    if (found !== null) {
      this.openWay(found);
      this.activeId.set(found);
      this.scrollToActive('center');
      return;
    }
    // A new filter: the keyboard starts again at the first match.
    this.activeId.set(null);
  }

  /** Open a node's ancestors. */
  private openWay(id: NaifTreeId): void {
    const entries = this.index().entries;
    const open = new Set(this.expanded());
    let changed = false;
    for (let p = entries.get(id)?.parent ?? null; p !== null; p = entries.get(p)?.parent ?? null) {
      if (!open.has(p)) {
        open.add(p);
        changed = true;
      }
    }
    if (changed) this.expanded.set(open);
  }

  private rowOf(target: EventTarget | null): NaifTreeRow | null {
    if (!(target instanceof Element)) return null;
    const id = target.closest<HTMLElement>('.naif-tree__row')?.getAttribute('data-naif-id');
    const at = id === null || id === undefined ? undefined : this.at().get(id);
    return at === undefined ? null : this.rows()[at];
  }

  private go(index: number): void {
    const row = this.rows()[index];
    if (!row) return;
    this.activeId.set(row.id);
    this.scrollToActive('nearest');
  }

  private toggle(row: NaifTreeRow): void {
    if (!row.branch || this.query()) return;
    const open = new Set(this.expanded());
    if (row.open) open.delete(row.id);
    else open.add(row.id);
    this.expanded.set(open);
  }

  /** Choose a row: an object is selected; a group, a label, opens or closes. */
  private choose(row: NaifTreeRow): void {
    this.activeId.set(row.id);
    if (row.waiting) return;
    if (row.node.kind === 'group') {
      this.toggle(row);
      return;
    }
    this.selectedId.set(row.id);
    this.selectionChange.emit(row.node);
  }

  private domId(id: NaifTreeId): string {
    let key = this.keyOf.get(id);
    if (key === undefined) {
      key = this.nextKey++;
      this.keyOf.set(id, key);
    }
    return `${this.uid}-${key}`;
  }

  private afterRender(fn: () => void): void {
    this.cdr.markForCheck();
    afterNextRender({ write: fn }, { injector: this.injector });
  }

  /** Bring the active row into view once it is drawn. */
  private scrollToActive(align: 'nearest' | 'center'): void {
    const pending = this.scrollWanted;
    this.scrollWanted = pending === 'center' ? 'center' : align;
    if (pending) return;
    this.afterRender(() => {
      const how = this.scrollWanted ?? 'nearest';
      this.scrollWanted = null;
      this.scrollNow(how);
    });
  }

  private scrollNow(align: 'nearest' | 'center'): void {
    const row = this.active();
    const scroll = this.scrollRef()?.nativeElement;
    const sizer = this.sizerRef()?.nativeElement;
    if (!row || !scroll || !sizer) return;
    const h = this.rowHeight();
    const last = this.rows().length - 1;
    // The first and last rows bring the area's padding with them.
    const top = row.index === 0 ? 0 : sizer.offsetTop + row.index * h;
    const bottom = row.index === last ? scroll.scrollHeight : sizer.offsetTop + (row.index + 1) * h;
    if (scroll.scrollHeight > scroll.clientHeight + 1) {
      if (align === 'center')
        scroll.scrollTop = Math.max(0, top - (scroll.clientHeight - (bottom - top)) / 2);
      else if (top < scroll.scrollTop) scroll.scrollTop = top;
      else if (bottom > scroll.scrollTop + scroll.clientHeight)
        scroll.scrollTop = bottom - scroll.clientHeight;
    } else if (this.host.contains(this.doc.activeElement)) {
      // A tree as tall as its rows: the page scrolls instead — for the
      // keyboard in the tree, never on its own.
      this.doc.getElementById(this.domId(row.id))?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  private schedule(): void {
    if (this.frame !== null) return;
    const view = this.doc.defaultView;
    if (!view) return;
    const run = () => {
      this.frame = null;
      this.measure();
    };
    this.frame = view.requestAnimationFrame ? view.requestAnimationFrame(run) : setTimeout(run, 16);
  }

  private cancelFrame(): void {
    const view = this.doc.defaultView;
    if (this.frame === null || !view) return;
    if (view.cancelAnimationFrame && typeof this.frame === 'number')
      view.cancelAnimationFrame(this.frame);
    else clearTimeout(this.frame);
    this.frame = null;
  }

  /**
   * Which part of the rows is in view: the scroll area's view, cut to the
   * window's — so a tree with no height of its own draws only what the page
   * shows. Off screen, the area's own view. Nothing laid out: nothing known.
   */
  private measure(): void {
    const view = this.doc.defaultView;
    const scroll = this.scrollRef()?.nativeElement;
    const sizer = this.sizerRef()?.nativeElement;
    if (!view || !scroll || !sizer || !scroll.getClientRects().length) return;
    if (!this.themeRead) {
      this.themeRead = true;
      const px = parseFloat(view.getComputedStyle(scroll).getPropertyValue('--nf-tree-row'));
      if (px > 0) this.rowHeight.set(px);
    }
    const from = scroll.getBoundingClientRect().top + scroll.clientTop;
    const to = from + scroll.clientHeight;
    let a = Math.max(from, 0);
    let b = Math.min(to, view.innerHeight);
    if (b <= a) {
      a = from;
      b = from + Math.min(scroll.clientHeight, view.innerHeight);
    }
    const top = a - sizer.getBoundingClientRect().top;
    const height = b - a;
    const h = this.rowHeight();
    const now = this.view();
    // Only a change of rows draws again; a pixel of scroll does not.
    if (
      now &&
      Math.floor(now.top / h) === Math.floor(top / h) &&
      Math.ceil((now.top + now.height) / h) === Math.ceil((top + height) / h)
    )
      return;
    this.view.set({ top, height });
  }
}
