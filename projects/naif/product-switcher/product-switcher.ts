import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NaifButton } from '@akcelik/naif/button';
import {
  NaifRouterLink,
  ɵNaifLinkParts as NaifLinkParts,
  ɵnaifLinkParts as naifLinkParts,
  type NaifStatus,
} from '@akcelik/naif/core';
import { NaifIcon, type NaifIconKey } from '@akcelik/naif/icon';
import {
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownItemDescription,
  NaifDropdownTrigger,
} from '@akcelik/naif/dropdown';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A product (or the platform) a person may switch to (UIStruct `StrctProductItem`). */
export interface NaifProductItem {
  /** Its identity, matched against `current`. */
  id: string;
  /** The product's full name: the menu line's words, and what a reader hears. */
  name: string;
  /** What the chip shows; the full name when unset. */
  label?: string;
  /** What the chip shows below `shortLabelWidth`: a short word, not an icon alone. */
  shortLabel?: string;
  /** A Naif icon. */
  icon?: NaifIconKey;
  /** One line of health under the name ("2 VMs past RPO"). */
  description?: string;
  /** The state that line tells, as a status mark before it. */
  status?: NaifStatus;
  /**
   * The product's own colours. Kept so UIStruct's data fits, and not drawn:
   * in Naif colour is a state, never a brand (K-55).
   */
  tone?: string;
  /** Not drawn; see `tone`. */
  accent?: string;
  /** Not drawn; see `tone`. */
  headerTone?: string;
  /** A router link: commands, a URL (its query and fragment kept) or a `UrlTree`. */
  routerLink?: NaifRouterLink;
  /** A plain link. */
  href?: string;
  /** It cannot be opened; it stays in the menu. Give `disabledReason` to say why. */
  disabled?: boolean;
  /** Why it cannot be opened, on the line's right. */
  disabledReason?: string;
}

/**
 * The product switcher a console of several products grows: a chip by the
 * brand saying where you are, opening the products you may use with a line
 * of health each, and the platform after a divider (UIStruct
 * `strct-product-switcher`, decision K-55):
 *
 *   <naif-product-switcher [items]="products" [(current)]="productId"
 *     [footerItems]="[admin]" (opened)="loadHealth()" (select)="go($event)" />
 *
 * - The chip is a flat button in the quiet ink (600, a chevron after it) opening a Naif
 *   menu; its name is the product's and what it does: "Backup — switch
 *   product". Below `shortLabelWidth` it shows the short label.
 * - Each product is a `menuitemradio`, checked on the one you are in; a
 *   link where it has an address, so it opens in a new tab. A modified
 *   click is the browser's and switches nothing here.
 * - `opened` says the menu opened — read the health lines then; the menu
 *   never waits for them.
 * - A person offered one product sees a plain chip, not a menu of one.
 */
@Component({
  selector: 'naif-product-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    NaifButton,
    NaifIcon,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifDropdownItemDescription,
    NaifDropdownTrigger,
    NaifStatusDot,
  ],
  template: `
    <ng-template #chipBody>
      @if (currentItem(); as item) {
        @if (item.icon) {
          <naif-icon
            class="naif-product-switcher__icon naif-ps__icon"
            [name]="item.icon"
            [size]="16"
          />
        }
        <span class="naif-product-switcher__label naif-ps__label">{{ chipText() }}</span>
      }
    </ng-template>

    @if (hasMenu()) {
      <button
        naif-button
        class="naif-product-switcher__chip naif-ps__chip"
        variant="flat"
        icon="chev-d"
        iconPosition="end"
        [attr.aria-label]="chipName()"
        [naifDropdownTrigger]="menu"
      >
        <ng-container *ngTemplateOutlet="chipBody" />
      </button>
    } @else {
      <span
        class="naif-product-switcher__chip naif-product-switcher__chip--plain naif-ps__chip naif-ps__chip--plain"
      >
        <ng-container *ngTemplateOutlet="chipBody" />
      </span>
    }
    <naif-dropdown #menu (opened)="opened.emit()">
      <!-- The lines are written inside the menu, so the menu finds them, and
           whole in each branch, so the description reaches its slot. -->
      <ng-template #row let-item>
        @if (item.routerLink !== undefined && !item.disabled) {
          <a
            naifDropdownItem
            [icon]="item.icon"
            [selected]="item.id === current()"
            [routerLink]="routes().get(item)!.commands"
            [queryParams]="routes().get(item)!.queryParams"
            [fragment]="routes().get(item)!.fragment"
            [attr.data-item]="item.id"
            [attr.data-accent]="item.accent || null"
            (click)="pick(item, $event)"
          >
            {{ item.name }}
            @if (item.description) {
              <span naifDropdownItemDescription>
                @if (item.status) {
                  <naif-status-dot [status]="item.status" />
                }
                {{ item.description }}</span
              >
            }
          </a>
        } @else if (item.href && !item.disabled) {
          <a
            naifDropdownItem
            [icon]="item.icon"
            [selected]="item.id === current()"
            [attr.href]="item.href"
            [attr.data-item]="item.id"
            [attr.data-accent]="item.accent || null"
            (click)="pick(item, $event)"
          >
            {{ item.name }}
            @if (item.description) {
              <span naifDropdownItemDescription>
                @if (item.status) {
                  <naif-status-dot [status]="item.status" />
                }
                {{ item.description }}</span
              >
            }
          </a>
        } @else {
          <button
            naifDropdownItem
            [icon]="item.icon"
            [selected]="item.id === current()"
            [disabled]="!!item.disabled"
            [disabledReason]="item.disabled ? (item.disabledReason ?? '') : ''"
            [attr.data-item]="item.id"
            [attr.data-accent]="item.accent || null"
            (click)="pick(item)"
          >
            {{ item.name }}
            @if (item.description) {
              <span naifDropdownItemDescription>
                @if (item.status) {
                  <naif-status-dot [status]="item.status" />
                }
                {{ item.description }}</span
              >
            }
          </button>
        }
      </ng-template>

      @for (item of items(); track item.id) {
        <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
      }
      @if (footerItems().length) {
        <naif-dropdown-divider />
        @for (item of footerItems(); track item.id) {
          <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
        }
      }
    </naif-dropdown>
  `,
  host: { class: 'naif-product-switcher naif-ps' },
  styles: [
    `
      .naif-product-switcher {
        display: inline-flex;
        align-items: center;
        min-width: 0;
      }
      /* The chip: where you are, at the brand's weight. */
      .naif-button.naif-product-switcher__chip {
        max-width: 100%;
        font-weight: 600;
        color: var(--nf-text-secondary);
      }
      .naif-button.naif-product-switcher__chip:is(:hover, :active, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-product-switcher__chip .naif-button__label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .naif-product-switcher__chip--plain {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        height: var(--nf-control-m);
        padding-inline: 12px;
        font: var(--nf-type-control);
        font-weight: 600;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
      }
      .naif-product-switcher__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-product-switcher__label {
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
    `,
  ],
})
export class NaifProductSwitcher {
  protected readonly text = inject(NAIF_TEXT);

  /** The products this person may switch to. */
  readonly items = input<readonly NaifProductItem[]>([]);
  /** Lines after a divider: the shared platform, administration. */
  readonly footerItems = input<readonly NaifProductItem[]>([]);
  /** The product you are in (two-way). */
  readonly current = model<string | null>(null);
  /** What the chip does, after the product's name. Empty: the words' "switch product". */
  readonly switchLabel = input('');
  /** Below this width (px) the chip shows each product's `shortLabel`. */
  readonly shortLabelWidth = input(600);

  /** The menu opened: read the health lines now, not before. */
  readonly opened = output<void>();
  /**
   * A product was chosen, by a plain press. UIStruct's name; the menu holds
   * no field, so no native `select` event rises through it.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name; nothing inside fires the native event
  readonly select = output<NaifProductItem>();

  private readonly narrow = signal(false);

  /** One product and nowhere else to go: no menu to open. */
  protected readonly hasMenu = computed(() => this.items().length + this.footerItems().length > 1);

  protected readonly currentItem = computed(
    () =>
      [...this.items(), ...this.footerItems()].find((i) => i.id === this.current()) ??
      this.items()[0] ??
      null,
  );

  protected readonly chipText = computed(() => {
    const item = this.currentItem();
    if (!item) return '';
    const full = item.label ?? item.name;
    return this.narrow() ? (item.shortLabel ?? full) : full;
  });

  protected readonly chipName = computed(() => {
    const what = this.switchLabel() || this.text.productSwitch;
    const item = this.currentItem();
    return item ? `${item.name} — ${what}` : what;
  });

  /** Each router line split for `routerLink`, made once per list. */
  protected readonly routes = computed(() => {
    const out = new Map<NaifProductItem, NaifLinkParts>();
    for (const item of [...this.items(), ...this.footerItems()])
      if (item.routerLink !== undefined) out.set(item, naifLinkParts(item.routerLink));
    return out;
  });

  constructor() {
    // The short label is a width question the script has to answer: the
    // words change, not only their size.
    effect((onCleanup) => {
      const px = this.shortLabelWidth();
      if (typeof matchMedia !== 'function') return;
      const query = matchMedia(`(max-width: ${px}px)`);
      const update = () => this.narrow.set(query.matches);
      update();
      query.addEventListener('change', update);
      onCleanup(() => query.removeEventListener('change', update));
    });
  }

  protected pick(item: NaifProductItem, event?: MouseEvent): void {
    if (item.disabled) return;
    // A modified or other-button click on a link is the browser's.
    if (
      event &&
      (item.routerLink !== undefined || item.href) &&
      (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    )
      return;
    this.current.set(item.id);
    this.select.emit(item);
  }
}
