import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  NaifBadge,
  NaifBreadcrumb,
  NaifButton,
  NaifCellDef,
  NaifConfirmService,
  NaifDatagrid,
  NaifDesc,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifEmptyState,
  NaifLedger,
  NaifMeter,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderCrumbs,
  NaifPageHeaderTitleMeta,
  NaifPropertyGrid,
  NaifPropertySheet,
  NaifSheet,
  NaifSheetActions,
  NaifSheetRow,
  NaifTabPanel,
  NaifTabs,
  NaifTimeSeries,
  type NaifLedgerEntry,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';
import {
  BUSIEST,
  BUSY_COLUMNS,
  COMPUTE_GUARD,
  CPU_NOW,
  CPU_SEEN,
  CSVS,
  CSV_COLUMNS,
  HISTORY,
  LAST_SEEN,
  LOGICAL,
  MEMORY_GB,
  MEMORY_NOW,
  MEMORY_SEEN,
  MEMORY_USED_GB,
  NETWORK_SERIES,
  NICS,
  NIC_COLUMNS,
  NOW,
  PAUSE,
  RESTART,
  RUNNING,
  SAID,
  STALE_SERIES,
  STORAGE_GUARD,
  STORAGE_NOW,
  STORAGE_SIZE_TB,
  STORAGE_USED_TB,
  TABS,
  TRAIL,
  USAGE_EVENTS,
  USAGE_SERIES,
  VCPU,
  VMS,
  VM_COLUMNS,
  VM_SCOPES,
  type HostVm,
} from './host.data';

/** Plate III of the examples (K-81): host detail, a whole screen from Naif's parts. */
@Component({
  selector: 'app-host-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    NaifBadge,
    NaifBreadcrumb,
    NaifButton,
    NaifCellDef,
    NaifDatagrid,
    NaifDesc,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifDropdownTrigger,
    NaifEmptyState,
    NaifLedger,
    NaifMeter,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderCrumbs,
    NaifPageHeaderTitleMeta,
    NaifPropertyGrid,
    NaifPropertySheet,
    NaifSheet,
    NaifSheetActions,
    NaifSheetRow,
    NaifTabPanel,
    NaifTabs,
    NaifTimeSeries,
  ],
  template: `
    <section class="component" id="makine" aria-labelledby="makine-h">
      <!-- One flex item: the cetvel's gap goes before the label, not inside it. -->
      <div class="component__label nf-cetvel">
        <span>Levha III · <span lang="en">Host detail</span></span>
      </div>
      <h2 id="makine-h" class="component__title">Ana makine</h2>
      <p class="component__lead">
        Envanterde bir satıra basan operatör bu sayfaya gelir: tek bir makine, önce durumuyla. Nesne
        başlığı onun kim olduğunu, nerede durduğunu ve ne yapılabileceğini söyler; sekmeler sayfanın
        bölümleridir ve hiçbiri boş açılmaz. Özet, ayrı yazılmış parçaların aynı dili konuştuğu
        yerdir: grafiğin eşiği meter'ın çentiğidir, datagrid'deki ölçer kapasite satırındakiyle aynı
        çizilir, defterdeki başarısız iş sekmenin kırmızı sayacında da görünür. Bellek sabah iki VM
        gelince eşiği geçti; bunu grafik, meter ve olay listesi üç ayrı yerden, aynı kehribarla
        anlatır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Bileşenler</b>page header · breadcrumb · badge · button · dropdown · tabs (tablist) ·
          time series · sheet · meter · datagrid · property sheet · ledger · confirm · empty state
        </p>
        <p class="nf-note">
          <b>Yerleşim</b>başlık, 8 px sonra sekmeler, 24 px sonra panel. Özet iki kolon, 2fr + 1fr,
          aralık 24: solda grafik, en yoğun VM'ler ve son olaylar; sağda kapasite ve künye. Levha
          860 px'in altına inince tek kolon (kapsayıcı sorgusu); tablolar kendi kâğıtlarında kayar
        </p>
        <p class="nf-note">
          <b>Durumlar</b>Up; eşiği geçen bellek ve VM; süren, başarısız ve iptal edilmiş iş; kapalı
          VM; bağlantısız adaptör; yetkisiz eylem, gerekçesi ipucunda. Pause and drain onay ister,
          sonra Paused · draining; Restart ancak o zaman açılır. Şekil A: eski veri
        </p>
        <p class="nf-note"><b>Veri</b>“şimdi” 2 Aralık 16:40, okurun saatiyle; sayılar uydurma</p>
        <p class="nf-note"><b>Kaynak</b>K-81; UIStruct host detail senaryosu</p>
      </div>

      <app-demo
        term="Levha"
        letter="III"
        heading="Bir makinenin sayfası"
        description="HV-DC2-N03, envanterden açıldığı gibi: kimlik, durum ve eylemler; beş sekme; özette son 24 saat, kapasite, en yoğun VM'ler, son olaylar ve makinenin künyesi. Sekmeler çalışır; Pause and drain önce sorar, Restart makine durdurulana kadar gerekçesiyle kapalı kalır."
      >
        <ng-template>
          <div class="plate host">
            <naif-page-header
              kind="host"
              context="DC2.Prd.CL.01"
              title="HV-DC2-N03"
              description="Hyper-V host in rack B07. Runs 14 of its 16 virtual machines and owns one CSV."
              [level]="4"
            >
              <naif-breadcrumb
                naifPageHeaderCrumbs
                [items]="trail"
                current="HV-DC2-N03"
                aria-label="Breadcrumb, HV-DC2-N03"
              />
              <naif-badge naifPageHeaderTitleMeta [status]="paused() ? 'accent' : 'success'">{{
                paused() ? 'Paused · draining' : 'Up'
              }}</naif-badge>
              <button
                naif-button
                naifPageHeaderActions
                [icon]="paused() ? 'start' : 'pause'"
                (click)="pauseOrResume()"
              >
                {{ paused() ? 'Resume' : 'Pause and drain…' }}
              </button>
              <button
                naif-button
                naifPageHeaderActions
                variant="flat"
                icon="more"
                iconOnly
                aria-label="More actions for HV-DC2-N03"
                [naifDropdownTrigger]="more"
              ></button>
            </naif-page-header>
            <naif-dropdown #more title="Host · HV-DC2-N03">
              <button
                naifDropdownItem
                icon="power"
                [disabled]="!paused()"
                disabledReason="Pause and drain the host first"
                (click)="restart()"
              >
                Restart…
              </button>
              <naif-dropdown-divider />
              <button
                naifDropdownItem
                icon="trash"
                critical
                disabled
                disabledReason="Needs the Cluster Administrator role"
              >
                Remove from cluster…
              </button>
            </naif-dropdown>

            <naif-tabs
              #sections
              class="host__tabs"
              mode="tablist"
              aria-label="Sections of HV-DC2-N03"
              [items]="tabs"
              [(activeId)]="tab"
            />

            @switch (tab()) {
              @case ('summary') {
                <div class="host__panel summary" naifTabPanel="summary" [naifTabPanelOf]="sections">
                  <naif-time-series
                    class="summary__chart"
                    title="CPU and memory"
                    context="HV-DC2-N03"
                    [level]="5"
                    [series]="usage"
                    [guardrail]="computeGuard"
                    [events]="usageEvents"
                    [now]="now"
                    [interval]="fiveMinutes"
                    [ranges]="day"
                    [height]="220"
                  />

                  <naif-sheet class="summary__cap" title="Capacity" [level]="5">
                    <ul class="host__list">
                      <li naifSheetRow class="cap">
                        <naif-meter label="CPU" [value]="cpuNow" [threshold]="computeGuard" />
                        <p class="cap__note">
                          <span class="cap__num">{{ n(vcpu) }}</span> vCPU on
                          <span class="cap__num">{{ n(logical) }}</span> logical processors
                        </p>
                      </li>
                      <li naifSheetRow class="cap">
                        <naif-meter label="Memory" [value]="memoryNow" [threshold]="computeGuard" />
                        <p class="cap__note">
                          <span class="cap__num">{{ n(memoryUsed) }}</span> of
                          <span class="cap__num">{{ n(memoryGb) }}</span> GB in use · guardrail
                          {{ n(computeGuard) }}%
                        </p>
                      </li>
                      <li naifSheetRow class="cap">
                        <naif-meter
                          label="Storage"
                          [value]="storageNow"
                          [threshold]="storageGuard"
                        />
                        <p class="cap__note">
                          <span class="cap__num">{{ n(storageUsed) }}</span> of
                          <span class="cap__num">{{ n(storageSize) }}</span> TB on
                          {{ csvs.length }} CSVs
                        </p>
                      </li>
                    </ul>
                  </naif-sheet>

                  <naif-sheet class="summary__vms" title="Busiest virtual machines" [level]="5">
                    <button
                      naif-button
                      variant="flat"
                      size="sm"
                      naifSheetActions
                      (click)="tab.set('vms')"
                    >
                      All {{ vms.length }} VMs
                    </button>
                    <naif-datagrid
                      ariaLabel="Busiest virtual machines on HV-DC2-N03"
                      noun="virtual machines"
                      [columns]="busyColumns"
                      [rows]="busiest"
                      rowId="id"
                      flush
                    />
                  </naif-sheet>

                  <naif-sheet class="summary__events" title="Recent events" [level]="5">
                    <button
                      naif-button
                      variant="flat"
                      size="sm"
                      naifSheetActions
                      (click)="tab.set('events')"
                    >
                      All events
                    </button>
                    <ol class="host__list events">
                      @for (e of recent(); track e.id) {
                        <li naifSheetRow class="ev">
                          <time class="ev__at">{{ clock(e.at) }}</time>
                          <span class="ev__what"
                            >{{ e.event }} <span class="ev__object">{{ e.object }}</span></span
                          >
                          <naif-badge class="ev__state" [status]="said[e.state].status">{{
                            outcome(e)
                          }}</naif-badge>
                        </li>
                      }
                    </ol>
                  </naif-sheet>

                  <naif-property-grid class="summary__facts">
                    <naif-property-sheet title="Host" [level]="5">
                      <div naifDesc label="Model">PowerEdge R760</div>
                      <div naifDesc label="Processors">
                        2 × Xeon Gold 6430 <span class="quiet">· 64 cores</span>
                      </div>
                      <div naifDesc label="Memory">
                        {{ n(memoryGb) }} <span class="quiet">GB</span>
                      </div>
                      <div naifDesc label="System">Windows Server 2022 Datacenter</div>
                      <div naifDesc label="Cluster"><a href="#makine">DC2.Prd.CL.01</a></div>
                      <div naifDesc label="Address" mono copyable copyLabel="Copy address">
                        10.20.4.23
                      </div>
                      <div naifDesc label="Uptime">
                        41 <span class="quiet">days · since 22 Oct</span>
                      </div>
                      <div naifDesc label="Updates">
                        Current <span class="quiet">· scanned 30 Nov</span>
                      </div>
                    </naif-property-sheet>
                  </naif-property-grid>
                </div>
              }
              @case ('vms') {
                <div class="host__panel" naifTabPanel="vms" [naifTabPanelOf]="sections">
                  <naif-datagrid
                    ariaLabel="Virtual machines on HV-DC2-N03"
                    noun="virtual machines"
                    [columns]="vmColumns"
                    [rows]="vms"
                    rowId="id"
                    [rowName]="nameOf"
                    [filtering]="{ quick: true }"
                    [scopes]="vmScopes"
                    [columnState]="{ sortKey: 'cpu', sortDir: 'desc' }"
                  >
                    <ng-template naifCell="state" let-v>
                      <naif-badge [status]="v.state === 'Running' ? 'success' : 'off'">{{
                        v.state
                      }}</naif-badge>
                    </ng-template>
                  </naif-datagrid>
                </div>
              }
              @case ('storage') {
                <div class="host__panel" naifTabPanel="storage" [naifTabPanelOf]="sections">
                  <naif-datagrid
                    ariaLabel="Cluster shared volumes of HV-DC2-N03's VMs"
                    noun="volumes"
                    [columns]="csvColumns"
                    [rows]="csvs"
                    rowId="id"
                  >
                    <ng-template naifCell="state" let-c>
                      <naif-badge status="success">{{ c.state }}</naif-badge>
                    </ng-template>
                  </naif-datagrid>
                </div>
              }
              @case ('network') {
                <div class="host__panel stack" naifTabPanel="network" [naifTabPanelOf]="sections">
                  <naif-time-series
                    title="Network"
                    context="Team 25G"
                    unit="rate"
                    [level]="5"
                    [series]="network"
                    [now]="now"
                    [interval]="fiveMinutes"
                    [ranges]="day"
                    [height]="180"
                  />
                  <naif-datagrid
                    ariaLabel="Network adapters of HV-DC2-N03"
                    noun="adapters"
                    [columns]="nicColumns"
                    [rows]="nics"
                    rowId="id"
                  >
                    <ng-template naifCell="link" let-a>
                      <naif-badge [status]="a.link === 'Up' ? 'success' : 'off'">{{
                        a.link
                      }}</naif-badge>
                    </ng-template>
                  </naif-datagrid>
                </div>
              }
              @case ('events') {
                <div class="host__panel" naifTabPanel="events" [naifTabPanelOf]="sections">
                  <naif-ledger
                    ariaLabel="Events of HV-DC2-N03"
                    noun="events"
                    [entries]="history()"
                    [now]="now"
                  />
                </div>
              }
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="A"
        heading="Sesi kesilen makine"
        description="Aynı makine 16:05'ten beri cevap vermiyor. Durum kesik halkaya ve son cevabın saatine döner; grafik o andan sonrasını gri ve kesik çizer, kapasite son gönderilen değerleri gri okur ve eşiği geçen belleği bile renklendirmez. Eski veri hiçbir zaman sağlıklı görünmez."
      >
        <ng-template>
          <div class="plate host">
            <naif-page-header kind="host" context="DC2.Prd.CL.01" title="HV-DC2-N03" [level]="4">
              <naif-badge naifPageHeaderTitleMeta status="success" stale [asOf]="lastSeen"
                >Up</naif-badge
              >
            </naif-page-header>
            <div class="summary summary--stale">
              <naif-time-series
                class="summary__chart"
                title="CPU and memory"
                context="HV-DC2-N03"
                [level]="5"
                [series]="staleUsage"
                [guardrail]="computeGuard"
                [now]="now"
                [staleFrom]="lastSeen"
                [interval]="fiveMinutes"
                [ranges]="day"
                [height]="220"
              />
              <naif-sheet class="summary__cap" title="Capacity" [level]="5">
                <naif-empty-state
                  variant="stale"
                  source="HV-DC2-N03"
                  [asOf]="lastSeen"
                  description="The values below are the last it sent."
                />
                <ul class="host__list">
                  <li naifSheetRow class="cap">
                    <naif-meter label="CPU" [value]="cpuSeen" [threshold]="computeGuard" stale />
                  </li>
                  <li naifSheetRow class="cap">
                    <naif-meter
                      label="Memory"
                      [value]="memorySeen"
                      [threshold]="computeGuard"
                      stale
                    />
                  </li>
                </ul>
              </naif-sheet>
            </div>
          </div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [
    SECTION_STYLES,
    EXAMPLE_STYLES,
    `
      /* The plate's own measure: its columns answer to its width, not the window's. */
      .host {
        container: makine / inline-size;
        gap: 0;
      }
      .host__tabs {
        margin-top: 8px;
      }
      .host__panel {
        min-width: 0;
        margin-top: 24px;
      }
      .stack {
        display: grid;
        gap: 24px;
      }
      .host__list {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      /* The summary: the moving picture on the left, what the host has on the right. */
      .summary {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
        grid-template-areas:
          'chart cap'
          'vms facts'
          'events facts';
        gap: 24px;
        align-items: start;
      }
      .summary--stale {
        grid-template-areas: 'chart cap';
        margin-top: 24px;
      }
      .summary__chart {
        grid-area: chart;
      }
      .summary__cap {
        grid-area: cap;
      }
      .summary__vms {
        grid-area: vms;
      }
      .summary__events {
        grid-area: events;
      }
      .summary__facts {
        grid-area: facts;
      }
      @container makine (max-width: 860px) {
        .summary {
          grid-template-columns: minmax(0, 1fr);
          grid-template-areas: 'chart' 'cap' 'vms' 'events' 'facts';
        }
        .summary--stale {
          grid-template-areas: 'chart' 'cap';
        }
      }

      /* A capacity row: the meter, and under it what the share is of. */
      .cap {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        padding-block: 14px;
      }
      .cap > naif-meter {
        width: 100%;
      }
      .cap__note {
        margin: 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .cap__num {
        color: var(--nf-text-secondary);
      }

      /* An event: its time, what was done to what, and how it ended. */
      .events {
        container: makine-events / inline-size;
      }
      .ev {
        display: grid;
        grid-template-columns: 44px minmax(0, 1fr);
        gap: 4px 16px;
        align-items: baseline;
        padding-block: 10px;
      }
      .ev__at {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        color: var(--nf-text-tertiary);
      }
      .ev__what {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      /* In a narrow sheet the object takes its own line, whole. */
      .ev__object {
        display: block;
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .ev__state {
        grid-column: 2;
        font: var(--nf-type-meta);
      }
      @container makine-events (min-width: 520px) {
        .ev {
          grid-template-columns: 44px minmax(0, 1fr) auto;
        }
        .ev__object {
          display: inline;
        }
        .ev__state {
          grid-column: 3;
        }
      }

      .quiet {
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class HostExample {
  private readonly confirm = inject(NaifConfirmService);
  private readonly locale = inject(LOCALE_ID);
  private readonly number = new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 });
  private readonly hours = new Intl.DateTimeFormat(this.locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  protected readonly trail = TRAIL;
  protected readonly tabs = TABS;
  protected readonly tab = signal<string | null>('summary');

  protected readonly now = NOW;
  protected readonly lastSeen = LAST_SEEN;
  protected readonly fiveMinutes = 5 * 60_000;
  protected readonly day = ['24h'] as const;
  protected readonly usage = USAGE_SERIES;
  protected readonly usageEvents = USAGE_EVENTS;
  protected readonly staleUsage = STALE_SERIES;
  protected readonly network = NETWORK_SERIES;

  protected readonly computeGuard = COMPUTE_GUARD;
  protected readonly storageGuard = STORAGE_GUARD;
  protected readonly cpuNow = CPU_NOW;
  protected readonly memoryNow = MEMORY_NOW;
  protected readonly storageNow = STORAGE_NOW;
  protected readonly cpuSeen = CPU_SEEN;
  protected readonly memorySeen = MEMORY_SEEN;
  protected readonly vcpu = VCPU;
  protected readonly logical = LOGICAL;
  protected readonly memoryGb = MEMORY_GB;
  protected readonly memoryUsed = MEMORY_USED_GB;
  protected readonly storageUsed = STORAGE_USED_TB;
  protected readonly storageSize = STORAGE_SIZE_TB;

  protected readonly vms = VMS;
  protected readonly busiest = BUSIEST;
  protected readonly busyColumns = BUSY_COLUMNS;
  protected readonly vmColumns = VM_COLUMNS;
  protected readonly vmScopes = VM_SCOPES;
  protected readonly csvs = CSVS;
  protected readonly csvColumns = CSV_COLUMNS;
  protected readonly nics = NICS;
  protected readonly nicColumns = NIC_COLUMNS;
  protected readonly said = SAID;
  protected readonly nameOf = (v: HostVm) => v.name;

  /** Paused by the reader: the host takes no new VMs and drains. */
  protected readonly paused = signal(false);
  /** What the reader started on this page, newest first, before the history. */
  private readonly started = signal<NaifLedgerEntry[]>([]);
  protected readonly history = computed(() => [...this.started(), ...HISTORY]);
  protected readonly recent = computed(() => this.history().slice(0, 4));

  protected n(value: number): string {
    return this.number.format(value);
  }

  /** A row's outcome in words: "Running · 40%", "Failed". */
  protected outcome(e: NaifLedgerEntry): string {
    const words = this.said[e.state].words;
    return typeof e.progress === 'number' ? `${words} · ${this.n(e.progress)}%` : words;
  }

  protected clock(at: Date | string): string {
    return this.hours.format(new Date(at));
  }

  protected async pauseOrResume(): Promise<void> {
    if (this.paused()) {
      this.paused.set(false);
      this.started.update((list) =>
        list.map((e) =>
          e.event === 'Pause and drain' && e.state === 'running'
            ? { ...e, state: 'cancelled', detail: 'Resumed before the drain finished.' }
            : e,
        ),
      );
      this.log('Resume', 'done');
      return;
    }
    if (await this.confirm.confirm(PAUSE)) {
      this.paused.set(true);
      this.log('Pause and drain', 'running', `${RUNNING} VMs to move`);
    }
  }

  protected async restart(): Promise<void> {
    if (!this.paused()) return;
    if (await this.confirm.confirm(RESTART)) this.log('Restart', 'running');
  }

  private log(event: string, state: NaifLedgerEntry['state'], detail?: string): void {
    this.started.update((list) => [
      {
        id: `reader-${list.length}`,
        at: NOW,
        event,
        object: 'HV-DC2-N03',
        initiator: 'you',
        state,
        detail: detail ?? null,
      },
      ...list,
    ]);
  }
}
