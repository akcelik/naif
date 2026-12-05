import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import {
  ɵNaifLinkParts as NaifLinkParts,
  NaifRouterLink,
  ɵnaifLinkParts as naifLinkParts,
} from '@akcelik/naif/core';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NgTemplateOutlet } from '@angular/common';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Params,
  Router,
  RouterLink,
} from '@angular/router';
import { Subscription } from 'rxjs';

/** How a tab's count reads: quiet, or in the colour of a state that wants a look. */
export type NaifTabCountStatus = 'neutral' | 'warning' | 'critical';

/**
 * One tab (spec §10): its id, its word, an optional count, and where it goes
 * — a router link (`link`) or a plain `href`. A tab with neither switches the
 * view in place (`activeId` changes).
 */
export interface NaifTabItem {
  id: string;
  label: string;
  /** A number after the word, in mono: CSVs 4. */
  count?: number | string | null;
  /** `warning` or `critical` colours the count when what it counts wants a look. */
  countStatus?: NaifTabCountStatus;
  /** What the count says, for a screen reader, in place of the bare number ("1 open"). */
  countLabel?: string;
  /** A plain URL. */
  href?: string;
  /**
   * Router commands, a URL or a `UrlTree`; wins over `href`. A URL keeps its
   * query and fragment: `'/objects/host-3?tab=configure'`.
   */
  link?: NaifRouterLink;
  /** The query of a `link`, as `routerLink` takes it; wins over one in the URL. */
  queryParams?: Params;
  /** The fragment of a `link`, without `#`. */
  fragment?: string;
  /** Not open: it stays in the bar, is visited by the keys, and does not open. */
  disabled?: boolean;
  /** Why it is not open, in the Naif tooltip; only while it is `disabled` (K-64). */
  disabledReason?: string;
}

let nextTab = 0;

/**
 * One section of a `naif-tabs`, written in place (UIStruct's tab): its
 * `label` names its tab in the bar, its content is its panel.
 *
 *   <naif-tabs [(selectedIndex)]="open">
 *     <naif-tab label="Summary">…</naif-tab>
 *     <naif-tab label="Networks">…</naif-tab>
 *     <naif-tab label="Audit" disabled disabledReason="Needs the auditor role">…</naif-tab>
 *   </naif-tabs>
 *
 * Its content is drawn while it is open; with the bar's `keepAlive` it
 * stays in the page, hidden, and keeps what was typed in it.
 */
@Component({
  selector: 'naif-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (active() || keepAlive()) {
    <ng-content />
  }`,
  host: {
    class: 'naif-tab-panel',
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'panelId',
    '[attr.aria-labelledby]': 'buttonId',
    '[hidden]': '!active()',
  },
})
export class NaifTab {
  /** The tab's word in the bar. */
  readonly label = input.required<string>();
  /** The tab cannot be opened; it stays in the bar and says why. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Why it cannot be opened, in the Naif tooltip; only while it is `disabled`. */
  readonly disabledReason = input('');
  private readonly uid = ++nextTab;
  /** The id of this tab's panel: the element itself. */
  readonly panelId = `naif-tab-panel-${this.uid}`;
  /** The id of this tab's button in the bar. */
  readonly buttonId = `naif-tab-button-${this.uid}`;
  private readonly isActive = signal(false);
  /** Open now. */
  readonly active = this.isActive.asReadonly();
  private readonly isKeptAlive = signal(false);
  /** Its content stays in the page, hidden, while another tab is open. */
  readonly keepAlive = this.isKeptAlive.asReadonly();

  /**
   * Opens or closes it; the bar calls it.
   * @internal
   */
  setActive(value: boolean): void {
    this.isActive.set(value);
  }

  /**
   * Keeps its content while closed, or not; the bar calls it.
   * @internal
   */
  setKeepAlive(value: boolean): void {
    this.isKeptAlive.set(value);
  }
}

/** Room round the bar for the focus halo (its blur and spread), inside the scroller. */
const HALO_ROOM = 10;

/**
 * The page's sections (spec §10): a bar of words on the ground, its own line
 * a 1 px `line-rule` under it; the open section in the accent with a 2 px
 * accent mark on that line.
 *
 * Written in place (UIStruct's tabs): `naif-tab` children, a tablist and its
 * panels, opened by index.
 *
 *   <naif-tabs [(selectedIndex)]="open" keepAlive>
 *     <naif-tab label="Summary">…</naif-tab>
 *     <naif-tab label="Networks">…</naif-tab>
 *   </naif-tabs>
 *
 * Or from a list of items, by id — the page's sections, often router links:
 *
 *   <naif-tabs aria-label="Volume group sections" [items]="sections" [(activeId)]="section" />
 *
 *   sections: NaifTabItem[] = [
 *     { id: 'overview', label: 'Overview', link: 'overview' },
 *     { id: 'csvs', label: 'CSVs', count: 4, link: 'csvs' },
 *     { id: 'recs', label: 'Recommendations', count: 1, countStatus: 'warning',
 *       countLabel: '1 open', link: 'recommendations' },
 *   ];
 *
 * Items are read in two ways:
 * - `mode="links"` (the default): the bar is a `<nav>` of links, gone through
 *   with Tab; the open one has `aria-current="page"`. A tab with no `link`
 *   and no `href` is a button that changes `activeId` in place.
 * - `mode="tablist"`: `role="tablist"` of `role="tab"` buttons, one tab stop;
 *   ← → move and open (→ is ← in a right-to-left page), Home and End go to
 *   the ends. Mark each panel with `naifTabPanel` to wire `aria-controls` and
 *   `aria-labelledby`.
 *
 * Measures: 14/400 (`type-body`, the role at 14), padding 11 22 10 above the
 * 2 px mark; the open tab's word is 500, and every word keeps the room its
 * 500 needs, so opening a tab moves nothing. A count is mono 12, 8 px after
 * the word, tertiary — or the state's colour (`countStatus`), with
 * `countLabel` saying it in words. The bar scrolls sideways only when it
 * does not fit (then it clips at the column's edges), and keeps the open tab
 * in view. Keyboard focus is the halo (K-14), with the open tab's mark under
 * it; the scroller keeps 10 px of room above and below the bar so the halo
 * is not cut there.
 *
 * `data-naif-state="hover|focus"` on a tab shows a state without the pointer
 * or the keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'naif-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, RouterLink, NaifTooltip],
  template: `<div #scroller class="naif-tabs__scroller">
      @if (tabs().length) {
        <div
          class="naif-tabs__bar"
          role="tablist"
          [attr.aria-label]="ariaLabel() || words.sections"
        >
          @for (tab of tabs(); track tab; let i = $index) {
            <button
              type="button"
              role="tab"
              class="naif-tab"
              [class.naif-tab--active]="i === selectedIndex()"
              [class.naif-tab--off]="tab.disabled()"
              [id]="tab.buttonId"
              [attr.data-naif-tab]="'#' + i"
              [attr.aria-selected]="i === selectedIndex() ? 'true' : 'false'"
              [attr.aria-controls]="tab.panelId"
              [attr.aria-disabled]="tab.disabled() ? 'true' : null"
              [attr.tabindex]="i === rovingIndex() ? 0 : -1"
              [naifTooltip]="tab.disabled() ? tab.disabledReason() : ''"
              (focus)="focusIndex.set(i)"
              (blur)="focusIndex.set(null)"
              (click)="select(i)"
              (keydown)="onIndexKeydown($event)"
            >
              <span class="naif-tab__label" [attr.data-label]="tab.label()">{{ tab.label() }}</span>
            </button>
          }
        </div>
      } @else if (mode() === 'tablist') {
        <div
          class="naif-tabs__bar"
          role="tablist"
          [attr.aria-label]="ariaLabel() || words.sections"
        >
          @for (tab of items(); track tab.id) {
            <button
              type="button"
              role="tab"
              class="naif-tab"
              [class.naif-tab--active]="tab.id === activeId()"
              [class.naif-tab--off]="!!tab.disabled"
              [id]="tabId(tab.id)"
              [attr.data-naif-tab]="tab.id"
              [attr.aria-selected]="tab.id === activeId() ? 'true' : 'false'"
              [attr.aria-controls]="panels().has(tab.id) ? panelId(tab.id) : null"
              [attr.aria-disabled]="tab.disabled ? 'true' : null"
              [attr.tabindex]="tab.id === rovingId() ? 0 : -1"
              [naifTooltip]="reason(tab)"
              (focus)="focusId.set(tab.id)"
              (blur)="focusId.set(null)"
              (click)="pick(tab, $event)"
              (keydown)="onKeydown($event)"
            >
              <ng-container *ngTemplateOutlet="inner; context: { $implicit: tab }" />
            </button>
          }
        </div>
      } @else {
        <nav class="naif-tabs__bar" [attr.aria-label]="ariaLabel() || words.sections">
          @for (tab of items(); track tab.id) {
            @if (tab.disabled) {
              <button
                type="button"
                class="naif-tab naif-tab--off"
                aria-disabled="true"
                [attr.data-naif-tab]="tab.id"
                [naifTooltip]="reason(tab)"
                (click)="pick(tab, $event)"
              >
                <ng-container *ngTemplateOutlet="inner; context: { $implicit: tab }" />
              </button>
            } @else if (tab.link !== undefined) {
              <a
                class="naif-tab"
                [class.naif-tab--active]="tab.id === activeId()"
                [attr.data-naif-tab]="tab.id"
                [routerLink]="routes().get(tab)!.commands"
                [queryParams]="routes().get(tab)!.queryParams"
                [fragment]="routes().get(tab)!.fragment"
                [attr.aria-current]="tab.id === activeId() ? 'page' : null"
                (click)="pick(tab, $event)"
                ><ng-container *ngTemplateOutlet="inner; context: { $implicit: tab }"
              /></a>
            } @else if (tab.href !== undefined) {
              <a
                class="naif-tab"
                [class.naif-tab--active]="tab.id === activeId()"
                [attr.data-naif-tab]="tab.id"
                [attr.href]="tab.href"
                [attr.aria-current]="tab.id === activeId() ? 'page' : null"
                (click)="pick(tab, $event)"
                ><ng-container *ngTemplateOutlet="inner; context: { $implicit: tab }"
              /></a>
            } @else {
              <button
                type="button"
                class="naif-tab"
                [class.naif-tab--active]="tab.id === activeId()"
                [attr.data-naif-tab]="tab.id"
                [attr.aria-current]="tab.id === activeId() ? 'page' : null"
                (click)="pick(tab, $event)"
              >
                <ng-container *ngTemplateOutlet="inner; context: { $implicit: tab }" />
              </button>
            }
          }
        </nav>
      }
    </div>
    <div class="naif-tabs__panels"><ng-content /></div>
    <ng-template #inner let-tab>
      <span class="naif-tab__label" [attr.data-label]="tab.label">{{ tab.label }}</span>
      @if (tab.count !== undefined && tab.count !== null && tab.count !== '') {
        <span
          class="naif-tab__count"
          [class.naif-tab__count--warning]="tab.countStatus === 'warning'"
          [class.naif-tab__count--critical]="tab.countStatus === 'critical'"
          [attr.aria-hidden]="tab.countLabel ? 'true' : null"
          >{{ countText(tab.count) }}</span
        >
        @if (tab.countLabel) {
          <span class="naif-tab__sr">, {{ tab.countLabel }}</span>
        }
      }
    </ng-template>`,
  // The name goes to the bar; the element itself carries none (no role).
  host: { class: 'naif-tabs', '[attr.aria-label]': 'null' },
  styles: [
    `
      .naif-tabs {
        display: block;
        min-width: 0;
      }
      /* Written tabs: their panels under the bar, 16px down. */
      .naif-tabs__panels {
        padding-block-start: 16px;
      }
      .naif-tabs__panels:empty,
      .naif-tab-panel[hidden] {
        display: none;
      }
      .naif-tab-panel {
        display: block;
      }
      /* The scroller reaches 10 px above and below the bar, room for the
         focus halo; the bar itself sits exactly where the tabs element is.
         It scrolls only when the tabs do not fit — then it clips at the
         column's edges, as a scrolled strip should. */
      .naif-tabs__scroller {
        position: relative;
        margin: -10px 0;
        padding: 10px 0;
      }
      .naif-tabs--scroll > .naif-tabs__scroller {
        overflow-x: auto;
        overflow-y: hidden;
        scrollbar-width: thin;
      }
      /* The bar's own line is a shadow inside it (spec §6), so the open
         tab's mark lies on it and the scroller does not cut it. */
      .naif-tabs__bar {
        display: flex;
        width: max-content;
        min-width: 100%;
        box-shadow: inset 0 -1px 0 var(--nf-line-rule);
      }

      /* A tab: 14/400, padding 11 22 10 over the 2 px mark. */
      .naif-tab {
        position: relative;
        display: inline-flex;
        flex: none;
        align-items: baseline;
        margin: 0;
        padding: 11px 22px calc(10px + var(--nf-mark));
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        white-space: nowrap;
        text-decoration: none;
        cursor: pointer;
      }
      /* The mark: 2 px on the bar's line, drawn by an element so the focus
         halo and the mark show together. */
      .naif-tab::after {
        content: '';
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: var(--nf-mark);
        background: transparent;
      }
      /* The word keeps the width its 500 would take: opening a tab moves
         nothing beside it. */
      .naif-tab__label {
        display: inline-flex;
        flex-direction: column;
      }
      .naif-tab__label::after {
        content: attr(data-label);
        height: 0;
        overflow: hidden;
        visibility: hidden;
        font-weight: 500;
      }
      .naif-tab:not(.naif-tab--active, .naif-tab--off):is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-tab--active {
        color: var(--nf-accent);
        font-weight: 500;
      }
      .naif-tab--active::after {
        background: var(--nf-accent);
      }
      /* Keyboard focus is the soft halo (K-14), never a line. */
      .naif-tab:is(:focus-visible, [data-naif-state~='focus']) {
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo);
      }
      /* Not open to this user: on the bar, in the disabled ink, saying why. */
      .naif-tab--off {
        color: var(--nf-text-disabled);
        cursor: default;
      }

      /* The count: mono 12, 8 px after the word; a state's colour when what
         it counts wants a look. */
      .naif-tab__count {
        margin-inline-start: 8px;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-tab__count--warning {
        color: var(--nf-status-watch);
        font-weight: 500;
      }
      .naif-tab__count--critical {
        color: var(--nf-status-critical);
        font-weight: 500;
      }
      .naif-tab--off .naif-tab__count {
        color: var(--nf-text-disabled);
      }
      .naif-tab__sr {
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

      /* The tab sections of an object page, under its header. */
      .naif-page-header + .naif-tabs {
        margin-top: 22px;
      }

      /* Forced colours draw no shadows: the bar's line becomes a border, and
         the open tab's mark keeps its 2 px in the highlight. */
      @media (forced-colors: active) {
        .naif-tabs__bar {
          border-bottom: 1px solid CanvasText;
        }
        .naif-tab::after {
          forced-color-adjust: none;
        }
        .naif-tab--active::after {
          background: Highlight;
        }
        .naif-tab--off {
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifTabs {
  private static next = 0;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = inject(LOCALE_ID);
  private readonly router = inject(Router, { optional: true });
  private navigation: Subscription | null = null;
  private readonly uid = `naif-tabs-${NaifTabs.next++}`;
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  /** The `naif-tab` children, in order: written in place, they make the bar. */
  readonly tabs = contentChildren(NaifTab);
  /** The open `naif-tab`'s index (two-way). */
  readonly selectedIndex = model(0);
  /**
   * Closed `naif-tab`s keep their content in the page, hidden, instead of
   * dropping it: what was typed in them stays.
   */
  readonly keepAlive = input(false, { transform: booleanAttribute });
  /** The sections as items, in order, when there are no `naif-tab` children. */
  readonly items = input<readonly NaifTabItem[]>([]);
  /** Each router link split for `routerLink`, made once per items array. */
  protected readonly routes = computed(() => {
    const out = new Map<NaifTabItem, NaifLinkParts>();
    for (const t of this.items())
      if (t.link !== undefined) out.set(t, naifLinkParts(t.link, t.queryParams, t.fragment));
    return out;
  });
  /** The open tab's id. Set by the page; a click (or ← → in a tablist) sets it too. */
  readonly activeId = model<string | null>(null);
  /** `links`: a nav of links, `aria-current`. `tablist`: tabs and panels, ← → between them. */
  readonly mode = input<'links' | 'tablist'>('links');
  /** The bar's accessible name, `aria-label="Volume group sections"`. Empty: the words' "Sections". */
  readonly ariaLabel = input('', { alias: 'aria-label' });
  protected readonly words = inject(NAIF_TEXT);

  /** The tab that has the focus, in a tablist. */
  protected readonly focusId = signal<string | null>(null);
  /** Panels that say they belong to this bar, by tab id. */
  protected readonly panels = signal<ReadonlySet<string>>(new Set());

  /** The one tab stop of a tablist: the focused tab, else the open one, else the first. */
  protected readonly rovingId = computed(() => {
    const tabs = this.items();
    const has = (id: string | null) => id !== null && tabs.some((t) => t.id === id);
    const focus = this.focusId();
    if (has(focus)) return focus;
    const active = this.activeId();
    if (has(active)) return active;
    return tabs[0]?.id ?? null;
  });

  private readonly numbers = computed(() => new Intl.NumberFormat(this.locale));
  private observer: ResizeObserver | null = null;
  private observedBar: Element | null = null;

  constructor() {
    afterRenderEffect(() => {
      this.tabs();
      this.items();
      this.mode();
      untracked(() => this.watchSize());
    });
    // Keep the open tab in the bar's view; the page itself never scrolls.
    afterRenderEffect(() =>
      this.reveal(this.tabs().length ? '#' + this.selectedIndex() : this.activeId()),
    );
    // Each written tab is open or not, keeps its content or not, as the bar says.
    effect(() => {
      const open = this.selectedIndex();
      const keep = this.keepAlive();
      this.tabs().forEach((tab, i) => {
        tab.setActive(i === open);
        tab.setKeepAlive(keep);
      });
    });
    this.destroyRef.onDestroy(() => {
      this.observer?.disconnect();
      this.navigation?.unsubscribe();
    });
  }

  /** Scroll only when the tabs do not fit the column; where nothing can measure, always. */
  private watchSize(): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) return;
    const bar = scroller.firstElementChild;
    const view = this.host.ownerDocument.defaultView;
    if (!view || typeof view.ResizeObserver !== 'function') {
      this.host.classList.add('naif-tabs--scroll');
      return;
    }
    if (!this.observer) {
      this.observer = new view.ResizeObserver(() => this.measure());
      this.observer.observe(scroller);
    }
    if (bar && bar !== this.observedBar) {
      if (this.observedBar) this.observer.unobserve(this.observedBar);
      this.observer.observe(bar);
      this.observedBar = bar;
    }
    this.measure();
  }

  /**
   * The bar scrolls (`naif-tabs--scroll`) only while the tabs are wider than
   * the column. Set on the element at once, so the open tab can be brought
   * into view in the same breath.
   */
  private measure(): void {
    const scroller = this.scroller()?.nativeElement;
    const bar = scroller?.firstElementChild;
    if (!scroller || !bar) return;
    const scrolls = bar.scrollWidth > scroller.clientWidth;
    if (scrolls === this.host.classList.contains('naif-tabs--scroll')) return;
    this.host.classList.toggle('naif-tabs--scroll', scrolls);
    if (scrolls) this.reveal(untracked(this.activeId));
  }

  /**
   * The id of a tab's element, for a panel's `aria-labelledby`.
   * @internal
   */
  tabId(id: string): string {
    return `${this.uid}-tab-${slug(id)}`;
  }

  /**
   * The id a tab's panel takes (`naifTabPanel` sets it).
   * @internal
   */
  panelId(id: string): string {
    return `${this.uid}-panel-${slug(id)}`;
  }

  /**
   * A panel says it belongs to tab `id`; returns the way to take that back.
   * @internal
   */
  registerPanel(id: string): () => void {
    this.panels.update((set) => new Set(set).add(id));
    return () =>
      this.panels.update((set) => {
        const next = new Set(set);
        next.delete(id);
        return next;
      });
  }

  protected countText(count: number | string): string {
    return typeof count === 'number' ? this.numbers().format(count) : count;
  }

  /** Why the tab is not open, only while it is not: `disabled` decides (K-64). */
  protected reason(tab: NaifTabItem): string {
    return tab.disabled ? (tab.disabledReason ?? '') : '';
  }

  protected pick(tab: NaifTabItem, event: MouseEvent): void {
    if (tab.disabled) {
      event.preventDefault();
      return;
    }
    // A modified click opens elsewhere; this page stays where it is.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    const before = this.activeId();
    this.activeId.set(tab.id);
    if (tab.link !== undefined) this.followRouter(before, tab.id);
  }

  /**
   * A router link is marked at once, and the mark goes back if the router
   * does not go there — a guard said no, or the navigation failed — so
   * `aria-current` never names a page the user is not on (UIStruct BUG-58-06).
   */
  private followRouter(before: string | null, to: string): void {
    const router = this.router;
    if (!router) return;
    this.navigation?.unsubscribe();
    this.navigation = router.events.subscribe((e) => {
      const failed = e instanceof NavigationCancel || e instanceof NavigationError;
      if (!failed && !(e instanceof NavigationEnd) && !(e instanceof NavigationSkipped)) return;
      this.navigation?.unsubscribe();
      this.navigation = null;
      if (failed && this.activeId() === to) this.activeId.set(before);
    });
  }

  /** Opens the written tab at `index`, unless it is disabled. */
  select(index: number): void {
    const tab = this.tabs()[index];
    if (tab && !tab.disabled()) this.selectedIndex.set(index);
  }

  /** The written tab that has the focus. */
  protected readonly focusIndex = signal<number | null>(null);
  /** The one tab stop of the written tabs: the focused one, else the open one, else the first. */
  protected readonly rovingIndex = computed(() => {
    const count = this.tabs().length;
    const focus = this.focusIndex();
    if (focus !== null && focus < count) return focus;
    const open = this.selectedIndex();
    return open >= 0 && open < count ? open : 0;
  });

  /**
   * ← → move and open (mirrored right to left), Home and End go to the
   * ends; a disabled tab is visited, so its reason can be read, not opened.
   */
  protected onIndexKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = this.tabs();
    if (!tabs.length) return;
    const at = this.rovingIndex();
    const rtl =
      this.host.ownerDocument.defaultView?.getComputedStyle(this.host).direction === 'rtl';
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    let to: number;
    switch (event.key) {
      case next:
        to = (at + 1) % tabs.length;
        break;
      case prev:
        to = (at - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.focusIndex.set(to);
    this.select(to);
    this.elementOf('#' + to)?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = this.items();
    if (!tabs.length) return;
    const at = Math.max(
      0,
      tabs.findIndex((t) => t.id === this.rovingId()),
    );
    const rtl =
      this.host.ownerDocument.defaultView?.getComputedStyle(this.host).direction === 'rtl';
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    let to: number;
    switch (event.key) {
      case next:
        to = (at + 1) % tabs.length;
        break;
      case prev:
        to = (at - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        to = 0;
        break;
      case 'End':
        to = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const tab = tabs[to];
    this.focusId.set(tab.id);
    // Selection follows focus; a tab not open to this user is only visited.
    if (!tab.disabled) this.activeId.set(tab.id);
    this.elementOf(tab.id)?.focus();
  }

  private elementOf(id: string | null): HTMLElement | null {
    if (id === null) return null;
    const bar = this.scroller()?.nativeElement;
    if (!bar) return null;
    for (const el of Array.from(bar.querySelectorAll<HTMLElement>('[data-naif-tab]')))
      if (el.dataset['naifTab'] === id) return el;
    return null;
  }

  /** Scroll the bar, and only the bar, so the tab is whole in view. */
  private reveal(id: string | null): void {
    const scroller = this.scroller()?.nativeElement;
    const el = this.elementOf(id);
    if (!scroller || !el) return;
    const left = el.offsetLeft - HALO_ROOM;
    const right = el.offsetLeft + el.offsetWidth + HALO_ROOM;
    if (left < scroller.scrollLeft) scroller.scrollLeft = left;
    else if (right > scroller.scrollLeft + scroller.clientWidth)
      scroller.scrollLeft = right - scroller.clientWidth;
  }
}

/** An id that is safe inside another id. */
function slug(id: string): string {
  return id.replace(/[^A-Za-z0-9_-]+/g, '-');
}

/**
 * A tab's panel, in a `mode="tablist"` bar: `role="tabpanel"`, its id, named
 * by its tab, one tab stop. The page decides whether it is drawn (`@if`).
 *
 *   <naif-tabs #sections mode="tablist" [items]="tabs" [(activeId)]="open" />
 *   @if (open() === 'overview') {
 *     <section naifTabPanel="overview" [naifTabPanelOf]="sections">…</section>
 *   }
 */
@Directive({
  selector: '[naifTabPanel]',
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'of().panelId(naifTabPanel())',
    '[attr.aria-labelledby]': 'of().tabId(naifTabPanel())',
  },
})
export class NaifTabPanel {
  /** The id of the tab this panel belongs to. */
  readonly naifTabPanel = input.required<string>();
  /** The bar its tab is in. */
  readonly of = input.required<NaifTabs>({ alias: 'naifTabPanelOf' });

  constructor() {
    let release: (() => void) | null = null;
    effect(() => {
      const tabs = this.of();
      const id = this.naifTabPanel();
      untracked(() => {
        release?.();
        release = tabs.registerPanel(id);
      });
    });
    inject(DestroyRef).onDestroy(() => release?.());
  }
}
