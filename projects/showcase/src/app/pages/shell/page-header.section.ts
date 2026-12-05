import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderCrumbs,
  NaifPageHeaderTitleMeta,
  NaifBadge,
  NaifBreadcrumb,
  NaifStatStrip,
  NaifStat,
  type NaifCrumb,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §10's object header: the object introduces itself, its actions beside it. */
@Component({
  selector: 'app-page-header-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderCrumbs,
    NaifPageHeaderTitleMeta,
    NaifBadge,
    NaifBreadcrumb,
    NaifStatStrip,
    NaifStat,
    NaifButton,
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownDivider,
    NaifDropdownTrigger,
  ],
  template: `
    <section class="component" id="page-header" aria-labelledby="page-header-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Page header</div>
      <h2 id="page-header-h" class="component__title">Nesne başlığı</h2>
      <p class="component__lead">
        Nesne kendini tanıtır: türünün glifi, TÜR · BAĞLAM etiketi, adı ve durumu. Her kart ve her
        sayfa aynı kimlikle açılır; operatör hangi nesnenin başında durduğunu adı okumadan da bilir.
        Ad sayfanın başlığıdır ve en büyük yazıdır; durum onun yanında, aynı satırda söylenir. Sonda
        sayfanın eylemleri durur: en çok bir primary, yanında neutral ve bir "daha fazla" menüsü.
        Sayfa daralınca eylemler adın altına iner; hiçbiri saklanmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>glif kutusu 48 × 48, ikon 24 (<code>naif-glyph size="lg"</code>); 16 px aralık;
          etiketle ad arası 3 px
        </p>
        <p class="nf-note">
          <b>Yazı</b>etiket LABEL <code>text-secondary</code>; ad 26/600 (<code>type-title</code>)
        </p>
        <p class="nf-note">
          <b>Durum</b>adın yanında, aynı taban çizgisinde, 12 px sonra (§2 kural 4)
        </p>
        <p class="nf-note">
          <b>Eylemler</b>8 px aralık: neutral, primary, flat "more"; dar sayfada alta sarar
        </p>
        <p class="nf-note">
          <b>Etiket</b>tür sözü <code>NAIF_KINDS</code>'tan, İngilizce, <code>lang="en"</code>;
          <code>label</code> hepsinin yerine geçer
        </p>
        <p class="nf-note">
          <b>Yerler</b>breadcrumb üstte, 8 px; durum adın yanında; eylemler satırın sonunda; geri
          kalan içerik satırın altında, 16 px
        </p>
        <p class="nf-note">
          <b>Cümle · çizgi</b>adın altında 6 px, <code>type-body</code>,
          <code>text-secondary</code>; <code>divider</code> altta 16 px sonra
          <code>line-rule</code>
        </p>
        <p class="nf-note">
          <b>Bölme</b><code>size="pane"</code>: ad 20/600 (<code>type-section</code>), glif 32
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §2, §11; K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Kimlik ve eylemler"
        description="Bir birim grubunun başlığı: glif, VOLUME GROUP · DC2, ad, durum; sağda Rescan, Add CSV ve More actions menüsü. Bu kitapta başlık h4'tür (level), çünkü sayfanın kendi h1'i var."
      >
        <ng-template>
          <naif-page-header kind="vg" context="DC2" title="DC2.TnD.VG.01" [level]="4">
            <naif-badge naifPageHeaderTitleMeta status="success">Healthy</naif-badge>
            <button naif-button naifPageHeaderActions icon="refresh">Rescan</button>
            <button naif-button naifPageHeaderActions variant="primary" icon="plus">Add CSV</button>
            <button
              naif-button
              naifPageHeaderActions
              variant="flat"
              icon="more"
              iconOnly
              aria-label="More actions"
              [naifDropdownTrigger]="more"
            ></button>
          </naif-page-header>
          <naif-dropdown #more title="Volume group · DC2.TnD.VG.01">
            <button naifDropdownItem icon="download">Export inventory</button>
            <button naifDropdownItem icon="pencil">Rename…</button>
            <naif-dropdown-divider />
            <button naifDropdownItem icon="trash" critical>Remove volume group…</button>
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Türler ve durum"
        description="Küme, host ve sanal makine aynı kimlikle açılır; yalnız glif ve tür sözü değişir. Durum adın yanındadır: sağlıklı küme, bakım için boşaltılmış host, son gözlemi eski olan VM — eski veri sağlıklı görünmez."
      >
        <ng-template>
          <div class="stack">
            <naif-page-header kind="cluster" context="DC2" title="DC2.TnD.CL.01" [level]="4">
              <naif-badge naifPageHeaderTitleMeta status="success">Healthy</naif-badge>
            </naif-page-header>
            <naif-page-header kind="host" context="DC2.TnD.CL.01" title="HV-DC2-N03" [level]="4">
              <naif-badge naifPageHeaderTitleMeta status="accent">Paused · drained</naif-badge>
            </naif-page-header>
            <naif-page-header kind="vm" context="HV-DC2-N03" title="SQL-PRD-01" [level]="4">
              <naif-badge naifPageHeaderTitleMeta status="success" stale [asOf]="lastSeen"
                >Running</naif-badge
              >
            </naif-page-header>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dar sütun"
        description="Aynı başlık 420 px'lik bir sütunda: eylemler adın altına sarar, sıraları değişmez. Başlığın kendi genişliği yoktur; sütun neyse odur."
      >
        <ng-template>
          <div class="narrow">
            <naif-page-header kind="vg" context="DC2" title="DC2.TnD.VG.01" [level]="4">
              <naif-badge naifPageHeaderTitleMeta status="success">Healthy</naif-badge>
              <button naif-button naifPageHeaderActions icon="refresh">Rescan</button>
              <button naif-button naifPageHeaderActions variant="primary" icon="plus">
                Add CSV
              </button>
              <button
                naif-button
                naifPageHeaderActions
                variant="flat"
                icon="more"
                iconOnly
                aria-label="More actions"
              ></button>
            </naif-page-header>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Breadcrumb, cümle, çizgi ve bölme"
        description="Breadcrumb başlığın üstünde durur; adın altında tek bir cümle; içerik başlığın satırının altına iner (burada bir stat strip); divider başlığı sayfanın cetveliyle kapatır. Sağda aynı başlık bir yan bölmenin boyunda: size=pane adı küçültür, düzeyi değiştirmez."
      >
        <ng-template>
          <div class="pair">
            <naif-page-header
              kind="vswitch"
              context="DC2"
              title="VLAN 1200"
              description="Storage traffic for the four CSVs of DC2.TnD.CL.01."
              divider
              [level]="4"
            >
              <naif-breadcrumb
                naifPageHeaderCrumbs
                [items]="trail"
                aria-label="Breadcrumb, VLAN 1200"
              />
              <naif-badge naifPageHeaderTitleMeta status="success">Up</naif-badge>
              <button naif-button naifPageHeaderActions icon="pencil">Edit</button>
              <naif-stat-strip aria-label="VLAN 1200 summary">
                <div naif-stat label="Hosts" [value]="8"></div>
                <div naif-stat label="Free addresses" [value]="1204"></div>
              </naif-stat-strip>
            </naif-page-header>
            <naif-page-header
              kind="csv"
              title="CSV-DC2-03"
              description="Four paths, two down."
              size="pane"
              [level]="4"
            >
              <naif-badge naifPageHeaderTitleMeta status="critical">Offline</naif-badge>
            </naif-page-header>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPageHeader"
        [rows]="[
          ['title', 'string', '—', 'Nesnenin adı; sayfanın başlığı (zorunlu)'],
          ['description', 'string', '—', 'Adın altında tek cümle'],
          ['kind', 'NaifKind', '—', 'Glif ve etiketin ilk sözü (NAIF_KINDS)'],
          [
            'icon',
            'NaifIconName',
            '—',
            'Türlerden biri değilse glif; kind’ın glifinden önce gelir',
          ],
          ['context', 'string', '—', 'Türden sonra: VOLUME GROUP · DC2'],
          ['label', 'string', '—', 'Etiketin tamamı; tür ve bağlamın yerine'],
          ['level', '1 | 2 | 3 | 4', '1', 'Başlık düzeyi; nesne sayfasında h1'],
          ['size', 'page | pane', 'page', 'pane: yan bölmenin küçük başlığı'],
          ['divider', 'boolean', 'false', 'Altta sayfanın cetveli'],
          ['[naifPageHeaderCrumbs]', 'directive', '—', 'Üstte breadcrumb'],
          ['[naifPageHeaderTitleMeta]', 'directive', '—', 'Adın yanında durum, sürüm'],
          ['[naifPageHeaderActions]', 'directive', '—', 'Satırın sonunda eylemler'],
          ['<ng-content>', 'içerik', '—', 'Başlığın satırının altında'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
      .pair {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        gap: 32px;
        align-items: start;
      }
      @media (max-width: 760px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .narrow {
        width: 420px;
        max-width: 100%;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class PageHeaderSection {
  protected readonly lastSeen = new Date(Date.UTC(2026, 11, 2, 8, 46, 0));
  protected readonly trail: NaifCrumb[] = [
    { label: 'DC2', href: '#page-header' },
    { label: 'Networks', href: '#page-header' },
    { label: 'VLAN 1200' },
  ];
}
