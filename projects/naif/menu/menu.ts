import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  Directive,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  output,
  signal,
  type InputSignal,
} from '@angular/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { ɵnaifBrowserMenu, ɵnaifInField, ɵnaifMenuKey } from '@akcelik/naif/core';
import { NAIF_LAYER_STYLES, NaifLayer, NaifPlacement } from '@akcelik/naif/overlay';

let nextId = 0;

/** Where focus goes when a menu opens: its first item, its last, or nowhere (a hover). */
export type NaifMenuFocus = 'first' | 'last' | null;

/** Clears the type-ahead after this long without a key (ms). */
const TYPEAHEAD_RESET = 500;

/**
 * A menu (spec §17, decision K-9): a sheet of actions laid on the page with
 * its mat, no edge. Written in the template, opened by a trigger:
 *
 *   <button naif-button variant="ghost" icon="more" iconOnly aria-label="Actions for SQL-PRD-01"
 *           [naifMenuTrigger]="actions"></button>
 *   <naif-menu #actions context="VM · SQL-PRD-01">
 *     <button naif-menu-item icon="console" shortcut="Ctrl+↵" (click)="open()">Open console</button>
 *     <button naif-menu-item icon="migrate" [naifSubmenu]="hosts">Live migrate to</button>
 *     <naif-menu-divider />
 *     <button naif-menu-item icon="power" danger (click)="confirmShutDown()">Shut down…</button>
 *     <button naif-menu-item icon="stop" disabledReason="operator only">Turn off</button>
 *   </naif-menu>
 *   <naif-menu #hosts> <button naif-menu-item (click)="move('N02')">HV-DC2-N02</button> … </naif-menu>
 *
 * - The panel is `role="menu"`, between 200 and 320 px wide, as wide as its
 *   words. `context` is the optional LABEL row on top — the kind and the name
 *   (`VM · SQL-PRD-01`), or the count in a bulk action (`3 VMs`) — and, when
 *   given, the menu's accessible name; without it the menu is named by
 *   `aria-label`, or else by what opened it.
 * - It opens below its trigger, at its start (`placement`), in the browser's
 *   top layer (`NaifLayer`); a press outside it or a scroll of the page
 *   closes it.
 * - Keyboard: ↑ ↓ go round, Home and End to the ends, Enter and Space run the
 *   item, a letter goes to the next item that begins with it, Esc closes and
 *   gives focus back to the trigger, Tab closes and moves on from the
 *   trigger. Running an item closes the menu and gives focus back to the
 *   trigger; the item's own `(click)` is the action.
 * - A submenu, one level only: `[naifSubmenu]` on an item names another
 *   `naif-menu`, written beside this one (not inside it). It opens on the
 *   after side with → or the pointer, closes back to its item with ← or Esc.
 * - `inline` draws the menu open in the flow of the page, with no trigger and
 *   no layer — for documentation and tests.
 */
@Component({
  selector: 'naif-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (context()) {
      <div class="naif-menu__context" [id]="contextId()" aria-hidden="true">
        {{ contextParts().kind
        }}<span class="naif-menu__context-name">{{ contextParts().name }}</span>
      </div>
    }
    <ng-content />`,
  host: {
    class: 'naif-layer naif-menu',
    role: 'menu',
    '[id]': 'id()',
    '[class.naif-layer--inline]': 'inline()',
    '[class.naif-menu--sub]': 'isSub()',
    '[attr.aria-labelledby]': 'labelledBy()',
    '(keydown)': 'onKeydown($event)',
    '(click)': 'onClick($event)',
    // The right button in an open menu opens nothing over it; nor does the
    // browser's contextmenu event that follows the Menu key (K-46).
    '(contextmenu)': '$event.preventDefault()',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The sheet: as wide as its words, between the two measures. Two
         classes, so the layer's own rules never undo these, whatever order
         the stylesheets come in. */
      .naif-menu.naif-layer {
        min-width: var(--nf-menu-min-w);
        max-width: var(--nf-menu-max-w);
        padding: 4px 0;
      }
      /* A submenu rises by its own padding, so its first item sits level
         with the item that opened it. */
      .naif-menu--sub.naif-layer {
        margin-top: -4px;
      }
      .naif-menu.naif-layer--inline {
        display: block;
        width: max-content;
      }
      /* The context: what the actions are for, in the book's small capitals. */
      .naif-menu__context {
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
      .naif-menu__context-name {
        text-transform: none;
      }

      /* An item: a line of the sheet. The pointer tints it; the keyboard
         draws the accent inside it, as on a row of the tree. */
      .naif-menu-item {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        height: var(--nf-menu-item-h);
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
      .naif-menu-item > .naif-icon {
        color: var(--nf-text-secondary);
      }
      .naif-menu-item__label {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* A second line under the words (K-55): the row grows to hold it, the
         words and the line are one column. Without one, the wrapper makes
         no box and the row is as it always was. */
      .naif-menu-item__text {
        display: contents;
      }
      .naif-menu-item:has(.naif-menu-item__description) {
        height: auto;
        min-height: var(--nf-menu-item-h);
        padding-block: 6px;
      }
      .naif-menu-item:has(.naif-menu-item__description) > .naif-menu-item__text {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .naif-menu-item__description {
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
      .naif-menu-item--selected {
        font-weight: 500;
      }
      .naif-menu-item > .naif-menu-item__check {
        flex: none;
        color: var(--nf-text-primary);
      }
      /* The right side: a shortcut in mono, a note, or why it cannot run. */
      .naif-menu-item__aside {
        flex: none;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-menu-item__aside--key {
        font-family: var(--nf-font-mono);
      }
      .naif-menu-item > .naif-menu-item__more {
        color: var(--nf-text-tertiary);
      }
      .naif-menu-item__more:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-menu-item:not(.naif-menu-item--off):is(:hover, [data-naif-state~='hover']),
      .naif-menu-item[aria-expanded='true'] {
        background: var(--nf-surface-hover);
      }
      /* Keyboard focus is the soft halo turned inward, no line (K-14). */
      .naif-menu-item:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* danger: the critical word and its icon */
      .naif-menu-item--danger,
      .naif-menu-item--danger > .naif-icon {
        color: var(--nf-status-critical);
      }
      /* unauthorised: on the sheet, in the disabled ink, saying why */
      .naif-menu-item--off,
      .naif-menu-item--off > .naif-icon {
        color: var(--nf-text-disabled);
        cursor: default;
      }

      /* A divider parts the groups, 12 px in from both sides. */
      .naif-menu-divider {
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
        .naif-menu-item:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-menu-item:not(.naif-menu-item--off):is(:hover, [data-naif-state~='hover']),
        .naif-menu-item[aria-expanded='true'] {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-menu-item:not(.naif-menu-item--off):is(:hover, [data-naif-state~='hover'])
          > :is(.naif-icon, .naif-menu-item__aside, .naif-menu-item__more),
        .naif-menu-item[aria-expanded='true']
          > :is(.naif-icon, .naif-menu-item__aside, .naif-menu-item__more) {
          color: HighlightText;
        }
        .naif-menu-item:not(.naif-menu-item--off):is(
            :hover,
            [data-naif-state~='hover'],
            [aria-expanded='true']
          ):is(:focus-visible, [data-naif-state~='focus']) {
          outline-color: HighlightText;
          box-shadow: none;
        }
        .naif-menu-item--off,
        .naif-menu-item--off > * {
          color: GrayText;
        }
        .naif-menu-divider {
          border-top-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifMenu implements OnInit, OnDestroy {
  private readonly doc = inject(DOCUMENT);
  /**
   * The panel element.
   * @internal
   */
  readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The panel's id, for the trigger's `aria-controls`. */
  readonly id = input(`naif-menu-${nextId++}`);
  /** The LABEL row on top: `VM · SQL-PRD-01`, or `3 VMs` for a bulk action. */
  readonly context = input('');
  /** Drawn open in the flow of the page, with no layer: for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Where it opens from its trigger; below, at the start, by default. A submenu opens after. */
  readonly placement = input<NaifPlacement>({ side: 'below', align: 'start' });

  /** It opened. */
  readonly opened = output<void>();
  /** It closed — an item ran, Esc, Tab, a press outside or a scroll. */
  readonly closed = output<void>();

  private readonly items = contentChildren(NaifMenuItem, { descendants: true });
  /** What opened it — a trigger, or an item of the parent menu; null while closed. */
  private readonly opener = signal<HTMLElement | null>(null);
  /**
   * The element that opened it now; null while closed.
   * @internal
   */
  readonly openedFrom = this.opener.asReadonly();
  readonly isOpen = computed(() => this.opener() !== null);

  protected readonly contextId = computed(() => `${this.id()}-context`);
  /**
   * "VM · SQL-PRD-01": the kind (a LABEL, uppercase) and, after the first
   * " · ", the name in its own case. A context without a name ("3 VMs") is
   * all kind.
   */
  protected readonly contextParts = computed(() => {
    const context = this.context();
    const at = context.indexOf(' · ');
    return at < 0
      ? { kind: context, name: '' }
      : { kind: context.slice(0, at + 3), name: context.slice(at + 3) };
  });
  protected readonly labelledBy = computed(() => {
    if (this.context()) return this.contextId();
    if (this.host.hasAttribute('aria-label')) return null;
    return this.opener()?.id || null;
  });

  /** Open beside an item of another menu. */
  protected readonly isSub = signal(false);
  private layer: NaifLayer | null = null;
  private layerPlacement: NaifPlacement = {};
  /** Where a context menu opened (`openAt`); null beside its opener. */
  private point: { x: number; y: number } | null = null;
  private parent: NaifMenu | null = null;
  private child: NaifMenu | null = null;
  private typed = '';
  private typedAt = 0;

  ngOnInit(): void {
    if (this.inline()) return;
    // The layer reads the placement of each opening: below for a menu, after for a submenu.
    const placement = () => this.layerPlacement;
    this.layer = new NaifLayer(this.host, {
      anchor: () => this.opener(),
      at: () => this.point,
      get placement() {
        return placement();
      },
      dismiss: () => this.close(),
      // A press in the open submenu is not outside.
      inside: () => (this.child ? [this.child.host] : []),
    });
  }

  ngOnDestroy(): void {
    this.child?.close();
    this.layer?.destroy();
    if (this.parent?.child === this) this.parent.child = null;
  }

  /**
   * Open next to `anchor` and give focus to the first or last item (or to
   * none, when the pointer opened it). The trigger and a submenu's item call
   * this; `parent` is the menu a submenu opens from.
   */
  open(anchor: HTMLElement, focus: NaifMenuFocus = 'first', parent: NaifMenu | null = null): void {
    this.show(anchor, focus, parent, null);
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
    this.show(opener, focus, null, point);
  }

  private show(
    anchor: HTMLElement,
    focus: NaifMenuFocus,
    parent: NaifMenu | null,
    point: { x: number; y: number } | null,
  ): void {
    const layer = this.layer;
    if (!layer) return;
    if (this.opener() && this.opener() !== anchor) this.close();
    if (parent) {
      if (parent.child && parent.child !== this) parent.child.close();
      parent.child = this;
      this.parent = parent;
    }
    if (!anchor.id) anchor.id = `${this.id()}-opener`;
    this.layerPlacement = parent
      ? // Beside its item, one mat's width away, so the two sheets keep their mats.
        { side: 'after', align: 'start', offset: this.matWidth() }
      : this.placement();
    const wasOpen = this.isOpen();
    this.isSub.set(!!parent);
    this.point = point;
    this.opener.set(anchor);
    layer.open();
    if (focus) this.focusAt(focus === 'first' ? 0 : this.ownItems().length - 1);
    if (!wasOpen) this.opened.emit();
  }

  /**
   * Close, with its submenu. Focus that was in it goes back to what opened
   * it; `returnFocus` sends it there in any case (Esc).
   */
  close(returnFocus = false): void {
    const anchor = this.opener();
    if (!anchor) return;
    this.child?.close();
    const active = this.doc.activeElement;
    const hadFocus = !!active && this.host.contains(active);
    this.layer?.close();
    this.point = null;
    this.opener.set(null);
    if (this.parent?.child === this) this.parent.child = null;
    this.parent = null;
    if (returnFocus || hadFocus) anchor.focus({ preventScroll: true });
    this.closed.emit();
  }

  /**
   * Close this menu and the one it opened from: an item ran, or Tab.
   * @internal
   */
  closeAll(returnFocus = false): void {
    if (this.parent) this.parent.closeAll(returnFocus);
    else this.close(returnFocus);
  }

  /**
   * The pointer came onto an item: focus follows it, and its submenu opens.
   * @internal
   */
  hovered(item: NaifMenuItem): void {
    if (!this.isOpen()) return;
    item.host.focus({ preventScroll: true });
    const sub = item.naifSubmenu();
    if (this.child && this.child !== sub) this.child.close();
    if (sub && !item.off()) sub.open(item.host, null, this);
  }

  /** The items of this menu, in order — not those of a menu written inside it. */
  private ownItems(): NaifMenuItem[] {
    return this.items().filter((item) => item.menu === this);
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
    const menu = this.host;
    if (menu.scrollHeight <= menu.clientHeight) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }

  /** The width of the mat, `--nf-overlay-mat`; 6 px without a theme. */
  private matWidth(): number {
    const view = this.doc.defaultView;
    const raw = view ? view.getComputedStyle(this.host).getPropertyValue('--nf-overlay-mat') : '';
    const px = parseFloat(raw);
    return Number.isFinite(px) ? px : 6;
  }

  protected onKeydown(event: KeyboardEvent): void {
    // A menu written inside this one handles its own keys.
    if (!(event.target instanceof Element) || event.target.closest('.naif-menu') !== this.host)
      return;
    const items = this.ownItems();
    const at = items.findIndex((item) => item.host.contains(event.target as Node));
    const item = at >= 0 ? items[at] : null;
    const rtl = this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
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
      case into: {
        const sub = item?.naifSubmenu();
        if (!item || !sub || item.off()) return;
        sub.open(item.host, 'first', this);
        break;
      }
      case back:
        if (!this.parent) return;
        this.close(true);
        break;
      case 'Escape':
        if (!this.isOpen()) return;
        this.close(true);
        event.stopPropagation();
        break;
      case 'Tab':
        // Back to the trigger without stopping the key: the browser then moves
        // on from the trigger, forwards or back.
        if (this.isOpen()) this.closeAll(true);
        return;
      default:
        if (event.key.length !== 1 || event.key === ' ') return;
        this.typeahead(event.key, at, items);
    }
    event.preventDefault();
  }

  /** A letter goes to the next item that begins with it; quick letters spell. */
  private typeahead(key: string, at: number, items: NaifMenuItem[]): void {
    const now = Date.now();
    if (now - this.typedAt > TYPEAHEAD_RESET) this.typed = '';
    this.typedAt = now;
    const lang = this.host.closest('[lang]')?.getAttribute('lang') || undefined;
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
    if (!(event.target instanceof Node)) return;
    const item = this.ownItems().find((it) => it.host.contains(event.target as Node));
    // A disabled item swallows its own click before it gets here.
    if (!item || item.off()) return;
    const sub = item.naifSubmenu();
    if (sub) {
      // Enter or Space (a click with no pointer) goes into it; the pointer only opens it.
      sub.open(item.host, event.detail === 0 ? 'first' : null, this);
      return;
    }
    this.closeAll(true);
  }
}

/**
 * An item of a menu, a native button — or a link, when it goes somewhere:
 *
 *   <button naif-menu-item icon="console" shortcut="Ctrl+↵" (click)="open()">Open console</button>
 *   <button naif-menu-item icon="migrate" note="2 hosts">Live migrate…</button>
 *   <button naif-menu-item icon="power" danger>Shut down…</button>
 *   <button naif-menu-item icon="stop" disabledReason="operator only">Turn off</button>
 *   <a naif-menu-item routerLink="/backup" [selected]="product === 'backup'">Backup</a>
 *
 * A link opens in a new tab with the modified click, as any link does; one
 * of a set takes `selected` and is a `menuitemradio` (K-55).
 *
 * 32 px high, 12 px in from both sides; the 14 px icon 10 px before the
 * words, 13/400. On the right, 12 px `text-tertiary`: a shortcut in mono, a
 * note, or the reason it cannot run. An action that asks for confirmation
 * ends its words with "…".
 *
 * An unauthorised item is not hidden (spec §9): `disabledReason` (or plain
 * `disabled`) sets `aria-disabled`, draws it in the disabled ink and writes
 * the reason on the right, as its description. It stays focusable — the
 * keyboard reaches it and hears why — but its click is swallowed before any
 * `(click)` the page bound.
 *
 * `data-naif-state="hover|focus"` shows a state without the pointer or the
 * keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'button[naif-menu-item], a[naif-menu-item]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `@if (icon()) {
      <naif-icon [name]="icon()!" />
    }
    <span class="naif-menu-item__text"
      ><span #label class="naif-menu-item__label"><ng-content /></span
      ><ng-content select="[naifMenuItemDescription]"
    /></span>
    @if (disabledReason()) {
      <span class="naif-menu-item__aside" [id]="reasonId" aria-hidden="true">{{
        disabledReason()
      }}</span>
    } @else if (shortcut()) {
      <span class="naif-menu-item__aside naif-menu-item__aside--key">{{ shortcut() }}</span>
    } @else if (note()) {
      <span class="naif-menu-item__aside">{{ note() }}</span>
    }
    @if (selected()) {
      <naif-icon class="naif-menu-item__check" name="check" [size]="14" />
    }
    @if (naifSubmenu()) {
      <naif-icon class="naif-menu-item__more" name="chev-r" [size]="12" />
    }`,
  host: {
    class: 'naif-menu-item',
    tabindex: '-1',
    role: 'menuitem',
    // A link goes somewhere and opens in a new tab (K-55). One of a set is
    // a radio item, its role and check written by `selected` itself, so a
    // page's own role (a checkbox item) is never undone.
    '[attr.type]': 'isButton ? "button" : null',
    '[class.naif-menu-item--selected]': 'selected() === true',
    // Written `disabled`, the item is still never natively disabled: a
    // disabled button takes no focus and strands the arrow keys (UIStruct
    // 4262053). The static attribute is taken off; aria-disabled says it.
    '[attr.disabled]': 'null',
    '[class.naif-menu-item--danger]': 'danger()',
    '[class.naif-menu-item--off]': 'off()',
    '[attr.aria-disabled]': 'off() ? "true" : null',
    '[attr.aria-describedby]': 'disabledReason() ? reasonId : null',
    '[attr.aria-haspopup]': 'naifSubmenu() ? "menu" : null',
    '[attr.aria-expanded]': 'naifSubmenu() ? (expanded() ? "true" : "false") : null',
    '[attr.aria-controls]': 'naifSubmenu()?.id() ?? null',
    '(pointerenter)': 'menu?.hovered(this)',
  },
})
export class NaifMenuItem {
  private static next = 0;
  /**
   * The item's button.
   * @internal
   */
  readonly host =
    inject<ElementRef<HTMLButtonElement | HTMLAnchorElement>>(ElementRef).nativeElement;
  protected readonly isButton = this.host.tagName === 'BUTTON';
  /**
   * The menu it is written in.
   * @internal
   */
  readonly menu = inject(NaifMenu, { optional: true });
  protected readonly reasonId = `naif-menu-item-${NaifMenuItem.next++}-reason`;

  /** A Naif icon name, drawn at 14 px before the words. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /** A keyboard shortcut on the right, in mono (`Ctrl+↵`). */
  readonly shortcut = input('');
  /** A short note on the right, in the tertiary ink. */
  readonly note = input('');
  /** A destructive action: the critical word and icon, in the last group. */
  readonly danger = input(false, { transform: booleanAttribute });
  /** Unavailable, with no reason given. Prefer `disabledReason`. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unavailable and why (`operator only`): written on the right, stays focusable. */
  readonly disabledReason = input('');
  /** A menu that opens beside this item: one level only. */
  readonly naifSubmenu = input<NaifMenu | null | undefined>(undefined);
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
  readonly off = computed(() => this.disabled() || !!this.disabledReason());
  protected readonly expanded = computed(() => this.naifSubmenu()?.openedFrom() === this.host);

  constructor() {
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
    const label = this.host.querySelector('.naif-menu-item__label');
    return (label?.textContent ?? '').trim();
  }
}

/**
 * A second line under a menu item's words, in the small tertiary ink (K-55):
 *
 *   <a naif-menu-item routerLink="/recovery" [selected]="true">
 *     Site Recovery
 *     <naif-badge naifMenuItemDescription status="warning">2 VMs past RPO</naif-badge>
 *   </a>
 */
@Directive({
  selector: '[naifMenuItemDescription]',
  host: { class: 'naif-menu-item__description' },
})
export class NaifMenuItemDescription {}

/** A line between groups of a menu: `line-divider`, 12 px in from both sides. */
@Component({
  selector: 'naif-menu-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { class: 'naif-menu-divider', role: 'separator' },
})
export class NaifMenuDivider {}

/**
 * Opens a menu (spec §17): put it on the button that the menu belongs to.
 *
 *   <button naif-button icon="more" iconOnly aria-label="Actions" [naifMenuTrigger]="menu"></button>
 *
 * Sets `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`. A click
 * (or Enter, Space) opens the menu with focus on its first item and closes
 * it again; ↓ opens it on the first item, ↑ on the last. A trigger that says
 * it cannot act (`aria-disabled`, a `disabledReason`) opens nothing.
 */
@Directive({
  selector: '[naifMenuTrigger]',
  host: {
    'aria-haspopup': 'menu',
    '[attr.aria-expanded]': 'expanded() ? "true" : "false"',
    '[attr.aria-controls]': 'menu().id()',
    '(click)': 'toggle()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifMenuTrigger {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The menu it opens. */
  readonly menu = input.required<NaifMenu>({ alias: 'naifMenuTrigger' });
  protected readonly expanded = computed(() => this.menu().openedFrom() === this.host);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.expanded()) this.menu().close();
    });
  }

  private off(): boolean {
    return (
      this.host.getAttribute('aria-disabled') === 'true' ||
      (this.host as HTMLButtonElement).disabled === true
    );
  }

  protected toggle(): void {
    if (this.off()) return;
    if (this.expanded()) this.menu().close(true);
    else this.menu().open(this.host, 'first');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.off() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.menu().open(this.host, event.key === 'ArrowDown' ? 'first' : 'last');
  }
}

/** What can take the focus back when the menu closes. */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';

/**
 * Opens a menu from the right button, or from the keyboard's Shift+F10 and
 * Menu key, on any element (K-46):
 *
 *   <a [routerLink]="vm.link" [naifContextMenu]="actions">{{ vm.name }}</a>
 *   <button naif-button icon="more" iconOnly aria-label="Actions for SQL-PRD-01"
 *           [naifMenuTrigger]="actions"></button>
 *   <naif-menu #actions context="VM · SQL-PRD-01"> … </naif-menu>
 *
 * The right button opens the menu where the pointer pressed; the keys open
 * it beside the element that has the focus, on its first item. What
 * opened it — the link or button pressed, or else this element — takes the
 * focus back when it closes.
 *
 * A context menu is a shortcut, never the only way: it cannot be seen, and
 * a touch screen or a keyboard does not find it unless told. The same menu
 * opens from a visible trigger too — a ⋯, a button.
 *
 * The browser keeps its own menu where it is wanted: on selected text (to
 * copy it), in a field (to paste), and with Shift held (to open a link in a
 * new tab, to inspect). With `null` the menu is the browser's everywhere.
 */
@Directive({
  selector: '[naifContextMenu]',
  host: {
    '(contextmenu)': 'onContextMenu($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class NaifContextMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The menu it opens; null leaves the browser's own. */
  readonly menu = input.required<NaifMenu | null | undefined>({ alias: 'naifContextMenu' });

  protected onContextMenu(event: MouseEvent): void {
    const menu = this.menu();
    // In a menu written inside this element, the press is the menu's.
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    if (!menu || ɵnaifBrowserMenu(event)) return;
    event.preventDefault();
    menu.openAt(this.openerOf(event.target), { x: event.clientX, y: event.clientY });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const menu = this.menu();
    if (!menu || !ɵnaifMenuKey(event) || ɵnaifInField(event.target)) return;
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    // The browser's contextmenu event, if one still follows, finds the
    // focus on the menu's first item, and the menu keeps it.
    event.preventDefault();
    menu.open(this.openerOf(event.target), 'first');
  }

  /** The link or button pressed, inside this element; else this element. */
  private openerOf(target: EventTarget | null): HTMLElement {
    const element = target instanceof Element ? target : null;
    const focusable = element?.closest<HTMLElement>(FOCUSABLE);
    return focusable && this.host.contains(focusable) ? focusable : this.host;
  }
}
