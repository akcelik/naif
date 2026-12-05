import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  NaifButton,
  NaifDatagrid,
  NaifDatagridBulkAction,
  NaifDatagridBulkEvent,
  NaifDatagridCell,
  NaifDatagridColumn,
  NaifDatagridFilter,
  NaifDatagridFooter,
  NaifDatagridId,
  NaifDatagridQuery,
  NaifDatagridRowAction,
  NaifDatagridRowMenu,
  NaifDatagridSort,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifPlacement,
  NaifProblem,
  NaifStatus,
  NaifStatusState,
  naifCapacity,
  naifDatagridSort,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A virtual machine as the examples have it. */
interface Task {
  id: string;
  task: string;
  target: string;
  result: string;
  at: string;
}

interface Vm {
  id: string;
  name: string;
  os: string;
  state: 'Running' | 'Off' | 'Saved';
  host: string | null;
  vcpu: number;
  /** CPU and memory demand, percent; none while the VM is not running. */
  cpu: number | null;
  memory: number;
  demand: number | null;
  /** Bytes. */
  provisioned: number;
  used: number;
  /** Integration services settings that drifted from policy. */
  drift: number;
  /** For the states figure: the data is old. */
  stale?: boolean;
  /** For the states figure: the state it is drawn in. */
  shown?: string;
}

const GiB = 1024 ** 3;
const HOSTS = ['HV-DC2-N01', 'HV-DC2-N02', 'HV-DC2-N03', 'HV-DC2-N04'];
const OSES = ['Windows Server 2022', 'Windows Server 2019', 'Windows 11 Enterprise', 'RHEL 9.4'];

/** The eight machines of the reference page, as written there. */
const EXEMPLARS: Vm[] = [
  vm('BATCH-NGT-07', 'Windows Server 2022', 'Off', null, 4, null, 16, null, 300, 180, 1),
  vm('CBS-APP-01', 'Windows Server 2022', 'Running', 'HV-DC2-N01', 8, 34, 32, 61, 400, 212, 0),
  vm('CBS-APP-02', 'Windows Server 2022', 'Running', 'HV-DC2-N02', 8, 29, 32, 58, 400, 205, 0),
  vm('JUMP-ADM-02', 'Windows Server 2022', 'Running', 'HV-DC2-N01', 2, 6, 8, 37, 100, 41, 0),
  vm('MQ-PRD-01', 'RHEL 9.4', 'Running', 'HV-DC2-N04', 4, 12, 16, 41, 200, 96, 2),
  vm('RPT-PRD-02', 'Windows Server 2022', 'Running', 'HV-DC2-N02', 4, 22, 16, 52, 250, 118, 0),
  vm('SQL-PRD-01', 'Windows Server 2022', 'Running', 'HV-DC2-N03', 16, 71, 128, 88, 2048, 1444, 0),
  vm('WEB-DMZ-03', 'Windows Server 2019', 'Saved', 'HV-DC2-N02', 2, null, 8, null, 120, 48, 0),
];

function vm(
  name: string,
  os: string,
  state: Vm['state'],
  host: string | null,
  vcpu: number,
  cpu: number | null,
  memory: number,
  demand: number | null,
  provisionedGb: number,
  usedGb: number,
  drift: number,
): Vm {
  return {
    id: name.toLowerCase(),
    name,
    os,
    state,
    host,
    vcpu,
    cpu,
    memory,
    demand,
    provisioned: provisionedGb * GiB,
    used: usedGb * GiB,
    drift,
  };
}

/** A repeatable spread of numbers, so the book looks the same each time it opens. */
function spread(i: number, salt: number, span: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return Math.floor((x - Math.floor(x)) * span);
}

/**
 * `count` workstations of a VDI pool after the reference's eight: 23 of them
 * stopped and 7 drifted, so the fleet reads All 214 · Running 189 · Stopped
 * 25 · Drift 9.
 */
function pool(count: number, prefix = 'WKS-POOL', stopped = 23, drifted = 7): Vm[] {
  const out: Vm[] = [];
  for (let i = 0; i < count; i++) {
    const off =
      i % Math.max(1, Math.floor(count / stopped)) === 3 &&
      out.filter((v) => v.state !== 'Running').length < stopped;
    const cpu = off ? null : 3 + spread(i, 1, 62);
    out.push(
      vm(
        `${prefix}-${String(i + 1).padStart(count > 999 ? 4 : 3, '0')}`,
        OSES[spread(i, 2, OSES.length)],
        off ? 'Off' : 'Running',
        off ? null : HOSTS[spread(i, 3, HOSTS.length)],
        [2, 4, 4, 8][spread(i, 4, 4)],
        cpu,
        [8, 16, 16, 32][spread(i, 5, 4)],
        off ? null : 20 + spread(i, 6, 48),
        [100, 120, 200, 250][spread(i, 7, 4)],
        40 + spread(i, 8, 60),
        i % Math.floor(count / drifted) === 5 && out.filter((v) => v.drift).length < drifted
          ? 1
          : 0,
      ),
    );
  }
  return out;
}

const FLEET: Vm[] = [...EXEMPLARS, ...pool(206)];

const STATUS: Record<Vm['state'], NaifStatusState> = { Running: 'ok', Off: 'off', Saved: 'info' };

const capacity = (v: unknown) => naifCapacity(v as number, 'en');

/** The reference's columns: who, where, and the four measures in their groups. */
const COLUMNS: NaifDatagridColumn<Vm>[] = [
  { key: 'name', label: 'Name', sortable: true, strong: true, sub: (r) => r.os },
  { key: 'state', label: 'State', sortable: true },
  { key: 'host', label: 'Host', mono: true, sortable: true },
  { key: 'vcpu', label: 'vCPU', group: 'Compute', numeric: true, sortable: true },
  { key: 'cpu', label: 'CPU', group: 'Compute', meter: true, threshold: 70, sortable: true },
  { key: 'memory', label: 'Assigned', group: 'Memory', numeric: true, unit: 'GB', sortable: true },
  { key: 'demand', label: 'Demand', group: 'Memory', meter: true, threshold: 70, sortable: true },
  {
    key: 'provisioned',
    label: 'Provisioned',
    group: 'Storage',
    numeric: true,
    format: capacity,
    sortable: true,
  },
  { key: 'used', label: 'Used', group: 'Storage', numeric: true, format: capacity, sortable: true },
  {
    key: 'policy',
    label: 'Policy',
    group: 'Integration services',
    value: (r) => (r.drift ? `Drift · ${r.drift}` : 'Compliant'),
  },
];

const FILTERS: NaifDatagridFilter<Vm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => r.state === 'Running' },
  { id: 'stopped', label: 'Stopped', predicate: (r) => r.state !== 'Running' },
  { id: 'drift', label: 'Drift', tone: 'watch', predicate: (r) => r.drift > 0 },
];

const BULK: NaifDatagridBulkAction[] = [
  { id: 'migrate', label: 'Live migrate' },
  { id: 'policy', label: 'Apply IS policy' },
  { id: 'shutdown', label: 'Shut down', tone: 'danger' },
];

const byId = (r: Vm) => r.id;
const nameOf = (r: Vm) => r.name;

/** §12's datagrid: the operator's table, on a sheet, in five layers. */
@Component({
  selector: 'app-datagrid-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifDatagrid,
    NaifDatagridCell,
    NaifDatagridFooter,
    NaifDatagridRowAction,
    NaifDatagridRowMenu,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifStatus,
  ],
  template: `
    <section class="component" id="datagrid" aria-labelledby="datagrid-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Datagrid</div>
      <h2 id="datagrid-h" class="component__title">Datagrid</h2>
      <p class="component__lead">
        Bir veri listesi zeminden bir kâğıda çıkar ve yukarıdan aşağı beş katmanda okunur: araç
        çubuğu, yalnız bir şey seçilince gelen seçim bandı, şeritteki başlık, en silik çizgiyle
        kenardan kenara akan satırlar ve sayfaları taşıyan alt bant. Sayılar sağa yaslanır, birim
        sessizdir; eşiği geçen yalnız kendi hücresini boyar. Seçim, hover ve odak yalnız tonu
        değiştirir; canlı veri değerleri yerinde günceller, kullanıcı satırların üstündeyken hiçbir
        satırı yerinden oynatmaz. Beş yüz satıra kadar her şey tarayıcıda olur; ötesinde grid tek
        bir sorguyla sunucuya sorar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kâğıt</b><code>surface-sheet</code>, dört yanda <code>line-frame</code>
        </p>
        <p class="nf-note">
          <b>Araç çubuğu</b>iç boşluk 12 16, altında <code>line-row</code>; arama 260 px, sayaçlı
          segmented, sağda 32 px ghost ikonlar
        </p>
        <p class="nf-note">
          <b>Seçim bandı</b><code>surface-selected</code>, altında <code>line-selected</code>; iç
          boşluk 8 16; sayı mono 600
        </p>
        <p class="nf-note">
          <b>Başlık</b><code>surface-band</code>, altında <code>line-frame</code>; th 9 14, LABEL;
          sıralanan <code>text-primary</code> ↑ ↓
        </p>
        <p class="nf-note">
          <b>Gövde</b>td <code>grid-cell-y</code> 14 — rahat 11 / 14 px, sık 8 / 13 px
          (<code>type-cell</code>); ilk kolon solda 16; altında <code>line-row</code>, sonuncuda yok
        </p>
        <p class="nf-note">
          <b>Hücre</b>ad 500 + alt satır 12 <code>text-tertiary</code>; host, ID, yol mono 12.5;
          meter 48 + 10 + değer 32; boş değer —
        </p>
        <p class="nf-note">
          <b>Kolon grubu</b>ilk kolonun solunda <code>line-row</code>; seçili satırda
          <code>line-selected</code>
        </p>
        <p class="nf-note">
          <b>Alt bant</b><code>surface-band</code>, üstünde <code>line-frame</code>; 8 12 8 16,
          12.5; 28 px önceki / sonraki
        </p>
        <p class="nf-note">
          <b>Büyük veri</b>500 satıra kadar istemcide; ötesinde tek <code>(query)</code>. 20 satırı
          aşınca başlık yapışır, satırlar sheet içinde kayar
        </p>
        <p class="nf-note">
          <b>Yükleniyor</b>2 px <code>accent</code>, genişliğin %30'u, 1.2 s; 400 ms gecikme
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §12, §19; K-14, K-15, K-17</p>
      </div>

      <app-demo
        letter="A"
        heading="Sanal makineler"
        description="214 VM: arama, sayaçlı filtre (sorunlu Drift durum renginde), iki seçili satır ve bandı, ada göre sıralı kolon, kapalı bir VM, eşiği geçmiş hücreler, satır eylemleri ve sayfalar. Gerçek: arayın, süzün, sıralayın, seçin, ⋯ menüsünü açın. Provisioned kolonu kolonlar menüsünde kapalı; açılınca tablo sheet içinde yana kayar."
      >
        <ng-template>
          <naif-datagrid
            label="Virtual machines"
            noun="virtual machines"
            [columns]="columns"
            [rows]="fleet"
            [trackBy]="byId"
            [rowName]="nameOf"
            selectable
            [(selection)]="selected"
            [bulkActions]="bulk"
            (bulkAction)="onBulk($event)"
            searchable
            searchLabel="Filter virtual machines"
            searchPlaceholder="Filter by name, host or OS"
            [filters]="filters"
            [(sort)]="sort"
            [(hiddenColumns)]="hidden"
            [pageSize]="8"
          >
            <ng-template naifDatagridCell="state" let-r>
              <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
            </ng-template>
            <ng-template naifDatagridCell="policy" let-r>
              @if (r.drift) {
                <naif-status state="watch">Drift · {{ r.drift }}</naif-status>
              } @else {
                <span class="quiet">Compliant</span>
              }
            </ng-template>
            <ng-template naifDatagridRowAction let-r>
              <naif-dropdown naifDatagridRowMenu [title]="'VM · ' + r.name" [placement]="menuAt">
                <button naifDropdownItem icon="console" (click)="ran('Open console', r)">
                  Open console
                </button>
                <button
                  naifDropdownItem
                  icon="migrate"
                  [disabledReason]="r.state === 'Running' ? '' : 'not running'"
                  (click)="ran('Live migrate…', r)"
                >
                  Live migrate…
                </button>
                <button naifDropdownItem icon="ckpt" (click)="ran('Create checkpoint', r)">
                  Create checkpoint
                </button>
                <naif-dropdown-divider />
                @if (r.state === 'Running') {
                  <button naifDropdownItem icon="power" critical (click)="ran('Shut down…', r)">
                    Shut down…
                  </button>
                } @else {
                  <button naifDropdownItem icon="start" (click)="ran('Start', r)">Start</button>
                }
                <button naifDropdownItem icon="stop" disabledReason="operator only">
                  Turn off
                </button>
              </naif-dropdown>
            </ng-template>
            <span naifDatagridFooter>tick on each bar = 70% guardrail</span>
          </naif-datagrid>
          <p class="log" aria-live="polite">
            <span class="log__key" lang="tr">Son eylem</span>
            <span class="mono">{{ last() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Sık yoğunluk"
        description='Aynı tablo data-naif-density="compact" altında: hücre 8 14, yazı 13 px. Grid&apos;in density girdisi kendi kutusuna aynı özniteliği yazar; araç çubuğundaki yoğunluk düğmesi onu değiştirir.'
      >
        <ng-template>
          <div data-naif-density="compact">
            <naif-datagrid
              label="Virtual machines, compact"
              noun="virtual machines"
              density="compact"
              [columns]="columns"
              [rows]="fleet"
              [trackBy]="byId"
              selectable
              [selection]="selected()"
              searchable
              searchLabel="Filter virtual machines"
              searchPlaceholder="Filter by name, host or OS"
              [filters]="filters"
              [sort]="{ key: 'cpu', dir: 'desc' }"
              [pageSize]="8"
            >
              <ng-template naifDatagridCell="state" let-r>
                <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
              </ng-template>
              <ng-template naifDatagridCell="policy" let-r>
                @if (r.drift) {
                  <naif-status state="watch">Drift · {{ r.drift }}</naif-status>
                } @else {
                  <span class="quiet">Compliant</span>
                }
              </ng-template>
            </naif-datagrid>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Kolon grupları"
        description="Ardışık kolonlar bir grup başlığı altında birleşir (scope=colgroup); grubun ilk kolonu solunda line-row taşır, başlıkta da gövdede de. Seçili satırda bu çizgiler line-selected olur."
      >
        <ng-template>
          <naif-datagrid
            class="narrow"
            label="Virtual machines by measure"
            [columns]="groupColumns"
            [rows]="groupRows"
            [trackBy]="byId"
            selectable
            [selection]="groupSelection"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sabit başlık"
        description="40 satır: 20'yi aşan grid sheet içinde kendi kaydırmasını alır, başlık band zemininde yapışık kalır. Tablo yatayda da kendi kaydırmasındadır ve kendi min-width'ini taşır. Varsayılan yükseklik 20 satırdır; burada 400 px."
      >
        <ng-template>
          <naif-datagrid
            label="Virtual machines, first 40"
            noun="virtual machines"
            [columns]="columns"
            [rows]="tallRows"
            [trackBy]="byId"
            maxHeight="400px"
            [(sort)]="tallSort"
          >
            <ng-template naifDatagridCell="state" let-r>
              <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
            </ng-template>
          </naif-datagrid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Yükleniyor"
        description="Solda ilk yükleme: satır alanı boştur, yalnız band altındaki çizgi ve kibarca söylenen 'Loading virtual machines…' görünür. Sağda yenileme: satırlar son veriyle kalır, alt bantta 'Refreshing…' yazar. 400 ms'den kısa yükleme hiçbir şey göstermez. Tekrar düğmesi iki yüklemeyi baştan oynatır."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              label="Virtual machines, first load"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="firstRows()"
              [trackBy]="byId"
              [loading]="firstLoading()"
              [pageSize]="4"
            />
            <naif-datagrid
              label="Virtual machines, refreshing"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="refreshRows()"
              [trackBy]="byId"
              [loading]="refreshLoading()"
              [pageSize]="4"
            />
          </div>
          <div class="actions">
            <button naif-button icon="refresh" (click)="replay()">Replay both loads</button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Boş ve eşleşme yok"
        description="Başlık satırı yerinde kalır. Solda koleksiyon boş: §19'un durum bileşeni, kesik glif kutusu ve başlığıyla; sağda arama ve filtre sonuç vermedi, tek satır ve sessiz bir Clear filter. Sayfa kendi cümlesini ve butonlarını naifDatagridEmpty şablonuna bir naif-state koyarak verir (Durumlar, §19)."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              label="Virtual machines, none yet"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="[]"
              [trackBy]="byId"
            />
            <naif-datagrid
              label="Virtual machines, no match"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="exemplars"
              [trackBy]="byId"
              searchable
              searchLabel="Filter virtual machines"
              [filters]="filters"
              [(search)]="noMatchSearch"
              [(filter)]="noMatchFilter"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Sunucu tarafı"
        description="1,284 VM: 500'ü aşan grid sıralamayı, filtreyi, aramayı ve sayfayı kendisi yapmaz; verileni gösterir ve her değişiklikte tek bir (query) çıkarır. Sorgular aşağıda yazılır; 'sunucu' 700 ms sonra yanıt verir, o arada çizgi akar."
      >
        <ng-template>
          <naif-datagrid
            label="Virtual machines in DC2"
            noun="virtual machines"
            mode="server"
            [columns]="smallColumns"
            [rows]="serverRows()"
            [total]="serverTotal()"
            [trackBy]="byId"
            [loading]="serverLoading()"
            searchable
            searchLabel="Filter virtual machines"
            searchPlaceholder="Filter by name or host"
            [filters]="serverFilters"
            [(sort)]="serverSort"
            [pageSize]="8"
            (query)="onQuery($event)"
          >
            <ng-template naifDatagridCell="state" let-r>
              <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
            </ng-template>
          </naif-datagrid>
          <ol class="queries" aria-label="Queries sent">
            @for (q of queries(); track q.at) {
              <li class="mono">
                <span class="queries__at">{{ q.at }}</span> {{ q.text }}
              </li>
            }
          </ol>
        </ng-template>
      </app-demo>

      <app-demo
        letter="H"
        heading="Satırın hâlleri"
        description="Dinlenen, imlecin altındaki, seçili, seçili ve imleçli, klavyenin odakladığı (içe dönük hâle, K-14), kapalı (halka, text-tertiary ve —), eşiği geçmiş (yalnız o hücre status-watch 500, meter dolgusu da) ve eski veri (kesik halka, gri değerler, as of). İmleç ve odak gereken hâller data-naif-state ile sabitlendi."
      >
        <ng-template>
          <naif-datagrid
            label="Row states"
            [columns]="stateColumns"
            [rows]="stateRows"
            [trackBy]="byId"
            selectable
            activatable
            [selection]="stateSelection"
            [rowState]="rowState"
            [rowTone]="rowTone"
          >
            <ng-template naifDatagridCell="state" let-r>
              <naif-status
                [state]="statusOf(r)"
                [stale]="!!r.stale"
                [asOf]="r.stale ? asOf : null"
                >{{ r.stale ? 'Unknown' : r.state }}</naif-status
              >
            </ng-template>
          </naif-datagrid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="I"
        heading="Canlı güncelleme"
        description="CPU'ya göre azalan sıralı on iki VM; başlatınca değerler saniyede bir değişir. İmleç satırların üstündeyken ya da odak satırlardayken sıra donar, değerler yerinde güncellenir; çıkınca sıralama yeniden uygulanır. Seçim kimlikle tutulur, hiç kaybolmaz."
      >
        <ng-template>
          <naif-datagrid
            label="Virtual machines, live"
            noun="virtual machines"
            density="compact"
            [columns]="liveColumns"
            [rows]="liveRows()"
            [trackBy]="byId"
            selectable
            [(selection)]="liveSelection"
            [(sort)]="liveSort"
          >
            <ng-template naifDatagridCell="state" let-r>
              <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
            </ng-template>
          </naif-datagrid>
          <div class="actions">
            <button naif-button [icon]="ticking() ? 'stop' : 'start'" (click)="toggleLive()">
              {{ ticking() ? 'Stop live updates' : 'Start live updates' }}
            </button>
            <span class="quiet" aria-live="polite">{{ ticks() }} updates</span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="J"
        heading="Sarılan kolon"
        description="Son görevler, 600 px'lik bir kâğıtta. Sonucun açıklaması wrap kolonudur: genişlik verilmeden kâğıda sığar ve satır satır sarar; tablo yana taşmaz. Öbür kolonlar tek satırda kalır."
      >
        <ng-template>
          <div class="tasks">
            <naif-datagrid
              label="Recent tasks"
              noun="tasks"
              density="compact"
              verticalAlign="top"
              [columns]="taskColumns"
              [rows]="tasks"
              [tools]="false"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="K"
        heading="Okunamadı"
        description="Başarısız okuma boş değildir (§19). İlk okuma düşerse hata satırların yerinde durur, “henüz yok” demez. Satırlar ekrandayken yenileme düşerse satırlar kalır ama gri ve eskidir: durum kesik halka, eşik rengi yok, üstte “as of” ve Retry now. Kısmi cevapta gelen satırlar canlıdır; üstteki satır hangi kaynağın, ne zamandan beri cevap vermediğini söyler."
      >
        <ng-template>
          <div class="failures">
            <naif-datagrid
              label="Virtual machines, first read failed"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="[]"
              [problem]="failedFirst"
            />
            <naif-datagrid
              label="Virtual machines, refresh failed"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="problemRows"
              [trackBy]="byId"
              [problem]="failedRefresh"
            >
              <ng-template naifDatagridCell="state" let-r>
                <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
              </ng-template>
            </naif-datagrid>
            <naif-datagrid
              label="Virtual machines, partial answer"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="problemRows"
              [trackBy]="byId"
              [problem]="partial"
            >
              <ng-template naifDatagridCell="state" let-r>
                <naif-status [state]="statusOf(r)">{{ r.state }}</naif-status>
              </ng-template>
            </naif-datagrid>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDatagrid"
        [rows]="[
          ['naif-datagrid', 'component<T>', '—', 'Sheet + beş katman; gerçek table'],
          [
            'columns',
            'NaifDatagridColumn<T>[]',
            '[]',
            'key, label, group, align, numeric, mono, width, sortable, value, format, unit, sub, strong, tone, meter, threshold, separated, wrap, hideable, labelHidden, compare',
          ],
          [
            'rows / trackBy',
            'T[] / (row) => id',
            '[] / row.id',
            'İstemcide hepsi, sunucuda o sayfa; seçim ve odak kimlikle',
          ],
          ['rowName', '(row) => string', 'ilk kolon', 'Select <ad>, Actions for <ad>'],
          ['label / labelledby / noun', 'string', '— / — / rows', 'Tablonun adı; Loading <noun>…'],
          [
            'selectable',
            'boolean',
            'false',
            'Satır checkbox’ı, başlıkta sayfanın tümü (indeterminate)',
          ],
          ['[(selection)]', 'ReadonlySet<id>', '∅', '(selectionChange)'],
          [
            'bulkActions / (bulkAction)',
            '{ id, label, tone?, disabledReason? }[]',
            '[]',
            'Seçim bandında; { id, ids }',
          ],
          [
            'searchable / [(search)]',
            'boolean / string',
            'false / —',
            '260 px arama; Esc temizler',
          ],
          ['searchLabel / searchPlaceholder', 'string', 'Filter / —', ''],
          [
            'filters / [(filter)]',
            '{ id, label, count?, tone?, predicate? }[]',
            '[]',
            'Sayaçlı segmented; sorunlu filtre durum renginde',
          ],
          [
            'tools / [(hiddenColumns)]',
            'boolean / string[]',
            'true / []',
            'Kolonlar menüsü ve yoğunluk düğmesi',
          ],
          ['[(density)]', 'comfortable | compact', 'sayfanınki', 'data-naif-density (K-15)'],
          ['[(sort)]', '{ key, dir } | null', 'null', 'th içinde native buton; aria-sort'],
          ['[(page)] / pageSize', 'number', '1 / 0', '0: sayfa yok, alt bant yok'],
          [
            'mode / total / (query)',
            'auto | client | server',
            'auto',
            '500 satırın ötesinde { sort, filter, search, page, pageSize }',
          ],
          [
            'loading',
            'boolean',
            'false',
            '400 ms sonra çizgi; ilk yüklemede Loading…, sonra Refreshing…',
          ],
          [
            'problem · (retry)',
            'NaifProblem | null',
            'null',
            'error: satır yoksa yerinde hata; varsa gri satırlar + as of + Retry now. partial: uyarı satırı',
          ],
          [
            'fixedHeader / maxHeight',
            'boolean | auto / string',
            'auto / 20 satır',
            '20 satırı aşınca sticky başlık',
          ],
          ['minWidth', 'string', 'max-content', 'Tablonun kendi min-width’i'],
          ['verticalAlign', 'middle | top', 'middle', 'top: ledger'],
          [
            'groupBy',
            '(row) => { key, label, meta? }',
            '—',
            'Tabloyu kesen grup satırı (scope=rowgroup)',
          ],
          [
            'rowTone / rowState',
            '(row) => tone / hover | focus',
            '—',
            'Satırın tonu; belge için sabit hâl',
          ],
          [
            'activatable / (rowActivate)',
            'boolean / T',
            'false',
            'Satır odak alır: ↑ ↓ Home End, Enter, Space seçer',
          ],
          [
            'framed / actionsLabel',
            'boolean / string',
            'true / Actions',
            'Başka bir kâğıdın içinde çerçevesiz',
          ],
          [
            'ng-template naifDatagridCell=&quot;key&quot;',
            'let-row, value, column, selected, tone',
            '—',
            'Hücrenin içi; padding ve ton grid’de kalır',
          ],
          [
            'ng-template naifDatagridRowAction',
            'let-row, id, name, label',
            '—',
            'Son kolon; naif-dropdown[naifDatagridRowMenu] varsa 28 px ⋯',
          ],
          [
            'ng-template naifDatagridEmpty',
            'let-reason, search, filter, clear',
            '—',
            'empty | no-match; içine naif-state (§19)',
          ],
          ['ng-template naifDatagridGroup', 'let-group, rows', '—', 'Grup satırının sözleri'],
          [
            '[naifDatagridToolbar] / [naifDatagridToolbarEnd]',
            'directive',
            '—',
            'Araç çubuğunun başı / sonu',
          ],
          ['[naifDatagridFooter]', 'directive', '—', 'Alt bantta aralıktan sonra'],
          ['naif-loading-line', 'component', '—', 'active, label, delayed; role=progressbar'],
          ['naifCapacity(bytes)', 'function', '—', '1024 tabanı: { value: 147, unit: GB }'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .quiet {
        color: var(--nf-text-tertiary);
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .narrow {
        max-width: 760px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        margin-top: 16px;
        font: var(--nf-type-meta);
      }
      .log {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .log__key {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .tasks {
        max-width: 600px;
      }
      .failures {
        display: grid;
        gap: 24px;
      }
      .queries {
        margin: 14px 0 0;
        padding: 0;
        list-style: none;
        color: var(--nf-text-secondary);
      }
      .queries li {
        padding: 2px 0;
      }
      .queries__at {
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 1080px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class DatagridSection {
  protected readonly columns = COLUMNS;
  protected readonly filters = FILTERS;
  protected readonly bulk = BULK;
  protected readonly fleet = FLEET;
  protected readonly exemplars = EXEMPLARS;
  protected statusOf(r: Vm): NaifStatusState {
    return STATUS[r.state];
  }
  protected readonly byId = byId;
  protected readonly nameOf = nameOf;

  // A · the fleet
  protected readonly selected = signal<ReadonlySet<NaifDatagridId>>(
    new Set(['jump-adm-02', 'mq-prd-01']),
  );
  protected readonly sort = signal<NaifDatagridSort | null>({ key: 'name', dir: 'asc' });
  protected readonly hidden = signal<readonly string[]>(['provisioned']);
  /** A row's menu opens under its ⋯, at the end: the button stands at the sheet's edge. */
  protected readonly menuAt: NaifPlacement = { side: 'below', align: 'end' };
  protected readonly last = signal('—');

  protected ran(action: string, row: Vm): void {
    this.last.set(`${action} · ${row.name}`);
  }

  protected onBulk(event: NaifDatagridBulkEvent): void {
    const label = BULK.find((b) => b.id === event.id)?.label ?? event.id;
    this.last.set(`${label} · ${event.ids.length} VMs`);
  }

  // C · column groups
  protected readonly groupColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true },
    { key: 'vcpu', label: 'vCPU', group: 'Compute', numeric: true },
    { key: 'cpu', label: 'CPU', group: 'Compute', meter: true, threshold: 70 },
    { key: 'memory', label: 'Assigned', group: 'Memory', numeric: true, unit: 'GB' },
    { key: 'demand', label: 'Demand', group: 'Memory', meter: true, threshold: 70 },
    { key: 'used', label: 'Used', group: 'Storage', numeric: true, format: capacity },
  ];
  protected readonly groupRows = EXEMPLARS.slice(1, 5);
  protected readonly groupSelection = new Set<NaifDatagridId>(['jump-adm-02']);

  // D · the held header
  protected readonly tallRows = FLEET.slice(0, 40);
  protected readonly tallSort = signal<NaifDatagridSort | null>(null);

  // J · the wrapped column
  protected readonly taskColumns: NaifDatagridColumn<Task>[] = [
    { key: 'task', label: 'Task', strong: true },
    { key: 'target', label: 'Target', mono: true },
    { key: 'result', label: 'Result', wrap: true },
    { key: 'at', label: 'Ended', mono: true, numeric: true },
  ];
  protected readonly tasks: Task[] = [
    {
      id: 't-1',
      task: 'Live migration',
      target: 'SQL-PRD-01',
      result:
        'Failed: the destination node HV-DC2-N04 does not have enough memory for the virtual machine (needs 64 GB, 41 GB free).',
      at: '14:02',
    },
    {
      id: 't-2',
      task: 'Create checkpoint',
      target: 'CBS-APP-01',
      result: 'Completed.',
      at: '13:58',
    },
    {
      id: 't-3',
      task: 'Rescan storage',
      target: 'DC2.TnD.VG.01',
      result:
        'Completed with a warning: CSV DC2.CSV.Prd.Int.T01.L004 answered after 12 s and is marked for a second look.',
      at: '13:41',
    },
  ];

  // E · loading
  protected readonly smallColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, sortable: true },
    { key: 'state', label: 'State', sortable: true },
    { key: 'host', label: 'Host', mono: true, sortable: true },
    { key: 'cpu', label: 'CPU', meter: true, threshold: 70, sortable: true },
  ];
  protected readonly firstRows = signal<Vm[]>([]);
  protected readonly firstLoading = signal(false);
  protected readonly refreshRows = signal<Vm[]>(EXEMPLARS.slice(1, 5));
  protected readonly refreshLoading = signal(false);
  private timers: ReturnType<typeof setTimeout>[] = [];

  protected replay(): void {
    for (const t of this.timers) clearTimeout(t);
    this.firstRows.set([]);
    this.firstLoading.set(true);
    this.refreshLoading.set(true);
    this.timers = [
      setTimeout(() => {
        this.firstRows.set(EXEMPLARS.slice(1, 5));
        this.firstLoading.set(false);
      }, 2600),
      setTimeout(() => {
        this.refreshRows.update((rows) =>
          rows.map((r) => ({ ...r, cpu: r.cpu === null ? null : Math.min(99, r.cpu + 3) })),
        );
        this.refreshLoading.set(false);
      }, 2600),
    ];
  }

  // F · nothing, and no match
  protected readonly noMatchSearch = signal('zzz');
  protected readonly noMatchFilter = signal<string | null>('running');

  // G · the server
  private readonly far: Vm[] = [...EXEMPLARS, ...pool(1276, 'VDI-DC2', 140, 31)];
  protected readonly serverFilters: NaifDatagridFilter<Vm>[] = FILTERS.map((f) => ({
    id: f.id,
    label: f.label,
    tone: f.tone,
    count: f.predicate ? this.far.filter(f.predicate).length : this.far.length,
  }));
  protected readonly serverSort = signal<NaifDatagridSort | null>({ key: 'name', dir: 'asc' });
  protected readonly serverRows = signal<Vm[]>([]);
  protected readonly serverTotal = signal<number | null>(this.far.length);
  protected readonly serverLoading = signal(false);
  protected readonly queries = signal<{ at: string; text: string }[]>([]);
  private serverTimer: ReturnType<typeof setTimeout> | null = null;
  private queryNo = 0;

  protected onQuery(q: NaifDatagridQuery): void {
    const text = `{ sort: ${q.sort ? `${q.sort.key} ${q.sort.dir}` : 'none'}, filter: ${q.filter}, search: "${q.search}", page: ${q.page}, pageSize: ${q.pageSize} }`;
    const at = `#${++this.queryNo}`;
    this.queries.update((list) => [{ at, text }, ...list].slice(0, 4));
    this.serverLoading.set(true);
    if (this.serverTimer) clearTimeout(this.serverTimer);
    this.serverTimer = setTimeout(() => {
      const filter = FILTERS.find((f) => f.id === q.filter)?.predicate;
      const words = q.search.trim().toLowerCase();
      const matched = this.far.filter(
        (r) =>
          (!filter || filter(r)) &&
          (!words || `${r.name} ${r.host ?? ''}`.toLowerCase().includes(words)),
      );
      const sorted = naifDatagridSort(matched, q.sort, this.smallColumns, this.collator);
      const start = (q.page - 1) * q.pageSize;
      this.serverRows.set(sorted.slice(start, start + q.pageSize));
      this.serverTotal.set(matched.length);
      this.serverLoading.set(false);
    }, 700);
  }

  private readonly collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

  // H · the states of a row
  protected readonly asOf = new Date(Date.UTC(2026, 11, 1, 10, 46));

  // K · a read that failed
  protected readonly problemRows = EXEMPLARS.slice(1, 5);
  protected readonly failedFirst: NaifProblem = {
    kind: 'error',
    sentence:
      'HV-DC2-N05 did not answer within 30 s. The virtual machines of DC2.TnD.CL.01 cannot be listed.',
    source: 'HV-DC2-N05',
    errorKind: 'WinRM timeout',
    requestId: '01JE2XQ7M4R9',
  };
  protected readonly failedRefresh: NaifProblem = {
    kind: 'error',
    source: 'HV-DC2-N05',
    asOf: new Date(Date.UTC(2026, 11, 1, 10, 46)),
  };
  protected readonly partial: NaifProblem = {
    kind: 'partial',
    source: 'HV-DC2-N05',
    since: new Date(Date.UTC(2026, 11, 1, 10, 40)),
  };
  protected readonly stateColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, sub: (r) => r.shown ?? null },
    { key: 'state', label: 'State' },
    { key: 'host', label: 'Host', mono: true },
    { key: 'cpu', label: 'CPU', meter: true, threshold: 70 },
    { key: 'demand', label: 'Demand', meter: true, threshold: 70 },
  ];
  protected readonly stateRows: Vm[] = [
    { ...EXEMPLARS[1], shown: 'rest' },
    { ...EXEMPLARS[2], shown: 'hover' },
    { ...EXEMPLARS[3], shown: 'selected' },
    { ...EXEMPLARS[5], id: 'rpt-prd-02', shown: 'selected · hover' },
    { ...EXEMPLARS[4], drift: 0, shown: 'keyboard focus' },
    { ...EXEMPLARS[0], shown: 'off' },
    { ...EXEMPLARS[6], shown: 'threshold passed' },
    {
      ...vm(
        'FS-PRD-04',
        'Windows Server 2022',
        'Running',
        'HV-DC2-N05',
        4,
        18,
        16,
        44,
        500,
        310,
        0,
      ),
      stale: true,
      shown: 'stale',
    },
  ];
  protected readonly stateSelection = new Set<NaifDatagridId>(['jump-adm-02', 'rpt-prd-02']);
  protected readonly rowState = (r: Vm) =>
    r.shown === 'hover' || r.shown === 'selected · hover'
      ? 'hover'
      : r.shown === 'keyboard focus'
        ? 'focus'
        : null;
  protected readonly rowTone = (r: Vm) => (r.stale ? ('muted' as const) : null);

  // I · live
  protected readonly liveColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, sortable: true },
    { key: 'state', label: 'State' },
    { key: 'host', label: 'Host', mono: true, sortable: true },
    { key: 'cpu', label: 'CPU', meter: true, threshold: 70, sortable: true },
    { key: 'demand', label: 'Demand', meter: true, threshold: 70, sortable: true },
  ];
  protected readonly liveRows = signal<Vm[]>(
    FLEET.filter((r) => r.state === 'Running').slice(0, 12),
  );
  protected readonly liveSelection = signal<ReadonlySet<NaifDatagridId>>(new Set(['sql-prd-01']));
  protected readonly liveSort = signal<NaifDatagridSort | null>({ key: 'cpu', dir: 'desc' });
  protected readonly ticks = signal(0);
  private liveTimer: ReturnType<typeof setInterval> | null = null;
  protected readonly ticking = computed(() => this.liveOn());
  private readonly liveOn = signal(false);

  protected toggleLive(): void {
    if (this.liveTimer) {
      clearInterval(this.liveTimer);
      this.liveTimer = null;
      this.liveOn.set(false);
      return;
    }
    this.liveOn.set(true);
    this.liveTimer = setInterval(() => {
      const n = this.ticks() + 1;
      this.ticks.set(n);
      this.liveRows.update((rows) =>
        rows.map((r, i) => ({
          ...r,
          cpu: Math.max(1, Math.min(99, (r.cpu ?? 0) + spread(i, n, 31) - 15)),
          demand: Math.max(5, Math.min(97, (r.demand ?? 0) + spread(i, n + 7, 11) - 5)),
        })),
      );
    }, 1000);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const t of this.timers) clearTimeout(t);
      if (this.serverTimer) clearTimeout(this.serverTimer);
      if (this.liveTimer) clearInterval(this.liveTimer);
    });
    this.replay();
  }
}
