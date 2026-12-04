import { TestBed } from '@angular/core/testing';
import { NaifTasks } from './tasks';

describe('NaifTasks', () => {
  let tasks: NaifTasks;

  beforeEach(() => {
    tasks = TestBed.inject(NaifTasks);
  });

  it('adds a running task, newest first', () => {
    tasks.add({ name: 'Checkpoint', object: 'SQL-PRD-01' });
    const job = tasks.add({
      name: 'Live migration',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 0,
    });
    expect(
      tasks.all().map((t) => t.name),
      'newest first',
    ).toEqual(['Live migration', 'Checkpoint']);
    expect(tasks.all()[0].state).toBe('running');
    expect(tasks.all()[0].id).toBe(job.id);
    expect(tasks.all()[0].started, 'started now by default').toBeInstanceOf(Date);
    expect(tasks.running().length).toBe(2);
    expect(tasks.added(), 'counts the additions').toBe(2);
  });

  it('moves a running task on, then ends it with its result', () => {
    const job = tasks.add({ name: 'Live migration', progress: 0 });
    job.update({ progress: 64 });
    expect(tasks.all()[0].progress).toBe(64);
    job.finish('2 m 14 s');
    const done = tasks.all()[0];
    expect(done.state).toBe('done');
    expect(done.detail).toBe('2 m 14 s');
    expect(done.progress, 'an ended task has no share').toBeUndefined();
    expect(done.ended).toBeInstanceOf(Date);
    job.update({ progress: 10 });
    job.fail('too late');
    expect(tasks.all()[0].state, 'an ended task stays ended').toBe('done');
    expect(tasks.all()[0].progress).toBeUndefined();
  });

  it('keeps the failed ones apart', () => {
    tasks.add({ name: 'Remediation', object: 'BATCH-NGT-07' }).fail('guest is powered off');
    tasks.add({ name: 'Storage rescan' });
    expect(tasks.failed().map((t) => t.detail)).toEqual(['guest is powered off']);
    expect(tasks.running().map((t) => t.name)).toEqual(['Storage rescan']);
  });

  it('says only an ending, never a percentage (spec §18)', () => {
    const job = tasks.add({
      name: 'Live migration',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 0,
    });
    job.update({ progress: 64 });
    expect(tasks.announcement(), 'progress is not said').toBe('');
    job.finish('2 m 14 s');
    expect(tasks.announcement()).toBe('Live migration completed: SQL-PRD-01 → HV-DC2-N01');
    tasks.add({ name: 'Remediation', object: 'BATCH-NGT-07' }).fail('guest is powered off');
    expect(tasks.announcement()).toBe('Remediation failed: BATCH-NGT-07 — guest is powered off');
    expect(tasks.announcement()).not.toMatch(/%/);
  });

  it('removes one task, or every ended one', () => {
    const a = tasks.add({ name: 'A' });
    tasks.add({ name: 'B' }).finish();
    tasks.add({ name: 'C' }).fail('x');
    tasks.clearEnded();
    expect(
      tasks.all().map((t) => t.name),
      'the running one stays',
    ).toEqual(['A']);
    tasks.remove(a.id);
    expect(tasks.all().length).toBe(0);
  });

  it('holds the panel: open, closed, and asked to take the focus', () => {
    expect(tasks.panelOpen()).toBe(false);
    tasks.togglePanel();
    expect(tasks.panelOpen()).toBe(true);
    tasks.hidePanel();
    expect(tasks.panelOpen()).toBe(false);
    const asked = tasks.focusRequests();
    tasks.showPanel();
    expect(tasks.focusRequests(), 'no focus asked').toBe(asked);
    tasks.showPanel(true);
    expect(tasks.panelOpen()).toBe(true);
    expect(tasks.focusRequests()).toBe(asked + 1);
  });

  it('keeps a hundred, dropping the oldest ended task, never a running one', () => {
    const first = tasks.add({ name: 'first, running' });
    for (let i = 0; i < 120; i++) tasks.add({ name: `job ${i}` }).finish();
    expect(tasks.all().length).toBe(100);
    expect(
      tasks.all().some((t) => t.id === first.id),
      'running work is kept',
    ).toBe(true);
    expect(tasks.all()[0].name, 'the newest stays').toBe('job 119');
  });

  it('counts an ended task unread until it is seen (K-55)', () => {
    const migrate = tasks.add({ name: 'Live migration' });
    const rescan = tasks.add({ name: 'Storage rescan' });
    expect(tasks.unread().length, 'running work is never unread').toBe(0);
    migrate.finish('2 m 14 s');
    rescan.fail('HV-DC2-N05 did not answer');
    expect(tasks.unread().map((t) => t.name)).toEqual(['Storage rescan', 'Live migration']);
    tasks.markRead(rescan.id);
    expect(tasks.isRead(rescan.id)).toBe(true);
    expect(tasks.unread().map((t) => t.name)).toEqual(['Live migration']);
    const next = tasks.add({ name: 'Checkpoint' });
    tasks.markRead(next.id);
    expect(tasks.isRead(next.id), 'a running task cannot be read').toBe(false);
    tasks.markAllRead();
    expect(tasks.unread().length).toBe(0);
    next.finish();
    expect(
      tasks.unread().map((t) => t.name),
      'it ends: unread',
    ).toEqual(['Checkpoint']);
    tasks.clearEnded();
    expect(tasks.isRead(migrate.id), 'gone with its task').toBe(false);
  });
});
