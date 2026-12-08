import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifHero,
  NaifHeroActions,
  NaifHeroMeta,
  NaifLiveIndicator,
  NaifStateRibbon,
  NaifStateRibbonActions,
  NaifTag,
  NaifWatermark,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

/**
 * Decision K-54, what a page says about itself as a whole: its verdict
 * (hero), the condition the frame is in (state ribbon), whether its data is
 * live (live indicator) and its classification (watermark).
 */
@Component({
  selector: 'app-banner-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ForceState,
    NaifButton,
    NaifHero,
    NaifHeroActions,
    NaifHeroMeta,
    NaifLiveIndicator,
    NaifStateRibbon,
    NaifStateRibbonActions,
    NaifTag,
    NaifWatermark,
  ],
  template: `
    <section class="component" id="hero" aria-labelledby="hero-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Hero</div>
      <h2 id="hero-h" class="component__title">Hero</h2>
      <p class="component__lead">
        Bir sayfanın hükmü tek yerde: "Yüksek erişilebilirlik açık", "Bütün sunucular eşit",
        "Yedekleme başarısız". Kutusunda bir ikon, bir başlık, bir iki cümle; sonda ona ait olan ve
        yapılabilecek olan. Sayfanın üstünde zeminden gölgesiyle kalkan bir sheet'tir, uyarı
        değildir. Durum ikonundadır: şekli ve rengiyle. Kritik hüküm tehlikenin soluk plakasına
        oturur; öteki durumlar için renkli bir plaka ya da ray yoktur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yüzey</b><code>surface-sheet</code>, çizgisiz, <code>sheet-shadow</code> (K-80), 18 px
          içeriden; kritikte <code>fill-critical-quiet</code>
        </p>
        <p class="nf-note">
          <b>İkon</b>48 px glif kutusu, 1 px çerçeve; ikon durumun renginde. accent bilgi gibi
          çizilir
        </p>
        <p class="nf-note">
          <b>Başlık</b>h2, 20/600; hero'nun adı. Dar yerde son kısım sözlerin altına iner
        </p>
        <p class="nf-note">
          <b>Erişim</b>kritik <code>alert</code>; <code>live</code> nazik bir <code>status</code> ya
          da <code>alert</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §9; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Hükümler"
        description="Durum ikonun şekli ve rengidir; kritik hüküm soluk kırmızı plakaya oturur. Sonda etiketler ve eylemler; odak burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="stack" [appForceState]="{ '.switch-over': 'focus' }">
            <naif-hero status="success" icon="shield" title="High availability is on">
              The standby node takes over within 30 s if this one fails. Last tested on 1 December.
              <naif-tag naifHeroMeta>HA on</naif-tag>
              <button naif-button naifHeroActions size="sm" class="switch-over">
                Switch over…
              </button>
            </naif-hero>
            <naif-hero status="warning" title="Two hosts are behind on updates">
              HV-DC2-N05 and HV-DC2-N06 miss 6 updates; they install in the next window.
              <button naif-button naifHeroActions size="sm">Show hosts</button>
            </naif-hero>
            <naif-hero status="critical" icon="backup" title="Backup is failing">
              The last three runs of SQL-PRD-01 failed: the repository on DC2.BKP.01 is full.
              <button naif-button naifHeroActions size="sm" variant="critical">Open the job</button>
            </naif-hero>
            <naif-hero status="neutral" title="No policy applies to this cluster" dense>
              VMs here are placed by the default rules.
            </naif-hero>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifHero"
        [rows]="[
          ['naif-hero', 'component', '—', 'Sayfanın hükmü; içine bir iki cümle'],
          [
            'status',
            'neutral | accent | success | warning | critical',
            'neutral',
            'İkonun rengi; kritikte plaka',
          ],
          ['icon', 'NaifIconKey', 'durumun', 'Glif kutusundaki ikon'],
          ['title', 'string', '—', 'Hüküm: başlık; hero adını ondan alır'],
          ['dense', 'boolean', 'false', 'Sayfanın ilk şeyi olmayan hero için sık'],
          ['live', 'boolean | polite | assertive', 'false', 'Kendini nasıl söyler'],
          ['[naifHeroMeta]', 'slot', '—', 'Sonda: etiketler, ölçüler'],
          ['[naifHeroActions]', 'slot', '—', 'Sonda: eylemler'],
        ]"
      />
    </section>

    <section class="component" id="state-ribbon" aria-labelledby="state-ribbon-h">
      <div class="component__label nf-cetvel" lang="en">§18 · State ribbon</div>
      <h2 id="state-ribbon-h" class="component__title">Durum şeridi</h2>
      <p class="component__lead">
        Bütün çerçevenin içinde bulunduğu bir hâl, çubuk ile gövde arasında tek bir şeritte:
        "Read-only", "Maintenance", "Not current · cihaz 15:56'dan beri cevap vermiyor". Uyarı
        değildir: süren, zaten yeniden denenen, üzerinde yapılacak bir şey olmayan bir hâldir.
        Kabukta çubuğun altındaki satırdır, bütün kolonları geçer; sözleri içeriğin kolonundan
        başlar. Hâl bir durum işareti ve sözüyle söylenir; kritik hâl tehlikenin soluk plakasına
        oturur. Hâl yeniden deneniyorsa yükleme çizgisi şeridin dibinden akar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Şerit</b><code>surface-band</code>, üstte ve altta 1 px <code>line-frame</code>, en az
          32 px; kritikte <code>fill-critical-quiet</code>
        </p>
        <p class="nf-note">
          <b>Söz</b>hâl 12.5/600 durum işaretiyle; ayrıntı <code>text-secondary</code>; eylemler
          sonda
        </p>
        <p class="nf-note">
          <b>Kabukta</b>çubuğun altında kendi satırı; <code>align="content"</code> sözleri içeriğin
          kolonundan, <code>full</code> pencerenin kenarından başlatır
        </p>
        <p class="nf-note"><b>pulse</b>2 px yükleme çizgisi dipte; yeniden deneme sürüyor</p>
        <p class="nf-note">
          <b>Erişim</b>adlı bir <code>group</code>; hâlin değişmesi bir kez, nazikçe söylenir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §18; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Hâller"
        description="Nötr bir bakım hâli, bir uyarı, bir de yeniden denenen kritik hâl: dipte yükleme çizgisi, sonda canlılık göstergesi ve bir buton."
      >
        <ng-template>
          <div class="stack">
            <naif-state-ribbon state="Maintenance">
              Changes are paused until 18:00 while the appliance is upgraded.
            </naif-state-ribbon>
            <naif-state-ribbon status="warning" state="Read-only">
              Your role can view this cluster but not change it.
            </naif-state-ribbon>
            <naif-state-ribbon status="critical" state="Not current" pulse>
              The appliance has not answered since 15:56.
              <span naifStateRibbonActions class="actions">
                <naif-live-indicator state="reconnecting" />
                <button naif-button size="sm">Read now</button>
              </span>
            </naif-state-ribbon>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStateRibbon"
        [rows]="[
          ['naif-state-ribbon', 'component', '—', 'Çerçevenin hâli; içine ayrıntı'],
          [
            'status',
            'neutral | accent | success | warning | critical',
            'neutral',
            'Durum işareti; kritikte plaka',
          ],
          ['state', 'string', '—', 'Kısa hâl: Read-only, Maintenance'],
          ['pulse', 'boolean', 'false', 'Yeniden deneniyor: dipte yükleme çizgisi'],
          ['align', 'content | full', 'content', 'Kabukta sözlerin başladığı yer'],
          ['label', 'string', 'System state', 'Grubun adı'],
          ['announce', 'boolean', 'true', 'Hâlin değişmesini nazikçe söyler'],
          ['[naifStateRibbonActions]', 'slot', '—', 'Sonda: gösterge, buton'],
          [
            '--naif-ribbon-gutter',
            'CSS değişkeni',
            'içeriğin boşluğu',
            'Sözlerin baştaki boşluğu; sayfa başlığının altına denk getirmek için',
          ],
        ]"
      />
    </section>

    <section class="component" id="live-indicator" aria-labelledby="live-indicator-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Live indicator</div>
      <h2 id="live-indicator-h" class="component__title">Canlılık göstergesi</h2>
      <p class="component__lead">
        Canlı bir görünümün ne yaptığı, tek yerde: "Live · updates every 5 s", "Reconnecting…",
        "Last updated 3 min ago". Canlı bir nokta ile yalnızca yeşil bir nokta başka şeylerdir;
        sözler hangisi olduğunu söyler. Nokta atmaz: Naif üç biçimde kıpırdar, canlılık onlardan
        biri değildir. Eski veri sağlıklı görünmez: bilinmeyenin kesik halkası, gri söz ve okunduğu
        saat; saatin UTC karşılığı tooltip'te.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Durum</b>live <code>status-ok</code>; connecting accent; reconnecting
          <code>status-watch</code>; paused halka; stale kesik halka (§9)
        </p>
        <p class="nf-note">
          <b>Söz</b>12.5 <code>text-secondary</code>; göreli zaman 30 s'de bir, yalnızca tarayıcıda
          yenilenir
        </p>
        <p class="nf-note"><b>Erişim</b><code>role="status"</code>, değişim nazikçe söylenir</p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §19; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Beş hâl"
        description="Canlı, bağlanıyor, yeniden bağlanıyor, duraklatıldı ve eski. Eski verinin saati okunduğu andır; tooltip UTC karşılığını söyler."
      >
        <ng-template>
          <div class="column">
            <naif-live-indicator state="live" [interval]="5000" />
            <naif-live-indicator state="connecting" />
            <naif-live-indicator state="reconnecting" />
            <naif-live-indicator state="paused" />
            <naif-live-indicator state="stale" [updatedAt]="threeMinutesAgo" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifLiveIndicator"
        [rows]="[
          ['naif-live-indicator', 'component', '—', 'Canlı görünümün hâli: işaret ve söz'],
          ['state', 'live | connecting | reconnecting | paused | stale', 'live', 'Hâl'],
          ['interval', 'number | null', 'null', 'Canlıyken yenileme aralığı, ms'],
          ['updatedAt', 'Date | number | null', 'null', 'Eskiyken son okuma; göreli ve saat'],
          ['labels', 'Partial<NaifLiveLabels>', '{}', 'NaifText.live üstüne sözler'],
        ]"
      />
    </section>

    <section class="component" id="watermark" aria-labelledby="watermark-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Watermark</div>
      <h2 id="watermark-h" class="component__title">Filigran</h2>
      <p class="component__lead">
        Örttüğü şeyin üstünde, eğik, tekrar eden bir söz: gizli ya da iç kullanıma ait bir konsolun
        işareti. Sözler içeriğin üstüne serilen bir SVG desenidir; birinci mürekkep, çok soluk, bir
        adın yazısıyla. Tema değişince işaret de döner. İmleç içinden geçer: altındaki seçilebilir
        ve canlı kalır. Süstür; ekran okuyucuya sınıflandırma başka yerde söylenir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Söz</b>15/600 <code>text-primary</code>, opaklık 0.06, açı −24°, aralık 220 px
        </p>
        <p class="nf-note">
          <b>Katman</b>resim, data URL ya da çalışma anında yazılan stil yok (K-40); desen bağlı
          metindir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6; K-40, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir sheet'in üstünde"
        description="Filigran içeriğin üstündedir ama içeriği kapatmaz: satırlar seçilir, bağlantılar tıklanır."
      >
        <ng-template>
          <naif-watermark class="marked" text="CONFIDENTIAL">
            <div class="sheet">
              <p class="prose">
                Recovery keys for DC2.TnD.CL.01. Store them offline; each opens one node's volume.
              </p>
              <p class="prose mono">HV-DC2-N04 · 418 932-077 104-563 220 118-490 · 2026-11-30</p>
              <p class="prose mono">HV-DC2-N05 · 603 271-845 012-339 774 950-218 · 2026-11-30</p>
            </div>
          </naif-watermark>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifWatermark"
        [rows]="[
          ['naif-watermark', 'component', '—', 'Örttüğü içeriğin üstünde tekrar eden söz'],
          ['text', 'string', 'zorunlu', 'Söz'],
          ['opacity', 'number', '0.06', 'Sözün opaklığı'],
          ['angle', 'number', '-24', 'Eğim, derece'],
          ['gap', 'number', '220', 'Desenin adımı, px'],
          [
            'fontSize',
            'number',
            '15',
            'UIStruct adı; en yakın yazı rolüyle çizilir (12 small … 40 kpi), boyut uydurulmaz',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: grid;
        gap: 16px;
        max-width: 760px;
      }
      .column {
        display: grid;
        justify-items: start;
        gap: 10px;
      }
      .actions {
        display: inline-flex;
        align-items: center;
        gap: 12px;
      }
      .marked {
        max-width: 640px;
      }
      .sheet {
        display: grid;
        align-content: start;
        gap: 8px;
        min-height: 240px;
        padding: 16px var(--nf-card-pad-x);
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .prose {
        margin: 0;
      }
      .mono,
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class BannerSection {
  protected readonly threeMinutesAgo = new Date(Date.now() - 3 * 60_000);
}
