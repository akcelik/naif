import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifBarItem, NaifBarRanking, NaifChartState } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** The reference's CSVs, filled to these percentages. */
const CSVS: NaifBarItem[] = [
  { name: 'DC1.CSV.Prd.T02.L001', value: 31 },
  { name: 'DC2.CSV.Prd.T01.L001', value: 61.4 },
  { name: 'DC2.CSV.Prd.Int.T01.L001', value: 2.4 },
  { name: 'DC1.CSV.TnD.T03.L001', value: 47.2 },
  { name: 'DC2.CSV.Prd.T01.L003', value: 83.1 },
  { name: 'DC1.CSV.Prd.T01.L002', value: 58 },
  { name: 'DC2.CSV.Prd.T02.L004', value: 39.6 },
];

/** Host memory of a degraded cluster: two past a critical limit. */
const HOSTS: NaifBarItem[] = [
  { name: 'HV-DC2-N01', value: 81.2 },
  { name: 'HV-DC2-N02', value: 92.7 },
  { name: 'HV-DC2-N03', value: 90.4 },
  { name: 'HV-DC2-N04', value: 77.9 },
];

/** §20's ranked bars: rows of HTML, one colour only past the limit. */
@Component({
  selector: 'app-bar-ranking-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifBarRanking, NaifChartState],
  template: `
    <section class="component" id="bar-ranking" aria-labelledby="bar-ranking-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Bar ranking</div>
      <h2 id="bar-ranking-h" class="component__title">Sıralı çubuk</h2>
      <p class="component__lead">
        Aynı türden nesneleri bir ölçüyle karşılaştırmak için: her satırda mono ad, ince bir çubuk
        ve sağa yaslı değer; en dolu en üstte. Çubuklar SVG değil HTML satırıdır, metin seçilebilir
        kalır. Sınır, bütün satırlardan geçen kesik bir çizgidir; yalnız onu geçen çubuk ve değeri
        renklenir, öbürleri mürekkep tonunda susar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>grid <code>minmax(0, 190px) 1fr 48px</code>, aralık 12, yükseklik 32; iç
          boşluk 0 16
        </p>
        <p class="nf-note">
          <b>Ad</b>mono 12.5 <code>text-primary</code>; kesilirse tamamı ipucunda
        </p>
        <p class="nf-note">
          <b>Çubuk</b>8 px; iz <code>line-divider</code>, dolgu <code>text-secondary</code>; sıfırın
          üstünde en az 2 px
        </p>
        <p class="nf-note">
          <b>Sınır</b>1 px kesik <code>text-tertiary</code>, bütün satırlardan geçer; bantta “limit
          80%”; aşan çubuk ve değeri <code>status-watch</code>, kritikte
          <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Değer</b>13/600, sağa yaslı, <code>tnum</code>; birim 400 <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Eski veri</b>çubuk kesik çerçeve, değer gri, bantta “Stale · as of”
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code> + özet; ↑ ↓ ← → Home End satırları okur, sırasıyla
          söylenir; View as table
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20, §9, §19</p>
      </div>

      <app-demo
        letter="A"
        heading="CSV doluluğu"
        description="Bütün kümelerin CSV'leri, değere göre sıralı; sınır %80. Yalnız DC2.CSV.Prd.T01.L003 sınırı geçer: çubuğu ve değeri kehribar. Gerçek: odaklanıp oklarla satırları okuyun; View as table aynı veriyi datagrid olarak açar."
      >
        <ng-template>
          <naif-bar-ranking
            class="half"
            title="CSV utilization"
            context="all clusters"
            noun="volumes"
            [items]="csvs"
            [limit]="80"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kritik sınır, odak ve okunan satır"
        description="Düğüm belleği kritik bir sınırla (%85): aşanlar kırmızı. Odak içe dönük hâledir; klavyenin üstünde durduğu satır hover tonunu alır."
      >
        <ng-template>
          <naif-bar-ranking
            class="half"
            data-naif-state="focus"
            title="Host memory"
            context="DC2.TnD.CL.01"
            noun="hosts"
            [items]="hosts"
            [limit]="85"
            limitStatus="critical"
            active="HV-DC2-N03"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Eski veri ve durumlar"
        description="Solda eski veri: çubuklar kesik çerçeveye, değerler griye döner, bantta “Stale · as of 11:46”; eşik aşımı da gösterilmez — bilinmeyen sağlıklı da sorunlu da görünmez. Sağda ilk yükleme ve yerinde bir durum (naifChartState)."
      >
        <ng-template>
          <div class="pair">
            <naif-bar-ranking
              title="CSV utilization"
              context="DC1"
              noun="volumes"
              [items]="csvs.slice(0, 4)"
              [limit]="80"
              stale
              [asOf]="asOf"
            />
            <div class="stack">
              <naif-bar-ranking title="CSV utilization" context="DC3" noun="volumes" loading />
              <naif-bar-ranking title="CSV utilization" context="DC4" noun="volumes">
                <p naifChartState class="state">
                  You don't have access to DC4 · Storage Reader role
                </p>
              </naif-bar-ranking>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifBarRanking"
        [rows]="[
          ['title / context', 'string', '—', 'Bant: LABEL ad, mono bağlam'],
          ['level', '1–6', '3', 'Bant başlığının düzeyi'],
          ['items', 'NaifBarItem[]', '[]', '{ id?, name, value }: yüzde; büyükten küçüğe çizilir'],
          ['limit', 'number | null', 'null', 'Sınır, yüzde; politika verisi'],
          ['limitStatus', 'accent | success | warning | critical', 'warning', 'Aşan çubuğun rengi'],
          ['noun', 'string', 'items', 'Özet ve tablo için çoğul ad'],
          [
            'stale / asOf',
            'boolean / zaman',
            'false / null',
            'Eski veri: kesik çubuk, gri değer, as of',
          ],
          [
            'problem · (retry)',
            'NaifProblem | null',
            'null',
            'Okuma düştü (§19): veri yoksa yerinde hata ve Retry; varsa eski çizilir, bantta Retry',
          ],
          ['summary', 'string', 'üretilir', 'role=img özet cümlesi'],
          ['flush', 'boolean', 'false', 'Çerçeve çizilmez: grafik kendi sheet’inde durur'],
          ['loading', 'boolean', 'false', 'İlk yükleme ya da yenileme (§19)'],
          ['[(active)]', 'string | null', 'null', 'Klavyenin okuduğu satır (id ya da ad)'],
          ['[(table)]', 'boolean', 'false', 'Veri tablo olarak gösteriliyor'],
          ['[naifChartState]', 'yuva', '—', 'Satırların yerinde durum (§19)'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .half {
        display: block;
        max-width: 720px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
        gap: 24px;
        align-items: start;
      }
      .stack {
        display: grid;
        gap: 24px;
      }
      .state {
        margin: 0;
        font: var(--nf-type-control);
        font-weight: 400;
        color: var(--nf-text-secondary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class BarRankingSection {
  protected readonly csvs = CSVS;
  protected readonly hosts = HOSTS;
  protected readonly asOf = new Date(2026, 11, 2, 11, 46);
}
