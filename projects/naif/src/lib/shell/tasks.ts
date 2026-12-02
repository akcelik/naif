import { Injectable, Signal, computed, signal } from '@angular/core';

/** Where a task is: still running, done, or failed. */
export type NaifTaskState = 'running' | 'done' | 'failed';

/** One piece of work the user started — a migration, a rescan, a remediation (spec §18). */
export interface NaifTask {
  readonly id: number;
  /** What the work is: "Live migration", "Storage rescan". */
  readonly name: string;
  /** What it works on, set in mono: "SQL-PRD-01 → HV-DC2-N01". */
  readonly object?: string;
  readonly state: NaifTaskState;
  /** 0–100 while it runs; left out, the share is not known and the line drifts. */
  readonly progress?: number;
  /** A few words more: the result ("2 m 14 s") or why it failed ("guest is powered off"). */
  readonly detail?: string;
  readonly started: Date;
  readonly ended?: Date;
}

/** What a new task says about itself. */
export interface NaifTaskOptions {
  name: string;
  object?: string;
  progress?: number;
  detail?: string;
  /** When it began; now by default. */
  started?: Date;
}

/** The parts of a running task that change as it goes. */
export type NaifTaskChanges = Partial<Pick<NaifTask, 'name' | 'object' | 'progress' | 'detail'>>;

/** A task in the list: move it on, then end it. */
export interface NaifTaskRef {
  readonly id: number;
  /** Change it in place — its share, its words. */
  update(changes: NaifTaskChanges): void;
  /** It is done; `detail` is the result in a few words. */
  finish(detail?: string): void;
  /** It failed; `detail` says why. */
  fail(detail?: string): void;
}

/** The list keeps this many; past it the oldest ended task goes. */
const KEEP = 100;

/**
 * The tasks of the app — the work the user started and the shell's taskbar
 * shows (spec §18). One list, newest first, read through signals:
 *
 *   const job = tasks.add({ name: 'Live migration', object: 'SQL-PRD-01 → HV-DC2-N01', progress: 0 });
 *   job.update({ progress: 64 });
 *   job.finish('2 m 14 s');            // or job.fail('guest is powered off')
 *
 * Only an ending is said aloud: `announcement` holds the last "… completed"
 * or "… failed" sentence for the taskbar's polite live region; percentages
 * never are. A task the user started usually also shows a toast
 * (`NaifToasts`); the toast goes, the task stays here.
 *
 * The task panel's open state lives here too, so whatever leads to it — the
 * taskbar's expand button, the toasts' "+N more" row, a "2 tasks running"
 * button in the top bar — opens the one panel. A part of a page that needs
 * a list of its own (a documentation figure) provides its own instance:
 * `providers: [NaifTasks]`.
 */
@Injectable({ providedIn: 'root' })
export class NaifTasks {
  private serial = 0;
  private readonly list = signal<readonly NaifTask[]>([]);
  private readonly open = signal(false);
  private readonly asked = signal(0);
  private readonly said = signal('');
  private readonly adds = signal(0);

  /** Every task, newest first. */
  readonly all: Signal<readonly NaifTask[]> = this.list.asReadonly();
  /** The tasks still running, newest first. */
  readonly running = computed(() => this.list().filter((t) => t.state === 'running'));
  /** The tasks that failed, newest first. */
  readonly failed = computed(() => this.list().filter((t) => t.state === 'failed'));
  /** The task panel is open. */
  readonly panelOpen = this.open.asReadonly();
  /** The last ending, in words, for a polite live region; never a percentage. */
  readonly announcement = this.said.asReadonly();
  /** Counts the tasks added: the taskbar that holds the newest work links the toasts to its panel. */
  readonly added = this.adds.asReadonly();
  /** Counts the requests to show the panel and move focus into it. */
  readonly focusRequests = this.asked.asReadonly();

  /** Start a task; it runs until `finish` or `fail`. */
  add(options: NaifTaskOptions): NaifTaskRef {
    const id = ++this.serial;
    const task: NaifTask = {
      id,
      name: options.name,
      object: options.object,
      progress: options.progress,
      detail: options.detail,
      state: 'running',
      started: options.started ?? new Date(),
    };
    this.list.update((list) => trim([task, ...list]));
    this.adds.update((n) => n + 1);
    return this.ref(id);
  }

  /** The handle of a task in the list, by its id. */
  ref(id: number): NaifTaskRef {
    return {
      id,
      update: (changes) => this.update(id, changes),
      finish: (detail) => this.end(id, 'done', detail),
      fail: (detail) => this.end(id, 'failed', detail),
    };
  }

  /** Change a running task in place. */
  update(id: number, changes: NaifTaskChanges): void {
    this.patch(id, (t) => (t.state === 'running' ? { ...t, ...changes } : t));
  }

  /** The task is done. */
  finish(id: number, detail?: string): void {
    this.end(id, 'done', detail);
  }

  /** The task failed. */
  fail(id: number, detail?: string): void {
    this.end(id, 'failed', detail);
  }

  /** Take a task off the list. */
  remove(id: number): void {
    this.list.update((list) => list.filter((t) => t.id !== id));
  }

  /** Take every ended task off the list; the running ones stay. */
  clearEnded(): void {
    this.list.update((list) => list.filter((t) => t.state === 'running'));
  }

  /** Open the task panel; with `focus`, focus goes into it (from a toast, the top bar). */
  showPanel(focus = false): void {
    this.open.set(true);
    if (focus) this.asked.update((n) => n + 1);
  }

  hidePanel(): void {
    this.open.set(false);
  }

  togglePanel(): void {
    this.open.update((o) => !o);
  }

  private end(id: number, state: 'done' | 'failed', detail?: string): void {
    const task = this.list().find((t) => t.id === id);
    if (!task || task.state !== 'running') return;
    const ended: NaifTask = {
      ...task,
      state,
      progress: undefined,
      detail: detail ?? task.detail,
      ended: new Date(),
    };
    this.patch(id, () => ended);
    this.said.set(sentence(ended));
  }

  private patch(id: number, change: (t: NaifTask) => NaifTask): void {
    this.list.update((list) => list.map((t) => (t.id === id ? change(t) : t)));
  }
}

/** "Live migration completed: SQL-PRD-01 → HV-DC2-N01" — the words a screen reader hears. */
function sentence(task: NaifTask): string {
  const what = `${task.name} ${task.state === 'done' ? 'completed' : 'failed'}`;
  const on = task.object ? `: ${task.object}` : '';
  const why = task.state === 'failed' && task.detail ? ` — ${task.detail}` : '';
  return `${what}${on}${why}`;
}

/** Past `KEEP`, the oldest ended tasks go; running work is never dropped. */
function trim(list: readonly NaifTask[]): readonly NaifTask[] {
  if (list.length <= KEEP) return list;
  const out = [...list];
  for (let i = out.length - 1; i >= 0 && out.length > KEEP; i--)
    if (out[i].state !== 'running') out.splice(i, 1);
  return out;
}
