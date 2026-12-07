import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  InjectionToken,
  Injector,
  Provider,
  Signal,
  ViewEncapsulation,
  WritableSignal,
  afterNextRender,
  afterRenderEffect,
  computed,
  createComponent,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifAnnouncer } from '@akcelik/naif/announcer';
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import {
  ɵNAIF_SHELL_REGIONS as NAIF_SHELL_REGIONS,
  ɵnaifTopModal as naifTopModal,
  ɵnaifWatchModals as naifWatchModals,
} from '@akcelik/naif/core';

/**
 * A toast's type (UIStruct `StrctToastType`): the dot's colour and the time
 * it stays — `success` in `status-ok`, `warning` in `status-watch`,
 * `critical` in `status-critical`, `info` in the accent.
 */
export type NaifToastType = 'info' | 'success' | 'warning' | 'critical';

/** Something to do about the result: "View", "Retry", "Details". */
export interface NaifToastAction {
  label: string;
  run: (toast: NaifToastRef) => void;
  /** Keep the toast after running; by default it closes. */
  keepOpen?: boolean;
}

/**
 * How a toast is shown (UIStruct `StrctToastOptions`), with Naif's own
 * parts after UIStruct's three.
 */
export interface NaifToastOptions {
  /** Its type; `info` by default. */
  type?: NaifToastType;
  /**
   * How long it stays, in ms; 0 keeps it until it is dismissed. Left out,
   * the spec's time for its type: success and info 6 s, warning 10 s,
   * critical until dismissed. A toast with an action, and a running job,
   * never time out (WCAG 2.2.1).
   */
  duration?: number;
  /** A lead-in over the message, at 13/500; the message then goes under it. */
  title?: string;
  /** A line under it, in the second ink: "4.1 s", "guest is powered off". */
  description?: string;
  /** The object's name, in mono before the description: "DC2.TnD.VG.01". */
  object?: string;
  /**
   * One action is a flat button beside the title; several are a row under
   * the description, the first on a plate ("Retry"), the rest flat ("Details").
   * A toast with an action never times out: it stays until it is closed or
   * acted on, so no one loses the action to the clock (WCAG 2.2.1).
   */
  action?: NaifToastAction | readonly NaifToastAction[];
  /**
   * The job is still running: a 2 px accent line on the bottom edge, this
   * wide (0–100), or drifting when `'indeterminate'`. A running toast does
   * not time out; `update()` turns it into its result.
   */
  progress?: number | 'indeterminate';
}

/** A toast in the stack (UIStruct `StrctToast`), with Naif's own parts. */
export interface NaifToast extends Omit<NaifToastOptions, 'type' | 'duration'> {
  id: number;
  type: NaifToastType;
  message: string;
  /** The time it stays now, in ms; 0 while it stays until dismissed. */
  duration: number;
}

/** What `update()` may change: the message, and any option. */
export type NaifToastChanges = Partial<NaifToastOptions> & { message?: string };

/**
 * A toast kept in the history after it went (UIStruct `StrctNotification`).
 * Shares the toast's `id`.
 */
export interface NaifNotification {
  id: number;
  type: NaifToastType;
  /** The toast's title; '' when it had none. */
  title: string;
  message: string;
  /** Epoch ms when it was shown. */
  timestamp: number;
  read: boolean;
}

/** The history keeps only the newest this many. */
export const NAIF_NOTIFICATION_HISTORY_LIMIT = 50;

/** A toast on screen, as an action's `run` gets it: change it, or dismiss it. */
export interface NaifToastRef {
  readonly id: number;
  /**
   * Change it in place. A running job becomes its result in the same toast,
   * never in a new one: `update({ type: 'success', message: '…completed', progress: undefined })`.
   * Its time starts again from the new type.
   */
  update(changes: NaifToastChanges): void;
  dismiss(): void;
}

/** The toasts' settings, app-wide: `provideNaifToastDefaults({ … })`. */
export interface NaifToastDefaults {
  /**
   * Called by the "+N more" row under the stack. Past three toasts the rest
   * wait there; the row leads to the task panel (spec §17, §18), so give it
   * the function that opens it. Without one the row is words, not a button.
   */
  overflow?: () => void;
  /** Every toast's × name; "Dismiss". */
  closeLabel?: string;
  /** The row's words; "+N more". */
  moreLabel?: (count: number) => string;
}

export const NAIF_TOAST_DEFAULTS = new InjectionToken<NaifToastDefaults>('NAIF_TOAST_DEFAULTS');

/** Settings for every toast of the app (K-64: one pattern for every part's defaults). */
export function provideNaifToastDefaults(defaults: NaifToastDefaults): Provider {
  return { provide: NAIF_TOAST_DEFAULTS, useValue: defaults };
}

/** What a toast says; a change to one of them is said again (K-71). */
const SAID = ['type', 'title', 'message', 'object', 'description'] as const;

/** At most three on screen (spec §17). */
const VISIBLE = 3;
const FALLBACK_MS = { success: 6000, warning: 10000 };

const asList = (action: NaifToastOptions['action']): readonly NaifToastAction[] =>
  action === undefined
    ? []
    : Array.isArray(action)
      ? (action as readonly NaifToastAction[])
      : [action as NaifToastAction];

/**
 * One toast, drawn (spec §17): a layer — sheet and shadow, no edge — with an
 * 8 px status dot, the message at 13/500 (under a title, when there is
 * one), a description at 12 in the second ink (the object's name in mono),
 * the action and the ×. A running job draws a 2 px accent line on its
 * bottom edge. `NaifToastService` puts these in the corner; place one
 * yourself only to show it (documentation):
 *
 *   <naif-toast [toast]="{ type: 'success', message: 'Storage rescan completed', object: 'DC2.TnD.VG.01', description: '4.1 s' }" />
 *
 * `NaifToastService` reads each toast as it comes, through `NaifAnnouncer`
 * — a polite line that is in the page before any toast; a critical one
 * interrupts. A live region that comes with its words, as a toast would be,
 * is not read everywhere, and the corner's stack is hidden while it is
 * empty (K-71). A running job is not read: only its result is, when
 * `update()` ends it (spec §18); the toast is `aria-busy` meanwhile.
 */
@Component({
  selector: 'naif-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<span class="naif-toast__dot" aria-hidden="true"></span>
    <div class="naif-toast__text">
      <p class="naif-toast__title">{{ toast().title || toast().message }}</p>
      @if (toast().title && toast().message) {
        <p class="naif-toast__message">{{ toast().message }}</p>
      }
      @if (toast().object || toast().description) {
        <p class="naif-toast__description">
          @if (toast().object) {
            <span class="naif-toast__object">{{ toast().object }}</span>
          }
          @if (toast().object && toast().description) {
            ·
          }
          {{ toast().description }}
        </p>
      }
      @if (actions().length > 1) {
        <div class="naif-toast__actions">
          @for (a of actions(); track $index) {
            <button
              naif-button
              size="sm"
              [variant]="$first ? 'neutral' : 'flat'"
              (click)="activated.emit(a)"
            >
              {{ a.label }}
            </button>
          }
        </div>
      }
    </div>
    @if (actions().length === 1) {
      <button
        naif-button
        class="naif-toast__button"
        variant="flat"
        size="sm"
        (click)="activated.emit(actions()[0])"
      >
        {{ actions()[0].label }}
      </button>
    }
    <button
      naif-button
      class="naif-toast__button"
      variant="flat"
      size="sm"
      icon="close"
      iconOnly
      [attr.aria-label]="closeLabel() || words.dismiss"
      (click)="closed.emit()"
    ></button>
    @if (running()) {
      <span class="naif-toast__track">
        <span
          class="naif-toast__line"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="percent()"
          [attr.aria-label]="toast().title || toast().message"
          [class.naif-toast__line--indeterminate]="percent() === null"
          [style.width.%]="percent()"
        ></span>
      </span>
    }`,
  host: {
    class: 'naif-layer naif-toast',
    '[class.naif-toast--success]': "type() === 'success'",
    '[class.naif-toast--info]': "type() === 'info'",
    '[class.naif-toast--warning]': "type() === 'warning'",
    '[class.naif-toast--critical]': "type() === 'critical'",
    '[attr.aria-busy]': "running() ? 'true' : null",
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* .naif-layer.naif-toast: the layer's own rules may come later in the page. */
      .naif-layer.naif-toast {
        position: relative;
        z-index: auto;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        width: var(--nf-toast-w);
        max-width: 100%;
        padding-block: 12px;
        padding-inline: 14px 8px;
      }
      /* The type's ink: the dot, and the title past the threshold. */
      .naif-toast {
        --naif-toast-ink: var(--nf-accent);
      }
      .naif-toast--success {
        --naif-toast-ink: var(--nf-status-ok);
      }
      .naif-toast--warning {
        --naif-toast-ink: var(--nf-status-watch);
      }
      .naif-toast--critical {
        --naif-toast-ink: var(--nf-status-critical);
      }
      /* The dot: 8 px, on the title's line. */
      .naif-toast__dot {
        flex: none;
        width: var(--nf-toast-dot);
        height: var(--nf-toast-dot);
        margin-top: 4px;
        border-radius: 50%;
        background: var(--naif-toast-ink);
      }
      .naif-toast__text {
        flex: 1;
        min-width: 0;
      }
      .naif-toast__title {
        margin: 0;
        font: var(--nf-type-control);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      /* Past the threshold the words take the colour (spec §9). */
      .naif-toast--warning .naif-toast__title,
      .naif-toast--critical .naif-toast__title {
        color: var(--naif-toast-ink);
      }
      .naif-toast__message,
      .naif-toast__description {
        margin: 2px 0 0;
        font: var(--nf-type-small);
        color: var(--nf-text-secondary);
        overflow-wrap: anywhere;
      }
      .naif-toast__object {
        font-family: var(--nf-font-mono);
      }
      .naif-toast__actions {
        display: flex;
        gap: 6px;
        margin-top: 8px;
      }
      /* The buttons on the right sit on the title's line. */
      .naif-toast__button {
        flex: none;
        margin: -6px 0;
      }
      /* A running job: the 2 px accent line on the bottom edge. */
      .naif-toast__track {
        position: absolute;
        right: 0;
        bottom: 0;
        left: 0;
        height: 2px;
        overflow: hidden;
      }
      .naif-toast__line {
        display: block;
        height: 100%;
        background: var(--nf-accent);
      }
      /* Right to left, the line runs the other way. */
      .naif-toast__line:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-toast__line--indeterminate {
        width: 30%;
        animation: naif-toast-line var(--nf-motion-loading) infinite;
      }
      @keyframes naif-toast-line {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(340% * var(--naif-ltr, 1)));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-toast__line--indeterminate {
          width: 100%;
          animation: none;
          opacity: 0.4;
        }
      }
      @media (forced-colors: active) {
        .naif-toast__dot,
        .naif-toast__line {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifToastItem {
  /** What it says: the message, and how it is shown. */
  readonly toast = input.required<NaifToastOptions & { message: string }>();
  /** The ×'s accessible name. Empty: the words' "Dismiss". */
  readonly closeLabel = input('');
  protected readonly words = inject(NAIF_TEXT);
  /** The × was pressed. */
  readonly closed = output<void>();
  /** An action's button was pressed. */
  readonly activated = output<NaifToastAction>();

  protected readonly type = computed(() => this.toast().type ?? 'info');
  protected readonly actions = computed(() => asList(this.toast().action));
  protected readonly running = computed(() => this.toast().progress !== undefined);
  protected readonly percent = computed(() => {
    const p = this.toast().progress;
    return typeof p === 'number' ? Math.max(0, Math.min(100, p)) : null;
  });
}

interface Entry {
  readonly id: number;
  readonly data: WritableSignal<NaifToastContent>;
  readonly ref: NaifToastRef;
  timer?: ReturnType<typeof setTimeout>;
  deadline?: number;
  /** Time left while held by the pointer, focus or `pause()`. */
  left?: number;
  readonly holds: Set<'hover' | 'focus' | 'pause'>;
}

/** A toast's message and options, as an entry holds them. */
type NaifToastContent = NaifToastOptions & { message: string };

/**
 * Toasts (UIStruct `StrctToastService`): the result of work the user
 * started — a rescan, a live migration, a remediation — and nothing else
 * (spec §17, CLAUDE.md). Alarms, system events and other people's work are
 * never toasts: they go to the taskbar and the alarm list, so notifications
 * do not tire.
 *
 *   inject(NaifToastService).success('Storage rescan completed');
 *   toasts.critical('Remediation failed');
 *
 *   const id = toasts.show('Live migration · 0%', { object: 'SQL-PRD-01 → HV-DC2-N01', progress: 0 });
 *   toasts.update(id, { message: 'Live migration · 64%', progress: 64 });
 *   toasts.update(id, { type: 'success', message: 'Live migration completed', description: '2 m 14 s',
 *                       progress: undefined, action: { label: 'View', run: () => … } });
 *
 * `show`, `info`, `success`, `warning` and `critical` return the toast's id,
 * which `update`, `dismiss`, `pause` and `resume` take.
 *
 * In the bottom-right corner, 20 px from the edges, newest on top; three
 * at most, the rest behind a "+N more" row (`NaifToastDefaults.overflow`).
 * Without a `duration`, success and info go after `--nf-toast-success`
 * (6 s), warning after `--nf-toast-warning` (10 s); critical stays until
 * dismissed. A toast with an action never times out (WCAG 2.2.1: its action
 * is never taken away by the clock); a running job stays until it has a
 * result. The pointer over a toast, or focus in it, holds its time; so
 * does `pause()`, until `resume()`.
 *
 * Every toast shown is kept in `history` (the newest
 * `NAIF_NOTIFICATION_HISTORY_LIMIT`), unread until marked read.
 *
 * The stack (`naif-toast-outlet`) is made on first use, in `<body>`; place
 * one in the app's shell yourself to keep it in the app's theme and
 * language.
 */
@Injectable({ providedIn: 'root' })
export class NaifToastService {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  private readonly announcer = inject(NaifAnnouncer);
  private config: NaifToastDefaults = { ...inject(NAIF_TOAST_DEFAULTS, { optional: true }) };
  private readonly configured = signal(this.config);
  /** Oldest first, as UIStruct keeps them. */
  private readonly entries = signal<readonly Entry[]>([]);
  private readonly recorded = signal<NaifNotification[]>([]);
  private readonly arrived = signal(0);
  private serial = 0;
  /** The stacks there are, the last placed last: that one shows the toasts. */
  private readonly outlets = signal<readonly NaifToastOutlet[]>([]);
  /** The stack made in `<body>`, while no stack is placed. */
  private made: ComponentRef<NaifToastOutlet> | null = null;
  private gone = false;

  /** The toasts, oldest first. */
  readonly toasts: Signal<NaifToast[]> = computed(() => this.entries().map((e) => this.view(e)));
  /** Every toast shown, oldest first: the newest `NAIF_NOTIFICATION_HISTORY_LIMIT`. */
  readonly history: Signal<NaifNotification[]> = this.recorded.asReadonly();
  /** How many of the history are not read. */
  readonly unreadCount: Signal<number> = computed(() =>
    this.recorded().reduce((n, item) => n + (item.read ? 0 : 1), 0),
  );
  /**
   * The toasts and their handles, newest first, as the outlet draws them.
   * @internal
   */
  readonly drawn: Signal<readonly { toast: NaifToast; ref: NaifToastRef }[]> = computed(() =>
    [...this.entries()].reverse().map((e) => ({ toast: this.view(e), ref: e.ref })),
  );
  /**
   * Counts every toast shown: the outlet raises itself above an open dialog on each.
   * @internal
   */
  readonly arrivals = this.arrived.asReadonly();
  /**
   * The settings in effect.
   * @internal
   */
  readonly settings = this.configured.asReadonly();
  /**
   * The stack that shows the toasts: the one placed last, or the one made
   * in `<body>`. Any other stack is empty, so no toast shows twice.
   * @internal
   */
  readonly inUse: Signal<NaifToastOutlet | null> = computed(() => this.outlets().at(-1) ?? null);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.gone = true;
      for (const e of this.entries()) clearTimeout(e.timer);
      this.dropMade();
    });
  }

  /** Change the settings at run time — the shell gives `overflow` once its task panel exists. */
  configure(defaults: NaifToastDefaults): void {
    this.config = { ...this.config, ...defaults };
    this.configured.set(this.config);
  }

  /** Show the result of the user's work; its id. */
  show(message: string, options: NaifToastOptions = {}): number {
    this.ensureOutlet();
    const id = ++this.serial;
    const ref: NaifToastRef = {
      id,
      update: (changes) => this.update(id, changes),
      dismiss: () => this.dismiss(id),
    };
    const entry: Entry = { id, data: signal({ ...options, message }), ref, holds: new Set() };
    this.entries.update((list) => [...list, entry]);
    this.recorded.update((list) =>
      [
        ...list,
        {
          id,
          type: options.type ?? 'info',
          title: options.title ?? '',
          message,
          timestamp: Date.now(),
          read: false,
        },
      ].slice(-NAIF_NOTIFICATION_HISTORY_LIMIT),
    );
    this.arm(entry);
    this.arrived.update((n) => n + 1);
    this.say(entry.data());
    return id;
  }

  /** An `info` toast; its id. */
  info(message: string, duration?: number): number {
    return this.show(message, { type: 'info', duration });
  }
  /** A `success` toast; its id. */
  success(message: string, duration?: number): number {
    return this.show(message, { type: 'success', duration });
  }
  /** A `warning` toast; its id. */
  warning(message: string, duration?: number): number {
    return this.show(message, { type: 'warning', duration });
  }
  /** A `critical` toast; its id. It stays until dismissed unless given a `duration`. */
  critical(message: string, duration?: number): number {
    return this.show(message, { type: 'critical', duration });
  }

  /**
   * Change a toast in place — a running job becomes its result in the same
   * toast. Its time starts again from its new type.
   */
  update(id: number, changes: NaifToastChanges): void {
    const e = this.find(id);
    if (!e) return;
    const before = e.data();
    e.data.update((d) => ({ ...d, ...changes }));
    this.arm(e);
    const after = e.data();
    const ended = before.progress !== undefined && after.progress === undefined;
    if (ended || SAID.some((k) => before[k] !== after[k])) this.say(after);
  }

  /**
   * Say a toast (K-71): its words in their order, politely; a critical one
   * interrupts. A running job is said when it ends, as its result (§18).
   */
  private say(d: NaifToastOptions & { message: string }): void {
    if (d.progress !== undefined) return;
    const words = [d.title, d.message, d.object, d.description].filter((w) => !!w).join(', ');
    this.announcer.announce(words, d.type === 'critical' ? 'assertive' : 'polite');
  }

  /** Stop a toast's time (WCAG 2.2.1) until `resume()`. */
  pause(id: number): void {
    this.hold(id, 'pause', true);
  }

  /** Let its time go on, with what was left. */
  resume(id: number): void {
    this.hold(id, 'pause', false);
  }

  /** Close one. */
  dismiss(id: number): void {
    const entry = this.find(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.entries.update((list) => list.filter((e) => e !== entry));
  }

  /** Close them all. */
  clear(): void {
    for (const e of this.entries()) clearTimeout(e.timer);
    this.entries.set([]);
  }

  /** Mark one of the history read (the id `show` returned). */
  markRead(id: number): void {
    this.recorded.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  /** Mark the whole history read. */
  markAllRead(): void {
    this.recorded.update((list) => list.map((n) => (n.read ? n : { ...n, read: true })));
  }

  /** Empty the history; toasts on screen stay. */
  clearHistory(): void {
    this.recorded.set([]);
  }

  /**
   * The pointer is over it, or focus is in it: its time stops; off, it goes on.
   * @internal
   */
  hold(id: number, by: 'hover' | 'focus' | 'pause', on: boolean): void {
    const e = this.find(id);
    if (!e) return;
    if (on) {
      if (!e.holds.size && e.timer !== undefined) {
        clearTimeout(e.timer);
        e.timer = undefined;
        e.left = Math.max(0, (e.deadline ?? 0) - Date.now());
      }
      e.holds.add(by);
    } else {
      e.holds.delete(by);
      this.goOn(e);
    }
  }

  /**
   * A toast left the screen while held — pushed behind "+N more", or its
   * stack went: no pointer or focus leaves an element that is gone, so
   * those holds let go and its time goes on (K-13). `pause()` stays.
   * @internal
   */
  release(id: number): void {
    const e = this.find(id);
    if (!e?.holds.size) return;
    e.holds.delete('hover');
    e.holds.delete('focus');
    this.goOn(e);
  }

  /** With no hold left, the time that was left runs on. */
  private goOn(e: Entry): void {
    if (e.holds.size || e.left === undefined) return;
    const ms = e.left;
    e.left = undefined;
    this.start(e, ms);
  }

  /**
   * A stack says it is there. A stack placed in the app (in the shell)
   * takes over from the one made in `<body>`, which goes.
   * @internal
   */
  attach(outlet: NaifToastOutlet): void {
    this.outlets.update((list) => [...list.filter((o) => o !== outlet), outlet]);
    if (this.made && this.made.instance !== outlet) this.dropMade();
  }

  /**
   * A stack goes (its page or shell went). The one placed before it shows
   * the toasts again; with none left, toasts still on screen move to a
   * stack made in `<body>`, so a running job's toast is never lost.
   * @internal
   */
  detach(outlet: NaifToastOutlet): void {
    this.outlets.update((list) => list.filter((o) => o !== outlet));
    queueMicrotask(() => {
      if (!this.gone && this.entries().length) this.ensureOutlet();
    });
  }

  private find(id: number): Entry | undefined {
    return this.entries().find((e) => e.id === id);
  }

  /** The toast as the stack has it: its type, and the time it stays now. */
  private view(e: Entry): NaifToast {
    const data = e.data();
    const toast: NaifToast = {
      ...data,
      id: e.id,
      type: data.type ?? 'info',
      duration: this.lifetime(data) ?? 0,
    };
    return toast;
  }

  /**
   * How long it stays, in ms; null while it runs, when it offers an action,
   * when it is given 0, and when it is critical and given no duration.
   */
  private lifetime(toast: NaifToastContent): number | null {
    if (toast.progress !== undefined || asList(toast.action).length) return null;
    if (typeof toast.duration === 'number') return toast.duration > 0 ? toast.duration : null;
    if (toast.type === 'critical') return null;
    return toast.type === 'warning'
      ? this.token('--nf-toast-warning', FALLBACK_MS.warning)
      : this.token('--nf-toast-success', FALLBACK_MS.success);
  }

  /** A duration token as the theme has it ("6s", "6000ms"), or the spec's value. */
  private token(name: string, fallback: number): number {
    const raw = this.doc.defaultView
      ?.getComputedStyle(this.doc.documentElement)
      .getPropertyValue(name)
      .trim();
    const m = raw ? /^([\d.]+)(ms|s)$/.exec(raw) : null;
    return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : fallback;
  }

  /** (Re)start its time from its type. */
  private arm(e: Entry): void {
    clearTimeout(e.timer);
    e.timer = undefined;
    e.left = undefined;
    const ms = this.lifetime(e.data());
    if (ms === null) return;
    if (e.holds.size) e.left = ms;
    else this.start(e, ms);
  }

  private start(e: Entry, ms: number): void {
    e.deadline = Date.now() + ms;
    e.timer = setTimeout(() => this.dismiss(e.id), ms);
  }

  private ensureOutlet(): void {
    if (this.outlets().length) return;
    this.made = createComponent(NaifToastOutlet, { environmentInjector: this.injector });
    this.doc.body.appendChild(this.made.location.nativeElement);
    this.appRef.attachView(this.made.hostView);
  }

  private dropMade(): void {
    const made = this.made;
    if (!made) return;
    this.made = null;
    const host = made.location.nativeElement as HTMLElement;
    made.destroy();
    host.remove();
  }
}

/**
 * Where the toasts stand: the bottom-right corner, 20 px from the edges,
 * 360 px wide, newest on top, three at most and a "+N more" row (spec §17).
 * It lives in the browser's top layer as a manual popover, raised again
 * with every new toast so it stays above an open dialog; without the
 * Popover API it is `position: fixed` on `--nf-z-toast`. While a modal
 * layer of Naif's is open (modal, confirm, drawer, command palette) and the
 * stack holds a toast, it stands inside that layer, so the page's inertness
 * behind the layer does not take its buttons; it goes back when the layer
 * closes (K-73).
 *
 * `NaifToastService` makes one in `<body>` on first use. To keep the
 * toasts in the app's theme and language, place one in the shell instead
 * (UIStruct `strct-toast-outlet`):
 *
 *   <naif-toast-outlet />
 *
 * The stack is a region named "Notifications" (`ariaLabel`); the toasts
 * are read through `NaifAnnouncer` (K-71). `closeLabel` names every toast's ×. UIStruct's
 * `regionLabel` and `dismissLabel` are the same (K-62).
 *
 * One stack shows the toasts at a time: the one placed last. A placed stack
 * takes over from the one made in `<body>`; when it goes, the one placed
 * before it shows them again, or toasts still on screen move to `<body>`.
 *
 * Its distance from the bottom is `--naif-toasts-bottom` (20 px); the shell
 * of phase 3 sets it to 12 px above the taskbar. Inside a `naif-shell`,
 * while it holds a toast, it is one of the regions F6 walks (after the
 * taskbar), so a toast's action is a key away.
 */
@Component({
  selector: 'naif-toast-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifToastItem, NaifButton],
  template: `<div
    class="naif-toasts__stack"
    role="region"
    [attr.aria-label]="ariaLabel() || regionLabel() || words.notificationsLabel"
  >
    @for (t of visible(); track t.toast.id) {
      <naif-toast
        [toast]="t.toast"
        [closeLabel]="closeLabel() || dismissLabel() || settings().closeLabel || ''"
        (closed)="t.ref.dismiss()"
        (activated)="run(t.ref, $event)"
        (mouseenter)="hold(t.toast.id, 'hover', true)"
        (mouseleave)="hold(t.toast.id, 'hover', false)"
        (focusin)="hold(t.toast.id, 'focus', true)"
        (focusout)="leave($event, t.toast.id)"
        [attr.data-naif-toast]="t.toast.id"
      />
    }
    @if (more() > 0) {
      <div class="naif-layer naif-toasts__more">
        @if (settings().overflow) {
          <button naif-button variant="flat" size="sm" (click)="openOverflow()">
            {{ moreText() }}
          </button>
        } @else {
          <span class="naif-toasts__more-text">{{ moreText() }}</span>
        }
      </div>
    }
  </div>`,
  host: { class: 'naif-toasts' },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The stack: over everything, in the corner. A popover's own look is
         undone — it is a place, not a sheet; each toast is the sheet. */
      .naif-toasts {
        position: fixed;
        inset-block: auto var(--naif-toasts-bottom, 20px);
        inset-inline: auto 20px;
        z-index: var(--nf-z-toast);
        width: min(var(--nf-toast-w), calc(100vw - 40px));
        height: auto;
        margin: 0;
        padding: 0;
        border: 0;
        overflow: visible;
        background: transparent;
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
      }
      /* Two mats meet between toasts: the ground runs unbroken. */
      .naif-toasts__stack {
        display: flex;
        flex-direction: column;
        gap: calc(var(--nf-overlay-mat) * 2);
      }
      .naif-toasts__stack > .naif-toast {
        width: 100%;
      }
      .naif-layer.naif-toasts__more {
        position: relative;
        z-index: auto;
        padding: 2px 8px;
      }
      .naif-toasts__more-text {
        display: block;
        padding: 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
    `,
  ],
})
export class NaifToastOutlet {
  private readonly toasts = inject(NaifToastService);
  protected readonly words = inject(NAIF_TEXT);
  /** The stack's name as a region. Empty: the words' "Notifications". */
  readonly ariaLabel = input('');
  /** UIStruct's name for {@link ariaLabel}. */
  readonly regionLabel = input('');
  /** Every toast's × name. Empty: the settings' `closeLabel`, else the words' "Dismiss". */
  readonly closeLabel = input('');
  /** UIStruct's name for {@link closeLabel}. */
  readonly dismissLabel = input('');
  private readonly shell = inject(NAIF_SHELL_REGIONS, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly popover =
    typeof (this.host as HTMLElement & { showPopover?: unknown }).showPopover === 'function';
  private seen = 0;
  /** Where the stack stood before it moved into a modal layer. */
  private home: Comment | null = null;

  protected readonly settings = this.toasts.settings;
  /** The toasts, when this is the stack in use; another stack stays empty. */
  private readonly items: Signal<readonly { toast: NaifToast; ref: NaifToastRef }[]> = computed(
    () => (this.toasts.inUse() === this ? this.toasts.drawn() : []),
  );
  protected readonly visible = computed(() => this.items().slice(0, VISIBLE));
  protected readonly more = computed(() => this.items().length - VISIBLE);
  protected readonly moreText = computed(() => {
    const label = this.settings().moreLabel;
    return label ? label(this.more()) : `+${this.more()} more`;
  });

  constructor() {
    this.toasts.attach(this);
    if (this.popover) this.host.setAttribute('popover', 'manual');
    this.host.hidden = true;
    afterRenderEffect(() => {
      const count = this.items().length;
      const arrivals = this.toasts.arrivals();
      untracked(() => this.raise(count, arrivals));
    });
    // A modal layer opening or closing moves the stack, and raises it again.
    const unwatch = naifWatchModals(() =>
      untracked(() => this.raise(this.items().length, this.seen)),
    );
    // A toast that leaves the screen while held lets go of its hold; one that
    // held the focus hands it to the newest toast, never to <body>.
    let onScreen = new Set<number>();
    const injector = inject(Injector);
    effect(() => {
      const now = new Set(this.visible().map((t) => t.toast.id));
      const doc = this.host.ownerDocument;
      const focused = doc.activeElement;
      let lostFocus = false;
      for (const id of onScreen) {
        if (now.has(id)) continue;
        untracked(() => this.toasts.release(id));
        const el = this.host.querySelector(`[data-naif-toast="${id}"]`);
        if (el && focused && el.contains(focused)) lostFocus = true;
      }
      onScreen = now;
      if (lostFocus)
        afterNextRender(
          () => this.host.querySelector<HTMLElement>('naif-toast button, naif-toast a')?.focus(),
          { injector },
        );
    });
    // In a shell, the stack is a region F6 reaches while it holds a toast.
    effect(() => {
      const holds = this.items().length > 0;
      untracked(() => {
        if (holds) this.shell?.attachRegion('toasts', this.host);
        else this.shell?.detachRegion('toasts', this.host);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      unwatch();
      this.home?.remove();
      this.home = null;
      for (const id of onScreen) this.toasts.release(id);
      this.toasts.detach(this);
      this.shell?.detachRegion('toasts', this.host);
    });
  }

  /**
   * Shown while it holds toasts; shown anew on each arrival, so it is above
   * an open dialog, and inside the topmost modal layer while one is open.
   */
  private raise(count: number, arrivals: number): void {
    const fresh = arrivals !== this.seen;
    this.seen = arrivals;
    const active = this.host.ownerDocument.activeElement;
    const focusInside = active instanceof HTMLElement && this.host.contains(active);
    const moved = this.follow(count);
    if (!this.popover) {
      this.host.hidden = count === 0;
      if (moved && focusInside) active.focus();
      return;
    }
    this.host.hidden = false;
    // A popover that moves is hidden by the move; it is shown again below.
    const open = this.host.matches(':popover-open');
    if (!count) {
      if (open) this.host.hidePopover();
      return;
    }
    if (open && !fresh) return;
    if (open) this.host.hidePopover();
    this.host.showPopover();
    if (focusInside) active.focus();
  }

  /**
   * `showModal()` makes everything outside the dialog inert, a popover
   * above it too: seen, but neither pointer nor Tab reaches it. So while it
   * holds a toast the stack stands inside the topmost modal layer, last in
   * it (Tab reaches it after the layer's own controls), and goes back to
   * where it stood when none is open or it is empty. True when it moved.
   */
  private follow(count: number): boolean {
    const doc = this.host.ownerDocument;
    const top = count ? naifTopModal(doc) : null;
    if (top) {
      if (this.host.parentNode === top) return false;
      if (!this.home) {
        this.home = doc.createComment(' naif-toasts ');
        this.host.before(this.home);
      }
      top.append(this.host);
      return true;
    }
    const home = this.home;
    if (!home) return false;
    this.home = null;
    // Its place left the page meanwhile: so does the stack.
    if (home.parentNode) home.replaceWith(this.host);
    else this.host.remove();
    return true;
  }

  protected hold(id: number, by: 'hover' | 'focus', on: boolean): void {
    this.toasts.hold(id, by, on);
  }

  /** Focus left the toast — not just moved from one of its buttons to the other. */
  protected leave(event: FocusEvent, id: number): void {
    const toast = event.currentTarget as HTMLElement;
    if (event.relatedTarget instanceof Node && toast.contains(event.relatedTarget)) return;
    this.toasts.hold(id, 'focus', false);
  }

  protected openOverflow(): void {
    this.settings().overflow?.();
  }

  protected run(ref: NaifToastRef, action: NaifToastAction): void {
    action.run(ref);
    if (!action.keepOpen) ref.dismiss();
  }
}
