import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifList,
  NaifListItemDescription,
  NaifListItem,
  NaifListItemMeta,
  NaifProgress,
  NaifSheet,
  NaifBadge,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-43: work under way — how much of it is done. */
@Component({
  selector: 'app-progress-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifList,
    NaifListItemDescription,
    NaifListItem,
    NaifListItemMeta,
    NaifProgress,
    NaifSheet,
    NaifBadge,
  ],
  template: `
    <section class="component" id="progress" aria-labelledby="progress-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Progress</div>
      <h2 id="progress-h" class="component__title">İlerleme</h2>
      <p class="component__lead">
        Süren bir işin ne kadarının bittiği: bir yükleme, bir kopya, bir geri yükleme. Meter bir
        şeyin nerede durduğunu ölçer; ilerleme ise yürür ve iş bitince gider, nasıl bittiğini bir
        söz söyler. Çizgisi meter'ınkidir ama çini mavisindedir, elde süren işin rengi: toast'ta,
        görev çubuğunda ve meşgul butonda olduğu gibi. Pay bilinmiyorsa yükleme çizgisinin
        hareketiyle kayar. Hiçbir zaman yeşile dönmez; renk bir durumdur, bitmek bir durum değil,
        bir sonuçtur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Çizgi</b>2 px; iz sheet'te <code>line-divider</code>, zeminde <code>line-rule</code>;
          dolgu <code>accent</code>, en az 2 px
        </p>
        <p class="nf-note">
          <b>Baş</b>ad 12.5 <code>text-tertiary</code> solda; sağda söz
          <code>text-secondary</code> ve pay 600, % ayrı ve sessiz; çizgiden 7 px yukarıda
        </p>
        <p class="nf-note">
          <b>Açıklama</b>12.5 <code>text-tertiary</code>, çizginin 7 px altında; durum verilirse
          onun renginde
        </p>
        <p class="nf-note">
          <b>Eşik</b>eşiği geçen dolgu <code>status-watch</code> ya da <code>status-critical</code>;
          eşitlik geçmek değildir (K-20); altında sessiz
        </p>
        <p class="nf-note">
          <b>Parça ve işaret</b>parçalar 1 px arayla yan yana; işaret izi kesen 1 × 10 px çentik
        </p>
        <p class="nf-note">
          <b>Bilinmeyen</b>yükleme çizgisi: genişliğin üçte biri, 1.2 s doğrusal; azaltılmış
          harekette tam genişlikte, %40
        </p>
        <p class="nf-note"><b>Satırda</b>56 px çizgi, 10 px sonra pay; ad söylenir, gösterilmez</p>
        <p class="nf-note">
          <b>Okunmamış</b>pay <code>null</code> ise iz 1 px kesik <code>text-tertiary</code> çizgiye
          döner, eski verinin dili; yüzde sıfır gibi görünmez, Not read söylenir
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>progressbar</code>; pay, sözü, parçaları ve işaretleri birlikte
          söylenir, açıklama tanımlar; ilerlerken duyurulmaz (§18)
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §17, §18, §19; K-43</p>
      </div>

      <app-demo
        letter="A"
        heading="Pay belli"
        description="Ad solda, pay sağda; payın yanında başka sözlerle ne kadar olduğu, altında şimdi ne yapıldığı ve ne kadar kaldığı. Çok küçük bir pay bile en az 2 px çizilir."
      >
        <ng-template>
          <naif-sheet class="box" title="Update bundle">
            <div class="pad bars">
              <naif-progress
                label="Uploading"
                [value]="30"
                visibleLabel
                showValue
                valueText="1.2 GB of 4.0 GB"
                description="About 2 minutes left"
              />
              <naif-progress label="Verifying the signature" [value]="0.4" visibleLabel showValue />
            </div>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Pay bilinmiyor; zeminde ve sheet'te"
        description="Ne kadar kaldığı bilinmeyen iş yükleme çizgisinin hareketiyle kayar, sayı söylemez; elde bir söz varsa onu söyler. İz tonu yüzeyden gelir: sayfa zemininde line-rule, sheet'te line-divider."
      >
        <ng-template>
          <div class="pair">
            <div class="ground">
              <naif-progress
                label="Collecting the bundle"
                indeterminate
                visibleLabel
                showValue
                valueText="3 of 5 nodes"
                description="Logs and the event journal, from every node"
                surface="ground"
              />
            </div>
            <div class="plain-sheet pad">
              <naif-progress
                label="Rescanning CSVs"
                indeterminate
                visibleLabel
                description="DC2.TnD.CL.01"
              />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Satırda, ve bitince"
        description="Bir listenin ya da tablonun satırında 56 px'lik çizgi ve ardından pay; adı ekran okuyucuya söylenir. İş bitince çizgi gider, yerine sonucun sözü gelir: Done ya da Failed, durum noktasıyla."
      >
        <ng-template>
          <naif-sheet class="box" title="Restores">
            <ul naif-list>
              @for (r of restores; track r[0]) {
                <li naif-list-item mono>
                  {{ r[0] }}
                  <span naifListItemDescription>{{ r[1] }}</span>
                  @switch (r[2]) {
                    @case ('done') {
                      <naif-badge naifListItemMeta status="success">Done</naif-badge>
                    }
                    @case ('failed') {
                      <naif-badge naifListItemMeta status="critical"
                        >Failed · stopped at 61%</naif-badge
                      >
                    }
                    @case ('running') {
                      <naif-progress
                        naifListItemMeta
                        inline
                        indeterminate
                        [label]="'Restore of ' + r[0]"
                      />
                    }
                    @default {
                      <naif-progress
                        naifListItemMeta
                        inline
                        [label]="'Restore of ' + r[0]"
                        [value]="+r[2]"
                      />
                    }
                  }
                </li>
              }
            </ul>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Bir bütünün payı: eşik, parça, işaret"
        description="Bir hacmin doluluğu, bir kota. Eşikler dolguyu değerine göre boyar: uyarıyı geçen amber, kritiği geçen kırmızı, altında sessiz. Parçalar yan yana yığılır (kullanılan, gelecek); işaret izi keser: dengeleyicinin devreye girdiği yer. Pay hiç okunmadıysa dolgu yok, iz kesik çizgidir, yerinde Not read."
      >
        <ng-template>
          <naif-sheet class="box" heading="DC2.TnD.VG.01">
            <div class="pad bars">
              @for (v of volumes; track v.name) {
                <naif-progress
                  [label]="v.name"
                  [value]="v.used"
                  visibleLabel
                  showValue
                  [thresholds]="{ warning: 70, critical: 90 }"
                  [description]="v.note"
                />
              }
              <naif-progress
                label="After the migration"
                visibleLabel
                showValue
                valueText="83% planned"
                [segments]="[
                  { value: 61, status: 'neutral', label: 'Used' },
                  { value: 22, status: 'accent', label: 'Arriving' },
                ]"
                [markers]="[{ value: 80, label: 'balancer acts' }]"
                description="Used 61% · arriving 22% · the balancer acts at 80%"
              />
              <naif-progress label="Memory" [value]="null" visibleLabel showValue />
              <naif-progress
                label="Thin pool"
                [value]="48"
                visibleLabel
                showValue
                valuePosition="end"
                description="The value after the line, in the room of 100%"
              />
            </div>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifProgress"
        [rows]="[
          [
            'label · ariaLabel',
            'string',
            '— · —',
            'Yapılan iş; progressbar’ın adı (ariaLabel önce)',
          ],
          ['value', 'number (0–100) | null', '0', 'Biten pay; null: hiç okunmadı, Not read'],
          ['visibleLabel · showValue', 'boolean', 'false', 'Adı üstte solda; payı sağda gösterir'],
          ['valuePosition', 'top | end', 'top', 'Pay üstte ya da çizginin ardında'],
          [
            'valueText · unreadText',
            'string',
            '—',
            'Payın başka sözlerle; okunmamışın sözü, boş dize: söz yok',
          ],
          ['indeterminate', 'boolean', 'false', 'Pay bilinmiyor: yükleme çizgisi kayar'],
          ['status', 'NaifProgressStatus', 'accent', 'Dolgunun rengi; neutral sessiz'],
          ['thresholds', 'NaifThresholds', '—', 'Geçilen eşiğin rengi; altında sessiz'],
          [
            'segments · markers',
            'NaifProgressSegment[] · NaifProgressMarker[]',
            '—',
            'Yığılı dolgular; izi kesen çentikler',
          ],
          [
            'description · descriptionStatus',
            'string · NaifProgressStatus',
            '— · —',
            'Altta sessiz satır; durumu verilirse renkli',
          ],
          ['inline', 'boolean', 'false', 'Satır için: 56 px çizgi ve pay; ad gösterilmez'],
          ['surface', 'sheet | ground', 'sheet', 'İz tonunu seçer'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .box {
        max-width: 560px;
      }
      .pad {
        padding: 16px 18px;
      }
      .bars {
        display: grid;
        gap: 20px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: center;
      }
      .ground {
        padding: 16px 0;
      }
      .plain-sheet {
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 720px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class ProgressSection {
  protected readonly volumes = [
    { name: 'DC2.CSV.Prd.Int.T01.L001', used: 42, note: '4.1 TB of 9.8 TB' },
    { name: 'DC2.CSV.Prd.Int.T01.L002', used: 76, note: 'Past the 70% guardrail' },
    { name: 'DC2.CSV.Prd.Int.T01.L003', used: 93, note: 'Past 90%: new VMs go elsewhere' },
  ];
  protected readonly restores = [
    ['SQL-PRD-01', 'from Nov 30, 02:00', '64'],
    ['MQ-PRD-01', 'from Nov 30, 02:00 · reading the catalogue', 'running'],
    ['JUMP-ADM-02', 'from Nov 29, 02:00', 'done'],
    ['FS-PRD-03', 'from Nov 29, 02:00', 'failed'],
  ];
}
