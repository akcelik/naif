import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifBadge,
  NaifTable,
  NaifTableCell,
  NaifTableColumn,
  NaifTableRow,
  naifCapacity,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const HOSTS: NaifTableRow[] = [
  {
    name: 'HV-DC2-N01',
    state: 'success',
    said: 'Up',
    vms: 18,
    memory: 412_316_860_416,
    build: '26100.2894',
  },
  {
    name: 'HV-DC2-N02',
    state: 'warning',
    said: 'Paused',
    vms: 22,
    memory: 498_216_206_336,
    build: '26100.2894',
  },
  {
    name: 'HV-DC2-N03',
    state: 'success',
    said: 'Up',
    vms: 9,
    memory: 201_863_462_912,
    build: '26100.2605',
  },
  { name: 'HV-DC2-N04', state: 'off', said: 'Down', vms: 0, memory: null, build: '26100.2605' },
];

/** The simple table beside the datagrid: a few columns, the rows as they come. */
@Component({
  selector: 'app-table-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifTable, NaifTableCell, NaifBadge],
  template: `
    <section class="component" id="table" aria-labelledby="table-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Table</div>
      <h2 id="table-h" class="component__title">Tablo</h2>
      <p class="component__lead">
        Her liste bir datagrid değildir. Birkaç kolon, gelen sırasıyla birkaç satır: sıralama,
        seçim, sayfa ya da araç çubuğu yok. Basit tablo datagrid'in hücrelerini ödünç alır: aynı
        kâğıt, aynı şerit başlık, aynı satır çizgisi ve yoğunluğa göre aynı iç boşluk; ikisi yan
        yana durduğunda aynı tablonun iki boyu gibi okunur. Sayılar kendiliğinden sağa yaslanır, boş
        hücre sessiz bir çizgidir, ilk kolon satırın başlığıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Hücre</b>datagrid'in: td <code>grid-cell-y</code> 14, kenarlarda 16;
          <code>type-cell</code>; altında <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Başlık</b><code>surface-band</code>, LABEL <code>text-secondary</code>, altında
          <code>line-frame</code>
        </p>
        <p class="nf-note">
          <b>Sayı</b><code>Intl.NumberFormat</code>, sağa yaslı; boş hücre “—”
          <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>striped</b>UIStruct'tan kalır, bir şey çizmez: satırlar <code>line-row</code> ile
          ayrılır, band tonu başlığındır (K-53)
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §12, §19; K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Hostlar"
        description="Dört kolon, dört satır. Ad satırın başlığı; durum kendi şablonuyla Naif badge; bellek kapasite olarak, değer ve birim ayrı; build mono. Boş bellek sessiz bir çizgidir. hover açık: imlecin altındaki satır tonunu değiştirir; ikinci satır data-naif-state ile sabit."
      >
        <ng-template>
          <naif-table
            label="Hosts of DC2.TnD.CL.01"
            [columns]="columns"
            [rows]="hosts"
            hover
            [rowState]="hoverSecond"
          >
            <ng-template naifTableCell="state" let-value="value" let-row="row">
              <naif-badge [status]="$any(value)">{{ row['said'] }}</naif-badge>
            </ng-template>
            <ng-template naifTableCell="memory" let-value="value">
              @if (value !== null) {
                @let c = capacity($any(value));
                <span dir="ltr"
                  >{{ c.value }} <span class="naif-datagrid__unit">{{ c.unit }}</span></span
                >
              } @else {
                <span class="naif-datagrid__empty">—</span>
              }
            </ng-template>
            <ng-template naifTableCell="build" let-value="value">
              <span class="naif-datagrid__mono">{{ value }}</span>
            </ng-template>
          </naif-table>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yükleniyor ve boş"
        description="Solda ilk yükleme: başlığın altında 2 px çizgi, satırların yerinde 'Loading items…'. Sağda boş tablo, uygulamanın cümlesiyle. Başlık her iki durumda yerinde kalır (§19)."
      >
        <ng-template>
          <div class="pair">
            <naif-table label="Hosts, loading" [columns]="columns" [rows]="[]" loading />
            <naif-table
              label="Hosts, empty"
              [columns]="columns"
              [rows]="[]"
              emptyText="No hosts in this cluster."
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dar alan"
        description="Tablo yerinden genişse çerçevenin içinde yana kayar; kayan bölge adını taşır ve klavyeyle odak alır."
      >
        <ng-template>
          <div class="narrow">
            <naif-table label="Hosts, narrow" [columns]="narrowColumns" [rows]="hosts" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTable"
        [rows]="[
          ['naif-table', 'component', '—', 'Basit tablo; büyüğü naif-datagrid'],
          [
            'columns',
            'NaifTableColumn[]',
            '—',
            '{ key, label, align?: start | center | end, width? }',
          ],
          ['rows', 'Record<string, unknown>[]', '—', 'Hücre row[key]'],
          ['hover', 'boolean', 'false', 'İmlecin altındaki satır surface-hover'],
          ['striped', 'boolean', 'false', 'UIStruct API’si; çizmez (K-53)'],
          ['loading', 'boolean', 'false', 'Başlık altında çizgi; satır yoksa Loading items…'],
          ['emptyText', 'string', 'No data', 'Satır yokken naif-empty-state'],
          ['label', 'string', 'Table', 'Tablonun adı'],
          ['rowState', '(row, i) => hover | null', 'null', 'Belge için sabit hâl'],
          [
            '[naifTableCell]',
            'ng-template',
            '—',
            'Kolonun hücresi; bağlam: $implicit ve row satır, value, column',
          ],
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
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .narrow {
        max-inline-size: 280px;
      }
      @media (max-width: 1080px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class TableSection {
  protected readonly hosts = HOSTS;
  protected readonly columns: NaifTableColumn[] = [
    { key: 'name', label: 'Host' },
    { key: 'state', label: 'State' },
    { key: 'vms', label: 'VMs' },
    { key: 'memory', label: 'Memory used', align: 'end' },
    { key: 'build', label: 'OS build' },
  ];
  protected readonly narrowColumns: NaifTableColumn[] = [
    { key: 'name', label: 'Host' },
    { key: 'said', label: 'State' },
    { key: 'vms', label: 'VMs' },
    { key: 'build', label: 'OS build' },
  ];
  protected readonly capacity = (bytes: number) => naifCapacity(bytes);
  protected readonly hoverSecond = (_row: NaifTableRow, i: number) => (i === 1 ? 'hover' : null);
}
