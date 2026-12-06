import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  type InputSignal,
} from '@angular/core';
import { NaifAvatar } from '@akcelik/naif/avatar';
import { NaifButton } from '@akcelik/naif/button';
import type { NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NAIF_TEXT, naifMoment } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A boolean input that can also be left unset, so a compatibility name can stand in. */
function optionalBoolean(value: unknown): boolean | undefined {
  return value === undefined || value === null ? undefined : booleanAttribute(value);
}

/** Who wrote a message (UIStruct `StrctChatAuthor`). */
export type NaifChatAuthor = 'user' | 'assistant' | 'system';

/** A quiet row under a message — copy, a status ("Stopped"), a fold ("Used 3 tools"). */
@Directive({ selector: '[naifChatMessageActions]' })
export class NaifChatMessageActions {}

/** A card a message carries — an action to approve, a result to read. */
@Directive({ selector: '[naifChatAttachment]', host: { class: 'naif-chat__attachment' } })
export class NaifChatAttachment {}

/**
 * A conversation: a thread of messages from two authors or more — an
 * assistant's panel, built from the library as every other panel is
 * (UIStruct `strct-chat-thread`, decision K-55):
 *
 *   <naif-chat-thread [loading]="thinking()" label="Assistant conversation">
 *     <naif-chat-message author="user">Why is HV-DC2-N05 critical?</naif-chat-message>
 *     <naif-chat-message author="assistant" avatarIcon="ai">…</naif-chat-message>
 *   </naif-chat-thread>
 *
 * - A `role="log"`, polite: a new message is said once; a streaming reply
 *   when it is done, not word by word.
 * - It scrolls itself and keeps the newest message in view — unless the
 *   reader scrolled up to read; back at the end, it follows again.
 * - While the assistant composes (`loading`), its words and the 2 px loading
 *   line stand after the last message: no bouncing dots, the loading line
 *   is the one thing that moves.
 */
@Component({
  selector: 'naif-chat-thread',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifLoadingLine],
  template: `<div class="naif-chat__list"><ng-content /></div>
    @if (isLoading()) {
      <div class="naif-chat__typing" role="status">
        <span class="naif-chat__typing-words">{{ typingText() }}</span>
        <naif-loading-line
          class="naif-chat__typing-line"
          aria-hidden="true"
          [active]="true"
          [delayed]="false"
          [label]="typingText()"
        />
      </div>
    }`,
  host: {
    class: 'naif-chat',
    role: 'log',
    'aria-live': 'polite',
    'aria-relevant': 'additions',
    '[attr.aria-label]': 'label() || text.chatLabel',
    '[attr.aria-busy]': 'isLoading() ? "true" : null',
    '(scroll)': 'onScroll()',
  },
  styles: [
    `
      .naif-chat {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-height: 0;
        padding: 16px;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .naif-chat__list {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      /* The assistant composing: its words, small and quiet, over the line. */
      .naif-chat__typing {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 240px;
        padding-inline-start: 36px;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class NaifChatThread {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly text = inject(NAIF_TEXT);

  /** The assistant is composing: its words and the loading line after the last message. */
  readonly loading = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** UIStruct's name for {@link loading}. */
  readonly busy = input(false, { transform: booleanAttribute });
  protected readonly isLoading = computed(() => this.loading() ?? this.busy());
  /** The thread's name. Empty: the words' "Conversation". */
  readonly label = input('');
  /** What it says while the assistant composes. Empty: the words' "Assistant is typing". */
  readonly typingLabel = input('');
  /** Keep the newest message in view, unless the reader scrolled away. */
  readonly autoScroll = input(true, { transform: booleanAttribute });

  protected readonly typingText = computed(() => this.typingLabel() || this.text.chatTyping);
  /** False once the reader scrolls away from the end; true again there. */
  private readonly atEnd = signal(true);

  constructor() {
    afterNextRender(() => {
      this.scrollToEnd();
      // A new message, or a streaming one growing, changes the list's
      // height, and nothing else says so.
      if (typeof ResizeObserver === 'undefined') return;
      const list = this.host.querySelector('.naif-chat__list');
      if (!list) return;
      const watch = new ResizeObserver(() => {
        if (this.autoScroll() && this.atEnd()) this.scrollToEnd();
      });
      watch.observe(list);
      this.destroyRef.onDestroy(() => watch.disconnect());
    });
    effect(() => {
      this.isLoading();
      if (this.autoScroll() && this.atEnd()) queueMicrotask(() => this.scrollToEnd());
    });
  }

  protected onScroll(): void {
    const el = this.host;
    this.atEnd.set(el.scrollHeight - el.scrollTop - el.clientHeight < 24);
  }

  /** Go to the newest message. */
  scrollToEnd(): void {
    this.host.scrollTop = this.host.scrollHeight;
  }
}

/**
 * One message of a {@link NaifChatThread} (UIStruct `strct-chat-message`): an
 * `article` named by its author, with the author's mark, the content and
 * any card it carries.
 *
 * - The user's message stands at the end on the plate (K-8's tone); the
 *   assistant's is text on the sheet, at the start; a system line is small,
 *   quiet and centred, with no mark.
 * - The mark is the author's `naif-avatar` (sm): the initials, or an icon
 *   (`avatarIcon`; an assistant is an icon).
 * - The time is the user's time zone, its UTC instant in the tooltip.
 * - A streaming reply carries the loading line under it, in place of a
 *   blinking caret.
 */
@Component({
  selector: 'naif-chat-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifAvatar, NaifLoadingLine, NaifTooltip],
  template: `@if (author() !== 'system') {
      <span class="naif-chat-message__avatar" aria-hidden="true">
        <naif-avatar size="sm" [name]="displayName()" [icon]="avatarIcon()" />
      </span>
    }
    <div class="naif-chat-message__body">
      @if (author() !== 'system' && (name() || moment())) {
        <div class="naif-chat-message__meta">
          @if (name()) {
            <span class="naif-chat-message__name">{{ name() }}</span>
          }
          @if (moment(); as m) {
            <time class="naif-chat-message__time" [attr.datetime]="m.iso" [naifTooltip]="m.iso">{{
              m.local
            }}</time>
          }
        </div>
      }
      <div class="naif-chat-message__bubble"><ng-content /></div>
      @if (streaming()) {
        <naif-loading-line
          class="naif-chat-message__streaming"
          [active]="true"
          [delayed]="false"
          [label]="displayName()"
        />
      }
      <ng-content select="[naifChatAttachment]" />
      <!-- naif-msg__actions: UIStruct's class, a hook (K-69). -->
      <div class="naif-chat-message__actions naif-msg__actions">
        <ng-content select="[naifChatMessageActions]" />
      </div>
    </div>`,
  host: {
    class: 'naif-chat-message',
    role: 'article',
    '[attr.data-author]': 'author()',
    '[attr.aria-label]': 'displayName()',
    '[attr.aria-busy]': 'streaming() ? "true" : null',
  },
  styles: [
    `
      .naif-chat-message {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        min-width: 0;
      }
      .naif-chat-message[data-author='user'] {
        flex-direction: row-reverse;
      }
      .naif-chat-message[data-author='system'] {
        justify-content: center;
      }
      /* The author's mark: the avatar, small (UIStruct's strct-avatar sm), for
         the eye; the name beside it says who wrote. */
      .naif-chat-message__avatar {
        display: inline-flex;
        flex: none;
      }
      .naif-chat-message__body {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        min-width: 0;
        max-width: min(640px, 85%);
      }
      .naif-chat-message[data-author='user'] .naif-chat-message__body {
        align-items: flex-end;
      }
      .naif-chat-message__meta {
        display: flex;
        align-items: baseline;
        gap: 8px;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-chat-message__name {
        font-weight: 600;
        color: var(--nf-text-secondary);
      }
      .naif-chat-message__time {
        font-family: var(--nf-font-mono);
      }
      .naif-chat-message__bubble {
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-chat-message__bubble > :first-child {
        margin-top: 0;
      }
      .naif-chat-message__bubble > :last-child {
        margin-bottom: 0;
      }
      .naif-chat-message[data-author='user'] .naif-chat-message__bubble {
        padding-block: 8px;
        padding-inline: 12px;
        background: var(--nf-fill-plate);
      }
      .naif-chat-message[data-author='system'] .naif-chat-message__body {
        align-items: center;
      }
      .naif-chat-message[data-author='system'] .naif-chat-message__bubble {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
        text-align: center;
      }
      .naif-chat-message__streaming {
        width: 120px;
      }
      .naif-chat-message__actions:empty {
        display: none;
      }
      .naif-chat-message__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .naif-chat__attachment {
        display: block;
        align-self: stretch;
        margin-block-start: 4px;
      }
      @media (forced-colors: active) {
        .naif-chat-message[data-author='user'] .naif-chat-message__bubble {
          border: 1px solid CanvasText;
        }
      }
    `,
  ],
})
export class NaifChatMessage {
  private readonly locale = inject(LOCALE_ID);
  private readonly text = inject(NAIF_TEXT);

  /** Who wrote it. */
  readonly author = input<NaifChatAuthor>('assistant');
  /** The author's name, over the message. */
  readonly name = input('');
  /** An icon in the mark in place of initials: an assistant is an icon. */
  readonly avatarIcon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** The reply is still arriving. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** When it was sent. */
  readonly time = input<Date | null>(null);
  /** How the time reads. Unset: in the user's time zone, as every Naif time. */
  readonly timeFormat = input<((d: Date) => string) | null>(null);
  /** Each author's name when it has none of its own. Unset: the words' "You", "Assistant", "System". */
  readonly authorNames = input<Record<NaifChatAuthor, string> | null>(null);

  protected readonly displayName = computed(
    () => this.name() || (this.authorNames() ?? this.text.chatAuthors)[this.author()],
  );
  protected readonly moment = computed(() => {
    const at = this.time();
    const m = naifMoment(at, this.locale);
    if (!at || !m) return null;
    const custom = this.timeFormat();
    return custom ? { local: custom(at), iso: m.iso } : m;
  });
}

let composerCounter = 0;

/**
 * The box the user writes in (UIStruct `strct-chat-composer`): it grows with
 * the text up to `maxRows`, sends on Enter, breaks a line on Shift+Enter —
 * and never sends mid-composition, so an IME's Enter takes the candidate.
 *
 * - Felt, not drawn (K-8): one plate round the field and its button; the
 *   pointer darkens it, writing in it brings the accent's quiet plate.
 * - The button sends (primary, an arrow up); while a reply streams
 *   (`loading`) it is Stop, and the draft stays open to write the next
 *   question. `disabled` stops the writing too.
 */
@Component({
  selector: 'naif-chat-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifTooltip],
  template: `<label class="naif-chat-composer__label" [attr.for]="inputId">{{
      label() || text.chatMessage
    }}</label>
    <div class="naif-chat-composer__plate">
      <textarea
        class="naif-chat-composer__input"
        rows="1"
        [id]="inputId"
        [placeholder]="placeholder()"
        [disabled]="disabled()"
        [value]="value()"
        [style.max-height]="'calc(' + maxRows() + ' * 1lh + 12px)'"
        (input)="onInput($event)"
        (compositionstart)="composing.set(true)"
        (compositionend)="composing.set(false)"
        (keydown.enter)="onEnter($event)"
      ></textarea>
      <!-- naif-composer__send(--stop): UIStruct's classes for the same
           button, hooks for the apps written on it (K-69); no style reads
           them. -->
      @if (isLoading()) {
        <button
          naif-button
          class="naif-chat-composer__send naif-composer__send naif-composer__send--stop"
          variant="primary"
          size="sm"
          iconOnly
          icon="stop"
          [attr.aria-label]="stopLabel() || text.chatStop"
          [naifTooltip]="stopLabel() || text.chatStop"
          [disabled]="disabled()"
          (click)="stop.emit()"
        ></button>
      } @else {
        <button
          naif-button
          class="naif-chat-composer__send naif-composer__send"
          variant="primary"
          size="sm"
          iconOnly
          icon="arrow-u"
          [attr.aria-label]="sendLabel() || text.chatSend"
          [naifTooltip]="sendLabel() || text.chatSend"
          [disabled]="disabled() || sendDisabled() || !value().trim()"
          (click)="submit()"
        ></button>
      }
    </div>`,
  host: { class: 'naif-chat-composer' },
  styles: [
    `
      .naif-chat-composer {
        display: block;
      }
      .naif-chat-composer__label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* One plate round the field and its button (K-8). */
      .naif-chat-composer__plate {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        padding-block: 2px;
        padding-inline: 10px 2px;
        background: var(--nf-fill-plate);
        transition: background-color var(--nf-motion-hover);
      }
      .naif-chat-composer__plate:hover,
      .naif-chat-composer[data-naif-state~='hover'] > .naif-chat-composer__plate {
        background: var(--nf-fill-plate-hover);
      }
      .naif-chat-composer__plate:focus-within,
      .naif-chat-composer[data-naif-state~='focus'] > .naif-chat-composer__plate {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-chat-composer__plate:has(> textarea:disabled) {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
      }
      .naif-chat-composer__input {
        flex: 1 1 auto;
        box-sizing: border-box;
        min-width: 0;
        margin: 0;
        padding-block: 6px;
        padding-inline: 0;
        border: 0;
        border-radius: 0;
        background: none;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: inherit;
        resize: none;
        overflow-y: auto;
      }
      /* In a text field the plate's tone is the focus. */
      .naif-chat-composer__input:focus {
        outline: none;
      }
      .naif-chat-composer__input::placeholder {
        color: var(--nf-text-tertiary);
      }
      .naif-chat-composer__input:disabled {
        color: var(--nf-text-disabled);
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-chat-composer__plate {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .naif-chat-composer__plate {
          border: 1px solid CanvasText;
        }
        .naif-chat-composer__plate:focus-within {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifChatComposer {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly text = inject(NAIF_TEXT);

  /** The draft (two-way). */
  readonly value = model('');
  /** The field's placeholder. */
  readonly placeholder = input('');
  /** The field's name, read but not shown. Empty: the words' "Message". */
  readonly label = input('');
  /** Nothing can be written: the field and its button are off. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Only sending is off: the next question can be drafted meanwhile. */
  readonly sendDisabled = input(false, { transform: booleanAttribute });
  /** A reply streams: the button is Stop, Enter never sends, the draft stays open. */
  readonly loading = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });
  /** UIStruct's name for {@link loading}. */
  readonly busy = input(false, { transform: booleanAttribute });
  protected readonly isLoading = computed(() => this.loading() ?? this.busy());
  /** The Stop button's name. Empty: the words' "Stop". */
  readonly stopLabel = input('');
  /** How many lines the field grows to before it scrolls. */
  readonly maxRows = input(8);
  /** The send button's name. Empty: the words' "Send". */
  readonly sendLabel = input('');
  /** The reader asked the reply to stop. */
  readonly stop = output<void>();
  /** The draft was sent. */
  readonly send = output<string>();

  protected readonly inputId = `naif-chat-composer-${++composerCounter}`;
  /** An IME is composing: Enter takes the candidate, it does not send. */
  protected readonly composing = signal(false);

  private field(): HTMLTextAreaElement | null {
    return this.host.querySelector<HTMLTextAreaElement>('textarea');
  }

  protected onInput(event: Event): void {
    const el = event.target as HTMLTextAreaElement;
    this.value.set(el.value);
    this.grow(el);
  }

  /** Grow with the text: down first, so a deleted line shrinks it again. */
  private grow(el: HTMLTextAreaElement): void {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  protected onEnter(event: Event): void {
    const e = event as KeyboardEvent;
    if (e.shiftKey || this.composing() || e.isComposing) return;
    e.preventDefault();
    this.submit();
  }

  /** Send the draft, if there is one and sending is on. */
  submit(): void {
    const words = this.value().trim();
    if (!words || this.disabled() || this.sendDisabled() || this.isLoading()) return;
    this.send.emit(words);
    this.value.set('');
    const el = this.field();
    if (el) {
      el.value = '';
      this.grow(el);
      el.focus();
    }
  }
}
