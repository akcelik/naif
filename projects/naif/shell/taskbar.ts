import { type NaifStatus } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
// The ledger is drawn only once the panel opens (a deferred block): an app
// whose shell has a taskbar does not load the ledger and its datagrid up
// front. Nothing but the template may use it as a value (K-29).
import { NaifLedger } from '@akcelik/naif/ledger';
import type {
  NaifLedgerColumn,
  NaifLedgerEntry,
  NaifLedgerTextOverrides,
} from '@akcelik/naif/ledger';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifToastService } from '@akcelik/naif/toast';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { NaifShell } from './shell';
import { NaifTask, NaifTasks } from './tasks';
import { NAIF_SHELL_TEXT, NaifShellText } from './text';

/** The alarms the taskbar sums up on its right, counted by status. */
export interface NaifAlarmSummary {
  critical: number;
  warning: number;
}

/** At most this many jobs in the bar itself (spec §18). */
const RECENT = 3;

/** The task panel's ledger: task, object, status with its line, started. */
const PANEL_COLUMNS: readonly NaifLedgerColumn[] = ['event', 'object', 'result', 'at'];

/** The panel's ledger speaks the shell's words; the rest (units, Cancelled) stays the app's ledger's. */
function panelWords(shell: NaifShellText): NaifLedgerTextOverrides {
  return {
    lang: shell.lang,
    columns: {
      event: shell.columns.task,
      object: shell.columns.object,
      result: shell.columns.status,
      at: shell.columns.started,
    },
    states: { running: shell.stateRunning, done: shell.stateDone, failed: shell.stateFailed },
  };
}

let nextId = 0;

/**
 * The taskbar (spec §18): 36 px of sheet at the foot of the shell, a
 * `line-frame` above it. The last jobs — three at most, running ones first,
 * each with its 2 px progress line — on the left; the alarm summary and
 * the expand button on the right. The button opens the task panel above
 * it, 240 px of every task: a small ledger (§12) on the datagrid — task
 * (and why it failed), object, status with its line, started — compact,
 * frameless in its layer, its head held while the rows scroll.
 *
 *   <footer naif-taskbar [alarms]="{ critical: 1, warning: 2 }"></footer>
 *
 * It reads `NaifTasks`. Only an ending is said aloud — "Live migration
 * completed", "… failed" — in a polite live region; percentages never are.
 * The toasts' "+N more" row opens its panel: the taskbar gives
 * `NaifToastService` the way there while it exists, and takes it back after.
 * Under 720 px it shows only a counter. Esc closes the panel.
 */
@Component({
  selector: 'footer[naif-taskbar]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifLedger, NaifBadge, NaifTooltip],
  template: `<span class="naif-taskbar__label naif-taskbar__head" [attr.lang]="text.lang">{{
      text.recentTasks
    }}</span>
    <span class="naif-taskbar__count"
      >{{ text.running(count(tasks.running().length)) }}
      @if (tasks.failed().length) {
        ·
        <span class="naif-taskbar__word--failed">{{
          text.failed(count(tasks.failed().length))
        }}</span>
      }
    </span>
    @if (recent().length) {
      <ul class="naif-taskbar__jobs" role="list">
        @for (t of recent(); track t.id) {
          <li class="naif-taskbar__job">
            <naif-badge [status]="stateOf(t)">{{ t.name }}</naif-badge>
            @if (t.object) {
              <span class="naif-taskbar__object">{{ t.object }}</span>
            }
            @if (t.state === 'running') {
              <span class="naif-taskbar__track" aria-hidden="true"
                ><span
                  class="naif-taskbar__fill"
                  [class.naif-taskbar__fill--drift]="t.progress === undefined"
                  [style.width.%]="t.progress ?? null"
                ></span
              ></span>
              @if (t.progress !== undefined) {
                <span class="naif-taskbar__pct">{{ percent(t.progress) }}</span>
              }
            } @else {
              <span
                class="naif-taskbar__word"
                [class.naif-taskbar__word--failed]="t.state === 'failed'"
                >{{ t.state === 'done' ? text.stateDone : text.stateFailed }}</span
              >
            }
          </li>
        }
      </ul>
    } @else {
      <span class="naif-taskbar__none">{{ text.noneRunning }}</span>
    }
    <span class="naif-taskbar__end">
      @if (alarms(); as a) {
        <span class="naif-taskbar__alarms">
          <span class="naif-taskbar__label" [attr.lang]="text.lang">{{ text.alarms }}</span>
          @if (a.critical) {
            <naif-badge status="critical">{{ text.critical(count(a.critical)) }}</naif-badge>
          }
          @if (a.warning) {
            <naif-badge status="warning">{{ text.warning(count(a.warning)) }}</naif-badge>
          }
          @if (!a.critical && !a.warning) {
            <naif-badge status="success">{{ text.noAlarms }}</naif-badge>
          }
        </span>
      }
      <ng-content />
      <button
        #toggle
        naif-button
        variant="flat"
        size="sm"
        iconOnly
        [icon]="open() ? 'chev-d' : 'chev-u'"
        [attr.aria-label]="toggleLabel()"
        [naifTooltip]="toggleLabel()"
        [attr.aria-expanded]="open() ? 'true' : 'false'"
        [attr.aria-controls]="panelId"
        (click)="tasks.togglePanel()"
      ></button>
    </span>
    <span class="naif-taskbar__live" aria-live="polite">{{ tasks.announcement() }}</span>
    <div #panel class="naif-layer naif-taskbar__panel" [id]="panelId" [hidden]="!open()">
      <div class="naif-taskbar__panel-head">
        <span class="naif-taskbar__label" [id]="panelId + '-h'" [attr.lang]="text.lang">{{
          text.allTasks
        }}</span>
        <span class="naif-taskbar__total">{{ count(tasks.all().length) }}</span>
        @if (ended()) {
          <button
            naif-button
            class="naif-taskbar__clear"
            variant="flat"
            size="sm"
            (click)="tasks.clearEnded()"
          >
            {{ text.clearEnded }}
          </button>
        }
      </div>
      <div
        #list
        class="naif-taskbar__list"
        tabindex="-1"
        role="group"
        [attr.aria-labelledby]="panelId + '-h'"
      >
        @defer (when open(); prefetch on idle) {
          <naif-ledger
            #ledger
            [words]="words"
            [label]="text.allTasks"
            [labelledby]="panelId + '-h'"
            noun="tasks"
            [empty]="text.noTasks"
            [entries]="entries()"
            [columns]="columns"
            [days]="false"
            [framed]="false"
            [fixedHeader]="true"
            maxHeight="calc(var(--nf-shell-task-panel) - 41px)"
            minWidth="560px"
          />
        }
      </div>
    </div>`,
  host: {
    class: 'naif-taskbar',
    '[class.naif-taskbar--open]': 'open()',
    '[attr.aria-label]': 'label() || text.tasks',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [
    `
      .naif-taskbar {
        position: relative;
        display: flex;
        align-items: center;
        gap: 20px;
        min-width: 0;
        height: var(--nf-shell-taskbar);
        padding-block: 0;
        padding-inline: 16px 8px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
        color: var(--nf-text-secondary);
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        white-space: nowrap;
      }
      .naif-taskbar__label {
        flex: none;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .naif-taskbar__count {
        display: none;
      }
      .naif-taskbar__none {
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__jobs {
        display: flex;
        align-items: center;
        gap: 20px;
        min-width: 0;
        margin: 0;
        padding: 0;
        overflow: hidden;
        list-style: none;
      }
      .naif-taskbar__job {
        display: inline-flex;
        flex: 0 1 auto;
        align-items: center;
        gap: 8px;
        min-width: 0;
        overflow: hidden;
      }
      .naif-taskbar__object {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-mono);
        text-overflow: ellipsis;
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__pct {
        flex: none;
        font: var(--nf-type-mono);
        color: var(--nf-text-primary);
      }
      .naif-taskbar__word {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__word--failed {
        color: var(--nf-status-critical);
        font-weight: 500;
      }

      /* The progress line: 2 px, the accent on the divider's tone — the
         toast's and the button's busy line. An unknown share drifts. */
      .naif-taskbar__track {
        position: relative;
        display: inline-block;
        flex: none;
        width: 56px;
        height: 2px;
        overflow: hidden;
        background: var(--nf-line-divider);
      }
      .naif-taskbar__fill {
        display: block;
        height: 100%;
        background: var(--nf-accent);
      }
      /* Right to left, the drift runs the other way. */
      .naif-taskbar__fill:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-taskbar__fill--drift {
        width: 30%;
        animation: naif-taskbar-drift var(--nf-motion-loading) infinite;
      }
      @keyframes naif-taskbar-drift {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(340% * var(--naif-ltr, 1)));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-taskbar__fill--drift {
          width: 100%;
          animation: none;
          opacity: 0.4;
        }
      }

      .naif-taskbar__end {
        display: flex;
        flex: none;
        align-items: center;
        gap: 16px;
        margin-inline-start: auto;
      }
      .naif-taskbar__alarms {
        display: inline-flex;
        align-items: center;
        gap: 12px;
      }
      .naif-taskbar__live {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* The task panel: a layer over the content column, its mat meeting
         the taskbar's line (K-9), 240 px high. */
      .naif-layer.naif-taskbar__panel {
        position: absolute;
        z-index: 3;
        inset-inline-end: var(--nf-overlay-mat);
        bottom: calc(100% + var(--nf-overlay-mat));
        inset-inline-start: calc(var(--naif-shell-start, 0px) + var(--nf-overlay-mat));
        display: flex;
        flex-direction: column;
        height: var(--nf-shell-task-panel);
        white-space: normal;
      }
      .naif-layer.naif-taskbar__panel[hidden] {
        display: none;
      }
      .naif-taskbar__panel-head {
        display: flex;
        flex: none;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        padding-block: 0;
        padding-inline: 16px 8px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .naif-taskbar__panel-head > .naif-taskbar__label {
        color: var(--nf-text-secondary);
      }
      .naif-taskbar__total {
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__panel-head > .naif-taskbar__clear {
        margin-inline-start: auto;
      }
      /* The list: the ledger, frameless in the layer; its head on the
         band, held while its rows scroll in what is left of the 240 px. */
      .naif-taskbar__list {
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      .naif-taskbar__list:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }

      /* As many jobs as the width holds: three from 1280 px, two from
         1080, one below; under 720 px only the counter. */
      @container naif-shell (width < 1280px) {
        .naif-taskbar__job:nth-child(n + 3) {
          display: none;
        }
      }
      @container naif-shell (width < 1080px) {
        .naif-taskbar__job:nth-child(n + 2) {
          display: none;
        }
      }
      /* Under 720 px only the counter (§18), and the toggle that opens the
         list: the alarm summary would push the toggle out of the shell. */
      @container naif-shell (width < 720px) {
        .naif-taskbar > .naif-taskbar__head,
        .naif-taskbar > .naif-taskbar__jobs,
        .naif-taskbar > .naif-taskbar__none,
        .naif-taskbar__end > .naif-taskbar__alarms {
          display: none;
        }
        .naif-taskbar > .naif-taskbar__count {
          display: inline;
        }
      }

      @media (forced-colors: active) {
        .naif-taskbar {
          border-top-color: CanvasText;
        }
        .naif-taskbar__track {
          forced-color-adjust: none;
          background: GrayText;
        }
        .naif-taskbar__fill {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-taskbar__list:focus-visible {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifTaskbar {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  private readonly toasts = inject(NaifToastService);
  private readonly shell = inject(NaifShell, { optional: true });
  protected readonly tasks = inject(NaifTasks);
  protected readonly text = inject(NAIF_SHELL_TEXT);
  protected readonly words = panelWords(this.text);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  /** The panel's ledger, once drawn; read by its template name, never by its class (K-29). */
  private readonly ledger = viewChild<{ readonly scrollElement: HTMLElement | undefined }>(
    'ledger',
  );
  private readonly toggle = viewChild.required('toggle', { read: ElementRef });

  /** The landmark's name. */
  readonly label = input('');
  /** The alarm summary on the right; none when not given. */
  readonly alarms = input<NaifAlarmSummary | null>(null);

  protected readonly panelId = `naif-taskbar-${nextId++}-panel`;
  protected readonly open = this.tasks.panelOpen;
  protected readonly toggleLabel = computed(() =>
    this.open() ? this.text.hideTasks : this.text.showTasks,
  );
  /** Running first, newest first; then the latest endings. Three at most. */
  protected readonly recent = computed(() => {
    const all = this.tasks.all();
    const ended = all
      .filter((t) => t.state !== 'running')
      .sort((a, b) => (b.ended?.getTime() ?? 0) - (a.ended?.getTime() ?? 0));
    return [...this.tasks.running(), ...ended].slice(0, RECENT);
  });
  protected readonly ended = computed(() => this.tasks.all().some((t) => t.state !== 'running'));
  protected readonly columns = PANEL_COLUMNS;
  /** The panel's rows: each task as a ledger entry, kept while the task is the same object. */
  protected readonly entries = computed(() => this.tasks.all().map((t) => this.entryOf(t)));
  private readonly entryCache = new WeakMap<NaifTask, NaifLedgerEntry>();

  private readonly numbers = new Intl.NumberFormat(this.locale);
  private readonly percents = new Intl.NumberFormat(this.locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  /** The toasts' "+N more" leads here: the panel opens and takes the focus. */
  private readonly overflow = () => this.tasks.showPanel(true);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.shell?.attachRegion('tasks', el);

    // The taskbar that holds the newest work is where "+N more" leads.
    effect(() => {
      this.tasks.added();
      untracked(() => this.toasts.configure({ overflow: this.overflow }));
    });

    // Asked to show the panel with focus: once it is drawn, focus its list.
    let seen = untracked(() => this.tasks.focusRequests());
    effect(() => {
      const asked = this.tasks.focusRequests();
      if (asked === seen) return;
      seen = asked;
      afterNextRender(() => this.focusList(), { injector: this.injector });
    });

    // The panel closed with focus in it: focus goes back to its button.
    effect(() => {
      if (this.open()) return;
      untracked(() => {
        const active = this.doc.activeElement;
        if (active && this.panel().nativeElement.contains(active))
          (this.toggle().nativeElement as HTMLElement).focus();
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.shell?.detachRegion('tasks', el);
      if (this.toasts.settings().overflow === this.overflow)
        this.toasts.configure({ overflow: undefined });
    });
  }

  protected stateOf(task: NaifTask): NaifStatus {
    return task.state === 'running' ? 'accent' : task.state === 'done' ? 'success' : 'critical';
  }

  private entryOf(task: NaifTask): NaifLedgerEntry {
    let entry = this.entryCache.get(task);
    if (!entry) {
      entry = {
        id: task.id,
        at: task.started,
        event: task.name,
        object: task.object,
        state: task.state,
        progress: task.progress,
        detail: task.detail,
      };
      this.entryCache.set(task, entry);
    }
    return entry;
  }

  /**
   * Into the list: its own scroll when the rows run past the panel (the
   * keyboard scrolls it from there), else the list's region — also while
   * the ledger is still on its way, the first time the panel opens.
   */
  private focusList(): void {
    const scroll = this.ledger()?.scrollElement;
    const target = scroll?.hasAttribute('tabindex') ? scroll : this.list().nativeElement;
    target.focus();
  }

  protected count(n: number): string {
    return this.numbers.format(n);
  }

  protected percent(p: number): string {
    return this.percents.format(Math.max(0, Math.min(100, p)) / 100);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.open() || event.defaultPrevented) return;
    event.preventDefault();
    const hadFocus = this.panel().nativeElement.contains(this.doc.activeElement);
    this.tasks.hidePanel();
    if (hadFocus) (this.toggle().nativeElement as HTMLElement).focus();
  }
}
