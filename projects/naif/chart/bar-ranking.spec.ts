import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifProblem } from '@akcelik/naif/empty-state';
import { NaifBarItem, NaifBarRanking } from './bar-ranking';
import { NaifChartState } from './chart-state';

const CSVS: NaifBarItem[] = [
  { name: 'DC1.CSV.Prd.T02.L001', value: 31 },
  { name: 'DC2.CSV.Prd.T01.L001', value: 61.4 },
  { name: 'DC2.CSV.Prd.Int.T01.L001', value: 0.4 },
  { name: 'DC2.CSV.Prd.T01.L003', value: 83.1 },
  { name: 'DC2.CSV.Prd.T02.L009', value: null },
];

@Component({
  imports: [NaifBarRanking, NaifChartState],
  template: `<naif-bar-ranking
    title="CSV utilization"
    context="all clusters"
    noun="volumes"
    [items]="items()"
    [limit]="limit()"
    [limitStatus]="status()"
    [stale]="stale()"
    [asOf]="asOf"
    [loading]="loading()"
    [(active)]="active"
    [(table)]="table"
  >
    @if (state()) {
      <p naifChartState class="projected">No access</p>
    }
  </naif-bar-ranking>`,
})
class Host {
  items = signal<NaifBarItem[]>(CSVS);
  limit = signal<number | null>(80);
  status = signal<'warning' | 'critical'>('warning');
  stale = signal(false);
  asOf: Date | null = new Date(Date.UTC(2026, 11, 2, 11, 46));
  loading = signal(false);
  state = signal(false);
  active = signal<string | null>(null);
  table = signal(false);
}

/** A ranking whose read fails, heard or not (K-73). */
@Component({
  imports: [NaifBarRanking],
  template: `@if (heard()) {
      <naif-bar-ranking
        title="CSV"
        [items]="items()"
        [problem]="problem"
        (retry)="retried = retried + 1"
      />
    } @else {
      <naif-bar-ranking title="CSV" [items]="items()" [problem]="problem" />
    }`,
})
class Failing {
  heard = signal(false);
  items = signal<NaifBarItem[]>([]);
  problem: NaifProblem = { kind: 'error', source: 'HV-DC2-N05', errorKind: 'WinRM timeout' };
  retried = 0;
}

function setup(init: (h: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  init(fixture.componentInstance);
  const render = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  render();
  const el = fixture.nativeElement as HTMLElement;
  const words = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const rows = () => [...el.querySelectorAll<HTMLElement>('.naif-bar-ranking__row')];
  const figure = () => el.querySelector<HTMLElement>('.naif-bar-ranking__rows')!;
  const key = (k: string) => {
    figure().dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    render();
  };
  const live = () => words(el.querySelector('.naif-bar-ranking__figure > .naif-chart__sr'));
  return { host: fixture.componentInstance, el, render, words, rows, figure, key, live };
}

describe('NaifBarRanking', () => {
  it('stale with no time still says "Stale", in the band and in the summary', () => {
    const { el, words, figure } = setup((h) => {
      h.stale.set(true);
      h.asOf = null;
    });
    expect(words(el.querySelector('.naif-chart__aside naif-badge'))).toContain('Stale');
    expect(figure().getAttribute('aria-label')).toContain('Data is stale.');
  });

  it('a value that is not a number goes last and does not scramble the rest', () => {
    const { rows, words, figure } = setup((h) =>
      h.items.set([
        { name: 'A', value: 10 },
        { name: 'B', value: undefined as unknown as number },
        { name: 'C', value: 50 },
        { name: 'D', value: Number.NaN },
        { name: 'E', value: 90 },
        { name: 'F', value: 30 },
      ]),
    );
    expect(rows().map((r) => words(r.querySelector('.naif-bar-ranking__name')))).toEqual([
      'E',
      'C',
      'F',
      'A',
      'B',
      'D',
    ]);
    expect(figure().getAttribute('aria-label')).toContain('Highest E at 90');
  });

  it('draws HTML rows — name, bar, value — highest first, no value last', () => {
    const { rows, words, el } = setup();
    expect(el.querySelector('svg'), 'not SVG').toBeNull();
    expect(rows().map((r) => words(r.querySelector('.naif-bar-ranking__name')))).toEqual([
      'DC2.CSV.Prd.T01.L003',
      'DC2.CSV.Prd.T01.L001',
      'DC1.CSV.Prd.T02.L001',
      'DC2.CSV.Prd.Int.T01.L001',
      'DC2.CSV.Prd.T02.L009',
    ]);
    expect(rows().map((r) => words(r.querySelector('.naif-bar-ranking__value')))).toEqual([
      '83.1%',
      '61.4%',
      '31%',
      '0.4%',
      '—',
    ]);
    const unit = rows()[0].querySelector('.naif-bar-ranking__value .naif-chart__unit')!;
    expect(unit.textContent, 'the unit apart').toBe('%');
  });

  it('sizes each bar to its value; a value above zero is never thinner than 2 px', () => {
    const { rows } = setup();
    const fill = (i: number) => rows()[i].querySelector<HTMLElement>('.naif-bar-ranking__fill')!;
    expect(fill(0).style.width).toBe('83.1%');
    expect(fill(3).style.width).toBe('0.4%');
    expect(fill(3).classList, 'the 2 px floor').toContain('naif-bar-ranking__fill--some');
    expect(fill(4).classList).not.toContain('naif-bar-ranking__fill--some');
  });

  it('colours only a bar past the limit, and its value — the limit line through every row', () => {
    const { rows, host, render, el, words } = setup();
    const over = rows().map((r) =>
      r
        .querySelector('.naif-bar-ranking__fill')!
        .classList.contains('naif-bar-ranking__fill--warning'),
    );
    expect(over).toEqual([true, false, false, false, false]);
    expect(rows()[0].querySelector('.naif-bar-ranking__value')!.classList).toContain(
      'naif-bar-ranking__value--warning',
    );
    const limits = [...el.querySelectorAll<HTMLElement>('.naif-bar-ranking__limit')];
    expect(limits.length, 'a stretch in every row').toBe(5);
    expect(limits.every((l) => l.style.getPropertyValue('inset-inline-start') === '80%')).toBe(
      true,
    );
    expect(words(el.querySelector('.naif-chart__band [naifchartband]'))).toBe('limit 80%');
    host.status.set('critical');
    render();
    expect(rows()[0].querySelector('.naif-bar-ranking__fill')!.classList).toContain(
      'naif-bar-ranking__fill--critical',
    );
  });

  it('is an image named by its summary, focusable', () => {
    const { figure } = setup();
    expect(figure().getAttribute('role')).toBe('img');
    expect(figure().getAttribute('tabindex')).toBe('0');
    const label = figure().getAttribute('aria-label')!;
    expect(label).toContain('CSV utilization, all clusters: 5 volumes.');
    expect(label).toContain('Highest DC2.CSV.Prd.T01.L003 at 83.1%.');
    expect(label).toContain('1 above the 80% limit.');
  });

  it('reads the rows with the keyboard, each said with its place', () => {
    const { key, host, live, rows } = setup();
    key('ArrowDown');
    expect(host.active()).toBe('DC2.CSV.Prd.T01.L003');
    expect(live()).toBe('DC2.CSV.Prd.T01.L003: 83.1% above the limit, 1 of 5.');
    expect(rows()[0].classList).toContain('naif-bar-ranking__row--active');
    key('ArrowRight');
    expect(live()).toBe('DC2.CSV.Prd.T01.L001: 61.4%, 2 of 5.');
    key('End');
    expect(live()).toBe('DC2.CSV.Prd.T02.L009: no data, 5 of 5.');
    key('ArrowUp');
    expect(host.active()).toBe('DC2.CSV.Prd.Int.T01.L001');
    key('Home');
    expect(host.active()).toBe('DC2.CSV.Prd.T01.L003');
    key('Escape');
    expect(host.active()).toBeNull();
  });

  it('draws stale values as dashed outlines in grey, never as a breach; the band says "as of"', () => {
    const { rows, el, words } = setup((h) => h.stale.set(true));
    const fill = rows()[0].querySelector('.naif-bar-ranking__fill')!;
    expect(fill.classList).toContain('naif-bar-ranking__fill--stale');
    expect(fill.classList).not.toContain('naif-bar-ranking__fill--warning');
    expect(rows()[0].querySelector('.naif-bar-ranking__value')!.classList).toContain(
      'naif-bar-ranking__value--stale',
    );
    expect(words(el.querySelector('naif-badge'))).toContain('Stale · as of');
  });

  it('opens the ranking as a datagrid in place', () => {
    const { el, words, host, render } = setup();
    el.querySelector<HTMLButtonElement>('.naif-chart__view')!.click();
    render();
    expect(host.table()).toBe(true);
    const body = [...el.querySelectorAll('naif-datagrid tbody tr')].map((tr) =>
      [...tr.children].map((c) => words(c)).join(' | '),
    );
    expect(body[0]).toBe('DC2.CSV.Prd.T01.L003 | 83.1%above the limit');
    expect(
      words(el.querySelector('naif-datagrid tbody tr .naif-datagrid__sub')),
      'a breach in words too, on its own line',
    ).toBe('above the limit');
    expect(body[1]).toBe('DC2.CSV.Prd.T01.L001 | 61.4%');
    expect(el.querySelector('.naif-bar-ranking__rows')).toBeNull();
  });

  it('says "No data in this range." when empty, and stands a projected state there', () => {
    const empty = setup((h) => h.items.set([]));
    expect(empty.words(empty.el.querySelector('.naif-bar-ranking__instead'))).toBe(
      'No data in this range.',
    );
    expect(empty.el.querySelector('[role="img"]')).toBeNull();
    const state = setup((h) => h.state.set(true));
    expect(state.el.querySelector('.naif-bar-ranking__instead .projected')).not.toBeNull();
    expect(state.el.querySelector('[role="img"]')).toBeNull();
  });

  it('offers Retry, in its place or the band, only to a page that listens (K-73)', () => {
    const fixture = TestBed.createComponent(Failing);
    const host = fixture.componentInstance;
    const render = () => {
      fixture.detectChanges();
      TestBed.tick();
    };
    render();
    const el = fixture.nativeElement as HTMLElement;
    const retries = () =>
      [...el.querySelectorAll<HTMLButtonElement>('button')].filter((b) =>
        b.textContent?.trim().startsWith('Retry'),
      );
    expect(retries(), 'nobody listens').toHaveLength(0);
    host.items.set(CSVS);
    render();
    expect(retries(), 'nor in the band').toHaveLength(0);
    host.heard.set(true);
    render();
    expect(retries()).toHaveLength(1);
    retries()[0].click();
    expect(host.retried).toBe(1);
  });
});
