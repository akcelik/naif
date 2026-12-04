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
import { NaifButton } from '@akcelik/naif/button';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { ɵNAIF_SHELL_REGIONS as NAIF_SHELL_REGIONS } from '@akcelik/naif/core';

/** A result's tone: the dot's colour and the time it stays. */
export type NaifToastTone = 'ok' | 'info' | 'watch' | 'critical';

/** Something to do about the result: "View", "Retry", "Details". */
export interface NaifToastAction {
  label: string;
  run: (toast: NaifToastRef) => void;
  /** Keep the toast after running; by default it closes. */
  keepOpen?: boolean;
}

/** One toast: the result of work the user started (spec §17). */
export interface NaifToastOptions {
  tone: NaifToastTone;
  /** What happened: "Storage rescan completed", "Live migration · 64%". */
  title: string;
  /** A line under it, in the second ink: "4.1 s", "guest is powered off". */
  meta?: string;
  /** The object's name, in mono before the meta: "DC2.TnD.VG.01". */
  object?: string;
  /**
   * One action is a quiet button beside the title; several are a row under
   * the meta, the first on a plate ("Retry"), the rest quiet ("Details").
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

/** A toast on screen: change it as the job goes on, or close it. */
export interface NaifToastRef {
  readonly id: number;
  /**
   * Change it in place. A running job becomes its result in the same toast,
   * never in a new one: `update({ tone: 'ok', title: '…completed', progress: undefined })`.
   * Its time starts again from the new tone.
   */
  update(changes: Partial<NaifToastOptions>): void;
  close(): void;
}

/** The toasts' settings, app-wide: `provideNaifToasts({ … })`. */
export interface NaifToastsConfig {
  /**
   * Called by the "+N more" row under the stack. Past three toasts the rest
   * wait there; the row leads to the task panel (spec §17, §18), so give it
   * the function that opens it. Without one the row is words, not a button.
   */
  overflow?: () => void;
  /** The close button's accessible name; "Dismiss". */
  closeLabel?: string;
  /** The row's words; "+N more". */
  moreLabel?: (count: number) => string;
}

export const NAIF_TOASTS_CONFIG = new InjectionToken<NaifToastsConfig>('NAIF_TOASTS_CONFIG');

/** Settings for every toast of the app. */
export function provideNaifToasts(config: NaifToastsConfig): Provider {
  return { provide: NAIF_TOASTS_CONFIG, useValue: config };
}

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
 * One toast, drawn (spec §17): a layer — sheet and mat, no edge — with an
 * 8 px status dot, the title at 13/500, a meta line at 12 in the second ink
 * (the object's name in mono), the action and the ×. A running job draws a
 * 2 px accent line on its bottom edge. `NaifToasts` puts these in the
 * corner; place one yourself only to show it (documentation):
 *
 *   <naif-toast [toast]="{ tone: 'ok', title: 'Storage rescan completed', object: 'DC2.TnD.VG.01', meta: '4.1 s' }" />
 *
 * `role="status"`, polite; a critical one `role="alert"`. While the job runs
 * the toast is `aria-busy`, so its percentages are not read out — only the
 * result is (spec §18).
 */
@Component({
  selector: 'naif-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<span class="naif-toast__dot" aria-hidden="true"></span>
    <div class="naif-toast__text">
      <p class="naif-toast__title">{{ toast().title }}</p>
      @if (toast().object || toast().meta) {
        <p class="naif-toast__meta">
          @if (toast().object) {
            <span class="naif-toast__object">{{ toast().object }}</span>
          }
          @if (toast().object && toast().meta) {
            ·
          }
          {{ toast().meta }}
        </p>
      }
      @if (actions().length > 1) {
        <div class="naif-toast__actions">
          @for (a of actions(); track $index) {
            <button
              naif-button
              size="s"
              [variant]="$first ? 'secondary' : 'quiet'"
              (click)="acted.emit(a)"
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
        variant="quiet"
        size="s"
        (click)="acted.emit(actions()[0])"
      >
        {{ actions()[0].label }}
      </button>
    }
    <button
      naif-button
      class="naif-toast__button"
      variant="ghost"
      size="s"
      icon="close"
      iconOnly
      [attr.aria-label]="closeLabel() || words.dismiss"
      (click)="dismissed.emit()"
    ></button>
    @if (running()) {
      <span class="naif-toast__track">
        <span
          class="naif-toast__line"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="percent()"
          [attr.aria-label]="toast().title"
          [class.naif-toast__line--indeterminate]="percent() === null"
          [style.width.%]="percent()"
        ></span>
      </span>
    }`,
  host: {
    class: 'naif-layer naif-toast',
    '[class.naif-toast--ok]': "toast().tone === 'ok'",
    '[class.naif-toast--info]': "toast().tone === 'info'",
    '[class.naif-toast--watch]': "toast().tone === 'watch'",
    '[class.naif-toast--critical]': "toast().tone === 'critical'",
    '[attr.role]': "toast().tone === 'critical' ? 'alert' : 'status'",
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
      /* The tone's ink: the dot, and the title past the threshold. */
      .naif-toast {
        --naif-toast-ink: var(--nf-accent);
      }
      .naif-toast--ok {
        --naif-toast-ink: var(--nf-status-ok);
      }
      .naif-toast--watch {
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
      .naif-toast--watch .naif-toast__title,
      .naif-toast--critical .naif-toast__title {
        color: var(--naif-toast-ink);
      }
      .naif-toast__meta {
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
export class NaifToast {
  /** What it says. */
  readonly toast = input.required<NaifToastOptions>();
  /** The ×'s accessible name. Empty: the words' "Dismiss". */
  readonly closeLabel = input('');
  protected readonly words = inject(NAIF_TEXT);
  /** The × was pressed. */
  readonly dismissed = output<void>();
  /** An action's button was pressed. */
  readonly acted = output<NaifToastAction>();

  protected readonly actions = computed(() => asList(this.toast().action));
  protected readonly running = computed(() => this.toast().progress !== undefined);
  protected readonly percent = computed(() => {
    const p = this.toast().progress;
    return typeof p === 'number' ? Math.max(0, Math.min(100, p)) : null;
  });
}

/** One toast in the stack, as the outlet reads it. */
export interface NaifToastItem {
  readonly id: number;
  readonly toast: NaifToastOptions;
  readonly ref: NaifToastRef;
}

interface Entry {
  readonly id: number;
  readonly data: WritableSignal<NaifToastOptions>;
  readonly ref: NaifToastRef;
  timer?: ReturnType<typeof setTimeout>;
  deadline?: number;
  /** Time left while held by the pointer or focus. */
  left?: number;
  readonly holds: Set<'hover' | 'focus'>;
}

/**
 * Toasts: the result of work the user started — a rescan, a live
 * migration, a remediation — and nothing else (spec §17, CLAUDE.md).
 * Alarms, system events and other people's work are never toasts: they go
 * to the taskbar and the alarm list, so notifications do not tire.
 *
 *   const t = toasts.show({ tone: 'info', title: 'Live migration · 0%',
 *                           object: 'SQL-PRD-01 → HV-DC2-N01', progress: 0 });
 *   t.update({ title: 'Live migration · 64%', progress: 64 });
 *   t.update({ tone: 'ok', title: 'Live migration completed', meta: '2 m 14 s',
 *              progress: undefined, action: { label: 'View', run: () => … } });
 *
 * In the bottom-right corner, 20 px from the edges, newest on top; three
 * at most, the rest behind a "+N more" row (`NaifToastsConfig.overflow`).
 * ok and info go after `--nf-toast-success` (6 s), watch after
 * `--nf-toast-warning` (10 s); critical stays until closed, and so does a
 * toast with an action (WCAG 2.2.1: its action is never taken away by the
 * clock); a running job stays until it has a result. The pointer over a
 * toast, or focus in it, holds its time.
 *
 * The stack (`naif-toast-outlet`) is made on first use, in `<body>`; place
 * one in the app's shell yourself to keep it in the app's theme and
 * language.
 */
@Injectable({ providedIn: 'root' })
export class NaifToasts {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  private config: NaifToastsConfig = { ...inject(NAIF_TOASTS_CONFIG, { optional: true }) };
  private readonly configured = signal(this.config);
  private readonly entries = signal<readonly Entry[]>([]);
  private readonly arrived = signal(0);
  private serial = 0;
  /** The stacks there are, the last placed last: that one shows the toasts. */
  private readonly outlets = signal<readonly NaifToastOutlet[]>([]);
  /** The stack made in `<body>`, while no stack is placed. */
  private made: ComponentRef<NaifToastOutlet> | null = null;
  private gone = false;

  /** The toasts, newest first. */
  readonly items: Signal<readonly NaifToastItem[]> = computed(() =>
    this.entries().map((e) => ({ id: e.id, toast: e.data(), ref: e.ref })),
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
   * @internal The stack that shows the toasts: the one placed last, or the
   * one made in `<body>`. Any other stack is empty, so no toast shows twice.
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
  configure(config: NaifToastsConfig): void {
    this.config = { ...this.config, ...config };
    this.configured.set(this.config);
  }

  /** Show the result of the user's work. */
  show(options: NaifToastOptions): NaifToastRef {
    this.ensureOutlet();
    const id = ++this.serial;
    const ref: NaifToastRef = {
      id,
      update: (changes) => this.update(id, changes),
      close: () => this.close(id),
    };
    const entry: Entry = { id, data: signal({ ...options }), ref, holds: new Set() };
    this.entries.update((list) => [entry, ...list]);
    this.arm(entry);
    this.arrived.update((n) => n + 1);
    return ref;
  }

  /** Close one. */
  close(id: number): void {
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

  /**
   * The pointer is over it, or focus is in it: its time stops; off, it goes on.
   * @internal
   */
  hold(id: number, by: 'hover' | 'focus', on: boolean): void {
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
      if (!e.holds.size && e.left !== undefined) {
        const ms = e.left;
        e.left = undefined;
        this.start(e, ms);
      }
    }
  }

  /**
   * @internal A toast left the screen while held — pushed behind "+N more",
   * or its stack went: no pointer or focus leaves an element that is gone,
   * so its holds let go and its time goes on (K-13).
   * @internal
   */
  release(id: number): void {
    const e = this.find(id);
    if (!e?.holds.size) return;
    e.holds.clear();
    if (e.left !== undefined) {
      const ms = e.left;
      e.left = undefined;
      this.start(e, ms);
    }
  }

  /**
   * @internal A stack says it is there. A stack placed in the app (in the
   * shell) takes over from the one made in `<body>`, which goes.
   * @internal
   */
  attach(outlet: NaifToastOutlet): void {
    this.outlets.update((list) => [...list.filter((o) => o !== outlet), outlet]);
    if (this.made && this.made.instance !== outlet) this.dropMade();
  }

  /**
   * @internal A stack goes (its page or shell went). The one placed before
   * it shows the toasts again; with none left, toasts still on screen move
   * to a stack made in `<body>`, so a running job's toast is never lost.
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

  private update(id: number, changes: Partial<NaifToastOptions>): void {
    const e = this.find(id);
    if (!e) return;
    e.data.update((d) => ({ ...d, ...changes }));
    this.arm(e);
  }

  /** How long it stays, in ms; null while it runs, when it is critical or offers an action. */
  private lifetime(toast: NaifToastOptions): number | null {
    if (toast.progress !== undefined || toast.tone === 'critical' || asList(toast.action).length)
      return null;
    return toast.tone === 'watch'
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

  /** (Re)start its time from its tone. */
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
    e.timer = setTimeout(() => this.close(e.id), ms);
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
 * Popover API it is `position: fixed` on `--nf-z-toast`.
 *
 * `NaifToasts` makes one in `<body>` on first use. To keep the toasts in the
 * app's theme and language, place one in the shell instead:
 *
 *   <naif-toast-outlet />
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
  imports: [NaifToast, NaifButton],
  template: `<div class="naif-toasts__stack">
    @for (t of visible(); track t.id) {
      <naif-toast
        [toast]="t.toast"
        [closeLabel]="settings().closeLabel ?? 'Dismiss'"
        (dismissed)="t.ref.close()"
        (acted)="run(t, $event)"
        (mouseenter)="hold(t.id, 'hover', true)"
        (mouseleave)="hold(t.id, 'hover', false)"
        (focusin)="hold(t.id, 'focus', true)"
        (focusout)="leave($event, t.id)"
        [attr.data-naif-toast]="t.id"
      />
    }
    @if (more() > 0) {
      <div class="naif-layer naif-toasts__more">
        @if (settings().overflow) {
          <button naif-button variant="quiet" size="s" (click)="openOverflow()">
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
  private readonly toasts = inject(NaifToasts);
  private readonly shell = inject(NAIF_SHELL_REGIONS, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly popover =
    typeof (this.host as HTMLElement & { showPopover?: unknown }).showPopover === 'function';
  private seen = 0;

  protected readonly settings = this.toasts.settings;
  /** The toasts, when this is the stack in use; another stack stays empty. */
  private readonly items: Signal<readonly NaifToastItem[]> = computed(() =>
    this.toasts.inUse() === this ? this.toasts.items() : [],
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
    // A toast that leaves the screen while held lets go of its hold; one that
    // held the focus hands it to the newest toast, never to <body>.
    let onScreen = new Set<number>();
    const injector = inject(Injector);
    effect(() => {
      const now = new Set(this.visible().map((t) => t.id));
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
      for (const id of onScreen) this.toasts.release(id);
      this.toasts.detach(this);
      this.shell?.detachRegion('toasts', this.host);
    });
  }

  /** Shown while it holds toasts; shown anew on each arrival, so it is above an open dialog. */
  private raise(count: number, arrivals: number): void {
    const fresh = arrivals !== this.seen;
    this.seen = arrivals;
    if (!this.popover) {
      this.host.hidden = count === 0;
      return;
    }
    this.host.hidden = false;
    const open = this.host.matches(':popover-open');
    if (!count) {
      if (open) this.host.hidePopover();
      return;
    }
    if (open && !fresh) return;
    const active = this.host.ownerDocument.activeElement;
    const focusInside = active instanceof HTMLElement && this.host.contains(active);
    if (open) this.host.hidePopover();
    this.host.showPopover();
    if (focusInside) active.focus();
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

  protected run(item: NaifToastItem, action: NaifToastAction): void {
    action.run(item.ref);
    if (!action.keepOpen) item.ref.close();
  }
}
