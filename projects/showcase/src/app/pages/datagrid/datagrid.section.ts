import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  NaifBadge,
  NaifButton,
  NaifCellDef,
  NaifDatagrid,
  NaifDatagridActionBar,
  NaifDatagridActionBarCaption,
  NaifDatagridBulkAction,
  NaifDatagridBulkEvent,
  NaifDatagridCellEdit,
  NaifDatagridColumn,
  NaifDatagridColumnState,
  NaifDatagridFilters,
  NaifDatagridFooter,
  NaifDatagridGrouping,
  NaifDatagridLazyState,
  NaifDatagridPaging,
  NaifDatagridRowAction,
  NaifDatagridRowMenu,
  NaifDatagridScope,
  NaifDetailPaneMeta,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifPlacement,
  NaifProblem,
  NaifRowDetailDef,
  NaifStatus,
  NaifStatusExtra,
  naifCapacity,
  naifDatagridSort,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { FitGrid, FitGridFitted } from './fit.demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A task of the wrapped column's example. */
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

/** A host and the machines placed on it: the tree's rows. */
interface Placed {
  id: string;
  name: string;
  kind: string;
  cpu: number | null;
  memory: number;
  children?: Placed[];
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

const STATUS: Record<Vm['state'], NaifStatus | NaifStatusExtra> = {
  Running: 'success',
  Off: 'off',
  Saved: 'accent',
};

const capacity = (v: unknown) => naifCapacity(v as number, 'en');

/** The reference's columns: who, where, and the four measures in their groups. */
const COLUMNS: NaifDatagridColumn<Vm>[] = [
  { key: 'name', label: 'Name', sortable: true, strong: true, description: (r) => r.os },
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

const FILTERS: NaifDatagridScope<Vm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => r.state === 'Running' },
  { id: 'stopped', label: 'Stopped', predicate: (r) => r.state !== 'Running' },
  { id: 'drift', label: 'Drift', status: 'warning', predicate: (r) => r.drift > 0 },
];

const BULK: NaifDatagridBulkAction[] = [
  { id: 'migrate', label: 'Live migrate' },
  { id: 'policy', label: 'Apply IS policy' },
  { id: 'shutdown', label: 'Shut down', tone: 'critical' },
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
    FitGrid,
    FitGridFitted,
    NaifButton,
    NaifCellDef,
    NaifDatagrid,
    NaifDatagridActionBar,
    NaifDatagridActionBarCaption,
    NaifDatagridFooter,
    NaifDatagridRowAction,
    NaifDatagridRowMenu,
    NaifDetailPaneMeta,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifRowDetailDef,
    NaifBadge,
  ],
  template: `
    <section class="component" id="datagrid" aria-labelledby="datagrid-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Datagrid</div>
      <h2 id="datagrid-h" class="component__title">Datagrid</h2>
      <p class="component__lead">
        Bir veri listesi zeminden bir kâğıda çıkar ve yukarıdan aşağı dört katmanda okunur: araç
        çubuğu, şeritteki başlık, en silik çizgiyle kenardan kenara akan satırlar ve sayfaları
        taşıyan alt bant. Satır seçmek hiçbir şeyi kaydırmaz: seçimin eylemleri araç çubuğunda hep
        durur, seçim yokken pasiftir, seçimle açılır; alt bant yalnız sayar. Seçili satır bir tıkla
        seçilir, bir tıkla bırakılır ve yerinden kıpırdamaz. Sayılar sağa yaslanır, birim sessizdir;
        eşiği geçen yalnız kendi hücresini boyar. Seçim, hover ve odak yalnız tonu değiştirir; canlı
        veri değerleri yerinde günceller, kullanıcı satırların üstündeyken hiçbir satırı yerinden
        oynatmaz. Beş yüz satıra kadar her şey tarayıcıda olur; ötesinde sayfa dinliyorsa grid tek
        bir sorguyla sunucuya sorar. API UIStruct'ın
        <code>strct-datagrid</code>'idir, Naif önekiyle; çizim Naif'in.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kâğıt</b><code>surface-sheet</code>, çizgisiz; zeminden <code>sheet-shadow</code> ile
          kalkar (K-80)
        </p>
        <p class="nf-note">
          <b>Seçim</b>eylemler araç çubuğunda bir grup, hep görünür: seçim yokken pasif, gerekçe
          tooltip'te; <code>when</code> uymayanı gerekçesiyle kapatır; sayı alt bantta, sözcüklerin
          ardında, mono 600 (K-82)
        </p>
        <p class="nf-note">
          <b>Araç çubuğu</b>iç boşluk 12 16, altında <code>line-row</code>; başta sayaçlı segmented
          ve eylemler, sonda sessiz arama 260 px (plakasız; hover'da plaka, süzerken plaka ve içinde
          "1 / 214") ve 32 px flat ikonlar (K-83)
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
          meter 48 + 10 + değer 32; boş değer —, <code>emptyText=""</code> boş bırakır; binlik
          ayracı yalnız <code>numeric</code> kolonda (VLAN 5986)
        </p>
        <p class="nf-note">
          <b>Tek satır</b><code>singleLine</code>: sığmayan değer satır sonunda üç noktayla biter;
          tavan kolonun genişliği, yoksa 360 px; seçim, ok ve ⋯ hücresi kesilmez
        </p>
        <p class="nf-note">
          <b>Kolon grubu</b>ilk kolonun solunda <code>line-row</code>; seçili satırda
          <code>line-selected</code>
        </p>
        <p class="nf-note">
          <b>Alt bant</b><code>surface-band</code>, üstünde <code>line-frame</code>; 8 12 8 16,
          12.5; yalnız sayılar ve 28 px önceki / sonraki
        </p>
        <p class="nf-note">
          <b>Büyük veri</b>500 satıra kadar istemcide; ötesinde tek <code>(lazyLoad)</code>. 20
          satırı aşınca başlık yapışır, satırlar sheet içinde kayar; <code>virtual</code> yalnız
          görüneni çizer
        </p>
        <p class="nf-note">
          <b>Yükseklik</b><code>maxHeight="fill"</code> kaydırılan bölmede kalan yer; pencere,
          bölme, üste gelen bir bant ya da kolonun <code>gap</code>'i değişince karede bir kez
          yeniden ölçülür
        </p>
        <p class="nf-note">
          <b>Yükleniyor</b>2 px <code>accent</code>, genişliğin %30'u, 1.2 s; 400 ms gecikme
        </p>
        <p class="nf-note">
          <b>Ayrıntı paneli</b>aynı kâğıtta, başında <code>line-row</code>; başlığı band; liste 260
          px
        </p>
        <p class="nf-note">
          <b>Kaynak</b>spec §12, §19; K-14, K-15, K-17, K-61, K-73, K-80, K-82, K-83
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Sanal makineler"
        description="214 VM: hızlı süzgeç, sayaçlı kapsam (sorunlu Drift durum renginde), iki seçili satır ve bandı, ada göre sıralı kolon, kapalı bir VM, eşiği geçmiş hücreler, satır eylemleri ve sayfalar. Gerçek: arayın, süzün, sıralayın, seçin, ⋯ menüsünü açın. Sıralama ve gizli kolonlar tek bir columnState'te durur: Provisioned kolon seçicide kapalı; açılınca tablo sheet içinde yana kayar."
      >
        <ng-template>
          <naif-datagrid
            ariaLabel="Virtual machines"
            noun="virtual machines"
            [columns]="columns"
            [rows]="fleet"
            [rowId]="byId"
            [rowName]="nameOf"
            [selection]="{ enabled: true }"
            [(selectedIds)]="selected"
            [bulkActions]="bulk"
            (bulkAction)="onBulk($event)"
            [filtering]="{ quick: true }"
            [scopes]="filters"
            [(columnState)]="fleetState"
            columnChooser
            densityToggle
            [paging]="{ pageSize: 8 }"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
            </ng-template>
            <ng-template naifCell="policy" let-r>
              @if (r.drift) {
                <naif-badge status="warning">Drift · {{ r.drift }}</naif-badge>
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
                  [disabled]="r.state !== 'Running'"
                  disabledReason="not running"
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
                <button naifDropdownItem icon="stop" disabled disabledReason="operator only">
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
        description='Aynı tablo dense ile: hücre 8 14, yazı 13 px. Grid kendi kutusuna data-naif-density="compact" yazar; densityToggle araç çubuğuna onu açıp kapayan düğmeyi koyar.'
      >
        <ng-template>
          <div>
            <naif-datagrid
              ariaLabel="Virtual machines, compact"
              noun="virtual machines"
              dense
              densityToggle
              [columns]="columns"
              [rows]="fleet"
              [rowId]="byId"
              [selection]="{ enabled: true }"
              [selectedIds]="selected()"
              [filtering]="{ quick: true }"
              [scopes]="filters"
              [columnState]="{ sortKey: 'cpu', sortDir: 'desc' }"
              [paging]="{ pageSize: 8 }"
            >
              <ng-template naifCell="state" let-r>
                <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
              </ng-template>
              <ng-template naifCell="policy" let-r>
                @if (r.drift) {
                  <naif-badge status="warning">Drift · {{ r.drift }}</naif-badge>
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
            ariaLabel="Virtual machines by measure"
            [columns]="groupColumns"
            [rows]="groupRows"
            [rowId]="byId"
            [selection]="{ enabled: true }"
            [selectedIds]="groupSelection"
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
            ariaLabel="Virtual machines, first 40"
            noun="virtual machines"
            [columns]="columns"
            [rows]="tallRows"
            [rowId]="byId"
            [maxHeight]="400"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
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
              ariaLabel="Virtual machines, first load"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="firstRows()"
              [rowId]="byId"
              [loading]="firstLoading()"
              [paging]="{ pageSize: 4 }"
            />
            <naif-datagrid
              ariaLabel="Virtual machines, refreshing"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="refreshRows()"
              [rowId]="byId"
              [loading]="refreshLoading()"
              [paging]="{ pageSize: 4 }"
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
        description="Başlık satırı yerinde kalır. Solda koleksiyon boş: §19'un durum bileşeni, kesik glif kutusu ve başlığıyla; sağda arama ve filtre sonuç vermedi, tek satır ve sessiz bir Clear filter. Sayfa kendi cümlesini ve butonlarını naifDatagridEmpty şablonuna bir naif-empty-state koyarak verir (Durumlar, §19)."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              ariaLabel="Virtual machines, none yet"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="[]"
              [rowId]="byId"
            />
            <naif-datagrid
              ariaLabel="Virtual machines, no match"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="exemplars"
              [rowId]="byId"
              [filtering]="{ quick: true }"
              [scopes]="filters"
              [(quickFilter)]="noMatchSearch"
              [(scope)]="noMatchFilter"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Sunucu tarafı"
        description="1,284 VM, paging.lazy ile: grid sıralamayı, süzgeci, kapsamı ve sayfayı kendisi yapmaz; verilen sayfayı gösterir ve her değişiklikte tek bir (lazyLoad) çıkarır. Sorgular aşağıda yazılır; 'sunucu' 700 ms sonra yanıt verir, o arada çizgi akar. lazy yazılmasa da 500'ü aşan veri, sayfa (lazyLoad) dinliyorsa sunucuya geçer."
      >
        <ng-template>
          <naif-datagrid
            ariaLabel="Virtual machines in DC2"
            noun="virtual machines"
            [columns]="smallColumns"
            [rows]="serverRows()"
            [rowId]="byId"
            [loading]="serverLoading()"
            [filtering]="{ quick: true }"
            [scopes]="serverFilters"
            [columnState]="{ sortKey: 'name', sortDir: 'asc' }"
            [paging]="{ pageSize: 8, lazy: true, total: serverTotal() }"
            (lazyLoad)="onLazyLoad($event)"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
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
            ariaLabel="Row states"
            [columns]="stateColumns"
            [rows]="stateRows"
            [rowId]="byId"
            [selection]="{ enabled: true }"
            interactionMode="grid"
            [selectedIds]="stateSelection"
            [rowState]="rowState"
            [rowStatus]="rowStatus"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge
                [status]="statusOf(r)"
                [stale]="!!r.stale"
                [asOf]="r.stale ? asOf : null"
                >{{ r.stale ? 'Unknown' : r.state }}</naif-badge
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
            ariaLabel="Virtual machines, live"
            noun="virtual machines"
            dense
            [columns]="liveColumns"
            [rows]="liveRows()"
            [rowId]="byId"
            [selection]="{ enabled: true }"
            [(selectedIds)]="liveSelection"
            [columnState]="{ sortKey: 'cpu', sortDir: 'desc' }"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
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
        heading="Sarılan kolon, tek satır"
        description="Son görevler, 600 px'lik bir kâğıtta. Üstte sonucun açıklaması wrap kolonudur: genişlik verilmeden kâğıda sığar ve satır satır sarar; tablo yana taşmaz. Öbür kolonlar tek satırda kalır. Altta aynı görevler singleLine ile, sonuç kolonu 240 px: her değer tek satırdadır, sığmayan üç noktayla biter ve tamamını tooltip'te söyler; metin seçilebilir kalır."
      >
        <ng-template>
          <div class="tasks stack">
            <naif-datagrid
              ariaLabel="Recent tasks"
              noun="tasks"
              dense
              verticalAlign="top"
              [columns]="taskColumns"
              [rows]="tasks"
            />
            <naif-datagrid
              ariaLabel="Recent tasks, one line each"
              noun="tasks"
              dense
              singleLine
              [columns]="taskLineColumns"
              [rows]="tasks"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="K"
        heading="Okunamadı"
        description="Başarısız okuma boş değildir (§19). İlk okuma düşerse hata satırların yerinde durur, “henüz yok” demez. Satırlar ekrandayken yenileme düşerse satırlar kalır ama gri ve eskidir: durum kesik halka, eşik rengi yok, üstte “as of” ve Retry now. Kısmi cevapta gelen satırlar canlıdır; üstteki satır hangi kaynağın, ne zamandan beri cevap vermediğini söyler. Retry yalnız sayfa (retry)'ı dinliyorsa çizilir: kısmi cevabın sayfası dinlemiyor, satırında düğme yok."
      >
        <ng-template>
          <div class="failures">
            <naif-datagrid
              ariaLabel="Virtual machines, first read failed"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="[]"
              [problem]="failedFirst"
              (retry)="asked.set('Retry · HV-DC2-N05')"
            />
            <naif-datagrid
              ariaLabel="Virtual machines, refresh failed"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="problemRows"
              [rowId]="byId"
              [problem]="failedRefresh"
              (retry)="asked.set('Retry now · HV-DC2-N05')"
            >
              <ng-template naifCell="state" let-r>
                <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
              </ng-template>
            </naif-datagrid>
            <naif-datagrid
              ariaLabel="Virtual machines, partial answer"
              noun="virtual machines"
              [columns]="smallColumns"
              [rows]="problemRows"
              [rowId]="byId"
              [problem]="partial"
            >
              <ng-template naifCell="state" let-r>
                <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
              </ng-template>
            </naif-datagrid>
          </div>
          <p class="log" aria-live="polite">
            <span class="log__key" lang="tr">Son istek</span>
            <span class="mono">{{ asked() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="L"
        heading="Satır ayrıntısı ve panel"
        description="Üstte expandable: satırın başındaki ok naifRowDetail şablonunu satırın altında, tablonun genişliğinde açar. Altta pane: satıra tıklamak ayrıntıyı aynı kâğıtta yandaki panelde açar; liste keepInPane kolonlarına daralır, ↑ ↓ satırı değiştirir; Esc, listede ya da panelin içinde, paneli kapatır ve odağı satırına döndürür. Panelin başlığı satırın adıdır, yanındaki söz naifDetailPaneMeta'dan gelir; açık satır [(activeRowId)] ile tutulur. Dar bir kâğıtta panel listenin yerini alır, geri düğmesiyle döner."
      >
        <ng-template>
          <div class="stack">
            <naif-datagrid
              ariaLabel="Virtual machines, expandable"
              noun="virtual machines"
              dense
              expandable
              [columns]="smallColumns"
              [rows]="detailRows"
              rowId="id"
            >
              <ng-template naifRowDetail let-r>
                <dl class="facts" lang="en">
                  <div>
                    <dt>Operating system</dt>
                    <dd>{{ r.os }}</dd>
                  </div>
                  <div>
                    <dt>vCPU</dt>
                    <dd>{{ r.vcpu }}</dd>
                  </div>
                  <div>
                    <dt>Memory</dt>
                    <dd>
                      <span dir="ltr">{{ r.memory }} <span class="unit">GB</span></span>
                    </dd>
                  </div>
                  <div>
                    <dt>Provisioned</dt>
                    @let p = size(r.provisioned);
                    <dd>
                      <span dir="ltr"
                        >{{ p.value }} <span class="unit">{{ p.unit }}</span></span
                      >
                    </dd>
                  </div>
                </dl>
              </ng-template>
            </naif-datagrid>
            <naif-datagrid
              ariaLabel="Virtual machines, with a detail pane"
              noun="virtual machines"
              dense
              [columns]="paneColumns"
              [rows]="exemplars"
              rowId="id"
              [pane]="{ listWidth: '280px' }"
              [(activeRowId)]="paneId"
            >
              <span naifDetailPaneMeta>{{ paneRow()?.host ?? 'Not placed' }}</span>
              <ng-template naifRowDetail let-r>
                <dl class="facts" lang="en">
                  <div>
                    <dt>Operating system</dt>
                    <dd>{{ r.os }}</dd>
                  </div>
                  <div>
                    <dt>State</dt>
                    <dd>{{ r.state }}</dd>
                  </div>
                  <div>
                    <dt>vCPU</dt>
                    <dd>{{ r.vcpu }}</dd>
                  </div>
                  <div>
                    <dt>Memory</dt>
                    <dd>
                      <span dir="ltr">{{ r.memory }} <span class="unit">GB</span></span>
                    </dd>
                  </div>
                  <div>
                    <dt>Used</dt>
                    @let u = size(r.used);
                    <dd>
                      <span dir="ltr"
                        >{{ u.value }} <span class="unit">{{ u.unit }}</span></span
                      >
                    </dd>
                  </div>
                </dl>
              </ng-template>
            </naif-datagrid>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="M"
        heading="Gruplar ve ağaç"
        description="Üstte grouping.by: satırlar duruma göre katlanan başlıklar altında, groups dizisinin sırasıyla. Başlık durumu renkle söyler, sayıyı ve notu yazar; Off başta katlı (collapsed), [(collapsedGroups)] neyin katlı olduğunu tutar. groupSelect ile başlıktaki kutu grubun tümünü seçer. Altta grouping.childrenKey: host'lar ve üstlerindeki VM'ler bir ağaçtır (treegrid); ← katlar, → açar."
      >
        <ng-template>
          <div class="stack">
            <naif-datagrid
              ariaLabel="Virtual machines by state"
              noun="virtual machines"
              dense
              [columns]="smallColumns"
              [rows]="exemplars"
              rowId="id"
              [grouping]="byState"
              [(collapsedGroups)]="folded"
              [selection]="{ enabled: true, groupSelect: true }"
              [(selectedIds)]="groupPicked"
            />
            <naif-datagrid
              ariaLabel="Hosts and their virtual machines"
              noun="hosts"
              dense
              [columns]="treeColumns"
              [rows]="placement"
              rowId="id"
              [grouping]="{ childrenKey: 'children' }"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="N"
        heading="Yerinde düzenleme"
        description="editable kolonlar: çift tık, Enter ya da F2 düzenleyiciyi açar; Enter ya da çıkmak yazar, Esc bırakır. Ad serbest metin, host bir seçim, vCPU ve bellek sınırlı sayıdır. editHint hücrede kalemi gösterir. Grid satırı kendisi değiştirmez: (cellEdit) değeri, türlenmiş değeri ve öncekini verir, sayfa satırı yeniler. Ok tuşları düzenlenebilir hücreler arasında gezer."
      >
        <ng-template>
          <naif-datagrid
            ariaLabel="Virtual machines, editable"
            noun="virtual machines"
            dense
            editHint
            [columns]="editColumns"
            [rows]="editRows()"
            rowId="id"
            (cellEdit)="onEdit($event)"
          />
          <p class="log" aria-live="polite">
            <span class="log__key" lang="tr">Son değişiklik</span>
            <span class="mono">{{ lastEdit() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="O"
        heading="Kolon araçları ve dışa aktarma"
        description="caption tablonun adıdır, başlığın üstünde yazar. Başlıktaki süzgeç düğmesi kolonu süzer: State bir küme (filterOptions), Host metin; [(filters)] ikisini tutar. resizable kolon kenarını sürükletir (klavyede ← →), reorderable başlığı taşıtır; columnChooser kolon seçiciyi koyar, state.sync yenile düğmesini. Araç çubuğundaki eylemler ve söz sayfanındır (naifDatagridActionBar, naifDatagridActionBarCaption): CSV ve XLSX süzülmüş, sıralı satırların tümünü indirir."
      >
        <ng-template>
          <naif-datagrid
            #tools
            caption="Virtual machines on DC2.TnD.CL.01"
            noun="virtual machines"
            [columns]="toolColumns"
            [rows]="fleet"
            [rowId]="byId"
            [paging]="{ pageSize: 8 }"
            [(filters)]="toolFilters"
            [(columnState)]="toolState"
            columnChooser
            resizable
            reorderable
            [state]="{ sync: true }"
            (syncChange)="toolsSaid('Refresh')"
          >
            <span naifDatagridActionBarCaption>Updated every 30 s</span>
            <span naifDatagridActionBar class="bar">
              <button
                naif-button
                icon="csv"
                (click)="tools.downloadCSV('virtual-machines.csv'); toolsSaid('CSV')"
              >
                CSV
              </button>
              <button
                naif-button
                icon="download"
                (click)="tools.downloadXLSX('virtual-machines.xlsx'); toolsSaid('XLSX')"
              >
                XLSX
              </button>
            </span>
          </naif-datagrid>
          <p class="log" aria-live="polite">
            <span class="log__key" lang="tr">Son eylem</span>
            <span class="mono">{{ toolsLast() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="P"
        heading="Çok satır"
        description="Üstte virtual: 1,284 satırın yalnız görünenleri çizilir, kaydırdıkça yerleri değişir; tablo aria-rowcount ile tümünü, her satır aria-rowindex ile yerini söyler. paging.lazy: false veriyi tarayıcıda tutar. Tek seçim radio'dur, [(selectedId)] seçileni tutar. Altta paging.mode 'more': alt banttaki düğme 25 satır daha ister (loadMore), 100'e kadar; gelene kadar çizgi akar."
      >
        <ng-template>
          <div class="stack">
            <div>
              <naif-datagrid
                ariaLabel="Virtual desktops in DC2"
                noun="virtual machines"
                dense
                [columns]="smallColumns"
                [rows]="far"
                [rowId]="byId"
                [virtual]="{ viewportHeight: 360 }"
                [paging]="{ lazy: false }"
                [selection]="{ mode: 'single' }"
                [(selectedId)]="picked"
              />
              <p class="log" aria-live="polite">
                <span class="log__key" lang="tr">Seçili</span>
                <span class="mono">{{ picked() ?? '—' }}</span>
              </p>
            </div>
            <naif-datagrid
              ariaLabel="Virtual machines, in slices"
              noun="virtual machines"
              dense
              [columns]="smallColumns"
              [rows]="moreRows()"
              [rowId]="byId"
              [paging]="morePaging()"
              (loadMore)="onMore()"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="Q"
        heading="Kâğıda sığan tablo"
        description="Aynı küme tablosu 700 px'lik bir kâğıtta. Beş kolon aralarında 730 px ister, altıncısı (Last event) genişlik vermez. Üstte varsayılan: tablo tek satırlık genişliğindedir, verilen genişlikler tutulur, kâğıt dar gelince tablo yana kayar ve altıncı kolon ekranın dışında kalır. Altta uygulama provideNaifDatagridDefaults ile fit: 'sheet' ve wrap: 'unless-single-line' vermiştir (K-78): tablo kâğıdın genişliğindedir; verilen genişlikler sığmayınca içeriklerine doğru iner, sığınca olduğu gibi kalır; genişliksiz kolon kalanı alır ama başlığından dar olmaz; uzun söz sarılır. Sayı ile birimi ve makine adı bölünmez; hiçbir değer kesilmez. Bir kolon sürüklenirse o kolon tam kalır ve tablo o zaman yana kayabilir."
      >
        <ng-template>
          <div class="fit stack">
            <app-fit-grid label="Clusters, one line each" />
            <app-fit-grid-fitted label="Clusters, fitted to the sheet" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDatagrid"
        [rows]="[
          [
            'naif-datagrid',
            'component<T>',
            '—',
            'Sheet + beş katman; gerçek table; UIStruct strct-datagrid',
          ],
          [
            'columns',
            'NaifDatagridColumn<T>[]',
            '[]',
            'key, label, sortable, align, width, resizable, sticky, filterable, filterOptions, editable, editor, editorOptions, editorMin, editorMax, editorStep, sortValue, comparator, exportValue, keepInPane, hidden, mono, muted, numeric, emptyText, emptyLabel, descriptionKey; Naif: group, value, format, unit, description, strong, tone, meter, threshold, separated, wrap, hideable, labelHidden',
          ],
          [
            'rows / rowId',
            'T[] / string | (row) => id | null',
            '[] / null',
            'null: satırın kendisi. İstemcide hepsi, sunucuda o sayfa; seçim ve odak kimlikle',
          ],
          [
            'rowName',
            '(row) => string',
            'ilk kolon',
            'Select <ad>, Actions for <ad>; varsayılan adı paylaşan satırlar onları ayıran sonraki kolonların sözünü, ayıran yoksa yerini alır (web-01, 8080)',
          ],
          [
            'caption / ariaLabel / ariaLabelledby / noun',
            'string',
            '— / — / — / rows',
            'Tablonun adı; Loading <noun>…',
          ],
          [
            'labels',
            'Partial<NaifDatagridLabels>',
            'NaifText',
            'Grid’in sözleri; provideNaifDatagridText. selectRowFor(id, ad): önce kimlik (UIStruct gibi), sonra ad',
          ],
          [
            'dense / densityToggle',
            'boolean',
            'false',
            'data-naif-density (K-15); araç çubuğunda yoğunluk düğmesi',
          ],
          [
            'singleLine / emptyText / toolbarSize',
            'boolean / string / sm | md | lg',
            'false / — / —',
            'Her değer tek satırda, sığmayan üç noktayla biter ve tamamını tooltip’te söyler; boş tablonun sözü, boş söz sessizdir; arama alanının boyu',
          ],
          [
            'selection',
            '{ enabled, mode, column, rowSelectable, groupSelect, initial }',
            '{}',
            'multiple: checkbox, başlıkta sayfanın tümü (indeterminate); single: radio',
          ],
          [
            '[(selectedIds)] / [(selectedId)]',
            'unknown[] | null / unknown',
            'null',
            '(selectionChange): T[]',
          ],
          [
            'bulkActions / (bulkAction)',
            '{ id, label, tone?, disabled?, disabledReason?, when? }[]',
            '[]',
            'Araç çubuğunda hep görünür; seçimle ve when(rows) ile açılır; { id, ids }',
          ],
          [
            'filtering / [(quickFilter)] / [(filters)]',
            '{ quick, fields, align } / string / Record',
            '{} / — / {}',
            '260 px sessiz arama, sonda (align: start başa alır), Esc temizler; başlıkta kolon süzgeci',
          ],
          [
            'scopes / [(scope)] / scopeAriaLabel',
            '{ id, label, count?, status?, predicate? }[]',
            '[]',
            'Sayaçlı segmented; sorunlu kapsam durum renginde',
          ],
          [
            '[(columnState)]',
            '{ widths, hidden, order, sortKey, sortDir }',
            'null',
            'th içinde native sıralama butonu, aria-sort; gizli kolonlar, genişlik, sıra',
          ],
          [
            'columnChooser / resizable / reorderable',
            'boolean',
            'false',
            'Kolon seçici; kenar tutamağı (← →); başlığı taşıma',
          ],
          [
            'state / (syncChange)',
            '{ key, sync }',
            '{}',
            'key: columnState localStorage’da; sync: yenile düğmesi',
          ],
          [
            'paging / [(page)]',
            'pages | more | { mode, pageSize, hasMore, loadingMore, moreTotal, lazy, total }',
            'pages / 1',
            'pageSize 0: sayfa yok, alt bant yok',
          ],
          [
            '(lazyLoad) / (loadMore)',
            '{ page, pageSize, sortKey, sortDir, filters, quickFilter, scope }',
            '—',
            'lazy ya da 500 satırın ötesi dinlenince sunucuda',
          ],
          [
            'virtual',
            'boolean | { viewportHeight, rowHeight }',
            'false',
            'Yalnız görünen satırlar; aria-rowcount, aria-rowindex',
          ],
          [
            'expandable / pane / [(activeRowId)]',
            'boolean / boolean | { listWidth, takeoverWidth } / unknown',
            'false / false / null',
            'naifRowDetail satırın altında ya da yandaki panelde',
          ],
          [
            'grouping / [(collapsedGroups)]',
            '{ by, groups, showEmpty, childrenKey }',
            '{}',
            'Katlanan grup başlığı; childrenKey: ağaç (treegrid)',
          ],
          [
            'editHint / (cellEdit)',
            'boolean / { row, column, value, typedValue, previous }',
            'false',
            'editable hücrede düzenleyici; grid satırı değiştirmez',
          ],
          [
            'loading',
            'boolean',
            'false',
            '400 ms sonra çizgi; ilk yüklemede Loading…, sonra Refreshing…',
          ],
          [
            'error / problem · (retry)',
            'string | null / NaifProblem | null',
            'null',
            'error: satır yoksa yerinde hata; varsa gri satırlar + as of + Retry now. partial: uyarı satırı. Retry yalnız (retry) dinlenirken',
          ],
          [
            'fixedHeader / maxHeight / fillMin',
            'boolean | auto / number | fill | string | null / number',
            'auto / 20 satır / 280',
            '20 satırı aşınca sticky başlık; fill: kalan yer; provideNaifDatagridDefaults',
          ],
          [
            'minWidth',
            'string',
            'max-content',
            'Tablonun kendi min-width’i; verilmezse uygulamanın fit ve wrap varsayılanına bakılır (K-78); boş dize: yok',
          ],
          [
            'provideNaifDatagridDefaults · fit / wrap',
            'content | sheet / columns | unless-single-line',
            'content / columns',
            'sheet: tablo kâğıt genişliğinde, verilen genişlikler sığmayınca içeriğe doğru iner. unless-single-line: singleLine olmayan tabloda değerler sarılır (K-78)',
          ],
          ['verticalAlign / sortMark', 'middle | top / boolean', 'middle / true', 'top: ledger'],
          [
            'sections',
            '(row) => { key, title, description? }',
            '—',
            'Tabloyu kesen bölüm satırı (scope=rowgroup)',
          ],
          [
            'rowStatus / rowState',
            '(row) => tone / hover | focus',
            '—',
            'Satırın tonu; belge için sabit hâl',
          ],
          [
            'interactionMode / (rowActivate)',
            'table | grid / T',
            'table',
            'grid: satır odak alır: ↑ ↓ Home End, Enter, Space seçer',
          ],
          ['flush', 'boolean', 'false', 'Başka bir kâğıdın içinde gölgesiz, kenarsız'],
          [
            'toCSV() / toXLSX() / downloadCSV() / downloadXLSX()',
            'string / Uint8Array / void',
            '—',
            'Görünen kolonlar, süzülmüş ve sıralı tüm satırlar; formül gibi başlayan hücre kaçırılır',
          ],
          [
            'ng-template naifCell=&quot;key&quot;',
            'let-row, value, column',
            '—',
            'Hücrenin içi; padding ve ton grid’de kalır',
          ],
          ['ng-template naifRowDetail', 'let-row', '—', 'Satırın altında ya da panelde ayrıntı'],
          [
            '[naifDetailPaneTitle] / [naifDetailPaneMeta] / [naifDetailPaneActions]',
            'directive',
            '—',
            'Panel başlığı, yanındaki söz, eylemleri',
          ],
          [
            'ng-template naifGroupHeader',
            'let-group, count',
            '—',
            'Grup başlığının içi; katlama grid’de',
          ],
          [
            'ng-template naifDatagridRowAction',
            'let-row, id, name, label',
            '—',
            'Son kolon; naif-dropdown[naifDatagridRowMenu] varsa 28 px ⋯',
          ],
          [
            'rowActions / (rowAction)',
            '(row) => NaifMenuItem[] | null',
            'null',
            'Menü veriden: her satıra ⋯, sağ tık ve Shift+F10; { row, item }. Şablon varsa o geçer',
          ],
          [
            'ng-template naifDatagridEmpty',
            'let-reason, search, filter, clear',
            '—',
            'empty | no-match; içine naif-empty-state (§19)',
          ],
          ['ng-template naifDatagridSection', 'let-section, rows', '—', 'Bölüm satırının sözleri'],
          [
            '[naifDatagridActionBar] / [naifDatagridActionBarCaption]',
            'directive',
            '—',
            'Araç çubuğunda sayfanın eylemleri ve sözü',
          ],
          ['[naifDatagridToolbarEnd]', 'directive', '—', 'Araç çubuğunun sonu'],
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
      .fit {
        max-width: 700px;
      }
      .failures,
      .stack {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 24px;
      }
      .facts {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: 16px 24px;
        margin: 0;
      }
      .facts dt {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .facts dd {
        margin: 2px 0 0;
      }
      .unit {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      .bar {
        display: inline-flex;
        gap: 8px;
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
  protected statusOf(r: Vm): NaifStatus | NaifStatusExtra {
    return STATUS[r.state];
  }
  protected readonly byId = byId;
  protected readonly nameOf = nameOf;

  // A · the fleet
  protected readonly selected = signal<readonly unknown[] | null>(['jump-adm-02', 'mq-prd-01']);
  protected readonly fleetState = signal<NaifDatagridColumnState | null>({
    sortKey: 'name',
    sortDir: 'asc',
    hidden: ['provisioned'],
  });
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
  protected readonly groupSelection: readonly unknown[] = ['jump-adm-02'];

  // D · the held header
  protected readonly tallRows = FLEET.slice(0, 40);

  // J · the wrapped column
  protected readonly taskColumns: NaifDatagridColumn<Task>[] = [
    { key: 'task', label: 'Task', strong: true },
    { key: 'target', label: 'Target', mono: true },
    { key: 'result', label: 'Result', wrap: true },
    { key: 'at', label: 'Ended', mono: true, numeric: true },
  ];
  /** The same columns on one line each: the result cut at its 240 px. */
  protected readonly taskLineColumns: NaifDatagridColumn<Task>[] = this.taskColumns.map((c) =>
    c.key === 'result' ? { ...c, width: '240px' } : c,
  );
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
  protected readonly far: Vm[] = [...EXEMPLARS, ...pool(1276, 'VDI-DC2', 140, 31)];
  protected readonly serverFilters: NaifDatagridScope<Vm>[] = FILTERS.map((f) => ({
    id: f.id,
    label: f.label,
    status: f.status,
    count: f.predicate ? this.far.filter(f.predicate).length : this.far.length,
  }));
  protected readonly serverRows = signal<Vm[]>([]);
  protected readonly serverTotal = signal<number | null>(this.far.length);
  protected readonly serverLoading = signal(false);
  protected readonly queries = signal<{ at: string; text: string }[]>([]);
  private serverTimer: ReturnType<typeof setTimeout> | null = null;
  private queryNo = 0;

  protected onLazyLoad(q: NaifDatagridLazyState): void {
    const sort = q.sortKey ? `${q.sortKey} ${q.sortDir}` : 'none';
    const text = `{ page: ${q.page}, pageSize: ${q.pageSize}, sort: ${sort}, scope: ${q.scope ?? 'all'}, quickFilter: "${q.quickFilter}" }`;
    const at = `#${++this.queryNo}`;
    this.queries.update((list) => [{ at, text }, ...list].slice(0, 4));
    this.serverLoading.set(true);
    if (this.serverTimer) clearTimeout(this.serverTimer);
    this.serverTimer = setTimeout(() => {
      const filter = FILTERS.find((f) => f.id === q.scope)?.predicate;
      const words = q.quickFilter.trim().toLowerCase();
      const matched = this.far.filter(
        (r) =>
          (!filter || filter(r)) &&
          (!words || `${r.name} ${r.host ?? ''}`.toLowerCase().includes(words)),
      );
      const sorted = naifDatagridSort(
        matched,
        q.sortKey ? { key: q.sortKey, dir: q.sortDir } : null,
        this.smallColumns,
        this.collator,
      );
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
    description:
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
  /** What the failed grids' Retry asked last. */
  protected readonly asked = signal('—');
  protected readonly partial: NaifProblem = {
    kind: 'partial',
    source: 'HV-DC2-N05',
    since: new Date(Date.UTC(2026, 11, 1, 10, 40)),
  };
  protected readonly stateColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, description: (r) => r.shown ?? null },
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
  protected readonly stateSelection: readonly unknown[] = ['jump-adm-02', 'rpt-prd-02'];
  protected readonly rowState = (r: Vm) =>
    r.shown === 'hover' || r.shown === 'selected · hover'
      ? 'hover'
      : r.shown === 'keyboard focus'
        ? 'focus'
        : null;
  protected readonly rowStatus = (r: Vm) => (r.stale ? ('muted' as const) : null);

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
  protected readonly liveSelection = signal<readonly unknown[] | null>(['sql-prd-01']);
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

  // L · a row's detail, under it and beside the list
  protected readonly detailRows = EXEMPLARS.slice(1, 5);
  protected readonly paneColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, sortable: true, keepInPane: true },
    { key: 'state', label: 'State', sortable: true, keepInPane: true },
    { key: 'host', label: 'Host', mono: true, sortable: true },
    { key: 'cpu', label: 'CPU', meter: true, threshold: 70, sortable: true },
  ];
  protected readonly paneId = signal<unknown>('sql-prd-01');
  protected readonly paneRow = computed(
    () => EXEMPLARS.find((r) => r.id === this.paneId()) ?? null,
  );
  protected size(bytes: number) {
    return naifCapacity(bytes, 'en');
  }

  // M · groups, and a tree
  protected readonly byState: NaifDatagridGrouping = {
    by: 'state',
    groups: [
      { value: 'Running', status: 'success' },
      { value: 'Saved', status: 'warning', note: 'Memory saved to disk' },
      { value: 'Off', note: 'Not placed on a host', collapsed: true },
    ],
  };
  protected readonly folded = signal<readonly unknown[]>([]);
  protected readonly groupPicked = signal<readonly unknown[] | null>([]);
  protected readonly treeColumns: NaifDatagridColumn<Placed>[] = [
    { key: 'name', label: 'Name', strong: true, description: (r) => r.kind },
    { key: 'cpu', label: 'CPU', meter: true, threshold: 70 },
    { key: 'memory', label: 'Memory', numeric: true, unit: 'GB' },
  ];
  protected readonly placement: Placed[] = HOSTS.map((host) => {
    const placed = EXEMPLARS.filter((v) => v.host === host);
    const busy = placed.filter((v) => v.cpu !== null).map((v) => v.cpu as number);
    return {
      id: host.toLowerCase(),
      name: host,
      kind: `Host · ${placed.length} ${placed.length === 1 ? 'VM' : 'VMs'}`,
      cpu: busy.length ? Math.round(busy.reduce((a, b) => a + b, 0) / busy.length) : null,
      memory: placed.reduce((sum, v) => sum + v.memory, 0),
      children: placed.map((v) => ({
        id: v.id,
        name: v.name,
        kind: v.os,
        cpu: v.cpu,
        memory: v.memory,
      })),
    };
  });

  // N · edited in place
  protected readonly editColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, editable: true },
    {
      key: 'host',
      label: 'Host',
      mono: true,
      editable: true,
      editor: 'select',
      editorOptions: HOSTS.map((h) => ({ value: h, label: h })),
    },
    {
      key: 'vcpu',
      label: 'vCPU',
      numeric: true,
      editable: true,
      editor: 'number',
      editorMin: 1,
      editorMax: 64,
    },
    {
      key: 'memory',
      label: 'Memory',
      numeric: true,
      unit: 'GB',
      editable: true,
      editor: 'number',
      editorMin: 2,
      editorMax: 512,
      editorStep: 2,
    },
  ];
  protected readonly editRows = signal<Vm[]>(EXEMPLARS.slice(1, 6));
  protected readonly lastEdit = signal('—');

  protected onEdit(edit: NaifDatagridCellEdit<Vm>): void {
    const key = edit.column.key as keyof Vm;
    this.editRows.update((rows) =>
      rows.map((r) => (r.id === edit.row.id ? { ...r, [key]: edit.typedValue } : r)),
    );
    this.lastEdit.set(
      `${edit.row.name} · ${edit.column.label} ${String(edit.previous)} → ${String(edit.typedValue)}`,
    );
  }

  // O · the column tools, and the export
  protected readonly toolColumns: NaifDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', strong: true, sortable: true, width: '180px' },
    { key: 'state', label: 'State', sortable: true, filterOptions: ['Running', 'Off', 'Saved'] },
    { key: 'host', label: 'Host', mono: true, sortable: true, filterable: true },
    { key: 'os', label: 'Operating system', sortable: true, hidden: true },
    { key: 'vcpu', label: 'vCPU', numeric: true, sortable: true },
    { key: 'memory', label: 'Memory', numeric: true, unit: 'GB', sortable: true },
    {
      key: 'used',
      label: 'Used',
      numeric: true,
      format: capacity,
      sortable: true,
      exportValue: (r) => r.used,
    },
  ];
  protected readonly toolFilters = signal<NaifDatagridFilters>({});
  protected readonly toolState = signal<NaifDatagridColumnState | null>(null);
  protected readonly toolsLast = signal('—');

  protected toolsSaid(what: string): void {
    this.toolsLast.set(what);
  }

  // P · many rows
  protected readonly picked = signal<unknown>('sql-prd-01');
  protected readonly moreRows = signal<Vm[]>(FLEET.slice(0, 25));
  protected readonly moreLoading = signal(false);
  protected readonly morePaging = computed<NaifDatagridPaging>(() => ({
    mode: 'more',
    hasMore: this.moreRows().length < 100,
    loadingMore: this.moreLoading(),
    moreTotal: 100,
  }));
  private moreTimer: ReturnType<typeof setTimeout> | null = null;

  protected onMore(): void {
    if (this.moreLoading()) return;
    this.moreLoading.set(true);
    this.moreTimer = setTimeout(() => {
      this.moreRows.update((rows) => FLEET.slice(0, Math.min(100, rows.length + 25)));
      this.moreLoading.set(false);
    }, 700);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const t of this.timers) clearTimeout(t);
      if (this.serverTimer) clearTimeout(this.serverTimer);
      if (this.liveTimer) clearInterval(this.liveTimer);
      if (this.moreTimer) clearTimeout(this.moreTimer);
    });
    this.replay();
  }
}
