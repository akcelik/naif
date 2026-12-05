import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  EnvironmentInjector,
  LOCALE_ID,
  Injectable,
  Signal,
  ViewEncapsulation,
  WritableSignal,
  booleanAttribute,
  computed,
  createComponent,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifModal, NaifModalCloseReason, NaifModalFooter } from '@akcelik/naif/modal';

/** One object the action touches: its glyph, its name, where it is. */
export interface NaifConfirmObject {
  /** A Naif icon name, drawn as the object's glyph ("vm", "host", "csv"). */
  glyph: string;
  name: string;
  /** Where it is, in mono on the right: its host, its path. */
  context?: string;
}

/**
 * A confirmation's tone (UIStruct's `StrctConfirmTone`): `critical` is the
 * action that cannot be undone, its button `critical`.
 */
export type NaifConfirmTone = 'default' | 'critical';

/**
 * What a confirmation asks (UIStruct's `StrctConfirmOptions`; spec §17, §7
 * "Yetki ve onay").
 */
export interface NaifConfirmOptions {
  /** A question or the action: "Shut down 2 virtual machines?". Never "Warning" or "Confirm". */
  title: string;
  /** What will happen, in one or two sentences. */
  message: string;
  /**
   * The action's name and count: "Shut down 2 VMs". Never "OK" or "Yes".
   * Without it the outlet's `confirmLabel`, else "Confirm" — and a warning
   * in development, for the button should name the action (spec §17).
   */
  confirmLabel?: string;
  /** `critical`: it cannot be undone, and the action button is `critical`. */
  tone?: NaifConfirmTone;
  /** The objects it touches; past five, the first five and "+N more". */
  objects?: readonly NaifConfirmObject[];
  /** A sentence on the footer's left: "Recorded in the audit log". */
  description?: string;
  /**
   * Destroys data for good: the user types this — the object's name — and
   * the action stays `aria-disabled`, with the reason, until it matches.
   */
  typeToConfirm?: string;
  /** A live change while it is open ("MQ-PRD-01 is already off"), in the watch ink. */
  notice?: string;
  /** Cancel's label; without it the outlet's `cancelLabel`, else "Cancel". */
  cancelLabel?: string;
  /** Where focus goes when it closes; the element focused when it opened by default. */
  opener?: HTMLElement | null;
  /** The theme to draw in; by default the opener's own `color-scheme`, when it is light or dark. */
  colorScheme?: 'light' | 'dark';
}

/**
 * The question on screen with its answer (UIStruct's `StrctConfirmRequest`):
 * what `NaifConfirmService.active` holds. `resolve` answers it and closes
 * it, as `settle` does.
 */
export interface NaifConfirmRequest extends NaifConfirmOptions {
  resolve(ok: boolean): void;
}

/**
 * A confirmation, drawn (spec §17): a small modal whose title is the
 * question, whose body says what will happen and lists the objects, and
 * whose footer holds Cancel and the action. Focus opens on Cancel.
 * `NaifConfirmService` draws one of these for you; place it yourself when it
 * belongs to a template:
 *
 *   <naif-confirm [options]="shutDown" [(open)]="asking" (answered)="…" />
 */
@Component({
  selector: 'naif-confirm',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifModal, NaifModalFooter, NaifButton, NaifIcon, NaifField, NaifInput],
  template: `<naif-modal
    size="sm"
    closeOnEscape
    initialFocus="[data-naif-confirm-cancel]"
    [title]="options().title"
    [closeLabel]="closeLabel()"
    [inline]="inline()"
    [returnFocus]="options().opener"
    [(open)]="open"
    (closed)="onClosed($event)"
  >
    @if (options().message) {
      <p>{{ options().message }}</p>
    }
    <div class="naif-confirm__live" aria-live="polite">
      @if (options().notice) {
        <p class="naif-confirm__notice">
          <span class="naif-confirm__dot" aria-hidden="true"></span>{{ options().notice }}
        </p>
      }
    </div>
    @if (shown().length) {
      <ul class="naif-confirm__objects">
        @for (o of shown(); track $index) {
          <li class="naif-confirm__object">
            <naif-icon class="naif-confirm__glyph" [name]="o.glyph" />
            <span class="naif-confirm__name">{{ o.name }}</span>
            @if (o.context) {
              <span class="naif-confirm__context">{{ o.context }}</span>
            }
          </li>
        }
        @if (more() > 0) {
          <li class="naif-confirm__object naif-confirm__more">
            {{ words.more(count(more())) }}
          </li>
        }
      </ul>
    }
    @if (options().typeToConfirm; as name) {
      <div class="naif-confirm__type">
        <span class="naif-confirm__ask" aria-hidden="true"
          >{{ words.typeToConfirm.head }}<span class="naif-confirm__mono">{{ name }}</span
          >{{ words.typeToConfirm.tail }}</span
        >
        <naif-field [label]="typeLabel()" labelHidden>
          <input
            naif-input
            autocomplete="off"
            spellcheck="false"
            [value]="typed()"
            (input)="typed.set($any($event.target).value)"
            (keydown.enter)="answer(true)"
          />
        </naif-field>
      </div>
    }
    <naif-modal-footer [description]="options().description ?? ''">
      <button naif-button variant="flat" data-naif-confirm-cancel (click)="answer(false)">
        {{ options().cancelLabel || cancelLabel() || words.cancel }}
      </button>
      <button
        naif-button
        data-naif-confirm-action
        [variant]="options().tone === 'critical' ? 'critical' : 'primary'"
        [disabled]="!!blocked()"
        [disabledReason]="blocked()"
        (click)="answer(true)"
      >
        {{ options().confirmLabel || confirmLabel() || words.confirm }}
      </button>
    </naif-modal-footer>
  </naif-modal>`,
  styles: `
    /* The objects: glyph, name, mono context — on row lines, as a list in
       a sheet is (spec §17). */
    .naif-confirm__objects {
      margin: 0;
      padding: 0;
      list-style: none;
      border-top: 1px solid var(--nf-line-row);
    }
    .naif-confirm__object {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 36px;
      border-bottom: 1px solid var(--nf-line-row);
      font: var(--nf-type-control);
      color: var(--nf-text-primary);
    }
    .naif-confirm__glyph {
      flex: none;
      color: var(--nf-text-secondary);
    }
    .naif-confirm__name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .naif-confirm__context {
      margin-inline-start: auto;
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
      white-space: nowrap;
    }
    .naif-confirm__more {
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }

    /* A change while it is open: the watch ink and its dot (spec §17). */
    .naif-modal__body > .naif-confirm__live:empty {
      display: none;
    }
    .naif-confirm__notice {
      margin: 0 0 14px;
      color: var(--nf-status-watch);
      font-weight: 500;
    }
    .naif-confirm__dot {
      display: inline-block;
      width: var(--nf-dot);
      height: var(--nf-dot);
      margin-inline-end: 7px;
      border-radius: 50%;
      background: var(--nf-status-watch);
      vertical-align: 1px;
    }

    /* Type the name: the ask, then the field. */
    .naif-confirm__type {
      margin-top: 18px;
    }
    .naif-confirm__ask {
      display: block;
      margin-bottom: 6px;
      font: var(--nf-type-meta);
      color: var(--nf-text-secondary);
    }
    .naif-confirm__mono {
      font: var(--nf-type-mono);
      color: var(--nf-text-primary);
    }

    @media (forced-colors: active) {
      .naif-confirm__dot {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class NaifConfirmDialog {
  /** What it asks. */
  readonly options = input.required<NaifConfirmOptions>();
  /** Open or closed; `NaifConfirmService` opens it for you. */
  readonly open = model(false);
  /** Drawn open in the page, not modal: documentation only. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** The action's label where `options` gives none; "Confirm" when this is empty too. */
  readonly confirmLabel = input('');
  /** Cancel's label where `options` gives none; "Cancel" when this is empty too. */
  readonly cancelLabel = input('');
  /** The ×'s name; "Close" when empty. */
  readonly closeLabel = input('');
  /** The answer, once it has closed: true for the action, false for anything else. */
  readonly answered = output<boolean>();

  protected readonly typed = signal('');
  private readonly modal = viewChild.required(NaifModal);
  private accepted = false;

  protected readonly shown = computed(() => (this.options().objects ?? []).slice(0, 5));
  protected readonly more = computed(() => (this.options().objects?.length ?? 0) - 5);
  protected readonly words = inject(NAIF_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  protected readonly count = (n: number) => this.numbers.format(n);
  protected readonly typeLabel = computed(() => {
    const ask = this.words.typeToConfirm;
    return `${ask.head}${this.options().typeToConfirm}${ask.tail}`;
  });
  protected readonly matches = computed(() => {
    const name = this.options().typeToConfirm;
    return !name || this.typed().trim() === name;
  });
  /** Why the action cannot run yet; empty when it can. */
  protected readonly blocked = computed(() => (this.matches() ? '' : this.typeLabel()));

  constructor() {
    // Each opening starts with an empty name.
    effect(() => {
      if (this.open()) untracked(() => this.typed.set(''));
    });
    effect(() => {
      if (typeof ngDevMode === 'undefined' || !ngDevMode) return;
      if (this.open() && !this.options().confirmLabel && !this.confirmLabel()) {
        naifWarn(
          'naif-confirm',
          'No confirmLabel: the button says "Confirm". Name the action and its count — "Shut down 2 VMs" (spec §17).',
        );
      }
    });
  }

  /** Close it as Cancel would. */
  dismiss(): void {
    this.answer(false);
  }

  protected answer(value: boolean): void {
    if (value && !this.matches()) return;
    this.accepted = value;
    this.modal().close(value ? 'action' : 'cancel');
  }

  protected onClosed(reason: NaifModalCloseReason): void {
    const value = this.accepted && reason === 'action';
    this.accepted = false;
    this.answered.emit(value);
  }
}

/** An open confirmation: its answer, and a hand on it while it is open. */
export interface NaifConfirmRef {
  /** True when the action was chosen; false for Cancel, ×, Esc or `close()`. */
  readonly result: Promise<boolean>;
  /**
   * Change it while it is open — live data goes on (spec §17): a VM in the
   * list turned off, so say so in `notice` and give the action its new count.
   */
  update(changes: Partial<NaifConfirmOptions>): void;
  /** Close it as Cancel would. */
  close(): void;
}

/** "light" or "dark" when an element is drawn in exactly one of them. */
function schemeOf(el: Element | null | undefined): 'light' | 'dark' | undefined {
  const view = el?.ownerDocument.defaultView;
  if (!el || !view) return undefined;
  const words = view.getComputedStyle(el).colorScheme?.split(/\s+/) ?? [];
  const light = words.includes('light');
  const dark = words.includes('dark');
  return light === dark ? undefined : dark ? 'dark' : 'light';
}

/** The question waiting for its answer. */
interface Pending {
  readonly options: WritableSignal<NaifConfirmOptions>;
  readonly resolve: (ok: boolean) => void;
  /** Drawn in `<body>`: close it, and say what changed. */
  dismiss?: () => void;
  render?: (options: NaifConfirmOptions) => void;
}

/**
 * Asks before an action that touches production or cannot be undone
 * (UIStruct's `StrctConfirmService`; spec §7, §17):
 *
 *   const ok = await inject(NaifConfirmService).confirm({
 *     title: 'Shut down 2 virtual machines?',
 *     message: 'The guest OS receives a shutdown request. …',
 *     confirmLabel: 'Shut down 2 VMs',
 *     tone: 'critical',
 *     objects: [{ glyph: 'vm', name: 'JUMP-ADM-02', context: 'HV-DC2-N01' }, …],
 *     description: 'Recorded in the audit log',
 *   });
 *
 * The title is a question or the action, never "Warning" or "Confirm"; the
 * action button carries the action's name and count, never "OK" or "Yes";
 * focus opens on Cancel. For an action that destroys data for good — a VM
 * with its disks, a node out of its cluster, a checkpoint tree — give
 * `typeToConfirm` the object's name.
 *
 * One question at a time: a new one answers the one before `false`.
 * `settle()` answers from outside, `active` is the question on screen.
 * `open()` returns a handle for live changes while it is asked; `confirm()`
 * only the answer.
 *
 * With a `<naif-confirm-outlet />` on the page the question is drawn there,
 * with the outlet's labels. Without one it is created in `<body>`, in the
 * theme (`color-scheme`) and the language of the element that asked, so it
 * reads as part of it.
 */
@Injectable({ providedIn: 'root' })
export class NaifConfirmService {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly doc = inject(DOCUMENT);
  private readonly pending = signal<Pending | null>(null);
  private outlets = 0;

  /** The question on screen, if any, and its answer: `resolve` answers it and closes it. */
  readonly active: Signal<NaifConfirmRequest | null> = computed(() => {
    const pending = this.pending();
    if (!pending) return null;
    return {
      ...pending.options(),
      resolve: (ok: boolean) => {
        if (this.pending() === pending) this.settle(ok);
      },
    };
  });

  /** Ask; true when the action was chosen. */
  confirm(options: NaifConfirmOptions): Promise<boolean> {
    return this.open(options).result;
  }

  /** Answer the question on screen and close it. */
  settle(result: boolean): void {
    const pending = this.pending();
    if (!pending) return;
    this.pending.set(null);
    pending.resolve(result);
    pending.dismiss?.();
  }

  /** Ask, keeping a hand on the question while it is open. */
  open(options: NaifConfirmOptions): NaifConfirmRef {
    this.settle(false);
    const active = this.doc.activeElement;
    const opener =
      options.opener ?? (active instanceof HTMLElement && active !== this.doc.body ? active : null);
    let resolve: (ok: boolean) => void = () => undefined;
    const result = new Promise<boolean>((done) => (resolve = done));
    const pending: Pending = { options: signal({ ...options, opener }), resolve };
    this.pending.set(pending);
    if (!this.outlets) this.draw(pending);
    return {
      result,
      update: (changes) => {
        if (this.pending() !== pending) return;
        pending.options.update((current) => ({ ...current, ...changes }));
        pending.render?.(pending.options());
      },
      close: () => {
        if (this.pending() === pending) this.settle(false);
      },
    };
  }

  /**
   * An outlet came or went: questions are drawn there while one is on the page.
   * @internal
   */
  ɵoutlet(change: 1 | -1): void {
    this.outlets += change;
  }

  /** No outlet: the question is drawn in `<body>`, as the element that asked. */
  private draw(pending: Pending): void {
    const options = pending.options();
    const ref = createComponent(NaifConfirmDialog, { environmentInjector: this.injector });
    const host = ref.location.nativeElement as HTMLElement;
    const scheme = options.colorScheme ?? schemeOf(options.opener);
    if (scheme) host.style.setProperty('color-scheme', scheme);
    const lang = options.opener?.closest('[lang]')?.getAttribute('lang');
    if (lang) host.setAttribute('lang', lang);
    ref.setInput('options', options);
    ref.setInput('open', true);
    this.doc.body.appendChild(host);
    this.appRef.attachView(ref.hostView);

    let done = false;
    pending.render = (next) => ref.setInput('options', next);
    pending.dismiss = () => {
      if (!done) ref.instance.dismiss();
    };
    const sub = ref.instance.answered.subscribe((value) => {
      done = true;
      sub.unsubscribe();
      this.appRef.detachView(ref.hostView);
      ref.destroy();
      host.remove();
      if (this.pending() === pending) {
        this.pending.set(null);
        pending.resolve(value);
      }
    });
  }
}

/**
 * Where `NaifConfirmService` draws its questions (UIStruct's
 * `strct-confirm-outlet`): placed once, near the app's root, it gives every
 * question the app's own words for the buttons.
 *
 *   <naif-confirm-outlet cancelLabel="Vazgeç" />
 *
 * Without an outlet the service draws in `<body>` and the words come from
 * `NaifText`. Either way focus opens on Cancel and goes back to what asked.
 */
@Component({
  selector: 'naif-confirm-outlet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifConfirmDialog],
  template: `@if (shown(); as options) {
    <naif-confirm
      [options]="options"
      [open]="asking()"
      [confirmLabel]="confirmLabel()"
      [cancelLabel]="cancelLabel()"
      [closeLabel]="closeLabel()"
      (answered)="service.settle($event)"
    />
  }`,
})
export class NaifConfirmOutlet {
  /** The action's label where a question gives none; say the action in each question instead (spec §17). */
  readonly confirmLabel = input('');
  /** Cancel's label where a question gives none; "Cancel" when empty. */
  readonly cancelLabel = input('');
  /** The ×'s name; "Close" when empty. */
  readonly closeLabel = input('');

  protected readonly service = inject(NaifConfirmService);
  protected readonly asking = computed(() => this.service.active() !== null);
  /** The question on screen; the last one stays while its dialog closes. */
  protected readonly shown = linkedSignal<NaifConfirmOptions | null, NaifConfirmOptions | null>({
    source: this.service.active,
    computation: (next, previous) => next ?? previous?.value ?? null,
  });

  constructor() {
    this.service.ɵoutlet(1);
    inject(DestroyRef).onDestroy(() => this.service.ɵoutlet(-1));
  }
}
