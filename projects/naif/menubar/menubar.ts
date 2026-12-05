import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import type { NaifIconKey } from '@akcelik/naif/icon';
import {
  NaifDropdown,
  NaifDropdownDivider,
  NaifMenuFocus,
  NaifDropdownItem,
} from '@akcelik/naif/dropdown';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** One entry of a menubar's menu (UIStruct `StrctMenuItem`). */
export interface NaifMenubarEntry {
  /** The entry's words; none for a divider. */
  label?: string;
  /** A Naif icon name, drawn at 14 px before the words. */
  icon?: NaifIconKey;
  /** A destructive action: the critical word and icon. */
  critical?: boolean;
  /** It cannot run. It stays in the menu and reachable; give `disabledReason` to say why. */
  disabled?: boolean;
  /**
   * Why it cannot run, written on the right as every Naif menu writes it
   * (K-13), while it is `disabled`. A reason alone never disables (K-64).
   */
  disabledReason?: string;
  /**
   * A few words more: a tooltip on an entry that can run. On one that
   * cannot, the reason when `disabledReason` is not given (UIStruct's use).
   */
  hint?: string;
  /** A line between groups in place of an entry. */
  divider?: boolean;
  /** A submenu, one level deep. */
  children?: NaifMenubarEntry[];
  /** Run when the entry is chosen, with its `data`. */
  action?: (data?: unknown) => void;
  /** Whatever the page needs back with it. */
  data?: unknown;
}

/** One menu of the bar: "File", "View", "Help". */
export interface NaifMenubarItem {
  id: string;
  label: string;
  items: NaifMenubarEntry[];
}

/** What `select` says: the menu, and the entry chosen in it. */
export interface NaifMenubarPick {
  menu: NaifMenubarItem;
  item: NaifMenubarEntry;
}

let nextId = 0;

/**
 * An application's menu strip — File · Edit · View — for a console dense
 * with tools (UIStruct `strct-menubar`, decision K-55). Its menus are Naif's
 * own (`naif-dropdown`), built from the data:
 *
 *   <naif-menubar ariaLabel="Console menu" [menus]="menus" (select)="run($event)" />
 *
 * - `role="menubar"`, one tab stop: ← → go along the bar (turned right to
 *   left), Home and End to its ends. Enter, Space and ↓ open a menu on its
 *   first entry, ↑ on its last; a press opens it too.
 * - In an open menu the menu's own keys hold (↑ ↓, Home End, a letter, Esc
 *   back to the bar, Tab on past it); → and ← move to the next or previous
 *   menu of the bar, unless an entry's submenu takes them.
 * - An entry that cannot run (`disabled`) stays and says why on its right
 *   (`disabledReason`, or UIStruct's `hint`), as every Naif menu does.
 *   `select` says which entry ran, after its `action`.
 */
@Component({
  selector: 'naif-menubar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifDropdown, NaifDropdownItem, NaifDropdownDivider, NaifTooltip],
  template: `<div
      class="naif-menubar__bar"
      role="menubar"
      [attr.aria-label]="ariaLabel() || ariaLabelAttribute() || text.menubarLabel"
    >
      @for (menu of menus(); track menu.id; let i = $index) {
        <button
          naif-button
          class="naif-menubar__top"
          variant="flat"
          size="sm"
          role="menuitem"
          aria-haspopup="menu"
          [id]="topId(i)"
          [attr.aria-expanded]="openIndex() === i ? 'true' : 'false'"
          [attr.aria-controls]="menuId(i)"
          [attr.tabindex]="i === focusIndex() ? 0 : -1"
          (click)="toggle(i)"
          (keydown)="onTopKey($event, i)"
          (focus)="focusIndex.set(i)"
        >
          {{ menu.label }}
        </button>
      }
    </div>
    @for (menu of menus(); track menu.id; let m = $index) {
      <naif-dropdown [id]="menuId(m)">
        @for (item of menu.items; track $index; let i = $index) {
          @if (item.divider) {
            <naif-dropdown-divider />
          } @else {
            <button
              naifDropdownItem
              [icon]="item.icon"
              [critical]="!!item.critical"
              [disabled]="!!item.disabled"
              [disabledReason]="reasonOf(item)"
              [naifTooltip]="unavailable(item) ? '' : (item.hint ?? '')"
              [naifSubmenu]="item.children?.length ? sub(m, i) : null"
              (click)="pick(menu, item)"
            >
              {{ item.label }}
            </button>
          }
        }
      </naif-dropdown>
      @for (item of menu.items; track $index; let i = $index) {
        @if (!item.divider && item.children?.length) {
          <naif-dropdown [id]="subId(m, i)">
            @for (child of item.children; track $index) {
              @if (child.divider) {
                <naif-dropdown-divider />
              } @else {
                <button
                  naifDropdownItem
                  [icon]="child.icon"
                  [critical]="!!child.critical"
                  [disabled]="!!child.disabled"
                  [disabledReason]="reasonOf(child)"
                  [naifTooltip]="unavailable(child) ? '' : (child.hint ?? '')"
                  (click)="pick(menu, child)"
                >
                  {{ child.label }}
                </button>
              }
            }
          </naif-dropdown>
        }
      }
    }`,
  host: { class: 'naif-menubar', '[attr.aria-label]': 'null', '(keydown)': 'onMenuKey($event)' },
  styles: [
    `
      .naif-menubar {
        display: inline-flex;
        min-width: 0;
      }
      .naif-menubar__bar {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px;
        min-width: 0;
      }
      /* A menu's title: the menu's words (13/400, the first ink) on the
         flat button's plate; the one whose menu is open keeps the plate. */
      .naif-button.naif-menubar__top {
        padding: 0 10px;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
      }
      .naif-button.naif-menubar__top[aria-expanded='true'] {
        background: var(--nf-fill-plate);
      }
      @media (forced-colors: active) {
        .naif-button.naif-menubar__top[aria-expanded='true'] {
          border-color: ButtonText;
        }
      }
    `,
  ],
})
export class NaifMenubar {
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly text = inject(NAIF_TEXT);
  private readonly uid = `naif-menubar-${nextId++}`;

  /** The menus of the bar, in order. */
  readonly menus = input.required<readonly NaifMenubarItem[]>();
  /** The bar's name ("Console menu"). Empty: the words' "Application menu". */
  readonly ariaLabel = input('');
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input('', {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /** An entry ran: the menu and the entry. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- the canonical name (K-62); the bar holds no field whose native event could reach it
  readonly select = output<NaifMenubarPick>();
  /** UIStruct's name for {@link select}. */
  readonly picked = output<NaifMenubarPick>();

  /** The title that holds the bar's one tab stop. */
  protected readonly focusIndex = signal(0);
  private readonly panels = viewChildren(NaifDropdown);
  /** The menu open now, by its place in the bar; null while none is. */
  protected readonly openIndex = computed(() => {
    const open = this.panels().find((p) => p.open() && this.isTop(p.id()));
    return open ? Number(open.id().slice(`${this.uid}-menu-`.length)) : null;
  });

  protected topId(i: number): string {
    return `${this.uid}-top-${i}`;
  }
  protected menuId(i: number): string {
    return `${this.uid}-menu-${i}`;
  }
  protected subId(m: number, i: number): string {
    return `${this.uid}-menu-${m}-${i}`;
  }
  private isTop(id: string): boolean {
    return /^\d+$/.test(id.slice(`${this.uid}-menu-`.length));
  }

  /** The submenu of entry `i` of menu `m`. */
  protected sub(m: number, i: number): NaifDropdown | null {
    const id = this.subId(m, i);
    return this.panels().find((p) => p.id() === id) ?? null;
  }
  private panel(i: number): NaifDropdown | undefined {
    const id = this.menuId(i);
    return this.panels().find((p) => p.id() === id);
  }
  private top(i: number): HTMLElement | null {
    return this.doc.getElementById(this.topId(i));
  }

  protected toggle(i: number): void {
    this.focusIndex.set(i);
    if (this.openIndex() === i) this.panel(i)?.close(true);
    else this.openAt(i, 'first');
  }

  /** Open menu `i` (round the bar), closing the one open before it. */
  private openAt(i: number, focus: NaifMenuFocus): void {
    const count = this.menus().length;
    if (!count) return;
    const at = ((i % count) + count) % count;
    const open = this.openIndex();
    if (open !== null && open !== at) this.panel(open)?.close();
    const top = this.top(at);
    if (!top) return;
    this.focusIndex.set(at);
    this.panel(at)?.openFrom(top, focus);
  }

  /** An entry that cannot run: `disabled`. A reason alone never disables (K-64). */
  protected unavailable(item: NaifMenubarEntry): boolean {
    return !!item.disabled;
  }

  /** Why an entry cannot run, while it cannot: its reason, else UIStruct's `hint`. */
  protected reasonOf(item: NaifMenubarEntry): string {
    if (!item.disabled) return '';
    return item.disabledReason || (item.hint ?? '');
  }

  protected pick(menu: NaifMenubarItem, item: NaifMenubarEntry): void {
    // An entry with a submenu opens it; one that cannot run never gets here.
    if (this.unavailable(item) || item.children?.length) return;
    item.action?.(item.data);
    this.select.emit({ menu, item });
    this.picked.emit({ menu, item });
  }

  private turned(): boolean {
    return this.doc.defaultView?.getComputedStyle(this.host).direction === 'rtl';
  }

  /** The bar's keys, on a menu's title. */
  protected onTopKey(event: KeyboardEvent, i: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const count = this.menus().length;
    const next = this.turned() ? 'ArrowLeft' : 'ArrowRight';
    const prev = this.turned() ? 'ArrowRight' : 'ArrowLeft';
    switch (event.key) {
      case next:
        this.moveTo(i + 1, count);
        break;
      case prev:
        this.moveTo(i - 1, count);
        break;
      case 'Home':
        this.moveTo(0, count);
        break;
      case 'End':
        this.moveTo(count - 1, count);
        break;
      case 'ArrowDown':
      case 'Enter':
      case ' ':
        this.openAt(i, 'first');
        break;
      case 'ArrowUp':
        this.openAt(i, 'last');
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private moveTo(i: number, count: number): void {
    const at = ((i % count) + count) % count;
    this.focusIndex.set(at);
    this.top(at)?.focus();
  }

  /**
   * → and ← in an open menu that the menu itself leaves alone — no submenu
   * to go into, none to come back from — move along the bar.
   */
  protected onMenuKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!(event.target instanceof Element) || !event.target.closest('.naif-dropdown__panel'))
      return;
    const open = this.openIndex();
    if (open === null) return;
    const next = this.turned() ? 'ArrowLeft' : 'ArrowRight';
    const prev = this.turned() ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === next) this.openAt(open + 1, 'first');
    else if (event.key === prev) this.openAt(open - 1, 'first');
    else return;
    event.preventDefault();
  }
}
