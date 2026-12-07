import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  HostAttributeToken,
  Injectable,
  OnDestroy,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  createComponent,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  type EffectRef,
  type InputSignal,
} from '@angular/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { ɵnaifBrowserMenu, ɵnaifInField, ɵnaifMenuKey } from '@akcelik/naif/core';
import {
  NAIF_LAYER_STYLES,
  NaifLayer,
  NaifPlacement,
  type NaifDismissReason,
} from '@akcelik/naif/overlay';

let nextId = 0;

/**
 * Each dropdown by its element, and each item by its own: an item belongs
 * to the menu whose panel it is drawn in. A `naif-submenu` writes its items
 * inside the menu it opens from, so where an item was written does not say
 * which menu it is in; where it is drawn does.
 */
const DROPDOWNS = new WeakMap<Element, NaifDropdown>();
const ITEMS = new WeakMap<Element, NaifDropdownItem>();

/** Where focus goes when a menu opens: its first item, its last, or nowhere (a hover). */
export type NaifMenuFocus = 'first' | 'last' | null;

/** Clears the type-ahead after this long without a key (ms). */
const TYPEAHEAD_RESET = 500;

/** What can take the focus back when a menu closes. */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';

/** How a dropdown opens and what it holds (spec §17, decision K-9). */
const DROPDOWN_STYLES = `
  naif-dropdown {
    display: contents;
  }
  /* The sheet: as wide as its words, between the two measures. Two
     classes, so the layer's own rules never undo these, whatever order
     the stylesheets come in. Never wider than the window less the 8 px
     the placement keeps from each edge: a name or a reason that wraps
     (K-73) brings the sheet to its widest, and a 320 px window must still
     hold it (reflow). */
  .naif-dropdown__panel.naif-layer {
    min-width: min(var(--nf-menu-min-w), calc(100vw - 16px));
    max-width: min(var(--nf-menu-max-w), calc(100vw - 16px));
    padding: 4px 0;
  }
  /* A menu is lifted off the page by a shadow, not set in a mat (K-76):
     the thick ring of the ground's colour is gone. A popover keeps the
     layer's mat; under forced colours the layer's 1px edge stands in. */
  .naif-dropdown__panel.naif-layer:not(.naif-dropdown__panel--popover) {
    box-shadow: var(--nf-overlay-shadow);
  }
  @media (forced-colors: active) {
    .naif-dropdown__panel.naif-layer:not(.naif-dropdown__panel--popover) {
      box-shadow: none;
    }
  }
  /* A submenu rises by its own padding, so its first item sits level
     with the item that opened it. */
  .naif-dropdown__panel--sub.naif-layer {
    margin-top: -4px;
  }
  /* A popover holds controls, not actions: the popover's own inset. */
  .naif-dropdown__panel--popover.naif-layer {
    padding: 12px 16px;
  }
  /* In the flow, as wide as its words but never wider than its holder:
     a wrapping reason (K-73) then wraps inside a narrow column too. */
  .naif-dropdown__panel.naif-layer--inline {
    display: block;
    width: fit-content;
  }
  /* The title: what the actions are for, in the book's small capitals. */
  .naif-dropdown__title,
  .naif-dropdown-group__label {
    padding: 8px 12px 6px;
    overflow: hidden;
    font: var(--nf-type-label);
    letter-spacing: var(--nf-type-label-tracking);
    text-transform: uppercase;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--nf-text-tertiary);
  }
  /* The name after the kind keeps its own case: "DC2.TnD.VG.01" uppercased
     would be another name (K-16). */
  .naif-dropdown__title-name {
    text-transform: none;
  }
  /* A named group; the next one starts under a divider. */
  .naif-dropdown-group {
    display: block;
  }
  .naif-dropdown-group + .naif-dropdown-group::before {
    content: '';
    display: block;
    margin: 4px 12px;
    border-top: 1px solid var(--nf-line-divider);
  }

  /* An item: a line of the sheet. The pointer tints it; the keyboard
     draws the accent inside it, as on a row of the tree. */
  .naif-dropdown-item {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: var(--nf-menu-item-h);
    margin: 0;
    padding: 0 12px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--nf-text-primary);
    font: var(--nf-type-control);
    font-weight: 400;
    letter-spacing: var(--nf-type-control-tracking);
    text-align: start;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    --naif-icon-size: var(--nf-icon-m);
  }
  .naif-dropdown-item > .naif-icon,
  .naif-dropdown-item__lead {
    flex: none;
    color: var(--nf-text-secondary);
  }
  .naif-dropdown-item__lead {
    display: inline-flex;
    align-items: center;
  }
  /* The icons keep to the name's line. The words' box is padded above so
     its first line sits in the middle of a one-line row, and each icon is
     put in the middle of that same row: on one line nothing moves, and when
     the end words wrap under the name (K-73) the icons stay with the name,
     not in the middle of the wrapped block. Below, the 4 px it always had:
     a line holding a name and smaller end words is a little taller than
     the name's, and the row must still be the row's height. An item with a
     second line (K-55) keeps its icon between the two. A second action
     stays in the middle. */
  .naif-dropdown-item:not(:has(.naif-dropdown-item__description)) {
    align-items: flex-start;
  }
  .naif-dropdown-item:not(:has(.naif-dropdown-item__description)) > .naif-dropdown-item__text {
    padding-block: calc((var(--nf-menu-item-h) - 1lh) / 2) 4px;
  }
  .naif-dropdown-item:not(:has(.naif-dropdown-item__description)) > .naif-icon {
    margin-block-start: calc((var(--nf-menu-item-h) - var(--naif-icon-size)) / 2);
  }
  .naif-dropdown-item:not(:has(.naif-dropdown-item__description)) > .naif-dropdown-item__lead {
    height: var(--nf-menu-item-h);
  }
  .naif-dropdown-item > .naif-dropdown-item__action {
    align-self: center;
  }
  /* The words and what is said at their end — a shortcut, a hint, why it
     cannot run: one line while both fit; when they do not, the end words
     go under the name, quiet as ever, and the row grows to hold them. The
     name is never cut for them, and nothing is drawn past the menu's edge:
     a name or a reason longer than the menu wraps inside it (K-73). A
     second line (K-55) takes a line of its own under both. The words stay
     the direct children of UIStruct's item text, so a page's
     \`.naif-dd__itemtext > .naif-dd__itemlabel\` still finds them (K-69). */
  .naif-dropdown-item__text {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 10px;
    row-gap: 2px;
    min-width: 0;
    padding-block: 4px;
  }
  .naif-dropdown-item__label {
    flex: 1 1 auto;
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .naif-dropdown-item:has(.naif-dropdown-item__description) {
    padding-block: 6px;
  }
  .naif-dropdown-item:has(.naif-dropdown-item__description) > .naif-dropdown-item__text {
    padding-block: 0;
  }
  .naif-dropdown-item__description {
    flex: 1 0 100%;
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
    font: var(--nf-type-small);
    letter-spacing: var(--nf-type-small-tracking);
    text-overflow: ellipsis;
    color: var(--nf-text-tertiary);
  }
  /* The chosen one of a set: 500, a check at the end, as a select's option. */
  .naif-dropdown-item--selected {
    font-weight: 500;
  }
  .naif-dropdown-item > .naif-dropdown-item__check {
    flex: none;
    color: var(--nf-text-primary);
  }
  /* The end: a shortcut in mono, a hint, or why it cannot run. */
  .naif-dropdown-item__aside {
    flex: 0 1 auto;
    min-width: 0;
    font: var(--nf-type-small);
    letter-spacing: var(--nf-type-small-tracking);
    white-space: normal;
    overflow-wrap: anywhere;
    color: var(--nf-text-tertiary);
  }
  .naif-dropdown-item__aside--key {
    font-family: var(--nf-font-mono);
    white-space: nowrap;
  }
  /* A second action at the end of the item: out of the Tab order. */
  .naif-dropdown-item__action {
    flex: none;
  }
  .naif-dropdown-item > .naif-dropdown-item__more {
    color: var(--nf-text-tertiary);
  }
  .naif-dropdown-item__more:dir(rtl) {
    transform: scaleX(-1);
  }
  .naif-dropdown-item:not(.naif-dropdown-item--off):is(:hover, [data-naif-state~='hover']),
  .naif-dropdown-item[aria-expanded='true'] {
    background: var(--nf-surface-hover);
  }
  /* Keyboard focus is the soft halo turned inward, no line (K-14). */
  .naif-dropdown-item:is(:focus-visible, [data-naif-state~='focus']) {
    outline: 1px solid transparent;
    outline-offset: -1px;
    box-shadow: var(--nf-focus-halo-inset);
  }
  /* critical: the critical word and its icon */
  .naif-dropdown-item--critical,
  .naif-dropdown-item--critical > .naif-icon,
  .naif-dropdown-item--critical > .naif-dropdown-item__lead {
    color: var(--nf-status-critical);
  }
  /* unauthorised: on the sheet, in the disabled ink, saying why */
  .naif-dropdown-item--off,
  .naif-dropdown-item--off > .naif-icon,
  .naif-dropdown-item--off > .naif-dropdown-item__lead {
    color: var(--nf-text-disabled);
    cursor: default;
  }

  /* A divider parts the groups, 12 px in from both sides. */
  .naif-dropdown-divider {
    display: block;
    height: 0;
    margin: 4px 12px;
    border: 0;
    border-top: 1px solid var(--nf-line-divider);
  }

  /* Forced colours: the halo is gone, an outline says the focus;
     the pointer's item, and the one whose submenu is open, take the
     highlight — every word on it the highlight's text, the outline too
     when the keyboard is there as well. */
  @media (forced-colors: active) {
    .naif-dropdown-item:is(:focus-visible, [data-naif-state~='focus']) {
      outline: 1px solid Highlight;
      outline-offset: -1px;
    }
    .naif-dropdown-item:not(.naif-dropdown-item--off):is(:hover, [data-naif-state~='hover']),
    .naif-dropdown-item[aria-expanded='true'] {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }
    .naif-dropdown-item:not(.naif-dropdown-item--off):is(:hover, [data-naif-state~='hover'])
      > :is(.naif-icon, .naif-dropdown-item__lead, .naif-dropdown-item__more),
    .naif-dropdown-item[aria-expanded='true']
      > :is(.naif-icon, .naif-dropdown-item__lead, .naif-dropdown-item__more),
    .naif-dropdown-item:not(.naif-dropdown-item--off):is(:hover, [data-naif-state~='hover'])
      .naif-dropdown-item__aside,
    .naif-dropdown-item[aria-expanded='true'] .naif-dropdown-item__aside {
      color: HighlightText;
    }
    .naif-dropdown-item:not(.naif-dropdown-item--off):is(
        :hover,
        [data-naif-state~='hover'],
        [aria-expanded='true']
      ):is(:focus-visible, [data-naif-state~='focus']) {
      outline-color: HighlightText;
      box-shadow: none;
    }
    .naif-dropdown-item--off,
    .naif-dropdown-item--off > *,
    .naif-dropdown-item--off .naif-dropdown-item__aside {
      color: GrayText;
    }
    .naif-dropdown-divider,
    .naif-dropdown-group + .naif-dropdown-group::before {
      border-top-color: CanvasText;
    }
  }
`;

/**
 * A dropdown (spec §17, decision K-9; UIStruct `strct-dropdown`): a sheet
 * of actions laid on the page with its mat, no edge, opened by its trigger.
 * The trigger is written inside it, as in UIStruct:
 *
 *   <naif-dropdown align="end" title="VM · SQL-PRD-01">
 *     <button naif-button naifDropdownTrigger>Actions</button>
 *     <naif-dropdown-item icon="console" shortcut="Ctrl+↵" (click)="open()">Open console</naif-dropdown-item>
 *     <naif-dropdown-item icon="migrate" [naifSubmenu]="hosts">Live migrate to</naif-dropdown-item>
 *     <naif-dropdown-divider />
 *     <naif-dropdown-item icon="power" critical (click)="confirmShutDown()">Shut down…</naif-dropdown-item>
 *     <naif-dropdown-item icon="stop" disabled disabledReason="operator only">Turn off</naif-dropdown-item>
 *   </naif-dropdown>
 *   <naif-dropdown #hosts> <naif-dropdown-item (click)="move('N02')">HV-DC2-N02</naif-dropdown-item> … </naif-dropdown>
 *
 * or outside it, naming it: `<button [naifDropdownTrigger]="menu">` and
 * `<naif-dropdown #menu>` anywhere on the page — one menu for several
 * triggers, a menu bar, a row's ⋯.
 *
 * - The panel is `role="menu"`, between 200 and 320 px wide, as wide as its
 *   words. `title` is the optional LABEL row on top — the kind and the name
 *   (`VM · SQL-PRD-01`), or the count in a bulk action (`3 VMs`) — and, when
 *   given, the menu's accessible name; without it the menu is named by
 *   `ariaLabel` (or the HTML `aria-label`), or else by what opened it.
 * - It opens below its trigger, at its start — `align="end"` at its end,
 *   `placement` for any side — in the browser's top layer (`NaifLayer`); a
 *   press outside it closes it. While the page scrolls it follows its
 *   trigger, as UIStruct's dropdown did — a filter being filled in stays
 *   open, and a scroll inside the panel is its own — and closes once the
 *   trigger has left the view. Opened at a point (`openAt`, a context
 *   menu), a scroll closes it.
 * - Keyboard: ↑ ↓ go round, Home and End to the ends, Enter and Space run the
 *   item, a letter goes to the next item that begins with it, Esc closes and
 *   gives focus back to the trigger, Tab closes and moves on from the
 *   trigger. Running an item closes the menu and gives focus back to the
 *   trigger; the item's own `(click)` is the action.
 * - A submenu: `[naifSubmenu]` on an item names another `naif-dropdown`,
 *   written beside this one (not inside it). It opens on the after side with
 *   → or the pointer, closes back to its item with ← or Esc.
 * - `popover`: the panel holds controls, not actions — a filter, a setting.
 *   It is a `role="dialog"` named by `popoverLabel` (else by its trigger);
 *   a press inside never closes it, only Esc, the trigger and a press
 *   outside do, and the arrow keys are the controls' own.
 * - `inline` draws the menu open in the flow of the page, with no trigger and
 *   no layer — for documentation and tests.
 */
@Component({
  selector: 'naif-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content select="[naifDropdownTrigger]" />
    <div
      #panel
      class="naif-layer naif-dropdown__panel"
      [class.naif-dropdown__panel--sub]="isSub()"
      [class.naif-dropdown__panel--popover]="popover()"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
      [id]="id()"
      [attr.role]="popover() ? 'dialog' : 'menu'"
      [attr.tabindex]="popover() ? '-1' : null"
      [attr.aria-label]="name()"
      [attr.aria-labelledby]="labelledBy()"
    >
      @if (title()) {
        <div class="naif-dropdown__title" [id]="titleId()" aria-hidden="true">
          {{ titleParts().kind
          }}<span class="naif-dropdown__title-name">{{ titleParts().name }}</span>
        </div>
      }
      <ng-content />
    </div>`,
  host: {
    // The panel carries the id, the name and the title; the host is only
    // where the dropdown is written, never a tooltip (K-13).
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.title]': 'null',
    '(keydown)': 'onKeydown($event)',
    '(click)': 'onClick($event)',
    '(contextmenu)': 'onContextMenu($event)',
  },
  styles: [NAIF_LAYER_STYLES, DROPDOWN_STYLES],
})
export class NaifDropdown implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  private readonly panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');

  constructor() {
    DROPDOWNS.set(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, this);
  }

  /**
   * The panel element.
   * @internal
   */
  get panel(): HTMLElement {
    return this.panelRef().nativeElement;
  }

  /** The panel opens at the trigger's start or its end (UIStruct). */
  readonly align = input<'start' | 'end'>('start');
  /**
   * The panel holds controls, not actions: a `role="dialog"` that a press
   * inside never closes, its keys the controls' own.
   */
  readonly popover = input(false, { transform: booleanAttribute });
  /** The popover's accessible name. Empty: named by its trigger. */
  readonly popoverLabel = input('');
  /**
   * With `popover`: its items are controls of their own and keep a tab stop,
   * where a menu's items are reached with the arrows.
   */
  readonly focusable = input(false, { transform: booleanAttribute });
  /** The panel's id, for the trigger's `aria-controls`. */
  readonly id = input(`naif-dropdown-${nextId++}`);
  /** The LABEL row on top: `VM · SQL-PRD-01`, or `3 VMs` for a bulk action. */
  readonly title = input('');
  /** The menu's accessible name where there is no title; the HTML `aria-label` is read too. */
  readonly ariaLabel = input('');
  /** Drawn open in the flow of the page, with no layer: for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  /**
   * Where it opens from its trigger: below, at `align`, by default. A
   * submenu opens after its item.
   */
  readonly placement = input<NaifPlacement>({});

  /** It opened. */
  readonly opened = output<void>();
  /** It closed — an item ran, Esc, Tab, a press outside or a scroll. */
  readonly closed = output<void>();

  private readonly trigger = contentChild(NaifDropdownTrigger, { read: ElementRef });
  /** What opened it — a trigger, or an item of the parent menu; null while closed. */
  private readonly opener = signal<HTMLElement | null>(null);
  /** What names it and takes the focus back, when not its opener. */
  private readonly namer = signal<HTMLElement | null>(null);
  /**
   * The element that opened it now; null while closed.
   * @internal
   */
  readonly openedFrom = this.opener.asReadonly();
  /** Open or closed. Open it with `toggle()` or `openMenu()`, close it with `close()`. */
  readonly open = computed(() => this.opener() !== null);

  protected readonly titleId = computed(() => `${this.id()}-title`);
  /**
   * "VM · SQL-PRD-01": the kind (a LABEL, uppercase) and, after the first
   * " · ", the name in its own case. A title without a name ("3 VMs") is
   * all kind.
   */
  protected readonly titleParts = computed(() => {
    const title = this.title();
    const at = title.indexOf(' · ');
    return at < 0
      ? { kind: title, name: '' }
      : { kind: title.slice(0, at + 3), name: title.slice(at + 3) };
  });
  protected readonly name = computed(
    () => (this.popover() && this.popoverLabel()) || this.ariaLabel() || this.ownLabel || null,
  );
  protected readonly labelledBy = computed(() => {
    if (this.title()) return this.titleId();
    if (this.name()) return null;
    return this.namer()?.id || null;
  });

  /** Open beside an item of another menu. */
  protected readonly isSub = signal(false);
  private layer: NaifLayer | null = null;
  private layerPlacement: NaifPlacement = {};
  /** Where a context menu opened (`openAt`); null beside its opener. */
  private point: { x: number; y: number } | null = null;
  private restore: HTMLElement | null = null;
  private lastOpener: HTMLElement | null = null;
  private parent: NaifDropdown | null = null;
  private child: NaifDropdown | null = null;
  private typed = '';
  private typedAt = 0;
  /**
   * Opened beside an element of the page — its trigger, or a submenu's
   * item in such a menu — the panel follows it while the page scrolls;
   * opened at a point, or by the menu service, a scroll closes it.
   */
  private follows = false;
  /** The anchor's ancestors that cut what overflows them: it is out of view past their edge. */
  private clips: readonly Element[] = [];

  ngOnDestroy(): void {
    this.child?.close();
    this.layer?.destroy();
    if (this.parent?.child === this) this.parent.child = null;
  }

  /** The layer, made at the first opening; none for an inline menu. */
  private layerOf(): NaifLayer | null {
    if (this.inline()) return null;
    // The layer reads the placement of each opening: below for a menu, after for a submenu.
    const placement = () => this.layerPlacement;
    this.layer ??= new NaifLayer(this.panel, {
      anchor: () => this.opener(),
      at: () => this.point,
      get placement() {
        return placement();
      },
      dismiss: (reason) => this.dismissed(reason),
      // A press in the open submenu is not outside.
      inside: () => (this.child ? [this.child.panel] : []),
    });
    return this.layer;
  }

  /**
   * A press outside closes it. A scroll of the page (never one inside the
   * panel) moves a panel opened from its trigger along with it — a filter
   * being filled in stays open, as UIStruct's dropdown did — until the
   * trigger has left the view; then, and for a menu opened at a point or
   * by the menu service, it closes.
   */
  private dismissed(reason: NaifDismissReason): void {
    const anchor = this.opener();
    if (reason === 'scroll' && this.follows && anchor && this.inView(anchor)) {
      this.layer?.reposition();
      return;
    }
    this.close();
  }

  /**
   * The anchor can still be seen: it is laid out and some of it lies
   * inside the window and inside every ancestor that cuts what overflows.
   */
  private inView(anchor: HTMLElement): boolean {
    const view = this.doc.defaultView;
    if (!view || !anchor.isConnected) return false;
    const box = anchor.getBoundingClientRect();
    if (box.width <= 0 && box.height <= 0) return false;
    const apart = (r: { top: number; right: number; bottom: number; left: number }) =>
      box.bottom <= r.top || box.top >= r.bottom || box.right <= r.left || box.left >= r.right;
    if (apart({ top: 0, left: 0, right: view.innerWidth, bottom: view.innerHeight })) return false;
    return !this.clips.some((clip) => apart(clip.getBoundingClientRect()));
  }

  /** The anchor's ancestors whose overflow is cut: read once per opening. */
  private clipsOf(anchor: HTMLElement): Element[] {
    const view = this.doc.defaultView;
    const out: Element[] = [];
    if (!view) return out;
    const root = this.doc.documentElement;
    for (let el = anchor.parentElement; el && el !== root; el = el.parentElement) {
      if (el === this.doc.body) break;
      const style = view.getComputedStyle(el);
      if (/auto|scroll|hidden|clip/.test(`${style.overflow} ${style.overflowX} ${style.overflowY}`))
        out.push(el);
    }
    return out;
  }

  /** Open it if closed, close it if open (UIStruct). */
  toggle(): void {
    if (this.open()) this.close(true);
    else this.openMenu();
  }

  /** Open it from its trigger, focus on its first item (UIStruct; ↓ on the trigger). */
  openMenu(): void {
    if (this.open()) return;
    const from = this.trigger()?.nativeElement ?? this.lastOpener;
    if (from instanceof HTMLElement) this.openFrom(from, 'first');
  }

  /**
   * Open next to `anchor` and give focus to the first or last item (or to
   * none, when the pointer opened it). A trigger and a submenu's item call
   * this; `parent` is the menu a submenu opens from.
   */
  openFrom(
    anchor: HTMLElement,
    focus: NaifMenuFocus = 'first',
    parent: NaifDropdown | null = null,
  ): void {
    this.ɵshow(anchor, { focus, parent });
  }

  /**
   * Open at a point — a context menu, where the pointer pressed (viewport
   * px) — for `opener`, which focus goes back to when it closes. Opened
   * again from the same opener, it moves to the new point.
   */
  openAt(
    opener: HTMLElement,
    point: { x: number; y: number },
    focus: NaifMenuFocus = 'first',
  ): void {
    this.ɵshow(opener, { focus, point });
  }

  /**
   * Open next to `anchor`, or at `point`; `restore` takes the focus back and
   * names the menu, the anchor by default. Beside an anchor it follows it
   * while the page scrolls; `scroll: 'close'` — and a point — closes it on
   * a scroll instead.
   * @internal
   */
  ɵshow(
    anchor: HTMLElement,
    options: {
      focus?: NaifMenuFocus;
      parent?: NaifDropdown | null;
      point?: { x: number; y: number } | null;
      placement?: NaifPlacement;
      restore?: HTMLElement | null;
      scroll?: 'follow' | 'close';
    } = {},
  ): void {
    const layer = this.layerOf();
    if (!layer) return;
    const focus = options.focus === undefined ? 'first' : options.focus;
    const parent = options.parent ?? null;
    if (this.opener() && this.opener() !== anchor) this.close();
    if (parent) {
      if (parent.child && parent.child !== this) parent.child.close();
      parent.child = this;
      this.parent = parent;
    }
    const restore = options.restore === undefined ? anchor : options.restore;
    if (restore && restore !== this.doc.body && !restore.id) restore.id = `${this.id()}-opener`;
    this.layerPlacement = parent
      ? // Beside its item, edge to edge: the shadow tells the two sheets apart (K-76).
        { side: 'after', align: 'start', offset: 0 }
      : (options.placement ?? { side: 'below', align: this.align(), ...this.placement() });
    const wasOpen = this.open();
    this.isSub.set(!!parent);
    this.point = options.point ?? null;
    // A submenu goes the way of the menu it opens from.
    this.follows = parent
      ? parent.follows
      : !this.point && (options.scroll ?? 'follow') === 'follow';
    this.clips = this.follows ? this.clipsOf(anchor) : [];
    this.restore = restore;
    this.namer.set(restore);
    this.lastOpener = anchor;
    this.opener.set(anchor);
    layer.open();
    if (focus && !this.popover()) this.focusAt(focus === 'first' ? 0 : this.ownItems().length - 1);
    if (!wasOpen) this.opened.emit();
  }

  /**
   * Close, with its submenu. Focus that was in it goes back to what opened
   * it; `restoreFocus` sends it there in any case (Esc).
   */
  close(restoreFocus = false): void {
    const anchor = this.opener();
    if (!anchor) return;
    this.child?.close();
    const active = this.doc.activeElement;
    const hadFocus = !!active && this.panel.contains(active);
    this.layer?.close();
    this.point = null;
    this.clips = [];
    const back = this.restore;
    this.restore = null;
    this.opener.set(null);
    if (this.parent?.child === this) this.parent.child = null;
    this.parent = null;
    if ((restoreFocus || hadFocus) && back) back.focus({ preventScroll: true });
    this.closed.emit();
  }

  /**
   * Place the open panel again — its items changed size.
   * @internal
   */
  ɵreposition(): void {
    this.layer?.reposition();
  }

  /**
   * Close this menu and the one it opened from: an item ran, or Tab.
   * @internal
   */
  closeAll(restoreFocus = false): void {
    if (this.parent) this.parent.closeAll(restoreFocus);
    else this.close(restoreFocus);
  }

  /**
   * The pointer came onto an item: focus follows it. A submenu does not
   * open by the pointer passing over its item, nor close when the pointer
   * passes over another: it opens by a press (K-76), so the way to it
   * crosses other items without losing it. An inline menu is part of the
   * page, so the pointer passing over it does not take the focus from a
   * field the reader is typing in: there focus follows the pointer once the
   * reader is in the menu.
   * @internal
   */
  hovered(item: NaifDropdownItem): void {
    if ((!this.open() && !this.inline()) || this.popover()) return;
    if (!this.open() && !this.holdsFocus()) return;
    item.host.focus({ preventScroll: true });
  }

  /** Whether the focus is in this menu or in a submenu it opened. */
  private holdsFocus(): boolean {
    const active = this.panel.ownerDocument.activeElement;
    return !!active && (this.panel.contains(active) || !!this.child?.holdsFocus());
  }

  /** The items drawn in this menu, in order — not those of a menu drawn inside it. */
  private ownItems(): NaifDropdownItem[] {
    const panel = this.panel;
    const out: NaifDropdownItem[] = [];
    for (const el of panel.querySelectorAll('.naif-dropdown-item')) {
      const item = ITEMS.get(el);
      if (item && el.closest('.naif-dropdown__panel') === panel) out.push(item);
    }
    return out;
  }

  private focusAt(index: number): void {
    const items = this.ownItems();
    if (!items.length) return;
    const i = ((index % items.length) + items.length) % items.length;
    this.focusItem(items[i].host);
  }

  /**
   * Focus an item without moving the page; in a menu cut to its room
   * (a small window) the menu itself scrolls to show it.
   */
  private focusItem(el: HTMLElement): void {
    el.focus({ preventScroll: true });
    const menu = this.panel;
    if (menu.scrollHeight <= menu.clientHeight) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }

  /** The event came from inside this panel, not from its trigger or a menu written inside it. */
  private mine(target: EventTarget | null): target is Element {
    return target instanceof Element && target.closest('.naif-dropdown__panel') === this.panel;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.mine(event.target) || event.defaultPrevented) return;
    const target = event.target;
    if (this.popover()) {
      // A popover's keys are its controls'; Esc closes it.
      if (event.key !== 'Escape' || !this.open()) return;
      this.close(true);
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    const items = this.ownItems();
    const at = items.findIndex((item) => item.host.contains(target));
    const item = at >= 0 ? items[at] : null;
    const onItem = !!item && target === item.host;
    const rtl = this.doc.defaultView?.getComputedStyle(this.panel).direction === 'rtl';
    const into = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    switch (event.key) {
      case 'ArrowDown':
        this.focusAt(at + 1);
        break;
      case 'ArrowUp':
        this.focusAt(at < 0 ? -1 : at - 1);
        break;
      case 'Home':
        this.focusAt(0);
        break;
      case 'End':
        this.focusAt(-1);
        break;
      case 'Enter':
      case ' ':
        // A button runs itself, a link follows itself on Enter; an item
        // that is neither is run here.
        if (!item || !onItem || item.kind === 'button') return;
        if (item.kind === 'link' && event.key === 'Enter') return;
        item.host.click();
        break;
      case into: {
        if (!item) return;
        const sub = item.naifSubmenu();
        if (sub && !item.off()) {
          sub.openFrom(item.host, 'first', this);
          break;
        }
        // The item's second action, from the item.
        const action = item.action();
        if (!action || !onItem) return;
        action.focus();
        break;
      }
      case back:
        if (item && !onItem && item.action()?.contains(target)) {
          item.host.focus();
          break;
        }
        if (!this.parent) return;
        this.close(true);
        break;
      case 'Delete': {
        const action = item?.action();
        if (!action || !onItem) return;
        action.click();
        break;
      }
      case 'Escape':
        if (!this.open()) return;
        this.close(true);
        event.stopPropagation();
        break;
      case 'Tab':
        // Back to the trigger without stopping the key: the browser then moves
        // on from the trigger, forwards or back.
        if (this.open()) this.closeAll(true);
        return;
      default:
        if (event.key.length !== 1) return;
        this.typeahead(event.key, at, items);
    }
    event.preventDefault();
  }

  /** A letter goes to the next item that begins with it; quick letters spell. */
  private typeahead(key: string, at: number, items: NaifDropdownItem[]): void {
    const now = Date.now();
    if (now - this.typedAt > TYPEAHEAD_RESET) this.typed = '';
    this.typedAt = now;
    const lang = this.panel.closest('[lang]')?.getAttribute('lang') || undefined;
    this.typed += key.toLocaleLowerCase(lang);
    // The same letter again goes round the items that begin with it.
    const same = [...this.typed].every((c) => c === this.typed[0]);
    const word = same ? this.typed[0] : this.typed;
    const start = same || at < 0 ? at + 1 : at;
    for (let k = 0; k < items.length; k++) {
      const i = (start + k) % items.length;
      if (items[i].text().toLocaleLowerCase(lang).startsWith(word)) {
        this.focusItem(items[i].host);
        return;
      }
    }
  }

  protected onClick(event: MouseEvent): void {
    if (this.popover() || !this.mine(event.target)) return;
    const item = this.ownItems().find((it) => it.host.contains(event.target as Node));
    // A disabled item swallows its own click before it gets here; so does
    // the item's second action.
    if (!item || item.off()) return;
    const sub = item.naifSubmenu();
    if (sub) {
      // A press opens it (K-76) and a second press closes it; Enter or
      // Space (a click with no pointer) goes into it, open or not.
      if (event.detail !== 0 && this.child === sub && sub.open()) {
        sub.close();
        return;
      }
      sub.openFrom(item.host, event.detail === 0 ? 'first' : null, this);
      return;
    }
    this.closeAll(true);
  }

  /**
   * The right button in an open menu opens nothing over it; nor does the
   * browser's contextmenu event that follows the Menu key (K-46).
   */
  protected onContextMenu(event: MouseEvent): void {
    if (this.mine(event.target)) event.preventDefault();
  }
}

/**
 * Opens a dropdown (spec §17): put it on the button the menu belongs to.
 * Written inside the `naif-dropdown`, it is that dropdown's trigger
 * (UIStruct `[strctDropdownTrigger]`); written anywhere else, it names the
 * dropdown it opens:
 *
 *   <naif-dropdown> <button naif-button naifDropdownTrigger>Actions</button> … </naif-dropdown>
 *   <button naif-button icon="more" iconOnly aria-label="Actions" [naifDropdownTrigger]="menu"></button>
 *
 * Sets `aria-haspopup` (`menu`, or `dialog` for a popover), `aria-expanded`
 * and `aria-controls`. A click (or Enter, Space) opens the menu with focus
 * on its first item and closes it again; ↓ opens it on the first item, ↑ on
 * the last. A trigger that says it cannot act (`aria-disabled`: a
 * `disabled` button with its `disabledReason`) opens nothing.
 */
@Directive({
  selector: '[naifDropdownTrigger]',
  host: {
    '[attr.aria-haspopup]': 'target() ? (target()!.popover() ? "dialog" : "menu") : null',
    '[attr.aria-expanded]': 'target() ? (expanded() ? "true" : "false") : null',
    '[attr.aria-controls]': 'target()?.id() ?? null',
    '(click)': 'toggle()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifDropdownTrigger {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The dropdown it is written in, if any. */
  private readonly around = inject(NaifDropdown, { optional: true });
  /** The dropdown it opens; empty (the bare attribute), the one it is written in. */
  readonly dropdown = input<NaifDropdown | '' | null | undefined>('', {
    alias: 'naifDropdownTrigger',
  });
  protected readonly target = computed(() => {
    const dropdown = this.dropdown();
    return dropdown === '' ? this.around : (dropdown ?? null);
  });
  protected readonly expanded = computed(() => this.target()?.openedFrom() === this.host);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.expanded()) this.target()?.close();
    });
  }

  private off(): boolean {
    return (
      this.host.getAttribute('aria-disabled') === 'true' ||
      (this.host as HTMLButtonElement).disabled === true
    );
  }

  protected toggle(): void {
    const dropdown = this.target();
    if (!dropdown || this.off()) return;
    if (this.expanded()) dropdown.close(true);
    else dropdown.openFrom(this.host, 'first');
  }

  protected onKeydown(event: KeyboardEvent): void {
    const dropdown = this.target();
    if (!dropdown || this.off() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && this.expanded()) {
      event.preventDefault();
      dropdown.close(true);
      return;
    }
    if (dropdown.popover()) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    dropdown.openFrom(this.host, event.key === 'ArrowDown' ? 'first' : 'last');
  }
}

/**
 * A second action at the end of an item — "delete this saved view" beside
 * "open it" (UIStruct `[strctDropdownItemAction]`). Its click stays its
 * own: the item does not run and the menu stays open. It is out of the Tab
 * order: → reaches it from its item, ← goes back, Delete on the item
 * presses it.
 *
 *   <naif-dropdown-item> Last week’s alarms
 *     <button naif-button naifDropdownItemAction variant="flat" size="sm" icon="trash" iconOnly
 *             aria-label="Delete the view" (click)="forget(view)"></button>
 *   </naif-dropdown-item>
 */
@Directive({
  selector: '[naifDropdownItemAction]',
  host: {
    class: 'naif-dropdown-item__action',
    tabindex: '-1',
    '(click)': '$event.stopPropagation()',
  },
})
export class NaifDropdownItemAction {}

/**
 * An icon of the page's own at the start of an item (UIStruct
 * `[strctDropdownItemIcon]`), where the `icon` input is not enough:
 *
 *   <naif-icon naifDropdownItemIcon name="shield" />
 *
 * It is drawn in the item's ink: colour says state in Naif, so `tone` is
 * taken and not drawn.
 */
@Directive({
  selector: '[naifDropdownItemIcon]',
  host: { class: 'naif-dropdown-item__lead naif-dd__itemlead' },
})
export class NaifDropdownItemIcon {
  /** UIStruct's colour for the icon: taken, not drawn — colour is state (K-61). */
  readonly tone = input('');
}

/**
 * An item's words, marked, when the item has a second line too (UIStruct
 * `[strctDropdownItemLabel]`): they come first in what the item is called.
 * Unmarked words are the label as well.
 */
@Directive({ selector: '[naifDropdownItemLabel]' })
export class NaifDropdownItemLabel {}

/**
 * A second line under an item's words, in the small tertiary ink (K-55;
 * UIStruct `[strctDropdownItemDescription]`):
 *
 *   <a naifDropdownItem routerLink="/recovery" [selected]="true">
 *     <span naifDropdownItemLabel>Site Recovery</span>
 *     <naif-badge naifDropdownItemDescription status="warning">2 VMs past RPO</naif-badge>
 *   </a>
 */
@Directive({
  selector: '[naifDropdownItemDescription]',
  host: { class: 'naif-dropdown-item__description naif-dd__itemdesc' },
})
export class NaifDropdownItemDescription {}

/**
 * An item of a dropdown (UIStruct `strct-dropdown-item`): an element of its
 * own, a link when it goes somewhere, or a native button:
 *
 *   <naif-dropdown-item icon="console" shortcut="Ctrl+↵" (click)="open()">Open console</naif-dropdown-item>
 *   <naif-dropdown-item icon="migrate" hint="2 hosts">Live migrate…</naif-dropdown-item>
 *   <naif-dropdown-item icon="power" critical>Shut down…</naif-dropdown-item>
 *   <naif-dropdown-item icon="stop" disabled disabledReason="operator only">Turn off</naif-dropdown-item>
 *   <a naifDropdownItem routerLink="/backup" [selected]="product === 'backup'">Backup</a>
 *   <button naifDropdownItem (click)="signOut()">Sign out</button>
 *
 * A link opens in a new tab with the modified click, as any link does; one
 * of a set takes `selected` and is a `menuitemradio` (K-55).
 *
 * 32 px high, 12 px in from both sides; the 14 px icon 10 px before the
 * words, 13/400. At the end, 12 px `text-tertiary`: a shortcut in mono, the
 * hint, or the reason it cannot run. When the words and the end do not
 * fit on one line of the menu, the end goes under the words and the row
 * grows: the words are never cut for it, and nothing is drawn past the
 * menu's edge. An action that asks for confirmation ends its words with
 * "…".
 *
 * An unauthorised item is not hidden (spec §9): `disabled` sets
 * `aria-disabled` and draws it in the disabled ink; its `disabledReason` (or
 * its `hint`) is written at the end, as its description. A reason without
 * `disabled` says nothing (K-64). It stays focusable — the keyboard reaches
 * it and hears why — but its click is swallowed before any `(click)` the
 * page bound.
 *
 * `data-naif-state="hover|focus"` shows a state without the pointer or the
 * keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'naif-dropdown-item, a[naifDropdownItem], button[naifDropdownItem]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `@if (icon()) {
      <naif-icon class="naif-dd__itemlead" [name]="icon()!" />
    }
    <ng-content select="[naifDropdownItemIcon]" />
    <span class="naif-dropdown-item__text naif-dd__itemtext"
      ><span class="naif-dropdown-item__label naif-dd__itemlabel"
        ><ng-content select="[naifDropdownItemLabel]" /><ng-content
      /></span>
      @if (reason()) {
        <span class="naif-dropdown-item__aside" [id]="asideId" aria-hidden="true">{{
          reason()
        }}</span>
      } @else if (shortcut()) {
        <span class="naif-dropdown-item__aside naif-dropdown-item__aside--key">{{
          shortcut()
        }}</span>
        @if (hint()) {
          <span [id]="asideId" hidden>{{ hint() }}</span>
        }
      } @else if (hint()) {
        <span class="naif-dropdown-item__aside" [id]="asideId" aria-hidden="true">{{
          hint()
        }}</span>
      }
      <ng-content select="[naifDropdownItemDescription]"
    /></span>
    <ng-content select="[naifDropdownItemAction]" />
    @if (selected()) {
      <naif-icon class="naif-dropdown-item__check" name="check" [size]="14" />
    }
    @if (naifSubmenu()) {
      <naif-icon class="naif-dropdown-item__more" name="chev-r" [size]="12" />
    }`,
  host: {
    class: 'naif-dropdown-item',
    role: 'menuitem',
    // A link goes somewhere and opens in a new tab (K-55). One of a set is
    // a radio item, its role and check written by `selected` itself, so a
    // page's own role (a checkbox item) is never undone.
    '[attr.type]': 'kind === "button" ? "button" : null',
    '[attr.tabindex]': 'tabStop()',
    '[class.naif-dropdown-item--selected]': 'selected() === true',
    // Written `disabled`, the item is still never natively disabled: a
    // disabled button takes no focus and strands the arrow keys (UIStruct
    // 4262053). The static attribute is taken off; aria-disabled says it.
    '[attr.disabled]': 'null',
    '[class.naif-dropdown-item--critical]': 'critical()',
    '[class.naif-dropdown-item--off]': 'off()',
    '[attr.aria-disabled]': 'off() ? "true" : null',
    '[attr.aria-describedby]': 'reason() || hint() ? asideId : null',
    '[attr.aria-haspopup]': 'naifSubmenu() ? "menu" : null',
    '[attr.aria-expanded]': 'naifSubmenu() ? (expanded() ? "true" : "false") : null',
    '[attr.aria-controls]': 'naifSubmenu()?.id() ?? null',
    '(pointerenter)': 'menu?.hovered(this)',
  },
})
export class NaifDropdownItem {
  private static next = 0;
  /**
   * The item's element.
   * @internal
   */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /**
   * A native button, a link, or an element of its own that the menu runs.
   * @internal
   */
  readonly kind: 'button' | 'link' | 'element' =
    this.host.tagName === 'BUTTON' ? 'button' : this.host.tagName === 'A' ? 'link' : 'element';
  /** The menu it is written in. */
  private readonly writtenIn = inject(NaifDropdown, { optional: true });
  /**
   * The menu it is drawn in: the one it is written in, unless a
   * `naif-submenu` between them draws it in its own.
   * @internal
   */
  get menu(): NaifDropdown | null {
    const owner = this.host.closest('.naif-dropdown__panel')?.parentElement;
    return (owner && DROPDOWNS.get(owner)) || this.writtenIn;
  }
  protected readonly asideId = `naif-dropdown-item-${NaifDropdownItem.next++}-aside`;

  /** A Naif icon name, drawn at 14 px before the words. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /** A keyboard shortcut at the end, in mono (`Ctrl+↵`). */
  readonly shortcut = input('');
  /**
   * A short line at the end in the tertiary ink, and the item's
   * description (UIStruct); with `disabled`, why it cannot run.
   */
  readonly hint = input<string | null | undefined>('');
  /** A destructive action: the critical word and icon, in the last group. */
  readonly critical = input(false, { transform: booleanAttribute });
  /** Unavailable; say why with `disabledReason`, or with `hint`. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it cannot run (`operator only`), said while `disabled`: written at
   * the end, it stays focusable. A reason alone never disables (K-64).
   */
  readonly disabledReason = input('');
  /** A dropdown that opens beside this item. */
  readonly naifSubmenu = input<NaifDropdown | null | undefined>(undefined);
  /**
   * One of a set (K-55): bound, the item is a `menuitemradio`, and the
   * chosen one (`true`, or the bare attribute) is 500 with a check at its
   * end. Unbound (or `null`), a plain item.
   */
  readonly selected = input<boolean | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined ? null : booleanAttribute(v)),
  });

  /**
   * It cannot run.
   * @internal
   */
  readonly off = this.disabled;
  /** The reason, while it cannot run. */
  protected readonly reason = computed(() => (this.disabled() ? this.disabledReason() : ''));
  protected readonly expanded = computed(() => this.naifSubmenu()?.openedFrom() === this.host);
  /** A menu's items are reached with the arrows; a focusable popover's keep a tab stop. */
  protected readonly tabStop = computed(() =>
    this.menu?.popover() && this.menu.focusable() ? '0' : '-1',
  );

  constructor() {
    ITEMS.set(this.host, this);
    // One of a set: a radio item, checked on the chosen one. Unbound, the
    // item keeps whatever role and check its page gave it.
    let wrote = false;
    effect(() => {
      const chosen = this.selected();
      if (chosen === null) {
        if (!wrote) return;
        wrote = false;
        this.host.setAttribute('role', 'menuitem');
        this.host.removeAttribute('aria-checked');
        return;
      }
      wrote = true;
      this.host.setAttribute('role', 'menuitemradio');
      this.host.setAttribute('aria-checked', chosen ? 'true' : 'false');
    });
    // A click on an item that cannot run does nothing: caught at the item,
    // before any (click) the page bound and before the menu closes. A
    // middle click too: a link that cannot run opens no tab (K-55).
    const stop = (event: Event) => {
      if (this.off()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.host.addEventListener('click', stop, true);
    this.host.addEventListener('auxclick', stop, true);
  }

  /**
   * The item's words, for type-ahead.
   * @internal
   */
  text(): string {
    const label = this.host.querySelector('.naif-dropdown-item__label');
    return (label?.textContent ?? '').trim();
  }

  /**
   * The item's second action, if it has one.
   * @internal
   */
  action(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('.naif-dropdown-item__action');
  }
}

/**
 * A named group of items — "Create" over the create actions, where a
 * divider alone leaves the group unsaid (UIStruct `strct-dropdown-group`).
 * The name is a LABEL, not an item: the arrows pass it by. A group after a
 * group starts under a divider.
 *
 *   <naif-dropdown-group label="Create"> <naif-dropdown-item>…</naif-dropdown-item> </naif-dropdown-group>
 */
@Component({
  selector: 'naif-dropdown-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (label()) {
      <div class="naif-dropdown-group__label" [id]="labelId" aria-hidden="true">
        {{ label() }}
      </div>
    }
    <ng-content />`,
  host: {
    class: 'naif-dropdown-group',
    role: 'group',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
  },
})
export class NaifDropdownGroup {
  private static next = 0;
  /** What the group is: read when a screen reader enters it. */
  readonly label = input('');
  protected readonly labelId = `naif-dropdown-group-${NaifDropdownGroup.next++}`;
}

/** A line between groups of a dropdown: `line-divider`, 12 px in from both sides. */
@Component({
  selector: 'naif-dropdown-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { class: 'naif-dropdown-divider', role: 'separator' },
})
export class NaifDropdownDivider {}

/** One entry of a menu built from data (UIStruct `StrctMenuItem`). */
export interface NaifMenuItem {
  /** The words; none for a divider. */
  label?: string;
  /** A Naif icon name, before the words. */
  icon?: NaifIconKey;
  /** A destructive action: the critical word and icon. */
  critical?: boolean;
  /** Unavailable: reached, said, never run. Say why with `hint`. */
  disabled?: boolean;
  /** A short line at the end and the entry's description; with `disabled`, why. */
  hint?: string;
  /** A divider in place of an entry. */
  divider?: boolean;
  /** A submenu. */
  children?: NaifMenuItem[];
  /** Run on choosing it, with the menu's `data`. */
  action?: (data?: unknown) => void;
  /** Anything of the page's own. */
  data?: unknown;
}

/** Where a menu opened from data sits against its anchor (UIStruct `StrctMenuPlacement`). */
export type NaifMenuPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right-start' | 'left-start';

/** What `NaifMenuService.open` takes (UIStruct `StrctMenuOpenOptions`). */
export interface NaifMenuOpenOptions {
  /** The point to open at (viewport px), where there is no anchor. */
  x?: number;
  y?: number;
  /** The control the menu belongs to, or its box: the menu opens beside it, never over it. */
  anchor?: Element | DOMRect;
  /** The side and the end of the anchor; turned at the edge of the screen. */
  placement?: NaifMenuPlacement;
  /** The gap to the anchor, px; the mat's width by default (K-13). */
  offset?: number;
  /** The entries. */
  items: NaifMenuItem[];
  /** Given to each entry's `action`. */
  data?: unknown;
  /** Called with the chosen entry, after its `action`. */
  onSelect?: (item: NaifMenuItem) => void;
}

/** UIStruct's sides in Naif's: right and left are the after and before sides (D-3). */
const PLACEMENTS: Record<NaifMenuPlacement, NaifPlacement> = {
  'bottom-start': { side: 'below', align: 'start' },
  'bottom-end': { side: 'below', align: 'end' },
  'top-start': { side: 'above', align: 'start' },
  'top-end': { side: 'above', align: 'end' },
  'right-start': { side: 'after', align: 'start' },
  'left-start': { side: 'before', align: 'start' },
};

/**
 * A menu drawn from data (UIStruct `strct-menu-panel`): a `naif-dropdown`
 * of its entries, and one of its own beside each entry with `children`.
 * The menu service and `[naifContextMenu]` make it; a page may write it too:
 *
 *   @if (menuAt(); as at) {
 *     <naif-menu-panel [items]="actions" [x]="at.x" [y]="at.y"
 *                      (select)="run($event)" (closed)="menuAt.set(null)" />
 *   }
 *
 * Written, it opens as it is drawn, in the browser's top layer: at `x`, `y`
 * (viewport px), or beside `anchorRect` on the `placement` side, `offset`
 * away — the mat's width unless given (K-13). Its first entry that can run
 * takes the focus, and the focus goes back where it was when it closes.
 * `submenu` draws it in the flow of the page instead; there ← (→ right to
 * left) asks the page to put it away (`back`).
 *
 * Choosing an entry says which (`select`); the panel does not run the
 * entry's `action` — the menu service does. A menu in a layer then closes,
 * as Esc, Tab, a press outside and a scroll of the page close it, and says
 * so (`closed`): the page removes the panel. An entry with `children` opens
 * them beside it, with → or the pointer; ← and Esc close only that submenu.
 */
@Component({
  selector: 'naif-menu-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifDropdown, NaifDropdownItem, NaifDropdownDivider],
  template: `<span #anchor class="naif-menu-panel__anchor" aria-hidden="true"></span>
    <naif-dropdown [inline]="submenu() && !parent" (closed)="onClosed()">
      @for (item of items(); track $index) {
        @if (item.divider) {
          <naif-dropdown-divider />
        } @else {
          <button
            naifDropdownItem
            [icon]="item.icon"
            [critical]="!!item.critical"
            [disabled]="!!item.disabled"
            [hint]="item.hint ?? ''"
            [naifSubmenu]="subAt($index)"
            (click)="choose(item)"
          >
            {{ item.label }}
          </button>
        }
      }
    </naif-dropdown>
    @for (item of items(); track $index) {
      @if (item.children?.length) {
        <naif-menu-panel [items]="item.children!" [data]="data()" (select)="chosen($event)" />
      }
    }`,
  host: { class: 'naif-menu-panel', '(keydown)': 'onKeydown($event)' },
  styles: `
    .naif-menu-panel {
      display: contents;
    }
    /* Where a menu opened at a point or a box is placed from: it draws nothing. */
    .naif-menu-panel__anchor {
      position: fixed;
      pointer-events: none;
    }
  `,
})
export class NaifMenuPanel {
  private readonly doc = inject(DOCUMENT);
  /** The panel this one is a submenu of, drawn by it; null for a menu of its own. */
  protected readonly parent = inject(NaifMenuPanel, { optional: true, skipSelf: true });

  /** The entries. */
  readonly items = input.required<readonly NaifMenuItem[]>();
  /** Given on to the submenus; the menu service gives it to each entry's `action`. */
  readonly data = input<unknown>(undefined);
  /** Where it opens, in viewport px, when it has no `anchorRect`. */
  readonly x = input(0);
  readonly y = input(0);
  /** Drawn in the flow of the page, not in a layer; ← asks for `back`. */
  readonly submenu = input(false, { transform: booleanAttribute });
  /** The box of the control it belongs to: it opens beside it, never over it. */
  readonly anchorRect = input<DOMRect | null>(null);
  /** The side and the end of `anchorRect`; turned at the edge of the screen. */
  readonly placement = input<NaifMenuPlacement>('bottom-start');
  /** The gap to `anchorRect`, px. Unset: the mat's width (K-13). */
  readonly offset = input<number | undefined>(undefined);

  /** An entry was chosen, here or in a submenu. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name (K-61); the panel holds no field whose native event could reach it
  readonly select = output<NaifMenuItem>();
  /** It closed: an entry ran, Esc, Tab, a press outside or a scroll. */
  readonly closed = output<void>();
  /** UIStruct's name for {@link closed}. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name (K-62); the panel is no dialog
  readonly close = output<void>();
  /** ← (→ right to left) in a `submenu` panel: the page should put it away. */
  readonly back = output<void>();

  /**
   * Its dropdown.
   * @internal
   */
  readonly dropdown = viewChild.required(NaifDropdown);
  /** The empty element a menu at a point or a box is placed from. */
  private readonly anchor = viewChild.required<ElementRef<HTMLElement>>('anchor');
  private readonly subs = viewChildren(NaifMenuPanel);
  /** Opened by the menu service, or by itself once drawn. */
  private shown = false;

  constructor() {
    afterNextRender(() => {
      if (this.parent || this.shown) return;
      if (this.submenu()) {
        this.focusFirst();
        return;
      }
      const rect = this.anchorRect();
      this.ɵshow(rect ? { box: rect } : {});
    });
  }

  /** The submenu of the entry at `index`: the k-th panel drawn for an entry with children. */
  protected subAt(index: number): NaifDropdown | null {
    const items = this.items();
    if (!items[index]?.children?.length) return null;
    const k = items.slice(0, index).filter((item) => item.children?.length).length;
    return this.subs()[k]?.dropdown() ?? null;
  }

  protected choose(item: NaifMenuItem): void {
    if (item.disabled || item.children?.length) return;
    this.select.emit(item);
  }

  protected chosen(item: NaifMenuItem): void {
    this.select.emit(item);
  }

  /** A submenu closing is not the menu closing; the menu's own closing is said. */
  protected onClosed(): void {
    if (this.parent) return;
    this.closed.emit();
    this.close.emit();
  }

  /** A panel in the flow has no layer to close: Esc, Tab and ← are said to the page. */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.parent || !this.submenu() || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const view = this.doc.defaultView;
    const rtl = view?.getComputedStyle(this.dropdown().panel).direction === 'rtl';
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.onClosedInFlow();
        break;
      case 'Tab':
        this.onClosedInFlow();
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        event.preventDefault();
        event.stopPropagation();
        this.back.emit();
        break;
    }
  }

  private onClosedInFlow(): void {
    this.closed.emit();
    this.close.emit();
  }

  /**
   * Open in its layer beside an element, a box, or at the panel's `x`, `y`.
   * The menu service calls it; a panel written in a page, once drawn.
   * `element` counts as inside and takes the focus back if it can; `box` is
   * a box on the screen; `restore` is where the focus goes back
   * (`undefined` lets the panel choose).
   * @internal
   */
  ɵshow(anchor: {
    element?: HTMLElement | null;
    box?: { top: number; left: number; width: number; height: number } | null;
    restore?: HTMLElement | null;
  }): void {
    this.shown = true;
    const active = this.doc.activeElement;
    const before = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    const dropdown = this.dropdown();
    const offset = this.offset();
    const placement = {
      ...PLACEMENTS[this.placement()],
      ...(offset === undefined ? {} : { offset }),
    };
    // A menu from data closes when the page scrolls, as UIStruct's menu
    // service's did: it is a moment's choice, not a panel to work in.
    const element = anchor.element;
    if (element) {
      const back =
        anchor.restore !== undefined
          ? anchor.restore
          : element.matches(FOCUSABLE)
            ? element
            : before;
      dropdown.ɵshow(element, { placement, restore: back, focus: null, scroll: 'close' });
    } else {
      // A box, a point: placed from the panel's empty anchor.
      const proxy = this.anchor().nativeElement;
      const back = anchor.restore !== undefined ? anchor.restore : before;
      const box = anchor.box;
      if (box) {
        Object.assign(proxy.style, {
          top: `${box.top}px`,
          left: `${box.left}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        });
        dropdown.ɵshow(proxy, { placement, restore: back, focus: null, scroll: 'close' });
      } else {
        dropdown.ɵshow(proxy, {
          point: { x: this.x(), y: this.y() },
          restore: back,
          focus: null,
          scroll: 'close',
        });
      }
    }
    this.focusFirst();
  }

  /**
   * Its entries were drawn anew while it is open (the menu service
   * follows a source): placed again for their size; the focus, if it was
   * in the menu and its entry went, on the first entry that can run.
   * @internal
   */
  ɵfollowed(hadFocus: boolean): void {
    const dropdown = this.dropdown();
    dropdown.ɵreposition();
    if (hadFocus && !dropdown.panel.contains(this.doc.activeElement)) this.focusFirst();
  }

  /** The focus on the first entry that can run; on the first entry when none can (UIStruct). */
  private focusFirst(): void {
    const panel = this.dropdown().panel;
    const first =
      panel.querySelector<HTMLElement>(
        ':scope > .naif-dropdown-item:not([aria-disabled="true"])',
      ) ?? panel.querySelector<HTMLElement>(':scope > .naif-dropdown-item');
    first?.focus({ preventScroll: true });
  }
}

/**
 * A submenu written inside a dropdown (UIStruct `strct-submenu`): an item
 * that opens, beside it, a menu of the items written in it.
 *
 *   <naif-dropdown>
 *     <button naif-button naifDropdownTrigger>Actions</button>
 *     <naif-submenu label="Power" icon="power">
 *       <naif-dropdown-item (click)="start()">Start</naif-dropdown-item>
 *       <naif-dropdown-item (click)="shutDown()">Shut down…</naif-dropdown-item>
 *     </naif-submenu>
 *   </naif-dropdown>
 *
 * Its items are the dropdown's own: the same sheet, keys and reasons. It
 * opens with a press — not by the pointer passing over (K-76) — and a
 * second press closes it; Enter, Space and → (← right to left) open it with
 * the focus on its first item; ← and Esc close it and give the focus back
 * to its item. Its menu sits on the after side of the item, turned at
 * the edge of the screen. `[naifSubmenuLabel]` adds to the item's words;
 * `open` says whether the submenu is open, and set, opens or closes it.
 */
@Component({
  selector: 'naif-submenu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifDropdown, NaifDropdownItem],
  template: `<button naifDropdownItem [icon]="icon()" [naifSubmenu]="sub">
      {{ label() }}<ng-content select="[naifSubmenuLabel]" />
    </button>
    <naif-dropdown #sub (opened)="open.set(true)" (closed)="open.set(false)">
      <ng-content />
    </naif-dropdown>`,
  host: { class: 'naif-submenu' },
  styles: `
    .naif-submenu {
      display: contents;
    }
  `,
})
export class NaifSubmenu {
  /** The item's words. */
  readonly label = input('');
  /** A Naif icon name, before the words. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /** The submenu is open; set, it opens or closes the submenu while its menu is open. */
  readonly open = signal(false);

  private readonly item = viewChild.required(NaifDropdownItem);
  private readonly menu = viewChild.required(NaifDropdown);

  constructor() {
    effect(() => {
      const want = this.open();
      untracked(() => {
        const menu = this.menu();
        if (want === menu.open()) return;
        if (!want) {
          menu.close();
          return;
        }
        const item = this.item();
        const parent = item.menu;
        // A submenu opens beside its item, so only while the item is shown.
        if (parent && !parent.open() && !parent.inline()) {
          this.open.set(false);
          return;
        }
        menu.openFrom(item.host, null, parent);
      });
    });
  }
}

/**
 * Opens a menu built from data (UIStruct `StrctMenuService`): one at a
 * time, in `<body>`, at a point or beside its anchor. Choosing an entry runs
 * its `action` with `data`, then `onSelect`, and closes the menu; the focus
 * goes back to the anchor, or to what had it before.
 *
 *   this.menus.open({ anchor: button, placement: 'bottom-end', items, data: vm });
 *
 * The menu is Naif's `naif-dropdown`: its keys, its submenus, an entry that
 * cannot run reached and said, never run.
 */
@Injectable({ providedIn: 'root' })
export class NaifMenuService {
  private readonly appRef = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  private ref: ComponentRef<NaifMenuPanel> | null = null;
  /** The open menu following its source, if it was given one. */
  private follow: EffectRef | null = null;

  /** Open a menu of `items`; one already open closes first. */
  open(options: NaifMenuOpenOptions): void {
    this.ɵopen(options);
  }

  /**
   * As `open`; `restore` takes the focus back in place of what had it.
   * `live` is where the entries come from: while the menu is open it
   * follows it — a source whose signals change (rights that arrive after
   * the menu opened) redraws the entries in place, and one that has none
   * left closes the menu.
   * @internal
   */
  ɵopen(
    options: NaifMenuOpenOptions,
    restore?: HTMLElement | null,
    live?: () => readonly NaifMenuItem[],
  ): void {
    this.close();
    if (!options.items?.length) return;
    const ref = createComponent(NaifMenuPanel, {
      environmentInjector: this.environmentInjector,
    });
    ref.setInput('items', options.items);
    ref.setInput('data', options.data);
    ref.setInput('x', options.x ?? 0);
    ref.setInput('y', options.y ?? 0);
    ref.setInput('placement', options.placement ?? 'bottom-start');
    ref.setInput('offset', options.offset);
    this.appRef.attachView(ref.hostView);
    this.doc.body.appendChild(ref.location.nativeElement);
    ref.changeDetectorRef.detectChanges();
    this.ref = ref;
    const panel = ref.instance;
    panel.select.subscribe((item) => {
      item.action?.(options.data);
      options.onSelect?.(item);
    });
    panel.closed.subscribe(() => {
      if (this.ref === ref) this.close();
    });
    const anchor = options.anchor;
    if (anchor instanceof HTMLElement) panel.ɵshow({ element: anchor, restore });
    else
      panel.ɵshow({
        box: anchor ? (anchor instanceof Element ? anchor.getBoundingClientRect() : anchor) : null,
        restore,
      });
    if (live) this.follow = this.followSource(ref, live);
  }

  /**
   * Keep an open menu's entries those of its source: computed only while
   * the menu is open, redrawn in place (the focus stays on its place, or
   * goes to the first entry that can run if its entry went), and the menu
   * closed when nothing is left in it.
   */
  private followSource(
    ref: ComponentRef<NaifMenuPanel>,
    live: () => readonly NaifMenuItem[],
  ): EffectRef {
    let shown = untracked(live);
    return effect(
      () => {
        const items = live();
        untracked(() => {
          if (this.ref !== ref || items === shown) return;
          shown = items;
          if (!items.length) {
            this.close();
            return;
          }
          const panel = ref.instance.dropdown().panel;
          const had = panel.contains(this.doc.activeElement);
          ref.setInput('items', [...items]);
          ref.changeDetectorRef.detectChanges();
          ref.instance.ɵfollowed(had);
        });
      },
      { injector: this.environmentInjector },
    );
  }

  /** Close the open menu, if any. */
  close(): void {
    const ref = this.ref;
    if (!ref) return;
    this.ref = null;
    this.follow?.destroy();
    this.follow = null;
    ref.instance.dropdown().close();
    this.appRef.detachView(ref.hostView);
    ref.destroy();
  }
}

/**
 * Opens a menu from the right button, or from the keyboard's Shift+F10 and
 * Menu key, on any element (K-46; UIStruct `[strctContextMenu]`). The menu
 * is built from data, or is a `naif-dropdown` of the page:
 *
 *   <div [naifContextMenu]="itemsFor(vm)" [naifContextMenuData]="vm" (menuSelect)="log($event)">…</div>
 *   <a [routerLink]="vm.link" [naifContextMenu]="actions">{{ vm.name }}</a>
 *   <naif-dropdown #actions title="VM · SQL-PRD-01"> … </naif-dropdown>
 *
 * The right button opens the menu where the pointer pressed; the keys open
 * it beside the element that has the focus, on its first item. What
 * opened it — the link or button pressed, or else this element — takes the
 * focus back when it closes. Entries given anew while it is open are drawn
 * in place; with none left it closes.
 *
 * A context menu is a shortcut, never the only way: it cannot be seen, and
 * a touch screen or a keyboard does not find it unless told. The same menu
 * opens from a visible trigger too — a ⋯, a button.
 *
 * The browser keeps its own menu where it is wanted: on selected text (to
 * copy it), in a field (to paste), and with Shift held (to open a link in a
 * new tab, to inspect). With `null` or no entries the menu is the
 * browser's everywhere.
 */
@Directive({
  selector: '[naifContextMenu]',
  host: {
    '(contextmenu)': 'onContextMenu($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifContextMenuTrigger {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly menus = inject(NaifMenuService);
  /** The entries, or a dropdown of the page; null or none leaves the browser's own. */
  readonly items = input.required<readonly NaifMenuItem[] | NaifDropdown | null | undefined>({
    alias: 'naifContextMenu',
  });
  /** Given to each entry's `action`. */
  readonly data = input<unknown>(undefined, { alias: 'naifContextMenuData' });
  /** An entry was chosen. */
  readonly menuSelect = output<NaifMenuItem>();

  private menu(): readonly NaifMenuItem[] | NaifDropdown | null {
    const items = this.items();
    if (!items) return null;
    return items instanceof NaifDropdown || items.length ? items : null;
  }

  protected onContextMenu(event: MouseEvent): void {
    const menu = this.menu();
    // In a menu written inside this element, the press is the menu's.
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    if (!menu || ɵnaifBrowserMenu(event)) return;
    event.preventDefault();
    const opener = this.openerOf(event.target);
    const point = { x: event.clientX, y: event.clientY };
    if (menu instanceof NaifDropdown) menu.openAt(opener, point);
    else this.menus.ɵopen({ ...point, ...this.from(menu) }, opener, this.live);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const menu = this.menu();
    if (!menu || !ɵnaifMenuKey(event) || ɵnaifInField(event.target)) return;
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    // The browser's contextmenu event, if one still follows, finds the
    // focus on the menu's first item, and the menu keeps it.
    event.preventDefault();
    const opener = this.openerOf(event.target);
    if (menu instanceof NaifDropdown) menu.openFrom(opener, 'first');
    else this.menus.ɵopen({ anchor: opener, ...this.from(menu) }, opener, this.live);
  }

  /**
   * The entries as they are now: the open menu follows them — entries
   * given anew while it is open are drawn in place; none left closes it.
   */
  private readonly live = (): readonly NaifMenuItem[] => {
    const items = this.items();
    return items && !(items instanceof NaifDropdown) ? items : [];
  };

  private from(
    items: readonly NaifMenuItem[],
  ): Pick<NaifMenuOpenOptions, 'items' | 'data' | 'onSelect'> {
    return {
      items: [...items],
      data: this.data(),
      onSelect: (item) => this.menuSelect.emit(item),
    };
  }

  /** The link or button pressed, inside this element; else this element. */
  private openerOf(target: EventTarget | null): HTMLElement {
    const element = target instanceof Element ? target : null;
    const focusable = element?.closest<HTMLElement>(FOCUSABLE);
    return focusable && this.host.contains(focusable) ? focusable : this.host;
  }
}
