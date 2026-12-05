import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifToastService } from '@akcelik/naif/toast';
import { NaifAlarmSummary, NaifTaskbar } from './taskbar';
import { NaifTasks } from './tasks';
import { provideNaifShellText } from './text';

@Component({
  imports: [NaifTaskbar],
  template: `@if (shown()) {
    <footer naif-taskbar [alarms]="alarms()"></footer>
  }`,
})
class Host {
  readonly shown = signal(true);
  readonly alarms = signal<NaifAlarmSummary | null>({ critical: 1, warning: 2 });
}

const active = () => document.activeElement as HTMLElement;
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

function setup() {
  const fixture = TestBed.createComponent(Host);
  const tasks = TestBed.inject(NaifTasks);
  const settle = () => {
    fixture.detectChanges();
    TestBed.tick();
  };
  settle();
  // The panel's ledger is a deferred block: it arrives once the panel opens.
  const arrive = async () => {
    settle();
    await fixture.whenStable();
    settle();
  };
  const el = fixture.nativeElement as HTMLElement;
  const bar = () => el.querySelector<HTMLElement>('footer')!;
  const toggle = () => bar().querySelector<HTMLButtonElement>('button[aria-controls]')!;
  const panel = () => bar().querySelector<HTMLElement>('.naif-taskbar__panel')!;
  const jobs = () => Array.from(bar().querySelectorAll('.naif-taskbar__job'));
  return { fixture, tasks, settle, arrive, el, bar, toggle, panel, jobs };
}

describe('NaifTaskbar', () => {
  it('is a footer named Tasks, with the alarm summary on its right', () => {
    const { bar, fixture, settle } = setup();
    expect(bar().getAttribute('aria-label')).toBe('Tasks');
    const alarms = bar().querySelector('.naif-taskbar__alarms')!;
    const said = () =>
      Array.from(bar().querySelectorAll('.naif-taskbar__alarms > *')).map((e) => text(e));
    expect(said()).toEqual(['Alarms', '1 critical', '2 watch']);
    expect(alarms.querySelector('.naif-badge--critical'), 'the state in its words').toBeTruthy();
    expect(alarms.querySelector('.naif-badge--warning')).toBeTruthy();
    fixture.componentInstance.alarms.set({ critical: 0, warning: 0 });
    settle();
    expect(said()).toEqual(['Alarms', 'None']);
  });

  it('shows three jobs at most, running first, each with its line or its ending', () => {
    const { tasks, settle, jobs, bar } = setup();
    expect(text(bar().querySelector('.naif-taskbar__none'))).toBe('No tasks running');
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01' }).finish('1 m 12 s');
    tasks.add({ name: 'Remediation', object: 'BATCH-NGT-07' }).fail('guest is powered off');
    tasks.add({ name: 'Storage rescan', object: 'DC1.Prd.VG.02' });
    tasks.add({ name: 'Live migration', object: 'SQL-PRD-01 → HV-DC2-N01', progress: 64 });
    settle();
    const shown = jobs();
    expect(shown.length).toBe(3);
    expect(shown.map((j) => text(j.querySelector('naif-badge')))).toEqual([
      'Live migration',
      'Storage rescan',
      'Remediation',
    ]);
    expect(text(shown[0].querySelector('.naif-taskbar__object'))).toBe('SQL-PRD-01 → HV-DC2-N01');
    expect(text(shown[0].querySelector('.naif-taskbar__pct'))).toBe('64%');
    const fill = shown[0].querySelector<HTMLElement>('.naif-taskbar__fill')!;
    expect(fill.style.width).toBe('64%');
    expect(shown[0].querySelector('.naif-taskbar__track')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(
      shown[1].querySelector('.naif-taskbar__fill')?.classList,
      'an unknown share drifts',
    ).toContain('naif-taskbar__fill--drift');
    expect(text(shown[2].querySelector('.naif-taskbar__word'))).toBe('Failed');
    expect(shown[2].querySelector('.naif-badge--critical')).toBeTruthy();
    expect(text(bar().querySelector('.naif-taskbar__count')), 'the narrow counter').toBe(
      '2 running · 1 failed',
    );
  });

  it('announces only an ending, politely, never a percentage', () => {
    const { tasks, settle, bar } = setup();
    const live = bar().querySelector('[aria-live]')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    const job = tasks.add({ name: 'Live migration', object: 'SQL-PRD-01', progress: 10 });
    settle();
    job.update({ progress: 64 });
    settle();
    expect(text(live), 'no percentage').toBe('');
    job.finish();
    settle();
    expect(text(live)).toBe('Live migration completed: SQL-PRD-01');
  });

  it('opens the task panel above it; Esc closes it and gives focus back', async () => {
    const { tasks, settle, arrive, toggle, panel } = setup();
    tasks.add({ name: 'Remediation', object: 'BATCH-NGT-07' }).fail('guest is powered off');
    settle();
    expect(panel().hidden).toBe(true);
    expect(
      panel().querySelector('naif-ledger'),
      'the ledger is loaded and drawn only once the panel opens (K-29)',
    ).toBeNull();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().getAttribute('aria-controls')).toBe(panel().id);
    expect(toggle().getAttribute('aria-label')).toBe('Show all tasks');
    toggle().click();
    await arrive();
    expect(panel().hidden).toBe(false);
    expect(panel().classList, 'a layer: sheet and mat').toContain('naif-layer');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().getAttribute('aria-label')).toBe('Hide all tasks');
    // The list is a small ledger on the datagrid: compact, frameless in its layer.
    const grid = panel().querySelector('naif-datagrid')!;
    expect(grid.getAttribute('data-naif-density')).toBe('compact');
    expect(grid.classList, 'the layer is its sheet').toContain('naif-datagrid--frameless');
    expect(grid.classList, 'aligned to the top').toContain('naif-datagrid--top');
    expect(
      grid.querySelector('.naif-datagrid__scroll')?.classList,
      'the head held while the rows scroll',
    ).toContain('naif-datagrid__scroll--fixed');
    expect(grid.querySelector('table')?.getAttribute('aria-labelledby')).toBe(panel().id + '-h');
    const heads = Array.from(panel().querySelectorAll('th[scope="col"]')).map((th) => text(th));
    expect(heads).toEqual(['Task', 'Object', 'Status', 'Started']);
    const rows = panel().querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    const [task, object, status, started] = Array.from(rows[0].children);
    expect(text(task.querySelector('.naif-ledger__event'))).toBe('Remediation');
    expect(text(object)).toBe('BATCH-NGT-07');
    expect(text(status.querySelector('naif-badge'))).toBe('Failed');
    expect(status.querySelector('.naif-badge--critical')).toBeTruthy();
    const why = task.querySelector('.naif-ledger__detail')!;
    expect(why.classList, 'why it failed, under the task').toContain('naif-ledger__detail--failed');
    expect(text(why)).toBe('guest is powered off');
    const time = started.querySelector('time')!;
    expect(time.getAttribute('datetime'), 'the UTC instant').toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
    expect(text(time)).toMatch(/^\d\d:\d\d:\d\d$/);
    const list = panel().querySelector<HTMLElement>('.naif-taskbar__list')!;
    list.focus();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    list.dispatchEvent(esc);
    settle();
    expect(esc.defaultPrevented).toBe(true);
    expect(tasks.panelOpen()).toBe(false);
    expect(active()).toBe(toggle());
  });

  it('moves focus into the list when asked (the toasts’ "+N more", the top bar)', async () => {
    const { tasks, settle, arrive, panel } = setup();
    tasks.showPanel(true);
    settle();
    const list = panel().querySelector('.naif-taskbar__list');
    expect(active(), 'the list’s region, even before the ledger arrives').toBe(list);
    expect(active().getAttribute('aria-labelledby')).toBe(panel().id + '-h');
    await arrive();
    expect(active(), 'its arrival leaves the focus where it is').toBe(list);
    expect(
      panel().querySelectorAll('th[scope="col"]').length,
      'the head stays over an empty list (§19)',
    ).toBe(4);
    expect(text(panel().querySelector('.naif-ledger__empty'))).toBe('No tasks yet.');
  });

  it('shows a running task in the panel with its line, newest first, in place as it moves', async () => {
    const { tasks, settle, arrive, panel } = setup();
    const ago = (min: number) => new Date(Date.now() - min * 60_000);
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01', started: ago(9) }).finish('1 m 12 s');
    const rescan = tasks.add({ name: 'Storage rescan', object: 'DC1.Prd.VG.02', started: ago(1) });
    const migration = tasks.add({
      name: 'Live migration',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 64,
      started: ago(2),
    });
    tasks.showPanel();
    await arrive();
    const rows = () => Array.from(panel().querySelectorAll('tbody tr'));
    expect(
      rows().map((r) => text(r.querySelector('.naif-ledger__event'))),
      'by the time they started',
    ).toEqual(['Storage rescan', 'Live migration', 'Checkpoint']);
    const status = (r: Element) => r.children[2];
    const moving = rows()[1];
    expect(text(status(moving))).toBe('Running · 64%');
    expect(status(moving).querySelector('naif-meter')?.getAttribute('aria-valuenow')).toBe('64');
    expect(
      status(rows()[0]).querySelector('.naif-ledger__track naif-loading-line'),
      'an unknown share drifts',
    ).toBeTruthy();
    expect(text(rows()[2].querySelector('.naif-ledger__detail')), 'the result in a few words').toBe(
      '1 m 12 s',
    );
    migration.update({ progress: 71 });
    settle();
    expect(rows()[1], 'the same row, its words changed in place').toBe(moving);
    expect(text(status(moving))).toBe('Running · 71%');
    rescan.finish();
    settle();
    expect(text(status(rows()[0]))).toBe('Completed');
  });

  it('leads the toasts’ "+N more" row to its panel while it exists', () => {
    const { fixture, tasks, settle } = setup();
    const toasts = TestBed.inject(NaifToastService);
    const overflow = toasts.settings().overflow;
    expect(overflow, 'given on arrival').toBeTypeOf('function');
    overflow!();
    settle();
    expect(tasks.panelOpen()).toBe(true);
    fixture.componentInstance.shown.set(false);
    settle();
    expect(toasts.settings().overflow, 'taken back when it goes').toBeUndefined();
  });

  it('takes the link back when its list gets the newest work', () => {
    const { tasks } = setup();
    const toasts = TestBed.inject(NaifToastService);
    const mine = toasts.settings().overflow;
    toasts.configure({ overflow: () => undefined });
    tasks.add({ name: 'Storage rescan' });
    TestBed.tick();
    expect(toasts.settings().overflow).toBe(mine);
  });

  it('speaks the app’s language when it is given, and says so with lang', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifShellText({
          lang: 'tr',
          recentTasks: 'Son işler',
          running: (n) => `${n} sürüyor`,
          stateDone: 'Tamamlandı',
          ended: ({ name, ok }) => `${name} ${ok ? 'tamamlandı' : 'başarısız'}`,
        }),
      ],
    });
    const { bar, tasks, settle, arrive, panel } = setup();
    const head = bar().querySelector('.naif-taskbar__head')!;
    expect(head.textContent!.trim()).toBe('Son işler');
    expect(head.getAttribute('lang')).toBe('tr');
    expect(text(bar().querySelector('.naif-taskbar__count'))).toBe('0 sürüyor');
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01' }).finish();
    settle();
    expect(text(bar().querySelector('.naif-taskbar__word'))).toBe('Tamamlandı');
    expect(text(bar().querySelector('[aria-live]'))).toBe('Checkpoint tamamlandı');
    tasks.showPanel();
    await arrive();
    const ledger = panel().querySelector('naif-ledger')!;
    expect(ledger.getAttribute('lang'), 'the panel’s LABELs in the shell’s language').toBe('tr');
    expect(text(panel().querySelector('tbody tr')?.children[2])).toBe('Tamamlandı');
    expect(
      bar().querySelector('button[aria-controls]')!.getAttribute('aria-label'),
      'what is not given stays English',
    ).toBe('Hide all tasks');
  });
});
