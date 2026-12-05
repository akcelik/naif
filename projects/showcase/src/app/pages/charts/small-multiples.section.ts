import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifChartPoint, NaifTimedSeries, NaifSmallMultiples } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = new Date(2026, 11, 2, 16, 40).getTime();

function wobble(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
const office = (h: number) => Math.max(0, Math.sin(((h - 7) / 11) * Math.PI));

/**
 * Twelve hosts' CPU, a sample every two minutes for a day. N07 runs hot since
 * the afternoon; N03 had a five-minute spike in the night; N10 went quiet
 * for an hour.
 */
function hosts(): NaifTimedSeries[] {
  return Array.from({ length: 12 }, (_, k) => {
    const name = `HV-DC2-N${String(k + 1).padStart(2, '0')}`;
    const base = 22 + wobble(k, 4) * 14;
    const swing = 12 + wobble(k, 5) * 14;
    const points: NaifChartPoint[] = [];
    for (let t = NOW - DAY; t <= NOW; t += 2 * MIN) {
      const d = new Date(t);
      const h = d.getHours() + d.getMinutes() / 60;
      const i = Math.round(t / MIN);
      if (k === 9 && t >= NOW - 10 * HOUR && t < NOW - 9 * HOUR) continue;
      let v = base + swing * office(h) + (wobble(i, 20 + k) - 0.5) * 6;
      if (k === 6 && t >= NOW - 3 * HOUR) v += 44 * Math.min(1, (t - (NOW - 3 * HOUR)) / HOUR);
      if (k === 2 && t >= NOW - 14 * HOUR && t < NOW - 14 * HOUR + 5 * MIN) v = 88;
      points.push({ t, v: Math.round(v * 10) / 10 });
    }
    return { name, points };
  });
}

const TB = 1024 ** 4;

/** Eight CSVs' used capacity over a week, hourly: one scale for all. */
function volumes(): NaifTimedSeries[] {
  const sizes = [3.1, 1.2, 0.42, 2.6, 4.1, 0.9, 1.8, 2.2];
  return sizes.map((size, k) => {
    const points: NaifChartPoint[] = [];
    for (let t = NOW - 7 * DAY; t <= NOW; t += HOUR) {
      const i = Math.round(t / HOUR);
      const grow = 1 + 0.04 * ((t - (NOW - 7 * DAY)) / (7 * DAY)) * (k % 3);
      const v = size * grow + (wobble(i, 40 + k) - 0.5) * 0.02;
      points.push({ t, v: v * TB });
    }
    return { name: `DC2.CSV.Prd.T0${(k % 3) + 1}.L00${k + 1}`, points };
  });
}

/** §20's small multiples: more than four series, each on its own, all on one scale. */
@Component({
  selector: 'app-small-multiples-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifSmallMultiples],
  template: `
    <section class="component" id="small-multiples" aria-labelledby="small-multiples-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Small multiples</div>
      <h2 id="small-multiples-h" class="component__title">Küçük çoklular</h2>
      <p class="component__lead">
        Dörtten fazla seri tek grafiğe girmez; her biri kendi küçük grafiğine bölünür ve hepsi aynı
        ölçeği taşır — ölçek değişseydi karşılaştırma yalan söylerdi. Her hücrede ad, son değer ve
        ince bir çizgi; eşik kesik bir çizgidir. Eşiği geçen hücrede yalnız değer renklenir. Okurken
        bütün hücreler aynı anı gösterir: biri tepedeyken öbürlerinin ne yaptığı görünür.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Izgara</b><code>repeat(auto-fill, minmax(240px, 1fr))</code>; hücreler arası
          <code>line-row</code>, dış kenarda çizgi yok
        </p>
        <p class="nf-note">
          <b>Hücre</b>iç boşluk 12 16 10; ad mono 12, sağda son değer 15/600; altında 6 px aralıkla
          28 px çizgi
        </p>
        <p class="nf-note">
          <b>Çizgi</b><code>text-secondary</code> 1.25; eşik 1 px kesik 3 3
          <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Ölçek</b>her hücrede aynı: yüzde 0–100; kapasite bütün serilerin üstünde tek bir
          yuvarlak tepe; bantta “0–100%, dashed 70%”
        </p>
        <p class="nf-note">
          <b>Aşım</b>yalnız değer <code>status-watch</code> (kritikte <code>status-critical</code>);
          çizgi mürekkep kalır
        </p>
        <p class="nf-note">
          <b>Örnekleme</b>zaman serisiyle aynı; kısa tepe kovanın en yükseğiyle çizilir
        </p>
        <p class="nf-note">
          <b>Okuma</b>← → bütün hücrelerde aynı an, bantta saati; ↑ ↓ hücreden hücreye; okunan hücre
          hover tonunda
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20, §9, §6</p>
      </div>

      <app-demo
        letter="A"
        heading="Düğüm işlemcisi"
        description="DC2.TnD.CL.01'in on iki düğümü, son 24 saat, tek ölçek 0–100. HV-DC2-N07 öğleden sonra eşiği geçer: yalnız değeri kehribar. N03'ün gece beş dakikalık tepesi kesik çizginin üstüne çıkar; N10'da bir saatlik boşluk çizgiyi keser. Gerçek: üzerinde gezinin ya da odaklanıp ← → ↑ ↓ ile okuyun."
      >
        <ng-template>
          <naif-small-multiples
            title="Host CPU"
            context="DC2.TnD.CL.01"
            noun="hosts"
            [series]="hosts"
            [threshold]="70"
            [now]="now"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Okunan an ve odak"
        description="Aynı hücreler, okuma N03'ün gece tepesinde sabit: her hücre o anın değerini gösterir, bant saati söyler; okunan hücre hover tonunda, odak içe dönük hâle."
      >
        <ng-template>
          <naif-small-multiples
            data-naif-state="focus"
            title="Host CPU"
            context="DC2.TnD.CL.01"
            noun="hosts"
            [series]="hosts.slice(0, 6)"
            [threshold]="70"
            [now]="now"
            [scrub]="spike"
            active="HV-DC2-N03"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Tek ölçek, kapasite"
        description="Sekiz CSV'nin kullanılan alanı, 7 gün: 0.42 TB'lık hacim de 4.1 TB'lık da aynı 0–6 TB ölçeğinde çizilir; küçük olan küçük görünür. Son iki saat eski: çizgiler gri kesik, değerler gri, bantta “Stale · as of”."
      >
        <ng-template>
          <naif-small-multiples
            title="CSV used capacity"
            context="DC2"
            noun="volumes"
            unit="bytes"
            range="7d"
            [series]="volumes"
            [threshold]="threshold"
            thresholdStatus="critical"
            [now]="now"
            [staleFrom]="stale"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Tek host eski"
        description="N04 kırk dakikadır okunmuyor: dakikalık verinin üç aralığı çoktan geçti, grafik onu kendisi eski sayar (§19). Yalnız onun hücresi gri ve kesik; öbürleri canlı kalır, bant bir şey demez, özet “Stale: HV-DC2-N04” der."
      >
        <ng-template>
          <naif-small-multiples
            title="Host CPU"
            context="DC2.TnD.CL.01"
            noun="hosts"
            [series]="silentHost"
            [threshold]="70"
            [now]="now"
          />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSmallMultiples"
        [rows]="[
          [
            'title / context',
            'string',
            '—',
            'Bant: LABEL ad, mono bağlam; bant “· last 24 h” ekler',
          ],
          ['level', '1–6', '3', 'Bant başlığının düzeyi'],
          ['series', 'NaifTimedSeries[]', '[]', 'Her seri bir hücre; ham örnekler'],
          ['unit', 'percent | bytes', 'percent', 'Bütün hücrelerde tek ölçek'],
          ['threshold', 'number | null', 'null', 'Eşik, serinin biriminde; politika verisi'],
          [
            'thresholdStatus',
            'accent | success | warning | critical',
            'warning',
            'Aşan değerin rengi',
          ],
          ['range', '24h | 7d | 30d', '24h', 'Aralık; örnekleme zaman serisiyle aynı'],
          [
            'now / interval / staleFrom',
            'zaman / ms / zaman',
            '—',
            'Zaman serisindeki gibi; staleFrom yoksa üç aralık kuralı (§19) her seriye ayrı',
          ],
          ['series[i].staleFrom', 'zaman', '—', 'Yalnız o seri eski: hücresi gri ve kesik'],
          [
            'problem · (retry)',
            'NaifProblem | null',
            'null',
            'Okuma düştü (§19): veri yoksa yerinde hata ve Retry; varsa eski çizilir, bantta Retry',
          ],
          ['noun', 'string', 'series', 'Özet için çoğul ad (hosts)'],
          ['summary', 'string', 'üretilir', 'role=img özet cümlesi'],
          ['flush / loading', 'boolean', 'false / false', 'Çerçeve çizilmez; yükleme (§19)'],
          ['[(scrub)]', 'number | null', 'null', 'Bütün hücrelerde okunan an'],
          ['[(active)]', 'string | null', 'null', 'Klavyenin okuduğu hücre (seri adı)'],
          ['[(table)]', 'boolean', 'false', 'Veri tablo olarak gösteriliyor'],
          ['[naifChartState]', 'yuva', '—', 'Hücrelerin yerinde durum (§19)'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SmallMultiplesSection {
  protected readonly hosts = hosts();
  /** Six hosts; HV-DC2-N04 has not been read for the last forty minutes. */
  protected readonly silentHost: NaifTimedSeries[] = this.hosts
    .slice(0, 6)
    .map((s, k) =>
      k === 3 ? { ...s, points: s.points.filter((p) => (p.t as number) <= NOW - 40 * MIN) } : s,
    );
  protected readonly volumes = volumes();
  protected readonly now = NOW;
  protected readonly stale = NOW - 2 * HOUR;
  protected readonly threshold = 4.5 * TB;
  /** N03's night spike, as the 5 min bucket it falls in. */
  protected readonly spike = Math.floor((NOW - 14 * HOUR) / (5 * MIN)) * 5 * MIN;
}
