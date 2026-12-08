import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ɵnaifForgetWarnings as naifForgetWarnings,
  provideNaifUiStructWriteBack,
} from '@akcelik/naif/core';
import {
  NaifDropdown,
  NaifDropdownItem,
  NaifMenuItem,
  NaifMenuService,
} from '@akcelik/naif/dropdown';
import { NaifProblem } from '@akcelik/naif/empty-state';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifCellDef } from '@akcelik/naif/table';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifDatagrid } from './datagrid';
import {
  NAIF_DATAGRID_TEXT_EN,
  NaifDatagridLabels,
  provideNaifDatagridText,
} from './datagrid-text';
import {
  NaifDatagridBulkEvent,
  NaifDatagridCellEdit,
  NaifDatagridColumn,
  NaifDatagridColumnState,
  NaifDatagridFilters,
  NaifDatagridFiltering,
  NaifDatagridGrouping,
  NaifDatagridLazyState,
  NaifDatagridPane,
  NaifDatagridPaging,
  NaifDatagridScope,
  NaifDatagridSection,
  NaifDatagridSelection,
  NaifDatagridState,
  NaifDatagridVirtual,
  NaifRowId,
  provideNaifDatagridDefaults,
} from './datagrid-model';
import {
  NaifDatagridActionBar,
  NaifDatagridActionBarCaption,
  NaifDatagridEmpty,
  NaifDatagridFooter,
  NaifDatagridRowAction,
  NaifDatagridRowMenu,
  NaifDetailPaneMeta,
  NaifGroupHeaderDef,
  NaifRowDetailDef,
} from './datagrid-slots';

interface Vm {
  id: string;
  name: string;
  os: string;
  state: 'Running' | 'Off';
  host: string | null;
  vcpu: number;
  cpu: number | null;
  memory: number;
  day?: string;
  children?: Vm[];
}

const make = (n: number, over: Partial<Vm> = {}): Vm => ({
  id: `vm-${n}`,
  name: `VM-${String(n).padStart(2, '0')}`,
  os: 'Windows Server 2022',
  state: 'Running',
  host: `HV-DC2-N0${(n % 4) + 1}`,
  vcpu: (n % 4) * 2 + 2,
  cpu: (n * 17) % 100,
  memory: 16,
  ...over,
});

const FIVE: Vm[] = [
  make(1, { cpu: 34 }),
  make(2, { state: 'Off', host: null, cpu: null }),
  make(3, { cpu: 71 }),
  make(4, { cpu: 12 }),
  make(5, { cpu: 6 }),
];

const COLUMNS: NaifDatagridColumn<Vm>[] = [
  { key: 'name', label: 'Name', sortable: true, strong: true, description: (r) => r.os },
  { key: 'state', label: 'State' },
  { key: 'host', label: 'Host', mono: true, sortable: true },
  { key: 'vcpu', label: 'vCPU', group: 'Compute', numeric: true, sortable: true },
  { key: 'cpu', label: 'CPU', group: 'Compute', meter: true, threshold: 70, sortable: true },
  { key: 'memory', label: 'Assigned', group: 'Memory', numeric: true, unit: 'GB', threshold: 64 },
];

const SCOPES: NaifDatagridScope<Vm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => r.state === 'Running' },
  { id: 'off', label: 'Stopped', status: 'warning', predicate: (r) => r.state === 'Off' },
];

@Component({
  imports: [
    NaifDatagrid,
    NaifCellDef,
    NaifDatagridRowAction,
    NaifDatagridRowMenu,
    NaifDatagridFooter,
    NaifDropdown,
    NaifDropdownItem,
  ],
  template: `
    <naif-datagrid
      ariaLabel="Virtual machines"
      noun="virtual machines"
      [columns]="columns()"
      [rows]="rows()"
      [rowId]="rowId()"
      [labels]="labels()"
      [selection]="selection()"
      [(selectedIds)]="selectedIds"
      (selectionChange)="changes.push($event)"
      [bulkActions]="[
        { id: 'migrate', label: 'Live migrate' },
        { id: 'shutdown', label: 'Shut down', tone: 'critical' },
        {
          id: 'remove',
          label: 'Remove',
          disabled: true,
          disabledReason: 'Requires Compute Admin role',
        },
        { id: 'tag', label: 'Tag', disabledReason: 'Requires Tagger role' },
        { id: 'start', label: 'Start', when: offOnly },
      ]"
      (bulkAction)="bulk.push($event)"
      [filtering]="filtering()"
      [(quickFilter)]="quickFilter"
      [scopes]="scopes()"
      [(scope)]="scope"
      [(page)]="page"
      [paging]="{ pageSize: pageSize(), total: total(), lazy: lazy() }"
      (lazyLoad)="queries.push($event)"
      [loading]="loading()"
      [dense]="compact()"
      [densityToggle]="tools()"
      [columnChooser]="tools()"
      [(columnState)]="columnState"
      [sections]="sections()"
      [verticalAlign]="valign()"
      [sortMark]="sortMark()"
      [interactionMode]="interactionMode()"
      (rowActivate)="activated.push($event.id)"
      [rowStatus]="rowStatus"
      [singleLine]="singleLine()"
    >
      <ng-template naifCell="state" let-vm let-value="value">
        <span class="state-cell" [attr.data-row]="vm.id">{{ value }}</span>
      </ng-template>
      @if (withActions()) {
        <ng-template naifDatagridRowAction let-vm>
          <naif-dropdown naifDatagridRowMenu [title]="'VM · ' + vm.name">
            <button naifDropdownItem (click)="ran.push('console ' + vm.name)">Open console</button>
          </naif-dropdown>
        </ng-template>
      }
      <span naifDatagridFooter>tick = 70% guardrail</span>
    </naif-datagrid>
  `,
})
class Host {
  readonly grid = viewChild.required(NaifDatagrid);
  columns = signal(COLUMNS);
  rows = signal<Vm[]>(FIVE);
  rowId = signal<NaifRowId<Vm> | null>('id');
  labels = signal<Partial<NaifDatagridLabels>>({});
  selection = signal<NaifDatagridSelection<Vm>>({ enabled: true });
  selectedIds = signal<readonly unknown[] | null>([]);
  filtering = signal<NaifDatagridFiltering>({ quick: true });
  quickFilter = signal('');
  scopes = signal(SCOPES);
  scope = signal<string | null>(null);
  page = signal(1);
  pageSize = signal(0);
  total = signal<number | null>(null);
  lazy = signal<boolean | undefined>(undefined);
  loading = signal(false);
  compact = signal(false);
  tools = signal(true);
  columnState = signal<NaifDatagridColumnState | null>(null);
  sections = signal<((r: Vm) => NaifDatagridSection | null) | null>(null);
  valign = signal<'middle' | 'top'>('middle');
  sortMark = signal(true);
  interactionMode = signal<'table' | 'grid'>('table');
  withActions = signal(true);
  singleLine = signal(false);
  rowStatus = (r: Vm) => (r.state === 'Off' ? ('muted' as const) : null);
  bulk: NaifDatagridBulkEvent[] = [];
  offOnly = (vms: readonly Vm[]) =>
    vms.every((v) => v.state === 'Off') || 'Only machines that are off can be started.';
  queries: NaifDatagridLazyState[] = [];
  changes: Vm[][] = [];
  activated: string[] = [];
  ran: string[] = [];
}

@Component({
  imports: [NaifDatagrid, NaifDatagridEmpty],
  template: `
    <naif-datagrid
      ariaLabel="Virtual machines"
      noun="virtual machines"
      [columns]="columns"
      [rows]="rows()"
      rowId="id"
      [filtering]="{ quick: true }"
      [(quickFilter)]="search"
    >
      <ng-template naifDatagridEmpty let-reason let-search="search" let-clear="clear">
        <p>own: {{ reason }}{{ search ? ' ' + search : '' }}</p>
        <button type="button" class="own-clear" (click)="clear()">Clear</button>
      </ng-template>
    </naif-datagrid>
  `,
})
class EmptyHost {
  columns = COLUMNS;
  rows = signal<Vm[]>([]);
  search = signal('');
}

@Component({
  imports: [NaifDatagrid],
  template: `
    <naif-datagrid
      ariaLabel="Virtual machines"
      [columns]="columns"
      [rows]="rows"
      rowId="id"
      [rowActions]="actions"
      (rowAction)="chosen.push($event)"
    />
  `,
})
class RowActionsHost {
  columns = COLUMNS;
  rows = FIVE;
  ran: string[] = [];
  chosen: { row: Vm; item: NaifMenuItem }[] = [];
  actions = (vm: Vm): NaifMenuItem[] =>
    vm.state === 'Off'
      ? []
      : [
          { label: 'Open console', action: (row) => this.ran.push((row as Vm).name) },
          { label: 'Turn off', disabled: true, hint: 'operator only' },
        ];
}

@Component({
  imports: [NaifDatagrid],
  template: `
    <naif-datagrid
      ariaLabel="Virtual machines"
      [columns]="columns"
      [rows]="rows"
      rowId="id"
      [dense]="dense()"
      [compact]="compact()"
    />
  `,
})
class CompactHost {
  columns = COLUMNS;
  rows = FIVE;
  dense = signal<boolean | undefined>(undefined);
  compact = signal<boolean | undefined>(undefined);
}

@Component({
  imports: [NaifDatagrid],
  template: `
    <naif-datagrid
      ariaLabel="Virtual machines"
      [columns]="columns"
      [rows]="rows"
      rowId="id"
      [selection]="selection()"
    />
  `,
})
class BareHost {
  columns = COLUMNS;
  rows = FIVE;
  selection = signal<NaifDatagridSelection<Vm>>({ enabled: true });
}

function setup(init: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  fixture.detectChanges();
  TestBed.tick();
  const el = fixture.nativeElement as HTMLElement;
  const grid = el.querySelector<HTMLElement>('naif-datagrid')!;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const rows = () => [...grid.querySelectorAll<HTMLTableRowElement>('tr.naif-datagrid__row')];
  const names = () =>
    rows().map((r) => r.querySelector('th[scope="row"] .naif-datagrid__value')?.textContent);
  const headers = () =>
    [...grid.querySelectorAll<HTMLElement>('.naif-datagrid__head > th')].map((th) =>
      th.textContent?.replace(/[↑↓]/g, '').trim(),
    );
  const th = (label: string) =>
    [...grid.querySelectorAll<HTMLElement>('.naif-datagrid__head > th')].find(
      (h) => h.textContent?.replace(/[↑↓]/g, '').trim() === label,
    )!;
  const button = (label: string) =>
    [...grid.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === label,
    )!;
  return {
    fixture,
    host: fixture.componentInstance,
    grid,
    render,
    rows,
    names,
    headers,
    th,
    button,
  };
}

/** A short grid given a height of its own (review §6). */
@Component({
  imports: [NaifDatagrid],
  template: `<naif-datagrid
    ariaLabel="Virtual machines"
    [columns]="columns"
    [rows]="rows"
    maxHeight="120px"
  />`,
})
class Short {
  columns = COLUMNS;
  rows = FIVE;
}

/** A grid whose read fails, or answers in part (review R-29). */
@Component({
  imports: [NaifDatagrid, NaifCellDef, NaifBadge],
  template: `<naif-datagrid
    ariaLabel="Virtual machines"
    noun="virtual machines"
    [columns]="columns"
    [rows]="rows()"
    [problem]="problem()"
    [error]="error()"
    (retry)="retried = retried + 1"
  >
    <ng-template naifCell="state" let-vm>
      <naif-badge [status]="vm.state === 'Off' ? 'off' : 'success'">{{ vm.state }}</naif-badge>
    </ng-template>
  </naif-datagrid>`,
})
class Failing {
  columns = COLUMNS;
  rows = signal<Vm[]>([]);
  problem = signal<NaifProblem | null>(null);
  error = signal<string | null>(null);
  retried = 0;
}

/** A grid of 600 rows whose page never listens to (lazyLoad). */
@Component({
  imports: [NaifDatagrid],
  template: `<naif-datagrid
    ariaLabel="Virtual machines"
    noun="virtual machines"
    [columns]="columns"
    [rows]="rows"
    [paging]="{ pageSize: 8 }"
  />`,
})
class Unasked {
  columns = COLUMNS;
  rows = Array.from({ length: 600 }, (_, i) => make(600 - i));
}

/** A grid whose read fails, on a page that never listens to (retry) (K-73). */
@Component({
  imports: [NaifDatagrid],
  template: `<naif-datagrid
    ariaLabel="Virtual machines"
    noun="virtual machines"
    [columns]="columns"
    [rows]="rows()"
    [problem]="problem()"
  />`,
})
class Unheard {
  columns = COLUMNS;
  rows = signal<Vm[]>([]);
  problem = signal<NaifProblem | null>(null);
}

/**
 * A 'fill' grid in a scrolling pane, a flex column with a gap: a band may
 * come above it, a note stays under it (K-73).
 */
@Component({
  imports: [NaifDatagrid],
  template: `<div class="pane">
    @if (band()) {
      <div class="band"></div>
    }
    <naif-datagrid
      ariaLabel="Virtual machines"
      [columns]="columns"
      [rows]="rows"
      [maxHeight]="height()"
      [fillMin]="100"
    />
    <div class="note"></div>
    <div class="fab"></div>
  </div>`,
})
class Filling {
  columns = COLUMNS;
  rows = FIVE;
  band = signal(false);
  height = signal<number | 'fill'>('fill');
}

/** UIStruct's features, one grid with each of them a signal away. */
@Component({
  imports: [
    NaifDatagrid,
    NaifRowDetailDef,
    NaifDetailPaneMeta,
    NaifDatagridActionBar,
    NaifDatagridActionBarCaption,
    NaifGroupHeaderDef,
  ],
  template: `<naif-datagrid
    [caption]="caption()"
    noun="virtual machines"
    [columns]="columns()"
    [rows]="rows()"
    rowId="id"
    [selection]="selection()"
    [(selectedIds)]="selectedIds"
    [(selectedId)]="selectedId"
    (selectionChange)="changes.push($event)"
    [paging]="paging()"
    (loadMore)="more = more + 1"
    [filtering]="filtering()"
    [(quickFilter)]="quickFilter"
    [(filters)]="filters"
    [state]="state()"
    (syncChange)="synced = synced + 1"
    [(columnState)]="columnState"
    [expandable]="expandable()"
    [pane]="pane()"
    [(activeRowId)]="activeRowId"
    [grouping]="grouping()"
    [(collapsedGroups)]="collapsedGroups"
    [resizable]="resizable()"
    [reorderable]="reorderable()"
    [editHint]="editHint()"
    (cellEdit)="edits.push($event)"
    [virtual]="virtual()"
    [singleLine]="singleLine()"
    [emptyText]="emptyText()"
    [error]="error()"
    [toolbarSize]="toolbarSize()"
    [interactionMode]="interactionMode()"
    (rowActivate)="activated.push($event.id)"
    [maxHeight]="maxHeight()"
    [minWidth]="minWidth()"
  >
    @if (bar()) {
      <span naifDatagridActionBarCaption>Updated every 30 s</span>
    }
    @if (bar()) {
      <button type="button" naifDatagridActionBar class="bar-button">Live migrate</button>
    }
    @if (ownGroupHeader()) {
      <ng-template naifGroupHeader let-group let-count="count">
        <span class="own-group">{{ group.label }} · {{ count }}</span>
      </ng-template>
    }
    <span naifDetailPaneMeta class="pane-meta">On HV-DC2-N01</span>
    <ng-template naifRowDetail let-vm>
      <p class="detail">Detail of {{ vm.name }}</p>
    </ng-template>
  </naif-datagrid>`,
})
class Feature {
  readonly grid = viewChild.required(NaifDatagrid);
  caption = signal('');
  columns = signal<NaifDatagridColumn<Vm>[]>(COLUMNS);
  rows = signal<Vm[]>(FIVE);
  selection = signal<NaifDatagridSelection<Vm>>({});
  selectedIds = signal<readonly unknown[] | null>(null);
  selectedId = signal<unknown>(null);
  changes: Vm[][] = [];
  paging = signal<'pages' | 'more' | NaifDatagridPaging>('pages');
  more = 0;
  filtering = signal<NaifDatagridFiltering>({});
  quickFilter = signal('');
  filters = signal<NaifDatagridFilters>({});
  state = signal<NaifDatagridState>({});
  synced = 0;
  columnState = signal<NaifDatagridColumnState | null>(null);
  expandable = signal(false);
  pane = signal<boolean | NaifDatagridPane>(false);
  activeRowId = signal<unknown>(null);
  grouping = signal<NaifDatagridGrouping>({});
  collapsedGroups = signal<readonly unknown[]>([]);
  resizable = signal(false);
  reorderable = signal(false);
  editHint = signal(false);
  edits: NaifDatagridCellEdit<Vm>[] = [];
  virtual = signal<boolean | NaifDatagridVirtual>(false);
  singleLine = signal(false);
  emptyText = signal<string | undefined>(undefined);
  error = signal<string | null>(null);
  toolbarSize = signal<'sm' | 'md' | 'lg' | undefined>(undefined);
  minWidth = signal<string | undefined>(undefined);
  interactionMode = signal<'table' | 'grid'>('table');
  activated: string[] = [];
  maxHeight = signal<number | 'fill' | string | null | undefined>(undefined);
  bar = signal(false);
  ownGroupHeader = signal(false);
}

function feature(init: (host: Feature) => void = () => undefined) {
  const fixture = TestBed.createComponent(Feature);
  init(fixture.componentInstance);
  fixture.detectChanges();
  TestBed.tick();
  const grid = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('naif-datagrid')!;
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  const rows = () => [...grid.querySelectorAll<HTMLTableRowElement>('tr.naif-datagrid__row')];
  const names = () =>
    rows().map((r) => r.querySelector('th[scope="row"] .naif-datagrid__value')?.textContent);
  const th = (label: string) =>
    [...grid.querySelectorAll<HTMLElement>('.naif-datagrid__head > th')].find(
      (h) => h.getAttribute('data-col') === label,
    )!;
  const button = (label: string) =>
    [...grid.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === label,
    )!;
  return { fixture, host: fixture.componentInstance, grid, render, rows, names, th, button };
}

const key = (target: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

/**
 * jsdom has no layout: a ResizeObserver that calls back at once, and a
 * scroll area of the size given, so the grid can measure its overflow.
 */
function withLayout(size: { scrollWidth: number; scrollHeight: number }) {
  const view = window as unknown as { ResizeObserver?: unknown };
  const had = view.ResizeObserver;
  view.ResizeObserver = class {
    constructor(private readonly done: () => void) {}
    observe(): void {
      this.done();
    }
    disconnect(): void {
      // nothing to let go
    }
  };
  const dims = (name: 'scrollWidth' | 'scrollHeight' | 'clientWidth' | 'clientHeight') =>
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
      if (!this.classList.contains('naif-datagrid__scroll')) return 0;
      if (name === 'clientWidth') return 600;
      if (name === 'clientHeight') return 400;
      return size[name];
    });
  const spies = [
    dims('scrollWidth'),
    dims('scrollHeight'),
    dims('clientWidth'),
    dims('clientHeight'),
  ];
  return () => {
    spies.forEach((s) => s.mockRestore());
    view.ResizeObserver = had;
  };
}

/**
 * jsdom has no layout (K-73): a scrolling pane of `pane` px, a flex column
 * with a 10 px gap; the grid 400 px tall, its rows 40 px in from its top and
 * 40 px up from its bottom; a 50 px band above it when there is one; a 30 px
 * note under it and an absolutely placed button that takes no room.
 * ResizeObservers call back only when told (`resized`), frames run only when
 * told (`frame`).
 */
function fillLayout() {
  const geometry = { pane: 600 };
  const view = window as unknown as Record<string, unknown>;
  const had = {
    ro: view['ResizeObserver'],
    raf: view['requestAnimationFrame'],
    caf: view['cancelAnimationFrame'],
  };
  const watching = new Set<{ cb: ResizeObserverCallback; els: Set<Element> }>();
  view['ResizeObserver'] = class {
    private readonly own: { cb: ResizeObserverCallback; els: Set<Element> };
    constructor(cb: ResizeObserverCallback) {
      this.own = { cb, els: new Set<Element>() };
      watching.add(this.own);
    }
    observe(el: Element): void {
      this.own.els.add(el);
    }
    unobserve(el: Element): void {
      this.own.els.delete(el);
    }
    disconnect(): void {
      this.own.els.clear();
    }
  };
  const frames = new Map<number, FrameRequestCallback>();
  let next = 0;
  view['requestAnimationFrame'] = (cb: FrameRequestCallback) => {
    frames.set(++next, cb);
    return next;
  };
  view['cancelAnimationFrame'] = (id: number) => frames.delete(id);
  const box = (top: number, height: number, width = 800) =>
    ({ top, bottom: top + height, height, left: 0, right: width, width, x: 0, y: top }) as DOMRect;
  const rects = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    const shift = this.ownerDocument.querySelector('.pane > .band') ? 60 : 0;
    if (this.classList.contains('pane')) return box(0, geometry.pane);
    if (this.classList.contains('band')) return box(0, 50);
    if (this.tagName === 'NAIF-DATAGRID') return box(shift, 400);
    if (this.classList.contains('naif-datagrid__scroll')) return box(shift + 40, 320);
    if (this.classList.contains('note')) return box(shift + 410, 30);
    if (this.classList.contains('fab')) return box(shift + 450, 40);
    return box(0, 0, 0);
  });
  const real = window.getComputedStyle.bind(window);
  const styles = vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    if (el.classList.contains('pane'))
      return {
        overflowY: 'auto',
        display: 'flex',
        rowGap: '10px',
        position: 'static',
        paddingTop: '0px',
        paddingBottom: '0px',
        borderTopWidth: '0px',
        borderBottomWidth: '0px',
      } as CSSStyleDeclaration;
    if (el.classList.contains('fab'))
      return { position: 'absolute', display: 'block' } as CSSStyleDeclaration;
    return real(el, pseudo);
  });
  return {
    geometry,
    resized(el: Element): void {
      for (const w of watching)
        if (w.els.has(el)) w.cb([{ target: el } as ResizeObserverEntry], {} as ResizeObserver);
    },
    frames,
    frame(): void {
      const due = [...frames.values()];
      frames.clear();
      due.forEach((cb) => cb(0));
    },
    restore(): void {
      rects.mockRestore();
      styles.mockRestore();
      view['ResizeObserver'] = had.ro;
      view['requestAnimationFrame'] = had.raf;
      view['cancelAnimationFrame'] = had.caf;
    },
  };
}

describe('NaifDatagrid', () => {
  afterEach(() => naifForgetWarnings());
  afterEach(() => vi.useRealTimers());

  it('has no line round it, lifted by the sheet shadow; a frameless grid has neither (K-80)', () => {
    const { grid } = setup();
    expect(getComputedStyle(grid).borderTopColor, 'edge').toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(grid).getPropertyValue('box-shadow'), 'rest').toBe(
      'var(--nf-sheet-shadow)',
    );
    grid.classList.add('naif-datagrid--frameless');
    expect(getComputedStyle(grid).getPropertyValue('box-shadow'), 'frameless').toBe('none');
  });

  describe('the scroll area', () => {
    it('is a named region in the tab order when the columns run past the sheet — focusable cells or not', () => {
      const restore = withLayout({ scrollWidth: 1100, scrollHeight: 400 });
      try {
        const { grid } = setup();
        const scroll = grid.querySelector<HTMLElement>('.naif-datagrid__scroll')!;
        expect(scroll.getAttribute('role')).toBe('region');
        expect(scroll.getAttribute('tabindex'), 'the keyboard can scroll it').toBe('0');
        expect(scroll.getAttribute('aria-label'), 'named as the grid').toBe('Virtual machines');
      } finally {
        restore();
      }
    });

    it('is no region while everything fits, nor when only rows run past it and cells take the focus', () => {
      const restore = withLayout({ scrollWidth: 600, scrollHeight: 900 });
      try {
        const { grid } = setup();
        const scroll = grid.querySelector<HTMLElement>('.naif-datagrid__scroll')!;
        expect(scroll.hasAttribute('role')).toBe(false);
        expect(scroll.hasAttribute('tabindex')).toBe(false);
        expect(scroll.hasAttribute('aria-label')).toBe(false);
      } finally {
        restore();
      }
    });
  });

  describe('structure (mandatory)', () => {
    it('is a real table, named, with column headers, a colgroup row and row headers', () => {
      const { grid, headers } = setup();
      const table = grid.querySelector('table')!;
      expect(table.getAttribute('aria-label')).toBe('Virtual machines');
      expect(headers()).toEqual([
        '',
        'Name',
        'State',
        'Host',
        'vCPU',
        'CPU',
        'Assigned',
        'Actions',
      ]);
      const cols = [...grid.querySelectorAll('.naif-datagrid__head > th')];
      expect(cols.every((c) => c.getAttribute('scope') === 'col')).toBe(true);
      const groups = [...grid.querySelectorAll<HTMLElement>('th[scope="colgroup"]')];
      expect(groups.map((g) => [g.textContent?.trim(), g.getAttribute('colspan')])).toEqual([
        ['Compute', '2'],
        ['Memory', '1'],
      ]);
      expect(
        table.querySelectorAll('colgroup').length,
        'check · ungrouped · Compute · Memory · actions',
      ).toBe(5);
      expect(grid.querySelectorAll('tbody th[scope="row"]')).toHaveLength(5);
    });

    it('puts a line on the left of each group’s first column, head and body alike', () => {
      const { grid } = setup();
      const starts = [...grid.querySelectorAll('.naif-datagrid__head > .naif-datagrid__start')];
      expect(starts.map((s) => s.textContent?.trim())).toEqual(['vCPU', 'Assigned']);
      const first = grid.querySelector('tr.naif-datagrid__row')!;
      expect(first.querySelectorAll('.naif-datagrid__start')).toHaveLength(2);
    });

    it('shows the toolbar, the header and the footer slot; no band without a selection', () => {
      const { grid } = setup();
      expect(grid.querySelector('.naif-datagrid__toolbar')).not.toBeNull();
      expect(grid.querySelector('.naif-datagrid__band')).toBeNull();
      expect(grid.querySelector('.naif-datagrid__footer')?.textContent).toContain(
        'tick = 70% guardrail',
      );
    });

    it('can be small: no toolbar, no footer, no selection', () => {
      const { grid } = setup((h) => {
        h.filtering.set({});
        h.scopes.set([]);
        h.selection.set({});
        h.withActions.set(false);
        h.tools.set(false);
      });
      expect(grid.querySelector('.naif-datagrid__toolbar')).toBeNull();
      expect(grid.querySelectorAll('naif-checkbox')).toHaveLength(0);
      expect(grid.querySelector('table')?.hasAttribute('role'), 'a plain table').toBe(false);
    });

    it('takes a caption: drawn over the head, it names the table and its regions', () => {
      const { grid, render, host } = feature((h) => {
        h.caption.set('Virtual machines');
        h.paging.set({ pageSize: 2 });
      });
      const caption = grid.querySelector('table > caption')!;
      expect(caption.textContent?.trim()).toBe('Virtual machines');
      expect(grid.querySelector('table')?.hasAttribute('aria-label'), 'the caption names it').toBe(
        false,
      );
      expect(grid.querySelector('.naif-datagrid__pager')?.getAttribute('aria-label')).toBe(
        'Virtual machines Pagination',
      );
      host.caption.set('');
      render();
      expect(grid.querySelector('caption')).toBeNull();
    });

    it('puts the action bar and its caption in the toolbar, the caption first', () => {
      const { grid } = feature((h) => h.bar.set(true));
      const toolbar = grid.querySelector('.naif-datagrid__toolbar')!;
      const slots = [...toolbar.querySelectorAll('.naif-datagrid__slot')];
      expect(slots.map((s) => s.textContent?.trim())).toEqual([
        'Updated every 30 s',
        'Live migrate',
      ]);
      expect(slots[0].classList).toContain('naif-datagrid__caption-note');
    });
  });

  describe('identity (rowId)', () => {
    it('takes a key or a function; a row is followed by it across a refresh', () => {
      const { rows, render, host } = setup((h) => h.rowId.set((r: Vm) => r.name));
      rows()[2].querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      render();
      expect(host.selectedIds()).toEqual(['VM-03']);
      host.rows.set(FIVE.map((r) => ({ ...r })));
      render();
      expect(rows()[2].classList, 'a fresh object, the same row').toContain(
        'naif-datagrid__row--selected',
      );
      expect(rows()[2].getAttribute('data-naif-id')).toBe('VM-03');
    });

    it('without one, a row is its object', () => {
      const { rows, render, host } = setup((h) => h.rowId.set(null));
      rows()[0].querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      render();
      expect(host.selectedIds()).toEqual([FIVE[0]]);
      expect(rows()[0].getAttribute('data-naif-id')).toMatch(/^naif-row-\d+$/);
    });
  });

  describe('cells', () => {
    it('writes numbers right-aligned, the unit in its own span, mono names, a dash for nothing', () => {
      const { rows } = setup();
      const [first, off] = rows();
      const cells = first.querySelectorAll<HTMLElement>('th, td');
      // check, name, state, host, vcpu, cpu, memory, actions
      expect(cells[3].classList).toContain('naif-datagrid__mono');
      expect(cells[4].classList).toContain('naif-datagrid__end');
      expect(cells[6].querySelector('.naif-datagrid__value')?.textContent).toBe('16');
      expect(cells[6].querySelector('.naif-datagrid__unit')?.textContent?.trim()).toBe('GB');
      const offCells = off.querySelectorAll<HTMLElement>('th, td');
      expect(offCells[3].querySelector('.naif-datagrid__empty')?.textContent).toBe('—');
      expect(offCells[5].querySelector('.naif-datagrid__empty')?.textContent, 'no meter').toBe('—');
    });

    it('draws the name at 500 with its description under it', () => {
      const { rows } = setup();
      const name = rows()[0].querySelector('th[scope="row"]')!;
      expect(name.classList).toContain('naif-datagrid__strong');
      expect(name.querySelector('.naif-datagrid__sub')?.textContent).toBe('Windows Server 2022');
    });

    it('draws a meter with its value; past the threshold only that cell turns warning', () => {
      const { rows } = setup();
      const breach = rows()[2];
      const cells = breach.querySelectorAll<HTMLElement>('th, td');
      const meter = cells[5].querySelector('naif-meter')!;
      expect(meter.getAttribute('role')).toBe('meter');
      expect(meter.getAttribute('aria-label')).toBe('CPU');
      expect(meter.getAttribute('aria-valuetext'), 'said in words too').toContain('above');
      expect(cells[5].textContent).toContain('71%');
      expect(cells[5].classList).toContain('naif-datagrid__tone--warning');
      expect(
        [...cells].filter((c) => c.classList.contains('naif-datagrid__tone--warning')),
        'only that cell',
      ).toHaveLength(1);
    });

    it('says a breach in a plain number cell in words for assistive technology', () => {
      const { rows } = setup((h) => h.rows.set([make(1, { memory: 128 })]));
      const cell = rows()[0].querySelectorAll('td')[5];
      expect(cell.classList).toContain('naif-datagrid__tone--warning');
      expect(cell.querySelector('.naif-datagrid__sr')?.textContent).toContain('threshold of 64');
    });

    it('draws a naifCell template for its key, with the row and the value', () => {
      const { rows } = setup();
      const cell = rows()[1].querySelector('.state-cell')!;
      expect(cell.textContent).toBe('Off');
      expect(cell.getAttribute('data-row')).toBe('vm-2');
    });

    it('gives a row its status', () => {
      const { rows } = setup();
      expect(rows()[1].classList).toContain('naif-datagrid__tone--muted');
      expect(rows()[0].classList).not.toContain('naif-datagrid__tone--muted');
    });

    it('reads UIStruct’s column fields: muted, center, emptyText and its label, descriptionKey', () => {
      const { rows } = feature((h) =>
        h.columns.set([
          { key: 'name', label: 'Name', descriptionKey: 'os' },
          { key: 'state', label: 'State', align: 'center', muted: true },
          { key: 'host', label: 'Host', emptyText: 'unplaced', emptyLabel: 'Not placed on a host' },
        ]),
      );
      const [first, off] = rows();
      expect(first.querySelector('th .naif-datagrid__sub')?.textContent).toBe(
        'Windows Server 2022',
      );
      const state = first.querySelectorAll('td')[0];
      expect(state.classList).toContain('naif-datagrid__center');
      expect(state.classList).toContain('naif-datagrid__muted');
      const empty = off.querySelectorAll('td')[1].querySelector('.naif-datagrid__empty')!;
      expect(empty.textContent).toBe('unplaced');
      expect(empty.getAttribute('aria-label')).toBe('Not placed on a host');
    });

    it('starts with a column’s hidden: true put away', () => {
      const { grid } = feature((h) =>
        h.columns.set([COLUMNS[0], { ...COLUMNS[2], hidden: true }, COLUMNS[3]]),
      );
      expect(
        [...grid.querySelectorAll('.naif-datagrid__head > th')].map((t) =>
          t.getAttribute('data-col'),
        ),
      ).toEqual(['name', 'vcpu']);
    });

    it('singleLine keeps a wrapping column on one line', () => {
      const columns = [COLUMNS[0], { key: 'os', label: 'Note', wrap: true }];
      const { grid, render, host } = feature((h) => h.columns.set(columns));
      expect(grid.querySelectorAll('.naif-datagrid__wrapbox')).toHaveLength(5);
      host.singleLine.set(true);
      render();
      expect(grid.classList).toContain('naif-datagrid--single-line');
      expect(grid.querySelectorAll('.naif-datagrid__wrapbox')).toHaveLength(0);
    });
  });

  describe('singleLine: a long value cut, and said whole (UIStruct)', () => {
    /** The grid's singleLine rules. */
    const singleLineRules = (): CSSStyleRule[] =>
      Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .filter(
          (r): r is CSSStyleRule =>
            r instanceof CSSStyleRule && r.selectorText.includes('naif-datagrid--single-line'),
        );
    /** The selectors of those that set `property` (to `value`). */
    const rulesSetting = (property: string, value?: string): string[] =>
      singleLineRules()
        .filter((r) => {
          const set = r.style.getPropertyValue(property);
          return !!set && (value === undefined || set === value);
        })
        .map((r) => r.selectorText);
    /** A rule ends it in an ellipsis, and no later one (of the same weight) lets it overflow. */
    const cutBy = (el: Element) =>
      rulesSetting('text-overflow').some((s) => el.matches(s)) &&
      !rulesSetting('overflow', 'visible').some((s) => el.matches(s));
    const cappedBy = (el: Element) => rulesSetting('max-width').some((s) => el.matches(s));
    /** jsdom lays nothing out: a cell whose words run past its edge. */
    const cut = (el: HTMLElement, by = 200) => {
      Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 120 + by });
      Object.defineProperty(el, 'clientWidth', { configurable: true, value: 120 });
    };
    /** The pointer comes onto `el`: over bubbles from where it lands, then the cell's enter. */
    const point = (el: HTMLElement, at: Element = el) => {
      at.dispatchEvent(new Event('pointerover', { bubbles: true }));
      el.dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(400);
    };

    it('the rules cut a value cell at its inline end, capped at 360 px', () => {
      setup((h) => h.singleLine.set(true));
      const rule = singleLineRules().find((r) => r.style.getPropertyValue('max-width'))!;
      expect(rule, 'the rule is there').toBeTruthy();
      expect(rule.style.getPropertyValue('max-width')).toBe('var(--naif-datagrid-cap, 360px)');
      expect(rule.style.getPropertyValue('box-sizing'), 'the cap is the cell’s whole box').toBe(
        'border-box',
      );
      expect(rule.style.getPropertyValue('overflow')).toBe('hidden');
      expect(rule.style.getPropertyValue('text-overflow'), 'logical: the end, either way').toBe(
        'ellipsis',
      );
      expect(
        singleLineRules().some((r) => r.style.getPropertyValue('user-select')),
        'the words stay selectable',
      ).toBe(false);
      const link = singleLineRules().find((r) => r.selectorText.includes('naif-button--link'))!;
      expect(link.style.getPropertyValue('white-space'), 'a link takes the one line').toBe(
        'inherit',
      );
      expect(link.style.getPropertyValue('text-overflow')).toBe('ellipsis');
    });

    it('cuts the body’s value cells, not the pick, the ⋯, the head — and nothing when it is off', () => {
      const { rows, grid, render, host } = setup((h) => h.singleLine.set(true));
      const row = rows()[0];
      const name = row.querySelector('th[scope="row"]')!;
      const host_ = row.querySelectorAll('td')[2];
      expect(host_.textContent?.trim()).toBe('HV-DC2-N02');
      expect(cutBy(name), 'the row’s name').toBe(true);
      expect(cutBy(host_)).toBe(true);
      expect(cappedBy(host_)).toBe(true);
      expect(cutBy(row.querySelector('td.naif-datagrid__check')!), 'the pick').toBe(false);
      expect(cappedBy(row.querySelector('td.naif-datagrid__check')!)).toBe(false);
      expect(cutBy(row.querySelector('td.naif-datagrid__action')!), 'the ⋯').toBe(false);
      expect(cutBy(grid.querySelector('thead th[data-col="host"]')!), 'the head').toBe(false);
      host.singleLine.set(false);
      render();
      expect(cutBy(host_), 'off: as before').toBe(false);
      expect(cappedBy(host_)).toBe(false);
    });

    it('leaves the arrows, a group row and a detail row alone', () => {
      const { rows, grid, render, host } = feature((h) => {
        h.singleLine.set(true);
        h.expandable.set(true);
      });
      const util = rows()[0].querySelector('td.naif-datagrid__util')!;
      expect(cutBy(util), 'the detail arrow').toBe(false);
      util.querySelector<HTMLButtonElement>('button')!.click();
      render();
      expect(cutBy(grid.querySelector('.naif-datagrid__detail-row > td')!)).toBe(false);
      host.expandable.set(false);
      host.grouping.set({ by: 'state' });
      render();
      const group = grid.querySelector('tr.naif-datagrid__group > th')!;
      expect(group, 'grouped').not.toBeNull();
      expect(cutBy(group)).toBe(false);
      expect(cutBy(rows()[0].querySelectorAll('td')[0]), 'its rows’ values are').toBe(true);
    });

    it('a column’s stated length is its cap; a share is not', () => {
      const { rows, render, host } = feature((h) => {
        h.columns.set([
          COLUMNS[0],
          { key: 'host', label: 'Host', mono: true, width: '200px' },
          { key: 'os', label: 'OS', width: '20%' },
          { key: 'state', label: 'State', width: '12ch' },
        ]);
        h.singleLine.set(true);
      });
      const caps = () =>
        [...rows()[0].children].map((c) =>
          (c as HTMLElement).style.getPropertyValue('--naif-datagrid-cap'),
        );
      expect(caps()).toEqual(['', '200px', '', '12ch']);
      host.singleLine.set(false);
      render();
      expect(caps(), 'off: no cap').toEqual(['', '', '', '']);
    });

    it('a cut cell says itself whole in the tooltip; one that fits says nothing; never a title', () => {
      vi.useFakeTimers();
      const { rows, render, host } = feature((h) => {
        h.singleLine.set(true);
        h.selection.set({ enabled: true });
      });
      const tips = TestBed.inject(NaifTooltips);
      const hostCell = rows()[0].querySelectorAll<HTMLElement>('td')[2];
      cut(hostCell);
      point(hostCell, hostCell.querySelector('.naif-datagrid__value')!);
      expect(tips.isShown).toBe(true);
      expect(tips.element?.textContent).toBe('HV-DC2-N02');
      expect(hostCell.hasAttribute('title'), 'K-13').toBe(false);
      hostCell.dispatchEvent(new Event('pointerleave'));
      expect(tips.isShown).toBe(false);

      // The row's name and its sub-line, as one line.
      const name = rows()[1].querySelector<HTMLElement>('th[scope="row"]')!;
      cut(name);
      point(name);
      expect(tips.element?.textContent).toBe('VM-02 Windows Server 2022');
      name.dispatchEvent(new Event('pointerleave'));

      const fits = rows()[2].querySelectorAll<HTMLElement>('td')[3];
      point(fits);
      expect(tips.isShown, 'it fits').toBe(false);

      // A breach says so to the ear; the tooltip says what the eye sees.
      host.rows.set([make(1, { memory: 128 }), ...FIVE.slice(1)]);
      render();
      const memory = rows()[0].querySelectorAll<HTMLElement>('td')[5];
      expect(memory.querySelector('.naif-datagrid__sr')?.textContent).toContain('64');
      cut(memory);
      point(memory);
      expect(tips.element?.textContent).toBe('128 GB');
      memory.dispatchEvent(new Event('pointerleave'));

      const pick = rows()[0].querySelector<HTMLElement>('td.naif-datagrid__check')!;
      cut(pick);
      point(pick);
      expect(tips.isShown, 'the pick holds no words to say').toBe(false);
      pick.dispatchEvent(new Event('pointerleave'));

      host.singleLine.set(false);
      render();
      point(hostCell);
      expect(tips.isShown, 'off: nothing').toBe(false);
      expect(
        rows().some((r) => [...r.children].some((c) => c.hasAttribute('title'))),
        'no cell has a title',
      ).toBe(false);
    });

    it('the keyboard on a row with a cut name shows it as the pointer would', () => {
      vi.useFakeTimers();
      const { rows, render } = setup((h) => {
        h.singleLine.set(true);
        h.interactionMode.set('grid');
      });
      render();
      const tips = TestBed.inject(NaifTooltips);
      cut(rows()[1].querySelector<HTMLElement>('th[scope="row"]')!);
      // Tab comes to the row (jsdom's :focus-visible reads the Tab).
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      rows()[1].focus();
      vi.advanceTimersByTime(400);
      expect(tips.isShown).toBe(true);
      expect(tips.element?.textContent).toBe('VM-02 Windows Server 2022');
      key(rows()[1], 'ArrowDown');
      expect(document.activeElement).toBe(rows()[2]);
      expect(tips.isShown, 'gone with the focus; the next name fits').toBe(false);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      rows()[0].focus();
      vi.advanceTimersByTime(400);
      expect(tips.isShown, 'a name that fits says nothing').toBe(false);
    });

    it('a cell being edited is not cut and says nothing', () => {
      vi.useFakeTimers();
      const { grid, render } = feature((h) => {
        h.columns.set([{ key: 'name', label: 'Name', editable: true }, COLUMNS[2]]);
        h.singleLine.set(true);
      });
      const tips = TestBed.inject(NaifTooltips);
      const name = grid.querySelector<HTMLElement>('tr.naif-datagrid__row > [data-edit]')!;
      expect(cutBy(name)).toBe(true);
      name.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      render();
      expect(name.classList).toContain('naif-datagrid__editing');
      expect(cutBy(name), 'the field is whole').toBe(false);
      expect(cappedBy(name), 'its column keeps its cap').toBe(true);
      cut(name);
      point(name, name.querySelector('input')!);
      expect(tips.isShown).toBe(false);
    });
  });

  describe('sorting', () => {
    it('sorts with a native button in the th, says so with aria-sort, and turns the order', () => {
      const { th, names, render, host } = setup();
      const cpu = th('CPU');
      const sortButton = cpu.querySelector<HTMLButtonElement>('button.naif-datagrid__sort')!;
      expect(sortButton.type).toBe('button');
      expect(cpu.getAttribute('aria-sort')).toBe('none');
      sortButton.click();
      render();
      expect(host.columnState()).toMatchObject({ sortKey: 'cpu', sortDir: 'asc' });
      expect(th('CPU').getAttribute('aria-sort')).toBe('ascending');
      expect(th('CPU').classList).toContain('naif-datagrid__sorted');
      expect(names(), 'empty last').toEqual(['VM-05', 'VM-04', 'VM-01', 'VM-03', 'VM-02']);
      th('CPU').querySelector<HTMLButtonElement>('button')!.click();
      render();
      expect(th('CPU').getAttribute('aria-sort')).toBe('descending');
      expect(names()).toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      th('CPU').querySelector<HTMLButtonElement>('button')!.click();
      render();
      expect(th('CPU').getAttribute('aria-sort'), 'a third press gives the order back').toBe(
        'none',
      );
      expect(host.columnState()?.sortKey).toBeNull();
      expect(names()).toEqual(['VM-01', 'VM-02', 'VM-03', 'VM-04', 'VM-05']);
      expect(th('State').querySelector('button'), 'not sortable: plain words').toBeNull();
    });

    it('sorts without marking the head when the order is not the user’s choice', () => {
      const { th, names, render, host } = setup((h) => h.sortMark.set(false));
      host.columnState.set({ sortKey: 'cpu', sortDir: 'desc' });
      render();
      expect(names(), 'still in order').toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      expect(th('CPU').classList).not.toContain('naif-datagrid__sorted');
      expect(th('CPU').getAttribute('aria-sort'), 'still true to a screen reader').toBe(
        'descending',
      );
    });

    it('puts the arrow before the words of a right-aligned column, so they do not move', () => {
      const { th, render, host } = setup();
      host.columnState.set({ sortKey: 'vcpu', sortDir: 'desc' });
      render();
      const parts = [...th('vCPU').querySelectorAll('button > span')].map(
        (s) => s.getAttribute('data-dir') ?? s.textContent,
      );
      expect(parts).toEqual(['desc', 'vCPU']);
    });

    it('a sorted head reads as its label alone: the stylesheet draws the arrow (K-69)', () => {
      const { th, render, host } = setup();
      host.columnState.set({ sortKey: 'name', sortDir: 'asc' });
      render();
      const sort = th('Name').querySelector<HTMLButtonElement>('.naif-dg__hd > .naif-dg__sortbtn')!;
      expect(sort.textContent?.trim()).toBe('Name');
      expect(sort.querySelector('.naif-datagrid__arrow')?.getAttribute('data-dir')).toBe('asc');
      expect(
        th('Host').querySelector('.naif-datagrid__arrow')?.getAttribute('data-dir'),
        'no arrow where the order is not',
      ).toBeNull();
    });

    it('sorts by sortValue, or by the comparator over it', () => {
      const { names, grid, render } = feature((h) =>
        h.columns.set([
          { key: 'name', label: 'Name', sortable: true, sortValue: (r) => -Number(r.id.slice(3)) },
          {
            key: 'host',
            label: 'Host',
            sortable: true,
            comparator: (a, b) => String(a.host).length - String(b.host).length,
          },
        ]),
      );
      grid.querySelector<HTMLButtonElement>('th[data-col="name"] button')!.click();
      render();
      expect(names()).toEqual(['VM-05', 'VM-04', 'VM-03', 'VM-02', 'VM-01']);
      grid.querySelector<HTMLButtonElement>('th[data-col="host"] button')!.click();
      render();
      expect(names()[0], 'the shortest host, "null"').toBe('VM-02');
    });
  });

  describe('filter and search', () => {
    it('counts the scopes on the client and colours a troubled one', () => {
      const { grid } = setup();
      const segments = [...grid.querySelectorAll<HTMLElement>('.naif-segmented__segment')];
      expect(segments.map((s) => s.textContent?.replace(/\s+/g, ''))).toEqual([
        'All5',
        'Running4',
        'Stopped1',
      ]);
      expect(segments[2].classList).toContain('naif-segmented__segment--warning');
    });

    it('filters and searches the rows, and goes back to the first page', () => {
      const { grid, names, render, host } = setup((h) => {
        h.pageSize.set(2);
        h.page.set(2);
      });
      const radios = grid.querySelectorAll<HTMLInputElement>('.naif-segmented input');
      radios[1].click();
      render();
      expect(host.scope()).toBe('running');
      expect(host.page(), 'back to the first page').toBe(1);
      expect(names()).toEqual(['VM-01', 'VM-03']);
      const search = grid.querySelector<HTMLInputElement>('input[type="search"]')!;
      expect(search.getAttribute('placeholder')).toBe('Quick filter');
      search.value = 'vm-04';
      search.dispatchEvent(new Event('input'));
      render();
      expect(host.quickFilter()).toBe('vm-04');
      expect(names()).toEqual(['VM-04']);
      expect(grid.querySelector('.naif-datagrid__filter-note')?.textContent).toBe('1 / 5');
    });

    it('searches only the fields it is given', () => {
      const { names, render, host } = feature((h) =>
        h.filtering.set({ quick: true, fields: ['host'] }),
      );
      host.quickFilter.set('n04');
      render();
      expect(names()).toEqual(['VM-03']);
      host.quickFilter.set('vm-01');
      render();
      expect(names(), 'the name is not one of them').toEqual([]);
    });

    it('sizes the quick filter with toolbarSize', () => {
      const { grid } = feature((h) => {
        h.filtering.set({ quick: true });
        h.toolbarSize.set('sm');
      });
      expect(grid.querySelector('naif-field')?.getAttribute('data-naif-size')).toBe('sm');
    });

    it('stands quiet at the end of the toolbar, by the tools; its count inside it (K-83)', () => {
      const { grid, render, host } = setup();
      const toolbar = grid.querySelector('.naif-datagrid__toolbar')!;
      const field = toolbar.querySelector<HTMLElement>('.naif-datagrid__search')!;
      expect(field.nextElementSibling, 'right before the tools, in the keyboard order too').toBe(
        toolbar.querySelector('.naif-datagrid__tools'),
      );
      const bulk = toolbar.querySelector('.naif-datagrid__bulk')!;
      expect(
        bulk.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING,
        "after the selection's actions",
      ).toBeTruthy();
      const plate = field.querySelector<HTMLElement>('.naif-field__plate')!;
      // jsdom keeps a token unresolved: the shorthand says which rule won.
      expect(getComputedStyle(plate).background, 'no plate at rest').toBe('rgba(0, 0, 0, 0)');
      expect(field.querySelector('.naif-datagrid__filter-note'), 'no count, no filter').toBeNull();
      host.quickFilter.set('vm-04');
      render();
      expect(field.classList, 'a filter is on').toContain('naif-datagrid__search--on');
      expect(getComputedStyle(plate).background, 'the plate stays').toBe('var(--nf-fill-plate)');
      const note = field.querySelector('.naif-field__addon--suffix .naif-datagrid__filter-note');
      expect(note?.textContent, 'inside the field, at its end').toBe('1 / 5');
      expect(toolbar.querySelectorAll('.naif-datagrid__filter-note').length).toBe(1);
    });

    it('keeps the start when told to (align: start)', () => {
      const { grid } = feature((h) => h.filtering.set({ quick: true, align: 'start' }));
      const first = grid.querySelector('.naif-datagrid__toolbar')!.firstElementChild!;
      expect(first.classList).toContain('naif-datagrid__search');
      expect(first.classList).not.toContain('naif-datagrid__search--end');
    });

    it('a header filter: a list of checkboxes or a field, two-way through filters', () => {
      const { grid, names, render, host } = feature((h) =>
        h.columns.set([
          COLUMNS[0],
          { key: 'state', label: 'State', filterOptions: ['Running', 'Off'] },
          { key: 'host', label: 'Host', filterable: true },
        ]),
      );
      const trigger = grid.querySelector<HTMLButtonElement>(
        'th[data-col="state"] .naif-datagrid__filter-button',
      )!;
      expect(trigger.getAttribute('aria-label')).toBe('Filter: State');
      const boxes = grid.querySelectorAll<HTMLInputElement>(
        'th[data-col="state"] .naif-datagrid__filter-panel input[type="checkbox"]',
      );
      boxes[1].click();
      render();
      expect(host.filters()).toEqual({ state: ['Off'] });
      expect(names()).toEqual(['VM-02']);
      expect(trigger.classList).toContain('naif-datagrid__filter-button--on');
      [...grid.querySelectorAll<HTMLButtonElement>('th[data-col="state"] button')]
        .find((b) => b.textContent?.trim() === 'Clear filter')!
        .click();
      render();
      expect(host.filters()).toEqual({});
      const field = grid.querySelector<HTMLInputElement>('th[data-col="host"] input')!;
      field.value = 'n02';
      field.dispatchEvent(new Event('input'));
      render();
      expect(names()).toEqual(['VM-01', 'VM-05']);
    });

    it('says when nothing matches, and Clear filter brings every row back', () => {
      const { grid, names, render, host, button } = setup((h) => {
        h.quickFilter.set('zzz');
        h.scope.set('running');
      });
      const message = grid.querySelector<HTMLElement>('.naif-datagrid__message')!;
      expect(message.getAttribute('aria-live')).toBe('polite');
      expect(message.textContent?.replace(/\s+/g, ' ').trim()).toContain(
        'No virtual machines match “zzz” in Running.',
      );
      expect(grid.querySelector('thead'), 'the header stays').not.toBeNull();
      button('Clear filter').click();
      render();
      expect(host.quickFilter()).toBe('');
      expect(host.scope()).toBe('all');
      expect(names()).toHaveLength(5);
    });

    it('says when there is nothing at all: the state component, its dashed glyph box', () => {
      const { grid } = setup((h) => h.rows.set([]));
      const message = grid.querySelector('.naif-datagrid__message')!;
      expect(message.textContent?.trim()).toBe('No virtual machines yet');
      const state = message.querySelector('naif-empty-state')!;
      expect(state.getAttribute('data-naif-variant')).toBe('empty');
      expect(state.querySelector('.naif-empty-state__box'), 'the glyph box').not.toBeNull();
      expect(state.hasAttribute('aria-live'), 'the message is the live region').toBe(false);
      expect(grid.querySelector('thead'), 'the head row stays').not.toBeNull();
    });

    it('says emptyText in the rows’ place when it is given', () => {
      const { grid } = feature((h) => {
        h.rows.set([]);
        h.emptyText.set('No machines in this pool');
      });
      expect(grid.querySelector('.naif-datagrid__message')?.textContent?.trim()).toBe(
        'No machines in this pool',
      );
    });

    it('a page’s naifDatagridEmpty template takes the place, with the reason and Clear', () => {
      const fixture = TestBed.createComponent(EmptyHost);
      fixture.detectChanges();
      const grid = fixture.nativeElement as HTMLElement;
      const said = () => grid.querySelector('.naif-datagrid__message p')?.textContent?.trim();
      expect(said()).toBe('own: empty');
      fixture.componentInstance.rows.set(FIVE);
      fixture.componentInstance.search.set('zzz');
      fixture.detectChanges();
      expect(said()).toBe('own: no-match zzz');
      grid.querySelector<HTMLButtonElement>('.own-clear')!.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.search(), 'clear() empties the search').toBe('');
      expect(grid.querySelectorAll('tr.naif-datagrid__row')).toHaveLength(5);
    });
  });

  describe('what a screen reader hears (WCAG 4.1.3)', () => {
    it('says the new order, how many rows match, and the page, once things settle', () => {
      vi.useFakeTimers();
      try {
        const { grid, th, render, host } = setup((h) => h.pageSize.set(2));
        const said = () => grid.querySelector('.naif-datagrid__said')?.textContent?.trim();
        expect(said(), 'nothing at first').toBe('');
        th('CPU').querySelector('button')!.click();
        render();
        vi.advanceTimersByTime(600);
        render();
        expect(said()).toBe('Sorted by CPU, ascending.');
        host.quickFilter.set('vm-0');
        render();
        host.quickFilter.set('vm-01');
        render();
        vi.advanceTimersByTime(600);
        render();
        expect(said(), 'once, for the settled search').toBe('1 of 5 rows match.');
        host.quickFilter.set('');
        render();
        vi.advanceTimersByTime(600);
        render();
        host.page.set(2);
        render();
        vi.advanceTimersByTime(600);
        render();
        expect(said()).toBe('Page 2 of 3.');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('pages', () => {
    it('says its count, not a range, while everything fits on one page (K-69)', () => {
      const { grid, render, host } = setup((h) => h.pageSize.set(10));
      const footer = () =>
        grid.querySelector('.naif-datagrid__footer')!.textContent!.replace(/\s+/g, ' ');
      expect(footer()).toContain('5 rows');
      expect(footer()).not.toContain('of 5');
      expect(footer(), 'the pager stays').toContain('1 / 1');
      host.pageSize.set(2);
      render();
      expect(footer()).toContain('1–2 of 5');
    });

    it('shows a page, its range and the pages in the footer; prev and next move', () => {
      const { grid, names, render, host, button } = setup((h) => h.pageSize.set(2));
      const footer = () =>
        grid.querySelector('.naif-datagrid__footer')!.textContent!.replace(/\s+/g, ' ');
      expect(names()).toEqual(['VM-01', 'VM-02']);
      expect(footer()).toContain('1–2 of 5');
      expect(grid.querySelector('.naif-datagrid__range')?.textContent).toBe('1–2');
      expect(footer()).toContain('1 / 3');
      expect(button('Previous page').getAttribute('aria-disabled'), 'stays focusable').toBe('true');
      button('Next page').click();
      render();
      expect(host.page()).toBe(2);
      expect(names()).toEqual(['VM-03', 'VM-04']);
      host.page.set(3);
      render();
      expect(names()).toEqual(['VM-05']);
      expect(footer()).toContain('5–5 of 5');
      expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    });

    it('paging as more: says what it shows and asks for the next slice', () => {
      const { grid, render, host, button } = feature((h) =>
        h.paging.set({ mode: 'more', hasMore: true, moreTotal: 40 }),
      );
      const footer = grid.querySelector('.naif-datagrid__footer')!;
      expect(footer.textContent).toContain('Showing the latest 5 of 40');
      expect(footer.querySelector('.naif-datagrid__pager'), 'no pages').toBeNull();
      button('Load more').click();
      expect(host.more).toBe(1);
      host.paging.set({ mode: 'more', hasMore: true, loadingMore: true });
      render();
      expect(footer.textContent).toContain('Showing 5');
      button('Load more').click();
      expect(host.more, 'not while the slice is on its way').toBe(1);
      host.paging.set({ mode: 'more', hasMore: false });
      render();
      expect(button('Load more'), 'nothing more to ask').toBeUndefined();
    });
  });

  describe('words', () => {
    it('speaks the app’s language when it is given; what is not given stays English', () => {
      TestBed.configureTestingModule({
        providers: [
          provideNaifDatagridText({
            selected: 'seçili',
            clearSelection: 'Seçimi kaldır',
            selectRowFor: (_id, name) => `${name} seç`,
          }),
        ],
      });
      const { grid, rows, render, host } = setup((h) => h.selectedIds.set(['vm-1', 'vm-2']));
      render();
      const count = grid.querySelector<HTMLElement>(
        '.naif-datagrid__footer .naif-datagrid__count',
      )!;
      expect(count.textContent?.replace(/\s+/g, ' ').trim()).toBe('2 seçili');
      expect(count.querySelector('.naif-datagrid__count-n')?.textContent, 'the count apart').toBe(
        '2',
      );
      expect(grid.querySelector('.naif-datagrid__bulk')?.textContent).toContain('Seçimi kaldır');
      const box = rows()[0].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      expect(box.getAttribute('aria-label')).toBe('VM-01 seç');
      expect(host.selectedIds()).toHaveLength(2);
    });

    it('takes a grid’s own labels over the app’s', () => {
      const { grid, rows } = setup((h) => {
        h.selectedIds.set(['vm-1']);
        h.labels.set({
          clearSelection: 'Clear these',
          selectRowFor: (_id, n) => `Pick ${n}`,
          actions: 'Apply',
        });
      });
      expect(grid.querySelector('.naif-datagrid__bulk')?.textContent).toContain('Clear these');
      expect(rows()[0].querySelector('input[type="checkbox"]')?.getAttribute('aria-label')).toBe(
        'Pick VM-01',
      );
      expect(grid.querySelector('thead th.naif-datagrid__action')?.textContent?.trim()).toBe(
        'Apply',
      );
    });

    it('gives its words to the state component in the rows’ place', () => {
      TestBed.configureTestingModule({
        providers: [
          provideNaifDatagridText({
            empty: (noun) => `Henüz ${noun} yok`,
            noMatch: (_noun, search) => ({ head: '', query: `“${search}”`, tail: ' bulunamadı.' }),
            clearFilter: 'Filtreyi temizle',
          }),
        ],
      });
      const { grid, render, host, button } = setup((h) => h.rows.set([]));
      const said = () => grid.querySelector('.naif-datagrid__message')?.textContent?.trim();
      expect(said()).toBe('Henüz virtual machines yok');
      host.rows.set(FIVE);
      host.quickFilter.set('zzz');
      render();
      expect(said()).toContain('“zzz” bulunamadı.');
      expect(button('Filtreyi temizle')).toBeTruthy();
    });
  });

  describe('selection', () => {
    it('names every row checkbox, and the footer counts the selection', () => {
      const { grid, rows, render, host } = setup();
      const boxes = rows().map((r) => r.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
      expect(boxes.map((b) => b.getAttribute('aria-label'))).toEqual([
        'Select VM-01',
        'Select VM-02',
        'Select VM-03',
        'Select VM-04',
        'Select VM-05',
      ]);
      boxes[0].click();
      boxes[2].click();
      render();
      expect(host.selectedIds()).toEqual(['vm-1', 'vm-3']);
      expect(host.changes.at(-1)?.map((r) => r.id)).toEqual(['vm-1', 'vm-3']);
      const count = grid.querySelector<HTMLElement>(
        '.naif-datagrid__footer .naif-datagrid__count',
      )!;
      expect(count.textContent?.replace(/\s+/g, ' ').trim()).toBe('2 selected');
      expect(count.querySelector('.naif-datagrid__count-n')?.textContent).toBe('2');
      expect(rows()[0].classList).toContain('naif-datagrid__row--selected');
      expect(rows()[0].getAttribute('aria-selected')).toBe('true');
    });

    it('rows with no id, or an id already taken, never merge: one box picks one row', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const nameless = FIVE.slice(0, 3).map((r) => ({ ...r, id: undefined as unknown as string }));
      const { rows, render, host, grid } = setup((h) => h.rows.set(nameless));
      const boxes = () =>
        rows().map((r) => r.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
      boxes()[0].click();
      render();
      expect(boxes().map((b) => b.checked)).toEqual([true, false, false]);
      expect(host.selectedIds()).toHaveLength(1);
      expect(grid.querySelector('.naif-datagrid__count-n')?.textContent).toBe('1');

      host.selectedIds.set([]);
      host.rows.set([FIVE[0], { ...FIVE[1], id: 'vm-1' }, FIVE[2]]);
      render();
      boxes()[1].click();
      render();
      expect(
        boxes().map((b) => b.checked),
        'the repeat is a row of its own',
      ).toEqual([false, true, false]);
      expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
        /\[naif-datagrid\] rowId does not resolve for 3 rows[\s\S]*\[naif-datagrid\] Row ids must be unique.*vm-1/,
      );
      warn.mockRestore();
    });

    it('the header box selects the shown page and goes indeterminate for some', () => {
      const { grid, rows, render, host } = setup((h) => h.pageSize.set(2));
      const all = () => grid.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
      expect(all().getAttribute('aria-label')).toBe('Select all rows on this page');
      rows()[0].querySelector<HTMLInputElement>('input')!.click();
      render();
      expect(all().indeterminate).toBe(true);
      all().click();
      render();
      expect([...host.selectedIds()!].sort(), 'the page, not every row').toEqual(['vm-1', 'vm-2']);
      expect(all().checked).toBe(true);
      expect(all().indeterminate).toBe(false);
      all().click();
      render();
      expect(host.selectedIds()).toHaveLength(0);
    });

    it('offers every row past the page in the toolbar; off once they all are', () => {
      const { grid, render, host, button } = setup((h) => h.pageSize.set(2));
      expect(button('Select all 5').getAttribute('aria-disabled'), 'on from the start').toBeNull();
      grid.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!.click();
      render();
      expect(host.selectedIds(), 'the header box picks the page').toHaveLength(2);
      button('Select all 5').click();
      render();
      expect(host.selectedIds()).toHaveLength(5);
      const all = button('Select all 5');
      expect(all.closest('.naif-datagrid__bulk'), 'in the toolbar').not.toBeNull();
      expect(all.getAttribute('aria-disabled')).toBe('true');
      // K-83: the quick filter changes its number, never whether it stands.
      host.selectedIds.set([]);
      host.quickFilter.set('vm-04');
      render();
      const one = button('Select all 1');
      expect(one, 'one row matches, inside the page: it stays').toBeTruthy();
      expect(one.getAttribute('aria-disabled'), 'and picks that one').toBeNull();
      expect(
        one.querySelector('.naif-datagrid__steady')?.getAttribute('data-widest'),
        'as wide as its widest',
      ).toBe('Select all 5');
      expect(one.textContent?.trim(), 'its words once').toBe('Select all 1');
      host.quickFilter.set('zzz');
      render();
      expect(button('Select all 0').getAttribute('aria-disabled'), 'nothing to pick').toBe('true');
    });

    it('Shift with a box carries its state across the rows from the last one', () => {
      const { rows, render, host } = setup();
      const box = (i: number) =>
        rows()[i].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      box(0).click();
      render();
      box(3).dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }),
      );
      render();
      expect(host.selectedIds()).toEqual(['vm-1', 'vm-2', 'vm-3', 'vm-4']);
    });

    it('a row that may not be picked says why, and the header box leaves it', () => {
      const { grid, rows, render, host } = setup((h) =>
        h.selection.set({
          enabled: true,
          rowSelectable: (r) => r.state === 'Running' || 'Stopped machines stay where they are',
        }),
      );
      const locked = rows()[1].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      expect(locked.getAttribute('aria-disabled')).toBe('true');
      expect(locked.hasAttribute('disabled'), 'it keeps its tooltip').toBe(false);
      expect(rows()[1].getAttribute('aria-disabled')).toBe('true');
      grid.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!.click();
      render();
      expect(host.selectedIds()).toEqual(['vm-1', 'vm-3', 'vm-4', 'vm-5']);
    });

    it('selection.initial picks rows on the first render', () => {
      const { rows } = feature((h) =>
        h.selection.set({ enabled: true, initial: ['vm-2', 'vm-4'] }),
      );
      expect(rows().map((r) => r.classList.contains('naif-datagrid__row--selected'))).toEqual([
        false,
        true,
        false,
        true,
        false,
      ]);
    });

    it('single: a radio group; the row picks, selectedId says which', () => {
      const { grid, rows, render, host } = feature((h) =>
        h.selection.set({
          mode: 'single',
          rowSelectable: (r) => r.state === 'Running' || 'Stopped',
        }),
      );
      const radios = () =>
        rows().map((r) => r.querySelector<HTMLInputElement>('input[type="radio"]')!);
      expect(radios()).toHaveLength(5);
      expect(new Set(radios().map((r) => r.name)).size, 'one group').toBe(1);
      expect(radios()[0].getAttribute('aria-label')).toBe('Select VM-01');
      expect(grid.querySelector('thead naif-checkbox'), 'no select-all').toBeNull();
      rows()[2].querySelector('td')!.click();
      render();
      expect(host.selectedId()).toBe('vm-3');
      expect(host.changes.at(-1)?.map((r) => r.id)).toEqual(['vm-3']);
      expect(radios()[2].checked).toBe(true);
      expect(grid.querySelector('.naif-datagrid__band'), 'no band for one').toBeNull();
      rows()[1].querySelector('td')!.click();
      render();
      expect(host.selectedId(), 'a locked row stays out').toBe('vm-3');
      host.selectedId.set('vm-5');
      render();
      expect(radios()[4].checked).toBe(true);
      expect(radios()[2].checked).toBe(false);
    });

    it('runs bulk actions on the selection; the unauthorised one stays, says why and does not run', () => {
      const { render, host, button } = setup((h) => h.selectedIds.set(['vm-1', 'vm-4']));
      button('Live migrate').click();
      button('Shut down').click();
      const remove = button('Remove');
      expect(remove.getAttribute('aria-disabled')).toBe('true');
      expect(remove.hasAttribute('disabled'), 'never the native attribute').toBe(false);
      remove.click();
      const tag = button('Tag');
      expect(tag.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
      tag.click();
      render();
      expect(host.bulk).toEqual([
        { id: 'migrate', ids: ['vm-1', 'vm-4'] },
        { id: 'shutdown', ids: ['vm-1', 'vm-4'] },
        { id: 'tag', ids: ['vm-1', 'vm-4'] },
      ]);
      expect(button('Shut down').classList).toContain('naif-button--critical');
    });

    it('Clear selection clears it and gives the focus to the header box', () => {
      const { grid, render, host, button } = setup((h) => h.selectedIds.set(['vm-1']));
      const clear = button('Clear selection');
      clear.focus();
      clear.click();
      render();
      expect(host.selectedIds()).toHaveLength(0);
      expect(grid.querySelector('.naif-datagrid__band')).toBeNull();
      expect(document.activeElement).toBe(grid.querySelector('thead input[type="checkbox"]'));
    });

    it('a pick does not outlive its row', () => {
      const { render, host } = setup((h) => h.selectedIds.set(['vm-1', 'vm-2']));
      host.rows.set(FIVE.slice(1));
      render();
      expect(host.selectedIds()).toEqual(['vm-2']);
    });

    it('keeps the selection’s actions in the toolbar, off until rows are picked; the footer only counts (K-82)', () => {
      const { grid, render, host, button } = setup();
      const toolbar = grid.querySelector<HTMLElement>('.naif-datagrid__toolbar')!;
      const group = toolbar.querySelector<HTMLElement>('.naif-datagrid__bulk')!;
      expect(group.getAttribute('role')).toBe('group');
      const shape = () =>
        [...grid.children].map((e) => e.className) +
        '|' +
        [...toolbar.children].map((e) => e.className) +
        '|' +
        [...group.querySelectorAll('button')].map((b) => b.textContent?.trim());
      const atRest = shape();
      for (const name of ['Live migrate', 'Shut down', 'Clear selection'])
        expect(button(name).getAttribute('aria-disabled'), `${name} off`).toBe('true');
      const footer = grid.querySelector<HTMLElement>('.naif-datagrid__footer')!;
      expect(footer.querySelector('.naif-datagrid__count'), 'no count yet').toBeNull();
      host.selectedIds.set(['vm-1', 'vm-3']);
      render();
      expect(shape(), 'nothing comes, nothing goes').toBe(atRest);
      expect(button('Live migrate').getAttribute('aria-disabled')).toBeNull();
      expect(button('Clear selection').getAttribute('aria-disabled')).toBeNull();
      expect(
        footer.querySelector('.naif-datagrid__count')?.textContent?.replace(/\s+/g, ' ').trim(),
      ).toBe('2 selected');
      const words = footer.querySelector<HTMLElement>('.naif-datagrid__footer-words')!;
      expect(getComputedStyle(words).display, 'the words keep their gaps').toBe('flex');
      const parts = [...footer.children].map((e) => e.classList[0]);
      expect(parts.indexOf('naif-datagrid__count'), 'after the words').toBe(
        parts.indexOf('naif-datagrid__footer-words') + 1,
      );
      expect(
        [...footer.querySelectorAll('button')].filter((b) => !b.closest('.naif-datagrid__pager')),
        'the footer only counts',
      ).toHaveLength(0);
    });

    it('a bulk action that does not fit the pick stays off and says why (when)', () => {
      const { render, host, button } = setup((h) => h.selectedIds.set(['vm-1', 'vm-2']));
      const start = () => button('Start');
      expect(start().getAttribute('aria-disabled'), 'one of them runs').toBe('true');
      start().click();
      host.selectedIds.set(['vm-2']);
      render();
      expect(start().getAttribute('aria-disabled'), 'all of them are off').toBeNull();
      start().click();
      render();
      expect(host.bulk).toEqual([{ id: 'start', ids: ['vm-2'] }]);
    });

    it('a grid that picks several rows always has its footer, so the count has its place', () => {
      const fixture = TestBed.createComponent(BareHost);
      fixture.detectChanges();
      const grid = fixture.nativeElement.querySelector('naif-datagrid') as HTMLElement;
      expect(grid.querySelector('.naif-datagrid__footer'), 'several').not.toBeNull();
      fixture.componentInstance.selection.set({ enabled: true, mode: 'single' });
      fixture.detectChanges();
      expect(grid.querySelector('.naif-datagrid__footer'), 'one: no footer of its own').toBeNull();
    });
  });

  describe('row names (UIStruct’s selectRowFor)', () => {
    const said = (rows: HTMLTableRowElement[]) =>
      rows.map((r) => r.querySelector('input[type="checkbox"]')?.getAttribute('aria-label'));

    it('gives selectRowFor the row’s identity first, then its name — a locked row too', () => {
      const { rows, render, host } = setup((h) => {
        h.labels.set({ selectRowFor: (id, name) => `${id} | ${name}` });
        h.selection.set({
          enabled: true,
          rowSelectable: (r) => r.state === 'Running' || 'Stopped',
        });
      });
      expect(said(rows())).toEqual([
        'vm-1 | VM-01',
        'vm-2 | VM-02',
        'vm-3 | VM-03',
        'vm-4 | VM-04',
        'vm-5 | VM-05',
      ]);
      expect(rows()[1].getAttribute('aria-disabled'), 'the locked row').toBe('true');
      // Without a rowId a row is its object: UIStruct gives its place among
      // the rows, from 1, whatever the order shown.
      host.rowId.set(null);
      host.columnState.set({ sortKey: 'cpu', sortDir: 'desc' });
      render();
      expect(said(rows())).toEqual([
        '3 | VM-03',
        '1 | VM-01',
        '4 | VM-04',
        '5 | VM-05',
        '2 | VM-02',
      ]);
    });

    it('the radio of a single pick says the same', () => {
      TestBed.configureTestingModule({
        providers: [provideNaifDatagridText({ selectRowFor: (id, name) => `${id} | ${name}` })],
      });
      const { rows } = feature((h) =>
        h.selection.set({ mode: 'single', rowSelectable: (r) => r.state === 'Running' || 'Off' }),
      );
      const radios = rows().map((r) => r.querySelector('input[type="radio"]')!);
      expect(radios.map((r) => r.getAttribute('aria-label'))).toEqual([
        'vm-1 | VM-01',
        'vm-2 | VM-02',
        'vm-3 | VM-03',
        'vm-4 | VM-04',
        'vm-5 | VM-05',
      ]);
      expect(radios[1].getAttribute('aria-disabled'), 'the locked row').toBe('true');
    });

    it('a UIStruct override of one argument still fits, and is given the id', () => {
      const { rows } = setup((h) =>
        h.labels.set({ selectRowFor: (id: string) => `Zeile ${id} wählen` }),
      );
      expect(said(rows())[0]).toBe('Zeile vm-1 wählen');
    });

    it('by default says the row’s name, not its id', () => {
      expect(NAIF_DATAGRID_TEXT_EN.selectRowFor('vm-1', 'VM-01')).toBe('Select VM-01');
      const { rows } = setup();
      expect(said(rows())[0]).toBe('Select VM-01');
    });

    it('rows that share their first column’s words take the next columns that tell them apart', () => {
      const { rows, render, host } = setup((h) => {
        h.selectedIds.set(['vm-2']);
        h.rows.set([
          make(1, { name: 'web-01', state: 'Running' }),
          make(2, { name: 'web-01', state: 'Off' }),
          make(3, { name: 'db-01', host: 'HV-A' }),
          make(4, { name: 'db-01', host: 'HV-B' }),
          make(5),
        ]);
      });
      expect(said(rows())).toEqual([
        'Select web-01, Running',
        'Select web-01, Off',
        'Select db-01, HV-A',
        'Select db-01, HV-B',
        'Select VM-05',
      ]);
      const more = rows()[1].querySelector('td.naif-datagrid__action > button')!;
      expect(more.getAttribute('aria-label'), 'its actions too').toBe('Actions for web-01, Off');

      // A column the user put away is not read.
      host.columnState.set({ hidden: ['state'] });
      render();
      expect(said(rows()).slice(0, 4)).toEqual([
        'Select web-01, HV-DC2-N02',
        'Select web-01, HV-DC2-N03',
        'Select db-01, HV-A',
        'Select db-01, HV-B',
      ]);

      // A live update that brings a namesake renames, and leaves the pick alone.
      host.columnState.set({ hidden: [] });
      render();
      const box = rows()[1].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      expect(box.checked).toBe(true);
      host.rows.set([...host.rows().map((r) => ({ ...r })), make(6, { name: 'VM-05' })]);
      render();
      expect(said(rows()).slice(-2)).toEqual([
        'Select VM-05, HV-DC2-N02',
        'Select VM-05, HV-DC2-N03',
      ]);
      expect(rows()[1].querySelector('input[type="checkbox"]'), 'the same box').toBe(box);
      expect(box.checked).toBe(true);
      expect(host.selectedIds()).toEqual(['vm-2']);
    });

    it('rows no column tells apart are told apart by their place, in the grid’s words', () => {
      const twin = (id: string): Vm => ({ ...make(1), id });
      const { rows, render, host } = setup((h) => h.rows.set([twin('a'), make(2), twin('b')]));
      // Columns they share add length, not a difference: none is read.
      expect(said(rows())).toEqual(['Select VM-01, row 1', 'Select VM-02', 'Select VM-01, row 3']);
      // The place is the row's place in the order shown.
      host.columnState.set({ sortKey: 'host', sortDir: 'desc' });
      render();
      expect(said(rows())).toEqual(['Select VM-02', 'Select VM-01, row 2', 'Select VM-01, row 3']);
    });
  });

  describe('row actions', () => {
    it('draws a 28px flat ⋯ named for the row that opens the row’s menu', () => {
      const { rows, render, host } = setup();
      const more = rows()[0].querySelector<HTMLButtonElement>('td.naif-datagrid__action > button')!;
      expect(more.getAttribute('aria-label')).toBe('Actions for VM-01');
      expect(more.classList).toContain('naif-button--flat');
      expect(more.classList).toContain('naif-button--sm');
      expect(more.getAttribute('aria-haspopup')).toBe('menu');
      more.click();
      render();
      expect(more.getAttribute('aria-expanded')).toBe('true');
      const menu = rows()[0].querySelector<HTMLElement>('.naif-dropdown__panel')!;
      expect(menu.getAttribute('role')).toBe('menu');
      expect(document.activeElement?.textContent?.trim()).toBe('Open console');
      (document.activeElement as HTMLButtonElement).click();
      render();
      expect(host.ran).toEqual(['console VM-01']);
    });

    it('the right button on a row opens its ⋯ menu where the pointer pressed (K-46)', () => {
      const { rows, render } = setup();
      const more = rows()[1].querySelector<HTMLButtonElement>('td.naif-datagrid__action > button')!;
      const right = (target: Element, init: MouseEventInit = {}) => {
        const event = new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: 200,
          clientY: 100,
          ...init,
        });
        target.dispatchEvent(event);
        render();
        return event;
      };
      expect(right(rows()[1].querySelector('td')!).defaultPrevented).toBe(true);
      const menu = rows()[1].querySelector<HTMLElement>('.naif-dropdown__panel')!;
      expect(menu.hidden).toBe(false);
      expect(menu.style.left).toBe('206px');
      expect(menu.style.top).toBe('106px');
      // The ⋯ opened it: it says so, and the focus goes back to it.
      expect(more.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement?.textContent?.trim()).toBe('Open console');
      key(document.activeElement!, 'Escape');
      render();
      expect(menu.hidden).toBe(true);
      expect(document.activeElement).toBe(more);
      // Shift keeps the browser's menu.
      expect(right(rows()[1].querySelector('td')!, { shiftKey: true }).defaultPrevented).toBe(
        false,
      );
      expect(menu.hidden).toBe(true);
    });

    it('a row with no menu keeps the browser’s', () => {
      const { rows } = setup((h) => h.withActions.set(false));
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      rows()[0].querySelector('td')!.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('Shift+F10 on a row that takes the focus opens its menu beside the ⋯', () => {
      const { rows, render } = setup((h) => h.interactionMode.set('grid'));
      render();
      rows()[0].focus();
      const event = key(rows()[0], 'F10', { shiftKey: true });
      render();
      expect(event.defaultPrevented).toBe(true);
      const menu = rows()[0].querySelector<HTMLElement>('.naif-dropdown__panel')!;
      expect(menu.hidden).toBe(false);
      expect(menu.getAttribute('data-naif-side')).toBe('below');
      expect(document.activeElement?.textContent?.trim()).toBe('Open console');
    });

    it('names the hidden header of the actions column', () => {
      const { grid } = setup();
      expect(grid.querySelector('thead th.naif-datagrid__action')?.textContent?.trim()).toBe(
        'Actions',
      );
    });
  });

  describe('large data (mandatory)', () => {
    it('on the server: shows the rows it is given and asks with one (lazyLoad)', () => {
      const { names, render, host, th, grid } = setup((h) => {
        h.lazy.set(true);
        h.pageSize.set(2);
        h.total.set(1284);
        h.rows.set([FIVE[4], FIVE[0]]);
      });
      expect(host.queries).toEqual([
        {
          page: 1,
          pageSize: 2,
          sortKey: null,
          sortDir: 'asc',
          filters: {},
          quickFilter: '',
          scope: 'all',
        },
      ]);
      expect(names(), 'as given, not sorted or cut').toEqual(['VM-05', 'VM-01']);
      expect(grid.querySelector('.naif-datagrid__footer')?.textContent).toContain('of 1,284');
      expect(grid.querySelector('table')?.getAttribute('aria-rowcount'), 'all, and the head').toBe(
        '1285',
      );
      th('Name').querySelector('button')!.click();
      render();
      expect(host.queries.at(-1)).toMatchObject({ sortKey: 'name', sortDir: 'asc', page: 1 });
      expect(names(), 'still as given').toEqual(['VM-05', 'VM-01']);
      render();
      expect(host.queries, 'one ask per change').toHaveLength(2);
    });

    it('goes to the server by itself above 500 rows', () => {
      const many = Array.from({ length: 501 }, (_, i) => make(i + 1));
      const { host } = setup((h) => {
        h.columns.set(COLUMNS.slice(0, 1));
        h.rows.set(many.slice(0, 501));
        h.withActions.set(false);
        h.pageSize.set(10);
      });
      expect(host.queries).toHaveLength(1);
      const few = setup((h) => {
        h.columns.set(COLUMNS.slice(0, 1));
        h.rows.set(many.slice(0, 500));
        h.withActions.set(false);
        h.pageSize.set(10);
      });
      expect(few.host.queries, 'up to 500 the client does it').toHaveLength(0);
      // Two grids of 500 rows, one column each: generous time for a busy machine.
    }, 20_000);

    it('auto: once on the server it stays there, though a filtered answer is small', () => {
      const page = (from: number) => Array.from({ length: 8 }, (_, i) => make(from + i));
      const { host, render } = setup((h) => {
        h.pageSize.set(8);
        h.total.set(2000);
        h.rows.set(page(1));
      });
      expect(host.queries).toHaveLength(1);
      host.scope.set('off');
      render();
      expect(host.queries.at(-1)?.scope).toBe('off');
      // The server answers: nine stopped machines.
      host.total.set(9);
      host.rows.set(page(1));
      render();
      host.scope.set('all');
      render();
      expect(host.queries.at(-1)?.scope, 'still asks the server').toBe('all');
      host.quickFilter.set(' SQL ');
      render();
      expect(host.queries.at(-1)?.quickFilter, 'trimmed, in lower case').toBe('sql');
    });

    it('on the server: a last page that empties goes back one page and asks for it', () => {
      const { host, render } = setup((h) => {
        h.lazy.set(true);
        h.pageSize.set(8);
        h.total.set(33);
        h.page.set(5);
        h.rows.set([make(33)]);
      });
      expect(host.queries.at(-1)?.page).toBe(5);
      // The last row is deleted; the refetch of page 5 comes back empty.
      host.total.set(32);
      host.rows.set([]);
      render();
      expect(host.page()).toBe(4);
      expect(host.queries.at(-1)?.page).toBe(4);
    });

    it('lazy: false keeps 600 rows on the client, and nobody is asked', () => {
      const many = Array.from({ length: 600 }, (_, i) => make(i + 1));
      const { host, rows } = setup((h) => {
        h.lazy.set(false);
        h.rows.set(many);
        h.withActions.set(false);
        h.pageSize.set(10);
      });
      expect(host.queries).toHaveLength(0);
      expect(rows()).toHaveLength(10);
    }, 20_000);

    it('auto: with nobody listening to (lazyLoad), 600 rows stay on the client — and it says so (R-28)', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fixture = TestBed.createComponent(Unasked);
      fixture.detectChanges();
      TestBed.tick();
      const grid = fixture.nativeElement as HTMLElement;
      const shown = () => grid.querySelectorAll('tr.naif-datagrid__row');
      const footer = () =>
        grid.querySelector('.naif-datagrid__footer')?.textContent?.replace(/\s+/g, ' ') ?? '';
      expect(shown(), 'one page, not 600 rows').toHaveLength(8);
      expect(footer()).toContain('1–8 of 600');
      const next = [...grid.querySelectorAll<HTMLButtonElement>('button')].find(
        (b) => b.getAttribute('aria-label') === 'Next page',
      )!;
      next.click();
      fixture.detectChanges();
      TestBed.tick();
      expect(footer(), 'never past the count').toContain('9–16 of 600');
      grid.querySelector<HTMLButtonElement>('th button')!.click();
      fixture.detectChanges();
      TestBed.tick();
      expect(
        grid.querySelector('tr.naif-datagrid__row th[scope="row"] .naif-datagrid__value')
          ?.textContent,
        'sorted on the client: the second page of VM-01…VM-600 starts at VM-09',
      ).toBe('VM-09');
      expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
        /\[naif-datagrid\] 600 rows.*nobody listens to \(lazyLoad\)/,
      );
      warn.mockRestore();
    }, 20_000);

    it('on the server: a page asked before the total is known is asked as given', () => {
      const { host } = setup((h) => {
        h.lazy.set(true);
        h.pageSize.set(8);
        h.page.set(3);
      });
      expect(host.queries.at(-1)?.page).toBe(3);
      expect(host.page()).toBe(3);
    });

    it('virtual: draws the rows in view and spacers for the rest', () => {
      const many = Array.from({ length: 1000 }, (_, i) => make(i + 1));
      const { grid, rows, render } = feature((h) => {
        h.rows.set(many);
        h.paging.set({ lazy: false });
        h.virtual.set({ viewportHeight: 200, rowHeight: 20 });
      });
      expect(rows().length, 'the window, not 1000').toBe(22);
      const table = grid.querySelector('table')!;
      expect(table.getAttribute('aria-rowcount')).toBe('1001');
      expect(rows()[0].getAttribute('aria-rowindex')).toBe('2');
      const scroll = grid.querySelector<HTMLElement>('.naif-datagrid__scroll')!;
      expect(scroll.style.maxHeight).toBe('200px');
      expect(scroll.classList).toContain('naif-datagrid__scroll--fixed');
      const spacer = grid.querySelector<HTMLElement>('tbody.naif-datagrid__spacer td')!;
      expect(spacer.style.height).toBe(`${(1000 - 22) * 20}px`);
      Object.defineProperty(scroll, 'scrollTop', { value: 2000, configurable: true });
      scroll.dispatchEvent(new Event('scroll'));
      render();
      expect(rows()[0].getAttribute('aria-rowindex'), 'from row 94 on').toBe('96');
      expect(grid.querySelector('.naif-datagrid__footer')?.textContent).toContain('1,000');
    }, 20_000);
  });

  describe('small findings (review §6)', () => {
    it('a filter that matches nothing says so while a refresh runs — never “Loading…”', () => {
      const { grid, render, host } = setup();
      host.quickFilter.set('zzz');
      host.loading.set(true);
      render();
      const state = grid.querySelector('.naif-datagrid__message naif-empty-state')!;
      expect(state.classList).toContain('naif-empty-state--no-match');
      expect(grid.querySelector('.naif-datagrid__message')?.textContent).not.toContain('Loading');
    });

    it('a row with nothing in its first column is named by its place: “Select row 2”', () => {
      const { rows } = setup((h) => h.rows.set([FIVE[0], { ...FIVE[1], name: '' }, FIVE[2]]));
      const box = rows()[1].querySelector('input[type="checkbox"]')!;
      expect(box.getAttribute('aria-label')).toBe('Select row 2');
    });

    it('says how the rows are ordered, by a column the user may not sort', () => {
      const { th, render, host } = setup();
      host.columnState.set({ sortKey: 'state', sortDir: 'desc' });
      render();
      expect(th('State').getAttribute('aria-sort')).toBe('descending');
    });

    it('a height given holds the header, however few the rows', () => {
      const fixture = TestBed.createComponent(Short);
      fixture.detectChanges();
      const scroll = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
        '.naif-datagrid__scroll',
      )!;
      expect(scroll.classList).toContain('naif-datagrid__scroll--fixed');
      expect(scroll.style.maxHeight).toBe('120px');
    });
  });

  describe('height', () => {
    it('takes a number of px', () => {
      const { grid } = feature((h) => h.maxHeight.set(300));
      expect(grid.querySelector<HTMLElement>('.naif-datagrid__scroll')!.style.maxHeight).toBe(
        '300px',
      );
    });

    it('takes the app’s default; a grid’s null opts out of it', () => {
      TestBed.configureTestingModule({
        providers: [provideNaifDatagridDefaults({ maxHeight: 240 })],
      });
      const { grid, render, host } = feature();
      const scroll = grid.querySelector<HTMLElement>('.naif-datagrid__scroll')!;
      expect(scroll.style.maxHeight).toBe('240px');
      expect(host.grid().maxHeight()).toBe(240);
      host.maxHeight.set(null);
      render();
      expect(scroll.style.maxHeight).toBe('');
      expect(scroll.classList).not.toContain('naif-datagrid__scroll--fixed');
    });
  });

  describe('width and wrapping (K-78)', () => {
    const table = (grid: HTMLElement) =>
      grid.querySelector<HTMLTableElement>('table.naif-datagrid__table')!;
    /** The first row's cell of a column: the row holds them in the columns' order. */
    const cell = (grid: HTMLElement, col: string) =>
      grid.querySelector('tr.naif-datagrid__row')!.children[
        COLUMNS.findIndex((c) => c.key === col)
      ] as HTMLElement;

    it('by default a table is its one-line width at least, and only a wrap column wraps', () => {
      const { grid } = feature();
      expect(table(grid).style.minWidth).toBe('max-content');
      expect(grid.classList).not.toContain('naif-datagrid--wrap');
    });

    it('fit: sheet lets the table be its sheet’s width; a grid’s own minWidth wins', () => {
      TestBed.configureTestingModule({
        providers: [provideNaifDatagridDefaults({ fit: 'sheet' })],
      });
      const { grid, host, render } = feature();
      expect(table(grid).style.minWidth, 'no one-line floor').toBe('');
      expect(getComputedStyle(table(grid)).width, 'the sheet’s width').toBe('100%');
      host.minWidth.set('max-content');
      render();
      expect(table(grid).style.minWidth).toBe('max-content');
      host.minWidth.set('');
      render();
      expect(table(grid).style.minWidth).toBe('');
    });

    it('wrap: unless-single-line wraps the values, keeps a number with its unit, a machine’s name whole', () => {
      TestBed.configureTestingModule({
        providers: [provideNaifDatagridDefaults({ wrap: 'unless-single-line' })],
      });
      const { grid, host, render } = feature((h) =>
        h.columns.set(COLUMNS.map((c) => (c.key === 'vcpu' ? { ...c, wrap: false } : c))),
      );
      expect(grid.classList).toContain('naif-datagrid--wrap');
      expect(table(grid).style.minWidth, 'a table that wraps has no one line').toBe('');
      expect(getComputedStyle(cell(grid, 'state')).whiteSpace).toBe('normal');
      expect(getComputedStyle(cell(grid, 'host')).whiteSpace, 'mono: a name of a machine').toBe(
        'nowrap',
      );
      expect(getComputedStyle(cell(grid, 'vcpu')).whiteSpace, 'wrap: false').toBe('nowrap');
      const figure = cell(grid, 'memory').querySelector<HTMLElement>('.naif-datagrid__figure')!;
      expect(getComputedStyle(figure).whiteSpace, '64 GB stays one').toBe('nowrap');
      expect(
        getComputedStyle(grid.querySelector<HTMLElement>('.naif-datagrid__head > th')!).whiteSpace,
        'a header keeps its line: no column is narrower than its header',
      ).toBe('nowrap');
      host.singleLine.set(true);
      render();
      expect(grid.classList, 'singleLine keeps its ellipsis').not.toContain('naif-datagrid--wrap');
      expect(table(grid).style.minWidth).toBe('max-content');
      expect(getComputedStyle(cell(grid, 'state')).whiteSpace).toBe('nowrap');
    });
  });

  describe('a read that failed (R-29)', () => {
    function failing(init: (h: Failing) => void) {
      const fixture = TestBed.createComponent(Failing);
      init(fixture.componentInstance);
      fixture.detectChanges();
      TestBed.tick();
      return { fixture, el: fixture.nativeElement as HTMLElement, host: fixture.componentInstance };
    }

    it('with no rows, the error stands in their place — never "No virtual machines yet"', () => {
      const { el, host } = failing((h) =>
        h.problem.set({
          kind: 'error',
          description: 'HV-DC2-N05 did not answer within 30 s.',
          source: 'HV-DC2-N05',
          errorKind: 'WinRM timeout',
        }),
      );
      const state = el.querySelector('naif-empty-state')!;
      expect(state.classList).toContain('naif-empty-state--error');
      expect(el.textContent).not.toContain('No virtual machines yet');
      expect(state.textContent).toContain('Couldn’t load virtual machines');
      [...state.querySelectorAll('button')].find((b) => b.textContent?.includes('Retry'))!.click();
      expect(host.retried).toBe(1);
    });

    it('takes UIStruct’s error as the sentence of a failed read', () => {
      const { el, fixture, host } = failing((h) => h.error.set('The hosts did not answer.'));
      const state = el.querySelector('.naif-datagrid__message naif-empty-state')!;
      expect(state.classList).toContain('naif-empty-state--error');
      expect(state.textContent).toContain('The hosts did not answer.');
      host.rows.set(FIVE);
      fixture.detectChanges();
      TestBed.tick();
      expect(el.querySelector('.naif-datagrid__problem naif-empty-state')?.classList).toContain(
        'naif-empty-state--stale',
      );
      expect(el.querySelector('tr.naif-datagrid__row')?.classList).toContain(
        'naif-datagrid__tone--muted',
      );
    });

    it('with rows on screen, a failed refresh keeps them, grey, under a stale line with Retry now', () => {
      const asOf = new Date();
      asOf.setHours(11, 46, 0, 0);
      const { el, host } = failing((h) => {
        h.rows.set(FIVE);
        h.problem.set({ kind: 'error', source: 'HV-DC2-N05', asOf });
      });
      const rows = el.querySelectorAll('tr.naif-datagrid__row');
      expect(rows).toHaveLength(5);
      expect([...rows].every((r) => r.classList.contains('naif-datagrid__tone--muted'))).toBe(true);
      expect(
        el.querySelector('tr.naif-datagrid__row naif-badge')?.classList,
        'a status in a stale row is unknown, never green',
      ).toContain('naif-badge--unknown');
      const band = el.querySelector('.naif-datagrid__problem naif-empty-state')!;
      expect(band.classList).toContain('naif-empty-state--stale');
      expect(band.textContent).toContain('Data as of 11:46 — HV-DC2-N05 has not reported since.');
      [...band.querySelectorAll('button')]
        .find((b) => b.textContent?.includes('Retry now'))!
        .click();
      expect(host.retried).toBe(1);
    });

    it('a partial answer warns above the rows that came, which stay live', () => {
      const { el } = failing((h) => {
        h.rows.set(FIVE);
        h.problem.set({ kind: 'partial', source: 'HV-DC2-N05' });
      });
      const band = el.querySelector('.naif-datagrid__problem naif-empty-state')!;
      expect(band.classList).toContain('naif-empty-state--partial');
      expect(band.textContent).toContain('HV-DC2-N05 has not answered');
      expect(el.querySelector('tr.naif-datagrid__tone--muted')).toBeNull();
    });
  });

  describe('live updates (mandatory)', () => {
    it('keeps the selection, the row elements and the focus when new rows come', () => {
      const { rows, render, host } = setup((h) => h.selectedIds.set(['vm-3']));
      const before = rows()[2];
      const box = before.querySelector<HTMLInputElement>('input')!;
      box.focus();
      host.rows.set(FIVE.map((r) => ({ ...r, cpu: r.cpu === null ? null : r.cpu + 1 })));
      render();
      expect(rows()[2], 'the same element').toBe(before);
      expect(document.activeElement).toBe(box);
      expect(before.classList).toContain('naif-datagrid__row--selected');
      expect(before.textContent).toContain('72%');
    });

    it('does not move rows under the pointer; the sort comes back when it leaves', () => {
      const { grid, names, render, host } = setup((h) =>
        h.columnState.set({ sortKey: 'cpu', sortDir: 'desc' }),
      );
      expect(names()).toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      const scroll = grid.querySelector('.naif-datagrid__scroll')!;
      scroll.dispatchEvent(new Event('pointerenter'));
      render();
      host.rows.set(FIVE.map((r) => (r.id === 'vm-5' ? { ...r, cpu: 99 } : r)));
      render();
      expect(names(), 'held').toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      expect(grid.textContent, 'with the new value').toContain('99%');
      scroll.dispatchEvent(new Event('pointerleave'));
      render();
      expect(names(), 'sorted again').toEqual(['VM-05', 'VM-03', 'VM-01', 'VM-04', 'VM-02']);
    });

    it('a row changed in place says its new values, and the search finds them', () => {
      const own = FIVE.map((r) => ({ ...r }));
      const { grid, names, render, host } = setup((h) => {
        h.rows.set(own);
        h.columnState.set({ sortKey: 'cpu', sortDir: 'desc' });
      });
      const cpuOf = (name: string) =>
        [...grid.querySelectorAll('tr.naif-datagrid__row')]
          .find((tr) => tr.textContent?.includes(name))
          ?.querySelector('.naif-datagrid__meter-value')?.textContent;
      expect(cpuOf('VM-04')).toContain('12');
      own[3].cpu = 99;
      own[3].os = 'Ubuntu 24.04';
      host.rows.set([...own]);
      render();
      expect(names()[0], 'sorted by the new value').toBe('VM-04');
      expect(cpuOf('VM-04'), 'and it says it').toContain('99');
      host.quickFilter.set('ubuntu');
      render();
      expect(names()).toEqual(['VM-04']);
    });

    it('a new sort while the pointer is in the table still sorts', () => {
      const { grid, names, render, th } = setup();
      grid.querySelector('.naif-datagrid__scroll')!.dispatchEvent(new Event('pointerenter'));
      render();
      th('CPU').querySelector('button')!.click();
      render();
      expect(names()[0]).toBe('VM-05');
    });
  });

  describe('loading (spec §19)', () => {
    it('shows nothing for a short load, then the line and the first-load words', () => {
      vi.useFakeTimers();
      const { grid, render, host } = setup((h) => {
        h.rows.set([]);
        h.loading.set(true);
      });
      const line = grid.querySelector<HTMLElement>('naif-loading-line')!;
      expect(line.getAttribute('role')).toBe('progressbar');
      expect(line.hidden, 'not before 400 ms').toBe(true);
      expect(grid.querySelector('.naif-datagrid__message')?.textContent?.trim()).toBe('');
      vi.advanceTimersByTime(400);
      render();
      expect(line.hidden).toBe(false);
      expect(line.getAttribute('aria-label')).toBe('Loading virtual machines');
      expect(grid.querySelector('table')?.getAttribute('aria-busy')).toBe('true');
      expect(grid.querySelector('.naif-datagrid__message')?.textContent?.trim()).toBe(
        'Loading virtual machines…',
      );
      host.rows.set(FIVE);
      host.loading.set(false);
      render();
      expect(line.hidden).toBe(true);
      expect(grid.querySelectorAll('tr.naif-datagrid__row')).toHaveLength(5);
    });

    it('keeps the rows while refreshing and says so', () => {
      vi.useFakeTimers();
      const { grid, render, host } = setup((h) => h.pageSize.set(10));
      host.loading.set(true);
      render();
      vi.advanceTimersByTime(399);
      render();
      expect(grid.querySelector<HTMLElement>('naif-loading-line')!.hidden).toBe(true);
      vi.advanceTimersByTime(1);
      render();
      const line = grid.querySelector<HTMLElement>('naif-loading-line')!;
      expect(line.hidden).toBe(false);
      expect(line.getAttribute('aria-label')).toBe('Refreshing');
      expect(grid.querySelectorAll('tr.naif-datagrid__row')).toHaveLength(5);
      expect(grid.querySelector('.naif-datagrid__footer .naif-datagrid__note')?.textContent).toBe(
        'Refreshing…',
      );
    });
  });

  describe('density, columns and layout', () => {
    it('a wrapping column lends the table no long line: its content sits in a contained box (R-39)', () => {
      const { grid, rows, render, host } = setup();
      host.columns.set([
        ...COLUMNS.slice(0, 2),
        { key: 'os', label: 'Note', wrap: true },
        ...COLUMNS.slice(2),
      ]);
      render();
      const cells = rows().map((r) => r.querySelector('td.naif-datagrid__wrap')!);
      expect(cells.every(Boolean)).toBe(true);
      expect(
        cells.every((c) => c.firstElementChild?.classList.contains('naif-datagrid__wrapbox')),
        'measured in Chrome: a 598 px sheet holds the table, the note wraps',
      ).toBe(true);
      expect(grid.querySelectorAll('.naif-datagrid__wrapbox')).toHaveLength(rows().length);
    });

    it('dense writes the density on itself; the density button switches it', () => {
      const { grid, render, button } = setup((h) => h.compact.set(true));
      expect(grid.getAttribute('data-naif-density')).toBe('compact');
      const toggle = button('Compact rows');
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      toggle.click();
      render();
      expect(grid.hasAttribute('data-naif-density'), 'the page’s density').toBe(false);
      expect(toggle.getAttribute('aria-pressed')).toBe('false');
    });

    it('rowActions gives each row a ⋯ that opens its entries; rowAction says which ran', () => {
      const fixture = TestBed.createComponent(RowActionsHost);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const host = fixture.componentInstance;
      const panel = () =>
        document.querySelector<HTMLElement>(
          'body > naif-menu-panel > naif-dropdown > .naif-dropdown__panel',
        );
      expect(el.querySelector('thead th.naif-datagrid__action')?.textContent?.trim()).toBe(
        'Actions',
      );
      const more = el.querySelectorAll<HTMLButtonElement>('td.naif-datagrid__action button');
      expect(more).toHaveLength(5);
      expect(more[0].getAttribute('aria-label')).toBe('Actions for VM-01');
      expect(more[0].getAttribute('aria-haspopup')).toBe('menu');
      more[1].click();
      expect(panel(), 'a row with no entries opens nothing').toBeNull();
      more[2].click();
      const [open, off] = [
        ...panel()!.querySelectorAll<HTMLElement>(':scope > [naifDropdownItem]'),
      ];
      expect(off.getAttribute('aria-disabled')).toBe('true');
      off.click();
      expect(host.chosen, 'an entry that cannot run').toEqual([]);
      open.click();
      expect(host.ran).toEqual(['VM-03']);
      expect(host.chosen.map((c) => [c.row.id, c.item.label])).toEqual([['vm-3', 'Open console']]);
      expect(panel(), 'closed').toBeNull();
      expect(document.activeElement, 'the focus back on its ⋯').toBe(more[2]);
    });

    it('rowActions opens from the right button on the row too, at the pointer', () => {
      const fixture = TestBed.createComponent(RowActionsHost);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const rows = el.querySelectorAll<HTMLElement>('tr.naif-datagrid__row');
      const quiet = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      rows[1].querySelector('td')!.dispatchEvent(quiet);
      expect(quiet.defaultPrevented, 'no entries: the browser’s menu').toBe(false);
      const press = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 40,
        clientY: 60,
      });
      rows[0].querySelector('td')!.dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
      expect(document.querySelector('body > naif-menu-panel')).not.toBeNull();
      TestBed.inject(NaifMenuService).close();
    });

    it('takes UIStruct’s compact when dense is unset; dense wins', () => {
      const fixture = TestBed.createComponent(CompactHost);
      const grid = fixture.nativeElement.querySelector('naif-datagrid') as HTMLElement;
      const render = () => fixture.detectChanges();
      render();
      expect(grid.hasAttribute('data-naif-density')).toBe(false);
      fixture.componentInstance.compact.set(true);
      render();
      expect(grid.getAttribute('data-naif-density')).toBe('compact');
      fixture.componentInstance.dense.set(false);
      render();
      expect(grid.hasAttribute('data-naif-density'), 'dense wins').toBe(false);
    });

    it('lists the columns the user may put away as checkable items, and hides them', () => {
      const { grid, headers, render, button, host } = setup();
      button('Choose columns').click();
      render();
      const items = [...grid.querySelectorAll<HTMLButtonElement>('.naif-datagrid__column-item')];
      expect(
        items.map((i) => i.textContent?.trim()),
        'not the name',
      ).toEqual(['State', 'Host', 'vCPU', 'CPU', 'Assigned']);
      expect(items[1].getAttribute('role')).toBe('menuitemcheckbox');
      expect(items[1].getAttribute('aria-checked')).toBe('true');
      items[1].click();
      render();
      expect(headers()).not.toContain('Host');
      expect(items[1].getAttribute('aria-checked')).toBe('false');
      expect(host.columnState()?.hidden).toEqual(['host']);
    });

    it('holds the header over 20 rows', () => {
      const { grid, render, host } = setup();
      const scroll = grid.querySelector('.naif-datagrid__scroll')!;
      expect(scroll.classList).not.toContain('naif-datagrid__scroll--fixed');
      host.rows.set(Array.from({ length: 21 }, (_, i) => make(i + 1)));
      render();
      expect(scroll.classList).toContain('naif-datagrid__scroll--fixed');
    });

    it('cuts rows into sections under a row header spanning the table', () => {
      const { grid } = setup((h) =>
        h.sections.set((r) =>
          Number(r.id.slice(3)) < 3
            ? { key: 'today', title: 'Today', description: '1 Dec 2026' }
            : { key: 'yesterday', title: 'Yesterday', description: '30 Nov 2026' },
        ),
      );
      const bodies = grid.querySelectorAll('tbody');
      expect(bodies).toHaveLength(2);
      const head = bodies[0].querySelector<HTMLElement>('th[scope="rowgroup"]')!;
      expect(head.getAttribute('colspan'), 'check + 6 columns + actions').toBe('8');
      expect(head.querySelector('.naif-datagrid__section-label')?.textContent).toBe('Today');
      expect(head.textContent).toContain('1 Dec 2026');
      expect(bodies[1].querySelectorAll('tr.naif-datagrid__row')).toHaveLength(3);
    });

    it('aligns cells to the top for a ledger', () => {
      const { grid } = setup((h) => h.valign.set('top'));
      expect(grid.classList).toContain('naif-datagrid--top');
    });

    it('resizes a column from its edge with the keys; Home gives the width back', () => {
      const { grid, render, host, th } = feature((h) => h.resizable.set(true));
      const edge = th('name').querySelector<HTMLElement>('.naif-datagrid__resize')!;
      expect(edge.getAttribute('role')).toBe('separator');
      expect(edge.getAttribute('aria-label')).toBe('Resize Name');
      key(edge, 'ArrowRight');
      key(edge, 'ArrowRight');
      render();
      expect(host.columnState()?.widths).toEqual({ name: 56 });
      expect(edge.getAttribute('aria-valuenow')).toBe('56');
      expect(grid.querySelector<HTMLElement>('colgroup col:not([class])')!.style.width).toBe(
        '56px',
      );
      key(edge, 'ArrowLeft', { shiftKey: true });
      render();
      expect(host.columnState()?.widths).toEqual({ name: 52 });
      key(edge, 'Home');
      render();
      expect(host.columnState()?.widths).toEqual({});
    });

    it('moves a column when its header is dropped on another', () => {
      const { grid, render, host, th } = feature((h) => h.reorderable.set(true));
      const drag = (target: Element, type: string) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        target.dispatchEvent(event);
        render();
        return event;
      };
      expect(th('host').getAttribute('draggable')).toBe('true');
      drag(th('host'), 'dragstart');
      expect(drag(th('name'), 'dragover').defaultPrevented, 'a drop target').toBe(true);
      expect(th('name').classList).toContain('naif-datagrid__drop');
      drag(th('name'), 'drop');
      expect(
        [...grid.querySelectorAll('.naif-datagrid__head > th')].map((t) =>
          t.getAttribute('data-col'),
        ),
      ).toEqual(['host', 'name', 'state', 'vcpu', 'cpu', 'memory']);
      expect(host.columnState()?.order).toEqual(['host', 'name', 'state', 'vcpu', 'cpu', 'memory']);
    });
  });

  describe('column state', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('restores a bound columnState: hidden, order, sort', () => {
      const { grid, rows } = feature((h) =>
        h.columnState.set({
          hidden: ['host'],
          order: ['vcpu', 'name'],
          sortKey: 'cpu',
          sortDir: 'desc',
        }),
      );
      expect(
        [...grid.querySelectorAll('.naif-datagrid__head > th')].map((t) =>
          t.getAttribute('data-col'),
        ),
      ).toEqual(['vcpu', 'name', 'state', 'cpu', 'memory']);
      expect(
        rows().map(
          (r) => r.querySelectorAll('td')[0].querySelector('.naif-datagrid__value')?.textContent,
        ),
        'by CPU, highest first',
      ).toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
    });

    it('keeps the columns under state.key, and reads them back', () => {
      const first = feature((h) => h.state.set({ key: 'vms' }));
      first.host.grid().toggleColumn('host', false);
      first.render();
      expect(JSON.parse(localStorage.getItem('naif-dg:vms')!)).toMatchObject({ hidden: ['host'] });
      first.fixture.destroy();
      const again = feature((h) => h.state.set({ key: 'vms' }));
      expect(again.th('host'), 'put away, as the user left it').toBeUndefined();
    });

    it("takes UIStruct's stored columns once, under Naif's key, and keeps them for the way back (K-72, K-75)", () => {
      const uiStruct = JSON.stringify({
        widths: { name: 180 },
        hidden: ['host'],
        sortKey: 'cpu',
        sortDir: 'desc',
      });
      localStorage.setItem('strct-dg:vms', uiStruct);
      const first = feature((h) => h.state.set({ key: 'vms' }));
      expect(first.th('host'), 'put away, as the user left it in UIStruct').toBeUndefined();
      expect(first.names(), 'by CPU, highest first').toEqual([
        'VM-03',
        'VM-01',
        'VM-04',
        'VM-05',
        'VM-02',
      ]);
      expect(localStorage.getItem('strct-dg:vms'), 'copied, and left for the way back').toBe(
        uiStruct,
      );
      expect(JSON.parse(localStorage.getItem('naif-dg:vms')!)).toMatchObject({
        widths: { name: 180 },
        hidden: ['host'],
      });
      first.host.grid().toggleColumn('host', true);
      first.render();
      expect(JSON.parse(localStorage.getItem('naif-dg:vms')!).hidden).toEqual([]);
      expect(localStorage.getItem('strct-dg:vms'), 'Naif writes only its own key').toBe(uiStruct);
      first.fixture.destroy();
      const again = feature((h) => h.state.set({ key: 'vms' }));
      expect(again.th('host'), 'the second opening reads Naif’s key').toBeDefined();
    });

    it("writes the columns under UIStruct's key too, while the way back is open (K-75)", () => {
      let open = true;
      TestBed.configureTestingModule({ providers: [provideNaifUiStructWriteBack(() => open)] });
      const grid = feature((h) => h.state.set({ key: 'vms' }));
      grid.host.grid().toggleColumn('host', false);
      grid.render();
      const naif = localStorage.getItem('naif-dg:vms');
      expect(naif).not.toBeNull();
      expect(localStorage.getItem('strct-dg:vms'), "the same shape, UIStruct's to read").toBe(naif);
      expect(JSON.parse(localStorage.getItem('strct-dg:vms')!)).toMatchObject({
        hidden: ['host'],
        sortKey: null,
      });
      open = false;
      grid.host.grid().toggleColumn('host', true);
      grid.render();
      expect(JSON.parse(localStorage.getItem('naif-dg:vms')!).hidden).toEqual([]);
      expect(localStorage.getItem('strct-dg:vms'), 'closed: left as last written').toBe(naif);
    });

    it("leaves a UIStruct state it cannot read, and Naif's own wins over it", () => {
      localStorage.setItem('strct-dg:bad', '{not json');
      const bad = feature((h) => h.state.set({ key: 'bad' }));
      expect(bad.th('host'), 'nothing restored, nothing broken').toBeDefined();
      expect(localStorage.getItem('strct-dg:bad')).toBe('{not json');
      bad.fixture.destroy();
      localStorage.setItem('naif-dg:both', JSON.stringify({ hidden: [] }));
      localStorage.setItem('strct-dg:both', JSON.stringify({ hidden: ['host'] }));
      const both = feature((h) => h.state.set({ key: 'both' }));
      expect(both.th('host'), 'Naif’s key is the newer word').toBeDefined();
      expect(
        localStorage.getItem('strct-dg:both'),
        'not touched once Naif has its own',
      ).not.toBeNull();
    });

    it('state.sync draws the refresh button; it sends syncChange', () => {
      const { button, host } = feature((h) => h.state.set({ sync: true }));
      button('Refresh data').click();
      expect(host.synced).toBe(1);
    });
  });

  describe('detail', () => {
    it('expandable: a row opens its naifRowDetail under it', () => {
      const { grid, rows, render } = feature((h) => h.expandable.set(true));
      const toggle = rows()[0].querySelector<HTMLButtonElement>('.naif-datagrid__expand')!;
      expect(toggle.getAttribute('aria-label')).toBe('Toggle detail');
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(grid.querySelector('.naif-datagrid__detail-row')).toBeNull();
      toggle.click();
      render();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      const detail = grid.querySelector('.naif-datagrid__detail-row td')!;
      expect(detail.getAttribute('colspan'), 'expand + 6 columns').toBe('7');
      expect(detail.textContent?.trim()).toBe('Detail of VM-01');
    });

    it('pane: a row opens its detail beside the list, activeRowId says which', () => {
      const { grid, rows, render, host } = feature((h) =>
        h.columns.set([COLUMNS[0], COLUMNS[1], { ...COLUMNS[2], keepInPane: true }]),
      );
      host.pane.set(true);
      render();
      const open = rows()[2].querySelector<HTMLButtonElement>('.naif-datagrid__detail-button')!;
      expect(open.getAttribute('aria-label')).toBe('Open detail');
      open.click();
      render();
      expect(host.activeRowId()).toBe('vm-3');
      const pane = grid.querySelector<HTMLElement>('aside.naif-datagrid__pane')!;
      expect(pane.getAttribute('aria-label')).toBe('VM-03');
      expect(pane.querySelector('.naif-datagrid__pane-title')?.textContent?.trim()).toBe('VM-03');
      expect(pane.querySelector('.pane-meta'), 'the meta slot').not.toBeNull();
      expect(pane.querySelector('.detail')?.textContent).toBe('Detail of VM-03');
      expect(
        [...grid.querySelectorAll('.naif-datagrid__head > th[data-col]')].map((t) =>
          t.getAttribute('data-col'),
        ),
        'the list keeps what the pane keeps',
      ).toEqual(['@detail', 'host']);
      expect(rows()[2].classList).toContain('naif-datagrid__row--active');
      pane.querySelector<HTMLButtonElement>('.naif-datagrid__pane-close')!.click();
      render();
      expect(host.activeRowId()).toBeNull();
      expect(grid.querySelector('.naif-datagrid__pane')).toBeNull();
    });

    it('pane: the keys open a row, move the pane with the arrows and close it with Esc', () => {
      const { rows, render, host } = feature((h) => h.pane.set(true));
      rows()[0].focus();
      key(rows()[0], 'Enter');
      render();
      expect(host.activeRowId()).toBe('vm-1');
      key(rows()[0], 'ArrowDown');
      render();
      expect(host.activeRowId()).toBe('vm-2');
      expect(document.activeElement).toBe(rows()[1]);
      key(rows()[1], 'Escape');
      render();
      expect(host.activeRowId()).toBeNull();
    });
  });

  describe('grouping', () => {
    const grouping: NaifDatagridGrouping = {
      by: 'state',
      groups: [
        { value: 'Off', label: 'Stopped', status: 'warning', note: 'Needs a look' },
        { value: 'Running', collapsed: true },
      ],
    };

    it('draws each group under a header that folds, in the declared order', () => {
      const { grid, rows, render, host } = feature((h) => h.grouping.set(grouping));
      const heads = () => [...grid.querySelectorAll<HTMLElement>('tr.naif-datagrid__group')];
      expect(heads().map((h) => h.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
        'Stopped, 1 row. Needs a look',
        'Running, 4 rows',
      ]);
      expect(
        heads()[0].querySelector('.naif-datagrid__ink--warning'),
        'colour is state',
      ).not.toBeNull();
      expect(host.collapsedGroups(), 'Running starts folded').toEqual(['Running']);
      expect(rows()).toHaveLength(1);
      const fold = heads()[1].querySelector<HTMLButtonElement>('button')!;
      expect(fold.getAttribute('aria-expanded')).toBe('false');
      fold.click();
      render();
      expect(host.collapsedGroups()).toEqual([]);
      expect(rows()).toHaveLength(5);
      expect(fold.getAttribute('aria-expanded')).toBe('true');
    });

    it('a group header checkbox picks the group (groupSelect)', () => {
      const { grid, render, host } = feature((h) => {
        h.grouping.set({ by: 'state' });
        h.selection.set({ enabled: true, groupSelect: true });
        h.selectedIds.set([]);
      });
      const box = grid.querySelector<HTMLInputElement>(
        'tr.naif-datagrid__group input[type="checkbox"]',
      )!;
      expect(box.getAttribute('aria-label')).toBe('Select all in Running');
      box.click();
      render();
      expect(host.selectedIds()).toEqual(['vm-1', 'vm-3', 'vm-4', 'vm-5']);
    });

    it('takes the page’s naifGroupHeader inside the grid’s button', () => {
      const { grid } = feature((h) => {
        h.grouping.set({ by: 'state' });
        h.ownGroupHeader.set(true);
      });
      const own = [...grid.querySelectorAll('tr.naif-datagrid__group button .own-group')];
      expect(own.map((o) => o.textContent)).toEqual(['Running · 4', 'Off · 1']);
    });

    it('a tree: children under their parent, by childrenKey', () => {
      const tree: Vm[] = [
        make(1, { name: 'DC2', children: [make(2, { name: 'HV-1' }), make(3, { name: 'HV-2' })] }),
        make(4, { name: 'DC3' }),
      ];
      const { grid, rows, names, render } = feature((h) => {
        h.columns.set([{ key: 'name', label: 'Name' }]);
        h.rows.set(tree);
        h.grouping.set({ childrenKey: 'children' });
      });
      expect(grid.querySelector('table')?.getAttribute('role')).toBe('treegrid');
      expect(names()).toEqual(['DC2', 'DC3']);
      expect(rows()[0].getAttribute('aria-level')).toBe('1');
      expect(rows()[0].getAttribute('aria-expanded')).toBe('false');
      expect(rows()[1].hasAttribute('aria-expanded'), 'a leaf').toBe(false);
      rows()[0].querySelector<HTMLButtonElement>('.naif-datagrid__expand')!.click();
      render();
      expect(names()).toEqual(['DC2', 'HV-1', 'HV-2', 'DC3']);
      expect(rows()[1].getAttribute('aria-level')).toBe('2');
      rows()[0].focus();
      key(rows()[0], 'ArrowLeft');
      render();
      expect(names(), '← folds it').toEqual(['DC2', 'DC3']);
    });
  });

  describe('editing', () => {
    const editable: NaifDatagridColumn<Vm>[] = [
      { key: 'name', label: 'Name', editable: true },
      {
        key: 'state',
        label: 'State',
        editable: true,
        editor: 'select',
        editorOptions: [
          { value: 'Running', label: 'Running' },
          { value: 'Off', label: 'Stopped' },
        ],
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
    ];
    const cell = (grid: HTMLElement, row: number, col: number) =>
      grid
        .querySelectorAll<HTMLElement>('tr.naif-datagrid__row')
        [row].querySelectorAll<HTMLElement>('[data-edit]')[col];

    it('a select column reads as its option’s words', () => {
      const { grid } = feature((h) => h.columns.set(editable));
      expect(cell(grid, 1, 1).textContent?.trim()).toBe('Stopped');
    });

    it('edits text: Enter commits, and the grid says so without changing the row', () => {
      const { grid, render, host } = feature((h) => {
        h.columns.set(editable);
        h.editHint.set(true);
      });
      expect(cell(grid, 0, 0).getAttribute('tabindex'), 'one tab stop').toBe('0');
      expect(cell(grid, 0, 1).getAttribute('tabindex')).toBe('-1');
      expect(cell(grid, 0, 0).querySelector('.naif-datagrid__pencil')).not.toBeNull();
      cell(grid, 0, 0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      render();
      const input = cell(grid, 0, 0).querySelector<HTMLInputElement>(
        'input.naif-datagrid__editor',
      )!;
      expect(input.value).toBe('VM-01');
      input.value = 'VM-10';
      key(input, 'Enter');
      render();
      expect(host.edits).toHaveLength(1);
      expect(host.edits[0]).toMatchObject({
        value: 'VM-10',
        typedValue: 'VM-10',
        previous: 'VM-01',
      });
      expect(host.edits[0].row).toBe(FIVE[0]);
      expect(host.edits[0].column.key).toBe('name');
      expect(cell(grid, 0, 0).querySelector('input'), 'closed').toBeNull();
    });

    it('a number editor keeps to its bounds; Esc cancels', () => {
      const { grid, render, host } = feature((h) => h.columns.set(editable));
      const vcpu = cell(grid, 0, 2);
      vcpu.focus();
      key(vcpu, 'Enter');
      render();
      const input = vcpu.querySelector<HTMLInputElement>('input[type="number"]')!;
      expect(input.getAttribute('max')).toBe('64');
      input.value = '100';
      key(input, 'Enter');
      render();
      expect(host.edits[0]).toMatchObject({ value: '64', typedValue: 64, previous: 4 });
      key(vcpu, 'F2');
      render();
      key(vcpu.querySelector('input')!, 'Escape');
      render();
      expect(host.edits, 'nothing more').toHaveLength(1);
      expect(vcpu.querySelector('input')).toBeNull();
    });

    it('a select editor is the library’s select: choosing an option commits it (K-69)', () => {
      const { grid, render, host } = feature((h) => h.columns.set(editable));
      const state = cell(grid, 0, 1);
      state.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      render();
      const select = state.querySelector<HTMLElement>('naif-select')!;
      const trigger = select.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
      expect(trigger.getAttribute('aria-label')).toBe('Edit: State');
      expect(document.activeElement, 'the focus goes to it').toBe(trigger);
      const options = [...select.querySelectorAll<HTMLElement>('[role="option"]')];
      expect(options.map((o) => o.textContent?.trim())).toEqual(['Running', 'Stopped']);
      // Opened, then an option pressed: the select chooses on the press.
      trigger.click();
      render();
      options[1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      options[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      render();
      expect(host.edits, 'one commit').toHaveLength(1);
      expect(host.edits[0]).toMatchObject({ value: 'Off', typedValue: 'Off', previous: 'Running' });
      expect(state.querySelector('naif-select'), 'closed').toBeNull();
    });

    it('a select editor closes on Esc without a commit', () => {
      const { grid, render, host } = feature((h) => h.columns.set(editable));
      const state = cell(grid, 0, 1);
      state.focus();
      key(state, 'Enter');
      render();
      key(state.querySelector('button[role="combobox"]')!, 'Escape');
      render();
      expect(host.edits).toHaveLength(0);
      expect(state.querySelector('naif-select')).toBeNull();
    });

    it('the arrows move between editable cells', () => {
      const { grid } = feature((h) => h.columns.set(editable));
      cell(grid, 0, 0).focus();
      key(cell(grid, 0, 0), 'ArrowRight');
      expect(document.activeElement).toBe(cell(grid, 0, 1));
      key(cell(grid, 0, 1), 'ArrowDown');
      expect(document.activeElement).toBe(cell(grid, 1, 1));
    });
  });

  describe('export', () => {
    const columns: NaifDatagridColumn<Vm>[] = [
      { key: 'name', label: 'Name' },
      { key: 'host', label: 'Host', hidden: true },
      { key: 'cpu', label: 'CPU', sortable: true },
      { key: 'memory', label: 'Memory', exportValue: (r) => r.memory * 1024 },
    ];

    it('toCSV: the shown columns, every row in order, quoted and kept from formulas', () => {
      const { host, render } = feature((h) => {
        h.columns.set(columns);
        h.rows.set([
          ...FIVE.slice(0, 2),
          make(6, { name: '=SUM(A1)' }),
          make(7, { name: 'a, "b"' }),
        ]);
        h.paging.set({ pageSize: 2 });
        h.columnState.set({ sortKey: 'cpu', sortDir: 'asc' });
      });
      render();
      expect(host.grid().toCSV().split('\n'), 'every row, not the page').toEqual([
        'Name,CPU,Memory',
        "'=SUM(A1),2,16384",
        '"a, ""b""",19,16384',
        'VM-01,34,16384',
        'VM-02,,16384',
      ]);
    });

    it('toXLSX: a workbook with no dependency, numbers as numbers', () => {
      const { host } = feature((h) => h.columns.set(columns));
      const bytes = host.grid().toXLSX();
      expect(String.fromCharCode(bytes[0], bytes[1]), 'a zip').toBe('PK');
      const text = new TextDecoder().decode(bytes);
      expect(text).toContain('xl/worksheets/sheet1.xml');
      expect(text).toContain('<v>16384</v>');
      expect(text).toContain('VM-01');
    });

    it('downloads a file of either kind', () => {
      const { host } = feature((h) => h.columns.set(columns));
      const url = URL as unknown as { createObjectURL?: unknown; revokeObjectURL?: unknown };
      const had = [url.createObjectURL, url.revokeObjectURL];
      url.createObjectURL = vi.fn(() => 'blob:grid');
      url.revokeObjectURL = vi.fn();
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        saved.push(this.download);
      });
      const saved: string[] = [];
      try {
        host.grid().downloadCSV('vms.csv');
        host.grid().downloadXLSX();
        expect(saved).toEqual(['vms.csv', 'datagrid.xlsx']);
      } finally {
        click.mockRestore();
        [url.createObjectURL, url.revokeObjectURL] = had;
      }
    });
  });

  describe('rows that take the focus (K-14)', () => {
    it('grid: one tab stop; arrows move, Enter activates, Space selects', () => {
      const { grid, rows, render, host } = setup((h) => h.interactionMode.set('grid'));
      render();
      expect(grid.querySelector('table')?.getAttribute('role')).toBe('grid');
      expect(rows().map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1', '-1']);
      rows()[0].focus();
      key(rows()[0], 'ArrowDown');
      expect(document.activeElement).toBe(rows()[1]);
      render();
      expect(rows()[1].getAttribute('tabindex')).toBe('0');
      key(rows()[1], 'End');
      expect(document.activeElement).toBe(rows()[4]);
      key(rows()[4], 'Enter');
      key(rows()[4], ' ');
      render();
      expect(host.activated).toEqual(['vm-5']);
      expect(host.selectedIds()).toEqual(['vm-5']);
      // Keys on a control in the row are the control's.
      key(rows()[4].querySelector('input')!, 'Enter');
      expect(host.activated).toHaveLength(1);
    });

    it('a double-click activates a row', () => {
      const { rows, host } = feature();
      rows()[1].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      expect(host.activated).toEqual(['vm-2']);
    });

    it('a live update that deletes the focused row gives the focus to the row in its place', () => {
      const { rows, render, host, names } = setup((h) => h.interactionMode.set('grid'));
      render();
      rows()[2].focus();
      render();
      expect(document.activeElement).toBe(rows()[2]);
      host.rows.set(FIVE.filter((r) => r.id !== 'vm-3'));
      render();
      expect(names()).toEqual(['VM-01', 'VM-02', 'VM-04', 'VM-05']);
      expect(document.activeElement, 'not <body>').toBe(rows()[2]);
      expect(rows()[2].getAttribute('tabindex')).toBe('0');
    });
  });

  describe('UIStruct’s class names, as second classes (K-69)', () => {
    const is = (el: Element | null | undefined, naif: string) =>
      expect(el?.classList.contains(naif), `${el?.className} is ${naif}`).toBe(true);

    it('ride on the table, its layout, its heads, cells and footer', () => {
      const { grid, render, host } = setup((h) => h.pageSize.set(2));
      is(grid.querySelector('table.naif-dg'), 'naif-datagrid__table');
      is(grid.querySelector('.naif-dg__layout'), 'naif-datagrid__layout');
      is(grid.querySelector('.naif-dg__layout > .naif-dg__scroll'), 'naif-datagrid__list');
      is(grid.querySelector('.naif-dg__actions'), 'naif-datagrid__tools');
      const sorts = [...grid.querySelectorAll('th .naif-dg__hd > button.naif-dg__sortbtn')];
      expect(sorts.map((b) => b.textContent?.trim())).toEqual(['Name', 'Host', 'vCPU', 'CPU']);
      const checks = [...grid.querySelectorAll('.naif-datagrid__check')];
      expect(checks.length, 'the head’s and each row’s').toBe(3);
      for (const check of checks) is(check, 'naif-dg__sel');
      for (const sub of grid.querySelectorAll('.naif-datagrid__sub')) is(sub, 'naif-dg__celldesc');
      is(grid.querySelector('.naif-dg__foot'), 'naif-datagrid__footer');
      expect(grid.querySelector('.naif-dg__foot .naif-dg__count')?.textContent).toContain('of 5');
      expect(grid.querySelector('.naif-dg__count-sel'), 'nothing chosen').toBeNull();
      host.selectedIds.set(['vm-1']);
      render();
      is(grid.querySelector('.naif-dg__count-sel'), 'naif-datagrid__count');
    });

    it('ride on the detail button and the pane', () => {
      const { grid, rows, render, host } = feature((h) => h.pane.set(true));
      const open = rows()[1].querySelector('.naif-dg__detailbtn');
      is(open, 'naif-datagrid__detail-button');
      (open as HTMLButtonElement).click();
      render();
      expect(host.activeRowId()).toBe('vm-2');
      const pane = grid.querySelector('.naif-dg__layout > .naif-dg__pane');
      is(pane, 'naif-datagrid__pane');
      expect(pane?.querySelector('.naif-dg__pane-title')?.textContent?.trim()).toBe('VM-02');
      expect(pane?.querySelector('.naif-dg__pane-meta .pane-meta')).not.toBeNull();
      is(pane?.querySelector('.naif-dg__pane-close'), 'naif-datagrid__pane-close');
    });

    it('ride on group rows, and on the button that loads more', () => {
      const { grid } = feature((h) => {
        h.grouping.set({ by: 'state', groups: [{ value: 'Off', label: 'Stopped', note: 'Look' }] });
        h.paging.set({ mode: 'more', hasMore: true });
      });
      const groups = [...grid.querySelectorAll('tr.naif-dg__grouprow')];
      expect(groups).toHaveLength(2);
      for (const g of groups) is(g, 'naif-datagrid__group');
      expect(groups[0].querySelector('.naif-dg__grouplabel')?.textContent?.trim()).toBe('Stopped');
      expect(groups[0].querySelector('.naif-dg__groupcount')).not.toBeNull();
      expect(groups[0].querySelector('.naif-dg__groupnote')?.textContent).toBe('Look');
      is(grid.querySelector('.naif-dg__foot button.naif-dg__more'), 'naif-datagrid__more');
      expect(grid.querySelector('.naif-dg__count')?.textContent).toContain('5');
    });

    it('name the quick filter a searchbox, as UIStruct’s is', () => {
      const { grid } = setup();
      const search = grid.querySelector('input[type="search"]');
      expect(search?.getAttribute('role')).toBe('searchbox');
    });
  });

  describe('UIStruct compatibility (K-73)', () => {
    describe('a fill grid follows its pane', () => {
      function filling() {
        const layout = fillLayout();
        const fixture = TestBed.createComponent(Filling);
        const render = () => {
          fixture.detectChanges();
          TestBed.tick();
        };
        render();
        render();
        const el = fixture.nativeElement as HTMLElement;
        const cap = () => el.querySelector<HTMLElement>('.naif-datagrid__scroll')!.style.maxHeight;
        const later = () => {
          layout.frame();
          render();
        };
        return { layout, fixture, el, render, cap, later };
      }

      it('takes the gap of a flex column, and not what lies out of the flow', () => {
        const { layout, cap } = filling();
        try {
          // 600 − 40 above the rows − 40 under them − 30 note − 10 gap.
          expect(cap()).toBe('480px');
        } finally {
          layout.restore();
        }
      });

      it('measures again when the pane shrinks, once a frame', () => {
        const { layout, el, cap, later } = filling();
        try {
          layout.geometry.pane = 500;
          const pane = el.querySelector('.pane')!;
          layout.resized(pane);
          layout.resized(pane);
          expect(layout.frames.size, 'one frame for many changes').toBe(1);
          later();
          expect(cap()).toBe('380px');
          later();
          expect(cap(), 'and it stays').toBe('380px');
        } finally {
          layout.restore();
        }
      });

      it('measures again when the window changes size', () => {
        const { layout, cap, later } = filling();
        try {
          layout.geometry.pane = 450;
          window.dispatchEvent(new Event('resize'));
          later();
          expect(cap()).toBe('330px');
        } finally {
          layout.restore();
        }
      });

      it('measures again when something comes above it', async () => {
        const { layout, fixture, render, cap, later } = filling();
        try {
          fixture.componentInstance.band.set(true);
          render();
          await Promise.resolve();
          later();
          // 600 − (60 + 40) − 40 − 30 − 10.
          expect(cap()).toBe('420px');
        } finally {
          layout.restore();
        }
      });

      it('watches nothing once it is given a height of its own', () => {
        const { layout, fixture, render, el, cap } = filling();
        try {
          fixture.componentInstance.height.set(200);
          render();
          expect(cap()).toBe('200px');
          layout.resized(el.querySelector('.pane')!);
          window.dispatchEvent(new Event('resize'));
          expect(layout.frames.size).toBe(0);
        } finally {
          layout.restore();
        }
      });
    });

    describe('Retry only when someone listens', () => {
      it('a grid whose page does not listen to (retry) offers none', () => {
        const fixture = TestBed.createComponent(Unheard);
        const host = fixture.componentInstance;
        const el = fixture.nativeElement as HTMLElement;
        const render = () => {
          fixture.detectChanges();
          TestBed.tick();
        };
        const words = () =>
          [...el.querySelectorAll('naif-empty-state button')].map((b) => b.textContent?.trim());
        host.problem.set({ kind: 'error', source: 'HV-DC2-N05' });
        render();
        expect(el.querySelector('.naif-datagrid__message naif-empty-state')?.classList).toContain(
          'naif-empty-state--error',
        );
        expect(words()).toEqual(['Copy details']);
        host.rows.set(FIVE);
        render();
        expect(el.querySelector('.naif-datagrid__problem naif-empty-state')?.classList).toContain(
          'naif-empty-state--stale',
        );
        expect(words()).toEqual([]);
      });
    });

    describe('Esc in the detail pane', () => {
      it('closes the pane from anywhere in the grid; the focus goes back to its row', () => {
        const { grid, rows, render, host } = feature((h) => h.pane.set(true));
        const toggle = () =>
          rows()[2].querySelector<HTMLButtonElement>('.naif-datagrid__detail-button')!;
        toggle().click();
        render();
        expect(host.activeRowId()).toBe('vm-3');
        const close = grid.querySelector<HTMLButtonElement>('.naif-datagrid__pane-close')!;
        close.focus();
        const esc = key(close, 'Escape');
        render();
        expect(esc.defaultPrevented, 'the grid used it').toBe(true);
        expect(host.activeRowId()).toBeNull();
        expect(document.activeElement, 'back on the row it came from').toBe(toggle());
        // From the row's own toggle, which the row's keys leave to it.
        toggle().click();
        render();
        toggle().focus();
        key(toggle(), 'Escape');
        render();
        expect(host.activeRowId()).toBeNull();
      });

      it('leaves an Esc that was used, a layer’s, a search’s, or one outside the grid', () => {
        const { grid, rows, render, host } = feature((h) => {
          h.pane.set(true);
          h.filtering.set({ quick: true });
          h.quickFilter.set('VM');
        });
        rows()[0].querySelector<HTMLButtonElement>('.naif-datagrid__detail-button')!.click();
        render();
        expect(host.activeRowId()).toBe('vm-1');
        const pane = grid.querySelector<HTMLElement>('.naif-datagrid__pane')!;
        const close = pane.querySelector<HTMLElement>('.naif-datagrid__pane-close')!;
        close.addEventListener('keydown', (e) => e.preventDefault(), { once: true });
        key(close, 'Escape');
        const menu = document.createElement('div');
        menu.setAttribute('role', 'menu');
        const item = menu.appendChild(document.createElement('button'));
        pane.appendChild(menu);
        key(item, 'Escape');
        menu.remove();
        const search = grid.querySelector<HTMLInputElement>('input[type="search"]')!;
        expect(search.value).toBe('VM');
        key(search, 'Escape');
        key(document.body, 'Escape');
        render();
        expect(host.activeRowId()).toBe('vm-1');
      });
    });

    describe('cells', () => {
      it('groups thousands only in a number column; any other writes the number as it is', () => {
        const { rows, render, host } = feature((h) =>
          h.columns.set([
            COLUMNS[0],
            { key: 'vlan', label: 'VLAN', value: () => 5986 },
            { key: 'packets', label: 'Packets', numeric: true, value: () => 5986 },
            { key: 'cpu', label: 'CPU', meter: true },
          ]),
        );
        const cells = rows()[0].querySelectorAll('td');
        expect(cells[0].textContent?.trim()).toBe('5986');
        expect(cells[1].textContent?.trim()).toBe('5,986');
        expect(cells[2].textContent).toContain('34%');
        expect(host.grid().toCSV().split('\n')[1], 'the export keeps the value').toBe(
          'VM-01,5986,5986,34',
        );
        host.quickFilter.set('5986');
        render();
        expect(rows(), 'found as it is written').toHaveLength(5);
      });

      it('a select column’s option valued null or "" is a choice, not an empty cell', () => {
        const { rows } = feature((h) =>
          h.columns.set([
            COLUMNS[0],
            {
              key: 'host',
              label: 'Host',
              editor: 'select',
              editorOptions: [
                { value: null, label: 'Unplaced' },
                { value: 'HV-DC2-N02', label: 'Node 2' },
              ],
            },
            {
              key: 'os',
              label: 'OS',
              editor: 'select',
              value: () => '',
              editorOptions: [{ value: '', label: 'None' }],
            },
            {
              key: 'state',
              label: 'State',
              editor: 'select',
              value: () => '',
              editorOptions: [{ value: 'Off', label: 'Stopped' }],
            },
          ]),
        );
        expect(rows()[0].querySelectorAll('td')[0].textContent?.trim()).toBe('Node 2');
        const off = rows()[1].querySelectorAll('td');
        expect(off[0].textContent?.trim()).toBe('Unplaced');
        expect(off[1].textContent?.trim()).toBe('None');
        expect(
          off[2].querySelector('.naif-datagrid__empty')?.textContent,
          'no option names it: empty',
        ).toBe('—');
      });

      it('a column’s emptyText of "" leaves its empty cell blank, as UIStruct did', () => {
        const { rows } = feature((h) =>
          h.columns.set([
            COLUMNS[0],
            { key: 'host', label: 'Host', emptyText: '' },
            { key: 'cpu', label: 'CPU' },
          ]),
        );
        const off = rows()[1].querySelectorAll('td');
        expect(off[0].textContent?.trim()).toBe('');
        expect(off[0].querySelector('.naif-datagrid__empty')).toBeNull();
        expect(off[1].querySelector('.naif-datagrid__empty')?.textContent, 'unset: “—”').toBe('—');
      });
    });

    it('an emptyText of "" says nothing in the rows’ place, which stays; unset says Naif’s', () => {
      const { grid, render, host } = feature((h) => h.rows.set([]));
      const message = () => grid.querySelector<HTMLElement>('.naif-datagrid__message')!;
      expect(message().textContent).toContain('No virtual machines yet');
      host.emptyText.set('');
      render();
      const state = message().querySelector<HTMLElement>('naif-empty-state')!;
      expect(state, 'the place stays').not.toBeNull();
      expect(state.getAttribute('aria-hidden')).toBe('true');
      expect(getComputedStyle(state).visibility).toBe('hidden');
      expect(message().textContent?.trim()).toBe('');
      host.emptyText.set(undefined);
      render();
      expect(message().textContent).toContain('No virtual machines yet');
    });

    it('a row that comes while the rows are held takes its place in the order, not the end', () => {
      const { grid, names, render, host } = setup((h) =>
        h.columnState.set({ sortKey: 'cpu', sortDir: 'desc' }),
      );
      expect(names()).toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      grid.querySelector('.naif-datagrid__scroll')!.dispatchEvent(new Event('pointerenter'));
      render();
      host.rows.set([...FIVE, make(6, { cpu: 99 }), make(7, { cpu: 20 })]);
      render();
      expect(names(), 'held rows stay; new ones go where the sort puts them').toEqual([
        'VM-06',
        'VM-03',
        'VM-01',
        'VM-07',
        'VM-04',
        'VM-05',
        'VM-02',
      ]);
    });
  });
});
