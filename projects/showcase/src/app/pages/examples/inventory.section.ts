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
  NaifBreadcrumb,
  NaifBreadcrumbItem,
  NaifButton,
  NaifCellDef,
  NaifConfirmService,
  NaifDatagrid,
  NaifDatagridBulkAction,
  NaifDatagridBulkEvent,
  NaifDatagridColumn,
  NaifDatagridColumnState,
  NaifDatagridEmpty,
  NaifDatagridFooter,
  NaifDatagridRowAction,
  NaifDatagridRowMenu,
  NaifDatagridScope,
  NaifDatagridStatus,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifEmptyState,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderCrumbs,
  NaifPageHeaderTitleMeta,
  NaifPlacement,
  NaifProblem,
  NaifStatus,
  NaifStatusExtra,
  NaifToastService,
  NaifTree,
  NaifTreePanel,
  naifCapacity,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';
import {
  ESTATE_SUMMARY,
  FLEET,
  InventoryVm,
  SCOPES,
  SCOPE_BY_ID,
  SILENT_HOST,
  SILENT_SINCE,
  ScopeNode,
} from './inventory.data';

const n = new Intl.NumberFormat('en-US');
const capacity = (v: unknown) => naifCapacity(v as number, 'en');
const backupWords = (r: InventoryVm) =>
  r.missed === null
    ? 'No policy'
    : r.missed
      ? `${r.missed} ${r.missed === 1 ? 'run' : 'runs'} missed`
      : 'Protected';

/**
 * Who, where, then the measures in their groups. What a VM was given (vCPU,
 * memory) and its provisioned disk wait in the column chooser: the sheet
 * beside the navigator holds seven columns.
 */
const COLUMNS: NaifDatagridColumn<InventoryVm>[] = [
  { key: 'name', label: 'Name', sortable: true, strong: true, description: (r) => r.os },
  { key: 'state', label: 'State', sortable: true },
  { key: 'host', label: 'Host', mono: true, sortable: true },
  { key: 'cpu', label: 'CPU', group: 'Demand', meter: true, threshold: 70, sortable: true },
  { key: 'demand', label: 'Memory', group: 'Demand', meter: true, threshold: 70, sortable: true },
  { key: 'vcpu', label: 'vCPU', group: 'Assigned', numeric: true, sortable: true },
  { key: 'memory', label: 'Memory', group: 'Assigned', numeric: true, unit: 'GB', sortable: true },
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
    key: 'backup',
    label: 'Backup',
    sortable: true,
    value: backupWords,
    sortValue: (r) => r.missed ?? -1,
  },
];

/** The quick scopes over the tree's: their counts follow the place chosen. */
const QUICK: NaifDatagridScope<InventoryVm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => !r.stale && r.state === 'Running' },
  { id: 'stopped', label: 'Stopped', predicate: (r) => !r.stale && r.state !== 'Running' },
  { id: 'missed', label: 'Backup missed', status: 'warning', predicate: (r) => !!r.missed },
];

const STATE_STATUS: Record<InventoryVm['state'], NaifStatus | NaifStatusExtra> = {
  Running: 'success',
  Off: 'off',
  Saved: 'accent',
};

const byId = (r: InventoryVm) => r.id;
const nameOf = (r: InventoryVm) => r.name;
const SILENT = `${SILENT_HOST} is not answering`;

/** Plate II of the examples (K-81): inventory, a whole screen from Naif's parts. */
@Component({
  selector: 'app-inventory-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    NaifBadge,
    NaifBreadcrumb,
    NaifBreadcrumbItem,
    NaifButton,
    NaifCellDef,
    NaifDatagrid,
    NaifDatagridEmpty,
    NaifDatagridFooter,
    NaifDatagridRowAction,
    NaifDatagridRowMenu,
    NaifDropdown,
    NaifDropdownDivider,
    NaifDropdownItem,
    NaifEmptyState,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderCrumbs,
    NaifPageHeaderTitleMeta,
    NaifTree,
    NaifTreePanel,
  ],
  template: `
    <section class="component" id="envanter" aria-labelledby="envanter-h">
      <div class="component__label nf-cetvel">
        <span>Levha II · <span lang="en">Inventory</span></span>
      </div>
      <h2 id="envanter-h" class="component__title">Envanter</h2>
      <p class="component__lead">
        Bir altyapı uygulamasının en çok açılan ekranı: solda gezginin ağacı, sağda seçilen yerin
        sanal makineleri. Ağaçta bir veri merkezi, bir cluster ya da bir host seçmek tabloyu o yere
        daraltır; başlık yerin kimliğini ve durumunu söyler, iz bir üst yere geri götürür. Datagrid
        bütün araçlarıyla buradadır: arama, sayaçlı kapsamlar, kolon grupları, sıralama, seçim ve
        toplu eylemler, satır menüsü, sayfalar. Cevap vermeyen bir host'un makineleri gizlenmez, son
        bilinen hâlleriyle gri durur; bakımdaki host'un boşluğu kendi cümlesiyle söylenir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Bileşenler</b>tree panel ve tree · page header, breadcrumb, badge · datagrid: arama,
          kapsam, kolon seçici, yoğunluk, yenile, seçim ve toplu eylem, satır menüsü, alt bant ·
          dropdown · empty state · onay penceresi · toast
        </p>
        <p class="nf-note">
          <b>Yerleşim</b>ağaç 248 px, yanındaki içerik kadar uzun (en az 560); tablo kalan yer, ara
          24; ikisi de <code>sheet-shadow</code> ile kalkar. Levha 900 px'ten darsa ağaç 300 px
          yüksekliğinde üste çıkar, tablo kendi kaydırmasında kalır. Sayfada 8 satır, yedi kolon;
          vCPU, atanan bellek ve Provisioned kolon seçicide bekler. Bir host seçilince Host kolonu
          düşer: her satırda aynı ad yazmaz
        </p>
        <p class="nf-note">
          <b>Durumlar</b>iki seçili satır ve toplu eylemleri · eşiği geçen hücre (BKP-PRD-01,
          SQL-PRD-01, BATCH-NGT-06) · kapalı ve askıdaki VM · kapalı dalda halka (DC1,
          DC2.TnD.CL.01) · bakımda boş host (HV-DC1-A03) · cevap vermeyen host: eski satırlar, kısmi
          cevap, seçilemeyen satır (HV-DC2-T02) · eşleşme yok
        </p>
        <p class="nf-note"><b>Bağlantı</b>host adı Levha III'e, ana makinenin sayfasına götürür</p>
        <p class="nf-note"><b>Kaynak</b>K-81; UIStruct'ın envanter senaryosu</p>
      </div>

      <app-demo
        term="Levha"
        letter="II"
        heading="Sanal makineler, yerlerine göre"
        description="DC2.Prd.CL.01 seçili açılır: 22 VM, sekizer satırlık sayfalarda, ada göre sıralı, iki satırı seçili. Gerçek: ağaçta bir yer seçin, izle geri dönün, arayın, kapsam seçin, sıralayın, seçin, toplu eylemi ya da ⋯ menüsünü deneyin. HV-DC2-T02 cevap vermiyor, HV-DC1-A03 bakımda."
      >
        <ng-template>
          <div class="plate inventory">
            <div class="inventory__layout">
              <naif-tree-panel
                class="inventory__scope"
                title="Hosts & clusters"
                [summary]="summary"
                [total]="total"
              >
                <naif-tree
                  ariaLabel="Hosts and clusters"
                  [nodes]="scopes"
                  [(expandedIds)]="open"
                  [selectedId]="scopeId()"
                  (selectedIdChange)="choose($event)"
                />
              </naif-tree-panel>

              <div class="inventory__main">
                @let here = scope();
                <naif-page-header
                  [kind]="here?.data?.kind ?? null"
                  [label]="here ? '' : 'Inventory'"
                  [context]="here?.data?.path?.at(-1) ?? ''"
                  [title]="here?.label ?? 'All datacenters'"
                  [description]="here?.data?.info ?? estateLine"
                  [level]="4"
                >
                  <naif-breadcrumb naifPageHeaderCrumbs aria-label="Scope">
                    @if (here) {
                      <naif-breadcrumb-item interactive (activated)="choose(null)">
                        Inventory
                      </naif-breadcrumb-item>
                      @for (up of trail(); track up.id) {
                        <naif-breadcrumb-item interactive (activated)="choose(up.id!)">
                          {{ up.label }}
                        </naif-breadcrumb-item>
                      }
                      <naif-breadcrumb-item current>{{ here.label }}</naif-breadcrumb-item>
                    } @else {
                      <naif-breadcrumb-item current>Inventory</naif-breadcrumb-item>
                    }
                  </naif-breadcrumb>
                  @if (here) {
                    <naif-badge naifPageHeaderTitleMeta [status]="here.data.state.status">{{
                      here.data.state.text
                    }}</naif-badge>
                  }
                  <button
                    naif-button
                    naifPageHeaderActions
                    icon="csv"
                    (click)="grid.downloadCSV(fileName())"
                  >
                    Export CSV
                  </button>
                </naif-page-header>

                <naif-datagrid
                  #grid
                  class="inventory__grid"
                  [ariaLabel]="'Virtual machines · ' + (here?.label ?? 'all datacenters')"
                  noun="virtual machines"
                  [columns]="columns()"
                  [rows]="scoped()"
                  [rowId]="byId"
                  [rowName]="nameOf"
                  [rowStatus]="rowStatus"
                  [selection]="selection"
                  [(selectedIds)]="selected"
                  [bulkActions]="bulk()"
                  (bulkAction)="onBulk($event)"
                  [filtering]="{ quick: true, fields: ['name', 'host', 'os'] }"
                  [scopes]="quick"
                  [(scope)]="quickScope"
                  [(quickFilter)]="search"
                  [(columnState)]="columnState"
                  [(page)]="page"
                  [paging]="{ pageSize: 8 }"
                  [loading]="loading()"
                  [problem]="problem()"
                  (retry)="refresh()"
                  [state]="{ sync: true }"
                  (syncChange)="refresh()"
                  columnChooser
                  densityToggle
                  resizable
                >
                  <ng-template naifCell="state" let-r>
                    <!-- A silent host's VM: its state is not known. The row is grey and
                         the time is said once, in the line over the rows. -->
                    @if (r.stale) {
                      <naif-badge status="unknown">Unknown</naif-badge>
                    } @else {
                      <naif-badge [status]="statusOf(r)">{{ r.state }}</naif-badge>
                    }
                  </ng-template>
                  <ng-template naifCell="host" let-r>
                    <a class="inventory__link" href="#makine">{{ r.host }}</a>
                  </ng-template>
                  <ng-template naifCell="backup" let-r>
                    @if (r.missed) {
                      <naif-badge status="warning">{{ backupOf(r) }}</naif-badge>
                    } @else {
                      <span [class.quiet]="r.missed === null">{{ backupOf(r) }}</span>
                    }
                  </ng-template>
                  <ng-template naifDatagridRowAction let-r>
                    <naif-dropdown
                      naifDatagridRowMenu
                      [title]="'VM · ' + r.name"
                      [placement]="menuAt"
                    >
                      <a naifDropdownItem icon="host" href="#makine">Open {{ r.host }}</a>
                      <button
                        naifDropdownItem
                        icon="ckpt"
                        [disabled]="!!r.stale"
                        [disabledReason]="silent"
                        (click)="checkpoint([r])"
                      >
                        Create checkpoint
                      </button>
                      <naif-dropdown-divider />
                      @if (r.state === 'Running') {
                        <button
                          naifDropdownItem
                          icon="power"
                          critical
                          [disabled]="!!r.stale"
                          [disabledReason]="silent"
                          (click)="shutDown([r])"
                        >
                          Shut down…
                        </button>
                      } @else {
                        <button naifDropdownItem icon="start" (click)="start([r])">Start</button>
                      }
                      <button naifDropdownItem icon="stop" disabled disabledReason="Operators only">
                        Turn off
                      </button>
                    </naif-dropdown>
                  </ng-template>
                  <ng-template
                    naifDatagridEmpty
                    let-reason
                    let-search="search"
                    let-filter="filter"
                    let-clear="clear"
                  >
                    @if (reason === 'empty') {
                      <naif-empty-state
                        [level]="null"
                        variant="empty"
                        icon="maintenance"
                        [title]="'No virtual machines on ' + (here?.label ?? 'this host')"
                        [description]="here?.data?.empty ?? ''"
                        [live]="false"
                      />
                    } @else {
                      <naif-empty-state
                        [level]="null"
                        variant="no-match"
                        noun="virtual machines"
                        [query]="search"
                        [filter]="filter"
                        [live]="false"
                        (clear)="clear()"
                      />
                    }
                  </ng-template>
                  <span naifDatagridFooter>tick on each bar = 70% guardrail</span>
                </naif-datagrid>
              </div>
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
      code {
        font: var(--nf-type-mono);
      }
      /* The plate measures itself: the tree leaves the side when it is narrow. */
      .inventory {
        container: inventory / inline-size;
      }
      .inventory__layout {
        display: grid;
        grid-template-columns: 248px minmax(0, 1fr);
        gap: 24px;
      }
      /* The navigator is as tall as the content beside it, never taller:
         its own rows scroll inside it. */
      .inventory__scope {
        contain: size;
        min-height: 560px;
      }
      .inventory__main {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        align-content: start;
        gap: 24px;
        min-width: 0;
      }
      /* A linked object: its name in the accent, 500, no underline. */
      .inventory__link {
        color: var(--nf-accent);
        font-weight: 500;
        text-decoration: none;
      }
      .inventory__link:hover {
        color: var(--nf-accent-hover);
      }
      .quiet {
        color: var(--nf-text-tertiary);
      }
      @container inventory (max-width: 900px) {
        .inventory__layout {
          grid-template-columns: minmax(0, 1fr);
        }
        .inventory__scope {
          contain: none;
          min-height: 0;
          height: 300px;
        }
      }
    `,
  ],
})
export class InventoryExample {
  private readonly confirm = inject(NaifConfirmService);
  private readonly toasts = inject(NaifToastService);

  protected readonly scopes = SCOPES;
  protected readonly quick = QUICK;
  protected readonly byId = byId;
  protected readonly nameOf = nameOf;
  protected readonly silent = SILENT;
  protected readonly summary = `${ESTATE_SUMMARY.clusters} clusters · ${ESTATE_SUMMARY.hosts} hosts`;
  protected readonly total = `${n.format(ESTATE_SUMMARY.vms)} VMs`;
  protected readonly estateLine = `${ESTATE_SUMMARY.datacenters} datacenters · ${this.summary} · ${this.total}`;
  /** A row's menu opens under its ⋯, at the end: the button stands at the sheet's edge. */
  protected readonly menuAt: NaifPlacement = { side: 'below', align: 'end' };

  /** The estate as the screen holds it: an action on a VM changes its row in place. */
  private readonly fleet = signal<readonly InventoryVm[]>(FLEET);

  // The navigator: which place the table shows.
  protected readonly open = signal<string[] | null>(['dc:DC2', 'cl:DC2.Prd.CL.01']);
  protected readonly scopeId = signal<string | null>('cl:DC2.Prd.CL.01');
  protected readonly scope = computed<ScopeNode | null>(
    () => SCOPE_BY_ID.get(this.scopeId() ?? '') ?? null,
  );
  /** The places above the chosen one, outermost first. */
  protected readonly trail = computed(() => {
    const here = this.scope();
    if (!here) return [];
    const ids = here.data.path.map((name, i) =>
      i === 0 ? `dc:${name}` : i === 1 ? `cl:${name}` : `host:${name}`,
    );
    return ids.map((id) => SCOPE_BY_ID.get(id)!).filter(Boolean);
  });
  /** On a host's own page every row would name the same host: the column steps out. */
  protected readonly columns = computed(() =>
    this.scope()?.data.kind === 'host' ? COLUMNS.filter((c) => c.key !== 'host') : COLUMNS,
  );
  protected readonly scoped = computed(() => {
    const here = this.scope();
    return here ? this.fleet().filter(here.data.match) : this.fleet();
  });

  // The table's own state.
  protected readonly selected = signal<readonly unknown[] | null>(['cbs-app-01', 'cbs-app-02']);
  protected readonly quickScope = signal<string | null>('all');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly columnState = signal<NaifDatagridColumnState | null>({
    sortKey: 'name',
    sortDir: 'asc',
    hidden: ['vcpu', 'memory', 'provisioned'],
  });
  protected readonly loading = signal(false);

  /** A VM whose host is silent cannot be acted on: the row says why. */
  protected readonly selection = {
    enabled: true,
    rowSelectable: (r: InventoryVm) => (r.stale ? SILENT : true),
  };
  protected readonly rowStatus = (r: InventoryVm): NaifDatagridStatus | null =>
    r.stale ? 'muted' : null;

  /** The silent host's VMs among the rows: a partial answer, or none at all. */
  protected readonly problem = computed<NaifProblem | null>(() => {
    const rows = this.scoped();
    const silent = rows.filter((r) => r.stale).length;
    if (!silent) return null;
    return silent === rows.length
      ? { kind: 'error', source: SILENT_HOST, asOf: SILENT_SINCE }
      : { kind: 'partial', source: SILENT_HOST, since: SILENT_SINCE };
  });

  private readonly picked = computed(() => {
    const ids = new Set(this.selected() ?? []);
    return this.fleet().filter((r) => ids.has(r.id));
  });
  /** The band's actions say what they cannot do for this selection, and why. */
  protected readonly bulk = computed<NaifDatagridBulkAction[]>(() => {
    const picked = this.picked();
    const running = picked.filter((r) => r.state === 'Running').length;
    return [
      { id: 'checkpoint', label: 'Create checkpoint' },
      {
        id: 'start',
        label: 'Start',
        disabled: running === picked.length,
        disabledReason: 'All selected VMs are running',
      },
      {
        id: 'shutdown',
        label: 'Shut down…',
        tone: 'critical',
        disabled: running === 0,
        disabledReason: 'None of the selected VMs is running',
      },
    ];
  });

  protected readonly fileName = computed(
    () => `virtual-machines-${(this.scope()?.label ?? 'all').toLowerCase()}.csv`,
  );

  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.timer) clearTimeout(this.timer);
    });
  }

  protected statusOf(r: InventoryVm): NaifStatus | NaifStatusExtra {
    return STATE_STATUS[r.state];
  }

  protected backupOf(r: InventoryVm): string {
    return backupWords(r);
  }

  /** A place chosen in the tree or the trail: the table starts over there. */
  protected choose(id: string | null): void {
    if (id === this.scopeId()) return;
    this.scopeId.set(id);
    this.selected.set([]);
    this.page.set(1);
    if (id) {
      const node = SCOPE_BY_ID.get(id);
      const above = (node?.data.path ?? []).map((name, i) =>
        i === 0 ? `dc:${name}` : `cl:${name}`,
      );
      this.open.update((list) => [...new Set([...(list ?? []), ...above])]);
    }
  }

  /** The table reads its place again; the line runs under the band meanwhile. */
  protected refresh(): void {
    if (this.timer) clearTimeout(this.timer);
    this.loading.set(true);
    this.timer = setTimeout(() => {
      this.loading.set(false);
      this.timer = null;
    }, 900);
  }

  protected onBulk(event: NaifDatagridBulkEvent): void {
    const ids = new Set(event.ids);
    const rows = this.fleet().filter((r) => ids.has(r.id));
    if (event.id === 'checkpoint') this.checkpoint(rows);
    else if (event.id === 'start') this.start(rows);
    else if (event.id === 'shutdown') void this.shutDown(rows);
  }

  protected checkpoint(rows: readonly InventoryVm[]): void {
    this.toasts.show(rows.length === 1 ? 'Checkpoint created' : 'Checkpoints created', {
      type: 'success',
      object: this.named(rows),
    });
  }

  protected start(rows: readonly InventoryVm[]): void {
    const off = rows.filter((r) => r.state !== 'Running');
    if (!off.length) return;
    const base = new Map(FLEET.map((r) => [r.id, r]));
    this.change(off, (r) => ({
      ...r,
      state: 'Running',
      cpu: base.get(r.id)?.cpu ?? 4,
      demand: base.get(r.id)?.demand ?? 30,
    }));
    this.toasts.show(off.length === 1 ? 'Virtual machine started' : 'Virtual machines started', {
      type: 'success',
      object: this.named(off),
    });
  }

  /** Stopping a service is asked first: the question, the count, Cancel in focus. */
  protected async shutDown(rows: readonly InventoryVm[]): Promise<void> {
    const on = rows.filter((r) => r.state === 'Running' && !r.stale);
    if (!on.length) return;
    const count = on.length;
    const many = count > 1;
    const ok = await this.confirm.confirm({
      title: many ? `Shut down ${count} virtual machines?` : `Shut down ${on[0].name}?`,
      message: `The guest OS receives a shutdown request. Services on ${many ? 'these VMs' : 'this VM'} stay down until ${many ? 'they are' : 'it is'} started again.`,
      confirmLabel: many ? `Shut down ${count} VMs` : 'Shut down VM',
      tone: 'critical',
      objects: on.map((r) => ({ glyph: 'vm', name: r.name, context: r.host })),
      description: 'Recorded in the audit log',
    });
    if (!ok) return;
    this.change(on, (r) => ({ ...r, state: 'Off', cpu: null, demand: null }));
    this.toasts.show(many ? 'Virtual machines shut down' : 'Virtual machine shut down', {
      type: 'success',
      object: this.named(on),
    });
  }

  private change(rows: readonly InventoryVm[], to: (r: InventoryVm) => InventoryVm): void {
    const ids = new Set(rows.map((r) => r.id));
    this.fleet.update((list) => list.map((r) => (ids.has(r.id) ? to(r) : r)));
  }

  private named(rows: readonly InventoryVm[]): string {
    return rows.length <= 2 ? rows.map((r) => r.name).join(', ') : `${rows.length} VMs`;
  }
}
