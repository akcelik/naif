import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifMetricMeter, NaifMetricTile, NaifProgress } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** UIStruct's metric tile (K-61): one measure on its own sheet. */
@Component({
  selector: 'app-metric-tile-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifMetricTile, NaifMetricMeter, NaifProgress],
  template: `
    <section class="component" id="metric-tile" aria-labelledby="metric-tile-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Metric tile</div>
      <h2 id="metric-tile-h" class="component__title">Metric tile</h2>
      <p class="component__lead">
        Tek bir ölçü, kendi kâğıdında: bir LABEL, değer ve birimi, değişim, bir ölçer, bir açıklama,
        bir eğilim çizgisi. Sayfanın ölçü sırası stat strip'tir; kutu, bir panonun tek başına
        koyduğu ya da bir sayfaya bağladığı ölçüdür. Kart gibi çevresine çizgi çekilmez, zeminden
        gölgesiyle kalkar ve kartın kuralını taşır: dert kenara dokunmaz, durumu değerin rengi
        söyler. UIStruct'ın renkli kenar şeridi çizilmez.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b><code>surface-sheet</code>, çizgisiz, <code>sheet-shadow</code> (K-80); iç
          boşluk 16 18 18, sm’de 8 12; aralık 3
        </p>
        <p class="nf-note">
          <b>Yazı</b>LABEL; değer 22/600 (<code>type-value</code>), sm’de 18; birim ayrı span, 400
          <code>text-tertiary</code>; açıklama 12.5
        </p>
        <p class="nf-note">
          <b>Değişim</b>ok ve miktar; iyi <code>status-ok</code>, kötü <code>status-critical</code>,
          yok <code>text-tertiary</code>; sözü ekran okuyucuya
        </p>
        <p class="nf-note">
          <b>Hedef</b>href ya da interactive: bütün kutu tek hedef; hover gölgeyi derinleştirir,
          odak hâledir; pressed seçili kartın çift çizgisi
        </p>
        <p class="nf-note">
          <b>Hâller</b>yükleniyor: üst kenarda yükleme çizgisi ve sessiz tire, iskelet yok; eski
          veri gri, kesik halka, “as of”
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §10, §19; K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Pano"
        description="Dört ölçü. CPU kehribarda çünkü bakış istiyor, sekiz puan da artmış; hata oranında artış kötüdür (invertDelta). Belleğin ölçeri değerle açıklamanın arasındadır. Eğilim çizgisi normalde mürekkeptir, durum verilince onun renginde."
      >
        <ng-template>
          <div class="tiles" lang="en">
            <naif-metric-tile
              label="CPU"
              [value]="62"
              unit="%"
              icon="cpu"
              status="warning"
              statusLabel="Watch"
              [delta]="8"
              [data]="cpu"
              description="guardrail 70%"
            />
            <naif-metric-tile
              label="Memory"
              [value]="41.2"
              unit="GB"
              icon="memory"
              description="of 64 GB"
            >
              <naif-progress naifMetricMeter [value]="64" ariaLabel="Memory in use" />
            </naif-metric-tile>
            <naif-metric-tile
              label="Error rate"
              [value]="0.4"
              unit="%"
              [delta]="0.3"
              deltaSuffix=" pts"
              invertDelta
              [data]="errors"
            />
            <naif-metric-tile
              label="Nodes"
              [value]="14"
              description="2 down"
              descriptionStatus="critical"
              [delta]="0"
              deltaSuffix=""
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hedef ve süzgeç"
        description="href ile bütün kutu bir bağlantıdır; navigate=app düz tıklamayı activated'a verir, orta ya da Ctrl ile tıklama tarayıcınındır. Küçük boy (sm) bir hükmün yanındaki sayaçtır; pressed onu süzgeç yapar: açık olan seçili kartın çift çizgisini taşır, aria-pressed söyler."
      >
        <ng-template>
          <div class="tiles" lang="en">
            <naif-metric-tile
              label="Alarms"
              [value]="7"
              icon="bell"
              status="critical"
              href="#metric-tile"
              navigate="app"
              description="3 new since 11:00"
              (activated)="opened.set(opened() + 1)"
            />
            <naif-metric-tile
              label="Hosts"
              [value]="48"
              icon="host"
              interactive
              description="open the list"
              (activated)="opened.set(opened() + 1)"
            />
          </div>
          <div class="counters" lang="en">
            @for (c of counters; track c.label) {
              <naif-metric-tile
                size="sm"
                interactive
                [label]="c.label"
                [value]="c.value"
                [status]="c.status"
                [pressed]="filter() === c.label"
                (activated)="filter.set(filter() === c.label ? '' : c.label)"
              />
            }
          </div>
          <p class="said" aria-live="polite">
            activated · {{ opened() }} · filter: {{ filter() || 'none' }}
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Hâller"
        description="Yükleniyor: üst kenarda 2 px yükleme çizgisi, değerin yerinde sessiz bir tire, aria-busy; iskelet yok. Okunmamış değer de tiredir, birimi yalnız kalmaz. Eski veri hiçbir zaman sağlıklı görünmez: değer ve eğilim griye döner, yanına kesik halka ve son bakılan saat gelir."
      >
        <ng-template>
          <div class="tiles" lang="en">
            <naif-metric-tile label="IOPS" [value]="18400" loading />
            <naif-metric-tile label="Latency" [value]="null" unit="ms" description="not read" />
            <naif-metric-tile
              label="IOPS"
              [value]="18400"
              status="success"
              stale
              [asOf]="lastPoll"
              [data]="iops"
              description="read + write"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMetricTile"
        [rows]="[
          ['label', 'string', 'zorunlu', 'LABEL'],
          [
            'value',
            'number | string | null',
            'zorunlu',
            'Sayı Intl ile; kısa durum olduğu gibi; null tire',
          ],
          [
            'unit · format',
            'string · Intl.NumberFormatOptions',
            '— · en çok 1 ondalık',
            'Birim ayrı span; sayının biçimi',
          ],
          ['icon', 'NaifIconKey', '—', 'Öndeki ikon'],
          [
            'status · statusLabel',
            'NaifMetricStatus · string',
            'neutral · —',
            'Değerin rengi; sözü ekran okuyucuya',
          ],
          [
            'description · descriptionStatus',
            'string · NaifMetricStatus | null',
            '— · —',
            'Alt satır; durum verilirse yalnız o boyanır',
          ],
          [
            'delta · deltaSuffix · invertDelta',
            'number | null · string · boolean',
            '— · % · false',
            'Değişim; yukarısı kötüyse invert',
          ],
          ['deltaAriaLabel', '(delta, suffix) => string', 'increased by…', 'Değişimin sözü'],
          ['data', '(number | null)[]', '[]', 'Eğilim çizgisi; boşsa yok'],
          [
            'href · navigate',
            'string · browser | app',
            '— · browser',
            'Bütün kutu bağlantı; app: activated',
          ],
          [
            'interactive · pressed',
            'boolean · boolean | null',
            'false · null',
            'Bütün kutu buton; süzgeçse basılı',
          ],
          ['size', 'md | sm', 'md', 'sm: hükmün yanındaki sayaç'],
          [
            'loading · stale · asOf',
            'boolean · boolean · Date | string',
            'false · false · —',
            'Yükleme çizgisi; eski veri',
          ],
          ['(activated)', 'void', '—', 'Buton basıldı ya da app bağlantısı'],
          ['[naifMetricMeter]', 'directive', '—', 'Değerle açıklamanın arasındaki ölçer'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 16px;
      }
      .counters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 24px;
      }
      .said {
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class MetricTileSection {
  protected readonly cpu = [38, 41, 45, 44, 52, 49, 55, 58, 61, 57, 60, 62];
  protected readonly errors = [0.1, 0.1, 0.2, 0.1, 0.1, 0.2, 0.3, 0.2, 0.3, 0.4];
  protected readonly iops = [16, 17, 19, 18, 18.4, 17.9, 18.2, 18.4];
  protected readonly lastPoll = new Date(Date.UTC(2026, 11, 2, 8, 46, 0));
  protected readonly opened = signal(0);
  protected readonly filter = signal('');
  protected readonly counters = [
    { label: 'Needs your decision', value: 1, status: 'accent' as const },
    { label: 'Failing', value: 2, status: 'critical' as const },
    { label: 'Degraded', value: 3, status: 'warning' as const },
    { label: 'Healthy', value: 42, status: 'neutral' as const },
  ];
}
