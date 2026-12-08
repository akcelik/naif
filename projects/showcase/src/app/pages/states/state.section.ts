import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  NaifBreadcrumb,
  NaifButton,
  NaifObjectCard,
  NaifCardGrid,
  NaifObjectCardMeasure,
  NaifCellDef,
  NaifCrumb,
  NaifDatagrid,
  NaifDatagridColumn,
  NaifDatagridEmpty,
  NaifDatagridScope,
  NaifField,
  NaifInput,
  NaifSheet,
  NaifEmptyState,
  NaifEmptyVariant,
  NaifEmptyVariantExtra,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
  NaifTree,
  NaifTreeNodeData,
  NaifTreePanel,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface Vm {
  id: string;
  name: string;
  state: 'Running' | 'Off';
  host: string;
  cpu: number | null;
}

interface HostRow {
  id: string;
  name: string;
  state: NaifStatus | NaifStatusExtra;
  stateText: string;
  stale: boolean;
  vms: number | null;
  cpu: number | null;
  memory: number | null;
}

interface Cluster {
  name: string;
  status: NaifStatus | NaifStatusExtra;
  statusText: string;
  summary: string;
  cpu: number;
  mem: number;
}

const VMS: Vm[] = [
  { id: 'cbs-app-01', name: 'CBS-APP-01', state: 'Running', host: 'HV-DC2-N01', cpu: 34 },
  { id: 'cbs-app-02', name: 'CBS-APP-02', state: 'Running', host: 'HV-DC2-N02', cpu: 29 },
  { id: 'jump-adm-02', name: 'JUMP-ADM-02', state: 'Running', host: 'HV-DC2-N01', cpu: 6 },
  { id: 'mq-prd-01', name: 'MQ-PRD-01', state: 'Running', host: 'HV-DC2-N04', cpu: 12 },
  { id: 'batch-ngt-07', name: 'BATCH-NGT-07', state: 'Off', host: 'HV-DC2-N02', cpu: null },
];

const VM_COLUMNS: NaifDatagridColumn<Vm>[] = [
  { key: 'name', label: 'Name', strong: true, sortable: true },
  { key: 'state', label: 'State', sortable: true },
  { key: 'host', label: 'Host', mono: true, sortable: true },
  { key: 'cpu', label: 'CPU', meter: true, threshold: 70, sortable: true },
];

const VM_FILTERS: NaifDatagridScope<Vm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => r.state === 'Running' },
  { id: 'off', label: 'Stopped', predicate: (r) => r.state === 'Off' },
];

/** The last observation of HV-DC2-N05: 11:46 in Istanbul's day, 08:46 UTC. */
const LAST_SEEN = new Date(Date.UTC(2026, 11, 1, 8, 46, 2));
/** Since when HV-DC2-N05 has not answered (partial). */
const SILENT_SINCE = new Date(Date.UTC(2026, 11, 1, 8, 40, 0));

const HOSTS: HostRow[] = [
  {
    id: 'n02',
    name: 'HV-DC2-N02',
    state: 'success',
    stateText: 'Up',
    stale: false,
    vms: 39,
    cpu: 41,
    memory: 512,
  },
  {
    id: 'n03',
    name: 'HV-DC2-N03',
    state: 'success',
    stateText: 'Up',
    stale: false,
    vms: 31,
    cpu: 58,
    memory: 512,
  },
  {
    id: 'n05',
    name: 'HV-DC2-N05',
    state: 'success',
    stateText: 'Unknown',
    stale: true,
    // The last values it sent: drawn grey, never as if live (§19).
    vms: 30,
    cpu: 44,
    memory: 512,
  },
];

const HOST_COLUMNS: NaifDatagridColumn<HostRow>[] = [
  { key: 'name', label: 'Host', mono: true },
  { key: 'state', label: 'State' },
  { key: 'vms', label: 'VMs', numeric: true },
  { key: 'cpu', label: 'CPU', meter: true, threshold: 70 },
  { key: 'memory', label: 'Memory', numeric: true, unit: 'GB' },
];

const CLUSTERS: Cluster[] = [
  {
    name: 'DC2.Prd.CL.01',
    status: 'warning',
    statusText: 'Watch',
    summary: '8 hosts · 231 VMs',
    cpu: 52,
    mem: 74,
  },
  {
    name: 'DC2.Prd.CL.02',
    status: 'success',
    statusText: 'Healthy',
    summary: '8 hosts · 197 VMs',
    cpu: 36,
    mem: 59,
  },
  {
    name: 'DC2.TnD.CL.01',
    status: 'critical',
    statusText: 'Degraded',
    summary: '5 hosts · 118 VMs',
    cpu: 61,
    mem: 66,
  },
];

const N = (
  id: string,
  kind: string,
  over: Partial<NaifTreeNodeData> = {},
  children?: NaifTreeNodeData[],
): NaifTreeNodeData => ({ id, kind, label: id, ...over, ...(children ? { children } : {}) });

const INVENTORY: NaifTreeNodeData[] = [
  N('DC2', 'datacenter', {}, [
    N('DC2.Prd.CL.01', 'cluster', { count: 231 }, []),
    N('DC2.TnD.CL.01', 'cluster', {}, [
      N('Nodes', 'group', {}, [
        N('HV-DC2-N02', 'host', { count: 39 }, []),
        N('HV-DC2-N03', 'host', {}, [N('SQL-PRD-01', 'vm')]),
      ]),
    ]),
  ]),
];

const byId = (r: { id: string }) => r.id;

/** §19's states: data that is not simply there, said in its own place. */
@Component({
  selector: 'app-state-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifBreadcrumb,
    NaifButton,
    NaifObjectCard,
    NaifCardGrid,
    NaifObjectCardMeasure,
    NaifCellDef,
    NaifDatagrid,
    NaifDatagridEmpty,
    NaifField,
    NaifInput,
    NaifSheet,
    NaifEmptyState,
    NaifBadge,
    NaifTree,
    NaifTreePanel,
  ],
  template: `
    <section class="component" id="empty-state" aria-labelledby="empty-state-h">
      <div class="component__label nf-cetvel" lang="en">§19 · Empty state</div>
      <h2 id="empty-state-h" class="component__title">Boş durum</h2>
      <p class="component__lead">
        Veri her zaman orada değildir. Henüz gelmemiştir, hiç yoktur, aranan bulunmamıştır, yarısı
        gelmiştir, hiç gelmemiştir, eskimiştir, görmeye yetkiniz yoktur ya da nesne artık yoktur.
        Naif bu dokuz hâli tek bir bileşenle ve içeriğin kendi yerinde söyler: sheet'in kendisi,
        bandı ve tablonun başlık satırı yerinde kalır, kullanıcı nerede olduğunu hiç kaybetmez.
        <code>variant</code> UIStruct'ın beş hâlini (empty, denied, error, notfound, loading) ve
        Naif'in dördünü (no-match, refreshing, partial, stale) alır. Dönen çark, iskelet ve resim
        yoktur; kayan tek şey yükleme çizgisidir, o da ancak 400 ms'yi aşan bir beklemede görünür.
        Her durum üç soruya cevap verir: ne oldu, neyi etkiliyor, şimdi ne yapılabilir. Teknik
        ayrıntı cümleye değil, kopyalanan kod kutusuna yazılır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Boş</b>48 px kutu, 1 px kesik <code>line-dashed</code>; glif 20 / 1.1
          <code>text-secondary</code>, altında 14 · başlık <code>type-name</code> 15/600 · cümle 13
          <code>text-secondary</code>, üstte 6 · en fazla iki buton, üstte 16, ara 8 · ortalı, 40 24
        </p>
        <p class="nf-note">
          <b>Eşleşme yok</b>başlık satırının altında tek satır, 14 16; 13
          <code>text-secondary</code>, sorgu 600 <code>text-primary</code>, metin olarak · flat
          Clear filter · glif yok
        </p>
        <p class="nf-note">
          <b>Yükleme</b>2 px <code>accent</code> çizgi, genişliğin %30'u,
          <code>motion-loading</code> 1.2 s; yerin üst kenarında, yer tutmaz ·
          <code>delay-loading</code> 400 ms'den önce hiçbir şey · 13 <code>text-tertiary</code>, 14
          16 · <code>aria-live="polite"</code>
        </p>
        <p class="nf-note">
          <b>Yenileme</b>yalnız çizgi, yüksekliği 0: içerik oynamaz · "Refreshing…" bandın sözüdür
          (<code>naif-sheet</code> note, datagrid alt bandı)
        </p>
        <p class="nf-note">
          <b>Kısmi · eski</b>verinin üstünde bir satır, 8 16, en az 44, altında
          <code>line-row</code> · uyarı 14 <code>status-watch</code> ya da 6 px kesik halka
          <code>text-tertiary</code> (§9) · kaynak mono, saat <code>&lt;time&gt;</code>, UTC'si
          ipucunda · flat sm Retry now
        </p>
        <p class="nf-note">
          <b>Hata</b>24 · 6 px nokta ve başlık <code>status-critical</code> · cümle en fazla 72ch ·
          kod kutusu <code>type-mono</code>, <code>surface-ground</code>, çizgisiz
          <code>sheet-shadow</code>, 8 10, tek satır: yığın izi kesilir · Retry + Copy details
        </p>
        <p class="nf-note">
          <b>Retry</b>yalnız <code>retryable</code> ve sayfa <code>(retry)</code>'ı dinlerken
          çizilir; işe yaramayan düğme gösterilmez. Datagrid, ağaç ve grafikler kendi
          <code>(retry)</code>'larının dinlenip dinlenmediğini içlerine geçirir (K-73)
        </p>
        <p class="nf-note">
          <b>Yetkisiz · bulunamadı</b>boş gibi ortalı; kilit, büyüteç ya da nesnenin glifi · gereken
          rol · son bilinen yer · üst nesneye dönen bağlantı; kabuk ve breadcrumb yerinde
        </p>
        <p class="nf-note">
          <b>Başlık</b><code>level</code> 3: <code>h3</code> · <code>null</code> paragraf; kendi adı
          olan bir yerin (tablo, ağaç, kart) içinde paragraf yeter
        </p>
        <p class="nf-note">
          <b>sm</b>kutu yok; glif 16, başlığın satırında, ara 8 · başlık 13/600 · cümle ve butonlar
          altında · 12 16 · dar bir çerçeve için
        </p>
        <p class="nf-note">
          <b>Ton</b>glif bir durum sözüyle boyanır: <code>accent</code>, <code>success</code>,
          <code>warning</code>, <code>critical</code>; başka renk çizilmez (renk = durum)
        </p>
        <p class="nf-note">
          <b>Metin kuralı</b>ne oldu · neyi etkiliyor · şimdi ne yapılabilir. Yetki yoksa buton
          yerine kimin yapabileceği yazılır (<code>whoCan</code>)
        </p>
        <p class="nf-note good">
          <b>İyi</b
          ><span lang="en"
            >“HV-DC2-N05 did not answer within 30 s. No VM of DC2.TnD.CL.01 can be listed until it
            does.”</span
          >
          — ne oldu, neyi etkiliyor; ayrıntı kod kutusunda:
          <span class="mono" lang="en">WinRM timeout · HV-DC2-N05 · req 01JE2XQ7M4R9</span>
        </p>
        <p class="nf-note bad">
          <b>Kötü</b
          ><span lang="en"
            >“Error: The WS-Management service cannot complete the operation within the time
            specified (0x80338126) at Invoke-Command…”</span
          >
          — neyi etkilediği ve ne yapılacağı yok, teknik ayrıntı cümlenin içinde
        </p>
        <p class="nf-note">
          <b>Hareket</b>yalnız yükleme çizgisi; azaltılmış harekette tam genişlikte %40 durur
        </p>
        <p class="nf-note">
          <b>Sözler</b><code>provideNaifEmptyStateText()</code>; datagrid ve ağaç kendi sözlerini
          verir
        </p>
        <p class="nf-note">
          <b>Yoğunluk</b>durumda yoğunlukla değişen değer yok; Şekil G sık bir tabloda
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §19, §9; karar K-18, K-19</p>
      </div>

      <app-demo
        letter="A"
        heading="Boş"
        description="Koleksiyonda hiç öğe yok. Kesik kutu 'henüz yok' der; bir cümle neden boş olduğunu, iki buton sonraki adımı söyler. Sağda aynı tablo, ama kullanıcının VM yaratma yetkisi yok: buton yerine kimin yapabileceği yazılır. Başlık satırı iki tabloda da yerinde."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              ariaLabel="Virtual machines, none yet"
              noun="virtual machines"
              [columns]="vmColumns"
              [rows]="[]"
              [rowId]="byId"
            >
              <ng-template naifDatagridEmpty>
                <naif-empty-state
                  variant="empty"
                  noun="virtual machines"
                  icon="vm"
                  description="VMs appear here when hosts in DC2.TnD.CL.01 report them."
                  [live]="false"
                >
                  <button naif-button variant="primary" icon="plus">Create VM</button>
                  <button naif-button variant="flat">Import from vSphere</button>
                </naif-empty-state>
              </ng-template>
            </naif-datagrid>
            <naif-datagrid
              ariaLabel="Virtual machines, none yet, no right to create"
              noun="virtual machines"
              [columns]="vmColumns"
              [rows]="[]"
              [rowId]="byId"
            >
              <ng-template naifDatagridEmpty>
                <naif-empty-state
                  variant="empty"
                  noun="virtual machines"
                  icon="vm"
                  description="VMs appear here when hosts in DC2.TnD.CL.01 report them."
                  whoCan="A Compute Operator can create VMs in this cluster."
                  [live]="false"
                />
              </ng-template>
            </naif-datagrid>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Eşleşme yok"
        description="Arama ve filtre sonuç vermedi: başlık satırının altında tek satır, sorgu tırnak içinde ve metin olarak, sessiz bir Clear filter; glif yok. Solda tablo, sağda ağaç paneli: bant, filtre ve alt bant yerinde kalır. Clear filter iki yerde de her şeyi geri getirir; yeniden yazmayı deneyin."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              ariaLabel="Virtual machines, no match"
              noun="VMs"
              [columns]="vmColumns"
              [rows]="vms"
              [rowId]="byId"
              [filtering]="{ quick: true }"
              [scopes]="vmFilters"
              [(quickFilter)]="noMatchSearch"
              [(scope)]="noMatchFilter"
            />
            <naif-tree-panel
              class="panel"
              title="Hosts & clusters"
              summary="1 datacenter · 2 clusters"
              total="231 VMs"
            >
              <naif-tree
                ariaLabel="Hosts and clusters"
                [nodes]="inventory"
                [(filter)]="treeFilter"
              />
            </naif-tree-panel>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="İlk yükleme ve 400 ms"
        description="Veri hiç gelmedi: başlığın alt kenarında 2 px çizgi kayar, gövdede 'Loading virtual machines…' kibarca söylenir. 400 ms'den kısa bir yükleme hiçbir şey göstermez; ne çizgi ne söz. İki düğmeyle deneyin: 250 ms'lik yükleme sessizce biter, 2.5 s'lik yükleme 400 ms sonra görünür. Solda tablo, sağda ağaç paneli."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              ariaLabel="Virtual machines, first load"
              noun="virtual machines"
              [columns]="vmColumns"
              [rows]="loadRows()"
              [rowId]="byId"
              [loading]="loading()"
            />
            <naif-tree-panel
              class="panel"
              title="Hosts & clusters"
              summary="1 datacenter · 2 clusters"
              total="231 VMs"
            >
              @if (loading()) {
                <naif-empty-state variant="loading" noun="inventory" />
              } @else {
                <naif-tree label="Hosts and clusters, loaded" [nodes]="inventory" />
              }
            </naif-tree-panel>
          </div>
          <div class="actions">
            <button naif-button icon="refresh" (click)="load(250)">Replay a 250 ms load</button>
            <button naif-button icon="refresh" (click)="load(2500)">Replay a 2.5 s load</button>
            <span class="said" aria-live="polite">{{ loadSaid() }}</span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Yenileme"
        description="Veri var, yenisi isteniyor. Çizgi bandın alt kenarında kayar ama yer tutmaz: satırlar son veriyle kalır, hiçbiri yerinden oynamaz; 'Refreshing…' bandın kendi sözüdür. Seçim, sıra, kaydırma ve açık düğümler korunur."
      >
        <ng-template>
          <naif-sheet
            class="narrow"
            title="Volumes"
            context="DC2.TnD.VG.01"
            [description]="refreshing() ? 'Refreshing…' : ''"
          >
            @if (refreshing()) {
              <naif-empty-state variant="refreshing" />
            }
            <ul class="rows">
              @for (v of volumes; track v.name) {
                <li class="row">
                  <span class="mono">{{ v.name }}</span>
                  <naif-badge status="success">Online</naif-badge>
                  <span class="num"
                    >{{ v.used }}<span class="unit"> {{ v.unit }}</span></span
                  >
                </li>
              }
            </ul>
          </naif-sheet>
          <div class="actions">
            <button naif-button icon="refresh" (click)="refresh()">Replay a 2.5 s refresh</button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Kısmi"
        description="Bazı kaynaklar yanıt vermedi. Gelen veri gösterilir; üstünde status-watch bir satır hangi kaynağın ne zamandan beri susduğunu ve neyin eksik kaldığını söyler, Retry now ile yeniden sorulur. Saatin UTC karşılığı ipucunda."
      >
        <ng-template>
          <naif-sheet title="Virtual machines" context="DC2.TnD.CL.01">
            <naif-empty-state
              variant="partial"
              source="HV-DC2-N05"
              [since]="silentSince"
              description="Its 18 VMs are not in this list."
              (retry)="partialSaid.set('Asked HV-DC2-N05 again')"
            />
            <naif-datagrid
              ariaLabel="Virtual machines of DC2.TnD.CL.01, partial"
              noun="virtual machines"
              [columns]="vmColumns"
              [rows]="someVms"
              [rowId]="byId"
              flush
            />
          </naif-sheet>
          <p class="said" aria-live="polite">{{ partialSaid() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Hata"
        description="Hiç veri alınamadı. Kırmızı nokta ve başlık; ne olduğu ve neyi etkilediği; hata türü, kaynak ve istek kimliği mono bir kutuda, seçilebilir, Copy details ile destek kaydına aynen gider. Yığın izi gösterilmez. Retry'a basın: aynı yer önce yüklemeyi, sonra yine hatayı söyler. Sağda ağaç panelinde: dar bir yerde de kırılmaz; sayfası (retry)'ı dinlemediği için Retry yoktur."
      >
        <ng-template>
          <div class="pair">
            <naif-datagrid
              ariaLabel="Virtual machines, error"
              noun="virtual machines"
              [columns]="vmColumns"
              [rows]="[]"
              [rowId]="byId"
              [loading]="retrying()"
            >
              <ng-template naifDatagridEmpty>
                <naif-empty-state
                  variant="error"
                  noun="virtual machines"
                  source="HV-DC2-N05"
                  errorKind="WinRM timeout"
                  requestId="01JE2XQ7M4R9"
                  description="HV-DC2-N05 did not answer within 30 s. No VM of DC2.TnD.CL.01 can be listed until it does."
                  [live]="false"
                  (retry)="retry()"
                />
              </ng-template>
            </naif-datagrid>
            <naif-tree-panel class="panel" title="Hosts & clusters">
              <naif-empty-state
                variant="error"
                noun="the inventory"
                source="vmm-dc2.corp.local"
                errorKind="HTTP 503"
                requestId="01JE2XR1C8T4"
                description="The inventory service is not answering. The navigator stays empty until it does; open pages keep their data."
              />
            </naif-tree-panel>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Eski veri"
        description="Bir kaynak toplama aralığının üç katı süredir rapor vermedi. Üstte kesik halka ve 'as of' saati; o kaynağın satırında değerler gri, durum kesik halka ve 'Unknown · as of'. Eski veri asla yeşil görünmez; tazelenen değerler olduğu gibi kalır. Tablo sık yoğunlukta."
      >
        <ng-template>
          <div data-naif-density="compact">
            <naif-sheet title="Hosts" context="DC2.TnD.CL.01">
              <naif-empty-state
                variant="stale"
                source="HV-DC2-N05"
                [asOf]="lastSeen"
                description="Its values below are the last it sent."
                (retry)="staleSaid.set('Asked HV-DC2-N05 again')"
              />
              <naif-datagrid
                ariaLabel="Hosts of DC2.TnD.CL.01, one stale"
                noun="hosts"
                [columns]="hostColumns"
                [rows]="hosts"
                [rowId]="byId"
                [rowStatus]="hostTone"
                flush
              >
                <ng-template naifCell="state" let-h>
                  <naif-badge
                    [status]="h.state"
                    [stale]="h.stale"
                    [asOf]="h.stale ? lastSeen : null"
                    >{{ h.stateText }}</naif-badge
                  >
                </ng-template>
              </naif-datagrid>
            </naif-sheet>
          </div>
          <p class="said" aria-live="polite">{{ staleSaid() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="H"
        heading="Yetkisiz"
        description="403: nesne var ama kullanıcı göremez. Kabuk ve breadcrumb yerinde kalır, kullanıcı nerede olduğunu bilir; sayfa başı ve sekmeler yerine durum söyler: kime erişim yok, hangi rol gerekiyor, kimden istenir."
      >
        <ng-template>
          <div class="page-area">
            <naif-breadcrumb [items]="forbiddenTrail" current="DC2.TnD.CL.01" />
            <naif-empty-state
              variant="denied"
              object="DC2.TnD.CL.01"
              requiredRole="Cluster Reader"
              description="Ask a DC2 administrator for it; until then its hosts, VMs and storage stay hidden."
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="I"
        heading="Bulunamadı"
        description="Nesne silinmiş ya da kimlik artık geçersiz. Adı, son bilinen yeri ve üst nesneye dönen bağlantı. Kesik kutudaki glif nesnenin kendi türüdür: 'burada değil'."
      >
        <ng-template>
          <div class="page-area">
            <naif-breadcrumb [items]="notFoundTrail" current="SQL-PRD-01" />
            <naif-empty-state
              variant="notfound"
              icon="vm"
              object="SQL-PRD-01"
              lastKnown="DC2.TnD.CL.01, on HV-DC2-N03"
              description="It was deleted, or its ID is no longer valid."
              [parent]="parent"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="J"
        heading="Kart listesi"
        description="Kart ızgarası da aynı bileşeni kullanır; durum satırın tamamını kaplar. Üstte arama hiçbir cluster'a uymuyor (silin, kartlar gelir); altta hiç cluster yok."
      >
        <ng-template>
          <div class="cards">
            <naif-field class="cards__search" label="Filter clusters" labelHidden>
              <input
                naif-input
                type="search"
                placeholder="Filter by name"
                [value]="cardQuery()"
                (input)="cardQuery.set($any($event.target).value)"
              />
            </naif-field>
            <naif-card-grid>
              @for (c of shownClusters(); track c.name) {
                <naif-object-card
                  variant="compact"
                  kind="cluster"
                  [name]="c.name"
                  [status]="c.status"
                  [statusText]="c.statusText"
                  [summary]="c.summary"
                  href="#empty-state"
                  (opened)="stay($event)"
                >
                  <div naif-object-card-measure label="CPU" [value]="c.cpu" unit="%"></div>
                  <div naif-object-card-measure label="Mem" [value]="c.mem" unit="%"></div>
                </naif-object-card>
              } @empty {
                <naif-empty-state
                  variant="no-match"
                  noun="clusters"
                  [query]="cardQuery()"
                  (clear)="cardQuery.set('')"
                />
              }
            </naif-card-grid>
            <naif-card-grid>
              <naif-empty-state
                variant="empty"
                noun="clusters"
                icon="cl"
                description="Clusters appear here once a host group in DC3 is added."
              >
                <button naif-button variant="primary" icon="plus">Add cluster</button>
              </naif-empty-state>
            </naif-card-grid>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="K"
        heading="Dar çerçeve, başlık ve ton"
        description='size="sm" dar bir sheet içindir: kutu düşer, glif başlığın satırına geçer. Başlık varsayılan olarak h3&apos;tür; kendi adı olan bir yerin içinde level null onu paragrafa çevirir. Üçüncüde status: glif bir durum sözüyle boyanır.'
      >
        <ng-template>
          <div class="trio">
            <naif-sheet title="Snapshots" context="SQL-PRD-01">
              <naif-empty-state
                variant="empty"
                size="sm"
                noun="snapshots"
                [level]="null"
                description="Snapshots of SQL-PRD-01 appear here once one is taken."
              >
                <button naif-button variant="primary" icon="plus">Take snapshot</button>
              </naif-empty-state>
            </naif-sheet>
            <naif-sheet title="Hosts" context="DC2.TnD.CL.01">
              <naif-empty-state
                variant="denied"
                size="sm"
                object="DC2.TnD.CL.01"
                requiredRole="Cluster Reader"
                [level]="null"
              />
            </naif-sheet>
            <naif-sheet title="Backups" context="SQL-PRD-01">
              <naif-empty-state
                variant="empty"
                size="sm"
                status="warning"
                icon="warning"
                title="No backup in 7 days"
                [level]="4"
                description="The last backup of SQL-PRD-01 is older than its policy allows."
              />
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifEmptyState"
        [rows]="[
          [
            'naif-empty-state',
            'component',
            '—',
            'İçeriğin yerinde; projekte butonlar (en fazla iki)',
          ],
          [
            'variant',
            kinds,
            'empty',
            'UIStruct: beş hâl (NaifEmptyVariant) · Naif: dört hâl (NaifEmptyVariantExtra)',
          ],
          ['noun', 'string', 'items', 'Varsayılan sözler: Loading <noun>…, No <noun> yet'],
          ['title', 'string', '—', 'Durumun ana sözü yerine sayfanınki'],
          ['level', '2–6 | null', '3', 'Başlık hN; null paragraf · UIStruct adı: titleLevel'],
          ['description', 'string', '—', 'Neyi etkiliyor, ne yapılabilir'],
          [
            'icon',
            'NaifIconKey',
            'folder · lock · search',
            'Kesik kutudaki glif (boş, yetkisiz, bulunamadı); boşsa hâlin kendi glifi',
          ],
          ['size', 'md | sm', 'md', 'sm: kutusuz, glif başlığın satırında; dar çerçeve için'],
          [
            'status',
            'NaifStatus',
            '—',
            'Glifin rengi: accent, success, warning, critical; neutral mürekkep · UIStruct adı: tone',
          ],
          ['whoCan', 'string', '—', 'Boş: yetki yoksa butonların yerine kimin yapabileceği'],
          [
            'query / filter',
            'string / string | null',
            '— / null',
            'Eşleşme yok; sorgu metin olarak',
          ],
          ['source', 'string', '—', 'Kısmi, eski, hata: susan kaynak, mono'],
          ['since / asOf', 'Date | string', 'null', 'Kısmi: ne zamandan beri · eski: as of'],
          ['errorKind / requestId', 'string', '—', 'Kod kutusu: tür · kaynak · istek; tek satır'],
          ['object / requiredRole', 'string', '—', 'Yetkisiz: nesne ve gereken rol'],
          [
            'lastKnown / parent',
            'string / NaifCrumb',
            '— / null',
            'Bulunamadı: son yer, üst nesne',
          ],
          ['retryable', 'boolean', 'true', 'Retry ve Retry now; (retry) dinlenmiyorsa çizilmez'],
          ['delayed', 'boolean', 'true', 'Yükleme 400 ms sonra; false hemen (sahibi beklediyse)'],
          ['line', 'boolean', 'true', 'Yükleme çizgisi; false, çizgiyi sahibi çiziyorsa'],
          ['live', 'boolean', 'true', 'aria-live polite; false, sahibi canlı bölgeyse'],
          ['(clear)', 'void', '—', 'Eşleşme yok: Clear filter'],
          ['(retry)', 'void', '—', 'Kısmi, eski, hata: Retry'],
          [
            'provideNaifEmptyStateText()',
            'Provider',
            'English',
            'Sözler; datagrid ve ağaç kendininkini verir',
          ],
          [
            'naif-card-grid > naif-empty-state',
            'CSS',
            '—',
            'Kart ızgarasında satırın tamamını kaplar',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .pair {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 340px;
        gap: 24px;
        align-items: start;
      }
      .panel {
        min-height: 280px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        margin-top: 16px;
      }
      .said {
        min-height: 1lh;
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .actions .said {
        margin: 0;
      }
      .narrow {
        max-width: 560px;
      }
      .rows {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto 88px;
        align-items: center;
        gap: 16px;
        min-height: 44px;
        padding: 6px 16px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-body);
      }
      .row:last-child {
        border-bottom: 0;
      }
      .mono {
        font-family: var(--nf-font-mono);
      }
      .num {
        text-align: end;
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .page-area {
        padding: 20px 0 0;
        border-top: 1px solid var(--nf-line-rule);
      }
      .cards {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .cards__search {
        width: 260px;
        max-width: 100%;
      }
      .cards > naif-card-grid + naif-card-grid {
        margin-top: 24px;
      }
      .trio {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 24px;
        align-items: start;
      }
      .good b {
        color: var(--nf-status-ok);
      }
      .bad b {
        color: var(--nf-status-critical);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 960px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class StateSection {
  protected readonly byId = byId;
  protected readonly vms = VMS;
  protected readonly someVms = VMS.slice(0, 4);
  protected readonly vmColumns = VM_COLUMNS;
  protected readonly vmFilters = VM_FILTERS;
  protected readonly hosts = HOSTS;
  protected readonly hostColumns = HOST_COLUMNS;
  protected readonly hostTone = (h: HostRow) => (h.stale ? ('muted' as const) : null);
  protected readonly inventory = INVENTORY;
  protected readonly lastSeen = LAST_SEEN;
  protected readonly silentSince = SILENT_SINCE;
  protected readonly kinds: string = (
    [
      'empty',
      'no-match',
      'loading',
      'refreshing',
      'partial',
      'error',
      'stale',
      'denied',
      'notfound',
    ] satisfies (NaifEmptyVariant | NaifEmptyVariantExtra)[]
  ).join(' | ');

  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const t of this.timers) clearTimeout(t);
    });
  }

  private later(ms: number, run: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      run();
    }, ms);
    this.timers.add(t);
  }

  // B · no match
  protected readonly noMatchSearch = signal('zzz');
  protected readonly noMatchFilter = signal<string | null>('running');
  protected readonly treeFilter = signal('zzz');

  // C · the first load, and the 400 ms rule. It starts loading and stays so
  // until a replay, so the figure shows the state.
  protected readonly loading = signal(true);
  protected readonly loadRows = computed(() => (this.loading() ? [] : VMS));
  protected readonly loadSaid = signal('');
  private loadRun = 0;

  protected load(ms: number): void {
    const run = ++this.loadRun;
    this.loading.set(true);
    this.loadSaid.set('');
    this.later(ms, () => {
      if (run !== this.loadRun) return;
      this.loading.set(false);
      this.loadSaid.set(`Loaded in ${new Intl.NumberFormat('en-US').format(ms)} ms`);
    });
  }

  // D · refreshing: on until replayed, then a 2.5 s refresh.
  protected readonly refreshing = signal(true);
  protected readonly volumes = [
    { name: 'DC2.CSV.Prd.Int.T01.L001', used: '5.86', unit: 'TB' },
    { name: 'DC2.CSV.Prd.Int.T01.L002', used: '4.12', unit: 'TB' },
    { name: 'DC2.CSV.Prd.Int.T01.L003', used: '847', unit: 'GB' },
  ];
  private refreshRun = 0;

  protected refresh(): void {
    const run = ++this.refreshRun;
    this.refreshing.set(true);
    this.later(2500, () => {
      if (run === this.refreshRun) this.refreshing.set(false);
    });
  }

  // E, G · partial and stale
  protected readonly partialSaid = signal('');
  protected readonly staleSaid = signal('');

  // F · error: Retry loads again, and fails again.
  protected readonly retrying = signal(false);

  protected retry(): void {
    this.retrying.set(true);
    this.later(1500, () => this.retrying.set(false));
  }

  // H, I · forbidden and not found
  protected readonly forbiddenTrail: NaifCrumb[] = [
    { label: 'DC2', href: '#empty-state' },
    { label: 'Clusters', href: '#empty-state' },
  ];
  protected readonly notFoundTrail: NaifCrumb[] = [
    { label: 'DC2', href: '#empty-state' },
    { label: 'DC2.TnD.CL.01', href: '#empty-state' },
    { label: 'Virtual machines', href: '#empty-state' },
  ];
  protected readonly parent: NaifCrumb = { label: 'DC2.TnD.CL.01', href: '#empty-state' };

  // J · cards
  protected readonly cardQuery = signal('CL.09');
  protected readonly shownClusters = computed(() => {
    const q = this.cardQuery().trim().toLowerCase();
    return q ? CLUSTERS.filter((c) => c.name.toLowerCase().includes(q)) : CLUSTERS;
  });

  protected stay(event: MouseEvent): void {
    event.preventDefault();
  }
}
