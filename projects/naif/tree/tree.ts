import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  LOCALE_ID,
  Signal,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  forwardRef,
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
import { NaifBadge, type NaifBadgeStatus } from '@akcelik/naif/badge';
import {
  type NaifStatus,
  type NaifStatusExtra,
  ɵnaifWarn as naifWarn,
  ɵnaifHeard as naifHeard,
} from '@akcelik/naif/core';
import { NaifDropdown, NaifMenuService } from '@akcelik/naif/dropdown';
import { NaifProblem, NaifEmptyState, NAIF_EMPTY_STATE_TEXT } from '@akcelik/naif/empty-state';
import { NAIF_KINDS } from '@akcelik/naif/glyph';
import { NaifIcon, type NaifIconBadge, type NaifIconMode } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NAIF_TREE_ROW_MENU, NaifTreeRowAction } from './tree-slots';
import {
  NaifTreeDropEvent,
  NaifTreeDropRefusal,
  NaifTreeHealth,
  NaifTreeId,
  NaifTreeIndex,
  NaifTreeMenuEvent,
  NaifTreeNodeData,
  NaifTreeNodeMenuFn,
  NaifTreePower,
  NaifTreeReach,
  NaifTreeRollup,
  NaifTreeRow,
  NaifTreeStateWords,
  naifTreeHealthy,
  naifTreeIndex,
  naifTreeKey,
  naifTreeOwnState,
  naifTreePending,
  naifTreeQuery,
  naifTreeReceded,
  naifTreeRows,
  naifTreeSeverity,
  naifTreeStopped,
  naifTreeWindow,
  NAIF_TREE_WAITING,
} from './tree-model';
import { NAIF_TREE_TEXT, NAIF_TREE_TEXT_EN, naifTreeStateText } from './tree-text';

/** A boolean input that also says whether it was given at all. */
const optionalBoolean = (value: unknown): boolean | undefined =>
  value === undefined || value === null ? undefined : booleanAttribute(value);

/** UIStruct's chevron label; taken, unused: the tree's arrow is the pointer's only (§14). */
const defaultChevronAriaLabel = (expanded: boolean, label: string): string =>
  `${expanded ? 'Collapse' : 'Expand'} ${label}`;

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
 * A node standing alone, outside a tree, draws itself in a tree of its own:
 * the node gives itself to that tree, and to nothing written in it.
 */
const NAIF_TREE_NODE_ALONE = new InjectionToken<NaifTreeNode>('NAIF_TREE_NODE_ALONE');

/** Content mode: the nodes written in a tree, read as the data the tree draws. */
interface Written {
  /** The roots, as data. */
  readonly roots: readonly NaifTreeNodeData[];
  /** The root components, as written. */
  readonly nodes: readonly NaifTreeNode[];
}

/** Content mode: which component wrote each row, by the key the index gives the row. */
interface Writers {
  /** Every key a node component wrote — its own row, or one under its `node` — and that component. */
  readonly by: ReadonlyMap<NaifTreeId, NaifTreeNode>;
  /** The rows that are a component's own: its `[naifTreeTrailing]` is drawn there. */
  readonly own: ReadonlyMap<NaifTreeId, NaifTreeNode>;
  /** The components written without `node`: their `expanded` is their row's. */
  readonly plain: ReadonlyMap<NaifTreeId, NaifTreeNode>;
}

const NOTHING_WRITTEN: Written = { roots: [], nodes: [] };
const NO_WRITERS: Writers = { by: new Map(), own: new Map(), plain: new Map() };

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
  /** The glyph's name; `null` draws none. */
  icon: string | null;
  /** Off, suspended, paused, not reached, or the whole tree stale: the name steps back. */
  receded: boolean;
  /** Out of reach: a line cuts the glyph — dashed when orphaned. Stale cuts nothing. */
  cut: 'unreachable' | 'orphaned' | null;
  /** Off or suspended (or the badge's off, paused): the off ring in the glyph's bottom corner. */
  stopped: boolean;
  /** The operator's mode: the maintenance glyph; `entering` is quieter. */
  mode: 'maintenance' | 'entering' | null;
  tag: { label: string; status: NaifBadgeStatus } | null;
  /** It can be picked up (`canDrag`). */
  drag: boolean;
  /** The dragged node may land on it now. */
  drop: boolean;
  selected: boolean;
  active: boolean;
  state: string | null;
  /** The signal's mark: a filled dot, a ring (trouble inside), a dashed ring (unknown). */
  mark: 'warning' | 'critical' | 'unknown' | null;
  ring: boolean;
  /** A closed branch with its own state and worse below it: that worse, as a ring beside (D-1). */
  inside: 'warning' | 'critical' | null;
  /**
   * How many below are in trouble, beside the ring of a closed branch
   * (K-72): a plain number; the colour stays in the ring.
   */
  issues: string | null;
  /** An open lazy branch whose children are asked for: `aria-busy`. */
  busy: boolean;
  /** The object has a menu (a row action is given; not a group, not a waiting line). */
  menu: boolean;
  /** What a screen reader hears after the name: ", Degraded, 1 issue inside, VLAN 210, 39". */
  said: string;
  /** A written node's `[naifTreeTrailing]`, drawn at the row's end. */
  trailing: TemplateRef<unknown> | null;
  count: string | null;
  /** The name around the filter's match. */
  parts: { before: string; hit: string; after: string } | null;
  /** The node's reach, for UIStruct's row classes (K-69): hooks, nothing draws them. */
  reach: NaifTreeReach;
  /** The ring that says what is worse under a closed branch: UIStruct's rollup (K-69). */
  rollup: 'warning' | 'critical' | null;
  /** The node's own state as its dot draws it: UIStruct's icon badge (K-69). */
  badge: 'warning' | 'critical' | 'unknown' | null;
}

/**
 * The inventory tree (spec §14): a deep inventory — datacenter, cluster,
 * host, virtual machine — told with thin joining lines in `line-divider`
 * rather than deep indents, trouble rising to the closed branch that hides
 * it, smooth at a thousand machines and more.
 *
 *   <naif-tree ariaLabel="Hosts and clusters" [nodes]="inventory"
 *              [(expandedIds)]="open" [(selectedId)]="selected" [(filter)]="q"
 *              (nodeActivate)="show($event)" />
 *
 * Rows are 30 px (`--nf-tree-row`); each level a 16 px column
 * (`--nf-tree-indent`) whose line, at the column's 7th pixel, runs the
 * row's height; the arrow turns over 140 ms (`--nf-motion-twist`); the glyph
 * is the card's (`NAIF_KINDS`); a host's name is mono. On the right the
 * signal: the node's own state as a dot, else — the branch closed — the
 * worst state below as a ring with how many are in trouble beside it
 * (K-72), and the count, while closed. The signal is
 * said, not read off the page: after the name, the node's states (reach,
 * mode, power, its icon's badge, its own state), how many below are in
 * trouble or not known while it is closed (", 3 issues inside, the worst
 * critical"), then its
 * meta, tag and count, each word once.
 *
 * - Selection: a click, Enter or Space selects (`selectedId`,
 *   `nodeActivate`); a node whose data says `active` is the selected one.
 *   A double click opens or closes. A group node (Nodes,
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
 * - Open branches (UIStruct): `expandedIds` holds them when it is given;
 *   unset, the tree keeps them, opening at first what says `expanded`.
 *   `(expandedChange)` gives every change, `(nodeToggled)` each user's.
 * - `nodeMenu` gives a node's menu from data (the ⋯, the right button,
 *   Shift+F10); `(nodeMenuSelect)` says what was chosen. A
 *   `naifTreeRowAction` template is the other way to write it.
 * - Drag and drop (UIStruct): `canDrag` says what can be picked up,
 *   `canDrop` where it may land — never on itself or under itself; a
 *   sentence refuses, shown beside the pointer and said. A closed branch
 *   held under a drag opens after `dragExpandDelay`.
 * - `stale` says the whole tree is out of date: once, above the rows and on
 *   the tree for a screen reader; every name steps back. The marks are
 *   from then: watch and critical stay, with the count of a closed
 *   branch; a healthy state is the unknown's ring, never healthy.
 * - A row steps back three ways, told apart on its glyph: out of reach
 *   (`reach` unreachable, orphaned) a line cuts it, dashed when orphaned;
 *   off or suspended (`power`) the off ring sits in its corner; stale
 *   (`reach`) leaves it as it is.
 * - Content mode (UIStruct): without `nodes`, the `naif-tree-node`s written
 *   in the tree are its nodes, nested as written. The tree reads them as
 *   data and draws them as it draws `nodes` — the same rows, marks,
 *   keyboard, selection and menu; each node's `[(expanded)]` is its row's.
 *   `nodes`, when given, wins.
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
  imports: [NaifIcon, NaifBadge, NaifEmptyState, NaifTreeName, NgTemplateOutlet],
  providers: [{ provide: NAIF_TREE_ROW_MENU, useFactory: () => signal<NaifDropdown | null>(null) }],
  viewProviders: [{ provide: NAIF_EMPTY_STATE_TEXT, useFactory: naifTreeStateText }],
  template: `@if (stale(); as why) {
      <p class="naif-tree__stale" aria-hidden="true">
        <span class="naif-tree__dot naif-tree__dot--unknown"></span>{{ why }}
      </p>
    }
    @if (problemLine(); as p) {
      <div class="naif-tree__problem">
        <naif-empty-state
          [titleLevel]="null"
          [variant]="p.kind === 'partial' ? 'partial' : 'stale'"
          noun="objects"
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
    @if (rows().length) {
      <div
        #scroll
        class="naif-tree__scroll"
        [class.naif-tree__scroll--keys]="keys()"
        role="tree"
        tabindex="0"
        [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || boundLabel() || null"
        [attr.aria-description]="stale() || null"
        [attr.aria-activedescendant]="activeDom()"
        (keydown)="onKeydown($event)"
        (click)="onClick($event)"
        (dblclick)="onDblclick($event)"
        (focus)="onFocus()"
        (blur)="focused.set(false)"
        (pointerdown)="keys.set(false)"
        (contextmenu)="onContextMenu($event)"
        (dragstart)="onDragStart($event)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
        (dragend)="endDrag()"
      >
        <div #sizer class="naif-tree__rows" [style.height.px]="rows().length * rowHeight()">
          @for (d of drawn(); track d.row.id) {
            <!-- naif-tnode__*: UIStruct's classes for the same parts, hooks
                 for the apps written on it (K-69); no style reads them. -->
            <div
              class="naif-tree__row naif-tnode__row"
              role="treeitem"
              [id]="d.dom"
              [attr.data-naif-id]="d.row.id"
              [attr.data-node-id]="d.row.id"
              [class.naif-tnode__row--stale]="d.reach === 'stale' || !!stale()"
              [class.naif-tnode__row--unreachable]="
                d.reach === 'unreachable' || d.reach === 'orphaned'
              "
              [class.naif-tnode__row--orphaned]="d.reach === 'orphaned'"
              [style.top.px]="d.top"
              [class.naif-tree__row--group]="d.group"
              [class.naif-tree__row--off]="d.receded"
              [class.naif-tree__row--drop]="d.drop"
              [attr.draggable]="d.drag ? 'true' : null"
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
              <span
                class="naif-tree__twist"
                [class.naif-tree__twist--on]="d.row.branch"
                [class.naif-tnode__chevron]="d.row.branch"
                [class.naif-tnode__chevron--open]="d.row.branch && d.row.open"
              >
                @if (d.row.branch) {
                  <naif-icon name="chev-r" [size]="12" />
                }
              </span>
              @if (!d.group && !d.row.waiting && d.icon) {
                <naif-icon
                  class="naif-tree__glyph"
                  [class.naif-tree__glyph--cut]="!!d.cut"
                  [class.naif-tree__glyph--orphaned]="d.cut === 'orphaned'"
                  [name]="d.icon"
                  weight="glyph"
                  [lifecycle]="d.stopped ? 'off' : 'none'"
                />
              }
              @if (d.parts; as p) {
                <span
                  class="naif-tree__name naif-tnode__label"
                  dir="auto"
                  [class.naif-tree__name--mono]="d.mono"
                  [attr.lang]="d.group ? text.lang : null"
                  [naifTreeName]="d.row.node.label"
                  [naifTreeNameActive]="d.active && keys() && focused()"
                  >{{ p.before }}<mark class="naif-tree__mark">{{ p.hit }}</mark
                  >{{ p.after }}</span
                >
              } @else {
                <span
                  class="naif-tree__name naif-tnode__label"
                  dir="auto"
                  [class.naif-tree__name--mono]="d.mono"
                  [attr.lang]="d.group ? text.lang : null"
                  [naifTreeName]="d.row.node.label"
                  [naifTreeNameActive]="d.active && keys() && focused()"
                  >{{ d.row.node.label }}</span
                >
              }
              @if (d.said) {
                <span class="naif-tree__sr">{{ d.said }}</span>
              }
              @if (d.mark || d.inside || d.count || d.row.node.meta || d.mode || d.tag) {
                <span class="naif-tree__signal" aria-hidden="true">
                  @if (d.mode) {
                    <naif-icon
                      class="naif-tree__mode naif-icon__mode"
                      [class.naif-tree__mode--entering]="d.mode === 'entering'"
                      [class.naif-icon__mode--maintenance]="d.mode === 'maintenance'"
                      [class.naif-icon__mode--maintenanceEntering]="d.mode === 'entering'"
                      name="maintenance"
                      [size]="12"
                    />
                  }
                  @if (d.mark) {
                    <span
                      class="naif-tree__dot naif-tree__dot--{{ d.mark }}"
                      [class.naif-tree__dot--ring]="d.ring"
                      [class.naif-icon__badge]="!!d.badge"
                      [class.naif-icon__badge--warning]="d.badge === 'warning'"
                      [class.naif-icon__badge--critical]="d.badge === 'critical'"
                      [class.naif-icon__badge--unknown]="d.badge === 'unknown'"
                      [class.naif-tnode__rollup]="d.ring && !!d.rollup"
                      [class.naif-tnode__rollup--warning]="d.ring && d.rollup === 'warning'"
                      [class.naif-tnode__rollup--critical]="d.ring && d.rollup === 'critical'"
                    ></span>
                  }
                  @if (d.inside) {
                    <span
                      class="naif-tree__dot naif-tree__dot--{{
                        d.inside
                      }} naif-tree__dot--ring naif-tnode__rollup"
                      [class.naif-tnode__rollup--warning]="d.inside === 'warning'"
                      [class.naif-tnode__rollup--critical]="d.inside === 'critical'"
                    ></span>
                  }
                  @if (d.issues) {
                    <span class="naif-tree__issues">{{ d.issues }}</span>
                  }
                  @if (d.row.node.meta) {
                    <span class="naif-tree__meta naif-tnode__meta">{{ d.row.node.meta }}</span>
                  }
                  @if (d.tag; as t) {
                    <naif-badge [status]="t.status">{{ t.label }}</naif-badge>
                  }
                  @if (d.count) {
                    <span class="naif-tree__count">{{ d.count }}</span>
                  }
                </span>
              }
              @if (d.trailing; as t) {
                <span class="naif-tree__trailing"><ng-container [ngTemplateOutlet]="t" /></span>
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
            label: text.actionsFor(node.label),
          }"
        />
      }
    }
    @if (refusal(); as r) {
      <p class="naif-tree__refusal" aria-hidden="true" [style.top.px]="r.y" [style.left.px]="r.x">
        {{ r.reason }}
      </p>
    }
    <div class="naif-tree__sr" aria-live="assertive">{{ refusalSaid() }}</div>
    <div class="naif-tree__none" [attr.lang]="text.lang" aria-live="polite">
      @if (!list().length && problem()?.kind === 'error') {
        @let p = problem()!;
        <naif-empty-state
          [titleLevel]="null"
          variant="error"
          noun="objects"
          [description]="p.description ?? ''"
          [source]="p.source ?? ''"
          [errorKind]="p.errorKind ?? ''"
          [requestId]="p.requestId ?? ''"
          [retryable]="(p.retryable ?? true) && retryHeard()"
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
    </div>
    <!-- The nodes written in the tree (naif-tree-node) are read, not set
         down here: the tree draws their rows as it draws nodes. -->
    <ng-template><ng-content /></ng-template>`,
  host: {
    class: 'naif-tree',
    '[class.naif-tree--framed]': 'framedNow()',
    '[class.naif-tree--stale]': '!!stale()',
    '[attr.data-naif-density]': 'density()',
    '[style.max-height.px]': 'maxHeight()',
  },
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
      /* Framed (a picker in a dialog): a sheet lifted by its shadow (K-80). */
      .naif-tree--framed {
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
      }
      /* The whole tree is out of date: said once, above the rows, as a
         caption with the unknown's ring — nothing here is an alarm. */
      .naif-tree__stale {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
        margin: 0;
        padding-block: 6px;
        padding-inline: 10px;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-secondary);
        background: var(--nf-surface-band);
      }
      .naif-tree--stale .naif-tree__name {
        color: var(--nf-text-tertiary);
      }
      /* What a drop was refused for, beside the pointer: a layer — the
         sheet and its mat (K-9), never under the pointer. */
      .naif-tree__refusal {
        position: fixed;
        z-index: var(--nf-z-tooltip);
        max-inline-size: 260px;
        margin: 0;
        padding-block: 6px;
        padding-inline: 10px;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-primary);
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-overlay-shadow);
        pointer-events: none;
      }
      .naif-tree__mode {
        color: var(--nf-text-secondary);
      }
      .naif-tree__mode--entering {
        color: var(--nf-text-tertiary);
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
      /* Where a dragged node may land: the place of the act, the quiet
         accent plate (K-8). */
      .naif-tree__row--drop,
      .naif-tree__row--drop:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-accent-plate);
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
      /* Three ways a row steps back, told apart on the glyph. Out of reach:
         the glyph steps back too and a line cuts it, so the part of the
         tree still heard from reads at a glance; orphaned (its parent no
         longer knows it) is cut with a dashed line. Off and suspended: the
         off ring in its bottom corner (the icon's own mark). Stale: the
         glyph as it is — it answered, only the age of what the row says is
         in doubt. The marks at the row's end stay as last known. */
      .naif-tree__glyph--cut {
        position: relative;
        color: var(--nf-text-tertiary);
      }
      .naif-tree__glyph--cut::after {
        content: '';
        position: absolute;
        inset-inline: -2px;
        inset-block-start: 50%;
        border-block-start: 1px solid var(--nf-text-secondary);
        transform: rotate(-45deg);
      }
      .naif-tree__glyph--orphaned::after {
        border-block-start-style: dashed;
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
      /* A written node's own words at the row's end ([naifTreeTrailing]):
         after the signal, as far from the name; nothing written, nothing. */
      .naif-tree__trailing {
        display: inline-flex;
        flex: none;
        align-items: center;
        gap: 8px;
        margin-inline-start: 10px;
      }
      .naif-tree__trailing:empty {
        display: none;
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
      .naif-tree__meta,
      .naif-tree__issues {
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      /* How many are in trouble under a closed branch, against its ring
         (K-72): 4 px from it, not the 8 between the signal's parts, so the
         two read as one mark. No colour: the ring carries the state; the
         number is ink, a step stronger than the meta beside it. */
      .naif-tree__issues {
        margin-inline-start: calc(var(--nf-space-4) - 8px);
        color: var(--nf-text-secondary);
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
        .naif-tree--framed {
          border-color: CanvasText;
        }
        .naif-tree__more {
          border: 1px solid ButtonText;
        }
        .naif-tree__row--drop {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-tree__refusal {
          border: 1px solid CanvasText;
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
        .naif-tree__row--selected :is(.naif-tree__count, .naif-tree__meta, .naif-tree__issues) {
          color: HighlightText;
        }
        .naif-tree__row--selected .naif-tree__guide::before,
        .naif-tree__row--selected .naif-tree__guide::after,
        .naif-tree__row--selected .naif-tree__glyph--cut::after {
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
export class NaifTree implements AfterContentChecked {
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
  /** The roots; each node's `children` below it. Keys are unique within the tree. */
  readonly nodes = input<readonly NaifTreeNodeData[] | null>(null);
  /**
   * Two-way: `[(expandedIds)]`, the keys of the open nodes. Given, it alone
   * says what is open, and the tree's changes are written back to it; unset,
   * the tree keeps them, opening at first the nodes that say `expanded`.
   */
  readonly expandedIds = model<string[] | null>(null);
  /** Every key open, after any change: a user's, `reveal`, `collapseAll`, `expandAll`. */
  readonly expandedChange = output<string[]>();
  /** The user opened or closed a node. */
  readonly nodeToggled = output<{ node: NaifTreeNodeData; expanded: boolean }>();
  /** Two-way: `[(selectedId)]`, the chosen object. */
  readonly selectedId = model<NaifTreeId | null>(null);
  /** Two-way: `[(filter)]`, what the navigator's field says. "Clear filter" empties it. */
  readonly filter = model('');
  /** The kinds whose names are mono 12.5 (spec §14: hosts). */
  readonly monoKinds = input<readonly string[]>(['host']);
  /** The tree's accessible name: the view's ("Hosts and clusters"). */
  readonly ariaLabel = input<string | null>(null);
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input<string | null>(null, {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /**
   * A name bound as `[attr.aria-label]` on the tree's element. UIStruct's
   * tree element is its `role="tree"`, so its apps name it there; here the
   * tree is an element inside, so the name moves to it and leaves the host,
   * where it would name nothing (K-69).
   */
  protected readonly boundLabel = signal<string | null>(null);
  /**
   * `comfortable` or `compact`, written as `data-naif-density`; unset
   * follows the page. The rows stay 30 px in both (spec §14).
   */
  readonly density = input<'comfortable' | 'compact' | null>(null);
  /** The tree draws no frame of its own; `false` closes it in `line-frame` (a picker in a dialog). */
  readonly flush = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** UIStruct's name for {@link flush}, the other way round: `framed` is `[flush]="false"`. */
  readonly framed = input(false, { transform: booleanAttribute });
  protected readonly framedNow = computed(() => {
    const flush = this.flush();
    return flush === undefined ? this.framed() : !flush;
  });
  /** The tallest the tree grows, px; it scrolls inside. */
  readonly maxHeight = input<number | null>(null);
  /** A row's documented look — `hover`, `focus` — written as `data-naif-state`. */
  readonly rowState = input<((node: NaifTreeNodeData) => string | null | undefined) | null>(null);
  /** An object was chosen — a click, Enter or Space — even the one already selected. */
  readonly nodeActivate = output<NaifTreeNodeData>();
  /** UIStruct's name for {@link nodeActivate}; both are emitted. */
  readonly nodeActivated = output<NaifTreeNodeData>();
  /**
   * `(loadChildren)`: a branch whose children are not read (`hasChildren`)
   * was opened (D-5): fetch them and give them in `nodes`. Asked once per
   * opening; "Loading…" stands in their place meanwhile.
   */
  readonly loadChildren = output<NaifTreeNodeData>();
  private readonly asked = new Set<NaifTreeId>();
  /** The words under an open branch while its children are read; the tree's words (`loading`) unset. */
  readonly loadingLabel = input<string | undefined>(undefined);
  /** What each state is called after a node's name; over the tree's words (`stateWords`). */
  readonly stateWords = input<NaifTreeStateWords | null>(null);
  protected readonly words = computed<NaifTreeStateWords>(() => ({
    ...this.text.stateWords,
    ...(this.stateWords() ?? {}),
  }));
  /**
   * The whole tree is out of date, and why ("Not current since 14:02"), or
   * `null` while it is live: said once above the rows and on the tree;
   * every name steps back. The marks are from then (UIStruct): watch and
   * critical stay, with what a closed branch counts; a healthy state is
   * the unknown's ring.
   */
  readonly stale = input<string | null>(null);
  /**
   * UIStruct's label for a node's chevron button. Taken, unused: the
   * tree's arrow is the pointer's alone, the keyboard opens with → (§14).
   */
  readonly chevronAriaLabel =
    input<(expanded: boolean, label: string) => string>(defaultChevronAriaLabel);

  // ── drag and drop (UIStruct) ──
  /** What can be picked up; unset, nothing. */
  readonly canDrag = input<((node: NaifTreeNodeData) => boolean) | null>(null);
  /**
   * Where the dragged node may land: `true`, or `false`, or a sentence that
   * refuses and says why. Never on itself, never under itself. Unset,
   * nothing takes a drop.
   */
  readonly canDrop = input<
    ((source: NaifTreeNodeData, target: NaifTreeNodeData) => boolean | string) | null
  >(null);
  /** How long a closed branch is held under a drag before it opens, ms. */
  readonly dragExpandDelay = input(700);
  /** A drop was taken. */
  readonly nodeDrop = output<NaifTreeDropEvent>();
  /** `canDrop` refused with a sentence: once per target. */
  readonly dropRefused = output<NaifTreeDropRefusal>();
  private readonly dragSource = signal<NaifTreeId | null>(null);
  private readonly dropTarget = signal<NaifTreeId | null>(null);
  protected readonly refusal = signal<{ reason: string; x: number; y: number } | null>(null);
  protected readonly refusalSaid = signal('');
  private refusedAt: NaifTreeId | null = null;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private holdAt: NaifTreeId | null = null;

  /** A node's menu, from data: the ⋯, the right button, Shift+F10. */
  readonly nodeMenu = input<NaifTreeNodeMenuFn | null>(null);
  /** An entry of a node's menu was chosen. */
  readonly nodeMenuSelect = output<NaifTreeMenuEvent>();
  private readonly menus = inject(NaifMenuService);

  // ── the objects' menu (D-5) ──
  protected readonly rowAction = contentChild(NaifTreeRowAction);
  private readonly rowMenu = inject(NAIF_TREE_ROW_MENU, { self: true });
  /** The row the menu was last asked for, and its node then. */
  private readonly menuOf = signal<{ id: NaifTreeId; node: NaifTreeNodeData } | null>(null);
  /**
   * The object the menu is drawn for, as the data has it now — a live
   * update under an open menu reaches it; the menu is made once it is
   * asked for.
   */
  protected readonly menuNode = computed(() => {
    const of = this.menuOf();
    return of ? (this.index().entries.get(of.id)?.node ?? of.node) : null;
  });
  /** The row whose menu is open. */
  protected readonly menuFor = signal<NaifTreeId | null>(null);
  /**
   * A read that failed or answered in part (spec §19; review R-29, R-7):
   * with no objects the error stands in the tree's place; with the tree on
   * screen a failed refresh keeps it under a line with "as of" and Retry
   * now, its marks as last known — as under `stale`: watch and critical
   * stay, a healthy state is the unknown's dashed ring; a partial answer
   * warns above the live tree. `(retry)` asks again; Retry is offered only
   * while the page listens to it.
   */
  readonly problem = input<NaifProblem | null>(null);
  readonly retry = output<void>();
  protected readonly heard = naifHeard(this.retry);
  /** The page listens to `(retry)`; read at each check, listeners come before it. */
  protected retryHeard(): boolean {
    return this.heard.observed;
  }

  // ── content mode (UIStruct's strct-tree-node) ──
  /** Every node written in the tree, at any depth, in the order written. */
  private readonly projected = contentChildren<NaifTreeNode>(
    forwardRef(() => NaifTreeNode),
    { descendants: true },
  );
  /** The node this tree draws for, when it stands alone outside a tree. */
  private readonly alone = inject(NAIF_TREE_NODE_ALONE, { optional: true });
  /**
   * The written nodes as data — the roots, then each node's own nested in
   * it — and the component behind every key. Nothing while `nodes` is given.
   * A node's `expanded` is not in its data, so opening one draws again
   * without reading the tree anew.
   */
  private readonly written = computed<Written>(() => {
    if (this.nodes() != null) return NOTHING_WRITTEN;
    const roots = this.alone ? [this.alone] : this.projected().filter((n) => !n.parent);
    if (!roots.length) return NOTHING_WRITTEN;
    return { roots: roots.map((r) => r.drawnData()), nodes: roots };
  });
  /**
   * The component behind every key the written nodes draw. Keyed as the
   * index keys the rows: a node of a `node` without an id has its path
   * when its label is repeated.
   */
  private readonly writers = computed<Writers>(() => {
    const { nodes } = this.written();
    if (!nodes.length) return NO_WRITERS;
    const keys = this.index().keys;
    const keyOf = (data: NaifTreeNodeData) => keys.get(data) ?? naifTreeKey(data);
    const by = new Map<NaifTreeId, NaifTreeNode>();
    const own = new Map<NaifTreeId, NaifTreeNode>();
    const plain = new Map<NaifTreeId, NaifTreeNode>();
    const below = (data: NaifTreeNodeData, writer: NaifTreeNode) => {
      const key = keyOf(data);
      if (!by.has(key)) by.set(key, writer);
      for (const child of data.children ?? []) below(child, writer);
    };
    const visit = (node: NaifTreeNode) => {
      const data = node.drawnData();
      const key = keyOf(data);
      if (!own.has(key)) own.set(key, node);
      if (node.node()) return below(data, node);
      if (!by.has(key)) by.set(key, node);
      plain.set(key, node);
      for (const child of node.contentChildNodes()) visit(child);
    };
    for (const root of nodes) visit(root);
    return { by, own, plain };
  });
  /** The written nodes that say `expanded`. */
  private readonly writtenOpen = computed(() => {
    const open = new Set<NaifTreeId>();
    for (const [id, node] of this.writers().plain) if (node.expanded()) open.add(id);
    return open;
  });
  /** The written nodes met so far, and the `id`s of those that were open. */
  private readonly metNodes = new WeakSet<NaifTreeNode>();
  private readonly openWritten = new Set<NaifTreeId>();
  /**
   * A live update keeps the open branches (spec §14): a written node drawn
   * anew under an `id` that was open opens again. Only nodes given an `id`
   * are remembered; one of its own dies with its component.
   */
  private readonly keepWrittenOpen = effect(() => {
    const states = [...this.writers().plain].map(([id, node]) => ({
      id,
      node,
      on: node.expanded(),
    }));
    untracked(() => {
      if (this.expandedIds() != null) return;
      for (const { id, node, on } of states) {
        if (node.id() === undefined) continue;
        const fresh = !this.metNodes.has(node);
        this.metNodes.add(node);
        if (fresh && !on && this.openWritten.has(id)) node.expanded.set(true);
        else if (on) this.openWritten.add(id);
        else this.openWritten.delete(id);
      }
    });
  });

  /** The roots — `nodes`, else the nodes written in the tree — `[]` for none. */
  protected readonly list = computed(() => this.nodes() ?? this.written().roots);
  /** A refresh failed with the tree on screen, or the tree is stale: what it shows is from then. */
  protected readonly failed = computed(
    () => (this.problem()?.kind === 'error' && this.list().length > 0) || !!this.stale(),
  );
  protected readonly problemLine = computed(() => {
    const p = this.problem();
    return p && (p.kind === 'partial' || this.list().length > 0) ? p : null;
  });

  private readonly scrollRef = viewChild<ElementRef<HTMLElement>>('scroll');
  private readonly sizerRef = viewChild<ElementRef<HTMLElement>>('sizer');

  // ── the data, read once per change ──
  /** Parents, depths, lower-cased names and the rollup: per change of `nodes`, never per render. */
  protected readonly index = computed(() => naifTreeIndex(this.list()));
  /** What the user opened or closed, over what the data says (`expanded`), while `expandedIds` is unset. */
  private readonly overrides = signal<ReadonlyMap<NaifTreeId, boolean>>(new Map());
  /**
   * The open branches: `expandedIds`, else the data's `expanded` — and the
   * written nodes' — with the user's changes.
   */
  protected readonly open = computed<ReadonlySet<NaifTreeId>>(() => {
    const ids = this.expandedIds();
    if (ids != null) return new Set(ids);
    const set = new Set(this.index().expanded);
    for (const id of this.writtenOpen()) set.add(id);
    for (const [id, on] of this.overrides()) {
      if (on) set.add(id);
      else set.delete(id);
    }
    return set;
  });
  /** The filter in effect: lower-cased, 120 ms after the last key. */
  private readonly query = signal('');
  /** …and as typed, for the no-match line. */
  protected readonly queryText = signal('');
  protected readonly rows = computed(() => naifTreeRows(this.index(), this.open(), this.query()));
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
    // So does a dragged row: its element ends the drag.
    const source = this.dragSource();
    const at = source === null ? undefined : this.at().get(source);
    if (at !== undefined && (at < start || at >= end) && at !== active?.index) list.push(rows[at]);
    return list;
  });
  protected readonly drawn = computed<Drawn[]>(() => {
    const selected = this.selectedId();
    const active = this.active()?.id ?? null;
    const mono = this.mono();
    const state = this.rowState();
    const h = this.rowHeight();
    const failed = this.failed();
    const rowAction = !!this.rowAction();
    const treeMenu = !!this.nodeMenu();
    const { by: writers, own: written } = this.writers();
    const canDrag = this.canDrag();
    const target = this.dropTarget();
    const words = this.words();
    const loading = this.loadingLabel() ?? this.text.loading;
    const kinds = NAIF_KINDS as Readonly<Record<string, { icon: string }>>;
    const entries = this.index().entries;
    return this.shown().map((shownRow) => {
      // The waiting line says the tree's own word.
      const row = shownRow.waiting
        ? { ...shownRow, node: { ...shownRow.node, label: loading } }
        : shownRow;
      const node = row.node;
      const group = node.kind === 'group';
      const closed = row.branch && !row.open;
      const below = entries.get(row.id);
      let mark: Drawn['mark'] = null;
      let ring = false;
      let inside: Drawn['inside'] = null;
      const ownState = naifTreeOwnState(node);
      // A reading that is not current — the whole tree's (stale, a refresh
      // that failed) or the node's own (its reach) — keeps what it last
      // knew: an alarm twenty minutes old is still an alarm, and the
      // receded row says how old it is. Watch and critical stay, and so does
      // what is in trouble under a closed branch. Only health is not
      // vouched for: a healthy state is the unknown's ring (§9).
      const old = failed || (!!node.reach && node.reach !== 'ok');
      const doubted = old && naifTreeHealthy(node);
      const known = doubted ? 'unknown' : ownState;
      // What is said of the node, each word once: its own states, what is
      // inside it while it is closed, then its meta, tag and count. The
      // signal is hidden from the ear; this says all of it.
      const heard = new Set<string>();
      const word = (text: string): string => {
        heard.add(text.toLocaleLowerCase());
        return this.text.state(text);
      };
      const told = new Set<string>();
      const say = (key: string | undefined): string => {
        const found = key && !told.has(key) ? words[key as keyof NaifTreeStateWords] : undefined;
        if (key) told.add(key);
        return found ? word(found) : '';
      };
      // The own states in UIStruct's order: can it be reached, what was it
      // put in, is it on, what its icon says, then its state — or
      // `stateLabel`, all of it.
      let lead = '';
      if (node.stateLabel === undefined) {
        if (node.reach !== 'ok') lead += say(node.reach);
        if (node.mode !== 'none') lead += say(node.mode);
        if (node.power !== 'on') lead += say(node.power);
        // A healthy badge that is not current is not said: it is unknown.
        if (
          node.badge !== 'none' &&
          node.badge !== 'inherit' &&
          node.badge !== ownState &&
          !(doubted && node.badge === 'success')
        )
          lead += say(node.badge);
      } else if (node.stateLabel) lead = word(node.stateLabel);
      let said = lead;
      const own = naifTreeSeverity(known);
      if (own) {
        mark = known as 'warning' | 'critical' | 'unknown';
        if (node.stateLabel === undefined)
          said += node.statusText && !doubted ? word(node.statusText) : say(mark);
        // A closed node keeps its own state and still says what worse is
        // under it (D-1; UIStruct d2f0515): the ring stands beside the dot.
        if (closed && row.worst > own && row.worst >= 2) {
          inside = row.worst === 3 ? 'critical' : 'warning';
          said += this.insideSaid('issue', below?.issues ?? 0, inside, words[inside]);
        }
      } else if (closed && row.worst === 1) {
        // Nothing worse below, but something not known: the dashed ring (K-23).
        mark = 'unknown';
        said += this.insideSaid('unknown', below?.unknowns ?? 0);
      } else if (closed && row.worst) {
        const worst = row.worst === 3 ? 'critical' : 'warning';
        mark = worst;
        ring = true;
        said += this.insideSaid('issue', below?.issues ?? 0, worst, words[worst]);
      }
      const count = closed && node.count !== undefined ? this.numbers.format(node.count) : null;
      // The ring's number: what it says, counted (K-72).
      const troubled = inside || (ring && mark !== 'unknown') ? (below?.issues ?? 0) : 0;
      // The rest of the signal, in the order it is drawn.
      for (const shown of [node.meta, node.tag?.label, count])
        if (shown && !heard.has(shown.toLocaleLowerCase())) said += word(shown);
      const m = row.match;
      const object = !group && !row.waiting;
      return {
        row,
        dom: this.domId(row.id),
        top: row.index * h,
        group,
        mono: !!node.kind && mono.has(node.kind),
        icon: node.icon ?? (node.kind ? (kinds[node.kind]?.icon ?? node.kind) : null),
        receded: naifTreeReceded(node),
        cut: node.reach === 'unreachable' || node.reach === 'orphaned' ? node.reach : null,
        stopped: naifTreeStopped(node),
        mode:
          node.mode === 'maintenance'
            ? 'maintenance'
            : node.mode === 'maintenanceEntering'
              ? 'entering'
              : null,
        tag: node.tag ? { label: node.tag.label, status: node.tag.status ?? 'neutral' } : null,
        drag: object && !!canDrag?.(node),
        drop: row.id === target,
        selected: !group && row.id === selected,
        active: row.id === active,
        state: state?.(node) || null,
        mark,
        ring,
        inside,
        busy: !!node.loading || (row.branch && row.open && naifTreePending(node)),
        menu: object && (rowAction || treeMenu || !!writers.get(row.id)?.nodeMenu()),
        said,
        trailing: written.get(row.id)?.trailing() ?? null,
        count,
        parts: m
          ? {
              before: node.label.slice(0, m[0]),
              hit: node.label.slice(m[0], m[1]),
              after: node.label.slice(m[1]),
            }
          : null,
        reach: node.reach ?? 'ok',
        rollup: inside ?? (ring && (mark === 'warning' || mark === 'critical') ? mark : null),
        issues: troubled ? this.numbers.format(troubled) : null,
        badge: own ? mark : null,
      };
    });
  });

  /**
   * What a closed branch says of what it hides, counted, and for trouble
   * how bad the worst of it is: ", 3 issues inside, the worst critical"
   * (K-77). An app that gave its own `issueInside` (or `unknownInside`)
   * and not the counted words — written before there were any — hears its
   * own word, as before.
   */
  private insideSaid(
    kind: 'issue' | 'unknown',
    count: number,
    worst?: 'critical' | 'warning',
    worstText?: string,
  ): string {
    const t = this.text;
    const en = NAIF_TREE_TEXT_EN;
    const [word, counted, enWord, enCounted] =
      kind === 'issue'
        ? [t.issueInside, t.issueInsideCount, en.issueInside, en.issueInsideCount]
        : [t.unknownInside, t.unknownInsideCount, en.unknownInside, en.unknownInsideCount];
    if (!counted || (word !== enWord && counted === enCounted)) return word;
    return counted(count, this.numbers.format(count), worst, worstText);
  }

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
      const open = this.open();
      const entries = this.index().entries;
      untracked(() => {
        for (const id of [...this.asked]) {
          const node = entries.get(id)?.node;
          if (!open.has(id) || !node || !naifTreePending(node)) this.asked.delete(id);
        }
        for (const id of open) {
          const node = entries.get(id)?.node;
          if (!node || !naifTreePending(node) || this.asked.has(id)) continue;
          this.asked.add(id);
          this.loadChildren.emit(node);
        }
      });
    });

    // The data names the selected node (`active`, UIStruct): it is the selection.
    effect(() => {
      const id = this.index().active;
      if (id !== null && untracked(this.selectedId) !== id) this.selectedId.set(id);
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
      this.stopHold();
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

  /**
   * @internal Whether a node is open (UIStruct: what a node asks its tree).
   */
  isNodeOpen(node: NaifTreeNodeData): boolean {
    return this.open().has(this.keyOfNode(node));
  }

  /**
   * @internal Open or close a branch, as its arrow does, and say so
   * (UIStruct: a node's `toggle()`). A leaf has nothing to open.
   */
  toggleNode(node: NaifTreeNodeData): void {
    this.toggleKey(this.keyOfNode(node));
  }

  /**
   * @internal A node's key in this tree: its `id`, its label, or — a label
   * repeated without ids — its path (`NaifTreeIndex.keys`).
   */
  keyOfNode(node: NaifTreeNodeData): NaifTreeId {
    return this.index().keys.get(node) ?? naifTreeKey(node);
  }

  private toggleKey(id: NaifTreeId): void {
    const known = this.index().entries.get(id)?.node;
    if (!known || !(known.children?.length || known.hasChildren)) return;
    const open = new Set(this.open());
    const expanded = !open.has(id);
    if (expanded) open.add(id);
    else open.delete(id);
    this.setOpen(open);
    this.nodeToggled.emit({ node: known, expanded });
  }

  /** @internal The row drawn for a key, or `null` while it is not drawn (closed away, out of view). */
  rowElOf(id: NaifTreeId): HTMLElement | null {
    const key = this.keyOf.get(id);
    return key === undefined ? null : this.host.querySelector<HTMLElement>(`#${this.uid}-${key}`);
  }

  /** Close every branch ("collapse all"). The active row climbs to its root. */
  collapseAll(): void {
    if (this.open().size) this.setOpen(new Set());
    if (this.activeId() !== null) this.scrollToActive('nearest');
  }

  /** Open every branch. */
  expandAll(): void {
    const all = new Set<NaifTreeId>();
    for (const [id, entry] of this.index().entries) if (entry.node.children?.length) all.add(id);
    this.setOpen(all);
  }

  /**
   * A name bound on the tree's element is read once the page has written it
   * — content hooks run after the page's bindings, on the server too — and
   * moves to the `role="tree"`.
   */
  ngAfterContentChecked(): void {
    const label = this.host.getAttribute('aria-label');
    if (label === null) return;
    this.host.removeAttribute('aria-label');
    this.boundLabel.set(label);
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
    // The focus stays on the tree, so a key comes from it; one sent from a
    // row — by a script, or from a control in a row's trailing slot — is
    // that row's, as it was in UIStruct's tree, where each row took focus.
    const from = this.rowOf(event.target);
    if (from && from.id !== this.active()?.id) this.activeId.set(from.id);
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
      if (rows[i].node.label.toLocaleLowerCase(lang).startsWith(word)) {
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
    if (!row || !this.hasMenu(row.id) || row.waiting || row.node.kind === 'group') return;
    event.preventDefault();
    this.openMenu(row, null, { x: event.clientX, y: event.clientY });
  }

  private hasMenu(id: NaifTreeId): boolean {
    return !!this.rowAction() || !!this.menuFrom(id);
  }

  /**
   * A row's menu from data: the `nodeMenu` of the node that wrote it, else
   * — unless a `naifTreeRowAction` template is the tree's menu — the tree's.
   */
  private menuFrom(id: NaifTreeId): NaifTreeNodeMenuFn | null {
    return this.writers().by.get(id)?.nodeMenu() ?? (this.rowAction() ? null : this.nodeMenu());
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
    if (!this.hasMenu(row.id) || row.waiting || row.node.kind === 'group') return;
    this.activeId.set(row.id);
    const id = row.id;
    if (this.menuFrom(id)) {
      // A menu from data: the menu service's, at the pointer or beside the
      // row. It is worked out for this row alone, once asked for — never
      // for every row drawn — and follows its source while it is open: the
      // node refreshed under it, a `nodeMenu` given anew, the signals the
      // function reads (rights that arrive after the menu opened).
      const current = () => this.index().entries.get(id)?.node ?? row.node;
      const items = computed(() => {
        const fn = this.menuFrom(id);
        return fn ? fn(current()) : [];
      });
      const dom = this.domId(id);
      this.afterRender(() => {
        const at = anchor?.isConnected ? anchor : this.host.querySelector<HTMLElement>(`#${dom}`);
        this.menus.ɵopen(
          {
            ...(point ? point : { anchor: at ?? undefined }),
            items: untracked(items),
            // The node as the data has it when an entry runs.
            get data() {
              return untracked(current);
            },
            onSelect: (item) => {
              const node = untracked(current);
              untracked(this.writers).by.get(id)?.menuChosen({ node, item });
              this.nodeMenuSelect.emit({ node, item });
            },
          },
          this.scrollRef()?.nativeElement ?? null,
          items,
        );
      });
      return;
    }
    this.menuOf.set({ id, node: row.node });
    this.menuFor.set(id);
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
    const open = new Set(this.open());
    let changed = false;
    for (let p = entries.get(id)?.parent ?? null; p !== null; p = entries.get(p)?.parent ?? null) {
      if (!open.has(p)) {
        open.add(p);
        changed = true;
      }
    }
    if (changed) this.setOpen(open);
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
    this.toggleKey(row.id);
  }

  /**
   * The open branches change: written to `expandedIds` when it is given,
   * else kept as the user's changes over the data's `expanded`; a written
   * node's own `expanded` follows its row either way. Said with
   * `(expandedChange)`.
   */
  private setOpen(next: ReadonlySet<NaifTreeId>): void {
    const list = [...next];
    const plain = this.writers().plain;
    if (this.expandedIds() != null) this.expandedIds.set(list);
    else {
      const seeded = this.index().expanded;
      const overrides = new Map<NaifTreeId, boolean>();
      for (const id of next) if (!seeded.has(id) && !plain.has(id)) overrides.set(id, true);
      for (const id of seeded) if (!next.has(id) && !plain.has(id)) overrides.set(id, false);
      this.overrides.set(overrides);
    }
    for (const [id, node] of plain) {
      const on = next.has(id);
      if (node.expanded() !== on) node.expanded.set(on);
    }
    this.expandedChange.emit(list);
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
    // The node that wrote the row hears it first, as a node's event rises to its tree.
    this.writers().by.get(row.id)?.chosen(row.node);
    this.nodeActivate.emit(row.node);
    this.nodeActivated.emit(row.node);
  }

  // ── drag and drop ──

  protected onDragStart(event: DragEvent): void {
    const row = this.rowOf(event.target);
    if (!row || row.waiting || row.node.kind === 'group' || !this.canDrag()?.(row.node)) {
      event.preventDefault();
      return;
    }
    this.dragSource.set(row.id);
    this.activeId.set(row.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', row.node.label);
    }
  }

  /** Whether the dragged node may land on `target`: `true`, `false`, or the sentence refusing it. */
  private accepts(target: NaifTreeRow): boolean | string {
    const source = this.dragSource();
    const rule = this.canDrop();
    if (source === null || !rule || target.waiting || target.node.kind === 'group') return false;
    // Never on itself, never under itself (a cycle).
    const entries = this.index().entries;
    for (let id: NaifTreeId | null = target.id; id !== null; id = entries.get(id)?.parent ?? null)
      if (id === source) return false;
    const node = entries.get(source)?.node;
    return node ? rule(node, target.node) : false;
  }

  protected onDragOver(event: DragEvent): void {
    const row = this.rowOf(event.target);
    const source = this.dragSource();
    if (!row || source === null) return;
    const verdict = this.accepts(row);
    this.hold(row);
    if (verdict === true) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      this.dropTarget.set(row.id);
      this.refusal.set(null);
      return;
    }
    this.dropTarget.set(null);
    if (typeof verdict === 'string' && verdict) {
      // Beside the pointer, never under it.
      this.refusal.set({ reason: verdict, x: event.clientX + 14, y: event.clientY + 18 });
      if (this.refusedAt !== row.id) {
        this.refusedAt = row.id;
        this.refusalSaid.set(verdict);
        const node = this.index().entries.get(source)?.node;
        if (node) this.dropRefused.emit({ source: node, target: row.node, reason: verdict });
      }
    } else this.refusal.set(null);
  }

  protected onDragLeave(event: DragEvent): void {
    const into = event.relatedTarget;
    if (into instanceof Node && this.scrollRef()?.nativeElement.contains(into)) return;
    this.dropTarget.set(null);
    this.refusal.set(null);
    this.stopHold();
  }

  protected onDrop(event: DragEvent): void {
    const row = this.rowOf(event.target);
    const source = this.dragSource();
    if (row && source !== null && this.accepts(row) === true) {
      event.preventDefault();
      const node = this.index().entries.get(source)?.node;
      if (node) this.nodeDrop.emit({ source: node, target: row.node, position: 'into' });
    }
    this.endDrag();
  }

  protected endDrag(): void {
    this.dragSource.set(null);
    this.dropTarget.set(null);
    this.refusal.set(null);
    this.refusedAt = null;
    this.stopHold();
  }

  /** A closed branch held under the drag opens after `dragExpandDelay`. */
  private hold(row: NaifTreeRow): void {
    if (this.holdAt === row.id) return;
    this.stopHold();
    if (!row.branch || row.open) return;
    this.holdAt = row.id;
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      const now = this.rowOf(this.host.querySelector(`#${this.domId(row.id)}`));
      if (now && !now.open) this.toggle(now);
    }, this.dragExpandDelay());
  }

  private stopHold(): void {
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this.holdAt = null;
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

/**
 * A node written in the tree (UIStruct `strct-tree-node`, its content mode):
 * the tree is told as markup, not data.
 *
 *   <naif-tree ariaLabel="Estate">
 *     <naif-tree-node label="DC1" icon="datacenter" [(expanded)]="open">
 *       <naif-tree-node label="HV-DC1-N01" icon="host" status="warning" (activated)="show()">
 *         <naif-badge naifTreeTrailing status="accent">new</naif-badge>
 *       </naif-tree-node>
 *     </naif-tree-node>
 *   </naif-tree>
 *
 * The tree reads its nodes as data and draws them as it draws its `nodes`:
 * the same rows, joining lines, marks, receded rows and rollups, the same
 * keyboard, selection and menu. A node's inputs are a data node's fields:
 *
 * - `status` is its own state (`health`, UIStruct's name, in its four
 *   words); `badge`, `mode`, `reach`, `power`, `rollup` and `stateLabel` as
 *   in `NaifTreeNodeData`.
 * - `[(expanded)]` is its row's: the arrow, → and ← write it back.
 * - `id` is who it is. A node drawn anew with the same `id` — a page that
 *   makes new objects on each poll — keeps its row open, selected and
 *   focused (spec §14: a live update keeps the open branches).
 * - `active` makes it the selected one. Choosing it — a click, Enter,
 *   Space — says `(activated)`.
 * - `nodeMenu` gives its own menu (else the tree's); `(nodeMenuSelect)` says
 *   what was chosen.
 * - `[naifTreeTrailing]` is set at the end of its row, after the signal.
 * - `node` makes it a data node (UIStruct's data mode): it draws that
 *   node and its `children`, not what is written in it, and says
 *   `(nodeActivate)` for each of its rows.
 *
 * Its rows are flat treeitems of the tree's one `role="tree"`, the level,
 * set size and position counted as written. A node standing alone, outside
 * a tree, draws itself — and what is written in it — in a tree of its own.
 */
@Component({
  selector: 'naif-tree-node',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifTree],
  viewProviders: [{ provide: NAIF_TREE_NODE_ALONE, useExisting: forwardRef(() => NaifTreeNode) }],
  template: `<ng-template #trailing><ng-content select="[naifTreeTrailing]" /></ng-template>
    <ng-template><ng-content /></ng-template>
    @if (alone) {
      <naif-tree [ariaLabel]="typeaheadLabel() || null" />
    }`,
  host: { class: 'naif-tree-node', '[attr.id]': 'null' },
  styles: [
    `
      /* Written in a tree, a node is read, never set down: only a node
         standing alone shows, as the tree it draws. */
      .naif-tree-node {
        display: block;
      }
    `,
  ],
})
export class NaifTreeNode {
  private static next = 0;
  private readonly uid = `naif-tree-node-${NaifTreeNode.next++}`;

  /** A data node (UIStruct's data mode): it is drawn with its `children`; what is written in it is not. */
  readonly node = input<NaifTreeNodeData | null>(null);
  /**
   * Who it is, as a data node's `id`. A page that draws its nodes anew on
   * each update (a new object per poll) gives it, so its row stays open,
   * selected and focused. Unset, one of its own, which lasts as long as the
   * component. It is not set on the element: the page's ids stay its own.
   */
  readonly id = input<NaifTreeId | undefined>(undefined);
  /** The name on the row. */
  readonly label = input('');
  /** The glyph's name (`host`, `vm`, `datacenter` …); none, no glyph. */
  readonly icon = input<string | undefined>(undefined);
  /**
   * The icon's state (UIStruct): off and paused step the row back with the
   * off ring on the glyph; warning, critical, unknown mark it.
   */
  readonly badge = input<NaifIconBadge>('none');
  /** The mode the operator put it in: the maintenance glyph. */
  readonly mode = input<NaifIconMode>('none');
  /** All a screen reader hears of its states after the name; `''` says nothing. */
  readonly stateLabel = input<string | undefined>(undefined);
  /**
   * Whether it can be reached: anything but `ok` steps the row back;
   * unreachable cuts the glyph, orphaned with a dashed line (`NaifTreeReach`).
   */
  readonly reach = input<NaifTreeReach>('ok');
  /** Its own power: `off` and `suspended` step the row back, the off ring on the glyph. */
  readonly power = input<NaifTreePower>('on');
  /** Its own state: warning and critical a filled dot, unknown a dashed ring; the rest draw nothing. */
  readonly status = input<NaifStatus | NaifStatusExtra | undefined>(undefined);
  /** UIStruct's name for {@link status}, in its four words (`ok` draws nothing). */
  readonly health = input<NaifTreeHealth | undefined>(undefined);
  /** What the alarms under it say while it is closed: the worst, as a ring. */
  readonly rollup = input<NaifTreeRollup | null>(null);
  /** It is the selected node. */
  readonly active = input(false, { transform: booleanAttribute });
  /** Two-way: `[(expanded)]`, its row is open. */
  readonly expanded = model(false);
  /** Its menu from data (the ⋯, the right button, Shift+F10); unset, the tree's. */
  readonly nodeMenu = input<NaifTreeNodeMenuFn | null>(null);
  /** It was chosen: a click, Enter or Space on its row. */
  readonly activated = output<void>();
  /** A row of its `node` was chosen, with that row's node. */
  readonly nodeActivate = output<NaifTreeNodeData>();
  /** UIStruct's name for {@link nodeActivate}; both are emitted. */
  readonly nodeActivated = output<NaifTreeNodeData>();
  /** An entry of its menu — or of a row of its `node` — was chosen. */
  readonly nodeMenuSelect = output<NaifTreeMenuEvent>();

  /** The node it is written in; `null` for a root. */
  readonly parent: NaifTreeNode | null = inject(NaifTreeNode, { optional: true, skipSelf: true });
  /** Its depth, from 1 for a root: its row's `aria-level`. */
  readonly level: number = (this.parent?.level ?? 0) + 1;

  private readonly tree = inject(NaifTree, { optional: true });
  /** Outside a tree and outside another node: it draws a tree of its own. */
  protected readonly alone = !this.tree && !this.parent;
  private readonly own = viewChild(NaifTree);
  /** The tree that draws it: the one it is written in, else the one it — or its root — stands alone in. */
  private readonly drawer: Signal<NaifTree | null> = computed(
    () => this.tree ?? (this.parent ? this.parent.drawer() : (this.own() ?? null)),
  );
  private readonly descendants = contentChildren(NaifTreeNode, { descendants: true });
  /** The nodes written right in it, in order, through any wrapper. */
  private readonly children: Signal<readonly NaifTreeNode[]> = computed(() =>
    this.descendants().filter((n) => n.parent === this),
  );

  /** @internal Its `[naifTreeTrailing]`, for the tree to set at the row's end. */
  readonly trailing = viewChild<TemplateRef<unknown>>('trailing');
  /**
   * @internal Its key in the tree: its `node`'s as the tree keys it, else
   * its `id`, else one of its own.
   */
  readonly key = computed(() => {
    const data = this.node();
    if (!data) return this.id() ?? this.uid;
    return this.drawer()?.keyOfNode(data) ?? naifTreeKey(data);
  });
  /** @internal What the tree draws for it: `node`, else its inputs and the nodes written in it. */
  readonly drawnData: Signal<NaifTreeNodeData> = computed(() => {
    const data = this.node();
    if (data) return data;
    const children = this.children().map((c) => c.drawnData());
    const rollup = this.rollup();
    return {
      id: this.id() ?? this.uid,
      label: this.label(),
      icon: this.icon(),
      status: this.status(),
      health: this.health(),
      badge: this.badge(),
      mode: this.mode(),
      stateLabel: this.stateLabel(),
      reach: this.reach(),
      power: this.power(),
      ...(rollup ? { rollup } : {}),
      active: this.active(),
      ...(children.length ? { children } : {}),
    };
  });

  /** It has nodes under it: written in it, or its `node`'s (`hasChildren` too). */
  readonly hasChildren = computed(() => {
    const data = this.node();
    if (!data) return this.children().length > 0;
    const count = data.children?.length ?? 0;
    return data.hasChildren !== undefined ? data.hasChildren || count > 0 : count > 0;
  });

  /** Its row is open: its tree's word, else its own `expanded`. */
  readonly isOpen = computed(() => {
    const tree = this.drawer();
    if (tree) return tree.isNodeOpen(this.drawnData());
    return this.node()?.expanded ?? this.expanded();
  });

  /** Open or close it, as its arrow does. */
  toggle(): void {
    const tree = this.drawer();
    if (tree) tree.toggleNode(this.drawnData());
    else this.expanded.update((open) => !open);
  }

  /** The nodes written right in it, in order (UIStruct: its siblings' count, for the tree). */
  contentChildNodes(): readonly NaifTreeNode[] {
    return this.children();
  }

  /** The name the tree's typeahead matches. */
  typeaheadLabel(): string {
    return this.node()?.label ?? this.label();
  }

  /**
   * Its row as drawn, or `null` while it is not (closed away, out of view).
   * The row is not a tab stop: the tree is, and names its active row.
   */
  rowEl(): HTMLElement | null {
    return this.drawer()?.rowElOf(this.key()) ?? null;
  }

  /** @internal Its tree chose a row it wrote: its own, or one of its `node`'s. */
  chosen(row: NaifTreeNodeData): void {
    if (!this.node()) {
      this.activated.emit();
      return;
    }
    this.nodeActivate.emit(row);
    this.nodeActivated.emit(row);
  }

  /** @internal An entry of the menu of a row it wrote was chosen. */
  menuChosen(event: NaifTreeMenuEvent): void {
    this.nodeMenuSelect.emit(event);
  }
}
