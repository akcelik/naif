import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  NAIF_KINDS,
  NaifBreadcrumb,
  NaifButton,
  NaifCrumb,
  NaifField,
  NaifFooter,
  NaifStateRibbon,
  NaifHeader,
  NaifHeaderAction,
  NaifIcon,
  NaifInput,
  NaifKind,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifDropdownTrigger,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderTitleMeta,
  NaifRail,
  type NaifRailItem,
  NaifShell,
  NaifShellBar,
  NaifShellMain,
  NaifShellNav,
  NaifShellRail,
  NaifShellSearch,
  NaifShellView,
  NaifStatStrip,
  NaifStat,
  NaifBadge,
  NaifTabItem,
  NaifTabs,
  NaifTaskRef,
  NaifTaskbar,
  NaifTasks,
  NaifToastOutlet,
  NaifToastService,
  NaifTooltip,
  NaifTree,
  NaifTreeId,
  NaifTreeNodeData,
  naifTreeKey,
  naifTreePath,
  NaifVerticalNav,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import {
  HOSTS_AND_CLUSTERS,
  HOSTS_OPEN,
  InventoryNode,
  NETWORKS,
  STORAGE,
  VM_COUNT,
  WORKLOADS,
  countOf,
} from '../tree/inventory';

/** A view of the navigator: its tree, where it opens, its footer. */
interface InventoryView {
  id: string;
  label: string;
  icon: string;
  summary: string;
  total: string;
  nodes: readonly InventoryNode[];
  open: ReadonlySet<NaifTreeId>;
}

const n = new Intl.NumberFormat('en-US');
const untagged = WORKLOADS.find((w) => w.id === 'folder:untagged')?.count ?? 0;

/**
 * The four views of spec §18 on one Hyper-V inventory (the §14 bâb's): an
 * object keeps its id in every view, so a view change can reveal it.
 */
const VIEWS: InventoryView[] = [
  {
    id: 'hosts',
    label: 'Hosts & clusters',
    icon: 'cl',
    summary: `${countOf(HOSTS_AND_CLUSTERS, 'cluster')} clusters · ${countOf(HOSTS_AND_CLUSTERS, 'host')} hosts`,
    total: `${n.format(VM_COUNT)} VMs`,
    nodes: HOSTS_AND_CLUSTERS,
    open: HOSTS_OPEN,
  },
  {
    id: 'workloads',
    label: 'Workloads',
    icon: 'app',
    summary: `${countOf(WORKLOADS, 'tag')} tags · ${untagged} untagged`,
    total: `${n.format(VM_COUNT)} VMs`,
    nodes: WORKLOADS,
    open: new Set(['tag:app:cbs']),
  },
  {
    id: 'storage',
    label: 'Storage',
    icon: 'vg',
    summary: `${countOf(STORAGE, 'vg')} volume groups · ${countOf(STORAGE, 'csv')} CSVs`,
    total: `${n.format(countOf(STORAGE, 'vhdx') + countOf(STORAGE, 'ckpt'))} disks`,
    nodes: STORAGE,
    open: new Set(['vg:DC2.TnD.VG.01']),
  },
  {
    id: 'networks',
    label: 'Networks',
    icon: 'net',
    summary: `${NETWORKS.length} virtual switches`,
    total: `${n.format(countOf(NETWORKS, 'nic'))} adapters`,
    nodes: NETWORKS,
    open: new Set(),
  },
];

/** The kind words of the objects that are not Naif kinds. */
const WORDS: Record<string, string> = {
  tag: 'Tag',
  folder: 'Folder',
  tpl: 'Template',
  vhdx: 'Virtual disk',
  ckpt: 'Checkpoint',
  nic: 'Network adapter',
};

/** The object the content shows, and where it lives in a view's tree. */
interface Chosen {
  id: NaifTreeId;
  name: string;
  icon: string;
  /** Its kind's word, for a kind Naif does not know. */
  kind: string;
  naif: NaifKind | null;
  /** The objects above it (groups are labels, not places): the breadcrumb. */
  path: string[];
}

function chosen(nodes: readonly NaifTreeNodeData[], id: NaifTreeId): Chosen | null {
  const path = naifTreePath(nodes, id);
  const node = path?.at(-1);
  if (!path || !node) return null;
  const kind = node.kind ?? '';
  const naif = kind in NAIF_KINDS ? (kind as NaifKind) : null;
  return {
    id,
    name: node.label,
    icon: naif ? NAIF_KINDS[naif].icon : kind,
    kind: naif ? NAIF_KINDS[naif].label : (WORDS[kind] ?? kind),
    naif,
    path: path
      .slice(0, -1)
      .filter((p) => p.kind !== 'group')
      .map((p) => p.label),
  };
}

const FIRST = chosen(STORAGE, 'vg:DC2.TnD.VG.01')!;

/** Tasks the user started a while ago: running, done, failed. */
function seed(tasks: NaifTasks): NaifTaskRef[] {
  const ago = (min: number) => new Date(Date.now() - min * 60_000);
  tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01', started: ago(9) }).finish('1 m 12 s');
  tasks
    .add({ name: 'Remediation', object: 'BATCH-NGT-07', started: ago(6) })
    .fail('guest is powered off');
  const rescan = tasks.add({ name: 'Storage rescan', object: 'DC1.Prd.VG.02', started: ago(1) });
  const migration = tasks.add({
    name: 'Live migration',
    object: 'SQL-PRD-01 → HV-DC2-N01',
    progress: 64,
    started: ago(2),
  });
  return [migration, rescan];
}

/**
 * The shell as an app writes it, on a plausible Hyper-V inventory. Its own
 * task list (`providers: [NaifTasks]`), so each figure shows its own work.
 * `live` runs the jobs and answers Ctrl K; `page="rescan"` is figure F's.
 */
@Component({
  selector: 'app-inventory-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [NaifTasks],
  imports: [
    NaifShell,
    NaifShellBar,
    NaifShellRail,
    NaifShellView,
    NaifShellNav,
    NaifShellMain,
    NaifShellSearch,
    NaifTaskbar,
    NaifButton,
    NaifField,
    NaifInput,
    NaifIcon,
    NaifBadge,
    NaifBreadcrumb,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderTitleMeta,
    NaifTabs,
    NaifStatStrip,
    NaifStat,
    NaifTooltip,
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownDivider,
    NaifDropdownTrigger,
    NaifTree,
    NaifToastOutlet,
  ],
  template: `
    <naif-shell
      #shell
      [storageKey]="storageKey()"
      [searchShortcut]="live()"
      [navWidth]="navWidth()"
      [navCollapsed]="collapsed()"
      [drawerOpen]="drawer()"
    >
      @if (bar()) {
        <header naif-shell-bar product="Console" glyph="cl">
          <naif-field naifShellSearch label="Search" labelHidden unit="Ctrl K">
            <input naif-input type="search" placeholder="Search objects, tasks and settings" />
          </naif-field>
          <button naif-button class="jobs" variant="flat" size="sm" (click)="tasks.showPanel(true)">
            <naif-badge status="accent">{{ runningWords() }}</naif-badge>
          </button>
          <button
            naif-button
            class="bell"
            variant="flat"
            icon="bell"
            aria-label="Notifications, 1 critical"
            naifTooltip="Notifications"
          >
            <span class="bell__count">1</span>
          </button>
          <button
            naif-button
            class="user"
            variant="flat"
            size="sm"
            icon="user"
            aria-label="ops-compute"
            [naifDropdownTrigger]="userMenu"
          >
            <span class="mono user__name">ops-compute</span>
            <naif-icon name="chev-d" [size]="12" />
          </button>
          <naif-dropdown #userMenu title="ops-compute">
            <button naifDropdownItem icon="user">Profile</button>
            <button naifDropdownItem icon="tune">Preferences</button>
            <naif-dropdown-divider />
            <button naifDropdownItem icon="logout">Sign out</button>
          </naif-dropdown>
        </header>
      }
      @if (nav()) {
        <nav naif-shell-rail [(view)]="view">
          @for (v of views; track v.id) {
            <button
              naif-shell-view
              [view]="v.id"
              [icon]="v.icon"
              [attr.aria-label]="v.label"
            ></button>
          }
          <button naif-shell-view icon="settings" aria-label="Settings" end></button>
        </nav>
        <nav
          naif-shell-nav
          [title]="current().label"
          [(filter)]="filter"
          [summary]="current().summary"
          [total]="current().total"
          [attr.data-naif-state]="handle() || null"
          (reveal)="revealSelected(true)"
        >
          <naif-tree
            [ariaLabel]="current().label"
            [nodes]="current().nodes"
            [expandedIds]="openIds()"
            (expandedChange)="setOpen($event)"
            [selectedId]="selected().id"
            [(filter)]="filter"
            (nodeActivate)="choose($event)"
          />
        </nav>
      }
      <div naifShellMain>
        @if (page() === 'object') {
          <naif-breadcrumb [items]="crumbs()" [current]="selected().name" />
          <naif-page-header
            [level]="4"
            [kind]="kindOf()"
            [icon]="selected().icon"
            [label]="kindOf() ? '' : selected().kind"
            [context]="selected().path[0] ?? ''"
            [title]="selected().name"
          >
            <naif-badge naifPageHeaderTitleMeta status="success">Online</naif-badge>
            <button naif-button naifPageHeaderActions icon="refresh" (click)="rescan()">
              Rescan
            </button>
            <button
              naif-button
              naifPageHeaderActions
              variant="flat"
              icon="more"
              iconOnly
              aria-label="More actions"
              naifTooltip="More actions"
            ></button>
          </naif-page-header>
          <naif-tabs [items]="tabs" [(activeId)]="tab" aria-label="Object sections" />
          <naif-stat-strip aria-label="Object summary">
            <div naif-stat label="State" value="Online" description="all paths up"></div>
            <div naif-stat label="Owner node" value="HV-DC2-N03" description="since 08:12"></div>
            <div naif-stat label="Capacity" [value]="24" unit="TB" description="4 volumes"></div>
            <div
              naif-stat
              label="Used"
              [value]="1.1"
              unit="%"
              description="276 GB of 24.0 TB"
            ></div>
          </naif-stat-strip>
          <p class="note" lang="tr">
            Rescan bir iş başlatır: toast açılır, iş görev çubuğuna düşer.
          </p>
        } @else {
          <p class="nf-label">Volume groups · DC2</p>
          <p class="head__title">Rescan storage</p>
          <p class="note" lang="tr">
            Beş hacim grubunu birden tarar: beş iş, beş toast. Üçü görünür, gerisi “+2 more”
            satırındadır; o satır bu kabuğun görev panelini açar ve odağı oraya taşır.
          </p>
          <p>
            <button naif-button variant="primary" icon="refresh" (click)="rescanAll()">
              Rescan 5 volume groups
            </button>
          </p>
        }
      </div>
      @if (taskbar()) {
        <footer naif-taskbar [alarms]="{ critical: 1, warning: 2 }"></footer>
      }
      @if (stack()) {
        <naif-toast-outlet />
      }
    </naif-shell>
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    .mono {
      font-family: var(--nf-font-mono);
    }
    .bell__count {
      font: var(--nf-type-mono);
      font-weight: 500;
      color: var(--nf-status-critical);
    }
    .user__name {
      margin-inline-end: 4px;
      font: var(--nf-type-mono);
    }
    .head__title {
      margin: 4px 0 0;
      font: var(--nf-type-title);
      letter-spacing: var(--nf-type-title-tracking);
      overflow-wrap: anywhere;
    }
    .note {
      max-width: 64ch;
      margin: 24px 0 0;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
    @container naif-shell (width < 720px) {
      .jobs,
      .user__name {
        display: none;
      }
    }
  `,
})
export class InventoryShell implements OnInit {
  protected readonly tasks = inject(NaifTasks);
  private readonly toasts = inject(NaifToastService);
  private readonly injector = inject(Injector);
  private readonly tree = viewChild(NaifTree);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  /** Run the jobs and answer Ctrl K: the one live shell of the page. */
  readonly live = input(false, { transform: booleanAttribute });
  /** Where the navigator's width is remembered; '' for a fixed figure. */
  readonly storageKey = input('');
  readonly navWidth = input<number | null>(null);
  readonly collapsed = input(false);
  readonly drawer = input(false);
  readonly bar = input(true);
  /** The rail and the navigator. */
  readonly nav = input(true);
  readonly taskbar = input(true);
  /** The handle's state, for a figure: 'hover' or 'focus'. */
  readonly handle = input('');
  readonly page = input<'object' | 'rescan'>('object');
  /** The page's toast stack is placed in this shell: F6 reaches it while it holds a toast. */
  readonly stack = input(false, { transform: booleanAttribute });
  readonly startView = input('storage');

  protected readonly views = VIEWS;
  protected readonly view = signal('storage');
  protected readonly filter = signal('');
  protected readonly selected = signal<Chosen>(FIRST);
  /** Each view's open branches, kept while another view is shown. */
  private readonly openByView = signal<Record<string, ReadonlySet<NaifTreeId>>>(
    Object.fromEntries(VIEWS.map((v) => [v.id, v.open])),
  );
  protected readonly open = computed(() => this.openByView()[this.view()] ?? new Set());
  protected readonly openIds = computed(() => [...this.open()]);
  /** The object's place, for the breadcrumb: every level above it. */
  protected readonly crumbs = computed<NaifCrumb[]>(() =>
    this.selected().path.map((label) => ({ label, href: '#' + encodeURIComponent(label) })),
  );
  /** The kind, when Naif knows it: it gives the glyph and the label's word. */
  protected readonly kindOf = computed<NaifKind | null>(() => this.selected().naif);
  protected readonly tabs: NaifTabItem[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'configuration', label: 'Configuration' },
    { id: 'related', label: 'Related objects', count: 4 },
    { id: 'alarms', label: 'Alarms', count: 1, countStatus: 'warning' },
    { id: 'activity', label: 'Activity history' },
  ];
  protected readonly tab = signal<string | null>('overview');
  protected readonly current = computed(() => VIEWS.find((v) => v.id === this.view()) ?? VIEWS[0]);
  protected readonly runningWords = computed(() => {
    const count = this.tasks.running().length;
    return count === 1 ? '1 task running' : `${n.format(count)} tasks running`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((t) => clearTimeout(t)));
    // §18: a view change keeps the selected object, and opens the new tree
    // to it when the tree has it; the content stays on it either way.
    effect(() => {
      this.view();
      untracked(() =>
        afterNextRender(() => this.revealSelected(false), { injector: this.injector }),
      );
    });
  }

  ngOnInit(): void {
    this.view.set(this.startView());
    if (this.page() !== 'object') return;
    const [migration, rescan] = seed(this.tasks);
    if (!this.live()) return;
    // The migration moves on and ends; the rescan ends after a while.
    let percent = 64;
    const step = () => {
      percent += 4;
      if (percent < 100) {
        migration.update({ progress: percent });
        this.later(1500, step);
      } else migration.finish('2 m 14 s');
    };
    this.later(1500, step);
    this.later(16000, () => rescan.finish('16 s'));
  }

  private later(ms: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  protected setOpen(ids: readonly NaifTreeId[]): void {
    const open: ReadonlySet<NaifTreeId> = new Set(ids);
    this.openByView.update((all) => ({ ...all, [this.view()]: open }));
  }

  protected choose(node: NaifTreeNodeData): void {
    const object = chosen(this.current().nodes, naifTreeKey(node));
    if (object) this.selected.set(object);
  }

  /** Open the tree to the selected object; the breadcrumb follows its place in this view. */
  protected revealSelected(focus: boolean): void {
    const id = this.selected().id;
    if (!this.tree()?.reveal(id, { focus })) return;
    const object = chosen(this.current().nodes, id);
    if (object) this.selected.set(object);
  }

  /** One job: a task, and a toast that becomes its result. */
  protected rescan(): void {
    const object = this.selected().name;
    this.job(object, 2600, null);
  }

  /** Five at once: three toasts on screen, the rest behind "+2 more". */
  protected rescanAll(): void {
    const groups = [
      'DC1.Prd.VG.01',
      'DC1.Prd.VG.02',
      'DC2.Prd.VG.01',
      'DC2.TnD.VG.01',
      'DC3.Dr.VG.01',
    ];
    groups.forEach((g, i) => this.job(g, 4200 + i * 900, i === 3 ? 'WinRM timeout' : null));
  }

  private job(object: string, ms: number, failure: string | null): void {
    const task = this.tasks.add({ name: 'Storage rescan', object });
    const toast = this.toasts.show('Storage rescan', {
      object,
      progress: 'indeterminate',
      action: { label: 'Open task', run: () => this.tasks.showPanel(true), keepOpen: true },
    });
    const seconds = `${(ms / 1000).toFixed(1)} s`;
    this.later(ms, () => {
      if (failure) {
        task.fail(failure);
        this.toasts.update(toast, {
          type: 'critical',
          message: 'Storage rescan failed',
          description: failure,
          progress: undefined,
          action: { label: 'Open task', run: () => this.tasks.showPanel(true) },
        });
      } else {
        task.finish(seconds);
        this.toasts.update(toast, {
          type: 'success',
          message: 'Storage rescan completed',
          description: seconds,
          progress: undefined,
          action: undefined,
        });
      }
    });
  }
}

/** The taskbar alone, with its panel open: running, done and failed work. */
@Component({
  selector: 'app-taskbar-sample',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [NaifTasks],
  imports: [NaifTaskbar],
  template: `<footer naif-taskbar [alarms]="{ critical: 1, warning: 2 }"></footer>`,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      height: 100%;
    }
  `,
})
export class TaskbarSample {
  constructor() {
    const tasks = inject(NaifTasks);
    const ago = (min: number) => new Date(Date.now() - min * 60_000);
    tasks.add({ name: 'Export VM', object: 'CBS-APP-02', started: ago(31) }).finish('8 m 40 s');
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01', started: ago(9) }).finish('1 m 12 s');
    tasks
      .add({ name: 'Remediation', object: 'BATCH-NGT-07', started: ago(6) })
      .fail('guest is powered off');
    tasks.add({ name: 'Storage rescan', object: 'DC1.Prd.VG.02', started: ago(1) });
    tasks.add({
      name: 'Live migration',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 64,
      started: ago(2),
    });
    tasks.showPanel();
  }
}

/** §18's application shell: the frame an operator works in all day. */
@Component({
  selector: 'app-app-shell-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    InventoryShell,
    TaskbarSample,
    NaifShellRail,
    NaifShellView,
    NaifShell,
    NaifHeader,
    NaifHeaderAction,
    NaifVerticalNav,
    NaifRail,
    NaifFooter,
    NaifStateRibbon,
    NaifButton,
  ],
  template: `
    <section class="component" id="app-shell" aria-labelledby="app-shell-h">
      <div class="component__label nf-cetvel" lang="en">§18 · App shell</div>
      <h2 id="app-shell-h" class="component__title">Uygulama kabuğu</h2>
      <p class="component__lead">
        Beş bölge, tek ızgara: üstte marka, arama ve kullanıcı; solda görünüm rayı ve gezgin; ortada
        nesnenin sayfası; altta süren işler. Bölgeleri yalnız bir çizgi ayırır; kabuk kâğıttır,
        içerik zemindir. Kabuk pencerenin değil kendi genişliğinin ölçüsüyle davranır: daralınca
        gezgin bir çekmeceye, daha da daralınca ray üst çubuktaki bir düğmeye çekilir. Klavye
        bölgeler arasında F6 ile dolaşır, arama Ctrl K ile gelir; bir iş bitince ya da düşünce bu
        yalnız bir kez, sessizce söylenir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>üst çubuk 48 · ray 48 · gezgin 280 (220–420) · görev çubuğu 36 · görev paneli
          240 px
        </p>
        <p class="nf-note">
          <b>Yüzey ve çizgi</b>bölgeler <code>surface-sheet</code>, içerik
          <code>surface-ground</code>; aralarında yalnız 1 px <code>line-frame</code>
        </p>
        <p class="nf-note">
          <b>Ray</b>32 × 32 düğme, ikon 16 / 1.3; etkin görünüm <code>fill-accent-plate</code> +
          <code>accent</code> ikon (K-8; spec'teki çerçeveli kutu yerine)
        </p>
        <p class="nf-note">
          <b>Arama</b>içerik kolonunun başladığı çizgide, en fazla 420 px; Ctrl K, ⌘K
        </p>
        <p class="nf-note">
          <b>Kademe</b>≥ 1280 hepsi · 1080–1279 gezgin 240 · &lt; 1080 çekmece (sheet + gölge +
          scrim) · &lt; 720 ray menü düğmesinde, görev çubuğu sayaç. UIStruct'ın
          <code>naif-vertical-nav</code>'ı 769 px'e dek kolondur; 768 ve altında çekmece,
          UIStruct'taki gibi (K-73)
        </p>
        <p class="nf-note">
          <b>Klavye</b>Skip to content · F6, Shift+F6 bölgeler (kabuktaki toast yığını, toast
          varken, görev çubuğundan sonra) · kenarda ← → Home End Enter · çift tık varsayılan
          genişlik · Esc çekmeceyi ve paneli kapatır. Çekmecede bir yer seçilince odak içeriğe iner
          (içerik bölgesi, yoksa sayfanın <code>main</code>'i, o da yoksa ☰); hiçbir zaman
          <code>body</code>'ye düşmez
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>header</code> · <code>nav</code> Views · <code>nav</code> Navigator ·
          <code>main</code> · <code>footer</code> Tasks; <code>aria-live</code> yalnız bitiş ve hata
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §18, §14, §17; karar K-8, K-9, K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="Kabuk"
        description="Canlı bir kabuk, bir Hyper-V envanteri üzerinde. Raydan görünüm değiştirin, gezginin kenarını sürükleyin ya da çift tıklayın, daraltıp raydaki görünümle geri açın; Ctrl K aramaya, F6 bölgeden bölgeye götürür. Gezginde §14'ün ağacı: görünüm değişince seçili nesne korunur, yeni ağaçta varsa açılıp gösterilir. Rescan bir iş başlatır; görev çubuğundaki ok tüm işleri açar. Gezginin genişliği bu tarayıcıda hatırlanır."
      >
        <ng-template>
          <div class="window bleed window--a">
            <app-inventory-shell live storageKey="naif-showcase-shell" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Görünüm rayı"
        description="Etkin görünüm accent'in soluk plakasıdır, ikonu accent; imleç plakayı getirir, basılınca bir ton koyulaşır; klavye odağı yumuşak hâledir. Adı ipucunda ve aria-label'dadır. Hâller burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="rails" inert aria-hidden="true">
            @for (r of railStates; track r.title) {
              <div class="rail-sample">
                <nav naif-shell-rail [view]="r.current" label="">
                  @for (v of r.views; track v.id) {
                    <button
                      naif-shell-view
                      [view]="v.id"
                      [icon]="v.icon"
                      [attr.aria-label]="v.label"
                      [attr.data-naif-state]="v.state || null"
                    ></button>
                  }
                  <button naif-shell-view icon="settings" aria-label="Settings" end></button>
                </nav>
                <ol class="callouts" lang="tr">
                  @for (v of r.views; track v.id) {
                    <li>{{ v.note }}</li>
                  }
                </ol>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Gezgin: genişlik ve daraltma"
        description="Üstte gezgin en dar hâlinde, 220 px; kenarı imlecin altında, çizgisi bir ton koyulaşmış. Altta daraltılmış: genişliği 0, içerik ray çizgisine kadar uzanır; raydaki etkin görünüme basmak onu geri açar."
      >
        <ng-template>
          <div class="stack">
            <div class="window bleed window--c">
              <app-inventory-shell
                [bar]="false"
                [taskbar]="false"
                [navWidth]="220"
                handle="hover"
              />
            </div>
            <div class="window bleed window--c">
              <app-inventory-shell [bar]="false" [taskbar]="false" [collapsed]="true" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Dar pencerede çekmece"
        description="900 px'lik bir kabukta gezgin çekmecedir: kolonunun yerinde, içeriğin üstüne konmuş bir kâğıt. Çubuklara ve raya yaslanır; gölgesi yalnız içeriğe bakan yanına düşer. Scrim yalnız içeriği karartır, ray ve çubuklar çalışır. Esc ya da scrim kapatır, bir nesne seçmek de. 600 px'te ray da çekmeceye girer, üst çubuktaki menü düğmesi açar; görev çubuğu yalnız sayacı gösterir."
      >
        <ng-template>
          <div class="stack">
            <div class="window window--d window--d900">
              <app-inventory-shell [drawer]="true" />
            </div>
            <div class="window window--d window--d600">
              <app-inventory-shell [drawer]="true" startView="hosts" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Görev çubuğu ve paneli"
        description="Son işler, en fazla üç: süren önce, her biri 2 px ilerleme çizgisiyle; bilinmeyen payda çizgi kayar. Sağda alarm özeti ve paneli açan ok. Panel içerik kolonunun üstüne gölgesiyle konan bir kâğıttır, 240 px; tüm işler bir tabloda, başarısız işin nedeni ikinci satırda. Yüzdeler okunmaz; yalnız bitiş ve hata duyurulur."
      >
        <ng-template>
          <div class="window--e">
            <app-taskbar-sample />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Toast'tan görev paneline"
        description="Beş iş birden başlar: üç toast görünür, gerisi “+2 more” satırındadır. O satır görev panelini açar ve odağı listeye taşır; toast'lar giderken işler panelde kalır. En yeni işi tutan görev çubuğu bağlantıyı üstlenir. Sayfanın toast yığını bu kabuğun içindedir: toast varken F6 görev çubuğundan sonra toast'lara gelir, “Open task” bir tuş ötededir."
      >
        <ng-template>
          <div class="window bleed window--f">
            <app-inventory-shell [bar]="false" [nav]="false" page="rescan" stack />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="UIStruct'ın çerçevesi"
        description="UIStruct'ın yazdığı kabuk, önek değişince aynı bölgelere ve aynı görünüşe oturur. Kabuk UIStruct'ınki gibi yuvalarına dağıtır: atlama bağlantısı önce, naif-header üst çubuk, naif-state-ribbon çubuğun altında bütün genişlikte bir satır, naif-vertical-nav içindeki naif-rail gezgin kolonu, düz main içerik, naif-footer en sonda alt satır; nerede yazılırlarsa yazılsınlar. Rayın etkin satırı accent'in soluk plakasıdır; sayılar rozet, daraltınca nokta. Altta aynı kabuk 900 px'te: gezgin kolonu çekmeceye çekilir, üst çubuktaki menü düğmesi açar; burada açık, kapatma düğmesi başında. Çekmece çubuklara, şeride ve pencerenin kenarına yaslanır, gölgesi yalnız içeriğe bakan yanına düşer. Şekil bir resimdir; sayfanın içinde ikinci bir banner ve main olmasın diye etkileşimsizdir."
      >
        <ng-template>
          <div class="stack" inert aria-hidden="true">
            @for (w of frames; track w) {
              <div class="window window--g" [class.window--d900]="w === 'drawer'" lang="en">
                <naif-shell
                  [skipLinkTarget]="'frame-main-' + w"
                  [drawerOpen]="w === 'drawer'"
                  storageKey=""
                >
                  <naif-header>
                    <span class="frame__brand">Console</span>
                    <ng-container
                      *naifHeaderAction="{ label: 'Refresh', icon: 'refresh', run: noop }"
                    >
                      <button
                        naif-button
                        variant="flat"
                        icon="refresh"
                        iconOnly
                        aria-label="Refresh"
                      ></button>
                    </ng-container>
                    <ng-container
                      *naifHeaderAction="{ label: 'Alarms', icon: 'bell', overflow: 'never' }"
                    >
                      <button
                        naif-button
                        variant="flat"
                        icon="bell"
                        iconOnly
                        aria-label="Alarms"
                      ></button>
                    </ng-container>
                  </naif-header>
                  <naif-state-ribbon status="warning" state="Read-only">
                    Changes are paused until 18:00.
                  </naif-state-ribbon>
                  <naif-vertical-nav closeButton>
                    <naif-rail ariaLabel="Primary" [items]="railItems" activeId="hosts" />
                  </naif-vertical-nav>
                  <main [id]="'frame-main-' + w" class="frame__main">
                    <p class="frame__title">Hosts</p>
                    <p>3 hosts need attention.</p>
                  </main>
                  <naif-footer>Connected · v1.0</naif-footer>
                </naif-shell>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifShell"
        [rows]="[
          [
            'naif-shell',
            'component',
            '—',
            'Tek ızgara; kendi genişliğine göre kademelenir, kabının yüksekliğini doldurur',
          ],
          [
            'navWidth',
            'model<number | null>',
            'null',
            'px, 220–420; null kademenin varsayılanı (280, 1080–1279 arası 240)',
          ],
          [
            'navCollapsed',
            'model<boolean>',
            'false',
            'Gezgin 0 genişlikte; raydaki görünüm geri açar',
          ],
          ['drawerOpen', 'model<boolean>', 'false', '1080 px altında çekmece açık'],
          [
            'storageKey',
            'string',
            'naif-shell',
            'localStorage anahtarı; boş dize hiçbir şey hatırlamaz',
          ],
          ['searchShortcut', 'boolean', 'true', 'Ctrl K ve ⌘K aramaya odaklar'],
          ['skipLinkLabel', 'string', 'Skip to content', 'İlk odaklanan bağlantı'],
          ['skipLinkTarget', 'string', '—', 'Bağlantının hedefi bir id; yoksa içerik bölgesi'],
          ['closeNavLabel', 'string', 'Close navigator', 'Çekmecenin kapatma düğmesinin adı'],
          [
            'closeNavOnNavigate',
            'boolean',
            'true',
            'Router bir gezinmeyi bitirince çekmece kapanır',
          ],
          ['tier', 'Signal<NaifShellTier>', 'wide', 'wide · mid · drawer · narrow'],
          [
            'showNav() / hideNav()',
            'method',
            '—',
            'Gezgini göster (çekmeceyi aç) / daralt (çekmeceyi kapat)',
          ],
          ['objectChosen()', 'method', '—', 'Bir nesne seçildi: çekmece kapanır, odak içeriğe'],
          ['focusSearch()', 'method', '—', 'Ctrl K ile aynı'],
        ]"
      />
      <app-api-table
        of="Bölgeler"
        [rows]="[
          [
            'header[naif-shell-bar]',
            'component',
            '—',
            'Üst çubuk: marka, arama yuvası, sağda eylemler',
          ],
          ['product / glyph', 'string / ikon adı', '— / app', 'Markanın adı ve 28 px glif kutusu'],
          ['[naifShellSearch]', 'directive', '—', 'Global arama; aria-keyshortcuts'],
          [
            'nav[naif-shell-rail]',
            'component',
            '—',
            'Görünüm rayı; [(view)] etkin görünüm, label Views',
          ],
          [
            'button[naif-shell-view]',
            'component',
            '—',
            'view, icon, end; adı kendi aria-label’ı, ipucunda da söylenir',
          ],
          ['nav[naif-shell-nav]', 'component', '—', 'Gezgin; label Navigator'],
          ['title', 'string', '—', 'Bant başlığı: görünümün adı, LABEL'],
          [
            'filter',
            'model<string>',
            '“”',
            'Filtre alanı; içindeki naif-tree’yi kendisi süzer; ↓ ağaca geçer, Esc temizler',
          ],
          ['summary / total', 'string', '—', 'Alt bant: özet ve mono sayı'],
          [
            '(reveal)',
            'output',
            '—',
            'Seçili nesneyi göster; içindeki naif-tree’yi kendisi açar ve odaklar',
          ],
          [
            'naif-tree içinde',
            '—',
            '—',
            'Çekmecede bir nesne seçilince çekmece kapanır; objectChosen() gerekmez',
          ],
          [
            '[naifShellMain]',
            'directive',
            '—',
            'İçerik: kendi kaydırması, skip hedefi, çekmece açıkken inert',
          ],
        ]"
      />
      <app-api-table
        of="UIStruct'ın çerçevesi"
        [rows]="[
          [
            'yuvalar',
            'ng-content',
            '—',
            'Atlama bağlantısı · naif-header (header[naif-shell-bar]) · naif-state-ribbon · scrim · içerik · naif-footer (footer[naif-taskbar]); yazıldıkları sıra önemsiz',
          ],
          ['naif-header', 'component', '—', 'Üst çubuk, banner; marka ve araçlar içinde'],
          [
            'naif-state-ribbon',
            'component',
            '—',
            'Çubuğun altında, bütün kolonların üstünde tek satır; çekmece onun altından başlar',
          ],
          [
            'drawerToggleAriaLabel',
            'string',
            'Views and navigator',
            '1080 px altında çekmeceyi açan düğmenin adı',
          ],
          ['overflowBreakpoint / overflowLabel', 'number / string', '600 / More', '“More” menüsü'],
          ['accent', 'string', '—', 'Alınır, çizilmez: renk durumdur'],
          [
            '*naifHeaderAction',
            'NaifHeaderActionConfig',
            '—',
            'label, icon?, run?, overflow phone · never; run yoksa menü bir paneldir',
          ],
          [
            'naif-vertical-nav',
            'component',
            '—',
            'Gezgin kolonu; 1080 px altında çekmece (dialog, Tab içeride)',
          ],
          [
            'closeButton / closeLabel / trapFocus / drawerMaxWidth',
            'boolean / string / boolean / string',
            'false / — / true / —',
            'Çekmecenin kapatma düğmesi, adı, odak tuzağı, en geniş hâli',
          ],
          [
            'naif-rail',
            'component',
            '—',
            'Veriden birincil gezinme; doğrudan kabukta ray kolonunu alır (240, daralınca 48)',
          ],
          [
            'items',
            'NaifRailItem[]',
            '—',
            'id, label, icon, badge?, badgeStatus?, dot?, disabled?, placement?, routerLink?, href?',
          ],
          [
            'activeId / collapsed',
            'model<string | null> / model<boolean>',
            'null / false',
            'Etkin satır (yoksa router’ınki); yalnız ikonlar',
          ],
          [
            'collapsible / ariaLabel / expandAriaLabel / collapseAriaLabel / collapseText',
            'boolean / string',
            'true / Views / …',
            'Daraltma düğmesi ve adları',
          ],
          ['(select)', 'output<NaifRailItem>', '—', 'Bir satır seçildi; disabled satır seçilmez'],
          ['naif-footer', 'component', '—', 'Alt satır, contentinfo; görev çubuğunun yeri'],
          ['main', 'element', '—', 'Kabuğun düz main’i içerik bölgesidir; id’si yoksa alır'],
          [
            'NaifShellService',
            'service',
            'naif-shell',
            'mobileNavOpen (çekmece), navId, closeNav(); headerPresent; leadColumns, içeriğin önündeki ray ve gezgin kolonlarının ölçülen genişlikleri',
          ],
        ]"
      />
      <app-api-table
        of="NaifTaskbar · NaifTasks"
        [rows]="[
          ['footer[naif-taskbar]', 'component', '—', 'Son 3 iş, alarm özeti, panel; label Tasks'],
          ['alarms', '{ critical, warning } | null', 'null', 'Sağdaki özet'],
          [
            'NaifTasks',
            'service',
            'root',
            'Görevler ve panelin açıklığı; bölge kendi örneğini sağlayabilir',
          ],
          ['add(options)', 'NaifTaskRef', '—', 'name, object, progress?, detail?, started?'],
          [
            'update / finish / fail',
            'method',
            '—',
            'İlerleme; bitiş ya da hata (yalnız bunlar duyurulur)',
          ],
          ['all / running / failed', 'Signal<NaifTask[]>', '—', 'En yeni önce'],
          ['showPanel(focus?) / hidePanel()', 'method', '—', 'Panel; focus odağı listeye taşır'],
          ['announcement', 'Signal<string>', '“”', 'Son bitiş cümlesi; aria-live polite'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      /* A window on the page: the shell is an object of its own, so it
         is lifted off the page by the sheet's shadow (K-80). */
      .window {
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }
      /* The live shell reaches past the text column, up to 1440 px, so it
         is drawn at the tier it would have in a window. */
      .bleed {
        width: min(1440px, 100vw - 64px);
        margin-inline-start: calc(50% - min(720px, 50vw - 32px));
      }
      .window--a {
        height: 640px;
      }
      .window--c {
        height: 300px;
      }
      .window--d {
        height: 480px;
      }
      .window--d900 {
        width: min(900px, 100%);
      }
      .window--d600 {
        width: min(600px, 100%);
      }
      /* The taskbar alone stands where a shell's bottom row would: it
         measures the same container a shell gives it. */
      .window--e {
        height: 320px;
        container: naif-shell / inline-size;
      }
      .window--f {
        height: 360px;
      }
      .window--g {
        height: 360px;
      }
      .frame__brand {
        padding-inline: 6px;
        font: var(--nf-type-control);
        font-weight: 600;
      }
      .frame__main {
        padding: 20px 24px;
        color: var(--nf-text-secondary);
      }
      .frame__main p {
        margin: 0 0 8px;
      }
      .frame__title {
        font: var(--nf-type-heading);
        color: var(--nf-text-primary);
      }
      .stack {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
      .rails {
        display: flex;
        flex-wrap: wrap;
        gap: 48px;
      }
      .rail-sample {
        display: flex;
        gap: 20px;
        height: 300px;
      }
      .rail-sample nav {
        border-left: 1px solid transparent;
        border-top: 1px solid transparent;
        border-bottom: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }
      .callouts {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0;
        padding: 8px 0 0;
        list-style: none;
      }
      .callouts li {
        display: flex;
        align-items: center;
        height: var(--nf-control-m);
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class AppShellSection {
  /** Figure G: the frame wide, and at 900 px with its drawer open. */
  protected readonly frames = ['wide', 'drawer'];
  protected readonly railItems: NaifRailItem[] = [
    { id: 'hosts', label: 'Hosts', icon: 'host', badge: 3, badgeStatus: 'critical' },
    { id: 'vms', label: 'Virtual machines', icon: 'vm', dot: true, dotStatus: 'warning' },
    { id: 'reports', label: 'Reports', icon: 'chart' },
    { id: 'admin', label: 'Administration', icon: 'settings', placement: 'bottom' },
  ];
  protected readonly noop = () => undefined;
  protected readonly railStates = [
    {
      title: 'rest',
      current: 'hosts',
      views: [
        { id: 'hosts', icon: 'cl', label: 'Hosts & clusters', state: '', note: 'Etkin görünüm' },
        { id: 'workloads', icon: 'app', label: 'Workloads', state: 'hover', note: 'Hover' },
        { id: 'storage', icon: 'vg', label: 'Storage', state: 'focus', note: 'Klavye odağı' },
        { id: 'networks', icon: 'net', label: 'Networks', state: '', note: 'Dinlenme' },
      ],
    },
    {
      title: 'pressed',
      current: 'hosts',
      views: [
        {
          id: 'hosts',
          icon: 'cl',
          label: 'Hosts & clusters',
          state: 'hover',
          note: 'Etkin · hover',
        },
        { id: 'workloads', icon: 'app', label: 'Workloads', state: 'active', note: 'Basılı' },
        { id: 'storage', icon: 'vg', label: 'Storage', state: '', note: 'Dinlenme' },
        { id: 'networks', icon: 'net', label: 'Networks', state: '', note: 'Dinlenme' },
      ],
    },
  ];
}
