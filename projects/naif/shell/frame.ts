import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, UrlTree, containsTree } from '@angular/router';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifButton } from '@akcelik/naif/button';
import {
  NaifRouterLink,
  ɵNaifLinkParts as NaifLinkParts,
  ɵnaifLinkParts as naifLinkParts,
  ɵnaifTabbables as tabbables,
} from '@akcelik/naif/core';
import { NaifDropdown, NaifDropdownItem, NaifDropdownTrigger } from '@akcelik/naif/dropdown';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifShell, NaifShellService } from './shell';
import { NAIF_SHELL_TEXT } from './text';

/** The shell this part is in, and the region it takes there; gone with the part. */
function takeRegion(kind: 'bar' | 'nav' | 'rail' | 'tasks', when = true): NaifShell | null {
  const shell = inject(NaifShell, { optional: true });
  const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  if (!shell || !when) return shell;
  shell.attachRegion(kind, el);
  inject(DestroyRef).onDestroy(() => shell.detachRegion(kind, el));
  return shell;
}

/** What a header action is, and whether it may go into the "More" menu (UIStruct `StrctHeaderActionConfig`). */
export interface NaifHeaderActionConfig {
  /** Its name, and the "More" menu's line for it. */
  label: string;
  /** The line's icon in the "More" menu. */
  icon?: string;
  /**
   * `'phone'` (the default): under `overflowBreakpoint` it goes into the
   * "More" menu. `'never'`: it stays in the bar at every width — an action
   * that opens its own layer (alarms, the user's menu).
   */
  overflow?: 'phone' | 'never';
  /**
   * What its line in the "More" menu does. Without it, the action itself is
   * drawn there, a control in its own right, and the menu is a panel.
   */
  run?: () => void;
}

/**
 * An action in the header that may go into the "More" menu on a narrow
 * screen (UIStruct `*strctHeaderAction`):
 *
 *   <ng-container *naifHeaderAction="{ label: 'Create', icon: 'plus', run: create }">
 *     <button naif-button variant="flat" icon="plus" iconOnly aria-label="Create"></button>
 *   </ng-container>
 *
 * What the header holds without it never moves.
 */
@Directive({ selector: '[naifHeaderAction]' })
export class NaifHeaderAction {
  readonly config = input.required<NaifHeaderActionConfig>({ alias: 'naifHeaderAction' });
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * The application's top bar, as UIStruct writes it (`strct-header`): the
 * page's `banner`, 48 px of sheet with a `line-frame` under it — the shell
 * bar's place and look. The app writes the brand and its tools inside;
 * `*naifHeaderAction`s go to the end, and under `overflowBreakpoint` those
 * that may move go into a "More" menu. Where the navigation is a drawer
 * (from 768 px down in a shell with a `naif-vertical-nav`, as UIStruct's;
 * under 1080 px beside Naif's navigator) a menu button opens it.
 *
 * `accent` is taken, not drawn: a product's colour is not a state (§9).
 */
@Component({
  selector: 'naif-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    NaifButton,
    NaifTooltip,
    NaifDropdown,
    NaifDropdownTrigger,
    NaifDropdownItem,
  ],
  template: `<button
      naif-button
      class="naif-header__toggle naif-header__drawer-toggle"
      variant="flat"
      icon="menu"
      iconOnly
      [attr.aria-label]="toggleLabel()"
      [naifTooltip]="toggleLabel()"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="open() ? controls() : null"
      (click)="toggle($event)"
    ></button>
    <ng-content />
    @if (actions().length) {
      <span class="naif-header__actions">
        @for (action of inlineActions(); track action) {
          <ng-container *ngTemplateOutlet="action.template" />
        }
        @if (overflowActions().length) {
          <button
            naif-button
            class="naif-header__more"
            variant="flat"
            icon="more"
            iconOnly
            [attr.aria-label]="moreLabel()"
            [naifTooltip]="moreLabel()"
            [naifDropdownTrigger]="more"
          ></button>
          <naif-dropdown
            #more
            align="end"
            [popover]="overflowIsPanel()"
            [focusable]="overflowIsPanel()"
            [popoverLabel]="moreLabel()"
          >
            @for (action of overflowActions(); track action) {
              @if (action.config().run; as run) {
                @if (overflowIsPanel()) {
                  <button
                    naif-button
                    class="naif-header__command"
                    variant="flat"
                    [icon]="iconOf(action)"
                    (click)="runAndClose(run)"
                  >
                    {{ action.config().label }}
                  </button>
                } @else {
                  <button naifDropdownItem [icon]="iconOf(action)" (click)="run()">
                    {{ action.config().label }}
                  </button>
                }
              } @else {
                <div
                  class="naif-header__slot"
                  role="group"
                  [attr.aria-label]="action.config().label"
                >
                  <ng-container *ngTemplateOutlet="action.template" />
                </div>
              }
            }
          </naif-dropdown>
        }
      </span>
    }`,
  host: {
    class: 'naif-header',
    role: 'banner',
    // UIStruct's class and property for the product's line under the
    // header: hooks for the apps written on it (K-69); nothing reads them,
    // as the colour is not drawn.
    '[class.naif-header--accent]': '!!railColor()',
    '[style.--naif-header-accent]': 'railColor()',
  },
  styles: [
    `
      .naif-header {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        height: var(--nf-shell-topbar);
        padding-block: 0;
        padding-inline: 10px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
      }
      .naif-header__actions {
        display: flex;
        flex: none;
        align-items: center;
        gap: 4px;
        margin-inline-start: auto;
      }
      /* The bar's tools are chrome: the quiet ink, the pointer darkens it.
         Not in a layer the bar opened (a menu, a popover, a dialog): it is
         in the top layer, but its element stays inside the bar, and its
         buttons are the layer's own (K-71). */
      .naif-header__actions .naif-button--flat:not(.naif-button--off):not(.naif-layer *) {
        color: var(--nf-text-secondary);
      }
      .naif-header__actions
        .naif-button--flat:not(.naif-button--off):not(.naif-layer *):is(
          :hover,
          :active,
          [data-naif-state~='hover']
        ) {
        color: var(--nf-text-primary);
      }
      .naif-header .naif-button.naif-header__toggle {
        display: none;
      }
      /* Shown where the navigator is a drawer: UIStruct's vertical nav from
         768 px down, as UIStruct's toggle was (K-73); Naif's under 1080. */
      @container naif-shell (width < 1080px) {
        .naif-shell:not(.naif-shell--no-nav):not(.naif-shell--vertical-nav)
          .naif-header
          .naif-button.naif-header__toggle {
          display: inline-flex;
        }
      }
      @container naif-shell (width <= 768px) {
        .naif-shell:not(.naif-shell--no-nav) .naif-header .naif-button.naif-header__toggle {
          display: inline-flex;
        }
      }
      .naif-header__command {
        justify-content: flex-start;
        width: 100%;
      }
      .naif-header__slot {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
      }
      @media (forced-colors: active) {
        .naif-header {
          border-bottom-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifHeader {
  private readonly shell = takeRegion('bar');
  private readonly service = inject(NaifShellService, { optional: true });
  protected readonly text = inject(NAIF_SHELL_TEXT);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The drawer toggle's name. Empty: the shell's words (`menu`). */
  readonly drawerToggleAriaLabel = input('');
  /** UIStruct's product colour under the header. Taken, not drawn: colour is state. */
  readonly accent = input('');
  /** Under this width (px) the actions that may move go into the "More" menu. */
  readonly overflowBreakpoint = input(600);
  /** The "More" button's name. Empty: the shell's words (`more`). */
  readonly overflowLabel = input('');

  protected readonly actions = contentChildren(NaifHeaderAction);
  private readonly narrow = signal(false);
  protected readonly inlineActions = computed(() =>
    this.actions().filter((a) => !this.narrow() || a.config().overflow === 'never'),
  );
  protected readonly overflowActions = computed(() =>
    this.narrow() ? this.actions().filter((a) => a.config().overflow !== 'never') : [],
  );
  /** An action that brings its own control makes the "More" menu a panel. */
  protected readonly overflowIsPanel = computed(() =>
    this.overflowActions().some((a) => !a.config().run),
  );
  private readonly more = viewChild<NaifDropdown>('more');
  private readonly local = signal(false);
  protected readonly open = computed(() =>
    (this.service ?? { mobileNavOpen: this.local }).mobileNavOpen(),
  );
  protected readonly toggleLabel = computed(() => this.drawerToggleAriaLabel() || this.text.menu);
  /** UIStruct's line colour: a ribbon's tone, else the product's accent. */
  protected readonly railColor = computed(
    () => (this.service?.railTone() ?? this.accent()) || null,
  );
  protected readonly moreLabel = computed(() => this.overflowLabel() || this.text.more);

  constructor() {
    this.service?.headerPresent.set(true);
    inject(DestroyRef).onDestroy(() => this.service?.headerPresent.set(false));
    afterNextRender(() => {
      if (this.service) this.service.drawerToggle = this.el.querySelector('.naif-header__toggle');
    });
    // Moving an action is drawing it elsewhere, which no media query does.
    effect((onCleanup) => {
      const px = this.overflowBreakpoint();
      const view = this.el.ownerDocument.defaultView;
      if (!view?.matchMedia) return;
      const query = view.matchMedia(`(max-width: ${px}px)`);
      const update = () => this.narrow.set(query.matches);
      update();
      query.addEventListener('change', update);
      onCleanup(() => query.removeEventListener('change', update));
    });
  }

  protected controls(): string | null {
    return this.shell?.drawerIds() || this.service?.navId || null;
  }

  protected toggle(event: Event): void {
    if (this.shell) this.shell.toggleDrawer(event.currentTarget as HTMLElement);
    else (this.service?.mobileNavOpen ?? this.local).update((v) => !v);
  }

  protected iconOf(action: NaifHeaderAction): NaifIconKey | undefined {
    return action.config().icon as NaifIconKey | undefined;
  }

  /** A panel closes on nothing by itself: a command closes it. */
  protected runAndClose(run: () => void): void {
    run();
    this.more()?.close(true);
  }
}

/**
 * The navigation column, as UIStruct writes it (`strct-vertical-nav`): the
 * navigator's place and width beside the content — a sheet with a
 * `line-frame` on its inline end — and from 768 px down, as UIStruct's
 * was, its drawer (K-73): opened by the header's toggle, closed by Esc, the
 * scrim, a finished navigation and `closeButton`. While it is a drawer it
 * is a dialog and keeps the Tab key (`trapFocus`).
 */
@Component({
  selector: 'naif-vertical-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifTooltip],
  template: `@if (closeButton()) {
      <button
        naif-button
        class="naif-vertical-nav__close naif-vnav__close"
        variant="flat"
        icon="close"
        iconOnly
        [attr.aria-label]="closeText()"
        [naifTooltip]="closeText()"
        (click)="close()"
      ></button>
    }
    <ng-content />`,
  host: {
    class: 'naif-vertical-nav',
    '[attr.id]': 'id',
    '[attr.role]': 'trapped() ? "dialog" : null',
    '[attr.aria-modal]': 'trapped() ? "true" : null',
    '[style.--naif-drawer-max]': 'drawerMaxWidth() || null',
    '(keydown.tab)': 'onTab($event)',
    '(keydown.shift.tab)': 'onTab($event)',
  },
  styles: [
    `
      .naif-vertical-nav {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        border-inline-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }
      .naif-vertical-nav > .naif-rail {
        flex: 1 1 auto;
        width: auto;
        border-inline-end: 0;
      }
      .naif-vertical-nav .naif-button.naif-vertical-nav__close {
        display: none;
        align-self: flex-end;
        margin: 6px;
      }
      @container naif-shell (width <= 768px) {
        .naif-vertical-nav .naif-button.naif-vertical-nav__close {
          display: inline-flex;
        }
      }
      @media (forced-colors: active) {
        .naif-vertical-nav {
          border-inline-end-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifVerticalNav {
  private readonly shell = takeRegion('nav');
  private readonly service = inject(NaifShellService, { optional: true });
  private readonly text = inject(NAIF_SHELL_TEXT);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly id = this.service?.navId ?? null;

  /** How wide the drawer may get, a CSS length; the column's own width is the shell's. */
  readonly drawerMaxWidth = input('');
  /** A close button at the drawer's top (only while it is a drawer). */
  readonly closeButton = input(false, { transform: booleanAttribute });
  /** Its name. Empty: the shell's `closeNavLabel`, else the shell's words. */
  readonly closeLabel = input('');
  /** While it is an open drawer, Tab stays inside it. */
  readonly trapFocus = input(true, { transform: booleanAttribute });

  protected readonly closeText = computed(
    () => this.closeLabel() || this.shell?.closeNavLabel() || this.text.close,
  );
  protected readonly trapped = computed(
    () => this.trapFocus() && !!this.shell && this.shell.drawerTier() && this.shell.drawerOpen(),
  );

  protected close(): void {
    if (this.service) this.service.closeNav();
    else this.shell?.closeDrawer(true);
  }

  protected onTab(event: Event): void {
    if (!this.trapped()) return;
    const keys = event as KeyboardEvent;
    const stops = tabbables(this.el);
    if (!stops.length) return;
    const first = stops[0];
    const last = stops[stops.length - 1];
    const at = this.el.ownerDocument.activeElement;
    if (keys.shiftKey && at === first) {
      keys.preventDefault();
      last.focus();
    } else if (!keys.shiftKey && at === last) {
      keys.preventDefault();
      first.focus();
    }
  }
}

/**
 * The page's foot, as UIStruct writes it (`strct-footer`): the
 * `contentinfo` landmark, in the taskbar's row and look — sheet, a
 * `line-frame` above, the small type in the secondary ink.
 */
@Component({
  selector: 'naif-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: { class: 'naif-footer', role: 'contentinfo' },
  styles: [
    `
      .naif-footer {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        min-height: var(--nf-shell-taskbar);
        padding-block: 0;
        padding-inline: 16px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-secondary);
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
      }
      @media (forced-colors: active) {
        .naif-footer {
          border-top-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifFooter {
  constructor() {
    takeRegion('tasks');
  }
}

/** A rail item's state colour (UIStruct `StrctRailStatus`). */
export type NaifRailStatus = 'accent' | 'success' | 'warning' | 'critical';

/** One line of a `naif-rail` (UIStruct `StrctRailItem`). */
export interface NaifRailItem {
  /** Its identity, matched against the rail's `activeId`. */
  id: string;
  label: string;
  /** Its icon (an icon name). */
  icon: string;
  /** A count or a word on its end: the alarms waiting there. */
  badge?: string | number;
  /** The badge's state; `accent` unset. Collapsed, the badge is its dot. */
  badgeStatus?: NaifRailStatus;
  disabled?: boolean;
  /** `'bottom'` puts it at the rail's foot (Administration). */
  placement?: 'top' | 'bottom';
  /** A router link (`<a routerLink>`): a path, commands or a `UrlTree`. */
  routerLink?: NaifRouterLink;
  /** A plain link. */
  href?: string;
  /** A dot on its end with no words ("unsaved changes"). */
  dot?: boolean;
  dotStatus?: NaifRailStatus;
  /** A quiet icon on its end ("restart required"), before the badge or the dot. */
  trailingIcon?: string;
}

/**
 * The application's primary navigation from data, as UIStruct writes it
 * (`strct-rail`): an icon and a label a line, the current one on the
 * accent's quiet plate (as the view rail's current view), a badge or a dot
 * at the end; collapsed, the icons alone, their names in the tooltip, the
 * badges dots. The toggle at its foot folds it.
 *
 *   <naif-rail [items]="items" [(activeId)]="section" [(collapsed)]="folded" (select)="go($event)" />
 *
 * In a shell it takes the rail's column — as wide as the navigator's middle
 * width, 48 px collapsed; inside a `naif-vertical-nav` it fills that.
 */
@Component({
  selector: 'naif-rail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, RouterLink, NaifIcon, NaifBadge, NaifStatusDot, NaifTooltip],
  template: `<ng-template #content let-item>
      <naif-icon class="naif-rail__icon" [name]="iconOf(item.icon)" weight="ui" />
      <span class="naif-rail__label">{{ item.label }}</span>
      @if (item.trailingIcon && !collapsed()) {
        <naif-icon class="naif-rail__trailing" [name]="iconOf(item.trailingIcon)" [size]="14" />
      }
      @if (hasBadge(item)) {
        @if (collapsed()) {
          <naif-status-dot class="naif-rail__end" [status]="item.badgeStatus ?? 'accent'" />
        } @else {
          <naif-badge class="naif-rail__end" [status]="item.badgeStatus ?? 'accent'">{{
            item.badge
          }}</naif-badge>
        }
      } @else if (item.dot) {
        <naif-status-dot class="naif-rail__end" [status]="item.dotStatus ?? 'accent'" />
      }
    </ng-template>
    <ng-template #row let-item>
      <!-- Icons alone, the label is not drawn, so it names the line: UIStruct
           named it with title, which Naif does not write (K-13). -->
      @if (routes().has(item) && !item.disabled) {
        <a
          class="naif-rail__item"
          [routerLink]="routes().get(item)!.commands"
          [queryParams]="routes().get(item)!.queryParams"
          [fragment]="routes().get(item)!.fragment"
          [attr.aria-current]="isActive(item) ? 'page' : null"
          [attr.aria-label]="iconsAlone() ? item.label : null"
          [naifTooltip]="iconsAlone() ? item.label : ''"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item }" />
        </a>
      } @else if (item.href && !item.disabled) {
        <a
          class="naif-rail__item"
          [attr.href]="item.href"
          [attr.aria-current]="item.id === activeId() ? 'page' : null"
          [attr.aria-label]="iconsAlone() ? item.label : null"
          [naifTooltip]="iconsAlone() ? item.label : ''"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item }" />
        </a>
      } @else {
        <button
          type="button"
          class="naif-rail__item"
          [attr.aria-disabled]="item.disabled ? 'true' : null"
          [attr.aria-current]="item.id === activeId() ? 'page' : null"
          [attr.aria-label]="iconsAlone() ? item.label : null"
          [naifTooltip]="iconsAlone() ? item.label : ''"
          (click)="pick(item, $event)"
        >
          <ng-container *ngTemplateOutlet="content; context: { $implicit: item }" />
        </button>
      }
    </ng-template>
    <nav class="naif-rail__nav" [attr.aria-label]="ariaLabel() || text.views">
      <div class="naif-rail__group">
        @for (item of topItems(); track item.id) {
          <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
        }
      </div>
      @if (bottomItems().length) {
        <div class="naif-rail__group naif-rail__group--bottom">
          @for (item of bottomItems(); track item.id) {
            <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
          }
        </div>
      }
    </nav>
    @if (collapsible()) {
      <button
        type="button"
        class="naif-rail__item naif-rail__toggle"
        [attr.aria-label]="collapsed() ? expandText() : collapseText$()"
        [attr.aria-expanded]="!collapsed()"
        [naifTooltip]="collapsed() ? expandText() : ''"
        (click)="collapsed.set(!collapsed())"
      >
        <naif-icon class="naif-rail__icon naif-rail__chevron" name="chev-r" weight="chevron" />
        <span class="naif-rail__label naif-rail__toggle-label">{{ collapseWord() }}</span>
      </button>
    }`,
  host: {
    class: 'naif-rail',
    '[class.naif-rail--collapsed]': 'collapsed()',
  },
  styles: [
    `
      .naif-rail {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        padding-block: 8px;
        border-inline-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-secondary);
      }
      .naif-rail__nav {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-height: 0;
        overflow-y: auto;
      }
      .naif-rail__group {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding-inline: 8px;
      }
      .naif-rail__group--bottom {
        margin-top: auto;
        padding-block-start: 8px;
      }
      /* A line: the 16 px icon in the interface pen and the label; felt,
         not drawn (K-8) — the pointer brings the plate, the current line is
         the accent's quiet plate, as the view rail's current view. */
      .naif-rail__item {
        display: flex;
        flex: none;
        align-items: center;
        gap: 10px;
        min-width: 0;
        height: var(--nf-control-m);
        margin: 0;
        padding-block: 0;
        padding-inline: 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        text-align: start;
        text-decoration: none;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-rail__item:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
      }
      .naif-rail__item:is(:active, [data-naif-state~='active']) {
        background: var(--nf-fill-plate-hover);
      }
      .naif-rail__item[aria-current='page'] {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
      }
      .naif-rail__item[aria-current='page']:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-rail__item[aria-disabled='true'] {
        background: transparent;
        color: var(--nf-text-disabled);
        cursor: not-allowed;
      }
      .naif-rail__item:is(:focus-visible, [data-naif-state~='focus']) {
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-rail__icon {
        flex: none;
      }
      .naif-rail__label {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-rail__trailing {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-rail__end {
        flex: none;
      }
      .naif-rail__toggle {
        margin-block-start: 8px;
        margin-inline: 8px;
      }
      /* The toggle's arrow points the way the rail folds: to the inline
         start while open, to the end while collapsed. */
      .naif-rail__chevron {
        transform: scaleX(-1);
      }
      .naif-rail:dir(rtl) .naif-rail__chevron,
      .naif-rail--collapsed .naif-rail__chevron {
        transform: none;
      }
      .naif-rail--collapsed:dir(rtl) .naif-rail__chevron {
        transform: scaleX(-1);
      }
      /* Collapsed: the icons alone, centred in the 48 px column. */
      .naif-rail--collapsed .naif-rail__group {
        padding-inline: 8px;
      }
      .naif-rail--collapsed .naif-rail__item {
        position: relative;
        justify-content: center;
        width: var(--nf-control-m);
        padding: 0;
      }
      .naif-rail--collapsed :is(.naif-rail__label, .naif-rail__trailing) {
        display: none;
      }
      .naif-rail--collapsed .naif-rail__end {
        position: absolute;
        top: 4px;
        inset-inline-end: 4px;
      }
      @media (forced-colors: active) {
        .naif-rail {
          border-inline-end-color: CanvasText;
        }
        .naif-rail__item {
          border: 1px solid transparent;
        }
        .naif-rail__item:is(:hover, [data-naif-state~='hover']) {
          border-color: ButtonText;
        }
        .naif-rail__item[aria-current='page'],
        .naif-rail__item[aria-current='page']:is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-rail__item[aria-disabled='true'] {
          color: GrayText;
        }
        .naif-rail__item:is(:focus-visible, [data-naif-state~='focus']) {
          outline-color: CanvasText;
          box-shadow: none;
        }
      }
    `,
  ],
})
export class NaifRail {
  private readonly router = inject(Router, { optional: true });
  protected readonly text = inject(NAIF_SHELL_TEXT);
  private readonly navTick = signal(0);

  /** The lines. */
  readonly items = input.required<NaifRailItem[]>();
  /** The current line's id (two-way); unset, a router line is current while the router is on it. */
  readonly activeId = model<string | null>(null);
  /** Icons alone (two-way). */
  readonly collapsed = model(false);
  /** The toggle at the foot. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** The `nav` landmark's name. Empty: the shell's words (`views`). */
  readonly ariaLabel = input('');
  /** The toggle's name while collapsed. Empty: the shell's words (`expand`). */
  readonly expandAriaLabel = input('');
  /** The toggle's name while open. Empty: the shell's words (`collapse`). */
  readonly collapseAriaLabel = input('');
  /** The toggle's words while open. Empty: the shell's words (`collapseRail`). */
  readonly collapseText = input('');
  /** A line was chosen. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name; nothing inside fires the native event
  readonly select = output<NaifRailItem>();

  protected readonly topItems = computed(() =>
    this.items().filter((i) => i.placement !== 'bottom'),
  );
  protected readonly bottomItems = computed(() =>
    this.items().filter((i) => i.placement === 'bottom'),
  );
  protected readonly expandText = computed(() => this.expandAriaLabel() || this.text.expand);
  protected readonly collapseText$ = computed(() => this.collapseAriaLabel() || this.text.collapse);
  protected readonly collapseWord = computed(() => this.collapseText() || this.text.collapseRail);
  /** Each router line split for `routerLink`, once per items array. */
  protected readonly routes = computed(() => {
    const out = new Map<NaifRailItem, NaifLinkParts>();
    for (const item of this.items())
      if (item.routerLink != null) out.set(item, naifLinkParts(item.routerLink));
    return out;
  });

  /** The shell whose rail column this rail takes; none inside a vertical nav. */
  private readonly column: NaifShell | null;
  /**
   * Icons alone: collapsed, or in the shell's column under 720, where the
   * shell draws its icons alone in the drawer.
   */
  protected readonly iconsAlone = computed(
    () => this.collapsed() || this.column?.tier() === 'narrow',
  );

  constructor() {
    // A rail written straight into the shell takes the rail's column; one
    // inside a vertical nav is part of that.
    const own = !inject(NaifVerticalNav, { optional: true });
    const shell = takeRegion('rail', own);
    this.column = own ? shell : null;
    this.router?.events.pipe(takeUntilDestroyed()).subscribe((e: unknown) => {
      if (e instanceof NavigationEnd) this.navTick.update((n) => n + 1);
    });
  }

  protected iconOf(name: string): NaifIconKey {
    return name as NaifIconKey;
  }

  protected hasBadge(item: NaifRailItem): boolean {
    return item.badge !== undefined && item.badge !== null && item.badge !== '';
  }

  /** The current line: `activeId` when set, else the router's (by prefix). */
  protected isActive(item: NaifRailItem): boolean {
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

  protected pick(item: NaifRailItem, event?: MouseEvent): void {
    if (item.disabled) {
      event?.preventDefault();
      return;
    }
    // A modified click on a link is the browser's: a new tab, a copied address.
    if (
      event &&
      (item.routerLink != null || item.href) &&
      (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    )
      return;
    this.activeId.set(item.id);
    this.select.emit(item);
  }
}
