import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifCopy } from '@akcelik/naif/copy';

/**
 * Text to be read as it is written (K-45): a configuration, a command, a
 * certificate, a request's body, a log's lines. It is shown as it comes —
 * no colours of a language: colour is state (spec §4), and a word in red
 * would be read as an error.
 *
 *   <naif-code [code]="config" label="cloud-init.yaml" language="yaml" />
 *   <naif-code [code]="pem" wrap />                         a certificate, broken anywhere
 *   <naif-code [code]="log" lineNumbers [maxLines]="12" />  scrolls past twelve lines
 *
 * The error's code box grown up (spec §19): mono on the ground's tone,
 * closed by the frame. A name or a language puts a band head over it, the
 * name in its own case — a file's name is not a LABEL — the language a
 * LABEL; the copy button is the head's last thing, or, with no head, the
 * code's top corner, in a column of its own: it never covers a word.
 *
 * The code reads left to right in every language; the block's head and its
 * copy button follow the page. Lines run on and scroll sideways; `wrap`
 * breaks them where they meet the edge — anywhere, for a key or a
 * certificate — and then the lines are not numbered (a number would stand
 * by a broken half). Line numbers are drawn, not written: they are not
 * selected, copied or read out. The copy button copies `code` as given.
 *
 * The text is a named group (`label`, the language or the words' "Code");
 * while it has more to show than its room it takes the keyboard's focus, so
 * it can be scrolled from the keys.
 */
@Component({
  selector: 'naif-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifCopy],
  template: `@if (head()) {
      <div class="naif-code__head">
        @if (label()) {
          <span class="naif-code__label">{{ label() }}</span>
        }
        @if (language()) {
          <span class="naif-code__language" lang="en">{{ language() }}</span>
        }
        @if (copyable()) {
          <naif-copy [text]="code()" [ariaLabel]="copyLabel()" />
        }
      </div>
    }
    <div class="naif-code__body">
      <div
        #scroll
        class="naif-code__scroll"
        dir="ltr"
        role="group"
        [attr.aria-label]="name()"
        [attr.tabindex]="scrolls() ? 0 : null"
      >
        <pre
          class="naif-code__pre"
          [class.naif-code__pre--numbered]="numbered()"
          [attr.data-lines]="numbered() ? numbers() : null"
        ><code class="naif-code__text">{{ shown() }}</code></pre>
      </div>
      @if (copyable() && !head()) {
        <naif-copy [text]="code()" [ariaLabel]="copyLabel()" />
      }
    </div>`,
  host: {
    class: 'naif-code',
    '[class.naif-code--wrap]': 'wrap()',
    '[style.--naif-code-lines]': 'maxLines()',
  },
  styles: [
    `
      /* The ground's tone, closed by the frame: the code box of an error
         (spec §19), with room for more. */
      .naif-code {
        display: block;
        min-width: 0;
        border: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
      }

      /* The band head, as a sheet's: a band strip, the frame's tone under it. */
      .naif-code__head {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 40px;
        padding-inline: 16px 12px;
        border-block-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      /* A file's name keeps its case. */
      .naif-code__label {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-code__language {
        flex: none;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-code__head > .naif-copy {
        margin-inline-start: auto;
      }

      /* The code, and the copy button's column when there is no head. Mono
         here, so a line's height (1lh) is the code's. */
      .naif-code__body {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      /* The button's middle on the first line's, as far from the end as
         from the top. */
      .naif-code__body > .naif-copy {
        align-self: start;
        margin-block-start: calc(12px + 0.5lh - 14px);
        margin-inline-end: calc(12px + 0.5lh - 14px);
      }
      .naif-code__scroll {
        overflow: auto;
        max-height: calc(var(--naif-code-lines) * 1lh + 24px);
      }
      /* Focus turns inward, over the body: drawn on the scroll itself, the
         numbers' ground would cover its start. */
      .naif-code__scroll:focus-visible {
        outline: 0;
        box-shadow: none;
      }
      .naif-code__body:has(
          > .naif-code__scroll:is(:focus-visible, [data-naif-state~='focus'])
        )::after {
        content: '';
        position: absolute;
        inset: 0;
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
        pointer-events: none;
      }
      .naif-code__pre {
        display: flex;
        width: max-content;
        min-width: 100%;
        margin: 0;
        padding-block: 12px;
        font: inherit;
      }
      .naif-code__text {
        flex: 1 0 auto;
        padding-inline: 16px;
        font: inherit;
        white-space: pre;
      }
      .naif-code--wrap .naif-code__pre {
        width: auto;
      }
      .naif-code--wrap .naif-code__text {
        flex-shrink: 1;
        min-width: 0;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      /* The numbers are the pre's own drawing: no node to select, copy or
         read out (the empty alternative text keeps them from assistive
         technology). They stay at the start while the lines scroll under
         them. */
      .naif-code__pre--numbered::before {
        content: attr(data-lines);
        content: attr(data-lines) / '';
        position: sticky;
        inset-inline-start: 0;
        flex: none;
        padding-inline: 16px 12px;
        background: var(--nf-surface-ground);
        color: var(--nf-text-tertiary);
        text-align: end;
      }
      .naif-code__pre--numbered > .naif-code__text {
        padding-inline-start: 0;
      }

      @media (forced-colors: active) {
        .naif-code,
        .naif-code__head {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifCode {
  /** The text, as it is written; the copy button copies it as given. */
  readonly code = input.required<string>();
  /** What the text is, in the band head: a file's name, "Request body". Empty: no name. */
  readonly label = input('');
  /** The language it is written in, a LABEL in the band head: "yaml", "json", "powershell". */
  readonly language = input('');
  /** A copy button for the whole text. */
  readonly copyable = input(true, { transform: booleanAttribute });
  /** Break the lines at the edge — anywhere, for a key or a certificate. The lines are then not numbered. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Number the lines (not with `wrap`). */
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  /** Scroll past this many lines. Null: as tall as the text. */
  readonly maxLines = input<number | null>(null);

  protected readonly words = inject(NAIF_TEXT);

  /** A last line break ends the last line; it does not start one. */
  protected readonly shown = computed(() => this.code().replace(/\r?\n$/, ''));
  protected readonly head = computed(() => !!(this.label() || this.language()));
  protected readonly name = computed(() => this.label() || this.language() || this.words.code);
  protected readonly copyLabel = computed(() =>
    this.label() ? this.words.copy(this.label()) : this.words.copyCode,
  );
  protected readonly numbered = computed(() => this.lineNumbers() && !this.wrap());
  protected readonly numbers = computed(() => {
    const count = this.shown().split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1).join('\n');
  });

  /** Whether the text has more than its room: then it takes the focus. Until measured, it does. */
  protected readonly scrolls = signal(true);
  private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const box = this.scroll().nativeElement;
      const measure = () =>
        this.scrolls.set(
          box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1,
        );
      measure();
      const view = box.ownerDocument.defaultView;
      if (!view?.ResizeObserver) return;
      // The room changes with the page; the text's size with the text.
      const watch = new view.ResizeObserver(measure);
      watch.observe(box);
      watch.observe(box.querySelector('pre')!);
      destroyRef.onDestroy(() => watch.disconnect());
    });
  }
}
