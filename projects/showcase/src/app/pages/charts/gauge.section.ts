import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifGauge } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-56: the meter bent round, for a value 0–100 standing on its own. */
@Component({
  selector: 'app-gauge-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifGauge],
  template: `
    <section class="component" id="gauge" aria-labelledby="gauge-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Gauge</div>
      <h2 id="gauge-h" class="component__title">Kadran</h2>
      <p class="component__lead">
        Meter'ın bükülmüş hâli: tek başına duran bir yüzde için, bir panonun başında CPU, bellek ya
        da bir datastore'un doluluğu. 270°'lik bir yay, meter'ın 2 px izi ve dolgusu; her eşikte
        yayı kesen 1 px bir çentik. Dolgu mürekkeptir; warning eşiğini geçince kehribar, critical'ı
        geçince kırmızı olur. Eşiğe eşit değer onu geçmiş sayılmaz. Hiç okunmamış değer dolgusuz ve
        “—”dir; eski değer gri kalır, alarm vermez.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yay</b>270°, 2 px; iz sheet'te <code>line-divider</code>, zeminde
          <code>line-rule</code>; dolgu <code>text-primary</code>, en az 2 px
        </p>
        <p class="nf-note"><b>Çentik</b>1 px <code>text-tertiary</code>, yayı 5 px aşar</p>
        <p class="nf-note">
          <b>Değer</b>22/600 ortada; % ayrı, 12.5/400 <code>text-tertiary</code>; ad altında
        </p>
        <p class="nf-note">
          <b>Renk</b>warning'i geçince <code>status-watch</code>, critical'ı geçince
          <code>status-critical</code>; dolgu ve değer birlikte
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="meter"</code>; değer eşiğe göre nerede durduğuyla söylenir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9; UIStruct gauge; K-20, K-43, K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Eşiklere göre"
        description="Aynı eşikler, 70 ve 90, dört değerde: altında mürekkep, 70'e eşitken hâlâ mürekkep, geçince kehribar, 90'ı geçince kırmızı."
      >
        <ng-template>
          <div class="row">
            @for (g of levels; track g.label) {
              <naif-gauge
                [label]="g.label"
                [value]="g.value"
                [thresholds]="limits"
                surface="ground"
              />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Okunmamış, eski, sheet’te"
        description="Hiç okunmamış bir değer dolgusuzdur ve tire yazar; eski bir değer 95 olsa da gri kalır. Sayfa zemininde iz line-rule, bir sheet’in içinde line-divider tonundadır. Boy sayfanın işidir."
      >
        <ng-template>
          <div class="row">
            <naif-gauge label="Memory" [value]="null" surface="ground" />
            <naif-gauge label="CPU" [value]="95" [thresholds]="limits" stale surface="ground" />
            <div class="sheet">
              <naif-gauge label="Datastore" [value]="64" [size]="96" />
            </div>
            <naif-gauge label="Fill" [value]="48" status="warning" [size]="160" surface="ground" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifGauge"
        [rows]="[
          ['value', 'number | null', '0', 'Yüzde; null hiç okunmamış'],
          [
            'thresholds',
            '{ warning?, critical? }',
            'null',
            'Rengin başladığı yerler; her birinde çentik',
          ],
          [
            'status',
            'accent | success | warning | critical | null',
            'null',
            'Rengi doğrudan söyler',
          ],
          ['label', 'string', '—', 'Değerin altındaki ad, meter’ın adı'],
          ['ariaLabel', 'string', '—', 'Etiketten başka bir ad gerekirse'],
          ['size', 'number', '120', 'Eni ve boyu, px'],
          ['surface', 'sheet | ground', 'sheet', 'İzin tonunu seçer'],
          [
            'stale',
            'boolean',
            'false',
            'Eski değer: gri, alarm yok; eski bir kartta kendiliğinden',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .sheet {
        padding: 12px;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 24px 32px;
        min-width: 0;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class GaugeSection {
  protected readonly limits = { warning: 70, critical: 90 };
  protected readonly levels = [
    { label: 'Under', value: 42 },
    { label: 'At 70', value: 70 },
    { label: 'Past warning', value: 78.5 },
    { label: 'Past critical', value: 93 },
  ];
}
