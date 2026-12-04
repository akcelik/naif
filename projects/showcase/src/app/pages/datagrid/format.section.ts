import { ChangeDetectionStrategy, Component, LOCALE_ID, inject } from '@angular/core';
import {
  NaifCapacityPipe,
  NaifDatagridValue,
  NaifDurationPipe,
  NaifRatePipe,
  NaifSiPipe,
  NaifTable,
  NaifTableCell,
  NaifTableColumn,
  NaifTableRow,
  naifCapacity,
  naifDuration,
  naifRate,
  naifSi,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Units as a console writes them: value and unit apart, numbers through Intl. */
@Component({
  selector: 'app-format-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifTable,
    NaifTableCell,
    NaifCapacityPipe,
    NaifDurationPipe,
    NaifRatePipe,
    NaifSiPipe,
  ],
  template: `
    <section class="component" id="format" aria-labelledby="format-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Format</div>
      <h2 id="format-h" class="component__title">Biçim</h2>
      <p class="component__lead">
        Bir konsolun birimleri: kapasite, hat hızı, süre, büyüklük. Her işlev değeri ve birimini
        ayrı verir; sayfada birim kendi sessiz span'ındadır, sayılar <code>Intl.NumberFormat</code>
        ile, okuyanın yerel ayarında yazılır. Kapasite 1024 tabanında, Windows'un yazdığı gibi GB /
        TB; hat hızı ağın saydığı gibi 1000 tabanında bit/s. Boru (pipe) sürümleri sözler içindir:
        bir ipucu, bir cümle, bir erişilebilir ad.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Kapasite</b>naifCapacity: 1024, üç hane: 147 GB, 5.86 TB</p>
        <p class="nf-note"><b>Hat hızı</b>naifRate: bit/s, 1000: 940 Mbit/s, 2.40 Gbit/s</p>
        <p class="nf-note"><b>Büyüklük</b>naifSi: k M G T P: 12.4 k IOPS</p>
        <p class="nf-note"><b>Süre</b>naifDuration: 0.8 s, 2 m 14 s, 1 h 06 m</p>
        <p class="nf-note">
          <b>Birim</b>ayrı span, <code>text-tertiary</code> 400; sayı <code>dir="ltr"</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9; K-18, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Değer ve birim"
        description="Aynı sayılar dört işlevden: sayfada değer ve birim ayrı span'larda, sağa yaslı. Son kolon aynı değerin pipe'tan gelen tek parça sözüdür: bir ipucuna, bir cümleye."
      >
        <ng-template>
          <naif-table label="Formatted values" [columns]="columns" [rows]="rows">
            <ng-template naifTableCell="input" let-value="value">
              <span dir="ltr">{{ value }}</span>
            </ng-template>
            <ng-template naifTableCell="parts" let-value="value">
              @let p = $any(value);
              <span dir="ltr">
                @for (part of p; track $index) {
                  {{ part.value }}
                  @if (part.unit) {
                    <span class="naif-datagrid__unit">{{ part.unit }}</span>
                  }
                }
              </span>
            </ng-template>
            <ng-template naifTableCell="said" let-row="row">
              @let r = $any(row);
              <span class="said" dir="ltr">
                @switch (r.kind) {
                  @case ('capacity') {
                    {{ r.raw | naifCapacity }}
                  }
                  @case ('rate') {
                    {{ r.raw | naifRate }}
                  }
                  @case ('si') {
                    {{ r.raw | naifSi: 'IOPS' }}
                  }
                  @default {
                    {{ r.raw | naifDuration }}
                  }
                }
              </span>
            </ng-template>
          </naif-table>
        </ng-template>
      </app-demo>

      <app-api-table
        of="naifRate"
        [rows]="[
          ['naifRate(bps, locale?)', 'NaifDatagridValue', '—', '{ value: 2.40, unit: Gbit/s }'],
          ['naifSi(n, locale?, unit?)', 'NaifDatagridValue', '—', '{ value: 12.4, unit: k IOPS }'],
          ['naifSaid(parts)', 'string', '—', 'Parçalar tek söz: 147 GB, 2 m 14 s; boşsa —'],
          ['naifCapacity(bytes, locale?)', 'NaifDatagridValue', '—', '@akcelik/naif/datagrid'],
          ['naifDuration(ms, locale?, units?)', 'NaifDatagridValue[]', '—', '@akcelik/naif/ledger'],
          ['| naifCapacity · naifRate · naifDuration', 'pipe → string', '—', 'Sözler için; null —'],
          ['| naifSi : unit', 'pipe → string', '—', '12.4 k IOPS'],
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
      .said {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
    `,
  ],
})
export class FormatSection {
  private readonly locale = inject(LOCALE_ID);
  protected readonly columns: NaifTableColumn[] = [
    { key: 'input', label: 'Input' },
    { key: 'parts', label: 'On the page', align: 'end' },
    { key: 'said', label: 'In words' },
  ];

  protected readonly rows: NaifTableRow[] = [
    this.row(
      '157840048128 B',
      157_840_048_128,
      [naifCapacity(157_840_048_128, this.locale)],
      'capacity',
    ),
    this.row(
      '6442450944000 B',
      6_442_450_944_000,
      [naifCapacity(6_442_450_944_000, this.locale)],
      'capacity',
    ),
    this.row('940000000 bit/s', 940_000_000, [naifRate(940_000_000, this.locale)], 'rate'),
    this.row('2400000000 bit/s', 2_400_000_000, [naifRate(2_400_000_000, this.locale)], 'rate'),
    this.row('12400 IOPS', 12_400, [naifSi(12_400, this.locale, 'IOPS')], 'si'),
    this.row('134000 ms', 134_000, naifDuration(134_000, this.locale), 'duration'),
    this.row('3960000 ms', 3_960_000, naifDuration(3_960_000, this.locale), 'duration'),
  ];

  private row(input: string, raw: number, parts: NaifDatagridValue[], kind: string): NaifTableRow {
    return { input, raw, parts, kind, said: '' };
  }
}
