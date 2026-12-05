import { ChangeDetectionStrategy, Component, Directive, forwardRef, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NaifCascadeColumn,
  NaifCascadeHost,
  NaifCascadeOption,
  NaifCascadeSelect,
  NaifDatepicker,
  NaifDatetimePicker,
  NaifField,
  NaifTimeRange,
  NaifTimeRangePicker,
  NaifTreeId,
  NaifTreeNodeData,
  NaifTreeSelect,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One picker shown in one state: hover, focus and open are held by data-naif-state. */
interface Shown<T> {
  label: string;
  force: 'hover' | 'focus' | 'open' | null;
  control: FormControl<T>;
  error?: string;
  hint?: string;
  required?: boolean;
  reason?: string;
}

function states<T>(
  name: string,
  empty: T,
  filled: T,
  error: string,
  hint: string,
  reason: string,
): Shown<T>[] {
  const make = (value: T, disabled = false) =>
    new FormControl({ value, disabled }) as FormControl<T>;
  return [
    { label: `${name} · rest`, force: null, control: make(empty) },
    { label: `${name} · hover`, force: 'hover', control: make(empty) },
    { label: `${name} · focus`, force: 'focus', control: make(filled) },
    { label: `${name} · filled`, force: null, control: make(filled), hint },
    { label: `${name} · error`, force: null, control: make(empty), error, required: true },
    { label: `${name} · disabled`, force: null, control: make(filled, true) },
    { label: `${name} · unauthorised`, force: null, control: make(filled, true), reason },
  ];
}

const N = (
  id: string,
  kind: string,
  children?: NaifTreeNodeData[],
  over: Partial<NaifTreeNodeData> = {},
): NaifTreeNodeData => ({ id, kind, label: id, ...over, ...(children ? { children } : {}) });

/** Where a VM may be placed: datacenters, clusters, their hosts. */
const INVENTORY: NaifTreeNodeData[] = [
  N('DC1', 'datacenter', [
    N('DC1.Prd.CL.01', 'cluster', [N('HV-DC1-A01', 'host'), N('HV-DC1-A02', 'host')]),
  ]),
  N('DC2', 'datacenter', [
    N('DC2.Prd.CL.01', 'cluster', [
      N('Nodes', 'group', [
        N('HV-DC2-N01', 'host'),
        N('HV-DC2-N02', 'host'),
        N('HV-DC2-N03', 'host', undefined, { status: 'warning', statusText: 'Memory 81%' }),
      ]),
    ]),
    N('DC2.TnD.CL.01', 'cluster', [N('HV-DC2-T01', 'host')]),
  ]),
];

/** A NIC's port group: the switch, an uplink set where there is one, the group. */
const NETWORKS: NaifCascadeOption[] = [
  {
    label: 'VS-Prod',
    children: [
      { label: 'PG-App-210', value: 'pg-app-210' },
      { label: 'PG-DB-220', value: 'pg-db-220' },
      { label: 'PG-Web-230', value: 'pg-web-230' },
    ],
  },
  {
    label: 'VS-Mgmt',
    children: [
      {
        label: 'Uplink set A',
        children: [
          { label: 'PG-OOB-10', value: 'pg-oob-10' },
          { label: 'PG-vMotion-11', value: 'pg-vmotion-11' },
        ],
      },
      { label: 'PG-Mgmt-20', value: 'pg-mgmt-20' },
    ],
  },
  { label: 'PG-Isolated', value: 'pg-isolated' },
];

/**
 * A page's own cascade host (UIStruct's `StrctCascadeHost`): a column drawn
 * by the page asks it what is chosen and tells it what was picked.
 */
@Directive({
  selector: '[appPortGroupHost]',
  exportAs: 'portGroupHost',
  providers: [{ provide: NaifCascadeHost, useExisting: forwardRef(() => PortGroupHost) }],
})
export class PortGroupHost extends NaifCascadeHost {
  readonly chosen = signal<unknown>('pg-vmotion-11');

  pick(value: unknown): void {
    this.chosen.set(value);
  }

  isSelected(value: unknown): boolean {
    return this.chosen() === value;
  }
}

/**
 * Decision K-51: the pickers UIStruct has — a date, a date and a time, a
 * chart's time range, a choice from a tree and one from nested groups.
 * Each sits in naif-field as an input does; their panels are layers.
 */
@Component({
  selector: 'app-picker-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ReactiveFormsModule,
    NaifField,
    NaifCascadeColumn,
    NaifCascadeSelect,
    NaifDatepicker,
    NaifDatetimePicker,
    NaifTimeRangePicker,
    NaifTreeSelect,
    PortGroupHost,
  ],
  template: `
    <section class="component" id="datepicker" aria-labelledby="datepicker-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Datepicker</div>
      <h2 id="datepicker-h" class="component__title">Datepicker</h2>
      <p class="component__lead">
        Tarih, alanın plakasında salt okunur bir input ve bir takvim butonu. Değer ISO tarihidir
        (<code>yyyy-mm-dd</code>); plaka onu uygulamanın dilinde yazar. Takvim plakanın altında bir
        katmandır: ayıyla adlanan, modal olmayan bir dialog ve içinde ARIA grid'i. Klavye günü odağı
        alır; seçim ya da Esc odağı input'a geri verir. Ay ve gün adları Intl'den, haftanın ilk günü
        yerel ayardan gelir.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Gün</b>32 px kare; bugün 600 + altında 2 px işaret</p>
        <p class="nf-note">
          <b>Seçili</b><code>fill-accent-plate</code> + accent yazı, 500 · hover
          <code>surface-hover</code>
        </p>
        <p class="nf-note">
          <b>Klavye</b>← → gün · ↑ ↓ hafta · Home/End haftanın uçları · PgUp/PgDn ay, Shift ile yıl
          · Enter seçer · Esc vazgeçer
        </p>
        <p class="nf-note">
          <b>Erişilebilirlik</b><code>dialog</code> + <code>grid</code>, gün <code>gridcell</code>;
          seçili <code>aria-selected</code>, bugün
          <code>aria-current="date"</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Açık takvim"
        description="Takvim plakanın 6 px altında; kenarı yok, paspartusu var. Seçili gün soluk çini mavisi plaka, bugün kalın ve altı işaretli; ay dışındaki günler sessiz. Burada takvim yerinde çizildi (inline); gerçek kullanımda üst katmanda açılır."
      >
        <ng-template>
          <div class="open open--calendar">
            <naif-field label="Maintenance window starts">
              <naif-datepicker inline [formControl]="maintenance" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Durumlar"
        description="Alanın bütün hâlleri; hover ve odak burada data-naif-state ile sabitlendi. Zorunlu alan etiketinin ardında sessiz bir yıldız taşır; ekran okuyucuya aria-required söyler. Yetkisiz alan kapalı görünür ama input ve buton odak alır; gerekçe Naif tooltip'indedir."
      >
        <ng-template>
          <div class="grid">
            @for (s of dates; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [required]="!!s.required"
                [attr.data-naif-state]="s.force"
              >
                <naif-datepicker [formControl]="s.control" [disabledReason]="s.reason ?? ''" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Formda"
        description="Gerçek bir takvim: input'a ya da butona basın, ya da odaklayıp ↓'ye basın. Reaktif forma ControlValueAccessor ile bağlıdır; değer altta."
      >
        <ng-template>
          <div class="live">
            <naif-field label="Certificate expires" hint="The day the renewal is due.">
              <naif-datepicker [formControl]="expires" />
            </naif-field>
            <p class="readout">
              value <code>{{ expires.value || '—' }}</code>
            </p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Üç boy"
        description="Boyu kontrolün kendisi taşır: size verilince alan onunla çizilir; verilmezse alanın ya da çevresindeki naifControlSize'ın boyu geçer."
      >
        <ng-template>
          <div class="grid">
            @for (z of dateSizes; track z.size) {
              <naif-field [label]="z.label">
                <naif-datepicker [size]="z.size" [formControl]="z.control" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDatepicker"
        [rows]="[
          ['value', 'string', '—', 'ISO tarih, yyyy-mm-dd; formControl ve ngModel bağlanır'],
          ['placeholder', 'string', 'Select a date', 'Boşken; alanın sessiz mürekkebi'],
          ['weekStart', '0–6 | null', 'yerel ayar', '0 pazar, 1 pazartesi'],
          ['monthNames / weekdayNames', 'string[] | null', 'Intl', 'Kısa adlar; boş: Intl'],
          ['weekdayNamesFull', 'string[] | null', 'Intl', 'Sütun başlığının okunan adı'],
          ['prevMonthLabel / nextMonthLabel', 'string', 'Previous / Next month', 'Ay butonları'],
          ['openLabel', 'string', 'Open calendar', 'Takvim butonunun adı'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; input ve buton odak alır, takvim açılmaz',
          ],
          ['inline', 'boolean', 'false', 'Takvimi yerinde açık çizer; belge ve test'],
          ['toggle() / close() / pick(iso)', '—', '—', 'Sayfadan açar, kapatır, seçer'],
          [
            'NAIF_DP_MONTHS · NAIF_DP_DOW · NAIF_DP_DOW_FULL',
            'string[]',
            '—',
            'UIStruct’ın İngilizce ay ve gün adları; monthNames ve weekdayNames’e verilir',
          ],
          ['naifDpPad(n)', 'string', '—', 'İki haneye doldurur: 4 → 04'],
        ]"
      />
    </section>

    <section class="component" id="datetime-picker" aria-labelledby="datetime-picker-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Datetime picker</div>
      <h2 id="datetime-picker-h" class="component__title">Datetime picker</h2>
      <p class="component__lead">
        Tarih ve saat tek plakada: tarihin takvimi ve ardında saat ile dakikanın iki seçimi. Değer
        kullanıcının saatindedir (<code>yyyy-mm-ddTHH:mm</code>), saat 24 saatliktir ve her dilde
        soldan sağa okunur. <code>minuteStep</code> dakikaları seyreltir; adımda olmayan bir dakika
        geldiyse listede kalır, değer sessizce değişmez.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Saat</b>mono, <code>dir="ltr"</code>; iki native select</p>
        <p class="nf-note">
          <b>Parça</b>hover <code>fill-plate-pressed</code> · odak
          <code>fill-accent-plate-pressed</code>
        </p>
        <p class="nf-note"><b>Gün yokken</b>saat seçilse de değer boş kalır</p>
      </div>

      <app-demo
        letter="A"
        heading="Açık takvim ve saat"
        description="Takvim tarihin; saat ve dakika plakada kalır. Gün seçmek saati korur, saati değiştirmek günü."
      >
        <ng-template>
          <div class="open open--calendar open--wide">
            <naif-field label="Snapshot at">
              <naif-datetime-picker inline [minuteStep]="15" [formControl]="snapshot" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Durumlar"
        description="Alanın hâlleri; dakika adımı 15. Saat ve dakika plakanın içinde ayrı odaklanır, odakları plakadan bir ton koyu soluk çini mavisidir. Yetkisizken tarih ve takvim butonu odak alır ve gerekçeyi Naif tooltip'inde söyler; saat ve dakika kapalıdır."
      >
        <ng-template>
          <div class="grid">
            @for (s of datetimes; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [required]="!!s.required"
                [attr.data-naif-state]="s.force"
              >
                <naif-datetime-picker
                  [formControl]="s.control"
                  [minuteStep]="15"
                  [disabledReason]="s.reason ?? ''"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDatetimePicker"
        [rows]="[
          ['value', 'string', '—', 'yyyy-mm-ddTHH:mm, kullanıcının saati'],
          ['minuteStep', 'number', '1', 'Dakika listesinin adımı'],
          ['hourLabel / minuteLabel', 'string', 'Hour / Minute', 'İki seçimin adı'],
          ['placeholder', 'string', 'Select a date', 'Boşken'],
          ['weekStart · monthNames · …', '—', 'Intl', 'Datepicker ile aynı'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; input ve buton odak alır, saat ve dakika kapalı',
          ],
          ['inline', 'boolean', 'false', 'Takvimi yerinde açık çizer; belge ve test'],
        ]"
      />
    </section>

    <section class="component" id="time-range" aria-labelledby="time-range-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Time range</div>
      <h2 id="time-range-h" class="component__title">Time range</h2>
      <p class="component__lead">
        Bir grafiğin asıldığı zaman aralığı: aralığı söyleyen bir buton ve bir katman — hızlı
        aralıklar ve mutlak bir başlangıç ile bitiş. Hızlı aralık hemen şimdiye göre çözülür ve
        kimliğini taşır; sayfa kendi yenilemesinde <code>refresh()</code> ile yeniden çözer. Mutlak
        aralık iki uç da zaman olunca ve başlangıç önce gelince uygulanır. Zamanlar kullanıcının
        saatinde; butonun tooltip'i aralığı UTC olarak söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Buton</b>plaka; <code>clock</code> + söz + <code>chev-d</code></p>
        <p class="nf-note">
          <b>Hızlı</b>32 px satır; geçerli olan 500 + <code>check</code>,
          <code>aria-pressed</code>
        </p>
        <p class="nf-note">
          <b>Mutlak</b>iki <code>datetime-local</code>, <code>dir="ltr"</code>; sıra hatası "To"
          alanında
        </p>
        <p class="nf-note">
          <b>Erişilebilirlik</b>modal olmayan <code>dialog</code>; Esc geri verir
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Açık panel"
        description="Solda hızlı aralıklar, menü satırları gibi; geçerli olan kalın ve onaylı. Sağda mutlak aralık. Burada panel yerinde çizildi."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Açık zaman aralığı">
            <div class="open open--range">
              <naif-time-range inline [(range)]="lastHour" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Buton"
        description="Aralık yokken bir istek, hızlı aralıkta adı, mutlak aralıkta iki zaman — soldan sağa. Mutlak aralığın tooltip'i UTC karşılığını söyler. Araç çubuğunda sm boyu."
      >
        <ng-template>
          <div class="row">
            <naif-time-range [(range)]="noRange" />
            <naif-time-range [(range)]="quick" />
            <naif-time-range [(range)]="absolute" />
            <naif-time-range size="sm" [(range)]="quickSmall" />
          </div>
          <p class="readout">
            applied <code>{{ appliedText() }}</code>
          </p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTimeRangePicker"
        [rows]="[
          ['range', 'NaifTimeRange | null', 'null', 'İki yönlü; from, to, presetId'],
          ['presets', 'NaifTimeRangePreset[]', '15 dk … 30 gün', 'Hızlı aralıklar: id, label, ms'],
          ['size', 'sm | md', 'md', 'Araç çubuğunda sm'],
          ['align', 'start | end', 'start', 'Panelin butona hizası'],
          ['dialogLabel · quickLabel · absoluteLabel', 'string', 'Naif’in sözleri', 'Başlıklar'],
          ['fromLabel · toLabel · applyLabel', 'string', 'From · To · Apply', 'Mutlak aralık'],
          ['invalidLabel', 'string', '“From” must be before “To”.', 'Sıra hatası'],
          ['inline', 'boolean', 'false', 'Paneli yerinde açık çizer; belge ve test'],
          ['(applied)', 'NaifTimeRange', '—', 'Bir aralık uygulandı'],
          ['refresh()', '—', '—', 'Hızlı aralığı şimdiye göre yeniden çözer'],
        ]"
      />
    </section>

    <section class="component" id="tree-select" aria-labelledby="tree-select-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Tree select</div>
      <h2 id="tree-select-h" class="component__title">Tree select</h2>
      <p class="component__lead">
        Bir ağaçtan seçim: tetikleyici seçili düğümün yolunu yazar, paneli Naif'in envanter ağacını
        taşıyan bir katmandır. Açılışta seçili düğümün dalı açıktır ve odak ondadır; ağacın kendi
        tuşları çalışır. Grup düğümü (Nodes, Storage) bir nesne değil bir başlıktır: açılır,
        kapanır, seçilmez. Değer düğümün kimliğidir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Tetikleyici</b><code>combobox</code>, <code>aria-haspopup="tree"</code>
        </p>
        <p class="nf-note"><b>Panel</b>en az plakanın genişliği; en çok listbox yüksekliği</p>
        <p class="nf-note"><b>Temizle</b>flat ×, chevron'un önünde</p>
      </div>

      <app-demo
        letter="A"
        heading="Açık panel"
        description="Seçili konağın dalı açık, satırı seçili. Ağaç Naif'in ağacıdır: durum noktası, sayılar ve klavyesiyle. Burada panel yerinde çizildi."
      >
        <ng-template>
          <div class="open open--tree">
            <naif-field label="Move to host">
              <naif-tree-select inline [nodes]="inventory" [formControl]="host" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Durumlar"
        description="Alanın hâlleri; hover, odak ve açık hâl data-naif-state ile sabitlendi. Açıkken plaka odağın tonunu alır, chevron yukarı döner (K-9). Yetkisiz tetikleyici odak alır, açılmaz; gerekçe Naif tooltip'indedir."
      >
        <ng-template>
          <div class="grid">
            @for (s of trees; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [required]="!!s.required"
                [attr.data-naif-state]="s.force"
              >
                <naif-tree-select
                  [nodes]="inventory"
                  [formControl]="s.control"
                  clearable
                  [disabledReason]="s.reason ?? ''"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTreeSelect"
        [rows]="[
          ['value', 'NaifTreeId | null', 'null', 'Seçili düğümün id’si; formControl ve ngModel'],
          ['nodes', 'NaifTreeNodeData[]', '[]', 'Ağacın kökleri, ağacın verisi'],
          ['placeholder', 'string', 'Select…', 'Seçim yokken'],
          ['clearable', 'boolean', 'false', 'Değeri boşaltan ×'],
          ['emptyText', 'string', 'No items', 'Düğüm yokken panelin satırı'],
          ['clearLabel', 'string', 'Clear selection', '×’in adı'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odak alır, açılmaz, değer kalır',
          ],
          ['inline', 'boolean', 'false', 'Paneli yerinde açık çizer; belge ve test'],
          [
            'openPanel() / closePanel() / toggle()',
            '—',
            '—',
            'Sayfadan açar ve kapatır; kapalıyken ya da yerinde çizilmişken açmaz',
          ],
        ]"
      />
    </section>

    <section class="component" id="cascade-select" aria-labelledby="cascade-select-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Cascade select</div>
      <h2 id="cascade-select-h" class="component__title">Cascade select</h2>
      <p class="component__lead">
        İç içe gruplardan bir yaprak: sanal anahtarın altında bir port grubu, kümenin altında bir
        konak. Panel grupların bir sütunudur; her grup kendi sütununu yanında açar, her sütun
        paspartulu bir katman. Grup bir menü açan <code>menuitem</code>'dır, yaprak bir
        <code>menuitemradio</code>. İşaretçi gruba gelince sütunu açar; → (sağdan sola ←) içine
        girer, ← geri gelir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Sütun</b>menü sheet'i; alt sütun satırının hizasında, bir paspartu öte
        </p>
        <p class="nf-note">
          <b>Satır</b>32 px; grup <code>chev-r</code>, açık grup <code>surface-hover</code> · seçili
          yaprak 500 + <code>check</code>
        </p>
        <p class="nf-note">
          <b>Klavye</b>↑ ↓ döner · Home/End · → açar · ← döner · Enter, Space · Esc · Tab
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Açık sütunlar"
        description="Seçili yaprağın yolu açık: anahtar, yukarı bağlantı kümesi, port grubu. Burada sütunlar yerinde çizildi; gerçek kullanımda her biri üst katmanda, açtığı satırın yanındadır."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Açık kademeli seçim">
            <div class="open open--cascade">
              <naif-field label="Port group">
                <naif-cascade-select inline [options]="networks" [formControl]="portGroup" />
              </naif-field>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Durumlar"
        description="Alanın hâlleri; hover, odak ve açık hâl data-naif-state ile sabitlendi. Tetikleyici yalnız yaprağın adını yazar. Yetkisiz tetikleyici odak alır, açılmaz; gerekçe Naif tooltip'indedir."
      >
        <ng-template>
          <div class="grid">
            @for (s of cascades; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [required]="!!s.required"
                [attr.data-naif-state]="s.force"
              >
                <naif-cascade-select
                  [options]="networks"
                  [formControl]="s.control"
                  [disabledReason]="s.reason ?? ''"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Boylar"
        description="Alanın dışında tek başına duran tetikleyici kendi plakasıdır; size butonların üç boyunu alır: sm 28, md 32, lg 40 px. Bir alanın içinde boyu alanınkidir, bir [naifControlSize] içinde onunki."
      >
        <ng-template>
          <div class="sizes" lang="en">
            @for (z of cascadeSizes; track z.size) {
              <label class="nf-label" [for]="'cascade-size-' + z.size">{{ z.label }}</label>
              <naif-cascade-select
                [id]="'cascade-size-' + z.size"
                [size]="z.size"
                [options]="networks"
                [formControl]="z.control"
              />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sütun tek başına"
        description="naif-cascade-column seçimin sütunudur; sayfa onu kendi NaifCascadeHost’unun altında da çizebilir. Sütun neyin seçili olduğunu ve neyin seçildiğini host’a sorar ve söyler: isSelected ve pick. Burada sütun yerinde çizildi (inline) ve seçili yaprağın yolu açık; gerçek kullanımda [naifOverlay] ile bir tetikleyicinin yanına konur, grubun sütunu kendi katmanında açılır."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Tek başına sütun">
            <div class="open open--column" appPortGroupHost #ports="portGroupHost" lang="en">
              <p id="cascade-column-name" class="nf-label">VS · port group</p>
              <naif-cascade-column
                inline
                ariaLabelledby="cascade-column-name"
                [items]="networks"
                [focusOnOpen]="false"
              />
            </div>
          </div>
          <p class="readout">
            <span lang="tr">Host’un seçimi</span>
            <code>{{ ports.chosen() }}</code>
          </p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifCascadeSelect"
        [rows]="[
          ['value', 'unknown', 'null', 'Seçili yaprağın value’su; formControl ve ngModel'],
          ['options', 'NaifCascadeOption[]', '[]', 'label, value ya da children'],
          ['placeholder', 'string', 'Select…', 'Seçim yokken'],
          ['emptyText', 'string', 'No items', 'Boş sütunun satırı'],
          ['compareWith', '(a, b) => boolean', '===', 'Nesne değerlerinde kimlik'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odak alır, açılmaz, değer kalır',
          ],
          [
            'size',
            'sm | md | lg',
            '—',
            'Tek başına plakanın boyu; boşsa alanın ya da [naifControlSize]’ın',
          ],
          ['inline', 'boolean', 'false', 'Sütunları yerinde açık çizer; belge ve test'],
          ['toggle() / close() / pick(value)', '—', '—', 'Sayfadan'],
          ['openPanel() / closePanel()', '—', '—', 'Açar, kapatır; closePanel UIStruct’ın adı'],
          ['isSelected(value)', 'boolean', '—', 'Yaprak seçili mi (NaifCascadeHost)'],
        ]"
      />

      <app-api-table
        of="NaifCascadeColumn · NaifCascadeHost"
        [rows]="[
          ['naif-cascade-column', 'component', '—', 'role=menu; açık grubun sütunu yanında'],
          ['items', 'NaifCascadeOption[]', 'zorunlu', 'Satırlar: yapraklar ve grupları'],
          ['submenu', 'boolean', 'false', 'Grubun sütunu; ← back ister'],
          [
            'focusOnOpen',
            'boolean',
            'true',
            'Açılınca odak ilk satıra: tuşların yolu; işaretçinin değil',
          ],
          ['ariaLabelledby', 'string', '—', 'Sütunu adlandıranın id’si'],
          ['emptyText', 'string', 'No items', 'Satır yokken'],
          ['inline', 'boolean', 'false', 'Yerinde, katmansız; belge ve test'],
          [
            '(closed) · (close)',
            'void',
            '—',
            'Esc ya da Tab: bütün seçim kapanmalı; close UIStruct’ın adı',
          ],
          ['(back)', 'void', '—', 'submenu’de ← (sağdan sola →)'],
          [
            'NaifCascadeHost',
            'abstract class',
            '—',
            'pick(value), isSelected(value); sütunun üstünde sağlanır',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        align-items: start;
        gap: 22px 16px;
      }
      @media (max-width: 900px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .open {
        max-width: 300px;
      }
      .open--calendar {
        padding-bottom: 300px;
      }
      .open--wide {
        max-width: 360px;
      }
      .open--range {
        max-width: none;
      }
      .open--tree {
        padding-bottom: 260px;
      }
      .open--cascade {
        width: 640px;
        max-width: none;
        padding-bottom: 150px;
      }
      .open--cascade naif-field {
        max-width: 300px;
      }
      .open--column {
        width: 640px;
        max-width: none;
        padding-bottom: 8px;
      }
      /* The column's mat is the ground's: its name stands clear of it. */
      .open--column > .nf-label {
        margin: 0 0 14px;
      }
      /* As wide as its words, as a layer is. */
      .open--column > naif-cascade-column {
        width: max-content;
      }
      .sizes {
        display: grid;
        grid-template-columns: max-content minmax(0, 260px);
        align-items: center;
        gap: 12px 16px;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 16px;
      }
      .live {
        max-width: 320px;
      }
      .readout {
        display: flex;
        align-items: center;
        gap: 16px;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      .readout code {
        color: var(--nf-text-secondary);
      }
    `,
  ],
})
export class PickerSection {
  protected readonly maintenance = new FormControl('2026-12-08');
  protected readonly expires = new FormControl('');
  protected readonly dateSizes = (['sm', 'md', 'lg'] as const).map((size) => ({
    size,
    label: `Window starts · ${size === 'sm' ? 'small' : size === 'md' ? 'medium' : 'large'}`,
    control: new FormControl('2026-12-08'),
  }));
  protected readonly dates = states(
    'Window starts',
    '',
    '2026-12-08',
    'Choose the first day of the window.',
    'Times are in your time zone.',
    'Requires Maintenance Admin role',
  );

  protected readonly snapshot = new FormControl('2026-12-08T22:30');
  protected readonly datetimes = states(
    'Snapshot at',
    '',
    '2026-12-08T22:30',
    'Choose when the snapshot is taken.',
    'Every 15 minutes.',
    'Requires Backup Admin role',
  );

  private readonly hour = 3_600_000;
  protected readonly lastHour = signal<NaifTimeRange | null>({
    from: new Date(Date.UTC(2026, 11, 4, 9, 0)),
    to: new Date(Date.UTC(2026, 11, 4, 10, 0)),
    presetId: '1h',
  });
  protected readonly noRange = signal<NaifTimeRange | null>(null);
  protected readonly quick = signal<NaifTimeRange | null>({
    from: new Date(Date.UTC(2026, 11, 3, 10, 0)),
    to: new Date(Date.UTC(2026, 11, 4, 10, 0)),
    presetId: '24h',
  });
  protected readonly absolute = signal<NaifTimeRange | null>({
    from: new Date(Date.UTC(2026, 11, 3, 22, 0)),
    to: new Date(Date.UTC(2026, 11, 3, 22, 0) + 8 * this.hour),
  });
  protected readonly quickSmall = signal<NaifTimeRange | null>({
    from: new Date(Date.UTC(2026, 11, 4, 9, 45)),
    to: new Date(Date.UTC(2026, 11, 4, 10, 0)),
    presetId: '15m',
  });
  protected readonly appliedText = (): string => {
    const r = this.noRange();
    return r ? `${r.from.toISOString()} → ${r.to.toISOString()}` : '—';
  };

  protected readonly inventory = INVENTORY;
  protected readonly host = new FormControl<NaifTreeId | null>('HV-DC2-N02');
  protected readonly trees: Shown<NaifTreeId | null>[] = [
    ...states<NaifTreeId | null>(
      'Move to host',
      null,
      'HV-DC2-N02',
      'Choose a host in the cluster.',
      'The VM moves live.',
      'Requires Compute Operator role',
    ),
    { label: 'Move to host · open', force: 'open', control: new FormControl('HV-DC1-A01') },
  ];

  protected readonly networks = NETWORKS;
  protected readonly portGroup = new FormControl<unknown>('pg-oob-10');
  protected readonly cascadeSizes = (['sm', 'md', 'lg'] as const).map((size) => ({
    size,
    label: `${size} · ${{ sm: 28, md: 32, lg: 40 }[size]} px`,
    control: new FormControl<unknown>('pg-web-230'),
  }));
  protected readonly cascades: Shown<unknown>[] = [
    ...states<unknown>(
      'Port group',
      null,
      'pg-db-220',
      'Choose a port group.',
      'VLAN 220.',
      'Requires Network Admin role',
    ),
    { label: 'Port group · open', force: 'open', control: new FormControl<unknown>('pg-mgmt-20') },
  ];
}
