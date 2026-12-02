import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  NaifButton,
  NaifField,
  NaifGlyph,
  NaifIcon,
  NaifInput,
  NaifMenu,
  NaifMenuDivider,
  NaifMenuItem,
  NaifMenuTrigger,
  NaifShell,
  NaifShellBar,
  NaifShellMain,
  NaifShellNav,
  NaifShellRail,
  NaifShellSearch,
  NaifShellView,
  NaifStatus,
  NaifTaskRef,
  NaifTaskbar,
  NaifTasks,
  NaifToasts,
  NaifTooltip,
} from 'naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** An object in the navigator's list: a plain list here, the §14 tree in phase 5. */
interface InventoryObject {
  id: string;
  name: string;
  icon: string;
  kind: string;
  depth: number;
  /** Where it lives: the breadcrumb's words. */
  path: string[];
  mono?: boolean;
  meta?: string;
}

interface InventoryView {
  id: string;
  label: string;
  icon: string;
  summary: string;
  total: string;
  objects: InventoryObject[];
}

const n = new Intl.NumberFormat('en-US');

/** Build a view's list from rows of [depth, icon, kind, name, meta?]. */
function objects(
  view: string,
  rows: [number, string, string, string, string?][],
): InventoryObject[] {
  const trail: string[] = [];
  return rows.map(([depth, icon, kind, name, meta]) => {
    trail.length = depth;
    const path = [...trail];
    trail[depth] = name;
    return {
      id: `${view}:${name}`,
      name,
      icon,
      kind,
      depth,
      path,
      meta,
      mono: kind === 'Host' || kind === 'Disk',
    };
  });
}

/** A plausible Hyper-V inventory, in the four views of spec §18. */
const VIEWS: InventoryView[] = [
  {
    id: 'hosts',
    label: 'Hosts & clusters',
    icon: 'cl',
    summary: '6 clusters · 46 hosts',
    total: `${n.format(1284)} VMs`,
    objects: objects('hosts', [
      [0, 'dc', 'Datacenter', 'DC1', '573'],
      [0, 'dc', 'Datacenter', 'DC2'],
      [1, 'cl', 'Cluster', 'DC2.Prd.CL.01', '231'],
      [1, 'cl', 'Cluster', 'DC2.Prd.CL.02', '205'],
      [1, 'cl', 'Cluster', 'DC2.TnD.CL.01'],
      [2, 'host', 'Host', 'HV-DC2-N01'],
      [2, 'host', 'Host', 'HV-DC2-N02'],
      [2, 'host', 'Host', 'HV-DC2-N03'],
      [3, 'vm', 'Virtual machine', 'SQL-PRD-01'],
      [3, 'vm', 'Virtual machine', 'MQ-PRD-01'],
      [2, 'host', 'Host', 'HV-DC2-N04'],
      [2, 'vg', 'Volume group', 'DC2.TnD.VG.01'],
      [3, 'csv', 'CSV', 'DC2.CSV.Prd.Int.T01.L001'],
      [3, 'csv', 'CSV', 'DC2.CSV.Prd.Int.T01.L002'],
    ]),
  },
  {
    id: 'workloads',
    label: 'Workloads',
    icon: 'app',
    summary: '14 tags · 41 untagged',
    total: `${n.format(1284)} VMs`,
    objects: objects('workloads', [
      [0, 'tag', 'Tag', 'app:cbs'],
      [1, 'vm', 'Virtual machine', 'CBS-APP-01'],
      [1, 'vm', 'Virtual machine', 'CBS-APP-02'],
      [1, 'tpl', 'Template', 'CBS-APP-TPL', 'template'],
      [0, 'tag', 'Tag', 'app:mq', '3'],
      [0, 'tag', 'Tag', 'app:sql', '12'],
      [1, 'vm', 'Virtual machine', 'SQL-PRD-01'],
      [0, 'tag', 'Tag', 'env:dmz', '8'],
      [0, 'folder', 'Folder', 'Untagged', '41'],
    ]),
  },
  {
    id: 'storage',
    label: 'Storage',
    icon: 'vg',
    summary: '6 volume groups · 24 CSVs',
    total: '312 TB',
    objects: objects('storage', [
      [0, 'vg', 'Volume group', 'DC2.TnD.VG.01'],
      [1, 'csv', 'CSV', 'DC2.CSV.Prd.Int.T01.L001'],
      [2, 'vhdx', 'Disk', 'SQL-PRD-01_os.vhdx'],
      [2, 'vhdx', 'Disk', 'SQL-PRD-01_data.vhdx'],
      [2, 'ckpt', 'Disk', 'SQL-PRD-01_C1.avhdx', 'checkpoint'],
      [1, 'csv', 'CSV', 'DC2.CSV.Prd.Int.T01.L002', '9'],
      [1, 'csv', 'CSV', 'DC2.CSV.Prd.Int.T01.L003', '6'],
      [0, 'vg', 'Volume group', 'DC1.Prd.VG.02'],
    ]),
  },
  {
    id: 'networks',
    label: 'Networks',
    icon: 'net',
    summary: '3 virtual switches',
    total: `${n.format(1406)} adapters`,
    objects: objects('networks', [
      [0, 'net', 'Virtual switch', 'VS-Prod'],
      [1, 'nic', 'Network adapter', 'SQL-PRD-01', 'VLAN 210'],
      [1, 'nic', 'Network adapter', 'CBS-APP-01', 'VLAN 120'],
      [1, 'nic', 'Network adapter', 'MQ-PRD-01', 'VLAN 130'],
      [0, 'net', 'Virtual switch', 'VS-Mgmt', '46'],
      [0, 'net', 'Virtual switch', 'VS-LiveMigration', '46'],
    ]),
  },
];

const FIRST = VIEWS[2].objects[0];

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
    NaifGlyph,
    NaifStatus,
    NaifTooltip,
    NaifMenu,
    NaifMenuItem,
    NaifMenuDivider,
    NaifMenuTrigger,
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
          <button naif-button class="jobs" variant="ghost" size="s" (click)="tasks.showPanel(true)">
            <naif-status state="info">{{ runningWords() }}</naif-status>
          </button>
          <button
            naif-button
            class="bell"
            variant="ghost"
            icon="bell"
            aria-label="Notifications, 1 critical"
            naifTooltip="Notifications"
          >
            <span class="bell__count">1</span>
          </button>
          <button
            naif-button
            class="user"
            variant="ghost"
            size="s"
            icon="user"
            aria-label="ops-compute"
            [naifMenuTrigger]="userMenu"
          >
            <span class="mono user__name">ops-compute</span>
            <naif-icon name="chev-d" [size]="12" />
          </button>
          <naif-menu #userMenu context="ops-compute">
            <button naif-menu-item icon="user">Profile</button>
            <button naif-menu-item icon="tune">Preferences</button>
            <naif-menu-divider />
            <button naif-menu-item icon="logout">Sign out</button>
          </naif-menu>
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
          [heading]="current().label"
          [(filter)]="filter"
          [summary]="current().summary"
          [total]="current().total"
          [attr.data-naif-state]="handle() || null"
          (reveal)="reveal()"
        >
          @if (shown().length) {
            <ul class="objects" role="list">
              @for (o of shown(); track o.id) {
                <li>
                  <a
                    class="object"
                    [href]="'#' + o.id"
                    [style.padding-inline-start.px]="12 + o.depth * 16"
                    [attr.aria-current]="o.name === selected().name ? 'page' : null"
                    (click)="choose($event, o)"
                  >
                    <naif-icon [name]="o.icon" weight="glyph" />
                    <span class="object__name" [class.mono]="o.mono">{{ o.name }}</span>
                    @if (o.meta) {
                      <span class="object__meta">{{ o.meta }}</span>
                    }
                  </a>
                </li>
              }
            </ul>
          } @else {
            <p class="objects__none">No objects match “{{ filter() }}”.</p>
          }
        </nav>
      }
      <div naifShellMain>
        @if (page() === 'object') {
          <p class="crumbs">
            @for (p of selected().path; track $index) {
              <span>{{ p }}</span><span class="crumbs__sep" aria-hidden="true">/</span>
            }
            <span class="crumbs__here">{{ selected().name }}</span>
          </p>
          <div class="head">
            <naif-glyph [icon]="selected().icon" size="l" />
            <div class="head__text">
              <p class="nf-label">
                {{ selected().kind }}{{ selected().path[0] ? ' · ' + selected().path[0] : '' }}
              </p>
              <p class="head__title" [class.mono]="selected().mono">{{ selected().name }}</p>
            </div>
            <div class="head__actions">
              <button naif-button icon="refresh" (click)="rescan()">Rescan</button>
              <button
                naif-button
                variant="ghost"
                icon="more"
                iconOnly
                aria-label="More actions"
                naifTooltip="More actions"
              ></button>
            </div>
          </div>
          <dl class="facts">
            <div>
              <dt class="nf-label">State</dt>
              <dd><naif-status state="ok">Online</naif-status></dd>
            </div>
            <div>
              <dt class="nf-label">Owner node</dt>
              <dd class="mono">HV-DC2-N03</dd>
            </div>
            <div>
              <dt class="nf-label">Capacity</dt>
              <dd>24.0 <span class="unit">TB</span></dd>
            </div>
            <div>
              <dt class="nf-label">Used</dt>
              <dd>1.1 <span class="unit">%</span></dd>
            </div>
          </dl>
          <p class="note" lang="tr">
            Breadcrumb, nesne başlığı ve sekmeler bu sayfada düz metindir; gerçekleri §10'un
            bâblarındadır. Rescan bir iş başlatır: toast açılır, iş görev çubuğuna düşer.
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
        <footer naif-taskbar [alarms]="{ critical: 1, watch: 2 }"></footer>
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
    .objects {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .object {
      display: flex;
      align-items: center;
      gap: 8px;
      height: var(--nf-tree-row);
      padding-inline-end: 12px;
      color: var(--nf-text-primary);
      font: var(--nf-type-control);
      font-weight: 400;
      text-decoration: none;
      white-space: nowrap;
    }
    .object naif-icon {
      color: var(--nf-text-secondary);
    }
    .object:hover {
      background: var(--nf-surface-hover);
    }
    .object[aria-current] {
      background: var(--nf-surface-selected);
      font-weight: 500;
    }
    .object:focus-visible {
      outline: 1px solid transparent;
      outline-offset: -1px;
      box-shadow: var(--nf-focus-halo-inset);
    }
    .object__name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .object__meta {
      margin-inline-start: auto;
      padding-inline-start: 10px;
      font: var(--nf-type-small);
      font-family: var(--nf-font-mono);
      color: var(--nf-text-tertiary);
    }
    .objects__none {
      margin: 0;
      padding: 8px 14px;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0 0 18px;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
    .crumbs__here {
      color: var(--nf-text-secondary);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
    }
    .head__text {
      flex: 1;
      min-width: 0;
    }
    .head__title {
      margin: 4px 0 0;
      font: var(--nf-type-title);
      letter-spacing: var(--nf-type-title-tracking);
      overflow-wrap: anywhere;
    }
    .head__title.mono {
      font-family: var(--nf-font-mono);
    }
    .head__actions {
      display: flex;
      gap: 8px;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1px;
      margin: 24px 0 0;
      border-top: 1px solid var(--nf-line-rule);
      border-bottom: 1px solid var(--nf-line-rule);
      background: var(--nf-line-rule);
    }
    .facts > div {
      padding: 14px 22px 16px;
      background: var(--nf-surface-ground);
    }
    .facts > div:first-child {
      padding-inline-start: 0;
    }
    .facts dd {
      margin: 6px 0 0;
      font: var(--nf-type-value-s);
    }
    .facts dd.mono {
      font-family: var(--nf-font-mono);
    }
    .unit {
      font-weight: 400;
      color: var(--nf-text-tertiary);
    }
    .note {
      max-width: 64ch;
      margin: 24px 0 0;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
    @container naif-shell (width < 1080px) {
      .facts {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .facts > div:nth-child(odd) {
        padding-inline-start: 0;
      }
    }
    @container naif-shell (width < 720px) {
      .jobs,
      .user__name {
        display: none;
      }
    }
    @media (forced-colors: active) {
      .object:focus-visible {
        outline: 1px solid Highlight;
      }
    }
  `,
})
export class InventoryShell implements OnInit {
  protected readonly tasks = inject(NaifTasks);
  private readonly toasts = inject(NaifToasts);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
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
  readonly startView = input('storage');

  protected readonly views = VIEWS;
  protected readonly view = signal('storage');
  protected readonly filter = signal('');
  protected readonly selected = signal<InventoryObject>(FIRST);
  protected readonly current = computed(() => VIEWS.find((v) => v.id === this.view()) ?? VIEWS[0]);
  protected readonly shown = computed(() => {
    const q = this.filter().trim().toLowerCase();
    const list = this.current().objects;
    return q ? list.filter((o) => o.name.toLowerCase().includes(q)) : list;
  });
  protected readonly runningWords = computed(() => {
    const count = this.tasks.running().length;
    return count === 1 ? '1 task running' : `${n.format(count)} tasks running`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((t) => clearTimeout(t)));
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

  protected choose(event: Event, o: InventoryObject): void {
    // The link's href is the object's address; here it stays on the page.
    event.preventDefault();
    this.selected.set(o);
  }

  protected reveal(): void {
    const el = this.host.querySelector<HTMLElement>('.object[aria-current]');
    el?.scrollIntoView({ block: 'nearest' });
    el?.focus();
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
    const toast = this.toasts.show({
      tone: 'info',
      title: 'Storage rescan',
      object,
      progress: 'indeterminate',
      action: { label: 'Open task', run: () => this.tasks.showPanel(true), keepOpen: true },
    });
    const seconds = `${(ms / 1000).toFixed(1)} s`;
    this.later(ms, () => {
      if (failure) {
        task.fail(failure);
        toast.update({
          tone: 'critical',
          title: 'Storage rescan failed',
          meta: failure,
          progress: undefined,
          action: { label: 'Open task', run: () => this.tasks.showPanel(true) },
        });
      } else {
        task.finish(seconds);
        toast.update({
          tone: 'ok',
          title: 'Storage rescan completed',
          meta: seconds,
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
  template: `<footer naif-taskbar [alarms]="{ critical: 1, watch: 2 }"></footer>`,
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
  imports: [Demo, ApiTable, InventoryShell, TaskbarSample, NaifShellRail, NaifShellView],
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
          <b>Kademe</b>≥ 1280 hepsi · 1080–1279 gezgin 240 · &lt; 1080 çekmece (sheet + paspartu +
          scrim) · &lt; 720 ray menü düğmesinde, görev çubuğu sayaç
        </p>
        <p class="nf-note">
          <b>Klavye</b>Skip to content · F6, Shift+F6 bölgeler · kenarda ← → Home End Enter · çift
          tık varsayılan genişlik · Esc çekmeceyi ve paneli kapatır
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
        description="Canlı bir kabuk, bir Hyper-V envanteri üzerinde. Raydan görünüm değiştirin, gezginin kenarını sürükleyin ya da çift tıklayın, daraltıp raydaki görünümle geri açın; Ctrl K aramaya, F6 bölgeden bölgeye götürür. Rescan bir iş başlatır; görev çubuğundaki ok tüm işleri açar. Gezginin genişliği bu tarayıcıda hatırlanır."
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
        description="900 px'lik bir kabukta gezgin çekmecedir: rayın yanında, paspartusuyla içeriğin üstüne konmuş bir kâğıt; scrim yalnız içeriği karartır, ray ve çubuklar çalışır. Esc ya da scrim kapatır, bir nesne seçmek de. 600 px'te ray da çekmeceye girer, üst çubuktaki menü düğmesi açar; görev çubuğu yalnız sayacı gösterir."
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
        description="Son işler, en fazla üç: süren önce, her biri 2 px ilerleme çizgisiyle; bilinmeyen payda çizgi kayar. Sağda alarm özeti ve paneli açan ok. Panel içerik kolonunun üstüne paspartusuyla konan bir kâğıttır, 240 px; tüm işler bir tabloda, başarısız işin nedeni ikinci satırda. Yüzdeler okunmaz; yalnız bitiş ve hata duyurulur."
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
        description="Beş iş birden başlar: üç toast görünür, gerisi “+2 more” satırındadır. O satır görev panelini açar ve odağı listeye taşır; toast'lar giderken işler panelde kalır. En yeni işi tutan görev çubuğu bağlantıyı üstlenir."
      >
        <ng-template>
          <div class="window bleed window--f">
            <app-inventory-shell [bar]="false" [nav]="false" page="rescan" />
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
          ['skipLabel', 'string', 'Skip to content', 'İlk odaklanan bağlantı'],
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
          ['heading', 'string', '—', 'Bant başlığı: görünümün adı, LABEL'],
          ['filter', 'model<string>', '“”', 'Filtre alanı; ↓ ağaca geçer'],
          ['summary / total', 'string', '—', 'Alt bant: özet ve mono sayı'],
          ['(reveal)', 'output', '—', 'Seçili nesneyi göster'],
          [
            '[naifShellMain]',
            'directive',
            '—',
            'İçerik: kendi kaydırması, skip hedefi, çekmece açıkken inert',
          ],
        ]"
      />
      <app-api-table
        of="NaifTaskbar · NaifTasks"
        [rows]="[
          ['footer[naif-taskbar]', 'component', '—', 'Son 3 iş, alarm özeti, panel; label Tasks'],
          ['alarms', '{ critical, watch } | null', 'null', 'Sağdaki özet'],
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
         keeps the frame that closes it on four sides. */
      .window {
        border: 1px solid var(--nf-line-frame);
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
      .window--e {
        height: 320px;
      }
      .window--f {
        height: 360px;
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
        border-left: 1px solid var(--nf-line-frame);
        border-top: 1px solid var(--nf-line-frame);
        border-bottom: 1px solid var(--nf-line-frame);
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
