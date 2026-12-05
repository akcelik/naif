import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifAdvisory,
  NaifBreadcrumb,
  NaifButton,
  NaifMenu,
  NaifMenuDivider,
  NaifMenuItem,
  NaifMenuTrigger,
  NaifPageHeader,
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

/** §10's advisory — and, to close the chapter, the five parts of an object page together. */
@Component({
  selector: 'app-advisory-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifAdvisory,
    NaifBreadcrumb,
    NaifButton,
    NaifMenu,
    NaifMenuDivider,
    NaifMenuItem,
    NaifMenuTrigger,
    NaifPageHeader,
    NaifStat,
    NaifStatStrip,
    NaifBadge,
    NaifTabs,
  ],
  template: `
    <section class="component" id="advisory" aria-labelledby="advisory-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Advisory</div>
      <h2 id="advisory-h" class="component__title">Advisory</h2>
      <p class="component__lead">
        Sayfanın kendi uyarısı: bir şey normalin dışında ve bir bakış istiyor. Zeminin üstünde tek
        bir satırdır, altında bir çizgi: üçgen, ADVISORY etiketi, ne olduğunu ve neyi etkilediğini
        söyleyen bir cümle, sağda sessiz bir eylem. Alarm değildir; alarmlar görev çubuğuna gider,
        uyarı sayfada durur. Rengi durumun rengidir: izlenecek bir şey kehribar, zaten bozuk olan
        kırmızı. Nötr ya da mavi bir uyarı yoktur; uyarı ancak bir şey normalin dışındayken vardır
        ve mavi yalnız etkileşimin rengidir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>dikey iç boşluk 8; ikon 16; aralık 8 · 14; altta <code>line-rule</code>
        </p>
        <p class="nf-note">
          <b>Renk</b>ikon ve etiket <code>status-watch</code>, kritikte
          <code>status-critical</code>; cümle <code>text-primary</code>
        </p>
        <p class="nf-note"><b>Eylem</b>flat buton, sağda; dar sayfada cümlenin altına iner</p>
        <p class="nf-note"><b>Erişim</b><code>role="note"</code>; canlı bölge değildir</p>
        <p class="nf-note">
          <b>Ritim</b>beş parça sırayla kardeşken araları kendiliğinden: breadcrumb altı 18,
          sekmeler üstü 22, şerit üstü 24, uyarı üstü 20
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §6, §17</p>
      </div>

      <app-demo
        letter="A"
        heading="İzlenecek"
        description="Storage QoS ilkesi atanmamış: dört birim de sınırsız IOPS çekebilir. Henüz bir şey bozulmadı ama bir bakış istiyor; eylem ilkeyi atamaya götürür."
      >
        <ng-template>
          <naif-advisory>
            No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
            <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
              Assign policy
            </button>
          </naif-advisory>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kritik ve eylemsiz"
        description="Zaten bozuk olan bir şey kırmızı ve kendi işaretiyle söylenir. Eylemi olmayan uyarı yalnız cümledir; ardışık uyarılar çizgileriyle üst üste dizilir."
      >
        <ng-template>
          <naif-advisory tone="critical">
            The quorum witness is unreachable since 14:20 — losing one more node stops
            DC2.TnD.CL.01.
            <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
              Open witness
            </button>
          </naif-advisory>
          <naif-advisory>Two CSVs are owned by the same node, HV-DC2-N03.</naif-advisory>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Bir nesne sayfasının başı"
        description="Beş parça birlikte, referanstaki gibi: breadcrumb, nesne başlığı, sekmeler, stat strip, advisory. Hepsi zeminin üstünde, yalnız çizgilerle; kâğıda çıkan bir şey yok. Aralarındaki boşluğu sıraları verir; genişliği sayfanın sütunu."
      >
        <ng-template>
          <div class="head">
            <naif-breadcrumb [items]="trail" aria-label="Breadcrumb, DC2.TnD.VG.01" />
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
                [naifMenuTrigger]="more"
              ></button>
            </naif-page-header>
            <naif-tabs aria-label="Volume group sections" [tabs]="sections" [(activeId)]="open" />
            <naif-stat-strip aria-label="Volume group summary">
              <div
                naif-stat
                label="Volumes"
                value="4 of 4 ready"
                tone="success"
                sub="all online"
              ></div>
              <div naif-stat label="Used" [value]="1.1" unit="%" sub="276 GB of 24.0 TB"></div>
              <div
                naif-stat
                label="Free"
                [value]="23.7"
                unit="TB"
                sub="18.9 TB until the 80% limit"
              ></div>
              <div
                naif-stat
                label="Fullest"
                [value]="2.4"
                unit="%"
                sub="DC2.CSV.Prd.Int.T01.L001"
                subMono
              ></div>
              <div
                naif-stat
                label="Spread"
                [value]="2"
                unit="pts"
                [format]="oneDecimal"
                sub="fullest − emptiest"
              ></div>
              <div
                naif-stat
                label="Storage QoS"
                value="None"
                tone="warning"
                sub="no policy assigned"
              ></div>
            </naif-stat-strip>
            <naif-advisory>
              No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
              <button naif-button variant="flat" icon="arrow-r" iconPosition="end">
                Assign policy
              </button>
            </naif-advisory>
          </div>
          <naif-menu #more context="Volume group · DC2.TnD.VG.01">
            <button naif-menu-item icon="download">Export inventory</button>
            <button naif-menu-item icon="pencil">Rename…</button>
            <naif-menu-divider />
            <button naif-menu-item icon="trash" danger>Remove volume group…</button>
          </naif-menu>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifAdvisory"
        [rows]="[
          ['tone', 'watch | critical', 'watch', 'Durumun rengi ve işareti'],
          ['label', 'string', 'Advisory', 'LABEL; varsayılan söz lang=en taşır'],
          ['<ng-content>', 'içerik', '—', 'Cümle: ne oldu, neyi etkiliyor'],
          ['[naif-button] · [naifAdvisoryAction]', 'içerik', '—', 'Sağdaki sessiz eylem'],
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
}
