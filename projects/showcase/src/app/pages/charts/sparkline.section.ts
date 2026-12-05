import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifSparkline } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const CPU = [31, 34, 38, 36, 44, 52, 49, 58, 74, 66, 61, 59, 62];
const IOPS = [1200, 1350, 1280, 1900, 2400, 2210, 1980, 2050, 2600, 3100, 2870, 2500];

/** Decision K-56: a small trend line, in a sentence or a cell (spec §9). */
@Component({
  selector: 'app-sparkline-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifSparkline],
  template: `
    <section class="component" id="sparkline" aria-labelledby="sparkline-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Sparkline</div>
      <h2 id="sparkline-h" class="component__title">Kıvılcım çizgisi</h2>
      <p class="component__lead">
        Bir değerin son gidişi, bir cümlenin ya da bir hücrenin içinde: ekseni, ızgarası, adı yok;
        bunları yanındaki söz taşır. Çizgi mürekkeptir ve her boyda 1.25 px kalır. Renk ancak bir
        durumla girer; eşik kesik bir çizgi, olay ince kırmızı bir işarettir. Veri yoksa çizgi
        kesilir, ara değer uydurulmaz; eski veri gri ve kesiktir, hiçbir zaman sağlıklı görünmez.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>240 × 40 çizim, verilen boya gerilir</p>
        <p class="nf-note">
          <b>Çizgi</b>1.25 px <code>text-primary</code>; durumla <code>status-watch</code> ya da
          <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Eşik</b>1 px <code>line-dashed</code>, 2 3 kesik; olay 1 px
          <code>status-critical</code>
        </p>
        <p class="nf-note"><b>Alan</b><code>line-divider</code> tonu, saydamlık yok</p>
        <p class="nf-note"><b>Eski</b><code>text-tertiary</code>, 2 3 kesik</p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code>; ad, son, en düşük ve en yüksek değer birimin
          sözleriyle
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §20; UIStruct sparkline; K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Hücrede ve cümlede"
        description="Bir host satırında son 12 saatin CPU'su, 70% eşiğiyle; IOPS alanıyla. Bir cümlenin içinde satır yüksekliğine iner."
      >
        <ng-template>
          <div class="rows">
            <div class="row">
              <span class="name">HV-DC2-N03</span>
              <naif-sparkline
                [data]="cpu"
                unit="percent"
                [min]="0"
                [max]="100"
                [threshold]="70"
                ariaLabel="CPU of HV-DC2-N03"
                [width]="160"
                [height]="28"
              />
              <span class="value">62<span class="unit">%</span></span>
            </div>
            <div class="row">
              <span class="name">DC2.CSV.Prd.T01.L001</span>
              <naif-sparkline [data]="iops" area ariaLabel="IOPS" [width]="160" [height]="28" />
              <span class="value">2,500<span class="unit"> IOPS</span></span>
            </div>
          </div>
          <p class="sentence">
            Memory on HV-DC2-N05 has climbed all morning
            <naif-sparkline
              [data]="cpu"
              unit="percent"
              ariaLabel="Memory of HV-DC2-N05"
              [width]="64"
              [height]="14"
            />
            and is now at 62%.
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kıvılcım çizgisinin durumları"
        description="Eşiği geçmiş (warning), kritik ve olaylı, boşluklu, eski ve verisiz. Renk yalnız durumla girer; boşlukta çizgi kesilir; eski veri gri ve kesiktir."
      >
        <ng-template>
          <div class="grid">
            <figure class="cell">
              <naif-sparkline
                [data]="cpu"
                status="warning"
                unit="percent"
                ariaLabel="CPU, warning"
              />
              <figcaption lang="en">warning</figcaption>
            </figure>
            <figure class="cell">
              <naif-sparkline
                [data]="cpu"
                status="critical"
                [events]="[8]"
                unit="percent"
                ariaLabel="CPU, critical, one event"
              />
              <figcaption lang="en">critical · event</figcaption>
            </figure>
            <figure class="cell">
              <naif-sparkline [data]="gaps" unit="percent" ariaLabel="CPU with gaps" />
              <figcaption lang="en">gaps</figcaption>
            </figure>
            <figure class="cell">
              <naif-sparkline [data]="cpu" stale unit="percent" ariaLabel="CPU, stale" />
              <figcaption lang="en">stale</figcaption>
            </figure>
            <figure class="cell">
              <naif-sparkline [data]="[]" ariaLabel="CPU" />
              <figcaption lang="en">no data</figcaption>
            </figure>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSparkline"
        [rows]="[
          ['data', '(number | null)[]', 'zorunlu', 'Değerler, eskiden yeniye; null bir boşluktur'],
          [
            'status',
            'accent | success | warning | critical | null',
            'null',
            'Çizginin rengi; yoksa mürekkep',
          ],
          ['area', 'boolean', 'false', 'Çizginin altına line-divider tonu'],
          [
            'width · height',
            'number',
            '240 · 40',
            'Boy, px; çizim gerilir, çizgi kalınlığı değişmez',
          ],
          ['unit', 'percent | bytes | rate | count | duration', 'count', 'Değerlerin sözü'],
          ['min · max', 'number | null', 'null', 'Ölçeğin uçları; yoksa verinin ve eşiğin'],
          ['threshold', 'number | null', 'null', 'Kesik eşik çizgisi (politika verisi)'],
          ['events', 'number[]', '[]', 'İşaretlenecek anlar, data’nın sırası olarak'],
          ['stale', 'boolean', 'false', 'Eski veri: gri, kesik; özet bunu söyler'],
          ['ariaLabel', 'string', '—', 'Özetin başındaki ad'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .rows {
        display: grid;
        max-width: 480px;
        border-block: 1px solid var(--nf-line-rule);
      }
      .row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(72px, auto);
        align-items: center;
        gap: 16px;
        min-height: 40px;
      }
      .row + .row {
        border-block-start: 1px solid var(--nf-line-rule);
      }
      .name {
        overflow: hidden;
        font: var(--nf-type-mono);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .value {
        font-weight: 600;
        text-align: end;
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .sentence {
        max-width: 56ch;
        margin: 20px 0 0;
        color: var(--nf-text-secondary);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
        gap: 24px;
      }
      .cell {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        margin: 0;
      }
      .cell naif-sparkline {
        max-width: 100%;
      }
      figcaption {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 480px) {
        .row {
          grid-template-columns: minmax(0, 1fr) minmax(72px, auto);
        }
        .row naif-sparkline {
          grid-column: 1 / -1;
          grid-row: 2;
        }
      }
    `,
  ],
})
export class SparklineSection {
  protected readonly cpu = CPU;
  protected readonly iops = IOPS;
  protected readonly gaps = [31, 34, null, null, 44, 52, 49, null, 74, 66, 61, 59, 62];
}
