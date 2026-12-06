import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, UrlTree, containsTree } from '@angular/router';
import {
  NaifRouterLink,
  ɵNaifLinkParts as NaifLinkParts,
  ɵnaifLinkParts as naifLinkParts,
} from '@akcelik/naif/core';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/**
 * The state a line's count or dot tells (UIStruct's rail vocabulary).
 * `accent` is the plain one — a count, a mark — and is drawn neutral: in
 * Naif colour is a state, and the accent is the hand's.
 */
export type NaifMenuLinkStatus = 'accent' | 'success' | 'warning' | 'critical';

/** A line of a {@link NaifSectionMenu} (UIStruct `StrctMenuLink`). */
export interface NaifMenuLink {
  /** Its identity, matched against the menu's `activeId`. */
  id: string;
  label: string;
  /** A Naif icon before the words. */
  icon?: NaifIconKey;
  /** It cannot be opened. It stays, reachable; give `disabledReason` to say why. */
  disabled?: boolean;
  /** Why it cannot be opened, in a Naif tooltip. */
  disabledReason?: string;
  /**
   * What the section is set to, on its own line: "8 vCPU", "64 GB static".
   * Quiet trailing words, part of the line's name ("Processor, 8 vCPU"); it
   * is what is cut first when the menu is narrow.
   */
  value?: string;
  /** A count at the end (a deviation count). */
  badge?: string | number;
  /** The count's state; `accent` (neutral) when unset. */
  badgeStatus?: NaifMenuLinkStatus;
  /** A small dot at the end, with no words ("unsaved changes"). */
  dot?: boolean;
  /** The dot's state; `accent` (neutral) when unset. */
  dotStatus?: NaifMenuLinkStatus;
  /** A quiet icon at the end ("restart required"), before the count or dot. */
  trailingIcon?: NaifIconKey;
  /**
   * A router link: commands, a URL — whose query and fragment are kept —
   * or a `UrlTree`. Middle click, ⌘ or Ctrl click and "open in a new tab"
   * stay the browser's; a plain click still says `select`.
   */
  routerLink?: NaifRouterLink;
  /** A plain `<a href>`, for a destination outside the router. */
  href?: string;
}

/** A category of a {@link NaifSectionMenu} and its lines (UIStruct `StrctMenuSection`). */
export interface NaifMenuSection {
  label: string;
  /** A Naif icon before the category's words (collapsible mode). */
  icon?: NaifIconKey;
  /** Open at first in collapsible mode (the default). */
  expanded?: boolean;
  items: NaifMenuLink[];
}

/**
 * A two-level menu of sections — a settings window's left column, an
 * object's pages: categories each holding a flat list of lines, not a tree
 * (UIStruct `strct-section-menu`, decision K-55):
 *
 *   <naif-section-menu [sections]="nav" [(activeId)]="active"
 *                      (select)="go($event)" />
 *
 * - Categories fold with a chevron (`collapsible`, the default), or stand
 *   as LABELs over their lines. `showIcons` hides every icon.
 * - A line is a router link, a link (`href`) or a button. The current line
 *   (`aria-current="page"`) is the one `activeId` names; without one, the
 *   router's own (by prefix). It is drawn as the rail's current view: the
 *   accent's quiet plate, the words in the accent, 500.
 * - Felt, not drawn (K-8): no box at rest; the pointer brings the plate,
 *   the keyboard the halo. A line that cannot be opened stays, in the third
 *   ink, and says why in a tooltip.
 * - `density` sets the menu's own density over the page's; unset, it is
 *   the page's.
 */
@Component({
  selector: 'naif-section-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, RouterLink, NaifIcon, NaifTooltip],
  template: `
    <ng-template #rowContent let-item>
      @if (showIcons() && item.icon) {
        <naif-icon class="naif-section-menu__icon" [name]="item.icon" [size]="16" />
      }
      <span class="naif-section-menu__label">{{ item.label }}</span>
      <!-- Kept spaces: the row's name is its words, read apart ("Memory 64 GiB"). -->
      @if (item.value) {
        &ngsp;<span class="naif-section-menu__value">{{ item.value }}</span>
      }
      @if (item.trailingIcon) {
        <naif-icon class="naif-section-menu__trailing" [name]="item.trailingIcon" [size]="14" />
      }
      @if (hasBadge(item)) {
        &ngsp;<span
          class="naif-section-menu__badge naif-section-menu--{{ item.badgeStatus ?? 'accent' }}"
        >
          {{ item.badge }}
        </span>
      } @else if (item.dot) {
        <span
          class="naif-section-menu__dot naif-section-menu--{{ item.dotStatus ?? 'accent' }}"
        ></span>
      }
    </ng-template>

    <!-- naif-sm__item: UIStruct's class for the same line, a hook for the
         apps written on it (K-69); no style reads it. -->
    <ng-template #row let-item>
      @if (item.disabled) {
        <button
          type="button"
          class="naif-section-menu__item naif-section-menu__item--off naif-sm__item"
          aria-disabled="true"
          [naifTooltip]="item.disabledReason ?? ''"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="rowContent; context: { $implicit: item }" />
        </button>
      } @else if (item.routerLink !== undefined) {
        <a
          class="naif-section-menu__item naif-sm__item"
          [routerLink]="routes().get(item)!.commands"
          [queryParams]="routes().get(item)!.queryParams"
          [fragment]="routes().get(item)!.fragment"
          [class.naif-section-menu__item--active]="isActive(item)"
          [class.naif-sm__item--active]="isActive(item)"
          [attr.aria-current]="isActive(item) ? 'page' : null"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="rowContent; context: { $implicit: item }" />
        </a>
      } @else if (item.href) {
        <a
          class="naif-section-menu__item naif-sm__item"
          [attr.href]="item.href"
          [class.naif-section-menu__item--active]="item.id === activeId()"
          [class.naif-sm__item--active]="item.id === activeId()"
          [attr.aria-current]="item.id === activeId() ? 'page' : null"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="rowContent; context: { $implicit: item }" />
        </a>
      } @else {
        <button
          type="button"
          class="naif-section-menu__item naif-sm__item"
          [class.naif-section-menu__item--active]="item.id === activeId()"
          [class.naif-sm__item--active]="item.id === activeId()"
          [attr.aria-current]="item.id === activeId() ? 'page' : null"
          (click)="pick(item)"
        >
          <ng-container *ngTemplateOutlet="rowContent; context: { $implicit: item }" />
        </button>
      }
    </ng-template>

    <nav
      class="naif-section-menu__nav"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || text.sections"
    >
      @for (sec of sections(); track sec.label) {
        <div
          class="naif-section-menu__section"
          [class.naif-section-menu__section--collapsible]="collapsible()"
        >
          @if (collapsible()) {
            <button
              type="button"
              class="naif-section-menu__cat"
              [class.naif-section-menu__cat--open]="isOpen(sec)"
              [attr.aria-expanded]="isOpen(sec)"
              (click)="toggle(sec)"
            >
              <span class="naif-section-menu__chevron">
                <naif-icon name="chev-r" [size]="12" />
              </span>
              @if (showIcons() && sec.icon) {
                <naif-icon class="naif-section-menu__icon" [name]="sec.icon" [size]="16" />
              }
              <span class="naif-section-menu__label">{{ sec.label }}</span>
            </button>
          } @else {
            <div class="naif-section-menu__heading" [attr.lang]="text.lang">{{ sec.label }}</div>
          }
          @if (isOpen(sec)) {
            <div class="naif-section-menu__items" role="group">
              @for (item of sec.items; track item.id) {
                <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
              }
            </div>
          }
        </div>
      }
    </nav>
  `,
  host: {
    class: 'naif-section-menu',
    '[attr.aria-label]': 'null',
    '[attr.data-naif-density]': 'density()',
  },
  styles: [
    `
      .naif-section-menu {
        display: block;
        min-width: 0;
      }
      .naif-section-menu__nav {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .naif-section-menu__items {
        display: flex;
        flex-direction: column;
      }

      /* A category head and a line share the measure: the menu's line
         height, 13 px words, a 16 px icon 8 px before them. */
      .naif-section-menu__cat,
      .naif-section-menu__item {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        width: 100%;
        min-height: var(--nf-menu-item-h);
        margin: 0;
        padding-block: 0;
        padding-inline: 10px;
        border: 0;
        border-radius: 0;
        background: transparent;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
        text-align: start;
        text-decoration: none;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-section-menu__cat {
        font-weight: 500;
        color: var(--nf-text-secondary);
      }
      /* Under a folding category the lines stand past its chevron. */
      .naif-section-menu__section--collapsible .naif-section-menu__item {
        padding-inline-start: 30px;
      }
      .naif-section-menu__cat:is(:hover, [data-naif-state~='hover']),
      .naif-section-menu__item:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
      }
      .naif-section-menu__cat:is(:active, [data-naif-state~='active']),
      .naif-section-menu__item:is(:active, [data-naif-state~='active']) {
        background: var(--nf-fill-plate-hover);
      }
      /* The current line: the rail's current view. */
      .naif-section-menu__item--active {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 500;
      }
      .naif-section-menu__item--active:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-accent-plate-hover);
        color: var(--nf-accent);
      }
      .naif-section-menu__item--active:is(:active, [data-naif-state~='active']) {
        background: var(--nf-fill-accent-plate-pressed);
        color: var(--nf-accent-hover);
      }
      .naif-section-menu__cat:is(:focus-visible, [data-naif-state~='focus']),
      .naif-section-menu__item:is(:focus-visible, [data-naif-state~='focus']) {
        position: relative;
        z-index: 1;
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      /* A line that cannot be opened: still there, in the third ink. */
      .naif-section-menu__item--off,
      .naif-section-menu__item--off:is(:hover, :active, [data-naif-state~='hover']) {
        background: transparent;
        color: var(--nf-text-tertiary);
        cursor: default;
      }

      .naif-section-menu__chevron {
        display: inline-flex;
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-section-menu__chevron > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-section-menu:dir(rtl) .naif-section-menu__chevron > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-section-menu__cat--open .naif-section-menu__chevron > .naif-icon,
      .naif-section-menu:dir(rtl)
        .naif-section-menu__cat--open
        .naif-section-menu__chevron
        > .naif-icon {
        transform: rotate(90deg);
      }
      .naif-section-menu__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-section-menu__cat .naif-section-menu__icon,
      .naif-section-menu__item--off .naif-section-menu__icon {
        color: var(--nf-text-tertiary);
      }
      .naif-section-menu__item--active .naif-section-menu__icon {
        color: var(--nf-accent);
      }
      /* The label keeps eight characters before the value gives way. */
      .naif-section-menu__label {
        flex: 1 1 0;
        min-width: 8ch;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      /* A category over its lines when nothing folds: the LABEL. */
      .naif-section-menu__heading {
        padding-block: 12px 4px;
        padding-inline: 10px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-section-menu__value {
        flex: 0 1 auto;
        min-width: 0;
        overflow: hidden;
        font-weight: 400;
        white-space: nowrap;
        text-overflow: ellipsis;
        color: var(--nf-text-secondary);
      }
      .naif-section-menu__item--active .naif-section-menu__value {
        color: var(--nf-accent);
      }
      .naif-section-menu__item--off .naif-section-menu__value {
        color: var(--nf-text-tertiary);
      }

      /* The trailing marks, the rail's vocabulary: a quiet icon, a count in
         mono, a dot. Neutral unless a state is named. */
      .naif-section-menu__trailing {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-section-menu__badge {
        flex: none;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--naif-section-menu-ink);
      }
      .naif-section-menu__badge:not(.naif-section-menu--accent) {
        font-weight: 600;
      }
      .naif-section-menu__dot {
        flex: none;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-section-menu-ink);
      }
      .naif-section-menu--accent {
        --naif-section-menu-ink: var(--nf-text-tertiary);
      }
      .naif-section-menu__dot.naif-section-menu--accent {
        --naif-section-menu-ink: var(--nf-text-secondary);
      }
      .naif-section-menu--success {
        --naif-section-menu-ink: var(--nf-status-ok);
      }
      .naif-section-menu--warning {
        --naif-section-menu-ink: var(--nf-status-watch);
      }
      .naif-section-menu--critical {
        --naif-section-menu-ink: var(--nf-status-critical);
      }

      @media (prefers-reduced-motion: reduce) {
        .naif-section-menu__cat,
        .naif-section-menu__item,
        .naif-section-menu__chevron > .naif-icon {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .naif-section-menu__cat,
        .naif-section-menu__item {
          border: 1px solid transparent;
        }
        .naif-section-menu__cat:is(:hover, [data-naif-state~='hover']),
        .naif-section-menu__item:is(:hover, [data-naif-state~='hover']) {
          border-color: ButtonText;
        }
        .naif-section-menu__item--active,
        .naif-section-menu__item--active:is(:hover, :active, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-section-menu__item--active :is(.naif-section-menu__icon, .naif-section-menu__value) {
          color: HighlightText;
        }
        .naif-section-menu__item--off {
          color: GrayText;
        }
        .naif-section-menu__cat:is(:focus-visible, [data-naif-state~='focus']),
        .naif-section-menu__item:is(:focus-visible, [data-naif-state~='focus']) {
          outline-color: CanvasText;
          box-shadow: none;
        }
        .naif-section-menu__dot {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifSectionMenu {
  /** Optional: lines with `href` or none work with no router at all. */
  private readonly router = inject(Router, { optional: true });
  protected readonly text = inject(NAIF_TEXT);
  /** Moved on every finished navigation, so the current line is read again. */
  private readonly navTick = signal(0);

  constructor() {
    this.router?.events.pipe(takeUntilDestroyed()).subscribe((e: unknown) => {
      if (e instanceof NavigationEnd) this.navTick.update((n) => n + 1);
    });
  }

  /** The categories with their lines (two levels at most). */
  readonly sections = input.required<NaifMenuSection[]>();
  /** The current line's id (two-way). */
  readonly activeId = model<string | null>(null);
  /** Categories fold with a chevron; `false` stands them as LABELs. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** Draw the categories' and lines' icons. */
  readonly showIcons = input(true, { transform: booleanAttribute });
  /**
   * The menu's own density, over the page's: `compact` takes the 28 px
   * line for a settings window where sixteen sections stand beside the
   * form. Unset, the page's.
   */
  readonly density = input<'comfortable' | 'compact' | null>(null);
  /** The landmark's name. Empty: the words' "Sections". */
  readonly ariaLabel = input<string | null>(null);
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input<string | null>(null, {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /**
   * A line was chosen. UIStruct's name; the menu holds no field, so no native
   * `select` event rises through it.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name; nothing inside fires the native event
  readonly select = output<NaifMenuLink>();

  /** Each router line split for `routerLink`, made once per sections array. */
  protected readonly routes = computed(() => {
    const out = new Map<NaifMenuLink, NaifLinkParts>();
    for (const sec of this.sections())
      for (const item of sec.items)
        if (item.routerLink !== undefined) out.set(item, naifLinkParts(item.routerLink));
    return out;
  });

  /** What the pointer opened or closed, by category label; absent: `expanded`. */
  private readonly overrides = signal<ReadonlyMap<string, boolean>>(new Map());

  protected isOpen(sec: NaifMenuSection): boolean {
    if (!this.collapsible()) return true;
    return this.overrides().get(sec.label) ?? sec.expanded !== false;
  }

  protected toggle(sec: NaifMenuSection): void {
    const next = new Map(this.overrides());
    next.set(sec.label, !this.isOpen(sec));
    this.overrides.set(next);
  }

  protected hasBadge(item: NaifMenuLink): boolean {
    return item.badge !== undefined && item.badge !== null && item.badge !== '';
  }

  /**
   * The name a line with a value is read by, with the pauses in it:
   * "Processor, 8 vCPU, 2". A line without one keeps its own.
   */

  /**
   * The current line: `activeId` when it is set, else whether the router is
   * on the line's destination (by prefix, as `routerLinkActive` matches).
   */
  protected isActive(item: NaifMenuLink): boolean {
    const id = this.activeId();
    if (id !== null) return item.id === id;
    this.navTick();
    const router = this.router;
    const parts = this.routes().get(item);
    if (!router || !parts) return false;
    const tree =
      parts.commands instanceof UrlTree
        ? parts.commands
        : router.createUrlTree(
            Array.isArray(parts.commands) ? [...parts.commands] : [parts.commands],
            { queryParams: parts.queryParams, fragment: parts.fragment },
          );
    return containsTree(router.parseUrl(router.url), tree, {
      paths: 'subset',
      queryParams: 'subset',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }

  protected pick(item: NaifMenuLink, event?: MouseEvent): void {
    if (item.disabled) {
      event?.preventDefault();
      return;
    }
    // A modified or other-button click on a link is the browser's: a new
    // tab, a copied address. The menu leaves it alone.
    if (
      event &&
      (item.routerLink !== undefined || item.href) &&
      (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    )
      return;
    this.activeId.set(item.id);
    this.select.emit(item);
  }
}
