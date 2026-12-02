import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifToasts } from '../toast/toast';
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
  readonly alarms = signal<NaifAlarmSummary | null>({ critical: 1, watch: 2 });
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
  const el = fixture.nativeElement as HTMLElement;
  const bar = () => el.querySelector<HTMLElement>('footer')!;
  const toggle = () => bar().querySelector<HTMLButtonElement>('button[aria-controls]')!;
  const panel = () => bar().querySelector<HTMLElement>('.naif-taskbar__panel')!;
  const jobs = () => Array.from(bar().querySelectorAll('.naif-taskbar__job'));
  return { fixture, tasks, settle, el, bar, toggle, panel, jobs };
}

describe('NaifTaskbar', () => {
  it('is a footer named Tasks, with the alarm summary on its right', () => {
    const { bar, fixture, settle } = setup();
    expect(bar().getAttribute('aria-label')).toBe('Tasks');
    const alarms = bar().querySelector('.naif-taskbar__alarms')!;
    const said = () =>
      Array.from(bar().querySelectorAll('.naif-taskbar__alarms > *')).map((e) => text(e));
    expect(said()).toEqual(['Alarms', '1 critical', '2 watch']);
    expect(alarms.querySelector('.naif-status--critical'), 'the state in its words').toBeTruthy();
    expect(alarms.querySelector('.naif-status--watch')).toBeTruthy();
    fixture.componentInstance.alarms.set({ critical: 0, watch: 0 });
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
    expect(shown.map((j) => text(j.querySelector('naif-status')))).toEqual([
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
    expect(shown[2].querySelector('.naif-status--critical')).toBeTruthy();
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

  it('opens the task panel above it; Esc closes it and gives focus back', () => {
    const { tasks, settle, toggle, panel } = setup();
    tasks.add({ name: 'Remediation', object: 'BATCH-NGT-07' }).fail('guest is powered off');
    settle();
    expect(panel().hidden).toBe(true);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().getAttribute('aria-controls')).toBe(panel().id);
    expect(toggle().getAttribute('aria-label')).toBe('Show all tasks');
    toggle().click();
    settle();
    expect(panel().hidden).toBe(false);
    expect(panel().classList, 'a layer: sheet and mat').toContain('naif-layer');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().getAttribute('aria-label')).toBe('Hide all tasks');
    const rows = panel().querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(panel().querySelectorAll('th[scope="col"]').length).toBe(4);
    const cells = Array.from(rows[0].querySelectorAll('td')).map((td) => text(td));
    expect(cells.slice(0, 2)).toEqual(['Remediation', 'BATCH-NGT-07']);
    expect(text(rows[0].querySelector('naif-status'))).toBe('Failed');
    expect(text(rows[0].querySelector('.naif-taskbar__detail--failed'))).toBe(
      'guest is powered off',
    );
    const time = rows[0].querySelector('time')!;
    expect(time.getAttribute('datetime'), 'the UTC instant').toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
    const list = panel().querySelector<HTMLElement>('.naif-taskbar__scroll')!;
    list.focus();
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    list.dispatchEvent(esc);
    settle();
    expect(esc.defaultPrevented).toBe(true);
    expect(tasks.panelOpen()).toBe(false);
    expect(active()).toBe(toggle());
  });

  it('moves focus into the list when asked (the toasts’ "+N more", the top bar)', () => {
    const { tasks, settle, panel } = setup();
    tasks.showPanel(true);
    settle();
    expect(active()).toBe(panel().querySelector('.naif-taskbar__scroll'));
    expect(text(panel().querySelector('.naif-taskbar__empty'))).toBe('No tasks yet.');
  });

  it('leads the toasts’ "+N more" row to its panel while it exists', () => {
    const { fixture, tasks, settle } = setup();
    const toasts = TestBed.inject(NaifToasts);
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
    const toasts = TestBed.inject(NaifToasts);
    const mine = toasts.settings().overflow;
    toasts.configure({ overflow: () => undefined });
    tasks.add({ name: 'Storage rescan' });
    TestBed.tick();
    expect(toasts.settings().overflow).toBe(mine);
  });

  it('speaks the app’s language when it is given, and says so with lang', () => {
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
    const { bar, tasks, settle } = setup();
    const head = bar().querySelector('.naif-taskbar__head')!;
    expect(head.textContent!.trim()).toBe('Son işler');
    expect(head.getAttribute('lang')).toBe('tr');
    expect(text(bar().querySelector('.naif-taskbar__count'))).toBe('0 sürüyor');
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01' }).finish();
    settle();
    expect(text(bar().querySelector('.naif-taskbar__word'))).toBe('Tamamlandı');
    expect(text(bar().querySelector('[aria-live]'))).toBe('Checkpoint tamamlandı');
    expect(
      bar().querySelector('button[aria-controls]')!.getAttribute('aria-label'),
      'what is not given stays English',
    ).toBe('Show all tasks');
  });
});
