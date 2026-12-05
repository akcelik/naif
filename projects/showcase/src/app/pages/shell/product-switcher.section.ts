import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownItemDescription,
  NaifProductItem,
  NaifProductSwitcher,
  NaifStatus,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** The products of a console, each with a line of health. */
const PRODUCTS: NaifProductItem[] = [
  {
    id: 'compute',
    name: 'Compute',
    icon: 'vm',
    description: 'All 46 hosts healthy',
    status: 'ok',
    href: '#product-switcher',
  },
  {
    id: 'recovery',
    name: 'Site Recovery',
    shortLabel: 'Recovery',
    icon: 'replicate',
    description: '2 VMs past RPO',
    status: 'watch',
    href: '#product-switcher',
  },
  {
    id: 'backup',
    name: 'Backup',
    icon: 'backup',
    description: 'Last job failed on VG-07',
    status: 'critical',
    href: '#product-switcher',
  },
  {
    id: 'monitor',
    name: 'Monitoring',
    icon: 'metrics',
    disabled: true,
    disabledReason: 'no licence',
  },
];
const ADMIN: NaifProductItem = { id: 'admin', name: 'Administration', icon: 'settings' };

/** Decision K-55: the chip by the brand that says where you are. */
@Component({
  selector: 'app-product-switcher-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifDropdownItemDescription,
    NaifProductSwitcher,
    NaifStatus,
  ],
  template: `
    <section class="component" id="product-switcher" aria-labelledby="product-switcher-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Product switcher</div>
      <h2 id="product-switcher-h" class="component__title">Ürün değiştirici</h2>
      <p class="component__lead">
        Birkaç ürünlü bir konsolun büyüttüğü parça: markanın yanında nerede olduğunu söyleyen bir
        çip; açılınca kullanılabilen ürünler, her biri bir sağlık satırıyla, bir çizginin ardından
        platform. Her ürün bir seçenektir, bulunulan işaretlidir; adresi olan bir bağlantıdır, yeni
        sekmede açılır. Ürünün kendi rengi çizilmez: renk durumdur, marka değil. Tek ürün sunulan
        kişi bir menü değil, düz bir çip görür.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Çip</b>hayalet buton, 600; sonda aşağı ok; dar ekranda kısa ad</p>
        <p class="nf-note">
          <b>Menü</b><code>naif-dropdown</code>; satır iki katlı: ad, altında sağlık 12
          <code>text-tertiary</code>, işaretiyle
        </p>
        <p class="nf-note">
          <b>Erişim</b>satırlar <code>menuitemradio</code>, bulunulan
          <code>aria-checked="true"</code> ve bir onay işareti
        </p>
        <p class="nf-note">
          <b>Kaynak</b>UIStruct <code>strct-product-switcher</code>; <code>tone</code>,
          <code>accent</code>, <code>headerTone</code> çizilmez; K-55
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Kabuğun çubuğunda"
        description="Çip canlıdır: basın, ürünü değiştirin. Açılış (opened) sağlık satırlarını okumanın zamanıdır; menü onları beklemez."
      >
        <ng-template>
          <div class="bar">
            <naif-product-switcher
              [items]="products"
              [footerItems]="[admin]"
              [(current)]="current"
              (opened)="opens.set(opens() + 1)"
            />
            <span class="said">{{ current() }} · opened {{ opens() }}×</span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Açık menü, ve tek ürün"
        description="Menü açıkken: Site Recovery işaretli, üç ürünün sağlık satırı durumuyla, izleme lisanssız ve nedenini söylüyor, çizginin ardında yönetim. Sayfa içinde çizildi (inline). Yanında tek ürünün düz çipi."
      >
        <ng-template>
          <div class="row">
            <naif-dropdown inline aria-label="Products">
              @for (p of products; track p.id) {
                @if (p.disabled) {
                  <button
                    naifDropdownItem
                    [icon]="p.icon"
                    [selected]="false"
                    [disabledReason]="p.disabledReason!"
                  >
                    {{ p.name }}
                  </button>
                } @else {
                  <a
                    naifDropdownItem
                    [icon]="p.icon"
                    [selected]="p.id === 'recovery'"
                    [attr.href]="p.href"
                  >
                    {{ p.name }}
                    <naif-status naifDropdownItemDescription [state]="p.status!">{{
                      p.description
                    }}</naif-status>
                  </a>
                }
              }
              <naif-dropdown-divider />
              <button naifDropdownItem icon="settings" [selected]="false">Administration</button>
            </naif-dropdown>
            <naif-product-switcher [items]="[products[0]]" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifProductSwitcher"
        [rows]="[
          ['naif-product-switcher', 'component', '—', 'Çip ve ürün menüsü'],
          ['items', 'NaifProductItem[]', '[]', 'Ürünler'],
          ['footerItems', 'NaifProductItem[]', '[]', 'Çizginin ardında: platform, yönetim'],
          ['current', 'string | null (model)', 'null', 'Bulunulan ürün'],
          ['switchLabel', 'string', 'switch product', 'Çipin adında ürünün adından sonra'],
          ['shortLabelWidth', 'number', '600', 'Bu genişliğin altında kısa ad'],
          ['(opened)', 'void', '—', 'Menü açıldı'],
          ['(itemSelect)', 'NaifProductItem', '—', 'Ürün seçildi (UIStruct select)'],
          ['NaifProductItem.status', 'NaifStatusState', '—', 'Sağlık satırının durumu'],
          ['NaifProductItem.routerLink · href', 'NaifRouterLink · string', '—', 'Bağlantı olarak'],
          [
            'NaifProductItem.disabled · disabledReason',
            'boolean · string',
            '—',
            'Açılamaz ve neden',
          ],
          ['[naifDropdownItemDescription]', 'directive', '—', 'Menü öğesinin ikinci satırı (K-55)'],
          ['naifDropdownItem [selected]', 'boolean | null', 'null', 'Takımdan biri: menuitemradio'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        min-width: 0;
        padding-block: 8px;
        padding-inline: 10px 16px;
        background: var(--nf-surface-sheet);
        border-bottom: 1px solid var(--nf-line-frame);
      }
      .said {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 48px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ProductSwitcherSection {
  protected readonly products = PRODUCTS;
  protected readonly admin = ADMIN;
  protected readonly current = signal<string | null>('recovery');
  protected readonly opens = signal(0);
}
