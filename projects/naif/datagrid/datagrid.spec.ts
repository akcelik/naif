import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifMenu, NaifMenuItem } from '@akcelik/naif/menu';
import { NaifProblem } from '@akcelik/naif/state';
import { NaifBadge } from '@akcelik/naif/status';
import { NaifDatagrid } from './datagrid';
import { provideNaifDatagridText } from './datagrid-text';
import {
  NaifDatagridBulkEvent,
  NaifDatagridColumn,
  NaifDatagridFilter,
  NaifDatagridGroup,
  NaifDatagridId,
  NaifDatagridMode,
  NaifDatagridQuery,
  NaifDatagridSort,
} from './datagrid-model';
import {
  NaifDatagridCell,
  NaifDatagridEmpty,
  NaifDatagridFooter,
  NaifDatagridRowAction,
  NaifDatagridRowMenu,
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
  { key: 'name', label: 'Name', sortable: true, strong: true, sub: (r) => r.os },
  { key: 'state', label: 'State' },
  { key: 'host', label: 'Host', mono: true, sortable: true },
  { key: 'vcpu', label: 'vCPU', group: 'Compute', numeric: true, sortable: true },
  { key: 'cpu', label: 'CPU', group: 'Compute', meter: true, threshold: 70, sortable: true },
  { key: 'memory', label: 'Assigned', group: 'Memory', numeric: true, unit: 'GB', threshold: 64 },
];

const FILTERS: NaifDatagridFilter<Vm>[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running', predicate: (r) => r.state === 'Running' },
  { id: 'off', label: 'Stopped', tone: 'watch', predicate: (r) => r.state === 'Off' },
];

@Component({
  imports: [
    NaifDatagrid,
    NaifDatagridCell,
    NaifDatagridRowAction,
    NaifDatagridRowMenu,
    NaifDatagridFooter,
    NaifMenu,
    NaifMenuItem,
  ],
  template: `
    <naif-datagrid
      label="Virtual machines"
      noun="virtual machines"
      [columns]="columns()"
      [rows]="rows()"
      [trackBy]="byId"
      [selectable]="selectable()"
      [(selection)]="selection"
      [bulkActions]="[
        { id: 'migrate', label: 'Live migrate' },
        { id: 'shutdown', label: 'Shut down', tone: 'danger' },
        { id: 'remove', label: 'Remove', disabledReason: 'Requires Compute Admin role' },
      ]"
      (bulkAction)="bulk.push($event)"
      [searchable]="searchable()"
      searchLabel="Filter virtual machines"
      [filters]="filters()"
      [(filter)]="filter"
      [(search)]="search"
      [(sort)]="sort"
      [(page)]="page"
      [pageSize]="pageSize()"
      [total]="total()"
      [mode]="mode()"
      (query)="queries.push($event)"
      [loading]="loading()"
      [(density)]="density"
      [groupBy]="groupBy()"
      [verticalAlign]="valign()"
      [sortMark]="sortMark()"
      [activatable]="activatable()"
      (rowActivate)="activated.push($event.id)"
      [rowTone]="rowTone"
    >
      <ng-template naifDatagridCell="state" let-vm let-selected="selected">
        <span class="state-cell" [class.picked]="selected">{{ vm.state }}</span>
      </ng-template>
      @if (withActions()) {
        <ng-template naifDatagridRowAction let-vm>
          <naif-menu naifDatagridRowMenu [context]="'VM · ' + vm.name">
            <button naif-menu-item (click)="ran.push('console ' + vm.name)">Open console</button>
          </naif-menu>
        </ng-template>
      }
      <span naifDatagridFooter>tick = 70% guardrail</span>
    </naif-datagrid>
  `,
})
class Host {
  columns = signal(COLUMNS);
  rows = signal<Vm[]>(FIVE);
  byId = (r: Vm) => r.id;
  selectable = signal(true);
  selection = signal<ReadonlySet<NaifDatagridId>>(new Set());
  searchable = signal(true);
  filters = signal(FILTERS);
  filter = signal<string | null>(null);
  search = signal('');
  sort = signal<NaifDatagridSort | null>(null);
  page = signal(1);
  pageSize = signal(0);
  total = signal<number | null>(null);
  mode = signal<NaifDatagridMode>('auto');
  loading = signal(false);
  density = signal<'comfortable' | 'compact' | undefined>(undefined);
  groupBy = signal<((r: Vm) => NaifDatagridGroup | null) | null>(null);
  valign = signal<'middle' | 'top'>('middle');
  sortMark = signal(true);
  activatable = signal(false);
  withActions = signal(true);
  rowTone = (r: Vm) => (r.state === 'Off' ? ('muted' as const) : null);
  bulk: NaifDatagridBulkEvent[] = [];
  queries: NaifDatagridQuery[] = [];
  activated: string[] = [];
  ran: string[] = [];
}

@Component({
  imports: [NaifDatagrid, NaifDatagridEmpty],
  template: `
    <naif-datagrid
      label="Virtual machines"
      noun="virtual machines"
      [columns]="columns"
      [rows]="rows()"
      [trackBy]="byId"
      searchable
      [(search)]="search"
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
  byId = (r: Vm) => r.id;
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
    label="Virtual machines"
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
  imports: [NaifDatagrid, NaifDatagridCell, NaifBadge],
  template: `<naif-datagrid
    label="Virtual machines"
    noun="virtual machines"
    [columns]="columns"
    [rows]="rows()"
    [problem]="problem()"
    (retry)="retried = retried + 1"
  >
    <ng-template naifDatagridCell="state" let-vm>
      <naif-badge [status]="vm.state === 'Off' ? 'off' : 'success'">{{ vm.state }}</naif-badge>
    </ng-template>
  </naif-datagrid>`,
})
class Failing {
  columns = COLUMNS;
  rows = signal<Vm[]>([]);
  problem = signal<NaifProblem | null>(null);
  retried = 0;
}

/** A grid of 600 rows whose page never listens to (query). */
@Component({
  imports: [NaifDatagrid],
  template: `<naif-datagrid
    label="Virtual machines"
    noun="virtual machines"
    [columns]="columns"
    [rows]="rows"
    [pageSize]="8"
  />`,
})
class Unasked {
  columns = COLUMNS;
  rows = Array.from({ length: 600 }, (_, i) => make(600 - i));
}

const key = (target: Element, k: string) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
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

describe('NaifDatagrid', () => {
  afterEach(() => naifForgetWarnings());
  afterEach(() => vi.useRealTimers());

  describe('the scroll area', () => {
    it('is a named region in the tab order when the columns run past the sheet — focusable cells or not', () => {
      const restore = withLayout({ scrollWidth: 1100, scrollHeight: 400 });
      try {
        const { grid, host } = setup();
        expect(host.selectable(), 'checkboxes, sort buttons and row menus inside').toBe(true);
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
      const { grid, fixture } = setup((h) => {
        h.searchable.set(false);
        h.filters.set([]);
        h.selectable.set(false);
        h.withActions.set(false);
      });
      // The footer slot is the only thing that asked for a footer; take it away too.
      fixture.nativeElement.querySelector('[naifDatagridFooter]')?.remove();
      expect(grid.querySelector('.naif-datagrid__toolbar')).toBeNull();
      expect(grid.querySelectorAll('naif-checkbox')).toHaveLength(0);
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

    it('reads a value in its own direction, a number with its unit left to right (D-3, K-58)', () => {
      const { rows } = setup();
      const cells = rows()[0].querySelectorAll<HTMLElement>('th, td');
      const figure = (i: number) => cells[i].querySelector('.naif-datagrid__figure');
      expect(figure(1)?.getAttribute('dir'), 'a name is data').toBe('auto');
      expect(figure(3)?.getAttribute('dir'), 'a host too').toBe('auto');
      expect(figure(6)?.getAttribute('dir'), '16 GB').toBe('ltr');
      expect(cells[1].querySelector('.naif-datagrid__sub > bdi')?.textContent, 'its sub-line').toBe(
        'Windows Server 2022',
      );
    });

    it('draws the name at 500 with its sub-line', () => {
      const { rows } = setup();
      const name = rows()[0].querySelector('th[scope="row"]')!;
      expect(name.classList).toContain('naif-datagrid__strong');
      expect(name.querySelector('.naif-datagrid__sub')?.textContent).toBe('Windows Server 2022');
    });

    it('draws a meter with its value; past the threshold only that cell turns watch', () => {
      const { rows } = setup();
      const breach = rows()[2];
      const cells = breach.querySelectorAll<HTMLElement>('th, td');
      const meter = cells[5].querySelector('naif-meter')!;
      expect(meter.getAttribute('role')).toBe('meter');
      expect(meter.getAttribute('aria-label')).toBe('CPU');
      expect(meter.getAttribute('aria-valuetext'), 'said in words too').toContain('above');
      expect(cells[5].textContent).toContain('71%');
      expect(cells[5].classList).toContain('naif-datagrid__tone--watch');
      expect(
        [...cells].filter((c) => c.classList.contains('naif-datagrid__tone--watch')),
        'only that cell',
      ).toHaveLength(1);
    });

    it('says a breach in a plain number cell in words for assistive technology', () => {
      const { rows } = setup((h) => h.rows.set([make(1, { memory: 128 })]));
      const cell = rows()[0].querySelectorAll('td')[5];
      expect(cell.classList).toContain('naif-datagrid__tone--watch');
      expect(cell.querySelector('.naif-datagrid__sr')?.textContent).toContain('threshold of 64');
    });

    it('draws a cell template for its key, with the row and its selection', () => {
      const { rows, render, host } = setup();
      expect(rows()[1].querySelector('.state-cell')?.textContent).toBe('Off');
      host.selection.set(new Set(['vm-2']));
      render();
      expect(rows()[1].querySelector('.state-cell')?.classList).toContain('picked');
    });

    it('gives a row its tone', () => {
      const { rows } = setup();
      expect(rows()[1].classList).toContain('naif-datagrid__tone--muted');
      expect(rows()[0].classList).not.toContain('naif-datagrid__tone--muted');
    });
  });

  describe('sorting', () => {
    it('sorts with a native button in the th, says so with aria-sort, and turns the order', () => {
      const { th, names, render, host } = setup();
      const cpu = th('CPU');
      const sortButton = cpu.querySelector<HTMLButtonElement>('button.naif-datagrid__sort')!;
      expect(sortButton.type).toBe('button');
      expect(cpu.hasAttribute('aria-sort')).toBe(false);
      sortButton.click();
      render();
      expect(host.sort()).toEqual({ key: 'cpu', dir: 'asc' });
      expect(th('CPU').getAttribute('aria-sort')).toBe('ascending');
      expect(th('CPU').classList).toContain('naif-datagrid__sorted');
      expect(names(), 'empty last').toEqual(['VM-05', 'VM-04', 'VM-01', 'VM-03', 'VM-02']);
      th('CPU').querySelector<HTMLButtonElement>('button')!.click();
      render();
      expect(th('CPU').getAttribute('aria-sort')).toBe('descending');
      expect(names()).toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      expect(th('State').querySelector('button'), 'not sortable: plain words').toBeNull();
    });

    it('sorts without marking the head when the order is not the user’s choice', () => {
      const { th, names, render, host } = setup((h) => h.sortMark.set(false));
      host.sort.set({ key: 'cpu', dir: 'desc' });
      render();
      expect(names(), 'still in order').toEqual(['VM-03', 'VM-01', 'VM-04', 'VM-05', 'VM-02']);
      expect(th('CPU').classList).not.toContain('naif-datagrid__sorted');
      expect(th('CPU').getAttribute('aria-sort'), 'still true to a screen reader').toBe(
        'descending',
      );
    });

    it('puts the arrow before the words of a right-aligned column, so they do not move', () => {
      const { th, render, host } = setup();
      host.sort.set({ key: 'vcpu', dir: 'desc' });
      render();
      const parts = [...th('vCPU').querySelectorAll('button > span')].map((s) => s.textContent);
      expect(parts).toEqual(['↓', 'vCPU']);
    });
  });

  describe('filter and search', () => {
    it('counts the filters on the client and colours a troubled one', () => {
      const { grid } = setup();
      const segments = [...grid.querySelectorAll<HTMLElement>('.naif-segmented__segment')];
      expect(segments.map((s) => s.textContent?.replace(/\s+/g, ''))).toEqual([
        'All5',
        'Running4',
        'Stopped1',
      ]);
      expect(segments[2].classList).toContain('naif-segmented__segment--watch');
    });

    it('filters and searches the rows, and goes back to the first page', () => {
      const { grid, names, render, host } = setup((h) => {
        h.pageSize.set(2);
        h.page.set(2);
      });
      const radios = grid.querySelectorAll<HTMLInputElement>('.naif-segmented input');
      radios[1].click();
      render();
      expect(host.filter()).toBe('running');
      expect(host.page(), 'back to the first page').toBe(1);
      expect(names()).toEqual(['VM-01', 'VM-03']);
      const search = grid.querySelector<HTMLInputElement>('input[type="search"]')!;
      search.value = 'vm-04';
      search.dispatchEvent(new Event('input'));
      render();
      expect(host.search()).toBe('vm-04');
      expect(names()).toEqual(['VM-04']);
    });

    it('says when nothing matches, and Clear filter brings every row back', () => {
      const { grid, names, render, host, button } = setup((h) => {
        h.search.set('zzz');
        h.filter.set('running');
      });
      const message = grid.querySelector<HTMLElement>('.naif-datagrid__message')!;
      expect(message.getAttribute('aria-live')).toBe('polite');
      expect(message.textContent?.replace(/\s+/g, ' ').trim()).toContain(
        'No virtual machines match “zzz” in Running.',
      );
      expect(grid.querySelector('thead'), 'the header stays').not.toBeNull();
      button('Clear filter').click();
      render();
      expect(host.search()).toBe('');
      expect(host.filter()).toBe('all');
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
        host.search.set('vm-0');
        render();
        host.search.set('vm-01');
        render();
        vi.advanceTimersByTime(600);
        render();
        expect(said(), 'once, for the settled search').toBe('1 of 5 virtual machines.');
        host.search.set('');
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
  });

  describe('words', () => {
    it('speaks the app’s language when it is given; what is not given stays English', () => {
      TestBed.configureTestingModule({
        providers: [
          provideNaifDatagridText({
            selected: (n) => `${n} seçili`,
            clearSelection: 'Seçimi kaldır',
            select: (name) => `${name} seç`,
          }),
        ],
      });
      const { grid, rows, render, host } = setup((h) => h.selection.set(new Set(['vm-1', 'vm-2'])));
      render();
      const band = grid.querySelector<HTMLElement>('.naif-datagrid__band')!;
      expect(band.textContent?.replace(/\s+/g, ' ').trim()).toContain('2 seçili');
      expect(band.querySelector('.naif-datagrid__count-n')?.textContent, 'the count apart').toBe(
        '2',
      );
      expect(band.textContent).toContain('Seçimi kaldır');
      const box = rows()[0].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
      expect(box.getAttribute('aria-label')).toBe('VM-01 seç');
      expect(host.selection().size).toBe(2);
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
      host.search.set('zzz');
      render();
      expect(said()).toContain('“zzz” bulunamadı.');
      expect(button('Filtreyi temizle')).toBeTruthy();
    });
  });

  describe('selection', () => {
    it('names every row checkbox, and the band comes with a selection', () => {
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
      expect([...host.selection()]).toEqual(['vm-1', 'vm-3']);
      const band = grid.querySelector<HTMLElement>('.naif-datagrid__band')!;
      expect(band.textContent?.replace(/\s+/g, ' ')).toContain('2 selected');
      expect(band.querySelector('.naif-datagrid__count-n')?.textContent).toBe('2');
      expect(rows()[0].classList).toContain('naif-datagrid__row--selected');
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
      expect(host.selection().size).toBe(1);
      expect(grid.querySelector('.naif-datagrid__count-n')?.textContent).toBe('1');

      host.selection.set(new Set());
      host.rows.set([FIVE[0], { ...FIVE[1], id: 'vm-1' }, FIVE[2]]);
      render();
      boxes()[1].click();
      render();
      expect(
        boxes().map((b) => b.checked),
        'the repeat is a row of its own',
      ).toEqual([false, true, false]);
      expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
        /\[naif-datagrid\].*3 rows have no id.*\n.*\[naif-datagrid\].*vm-1/,
      );
      warn.mockRestore();
    });

    it('the header box selects the shown page and goes indeterminate for some', () => {
      const { grid, rows, render, host } = setup((h) => h.pageSize.set(2));
      const all = () => grid.querySelector<HTMLInputElement>('thead input[type="checkbox"]')!;
      expect(all().getAttribute('aria-label')).toBe('Select all virtual machines on this page');
      rows()[0].querySelector<HTMLInputElement>('input')!.click();
      render();
      expect(all().indeterminate).toBe(true);
      all().click();
      render();
      expect([...host.selection()].sort(), 'the page, not every row').toEqual(['vm-1', 'vm-2']);
      expect(all().checked).toBe(true);
      expect(all().indeterminate).toBe(false);
      all().click();
      render();
      expect(host.selection().size).toBe(0);
    });

    it('runs bulk actions on the selection; the unauthorised one stays, says why and does not run', () => {
      const { render, host, button } = setup((h) => h.selection.set(new Set(['vm-1', 'vm-4'])));
      button('Live migrate').click();
      button('Shut down').click();
      const remove = button('Remove');
      expect(remove.getAttribute('aria-disabled')).toBe('true');
      expect(remove.hasAttribute('disabled'), 'never the native attribute').toBe(false);
      remove.click();
      render();
      expect(host.bulk).toEqual([
        { id: 'migrate', ids: ['vm-1', 'vm-4'] },
        { id: 'shutdown', ids: ['vm-1', 'vm-4'] },
      ]);
      expect(button('Shut down').classList).toContain('naif-button--critical');
    });

    it('Clear selection clears it and gives the focus to the header box', () => {
      const { grid, render, host, button } = setup((h) => h.selection.set(new Set(['vm-1'])));
      const clear = button('Clear selection');
      clear.focus();
      clear.click();
      render();
      expect(host.selection().size).toBe(0);
      expect(grid.querySelector('.naif-datagrid__band')).toBeNull();
      expect(document.activeElement).toBe(grid.querySelector('thead input[type="checkbox"]'));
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
      const menu = rows()[0].querySelector<HTMLElement>('naif-menu')!;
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
      const menu = rows()[1].querySelector<HTMLElement>('naif-menu')!;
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
      const { rows, render } = setup((h) => h.activatable.set(true));
      render();
      rows()[0].focus();
      const event = new KeyboardEvent('keydown', {
        key: 'F10',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      rows()[0].dispatchEvent(event);
      render();
      expect(event.defaultPrevented).toBe(true);
      const menu = rows()[0].querySelector<HTMLElement>('naif-menu')!;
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
    it('on the server: shows the rows it is given and asks with one (query)', () => {
      const { names, render, host, th, grid } = setup((h) => {
        h.mode.set('server');
        h.pageSize.set(2);
        h.total.set(1284);
        h.rows.set([FIVE[4], FIVE[0]]);
      });
      expect(host.queries).toEqual([
        { sort: null, filter: 'all', search: '', page: 1, pageSize: 2 },
      ]);
      expect(names(), 'as given, not sorted or cut').toEqual(['VM-05', 'VM-01']);
      expect(grid.querySelector('.naif-datagrid__footer')?.textContent).toContain('of 1,284');
      th('Name').querySelector('button')!.click();
      render();
      expect(host.queries.at(-1)).toEqual({
        sort: { key: 'name', dir: 'asc' },
        filter: 'all',
        search: '',
        page: 1,
        pageSize: 2,
      });
      expect(names(), 'still as given').toEqual(['VM-05', 'VM-01']);
      render();
      expect(host.queries, 'one query per change').toHaveLength(2);
    });

    it('goes to the server by itself above 500 rows', () => {
      const many = Array.from({ length: 501 }, (_, i) => make(i + 1));
      const { host } = setup((h) => {
        h.rows.set(many.slice(0, 501));
        h.withActions.set(false);
        h.pageSize.set(10);
      });
      expect(host.queries).toHaveLength(1);
      const few = setup((h) => {
        h.rows.set(many.slice(0, 500));
        h.withActions.set(false);
        h.pageSize.set(10);
      });
      expect(few.host.queries, 'up to 500 the client does it').toHaveLength(0);
      // Two grids of 500 rows each: generous time for a busy machine.
    }, 20_000);

    it('auto: once on the server it stays there, though a filtered answer is small', () => {
      const page = (from: number) => Array.from({ length: 8 }, (_, i) => make(from + i));
      const { host, render } = setup((h) => {
        h.pageSize.set(8);
        h.total.set(2000);
        h.rows.set(page(1));
      });
      expect(host.queries).toHaveLength(1);
      host.filter.set('off');
      render();
      expect(host.queries.at(-1)?.filter).toBe('off');
      // The server answers: nine stopped machines.
      host.total.set(9);
      host.rows.set(page(1));
      render();
      host.filter.set('all');
      render();
      expect(host.queries.at(-1)?.filter, 'still asks the server').toBe('all');
      host.search.set('sql');
      render();
      expect(host.queries.at(-1)?.search).toBe('sql');
    });

    it('on the server: a last page that empties goes back one page and asks for it', () => {
      const { host, render } = setup((h) => {
        h.mode.set('server');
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

    it('auto: with nobody listening to (query), 600 rows stay on the client — and it says so (R-28)', () => {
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
        /\[naif-datagrid\] 600 rows.*nobody listens to \(query\)/,
      );
      warn.mockRestore();
    }, 20_000);

    it('on the server: a page asked before the total is known is asked as given', () => {
      const { host } = setup((h) => {
        h.mode.set('server');
        h.pageSize.set(8);
        h.page.set(3);
      });
      expect(host.queries.at(-1)?.page).toBe(3);
      expect(host.page()).toBe(3);
    });
  });

  describe('small findings (review §6)', () => {
    it('a filter that matches nothing says so while a refresh runs — never “Loading…”', () => {
      const { grid, render, host } = setup();
      host.search.set('zzz');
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
      host.sort.set({ key: 'state', dir: 'desc' });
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
      const { rows, render, host } = setup((h) => h.selection.set(new Set(['vm-3'])));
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
      const { grid, names, render, host } = setup((h) => h.sort.set({ key: 'cpu', dir: 'desc' }));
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
        h.sort.set({ key: 'cpu', dir: 'desc' });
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
      host.search.set('ubuntu');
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

    it('writes its density on itself, and the density button switches it', () => {
      const { grid, render, host, button } = setup((h) => h.density.set('compact'));
      expect(grid.getAttribute('data-naif-density')).toBe('compact');
      const toggle = button('Compact rows');
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      toggle.click();
      render();
      expect(host.density()).toBe('comfortable');
      expect(grid.getAttribute('data-naif-density')).toBe('comfortable');
      expect(toggle.getAttribute('aria-pressed')).toBe('false');
    });

    it('lists the columns the user may put away as checkable items, and hides them', () => {
      const { grid, headers, render, button } = setup();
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
    });

    it('holds the header over 20 rows', () => {
      const { grid, render, host } = setup();
      const scroll = grid.querySelector('.naif-datagrid__scroll')!;
      expect(scroll.classList).not.toContain('naif-datagrid__scroll--fixed');
      host.rows.set(Array.from({ length: 21 }, (_, i) => make(i + 1)));
      render();
      expect(scroll.classList).toContain('naif-datagrid__scroll--fixed');
    });

    it('cuts rows into groups under a row header spanning the table', () => {
      const { grid } = setup((h) =>
        h.groupBy.set((r) =>
          Number(r.id.slice(3)) < 3
            ? { key: 'today', label: 'Today', meta: '1 Dec 2026' }
            : { key: 'yesterday', label: 'Yesterday', meta: '30 Nov 2026' },
        ),
      );
      const bodies = grid.querySelectorAll('tbody');
      expect(bodies).toHaveLength(2);
      const head = bodies[0].querySelector<HTMLElement>('th[scope="rowgroup"]')!;
      expect(head.getAttribute('colspan'), 'check + 6 columns + actions').toBe('8');
      expect(head.querySelector('.naif-datagrid__group-label')?.textContent).toBe('Today');
      expect(head.textContent).toContain('1 Dec 2026');
      expect(bodies[1].querySelectorAll('tr.naif-datagrid__row')).toHaveLength(3);
    });

    it('aligns cells to the top for a ledger', () => {
      const { grid } = setup((h) => h.valign.set('top'));
      expect(grid.classList).toContain('naif-datagrid--top');
    });
  });

  describe('rows that take the focus (K-14)', () => {
    it('one tab stop; arrows move, Enter activates, Space selects', () => {
      const { rows, render, host } = setup((h) => h.activatable.set(true));
      render();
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
      expect([...host.selection()]).toEqual(['vm-5']);
      // Keys on a control in the row are the control's.
      key(rows()[4].querySelector('input')!, 'Enter');
      expect(host.activated).toHaveLength(1);
    });

    it('a live update that deletes the focused row gives the focus to the row in its place', () => {
      const { rows, render, host, names } = setup((h) => h.activatable.set(true));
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
});
