import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifBadge,
  NaifButton,
  NaifCard,
  NaifCardBlock,
  NaifCardFooter,
  NaifCardGrid,
  NaifCardHeader,
  NaifCardHeaderActions,
  NaifCardHeaderMeta,
  NaifCardHeaderNote,
  NaifDesc,
  NaifDescriptionList,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** UIStruct's card (K-61): a surface for one piece of a page — header, block, footer. */
@Component({
  selector: 'app-card-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifBadge,
    NaifButton,
    NaifCard,
    NaifCardBlock,
    NaifCardFooter,
    NaifCardGrid,
    NaifCardHeader,
    NaifCardHeaderActions,
    NaifCardHeaderMeta,
    NaifCardHeaderNote,
    NaifDesc,
    NaifDescriptionList,
  ],
  template: `
    <section class="component" id="card" aria-labelledby="card-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Card</div>
      <h2 id="card-h" class="component__title">Kart</h2>
      <p class="component__lead">
        Sayfanın bir parçasını taşıyan yüzey: bir ayar, bir özet, bir form. Başında bir band,
        ortasında gövde, sonunda eylemlerin durduğu bir alt band. Çevresine çizgi çekilmeyen,
        zeminden gölgesiyle kalkan bir sheet'tir; köşesi yoktur. Durum başlıktaki noktadır, kritik
        durum başlığı tehlikenin soluk plakasına oturtur; renkli bir ray yoktur. Başka bir nesneyi
        temsil eden kart nesne kartıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yüzey</b><code>surface-sheet</code>, çizgisiz; zeminden <code>sheet-shadow</code> ile
          kalkar (K-80)
        </p>
        <p class="nf-note">
          <b>Başlık</b><code>surface-band</code>, en az 40 px (sık 32), altında
          <code>line-frame</code>; başlık 14/600 ya da LABEL (<code>overline</code>)
        </p>
        <p class="nf-note">
          <b>Gövde · alt band</b>gövde 16 iç boşluk (sık 10 12); alt band <code>surface-band</code>,
          eylemler sonda
        </p>
        <p class="nf-note">
          <b>Durum</b>başlığın önünde nokta + görünmez söz; kritikte
          <code>fill-critical-quiet</code>. Başlığı olmayan kartta nokta gövdenin önündeki boşlukta
          durur ve söz yine söylenir; durum kaybolmaz
        </p>
        <p class="nf-note">
          <b>Seçili · etkileşimli</b>çift mürekkep çizgi; hover'da gölge derinleşir,
          <code>sheet-shadow-hover</code>; kart yerinden oynamaz
        </p>
        <p class="nf-note">
          <b>Katlanır</b>ağacın dönen oku, 140 ms; Enter ve Space; başlığın tamamı isteğe bağlı
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §19; K-42, K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Başlık, gövde, alt band"
        description="Bir host'un zaman ayarı: başlıkta ikon, ad, bir rozet; sonda sessiz bir söz ve bir eylem. Gövde bir tanım listesi, alt bandda iki buton. Yanında aynı kart uyarı ve kritik durumda: nokta başlığın önünde, kritik başlık soluk plakada."
      >
        <ng-template>
          <naif-card-grid [columns]="3">
            <naif-card fill>
              <naif-card-header icon="host" title="HV-DC2-N03">
                <naif-badge naifCardHeaderMeta status="success">In sync</naif-badge>
                <span naifCardHeaderNote>as of 11:46</span>
              </naif-card-header>
              <naif-card-block>
                <naif-description-list>
                  <div naifDesc label="Time source" mono>ntp1.dc2.local</div>
                  <div naifDesc label="Offset">0.4 ms</div>
                </naif-description-list>
              </naif-card-block>
              <naif-card-footer>
                <button naif-button variant="flat" size="sm">History</button>
                <button naif-button size="sm">Sync now</button>
              </naif-card-footer>
            </naif-card>
            <naif-card status="warning" fill>
              <naif-card-header icon="host" title="HV-DC2-N05" />
              <naif-card-block
                >Six updates are waiting for the next maintenance window.</naif-card-block
              >
              <naif-card-footer>
                <button naif-button size="sm">Show updates</button>
              </naif-card-footer>
            </naif-card>
            <naif-card status="critical" fill>
              <naif-card-header icon="storage" title="CSV-DC2-03" />
              <naif-card-block>The volume is offline: two of its paths are down.</naif-card-block>
              <naif-card-footer>
                <button naif-button size="sm" variant="critical">Open the volume</button>
              </naif-card-footer>
            </naif-card>
          </naif-card-grid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Katlanır, sık, LABEL başlık"
        description="İlk kart katlanır: sondaki ok ya da başlığın kendisi (headerToggles) onu başlığına kadar katlar. İkincisi sık ve LABEL başlıklı. Üçüncüsü seçili, dördüncüsü etkileşimli ve hover'da (burada data-naif-state ile sabit)."
      >
        <ng-template>
          <naif-card-grid [columns]="2">
            <naif-card collapsible headerToggles [(collapsed)]="folded">
              <naif-card-header icon="network" title="VLAN 1200 · Storage" />
              <naif-card-block>
                <naif-description-list align="grid">
                  <div naifDesc label="Subnet" mono>172.16.75.0/24</div>
                  <div naifDesc label="Gateway" mono>172.16.75.1</div>
                  <div naifDesc label="MTU">9000</div>
                </naif-description-list>
              </naif-card-block>
            </naif-card>
            <naif-card dense>
              <naif-card-header title="Capacity" variant="overline" lang="en">
                <span naifCardHeaderNote>read 2 min ago</span>
                <button naif-button naifCardHeaderActions variant="flat" size="sm">Rename…</button>
              </naif-card-header>
              <naif-card-block>14.2 TB of 20 TB used across four volumes.</naif-card-block>
            </naif-card>
            <naif-card selected>
              <naif-card-header title="Plan A · rolling" />
              <naif-card-block>One host at a time; VMs move live.</naif-card-block>
            </naif-card>
            <naif-card interactive data-naif-state="hover">
              <naif-card-header title="Plan B · all at once" />
              <naif-card-block>Every host restarts in the same window.</naif-card-block>
            </naif-card>
          </naif-card-grid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Yükleniyor"
        description="Kart veri beklerken üst kenarında 2 px yükleme çizgisi akar ve aria-busy taşır; gövde ve alt band o sürede basışa kapalıdır. İçerik soluklaşmaz: çizgi yeter."
      >
        <ng-template>
          <div class="narrow">
            <naif-card loading>
              <naif-card-header icon="refresh" title="Rescanning DC2.TnD.VG.01" />
              <naif-card-block>Four volumes, 214 VMs.</naif-card-block>
              <naif-card-footer>
                <button naif-button size="sm">Cancel</button>
              </naif-card-footer>
            </naif-card>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifCard"
        [rows]="[
          ['naif-card', 'component', '—', 'Sheet: surface-sheet + sheet-shadow, çizgisiz'],
          [
            'status',
            'neutral | accent | success | warning | critical',
            'neutral',
            'Başlıkta nokta; kritikte plaka',
          ],
          ['interactive', 'boolean', 'false', 'Hover’da gölge derinleşir; cursor'],
          ['selected', 'boolean', 'false', 'Çift mürekkep çizgi'],
          ['dense', 'boolean', 'false', 'Sık iç boşluk, 32 px band'],
          ['fill', 'boolean', 'false', 'Hücre boyu; alt band dipte'],
          ['loading', 'boolean', 'false', 'Üstte yükleme çizgisi, aria-busy'],
          ['collapsible / headerToggles', 'boolean', 'false', 'Ok ile katlanır / başlığın tamamı'],
          ['[(collapsed)]', 'boolean', 'false', 'Katlı mı; toggle() da var'],
          [
            'naif-card-header',
            'component',
            '—',
            'Band: ikon, başlık, meta; sonda not, eylemler, ok',
          ],
          ['title', 'string', '—', 'Başlık; boşsa yalnız içerik'],
          ['variant', 'title | overline', 'title', '14/600 ya da LABEL'],
          ['level', '2 – 6 | null', 'null', 'Gerçek başlık; null bir span'],
          ['icon / wrap', 'NaifIconKey / boolean', '— / false', 'Baştaki ikon; uzun başlık sarar'],
          ['collapseLabel / expandLabel', 'string', 'Collapse / Expand', 'Okun adı'],
          ['[naifCardHeaderLeading] · [naifCardHeaderMeta]', 'slot', '—', 'Başlığın önü · ardı'],
          ['[naifCardHeaderNote] · [naifCardHeaderActions]', 'slot', '—', 'Sonda: söz · butonlar'],
          ['naif-card-block · naif-card-footer', 'component', '—', 'Gövde · alt band'],
          ['naif-card-grid', 'component', '—', 'columns (3); aralık object-gap'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .narrow {
        max-width: 420px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class CardSection {
  protected readonly folded = signal(false);
}
