import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifChartEvent,
  NaifChartPoint,
  NaifChartRange,
  NaifChartSeries,
  NaifChartState,
  NaifTimeSeries,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** The book's "now": the same picture every time it opens, in the reader's time zone. */
const NOW = new Date(2026, 11, 2, 16, 40).getTime();
const TODAY = new Date(2026, 11, 2).getTime();
/** HV-DC2-N05 is lost; its VMs fail over and fill the other nodes' memory. */
const LOST = new Date(2026, 11, 2, 14, 20).getTime();
/** The collector last reported fresh values at 16:05; after it, last-known values. */
const STALE = NOW - 35 * MIN;
/** A six-minute backup peak four nights ago: averaged away at 7 d, kept by the maximum. */
const BACKUP = new Date(2026, 10, 28, 2, 10).getTime();
/** The collector restarted: no samples 03:10–03:55 today. */
const GAP_FROM = TODAY + 3 * HOUR + 10 * MIN;
const GAP_TO = TODAY + 3 * HOUR + 55 * MIN;

/** A repeatable wobble in 0..1, so the book looks the same each time. */
function wobble(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Office hours: 0 at night, 1 at half past noon. */
const office = (h: number) => Math.max(0, Math.sin(((h - 7) / 11) * Math.PI));

/** Memory over the month: office hours and a slow drift, under the guardrail. */
function memoryBase(t: number, h: number, i: number): number {
  const drift = 2 * Math.sin((t / (3.3 * DAY)) * 2 * Math.PI);
  return 53 + drift + 8 * office(h) + (wobble(i, 1) - 0.5) * 0.9 + Math.sin(i / 37) * 0.5;
}

/** Today on top of it: past the guardrail after 08:10, down after noon, up when N05 is lost. */
function memoryToday(t: number, h: number): number {
  const morning = 19 * smooth((h - 6.55) / 2.4);
  const noon = 13 * smooth((h - 11.4) / 1.4);
  const failover = t >= LOST ? 13 * (1 - Math.exp(-(t - LOST) / (25 * MIN))) : 0;
  return morning - noon + failover;
}

/** Cluster memory and CPU, one sample a minute for thirty days. */
function cluster(): { memory: NaifChartPoint[]; cpu: NaifChartPoint[] } {
  const memory: NaifChartPoint[] = [];
  const cpu: NaifChartPoint[] = [];
  let lastM = 0;
  let lastC = 0;
  for (let t = NOW - 30 * DAY; t <= NOW; t += MIN) {
    const i = Math.round(t / MIN);
    if (t >= GAP_FROM && t < GAP_TO) continue;
    if (t > STALE) {
      memory.push({ t, v: lastM });
      cpu.push({ t, v: lastC });
      continue;
    }
    const d = new Date(t);
    const h = d.getHours() + d.getMinutes() / 60;
    const m = memoryBase(t, h, i) + (t >= TODAY ? memoryToday(t, h) : 0);
    let c = 21 + 19 * office(h) + (wobble(i, 2) - 0.5) * 5 + Math.sin(i / 23) * 2;
    if (t >= BACKUP && t < BACKUP + 6 * MIN) c = 90 + wobble(i, 3) * 4;
    if (t >= LOST) c += 10 + 24 * Math.exp(-(t - LOST) / (30 * MIN));
    lastM = Math.round(m * 10) / 10;
    lastC = Math.round(c * 10) / 10;
    memory.push({ t, v: lastM });
    cpu.push({ t, v: lastC });
  }
  return { memory, cpu };
}

/** Four nodes' memory, one sample every five minutes for a day: unsampled at 24 h. */
function nodes(): NaifChartSeries[] {
  const base = [
    { name: 'HV-DC2-N01', at: 50, swing: 9 },
    { name: 'HV-DC2-N02', at: 54, swing: 10 },
    { name: 'HV-DC2-N03', at: 58, swing: 16 },
    { name: 'HV-DC2-N04', at: 49, swing: 8 },
  ];
  return base.map((n, k) => {
    const points: NaifChartPoint[] = [];
    for (let t = NOW - DAY; t <= NOW; t += 5 * MIN) {
      const d = new Date(t);
      const h = d.getHours() + d.getMinutes() / 60;
      const i = Math.round(t / MIN);
      const v = n.at + n.swing * office(h) + (wobble(i, 10 + k) - 0.5) * 1.2;
      points.push({ t, v: Math.round(v * 10) / 10 });
    }
    return { name: n.name, points };
  });
}

const TB = 1024 ** 4;

/** Volume1's used capacity, hourly for thirty days: growing, a restore nine days ago. */
function volume(): NaifChartSeries[] {
  const points: NaifChartPoint[] = [];
  const start = NOW - 30 * DAY;
  for (let t = start; t <= NOW; t += HOUR) {
    const i = Math.round(t / HOUR);
    const grown = 3.2 + 1.22 * ((t - start) / (30 * DAY));
    const restore = t >= NOW - 9 * DAY ? 0.18 : 0;
    const daily = Math.sin((i / 24) * 2 * Math.PI) * 0.015 + (wobble(i, 7) - 0.5) * 0.01;
    points.push({ t, v: (grown + restore + daily) * TB });
  }
  return [{ name: 'Used', points }];
}

const CLUSTER = cluster();

/** §20's time series: the operator's line, in ink, coloured only past the guardrail. */
@Component({
  selector: 'app-time-series-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifTimeSeries, NaifChartState, NaifButton],
  template: `
    <section class="component" id="time-series" aria-labelledby="time-series-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Time series</div>
      <h2 id="time-series-h" class="component__title">Zaman serisi</h2>
      <p class="component__lead">
        Bir kümenin son günü bir kâğıda mürekkeple çizilir: en çok dört seri, her biri kendi çizgi
        biçimiyle, adı ve son değeri ucunda — lejant yok. Renk ancak çizgi eşiği geçince gelir;
        eşiğin üstündeki parça kesişme noktalarından kesilip kehribarla yeniden çizilir, tepesi
        sayıyla yazılır. Bir olay kırmızı tek çizgidir. Uzun aralıklar ortalamayla seyreltilir ama
        aşım ve okunan değer aralığın en yükseğidir: beş dakikalık bir tepe otuz günde de görünür.
        Veri kesilirse çizgi de kesilir; eskiyen veri gri ve kesiktir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Seriler</b>en çok 4 · 1 <code>text-primary</code> 1.5 düz · 2
          <code>text-secondary</code> 1.5 kesik 4 3 · 3 <code>text-primary</code> noktalı 1.5 2.5 ·
          4 <code>text-secondary</code> kesik-nokta 8 3 1.5 3
        </p>
        <p class="nf-note">
          <b>Eşik</b>1 px kesik 4 3 <code>text-tertiary</code>, solda “Guardrail 70%”; değer
          politikadan gelir (§9)
        </p>
        <p class="nf-note">
          <b>Aşım</b>kesişme noktaları hesaplanır; eşik üstü parça <code>status-watch</code>,
          kritikte <code>status-critical</code>; tepe değeri 12/500 yazılır
        </p>
        <p class="nf-note">
          <b>Olay</b>1 px <code>status-critical</code> dikey çizgi, üstte 12/500 etiket ve saat
        </p>
        <p class="nf-note">
          <b>Etiket</b>sağ uçta ad ve son değer, 12/500, serinin mürekkebi; en az 14 px aralıkla
          itilir
        </p>
        <p class="nf-note">
          <b>Eksen</b>yüzde 0–100 sabit; kapasite 0'dan 4–5 yuvarlak çizgi, 1024 tabanı, birim
          tepede; saat mono 12 <code>text-tertiary</code>, sağ uç “now”
        </p>
        <p class="nf-note">
          <b>Izgara</b>yalnız yatay <code>line-divider</code>; sıfır tabanı <code>line-frame</code>;
          dikey ızgara ve eksen çizgisi yok
        </p>
        <p class="nf-note">
          <b>Örnekleme</b>24 h → 5 dk · 7 d → 30 dk · 30 d → 2 sa; çizgi ortalama, aşım ve okunan
          değer kovanın en yükseği
        </p>
        <p class="nf-note">
          <b>Boşluk</b>iki adımdan uzun sessizlik çizgiyi keser; eski veri
          <code>text-tertiary</code> kesik 2 3, bantta “Stale · as of”
        </p>
        <p class="nf-note">
          <b>Gezinme</b>1 px <code>text-primary</code> dikey çizgi, ters mürekkep ipucu: saat, UTC,
          her serinin değeri; ← → Home End Esc
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code> + özet cümle, <code>tabindex="0"</code>, değer
          <code>aria-live</code>; View as table aynı yerde datagrid
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20, §9, §19; K-10, K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="Küme belleği"
        description="DC2.TnD.CL.01, son 24 saat: bellek 08:10'dan sonra eşiği geçer, öğlen iner; 14:20'de HV-DC2-N05 kaybolunca VM'ler öbür düğümlere taşınır ve bellek yeniden yükselir. 03:10–03:55 toplayıcı sustu, çizgi kesik; 16:05'ten sonrası son bilinen değer, gri. Gerçek: üzerinde gezinin ya da odaklanıp ← → ile okuyun; aralığı 7 d ve 30 d yapın — dört gece önceki altı dakikalık yedekleme tepesi ortalamada kaybolmaz."
      >
        <ng-template>
          <naif-time-series
            heading="Memory and CPU"
            context="DC2.TnD.CL.01"
            [series]="cluster"
            [guardrail]="70"
            [events]="events"
            [now]="now"
            [staleFrom]="stale"
            [interval]="minute"
            [(range)]="range"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Gezinme, odak ve tepe"
        description="Aynı veri 7 günde, okuma çizgisi dört gece önceki yedeklemede sabit: 30 dakikalık kovanın ortalaması %40'ın altında, en yükseği %93; çizgi o kovada en yükseğe çıkar, parça kehribar, ipucu “max of 30 min” der. Odak içe dönük hâledir."
      >
        <ng-template>
          <naif-time-series
            data-naif-state="focus"
            heading="Memory and CPU"
            context="DC2.TnD.CL.01"
            range="7d"
            [ranges]="['7d']"
            [height]="240"
            [series]="cluster"
            [guardrail]="70"
            [events]="events"
            [now]="now"
            [staleFrom]="stale"
            [interval]="minute"
            [scrub]="backup"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dört seri"
        description="Dört düğümün belleği, beş dakikada bir örnek: 24 saatte seyreltme yok. Renk kullanılmadan dört çizgi biçimi: düz, kesik, noktalı, kesik-nokta. Uçlarda birbirine yakın biten etiketler en az 14 px aralıkla itilir."
      >
        <ng-template>
          <naif-time-series
            heading="Node memory"
            context="DC2.TnD.CL.01"
            [ranges]="['24h']"
            [series]="nodes"
            [guardrail]="70"
            [now]="now"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Kapasite"
        description="Volume1'in kullanılan alanı, 30 gün: eksen 0'dan dört yuvarlak çizgiyle, 1024 tabanında TB; birim yalnız tepede. Eşik kritik: 4.5 TB'ı geçen parça kırmızıdır."
      >
        <ng-template>
          <naif-time-series
            heading="Used capacity"
            context="Volume1 · DC2.TnD.CL.01"
            unit="bytes"
            range="30d"
            [ranges]="['30d']"
            [height]="240"
            [series]="volume"
            [guardrail]="capacityGuard"
            guardrailLevel="critical"
            [now]="now"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Durumlar"
        description="Çerçeve, bant ve eksenler hiç kaybolmaz. İlk yüklemede çizgiler yerine 400 ms sonra “Loading…” ve bandın kenarında yükleme çizgisi; veri yoksa “No data in this range.”; veri varken yükleme bantta “Refreshing…” der, çizgiler kalır. naifChartState ile verilen her şey (sonra durum bileşeni) çizgilerin yerinde durur."
      >
        <ng-template>
          <div class="stack">
            <naif-time-series
              heading="Memory and CPU"
              context="DC2.TnD.CL.02"
              [height]="160"
              [series]="[]"
              [now]="now"
              loading
            />
            <naif-time-series
              heading="Memory and CPU"
              context="DC2.TnD.CL.03"
              [height]="160"
              [series]="[]"
              [now]="now"
            />
            <naif-time-series
              heading="Memory and CPU"
              context="DC2.TnD.CL.01"
              [height]="160"
              [series]="cluster"
              [guardrail]="70"
              [now]="now"
              [interval]="minute"
              loading
            />
            <naif-time-series
              heading="Memory and CPU"
              context="DC1.Prd.CL.04"
              [height]="160"
              [series]="[]"
              [now]="now"
            >
              <div naifChartState class="state">
                <p class="state__line">
                  Collector on HV-DC1-N02 has not answered since 14:02 · WinRM timeout
                </p>
                <button naif-button size="s">Retry</button>
              </div>
            </naif-time-series>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Ağ, gecikme"
        description="Aynı çizim, başka birimler (D-4). Ağ trafiği saniyede bayttır, kapasite gibi 1024 tabanında: eksen MB/s. Depolama gecikmesi milisaniyedir; binin üstünde saniyeye geçer. Eşik gecikmenin biriminde yazılır: 20 ms’yi geçen parça kırmızıdır. Sayı birimi (IOPS gibi) yalnız sayıdır; adını başlık söyler."
      >
        <ng-template>
          <div class="stack">
            <naif-time-series
              heading="Network"
              context="HV-DC2-N03 · Team 25G"
              unit="rate"
              [height]="200"
              [series]="network"
              [now]="now"
              [interval]="fiveMinutes"
            />
            <naif-time-series
              heading="Read latency"
              context="CSV DC2.CSV.Prd.Int.T01.L001"
              unit="duration"
              [height]="200"
              [series]="latency"
              [guardrail]="20"
              guardrailLevel="critical"
              [now]="now"
              [interval]="fiveMinutes"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTimeSeries"
        [rows]="[
          [
            'heading / context',
            'string',
            '—',
            'Bant: LABEL ad, mono bağlam; bant “· last 24 h” ekler',
          ],
          [
            'series',
            'NaifChartSeries[]',
            '[]',
            'Ham örnekler { name, points: { t, v }[] }; en çok 4',
          ],
          [
            'unit',
            'percent | bytes | rate | count | duration',
            'percent',
            'Yüzde 0–100 sabit; bayt ve bayt/s 0’dan, 1024 tabanı; sayı; ms (binden s)',
          ],
          ['guardrail', 'number | null', 'null', 'Eşik, serinin biriminde; politika verisi'],
          ['guardrailLevel', 'watch | critical', 'watch', 'Aşımın rengi'],
          ['events', 'NaifChartEvent[]', '[]', '{ t, label }: dikey çizgi ve etiket'],
          ['[(range)]', '24h | 7d | 30d', '24h', 'Bandın sağındaki segmented'],
          ['ranges', 'NaifChartRange[]', 'üçü', 'Sunulanlar; biri ya da hiçbiri denetimi gizler'],
          ['now', 'Date | number | string', 'şimdi', 'Eksenin sağ ucu'],
          [
            'interval',
            'number (ms)',
            'örneklerden',
            'Toplama aralığı: boşluğu seyreklikten ayırır',
          ],
          [
            'staleFrom',
            'Date | number | string',
            'null',
            'Bu andan sonrası eski: gri, kesik, as of. Verilmezse §19: son gözlemden beri üç aralık geçtiyse eski',
          ],
          [
            'problem · (retry)',
            'NaifProblem | null',
            'null',
            'Okuma düştü (§19): veri yoksa yerinde hata ve Retry; varsa eski çizilir, bantta Retry',
          ],
          ['summary', 'string', 'üretilir', 'role=img özet cümlesi'],
          ['height', 'number', '300', 'Çizimin yüksekliği, px'],
          ['framed', 'boolean', 'true', 'Kendi çerçevesi; başka bir sheet içinde false'],
          ['loading', 'boolean', 'false', 'İlk yükleme ya da yenileme (§19)'],
          ['[(scrub)]', 'number | null', 'null', 'Okunan an; grafikler birbirini izleyebilir'],
          ['[(table)]', 'boolean', 'false', 'Veri tablo olarak gösteriliyor'],
          ['[naifChartState]', 'yuva', '—', 'Çizgilerin yerinde durum (§19)'],
          [
            'provideNaifChartText()',
            'Partial<NaifChartText>',
            'İngilizce',
            'Sözler: View as table, now, özet',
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
        gap: 24px;
      }
      .state {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 8px 16px;
        text-align: center;
      }
      .state__line {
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
export class TimeSeriesSection {
  // F · other units (D-4): network in and out, bytes a second; read latency, ms.
  protected readonly fiveMinutes = 5 * MIN;
  protected readonly network = (['In', 'Out'] as const).map((name, k) => ({
    name,
    points: Array.from({ length: 288 }, (_, i) => {
      const t = NOW - (287 - i) * 5 * MIN;
      const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
      const mb = (k ? 9 : 22) * (0.25 + office(h)) + wobble(i, 60 + k) * (k ? 3 : 6);
      return { t, v: mb * 1024 ** 2 };
    }),
  }));
  protected readonly latency = [
    {
      name: 'Read',
      points: Array.from({ length: 288 }, (_, i) => {
        const t = NOW - (287 - i) * 5 * MIN;
        const spike = t >= LOST && t < LOST + 25 * MIN ? 22 : 0;
        return { t, v: 3.2 + wobble(i, 71) * 2.4 + spike };
      }),
    },
  ];

  protected readonly cluster: NaifChartSeries[] = [
    { name: 'Memory', points: CLUSTER.memory },
    { name: 'CPU', points: CLUSTER.cpu },
  ];
  protected readonly events: NaifChartEvent[] = [{ t: LOST, label: 'HV-DC2-N05 lost' }];
  protected readonly nodes = nodes();
  protected readonly volume = volume();
  protected readonly capacityGuard = 4.5 * TB;
  protected readonly now = NOW;
  protected readonly stale = STALE;
  protected readonly minute = MIN;
  protected readonly backup = Math.floor(BACKUP / (30 * MIN)) * 30 * MIN;
  protected readonly range = signal<NaifChartRange>('24h');
}
