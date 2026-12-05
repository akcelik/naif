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
        <p class="nf-note"><b>Not</b>12.5 <code>text-tertiary</code>, çizginin 7 px altında</p>
        <p class="nf-note">
          <b>Bilinmeyen</b>yükleme çizgisi: genişliğin üçte biri, 1.2 s doğrusal; azaltılmış
          harekette tam genişlikte, %40
        </p>
        <p class="nf-note"><b>Satırda</b>56 px çizgi, 10 px sonra pay; ad söylenir, gösterilmez</p>
        <p class="nf-note">
          <b>Erişim</b><code>progressbar</code>; pay ve sözü birlikte söylenir, not tanımlar;
          ilerlerken duyurulmaz (§18)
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
                valueText="1.2 GB of 4.0 GB"
                note="About 2 minutes left"
              />
              <naif-progress label="Verifying the signature" [value]="0.4" />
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
                valueText="3 of 5 nodes"
                note="Logs and the event journal, from every node"
                surface="ground"
              />
            </div>
            <div class="plain-sheet pad">
              <naif-progress label="Rescanning CSVs" note="DC2.TnD.CL.01" />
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
                      <naif-progress naifListItemMeta inline [label]="'Restore of ' + r[0]" />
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

      <app-api-table
        of="NaifProgress"
        [rows]="[
          ['label', 'string', 'zorunlu', 'Yapılan iş; progressbar’ın adı, üstte solda'],
          ['value', 'number (0–100) | null', 'null', 'Biten pay; null: bilinmiyor, kayar'],
          ['valueText', 'string', '—', 'Payın başka sözlerle: 1.2 GB of 4.0 GB; söylenir'],
          ['note', 'string', '—', 'Altta sessiz satır: süren adım, kalan süre'],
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
        border: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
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
  protected readonly restores = [
    ['SQL-PRD-01', 'from Nov 30, 02:00', '64'],
    ['MQ-PRD-01', 'from Nov 30, 02:00 · reading the catalogue', 'running'],
    ['JUMP-ADM-02', 'from Nov 29, 02:00', 'done'],
    ['FS-PRD-03', 'from Nov 29, 02:00', 'failed'],
  ];
}
