import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifPageHeader,
  NaifBadge,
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
    NaifBadge,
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
        Ad sayfanın başlığıdır ve en büyük yazıdır; durum onun yanında, aynı satırda söylenir. Sağda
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
        <p class="nf-note"><b>Kaynak</b>spec §10, §2, §11</p>
      </div>

      <app-demo
        letter="A"
        heading="Kimlik ve eylemler"
        description="Bir birim grubunun başlığı: glif, VOLUME GROUP · DC2, ad, durum; sağda Rescan, Add CSV ve More actions menüsü. Bu kitapta başlık h4'tür (level), çünkü sayfanın kendi h1'i var."
      >
        <ng-template>
          <naif-page-header kind="vg" context="DC2" heading="DC2.TnD.VG.01" [level]="4">
            <naif-badge status="success">Healthy</naif-badge>
            <button naif-button icon="refresh">Rescan</button>
            <button naif-button variant="primary" icon="plus">Add CSV</button>
            <button
              naif-button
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
            <naif-page-header kind="cluster" context="DC2" heading="DC2.TnD.CL.01" [level]="4">
              <naif-badge status="success">Healthy</naif-badge>
            </naif-page-header>
            <naif-page-header kind="host" context="DC2.TnD.CL.01" heading="HV-DC2-N03" [level]="4">
              <naif-badge status="accent">Paused · drained</naif-badge>
            </naif-page-header>
            <naif-page-header kind="vm" context="HV-DC2-N03" heading="SQL-PRD-01" [level]="4">
              <naif-badge status="success" stale [asOf]="lastSeen">Running</naif-badge>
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
            <naif-page-header kind="vg" context="DC2" heading="DC2.TnD.VG.01" [level]="4">
              <naif-badge status="success">Healthy</naif-badge>
              <button naif-button icon="refresh">Rescan</button>
              <button naif-button variant="primary" icon="plus">Add CSV</button>
              <button
                naif-button
                variant="flat"
                icon="more"
                iconOnly
                aria-label="More actions"
              ></button>
            </naif-page-header>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPageHeader"
        [rows]="[
          ['heading', 'string', '—', 'Nesnenin adı; sayfanın başlığı (zorunlu)'],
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
          ['<naif-badge>', 'içerik', '—', 'Adın yanında durum'],
          ['<ng-content>', 'içerik', '—', 'Geri kalan her öğe sağda bir eylem'],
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
}
