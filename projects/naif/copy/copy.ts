import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';

/** How long "Copied" or "Copy failed" stays, unless the hand moves on first. */
const SAID_FOR = 1600;

/**
 * A 28px flat button that puts a value on the clipboard (spec §8, §13;
 * UIStruct `strct-copy`): the copy icon turns to a check once it is there,
 * and a polite live region says so to assistive technology, until the hand
 * moves on or a moment has passed.
 *
 *   <naif-copy text="01JDZ8K4T6R2M9V3QX5HB7C1NE" ariaLabel="Copy object ID" />
 *   <naif-copy [text]="host.id" label="Copy ID" />          a word beside the icon
 *   <naif-copy [text]="readShown" ariaLabel="Copy path" />   a function, read at the press
 *
 * The button is the icon alone unless `label` gives it a visible word. Its
 * accessible name is `ariaLabel`, else the visible `label`, else
 * `copyLabel` ("Copy"): a button that shows "Copy ID" keeps those words in
 * its name, so a voice can press it (WCAG 2.5.3).
 *
 * Without a clipboard (an insecure context) nothing breaks: the button says
 * "Copy failed" for a moment, and the value stays on the page, selectable.
 * `(copied)` gives the text once it is on the clipboard.
 */
@Component({
  selector: 'naif-copy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<button
      naif-button
      variant="flat"
      size="sm"
      [iconOnly]="!label()"
      [icon]="done() ? 'check' : 'copy'"
      [attr.aria-label]="name()"
      (click)="copy()"
      (blur)="settle()"
      (mouseleave)="settle()"
    >
      @if (label()) {
        {{ done() ? copiedWord() : failed() ? failedWord() : label() }}
      }
    </button>
    <span class="naif-copy__said" aria-live="polite">{{ said() }}</span>`,
  host: {
    class: 'naif-copy',
    '[class.naif-copy--failed]': 'failed()',
  },
  styles: [
    `
      .naif-copy {
        display: inline-flex;
        flex: none;
      }
      /* A failure is a state: the icon takes the danger's ink. */
      .naif-copy--failed .naif-icon {
        color: var(--nf-status-critical);
      }
      .naif-copy__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ],
})
export class NaifCopy {
  /** What is copied: the text, or a function that reads it at the press. */
  readonly text = input.required<string | (() => string)>();
  /** A visible word beside the icon: "Copy ID". Empty: the icon alone. */
  readonly label = input('');
  /** The button's accessible name: "Copy object ID". Empty: `label`, else `copyLabel`. */
  readonly ariaLabel = input('');
  /** The button's name when nothing else names it. Empty: the words' "Copy" (`provideNaifText`). */
  readonly copyLabel = input('');
  /** Said once the value is on the clipboard. Empty: the words' "Copied". */
  readonly copiedLabel = input('');
  /** Said when the clipboard would not take it. Empty: the words' "Copy failed". */
  readonly failedLabel = input('');

  /** The text, once it is on the clipboard. */
  readonly copied = output<string>();

  protected readonly words = inject(NAIF_TEXT);
  protected readonly done = signal(false);
  protected readonly failed = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected readonly copiedWord = computed(() => this.copiedLabel() || this.words.copied);
  protected readonly failedWord = computed(() => this.failedLabel() || this.words.copyFailed);
  protected readonly name = computed(() =>
    this.done()
      ? this.copiedWord()
      : this.failed()
        ? this.failedWord()
        : this.ariaLabel() || this.label() || this.copyLabel() || this.words.copy(''),
  );
  protected readonly said = computed(() =>
    this.done() ? this.copiedWord() : this.failed() ? this.failedWord() : '',
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  /** Put the text on the clipboard, and say how it went. */
  copy(): void {
    const text = this.text();
    const value = typeof text === 'function' ? text() : text;
    if (!globalThis.navigator?.clipboard) {
      this.show(this.failed);
      return;
    }
    navigator.clipboard.writeText(value).then(
      () => {
        this.copied.emit(value);
        this.show(this.done);
      },
      () => this.show(this.failed),
    );
  }

  /** Back to the copy icon. */
  protected settle(): void {
    this.clear();
    this.done.set(false);
    this.failed.set(false);
  }

  private show(state: typeof this.done): void {
    this.settle();
    state.set(true);
    this.timer = setTimeout(() => this.settle(), SAID_FOR);
  }

  private clear(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
