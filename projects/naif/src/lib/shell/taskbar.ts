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
import { NaifButton } from '../button/button';
import { NaifStatus, NaifStatusState } from '../status/status';
import { NaifToasts } from '../toast/toast';
import { NaifTooltip } from '../tooltip/tooltip';
import { NaifShell } from './shell';
import { NaifTask, NaifTasks } from './tasks';
import { NAIF_SHELL_TEXT } from './text';

/** The alarms the taskbar sums up on its right. */
export interface NaifAlarmSummary {
  critical: number;
  watch: number;
}

/** At most this many jobs in the bar itself (spec §18). */
const RECENT = 3;

let nextId = 0;

/**
 * The taskbar (spec §18): 36 px of sheet at the foot of the shell, a
 * `line-frame` above it. The last jobs — three at most, running ones first,
 * each with its 2 px progress line — on the left; the alarm summary and
 * the expand button on the right. The button opens the task panel above
 * it, 240 px of every task in a table (the §12 datagrid comes later).
 *
 *   <footer naif-taskbar [alarms]="{ critical: 1, watch: 2 }"></footer>
 *
 * It reads `NaifTasks`. Only an ending is said aloud — "Live migration
 * completed", "… failed" — in a polite live region; percentages never are.
 * The toasts' "+N more" row opens its panel: the taskbar gives
 * `NaifToasts` the way there while it exists, and takes it back after.
 * Under 720 px it shows only a counter. Esc closes the panel.
 */
@Component({
  selector: 'footer[naif-taskbar]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifStatus, NaifTooltip],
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
            <naif-status [state]="stateOf(t)">{{ t.name }}</naif-status>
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
            <naif-status state="critical">{{ text.critical(count(a.critical)) }}</naif-status>
          }
          @if (a.watch) {
            <naif-status state="watch">{{ text.watch(count(a.watch)) }}</naif-status>
          }
          @if (!a.critical && !a.watch) {
            <naif-status state="ok">{{ text.noAlarms }}</naif-status>
          }
        </span>
      }
      <ng-content />
      <button
        #toggle
        naif-button
        variant="ghost"
        size="s"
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
            variant="quiet"
            size="s"
            (click)="tasks.clearEnded()"
          >
            {{ text.clearEnded }}
          </button>
        }
      </div>
      <div
        #scroll
        class="naif-taskbar__scroll"
        tabindex="0"
        role="region"
        [attr.aria-labelledby]="panelId + '-h'"
      >
        @if (tasks.all().length) {
          <table class="naif-taskbar__table">
            <thead>
              <tr>
                <th scope="col">{{ text.columns.task }}</th>
                <th scope="col">{{ text.columns.object }}</th>
                <th scope="col">{{ text.columns.status }}</th>
                <th scope="col" class="naif-taskbar__num">{{ text.columns.started }}</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tasks.all(); track t.id) {
                <tr>
                  <td>{{ t.name }}</td>
                  <td class="naif-taskbar__mono">{{ t.object ?? '—' }}</td>
                  <td>
                    <span class="naif-taskbar__state">
                      <naif-status [state]="stateOf(t)">{{ words(t) }}</naif-status>
                      @if (t.state === 'running') {
                        <span class="naif-taskbar__track" aria-hidden="true"
                          ><span
                            class="naif-taskbar__fill"
                            [class.naif-taskbar__fill--drift]="t.progress === undefined"
                            [style.width.%]="t.progress ?? null"
                          ></span
                        ></span>
                      }
                    </span>
                    @if (t.detail) {
                      <span
                        class="naif-taskbar__detail"
                        [class.naif-taskbar__detail--failed]="t.state === 'failed'"
                        >{{ t.detail }}</span
                      >
                    }
                  </td>
                  <td class="naif-taskbar__num naif-taskbar__mono">
                    <time [attr.datetime]="iso(t.started)" [naifTooltip]="iso(t.started)">{{
                      clock(t.started)
                    }}</time>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="naif-taskbar__empty">{{ text.noTasks }}</p>
        }
      </div>
    </div>`,
  host: {
    class: 'naif-taskbar',
    '[class.naif-taskbar--open]': 'open()',
    '[attr.aria-label]': 'label() || null',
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
        padding: 0 8px 0 16px;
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
        color: var(--nf-text-tertiary);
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
      .naif-taskbar__fill--drift {
        width: 30%;
        animation: naif-taskbar-drift var(--nf-motion-loading) infinite;
      }
      @keyframes naif-taskbar-drift {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(340%);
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
        right: var(--nf-overlay-mat);
        bottom: calc(100% + var(--nf-overlay-mat));
        left: calc(var(--naif-shell-start, 0px) + var(--nf-overlay-mat));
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
        padding: 0 8px 0 16px;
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
      .naif-taskbar__scroll {
        flex: 1;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
      }
      .naif-taskbar__scroll:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      /* The list: a ledger — compact rows, row lines edge to edge, the
         head on the band, held while the rows scroll. */
      .naif-taskbar__table {
        width: 100%;
        min-width: 560px;
        border-collapse: separate;
        border-spacing: 0;
      }
      .naif-taskbar__table th {
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 9px 14px;
        border-bottom: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-align: start;
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__table td {
        padding: 8px 14px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-control);
        font-weight: 400;
        vertical-align: top;
        color: var(--nf-text-primary);
      }
      .naif-taskbar__table :is(th, td):first-child {
        padding-inline-start: 16px;
      }
      .naif-taskbar__table tr:last-child > td {
        border-bottom: 0;
      }
      .naif-taskbar__table .naif-taskbar__num {
        text-align: end;
      }
      .naif-taskbar__table .naif-taskbar__mono {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .naif-taskbar__state {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        white-space: nowrap;
      }
      .naif-taskbar__detail {
        display: block;
        margin-top: 2px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-taskbar__detail--failed {
        color: var(--nf-status-critical);
      }
      .naif-taskbar__empty {
        margin: 0;
        padding: 16px;
        font: var(--nf-type-control);
        font-weight: 400;
        color: var(--nf-text-tertiary);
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
      /* Under 720 px only the counter. */
      @container naif-shell (width < 720px) {
        .naif-taskbar > .naif-taskbar__head,
        .naif-taskbar > .naif-taskbar__jobs,
        .naif-taskbar > .naif-taskbar__none,
        .naif-taskbar__alarms > .naif-taskbar__label {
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
        .naif-taskbar__scroll:focus-visible {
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
  private readonly toasts = inject(NaifToasts);
  private readonly shell = inject(NaifShell, { optional: true });
  protected readonly tasks = inject(NaifTasks);
  protected readonly text = inject(NAIF_SHELL_TEXT);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');
  private readonly toggle = viewChild.required('toggle', { read: ElementRef });

  /** The landmark's name. */
  readonly label = input('Tasks');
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

  private readonly numbers = new Intl.NumberFormat(this.locale);
  private readonly percents = new Intl.NumberFormat(this.locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  private readonly time = new Intl.DateTimeFormat(this.locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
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
      afterNextRender(() => this.scroll().nativeElement.focus(), { injector: this.injector });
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

  protected stateOf(task: NaifTask): NaifStatusState {
    return task.state === 'running' ? 'info' : task.state === 'done' ? 'ok' : 'critical';
  }

  /** The status words in the panel: "Running · 64%", "Completed", "Failed". */
  protected words(task: NaifTask): string {
    const t = this.text;
    if (task.state === 'done') return t.stateDone;
    if (task.state === 'failed') return t.stateFailed;
    return task.progress === undefined
      ? t.stateRunning
      : `${t.stateRunning} · ${this.percent(task.progress)}`;
  }

  protected count(n: number): string {
    return this.numbers.format(n);
  }

  protected percent(p: number): string {
    return this.percents.format(Math.max(0, Math.min(100, p)) / 100);
  }

  /** HH:mm:ss in the user's time zone. */
  protected clock(at: Date): string {
    return this.time.format(at);
  }

  /** The ISO 8601 instant in UTC, for the tooltip (spec §9). */
  protected iso(at: Date): string {
    return at.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.open() || event.defaultPrevented) return;
    event.preventDefault();
    const hadFocus = this.panel().nativeElement.contains(this.doc.activeElement);
    this.tasks.hidePanel();
    if (hadFocus) (this.toggle().nativeElement as HTMLElement).focus();
  }
}
