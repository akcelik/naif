import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifLedger } from './ledger';
import {
  NAIF_LEDGER_TEXT_EN,
  NaifLedgerColumn,
  NaifLedgerEntry,
  NaifLedgerText,
  naifDuration,
  naifLedgerDays,
  provideNaifLedgerText,
} from './ledger-model';

/** Local times in December 2026 (or November, for days past), so the test reads the same in every time zone. */
const at = (day: number, h: number, m: number, s = 0) => new Date(2026, 11, day, h, m, s);
const nov = (day: number, h: number, m: number, s = 0) => new Date(2026, 10, day, h, m, s);
const NOW = at(1, 12, 0);

const HISTORY: NaifLedgerEntry[] = [
  {
    id: 'backup',
    at: nov(30, 23, 0),
    event: 'Scheduled backup',
    object: 'DC2.TnD.CL.01',
    initiator: 'scheduler',
    state: 'done',
    duration: 3_960_000,
  },
  {
    id: 'rescan',
    at: at(1, 11, 46, 2),
    event: 'Storage rescan',
    object: 'DC2.TnD.VG.01',
    initiator: 'svc-orchestrator',
    state: 'done',
    duration: 4100,
  },
  {
    id: 'remediation',
    at: at(1, 10, 58, 20),
    event: 'Integration services remediation',
    object: 'BATCH-NGT-07',
    initiator: 'policy-engine',
    state: 'failed',
    detail: 'Guest is powered off — remediation needs a running VM.',
    duration: 800,
  },
  {
    id: 'migration',
    at: at(1, 11, 57, 46),
    event: 'Live migration',
    object: 'SQL-PRD-01 → HV-DC2-N01',
    initiator: 'ops-compute',
    state: 'running',
    progress: 64,
    duration: 134_000,
  },
  {
    id: 'maintenance',
    at: nov(29, 18, 44, 31),
    event: 'Host maintenance mode',
    object: 'HV-DC2-N04',
    initiator: 'ops-compute',
    state: 'cancelled',
  },
];

@Component({
  imports: [NaifLedger],
  template: `<naif-ledger
    ariaLabel="Activity history"
    [entries]="entries()"
    [columns]="columns()"
    [days]="days()"
    [now]="now"
    [empty]="empty()"
    [words]="words()"
  />`,
})
class Host {
  readonly entries = signal<readonly NaifLedgerEntry[]>(HISTORY);
  readonly columns = signal<readonly NaifLedgerColumn[]>([
    'at',
    'event',
    'object',
    'initiator',
    'result',
    'duration',
  ]);
  readonly days = signal(true);
  readonly empty = signal('');
  readonly words = signal<{
    lang?: string;
    columns?: Partial<NaifLedgerText['columns']>;
    states?: Partial<NaifLedgerText['states']>;
  } | null>(null);
  readonly now = NOW;
}

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

function setup() {
  const fixture = TestBed.createComponent(Host);
  const settle = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  settle();
  const el = fixture.nativeElement as HTMLElement;
  const ledger = () => el.querySelector<HTMLElement>('naif-ledger')!;
  const heads = () =>
    Array.from(el.querySelectorAll('thead th[scope="col"]')).map((th) => text(th));
  const rows = () => Array.from(el.querySelectorAll<HTMLTableRowElement>('tbody tr[data-naif-id]'));
  const row = (id: string) => el.querySelector<HTMLTableRowElement>(`tr[data-naif-id="${id}"]`)!;
  const cells = (tr: Element) => Array.from(tr.children) as HTMLElement[];
  return { fixture, settle, el, ledger, heads, rows, row, cells };
}

describe('NaifLedger', () => {
  it('is a real table on the datagrid: compact, aligned to the top, in its words’ language', () => {
    const { el, ledger, heads } = setup();
    const table = el.querySelector('table')!;
    expect(table.getAttribute('aria-label')).toBe('Activity history');
    expect(heads()).toEqual(['Time', 'Event', 'Object', 'Initiator', 'Result', 'Duration']);
    const grid = el.querySelector('naif-datagrid')!;
    expect(grid.getAttribute('data-naif-density'), 'compact by definition').toBe('compact');
    expect(grid.classList, 'vertical-align: top').toContain('naif-datagrid--top');
    expect(ledger().getAttribute('lang'), 'the LABELs uppercase in the words’ language').toBe('en');
    expect(el.querySelector('.naif-datagrid__toolbar'), 'no toolbar').toBeNull();
    expect(el.querySelector('.naif-datagrid__footer'), 'no footer').toBeNull();
  });

  it('framed by default; flush in another sheet; named by a heading with ariaLabelledby', () => {
    @Component({
      imports: [NaifLedger],
      template: `<h3 id="tasks-h">All tasks</h3>
        <naif-ledger flush ariaLabelledby="tasks-h" [entries]="[]" />`,
    })
    class Flush {}
    const fixture = TestBed.createComponent(Flush);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('naif-datagrid')!.classList).toContain('naif-datagrid--frameless');
    expect(el.querySelector('table')!.getAttribute('aria-labelledby')).toBe('tasks-h');
    const { el: framed } = setup();
    expect(framed.querySelector('naif-datagrid')!.classList).not.toContain(
      'naif-datagrid--frameless',
    );
  });

  it('says its order: the time column is newest first (aria-sort, §6)', () => {
    const { el } = setup();
    const time = [...el.querySelectorAll('thead th[scope="col"]')].find((th) =>
      /time/i.test(th.textContent ?? ''),
    )!;
    expect(time.getAttribute('aria-sort')).toBe('descending');
  });

  it('reads down from now, cut into days in the user’s time zone', () => {
    const { el, rows } = setup();
    expect(rows().map((r) => r.getAttribute('data-naif-id'))).toEqual([
      'migration',
      'rescan',
      'remediation',
      'backup',
      'maintenance',
    ]);
    const days = Array.from(el.querySelectorAll('th[scope="rowgroup"]'));
    expect(days.map((d) => text(d))).toEqual([
      'Today Dec 1, 2026',
      'Yesterday Nov 30, 2026',
      'Sunday Nov 29, 2026',
    ]);
    expect(days[0].getAttribute('colspan'), 'the day row spans the table').toBe('6');
    const label = days[0].querySelector('.naif-ledger__day')!;
    expect(label.getAttribute('lang'), 'the day word is in the locale’s language').toBe('en-US');
    expect(text(days[0].querySelector('.naif-ledger__date'))).toBe('Dec 1, 2026');
    // Each day is its own row group under its header.
    const bodies = Array.from(el.querySelectorAll('tbody'));
    expect(bodies.map((b) => b.querySelectorAll('tr[data-naif-id]').length)).toEqual([3, 1, 1]);
  });

  it('writes the time HH:mm:ss in mono, its UTC instant in the tooltip', () => {
    const { row, cells } = setup();
    const time = cells(row('rescan'))[0];
    expect(time.tagName, 'the first column heads the row').toBe('TH');
    expect(time.classList).toContain('naif-datagrid__mono');
    expect(time.classList, 'the time is quieter').toContain('naif-datagrid__tone--muted');
    const t = time.querySelector('time')!;
    expect(text(t)).toBe('11:46:02');
    expect(t.getAttribute('datetime')).toBe(at(1, 11, 46, 2).toISOString().replace('.000', ''));
    expect(t.hasAttribute('title'), 'no native title (K-13)').toBe(false);
    const [, , object, initiator] = cells(row('rescan'));
    expect(object.classList).toContain('naif-datagrid__mono');
    expect(initiator.classList).toContain('naif-datagrid__mono');
    expect(initiator.classList).toContain('naif-datagrid__tone--muted');
    expect(text(object)).toBe('DC2.TnD.VG.01');
  });

  it('says why a failed operation failed, on a second line of its event', () => {
    const { row, cells } = setup();
    const [, event, , , result] = cells(row('remediation'));
    expect(event.classList, 'the reason may wrap').toContain('naif-datagrid__wrap');
    expect(text(event.querySelector('.naif-ledger__event'))).toBe(
      'Integration services remediation',
    );
    const why = event.querySelector('.naif-ledger__detail')!;
    expect(why.classList, 'status-critical').toContain('naif-ledger__detail--failed');
    expect(text(why)).toBe('Guest is powered off — remediation needs a running VM.');
    expect(result.querySelector('naif-badge')?.classList).toContain('naif-badge--critical');
    expect(text(result)).toBe('Failed');
  });

  it('shows a running operation as a 56px accent meter and "Running · 64%"', () => {
    const { row, cells, fixture, settle } = setup();
    const result = cells(row('migration'))[4];
    expect(result.classList, 'the words in the accent, 500').toContain(
      'naif-datagrid__tone--accent',
    );
    const meter = result.querySelector('naif-meter')!;
    expect(meter.classList).toContain('naif-ledger__meter');
    expect(meter.getAttribute('aria-valuenow')).toBe('64');
    expect(meter.getAttribute('aria-hidden'), 'the words say it').toBe('true');
    expect(text(result)).toBe('Running · 64%');
    expect(result.querySelector('naif-badge'), 'no dot: the line is the mark').toBeNull();

    // A share not known: the line drifts — the loading line, hidden from AT.
    fixture.componentInstance.entries.update((list) =>
      list.map((e) => (e.id === 'migration' ? { ...e, progress: undefined } : e)),
    );
    settle();
    const again = cells(row('migration'))[4];
    expect(again.querySelector('naif-meter')).toBeNull();
    const track = again.querySelector('.naif-ledger__track')!;
    expect(track.getAttribute('aria-hidden')).toBe('true');
    expect(track.querySelector('naif-loading-line')?.hasAttribute('hidden')).toBe(false);
    expect(text(again)).toBe('Running');
  });

  it('says an ending as a status, and a duration with its units apart', () => {
    const { row, cells } = setup();
    const rescan = cells(row('rescan'));
    expect(rescan[4].querySelector('.naif-badge--success')).toBeTruthy();
    expect(text(rescan[4])).toBe('Succeeded');
    expect(text(rescan[5])).toBe('4.1 s');
    expect(rescan[5].classList, 'numbers to the right').toContain('naif-datagrid__end');
    const units = Array.from(cells(row('migration'))[5].querySelectorAll('.naif-ledger__unit'));
    expect(
      units.map((u) => text(u)),
      'each unit in its own span',
    ).toEqual(['m', 's']);
    expect(text(cells(row('migration'))[5])).toBe('2 m 14 s');
    expect(text(cells(row('backup'))[5])).toBe('1 h 06 m');
    const cancelled = cells(row('maintenance'));
    expect(cancelled[4].querySelector('.naif-badge--off'), 'a ring: closed').toBeTruthy();
    expect(text(cancelled[4])).toBe('Cancelled');
    expect(text(cancelled[5]), 'no duration: a quiet dash').toBe('—');
  });

  it('chooses and orders its columns; the order stays by time with the time put away', () => {
    const { fixture, settle, heads, rows, el } = setup();
    fixture.componentInstance.columns.set(['event', 'object', 'result']);
    fixture.componentInstance.days.set(false);
    settle();
    expect(heads()).toEqual(['Event', 'Object', 'Result']);
    expect(el.querySelector('th[scope="rowgroup"]'), 'no day rows').toBeNull();
    expect(rows().map((r) => r.getAttribute('data-naif-id'))).toEqual([
      'migration',
      'rescan',
      'remediation',
      'backup',
      'maintenance',
    ]);
    expect(rows()[0].children[0].tagName, 'the event heads the row').toBe('TH');
  });

  it('keeps a row in place when its entry changes', () => {
    const { fixture, settle, row, cells } = setup();
    const before = row('migration');
    fixture.componentInstance.entries.update((list) =>
      list.map((e) => (e.id === 'migration' ? { ...e, progress: 71, duration: 149_000 } : e)),
    );
    settle();
    expect(row('migration'), 'the same row element').toBe(before);
    expect(text(cells(before)[4])).toBe('Running · 71%');
    expect(text(cells(before)[5])).toBe('2 m 29 s');
  });

  it('says the new state of an entry changed in place', () => {
    const own = HISTORY.map((e) => ({ ...e }));
    const { fixture, settle, row, cells } = setup();
    fixture.componentInstance.entries.set(own);
    settle();
    const migration = own.find((e) => e.id === 'migration')!;
    migration.state = 'done';
    migration.progress = undefined;
    fixture.componentInstance.entries.set([...own]);
    settle();
    expect(text(cells(row('migration'))[4])).not.toContain('Running');
  });

  it('keeps its header and says its own words when there is nothing', () => {
    const { fixture, settle, el, heads } = setup();
    fixture.componentInstance.entries.set([]);
    fixture.componentInstance.empty.set('No activity in the last 30 days.');
    settle();
    expect(heads().length, 'the header stays (§19)').toBe(6);
    expect(text(el.querySelector('.naif-ledger__empty'))).toBe('No activity in the last 30 days.');
  });

  it('speaks the app’s language when it is given', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifLedgerText({
          lang: 'tr',
          columns: { ...NAIF_LEDGER_TEXT_EN.columns, at: 'Saat', event: 'Olay' },
          states: { ...NAIF_LEDGER_TEXT_EN.states, done: 'Başarılı' },
          units: { ...NAIF_LEDGER_TEXT_EN.units, s: 'sn' },
        }),
      ],
    });
    const { ledger, heads, row, cells } = setup();
    expect(ledger().getAttribute('lang')).toBe('tr');
    expect(heads().slice(0, 3), 'what is not given stays English').toEqual([
      'Saat',
      'Olay',
      'Object',
    ]);
    expect(text(cells(row('rescan'))[4])).toBe('Başarılı');
    expect(text(cells(row('rescan'))[5])).toBe('4.1 sn');
  });

  it('takes words of its own over the provided ones, and gives them back', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifLedgerText({ lang: 'tr', units: { ...NAIF_LEDGER_TEXT_EN.units, s: 'sn' } }),
      ],
    });
    const { fixture, settle, ledger, heads, row, cells } = setup();
    fixture.componentInstance.words.set({
      lang: 'de',
      columns: { event: 'Aufgabe' },
      states: { done: 'Erledigt' },
    });
    settle();
    expect(ledger().getAttribute('lang')).toBe('de');
    expect(heads().slice(0, 3)).toEqual(['Time', 'Aufgabe', 'Object']);
    expect(text(cells(row('rescan'))[4]), 'a row already drawn says the new word').toBe('Erledigt');
    expect(text(cells(row('rescan'))[5]), 'what is not given stays the provided').toBe('4.1 sn');
    fixture.componentInstance.words.set(null);
    settle();
    expect(ledger().getAttribute('lang')).toBe('tr');
    expect(heads()[1]).toBe('Event');
    expect(text(cells(row('rescan'))[4])).toBe('Succeeded');
  });
});

describe('naifLedgerDays', () => {
  it('names today, yesterday, then the weekday, with the date', () => {
    const day = naifLedgerDays({ locale: 'en-GB', now: NOW });
    expect(day(at(1, 0, 0, 1))).toEqual({
      key: '2026-12-01',
      title: 'Today',
      description: '1 Dec 2026',
    });
    expect(day(at(1, 23, 59)).key).toBe('2026-12-01');
    expect(day(nov(30, 23, 59))).toEqual({
      key: '2026-11-30',
      title: 'Yesterday',
      description: '30 Nov 2026',
    });
    expect(day(nov(25, 9, 0)).title).toBe('Wednesday');
  });

  it('speaks the locale, capitalised in its own language', () => {
    const day = naifLedgerDays({ locale: 'tr', now: NOW });
    expect(day(at(1, 9, 0)).title).toBe('Bugün');
    expect(day(nov(30, 9, 0)).title).toBe('Dün');
    expect(day(nov(27, 9, 0)).title).toBe('Cuma');
  });
});

describe('naifDuration', () => {
  const say = (ms: number) =>
    naifDuration(ms, 'en')
      .map((p) => `${p.value} ${p.unit}`)
      .join(' ');

  it('writes seconds with a tenth, then whole, then two units with the second padded', () => {
    expect(say(800)).toBe('0.8 s');
    expect(say(4100)).toBe('4.1 s');
    expect(say(9960), 'rounds into whole seconds').toBe('10 s');
    expect(say(42_000)).toBe('42 s');
    expect(say(59_600), 'a minute, not "60 s"').toBe('1 m 00 s');
    expect(say(134_000)).toBe('2 m 14 s');
    expect(say(400_000)).toBe('6 m 40 s');
    expect(say(3_960_000)).toBe('1 h 06 m');
    expect(say(183_600_000)).toBe('2 d 03 h');
  });

  it('formats its numbers in the locale and says nothing for nonsense', () => {
    expect(naifDuration(4100, 'de')[0].value).toBe('4,1');
    expect(naifDuration(-1)).toEqual([]);
    expect(naifDuration(Number.NaN)).toEqual([]);
  });
});
