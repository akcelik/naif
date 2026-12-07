import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifAlert,
  NaifAlertActions,
  NaifBreadcrumb,
  NaifButton,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderTitleMeta,
  NaifStat,
  NaifStatStrip,
  NaifBadge,
  NaifTabs,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { VG_TRAIL } from './breadcrumb.section';
import { ONE_DECIMAL } from './stat-strip.section';
import { VG_SECTIONS } from './tabs.section';

/** §10's alert (UIStruct `strct-alert`) — and, to close the chapter, the five parts of an object page together. */
@Component({
  selector: 'app-advisory-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifAlert,
    NaifAlertActions,
    NaifBreadcrumb,
    NaifButton,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifDropdownTrigger,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderTitleMeta,
    NaifStat,
    NaifStatStrip,
    NaifBadge,
    NaifTabs,
  ],
  template: `
    <section class="component" id="alert" aria-labelledby="alert-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Alert</div>
      <h2 id="alert-h" class="component__title">Alert</h2>
      <p class="component__lead">
        Sayfanın kendi sözü: zeminin üstünde tek bir satırdır, altında bir çizgi. Türün işareti, ne
        olduğunu ve neyi etkilediğini söyleyen bir cümle, sağda sessiz bir eylem. Rengi durumun
        rengidir: izlenecek bir şey kehribar, zaten bozuk olan kırmızı, biten iş yeşil; bilgi
        etkileşimin mavisiyle yalnız işaretini boyar. Nesne sayfasının uyarısı satır başında
        ADVISORY etiketini taşır; onu sayfa ister (<code>label="Advisory"</code>), uyarı
        kendiliğinden yazmaz. Alarm değildir; alarmlar görev çubuğuna gider, uyarı sayfada durur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>dikey iç boşluk 8; ikon 16; aralık 8 · 14; altta <code>line-rule</code>
        </p>
        <p class="nf-note">
          <b>Renk</b>ikon ve etiket: success <code>status-ok</code>, warning
          <code>status-watch</code>, critical <code>status-critical</code>, info
          <code>accent</code>; cümle <code>text-primary</code>
        </p>
        <p class="nf-note">
          <b>Eylem</b><code>[naifAlertActions]</code> sağda; <code>dismissible</code> × en sonda.
          560 px'ten darda eylem cümlenin altına, sona iner; × ilk satırda kalır
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="status"</code>, kritikte <code>role="alert"</code>;
          <code>live</code> kapalıysa <code>role="group"</code>
        </p>
        <p class="nf-note">
          <b>Ritim</b>beş parça sırayla kardeşken araları kendiliğinden: breadcrumb altı 18,
          sekmeler üstü 22, şerit üstü 24, uyarı üstü 20
        </p>
        <p class="nf-note">
          <b>Etiket</b>istenmedikçe yok; UIStruct'ın uyarısının etiketi yoktu, “Bu nesne okunamadı”
          bir advisory değildir. Etiketsiz uyarı ve kritik türünü kulağa önce söyler: “Warning”,
          “Critical”
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §6, §17; UIStruct <code>strct-alert</code></p>
      </div>

      <app-demo
        letter="A"
        heading="İzlenecek"
        description="Storage QoS ilkesi atanmamış: dört birim de sınırsız IOPS çekebilir. Henüz bir şey bozulmadı ama bir bakış istiyor; eylem ilkeyi atamaya götürür."
      >
        <ng-template>
          <naif-alert status="warning" label="Advisory">
            No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
            <span naifAlertActions>
              <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
                Assign policy
              </button>
            </span>
          </naif-alert>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kritik ve eylemsiz"
        description="Zaten bozuk olan bir şey kırmızı ve kendi işaretiyle söylenir. Eylemi olmayan uyarı yalnız cümledir; ardışık uyarılar çizgileriyle üst üste dizilir."
      >
        <ng-template>
          <naif-alert status="critical" label="Advisory">
            The quorum witness is unreachable since 14:20 — losing one more node stops
            DC2.TnD.CL.01.
            <span naifAlertActions>
              <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
                Open witness
              </button>
            </span>
          </naif-alert>
          <naif-alert status="warning" label="Advisory"
            >Two CSVs are owned by the same node, HV-DC2-N03.</naif-alert
          >
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Bilgi, başarı ve kapatılan"
        description="Bilgi etiketsizdir, işareti mavidir; biten iş yeşil işaretle söylenir. Kendi işaretini taşıyan uyarı türünün işaretini bırakır (kilitli bir ayar). Kapatılabilen uyarının × düğmesi closed der; sayfa onu kaldırır."
      >
        <ng-template>
          <naif-alert>Storage rescans run every 6 hours; the next one starts at 18:00.</naif-alert>
          <naif-alert status="info" icon="lock">
            VLAN 120 is managed by the network policy and cannot be edited here.
          </naif-alert>
          @if (shown()) {
            <naif-alert status="success" dismissible (closed)="shown.set(false)">
              Backup policy applied to all 12 VMs of DC2.TnD.CL.01.
            </naif-alert>
          } @else {
            <p class="again">
              <button naif-button variant="flat" (click)="shown.set(true)">Show again</button>
            </p>
          }
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Bir nesne sayfasının başı"
        description="Beş parça birlikte, referanstaki gibi: breadcrumb, nesne başlığı, sekmeler, stat strip, advisory. Hepsi zeminin üstünde, yalnız çizgilerle; kâğıda çıkan bir şey yok. Aralarındaki boşluğu sıraları verir; genişliği sayfanın sütunu."
      >
        <ng-template>
          <div class="head">
            <naif-breadcrumb [items]="trail" aria-label="Breadcrumb, DC2.TnD.VG.01" />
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
                [naifDropdownTrigger]="more"
              ></button>
            </naif-page-header>
            <naif-tabs aria-label="Volume group sections" [items]="sections" [(activeId)]="open" />
            <naif-stat-strip aria-label="Volume group summary">
              <div
                naif-stat
                label="Volumes"
                value="4 of 4 ready"
                status="success"
                description="all online"
              ></div>
              <div
                naif-stat
                label="Used"
                [value]="1.1"
                unit="%"
                description="276 GB of 24.0 TB"
              ></div>
              <div
                naif-stat
                label="Free"
                [value]="23.7"
                unit="TB"
                description="18.9 TB until the 80% limit"
              ></div>
              <div
                naif-stat
                label="Fullest"
                [value]="2.4"
                unit="%"
                description="DC2.CSV.Prd.Int.T01.L001"
                descriptionMono
              ></div>
              <div
                naif-stat
                label="Spread"
                [value]="2"
                unit="pts"
                [format]="oneDecimal"
                description="fullest − emptiest"
              ></div>
              <div
                naif-stat
                label="Storage QoS"
                value="None"
                status="warning"
                description="no policy assigned"
              ></div>
            </naif-stat-strip>
            <naif-alert status="warning" label="Advisory">
              No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
              <span naifAlertActions>
                <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
                  Assign policy
                </button>
              </span>
            </naif-alert>
          </div>
          <naif-dropdown #more title="Volume group · DC2.TnD.VG.01">
            <button naifDropdownItem icon="download">Export inventory</button>
            <button naifDropdownItem icon="pencil">Rename…</button>
            <naif-dropdown-divider />
            <button naifDropdownItem icon="trash" critical>Remove volume group…</button>
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Dar"
        description="560 px'ten dar bir yerde (burada 360 px) işaret, etiket ve × ilk satırda kalır; cümle altında sarar, eylem onun altına, sona iner. Etiketsiz uyarıda cümle işaretle × arasındadır. İşaret ve ×, cümlenin ortasında değil, ilk satırının hizasında durur."
      >
        <ng-template>
          <div class="narrow">
            <naif-alert status="warning" label="Advisory" dismissible>
              No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
              <span naifAlertActions>
                <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
                  Assign policy
                </button>
              </span>
            </naif-alert>
            <naif-alert dismissible>
              Storage rescans run every 6 hours; the next one starts at 18:00.
            </naif-alert>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifAlert"
        [rows]="[
          ['status', 'info | success | warning | critical', 'info', 'Türün rengi ve işareti'],
          ['icon', 'string | null', 'null', 'Türün işaretinin yerine bir ikon adı'],
          ['dismissible', 'boolean', 'false', 'Sonda ×; basınca closed'],
          ['live', 'boolean', 'true', 'Kendi canlı bölgesi; false iken role=group'],
          ['closeLabel', 'string', 'Dismiss', '× düğmesinin adı'],
          [
            'label',
            'string | null',
            'null',
            'LABEL, türün renginde; null ya da boş iken hiçbir türde yok',
          ],
          ['(closed)', 'void', '—', '× basıldı; sayfa uyarıyı kaldırır'],
          ['<ng-content>', 'içerik', '—', 'Cümle: ne oldu, neyi etkiliyor'],
          ['[naifAlertActions]', 'içerik', '—', 'Sağdaki sessiz eylemler'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .head {
        max-width: 1360px;
      }
      .again {
        margin: 8px 0 0;
      }
      .narrow {
        max-inline-size: 360px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class AdvisorySection {
  protected readonly trail = VG_TRAIL;
  protected readonly sections = VG_SECTIONS;
  protected readonly open = signal<string | null>('overview');
  protected readonly oneDecimal = ONE_DECIMAL;
  protected readonly shown = signal(true);
}
