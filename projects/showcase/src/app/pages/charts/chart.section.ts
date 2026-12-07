import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifChart, NaifChartAnnotation, NaifChartSeries, NaifChartThreshold } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A repeatable wobble in 0..1, so the book looks the same each time. */
function wobble(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
/** Office hours: 0 at night, 1 at half past noon. */
const office = (h: number) => Math.max(0, Math.sin(((h - 7) / 11) * Math.PI));
const round = (v: number) => Math.round(v * 10) / 10;
/** The book speaks English: its numbers are written as in en-US. */
const WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const TENTH = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
const DAYS = ['Nov 21', 'Nov 22', 'Nov 23', 'Nov 24', 'Nov 25', 'Nov 26', 'Nov 27'].concat([
  'Nov 28',
  'Nov 29',
  'Nov 30',
  'Dec 1',
  'Dec 2',
  'Dec 3',
  'Dec 4',
]);

/** One host's CPU by the hour: office hours and a backup at 02:00, over the guardrail at 14:00. */
const CPU = HOURS.map((_, h) =>
  round(24 + 46 * office(h) + (h === 2 ? 30 : 0) + (wobble(h, 4) - 0.5) * 8 + (h === 14 ? 9 : 0)),
);

/** Three nodes' memory by the hour; N01 with its hour's lowest and highest reading. */
function nodes(): NaifChartSeries[] {
  return ['HV-DC2-N01', 'HV-DC2-N02', 'HV-DC2-N03'].map((label, k) => {
    const data = HOURS.map((_, h) =>
      round(48 + k * 7 + 14 * office(h) + (wobble(h, 10 + k) - 0.5) * 4),
    );
    return k === 0
      ? {
          label,
          data,
          lower: data.map((v, h) => round(v - 2 - wobble(h, 20) * 4)),
          upper: data.map((v, h) => round(v + 2 + wobble(h, 21) * 5)),
        }
      : { label, data };
  });
}

/** CPU by tier, stacked: Gold, Silver, Bronze. */
function tiers(): NaifChartSeries[] {
  return ['Gold', 'Silver', 'Bronze'].map((label, k) => ({
    label,
    data: HOURS.map((_, h) => round((12 - k * 3) * (0.35 + office(h)) + wobble(h, 30 + k) * 3)),
  }));
}

/** Read latency in ms over two hours, a minute a point: calm, then a storm of three decades. */
const LATENCY = Array.from({ length: 121 }, (_, i) =>
  round(
    i >= 64 && i < 72
      ? 180 + wobble(i, 40) * 420
      : i >= 72 && i < 80
        ? 22 + wobble(i, 41) * 30
        : 1.4 + wobble(i, 42) * 2.2,
  ),
);
const MINUTES = Array.from({ length: 121 }, (_, i) => {
  const m = 14 * 60 + i;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

/** Writes in MB/s over the same two hours, a minute a point: a backup copies for twenty minutes. */
const WRITES = Array.from({ length: 121 }, (_, i) =>
  Math.round(
    40 +
      Math.sin(i / 9) * 12 +
      wobble(i, 60) * 14 +
      (i >= 38 && i < 58 ? 150 + wobble(i, 61) * 40 : 0),
  ),
);

/** Live: the last 60 seconds of a volume's IOPS, one a second; the newest is "now". */
const IOPS = Array.from({ length: 60 }, (_, i) =>
  Math.round(2400 + Math.sin(i / 6) * 500 + wobble(i, 50) * 400 + (i > 44 && i < 50 ? 2600 : 0)),
);

/** Uneven sampling: an agent that reports when it can. */
const UNEVEN_AT = [0, 2, 3, 4, 9, 10, 11, 12, 13, 21, 22, 23].map((h) =>
  new Date(2026, 11, 2, h).getTime(),
);

/**
 * UIStruct's general chart (K-61): index-based lines, areas and bars in
 * Naif's line language (spec §20).
 */
@Component({
  selector: 'app-chart-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifChart],
  template: `
    <section class="component" id="chart" aria-labelledby="chart-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Chart</div>
      <h2 id="chart-h" class="component__title">Grafik</h2>
      <p class="component__lead">
        Sıralı değerlerin genel çizimi: bir dizinin noktaları, altlarında etiketleri; çizgi, alan ya
        da sütun. Zaman serisinin dilini konuşur ama zamanı kendisi örneklemez: veri ne geldiyse o
        çizilir. Seriler mürekkeptir, her ikincisi kesik; renk yalnız bir durumla girer. Eşik silik
        bir kesik çizgidir; onu geçen parça kesişme noktasından kesilip eşiğin rengini alır.
        Boşlukta çizgi kopar, ara değer uydurulmaz. Okuma ince bir çizgi ve Naif ipucunun
        mürekkebidir; klavyeyle de okunur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>yükseklik 160 px, etiket satırı altında 20 px; değer ekseni yazıya göre
          genişler
        </p>
        <p class="nf-note">
          <b>Seri</b>1.5 px; sırayla <code>text-primary</code>, <code>text-secondary</code>,
          <code>text-tertiary</code>, <code>line-control</code>; her ikincisi 4 3 kesik. Bir
          grafikte en fazla dört seri; beşinci birincinin mürekkebine döner, geliştirmede konsol
          bunu grafik başına bir kez söyler ve <code>naif-small-multiples</code>'ı gösterir.
          UIStruct'ın <code>--chart-N</code>'i N. serinin mürekkebidir (K-73)
        </p>
        <p class="nf-note">
          <b>Izgara</b>yalnız yatay, <code>line-divider</code>; taban <code>line-frame</code>
        </p>
        <p class="nf-note">
          <b>Eşik</b>1 px <code>text-tertiary</code>, 4 3 kesik; geçen parça
          <code>status-watch</code> ya da <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Alan · bant</b>alan, alt–üst bandı ve yığının her ikinci katmanı
          <code>line-divider</code>; düz, gradyan yok
        </p>
        <p class="nf-note">
          <b>Sütun</b>dilimin 60%’ı, <code>text-secondary</code>; eşiği geçen ucu durumun rengi
        </p>
        <p class="nf-note">
          <b>Okuma</b>1 px <code>text-primary</code> çizgi; ipucu tersine mürekkepte, değer ve farkı
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code> ve özet cümlesi; ← → Home End okur, Esc bırakır;
          okunan an <code>aria-live</code> ile söylenir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20; UIStruct chart; K-57, K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Tek seri, eksen ve eşik"
        description="Bir hostun gün boyu işlemcisi, saatte bir değer. 70%’lik eşiği geçen parça kesişme noktasından kesilir ve kehribar olur; çizginin geri kalanı mürekkeptir. Değer ekseni yazılıdır; işaretçi ya da ← → bir saati okur, ipucu bir önceki saate göre farkı da yazar."
      >
        <ng-template>
          <naif-chart
            ariaLabel="CPU of HV-DC2-N03"
            [data]="cpu"
            [labels]="hours"
            [xTicks]="8"
            yAxis
            [max]="100"
            [height]="200"
            [thresholds]="guardrail"
            [valueFormat]="percent"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Birkaç seri, anahtarı ve bandı"
        description="Üç düğümün belleği. Seriler adlarını kendi uçlarında taşıyamadığı için anahtar üstte durur; ikinci seri kesik çizilir. Birinci düğümün her saatteki en düşük ve en yüksek okuması bant zeminiyle çizilir; ipucu her seriyi ve bandın aralığını yazar."
      >
        <ng-template>
          <naif-chart
            ariaLabel="Memory of the DC2 nodes"
            legend
            yAxis
            [series]="nodes"
            [labels]="hours"
            [xTicks]="8"
            [max]="100"
            [height]="200"
            [valueFormat]="percent"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Sütunlar ve yığılı alan"
        description="Solda iki haftanın günlük canlı taşımaları: 12’yi geçen günlerin sütun ucu kritik. Sağda katmanlara göre işlemci üst üste: her katman bir öncekinin üstünde durur, en üst çizgi toplamdır; ipucu toplamı da yazar."
      >
        <ng-template>
          <div class="pair">
            <naif-chart
              ariaLabel="Live migrations a day"
              type="bar"
              [data]="migrations"
              [labels]="days"
              [xTicks]="5"
              yAxis
              [height]="180"
              [thresholds]="busy"
            />
            <naif-chart
              ariaLabel="CPU by tier"
              type="area"
              stacked
              legend
              yAxis
              [series]="tiers"
              [labels]="hours"
              [xTicks]="6"
              [height]="180"
              [valueFormat]="percent"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Olaylar, log ekseni ve canlı akış"
        description="Okuma gecikmesi üç onluk kadar sıçradığında log ekseni sakin dakikaları da okunur bırakır; olaylar dizideki yerlerinde birer çizgi, sözleri üstte. Altta bir hacmin son 60 saniyesi, canlı (live): yeni değer geldikçe çizim yerinde yeniden çizilir, kaymaz; ipucu bir noktanın kaç saniye önce geldiğini yazar."
      >
        <ng-template>
          <div class="stack">
            <naif-chart
              ariaLabel="Read latency of DC2.CSV.Prd.T01.L001"
              scale="log"
              yAxis
              [yTicks]="4"
              [data]="latency"
              [labels]="minutes"
              [xTicks]="7"
              [height]="180"
              [annotations]="incidents"
              [valueFormat]="ms"
              [axisFormat]="ms"
            />
            <naif-chart
              ariaLabel="IOPS of DC2.CSV.Prd.T01.L001"
              live
              area
              curve="linear"
              [data]="iops"
              [height]="120"
              [interval]="1000"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Fırça ve yakınlaştırma"
        description="Çizimin üstünde sürükleyin: seçilen dilim soluk accent plakadır, iki ucu accent. Bırakınca grafik o dilime yakınlaşır; çift tık, Esc ya da Reset zoom geri alır. Seçilen dilim (brushChange) ile dışarı verilir."
      >
        <ng-template>
          <naif-chart
            ariaLabel="Writes to DC2.CSV.Prd.T01.L001, two hours"
            zoom
            yAxis
            [data]="writes"
            [labels]="minutes"
            [xTicks]="7"
            [height]="200"
            [valueFormat]="mbps"
            (brushChange)="picked.set($event)"
          />
          <p class="said" lang="en">
            brushChange:
            <code>{{ picked() ? '[' + picked()![0] + ', ' + picked()![1] + ']' : 'null' }}</code>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Durumlar"
        description="Odakta ve dışarıdan okunan an (activeIndex): içe dönük hâle, okuma çizgisi ve ipucu. Düzensiz örnek: times ile noktalar gerçek anlarına düşer. Boşluk: çizgi kopar, ipucu “no data” der. Veri yok: grafiğin yerinde, yüksekliğinde boş durum."
      >
        <ng-template>
          <div class="grid">
            <figure class="cell">
              <naif-chart
                data-naif-state="focus"
                ariaLabel="CPU of HV-DC2-N03"
                [data]="cpu"
                [labels]="hours"
                [xTicks]="4"
                [thresholds]="guardrail"
                [activeIndex]="14"
                [valueFormat]="percent"
              />
              <figcaption lang="en">focus · activeIndex</figcaption>
            </figure>
            <figure class="cell">
              <naif-chart
                ariaLabel="Agent reports"
                curve="step"
                [data]="uneven"
                [times]="unevenAt"
                [labels]="unevenLabels"
                [xTicks]="4"
              />
              <figcaption lang="en">times · step</figcaption>
            </figure>
            <figure class="cell">
              <naif-chart
                ariaLabel="CPU with gaps"
                [data]="gaps"
                [labels]="hours"
                [xTicks]="4"
                [activeIndex]="10"
                [valueFormat]="percent"
              />
              <figcaption lang="en">gap</figcaption>
            </figure>
            <figure class="cell">
              <naif-chart ariaLabel="CPU" [data]="[]" />
              <figcaption lang="en">no data</figcaption>
            </figure>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifChart"
        [rows]="[
          [
            'data',
            '(number | null)[]',
            '[]',
            'Tek serinin değerleri, sırayla; null bir boşluktur, çizgi kopar',
          ],
          [
            'series',
            'NaifChartSeries[] | null',
            'null',
            '{ data, label?, color?, status?, area?, curve?, dash?, lower?, upper? }; verilirse data yerine',
          ],
          ['type', 'line | area | bar', 'line', 'Çizgi, alanlı çizgi ya da sütun (tek seri)'],
          [
            'curve',
            'smooth | linear | step',
            'smooth',
            'step basamaklar; smooth da düz çizilir: örnekler arası eğri uydurulmaz',
          ],
          ['area', 'boolean', 'false', 'Çizginin altı line-divider tonunda, düz'],
          ['stacked', 'boolean', 'false', 'Seriler üst üste; en üst çizgi toplam'],
          [
            'status',
            'accent | success | warning | critical | null',
            'null',
            'Serilerin rengi; yoksa mürekkep',
          ],
          ['labels', 'string[]', '[]', 'Noktaların etiketleri, altta'],
          ['xTicks', 'number | null', 'null', 'Yaklaşık kaç etiket; yoksa hepsi'],
          ['xFormat', '(label, index) => string', '—', 'Etiketi yazar'],
          [
            'times',
            '(number | Date)[] | null',
            'null',
            'Noktaların anları: düzensiz örnek olduğu gibi',
          ],
          ['height', 'number', '160', 'Çizimin yüksekliği, px; etiket satırı altına eklenir'],
          [
            'min · max',
            'number | null',
            'null',
            'Değer ekseninin uçları; yoksa 0 ve yuvarlak bir tepe',
          ],
          ['scale', 'linear | log', 'linear', 'Log onlukları eşit aralıklı; yalnız pozitif değer'],
          [
            'yAxis · yTicks',
            'boolean · number',
            'false · 3',
            'Eksen yazısı; ızgara çizgisi sayısı',
          ],
          ['grid', 'boolean', 'true', 'Yatay ızgara'],
          ['axisFormat · valueFormat', '(v) => string', 'yerel sayı', 'Eksenin ve ipucunun sayısı'],
          [
            'thresholds',
            'NaifChartThreshold[]',
            '[]',
            '{ value, label?, status?, dashed? }: geçen parça status rengini alır (warning)',
          ],
          [
            'annotations',
            'NaifChartAnnotation[]',
            '[]',
            '{ index, label?, status?, dashed? }: dikey çizgi, sözü üstte ve ipucunda',
          ],
          ['legend', 'boolean', 'false', 'Adlı serilerin anahtarı, üstte (naif-legend)'],
          ['interactive', 'boolean', 'true', 'Okuma çizgisi ve ipucu; işaretçi ve klavye'],
          [
            '[activeIndex] · (hoverIndex)',
            'number | null',
            'null',
            'Dışarıdan okunan an; okunan an dışarı. Grafikler birbirini izler',
          ],
          ['brush · zoom', 'boolean', 'false', 'Sürükleyip dilim seçer; zoom oraya yakınlaşır'],
          ['(brushChange)', '[number, number] | null', '—', 'Seçilen dilimin ilk ve son dizini'],
          [
            'live · interval',
            'boolean · number (ms)',
            'false · 1000',
            'Akan veri: yerinde çizilir; ipucu kaç saniye önce geldiğini yazar',
          ],
          ['agoFormat', '(seconds) => string', '—', 'live’da “kaç saniye önce” sözü'],
          [
            'emptyText · gapText · resetLabel · nowLabel',
            'string',
            'İngilizce',
            'No data · no data · Reset zoom · now',
          ],
          ['ariaLabel', 'string', '—', 'Özetin başındaki ad'],
          [
            'summaryFormat',
            '(NaifChartSummaryInfo) => string',
            'üretilir',
            'role=img özet cümlesi',
          ],
          [
            'glow · dots · strokeWidth',
            'boolean · boolean · number',
            '—',
            'Alınır, çizilmez: parıltı, nokta ve kalın kalem yok (§2, §20)',
          ],
          [
            'toSVG() · toPNG(scale)',
            'string · Promise<string>',
            '—',
            'Çizim SVG metni ve PNG data URL’i olarak',
          ],
          ['resetZoom()', '—', '—', 'Yakınlaşmayı bırakır'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
        gap: 32px;
      }
      .stack {
        display: grid;
        gap: 32px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
        gap: 32px;
      }
      .cell {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        margin: 0;
      }
      figcaption {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .said {
        margin: 12px 0 0;
        color: var(--nf-text-secondary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ChartSection {
  protected readonly hours = HOURS;
  protected readonly days = DAYS;
  protected readonly minutes = MINUTES;
  protected readonly cpu = CPU;
  protected readonly nodes = nodes();
  protected readonly tiers = tiers();
  protected readonly latency = LATENCY;
  protected readonly writes = WRITES;
  protected readonly iops = IOPS;
  protected readonly migrations = [4, 6, 3, 9, 14, 7, 5, 2, 8, 11, 16, 6, 4, 7];
  protected readonly gaps = CPU.map((v, h) => (h >= 5 && h < 8 ? null : v));
  protected readonly unevenAt = UNEVEN_AT;
  protected readonly uneven = [3, 3, 4, 4, 6, 7, 7, 5, 5, 4, 3, 3];
  protected readonly unevenLabels = UNEVEN_AT.map(
    (t) => `${String(new Date(t).getHours()).padStart(2, '0')}:00`,
  );
  protected readonly guardrail: NaifChartThreshold[] = [{ value: 70, label: 'Guardrail 70%' }];
  protected readonly busy: NaifChartThreshold[] = [
    { value: 12, label: 'Busy', status: 'critical' },
  ];
  protected readonly incidents: NaifChartAnnotation[] = [
    { index: 30, label: 'Snapshot' },
    { index: 64, label: 'Path failover', status: 'critical' },
  ];
  protected readonly picked = signal<[number, number] | null>(null);
  protected readonly percent = (v: number) => `${WHOLE.format(v)}%`;
  protected readonly mbps = (v: number) => `${WHOLE.format(v)} MB/s`;
  protected readonly ms = (v: number) => `${(v < 10 ? TENTH : WHOLE).format(v)} ms`;
}
