import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  Injectable,
  ViewContainerRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  createComponent,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifCopy } from '@akcelik/naif/copy';
import { NaifIcon } from '@akcelik/naif/icon';

/**
 * The inline code's styles: a directive holds none, so this empty component
 * is made once, for them alone (as the input's are).
 */
@Component({
  selector: 'naif-code-inline-styles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  styles: [
    `
      /* Mono in the line, no box: the line's height is the paragraph's. */
      .naif-code-inline {
        color: var(--nf-text-primary);
        font: var(--nf-type-mono);
        line-height: inherit;
        letter-spacing: var(--nf-type-mono-tracking);
        white-space: nowrap;
      }
      .naif-code-inline--wrap {
        white-space: normal;
        overflow-wrap: anywhere;
      }
      /* The copy button stands in the line, after the code: its height is
         taken back from the line so the paragraph does not open up. */
      .naif-code-inline > .naif-copy {
        margin-block: -6px;
        margin-inline-start: 2px;
        vertical-align: middle;
      }
    `,
  ],
})
class NaifCodeInlineStyles {}

/** Makes the inline code's styles once per application. */
@Injectable({ providedIn: 'root' })
class NaifCodeInlineStyleLoader {
  private readonly injector = inject(EnvironmentInjector);
  private styles: ComponentRef<NaifCodeInlineStyles> | null = null;

  load(): void {
    this.styles ??= createComponent(NaifCodeInlineStyles, { environmentInjector: this.injector });
  }
}

/**
 * A command, a path or an identifier inside a sentence, set as code:
 *
 *   Run <code naifCode>Get-ClusterSharedVolume</code> on the node.
 *   <code naifCode copyable copyLabel="Copy object ID">01JDZ8K4T6R2M9V3QX5HB7C1NE</code>
 *
 * Mono in the line, with no box around it: the paragraph's leading does
 * not move. A directive, as UIStruct's is: the element stays the page's.
 * `copyable` appends the library's copy button to it, which copies `value`
 * or, without one, what the element says when it is pressed (text that
 * came later included); the button comes and goes with `copyable`. `wrap`
 * lets a long identifier break anywhere instead of running out of a narrow
 * card.
 */
@Directive({
  selector: '[naifCode]',
  host: {
    class: 'naif-code-inline',
    '[class.naif-code-inline--copyable]': 'copyable()',
    '[class.naif-code-inline--wrap]': 'wrap()',
  },
})
export class NaifCodeInline {
  /** A copy button after the code. */
  readonly copyable = input(false, { transform: booleanAttribute });
  /** What the button copies, when it is not what the element says; empty: what it says. */
  readonly value = input('');
  /** A long identifier breaks anywhere instead of running out of its box. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** The copy button's name: "Copy thumbprint". Empty: the words' "Copy". */
  readonly copyLabel = input('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly container = inject(ViewContainerRef);
  /** The host is drawn: nothing may be put into it before that. */
  private readonly rendered = signal(false);
  private button: ComponentRef<NaifCopy> | null = null;

  constructor() {
    inject(NaifCodeInlineStyleLoader).load();
    afterNextRender(() => this.rendered.set(true));
    effect(() => {
      if (!this.rendered()) return;
      const wanted = this.copyable();
      const label = this.copyLabel();
      untracked(() => {
        if (wanted && !this.button) {
          const button = this.container.createComponent(NaifCopy);
          button.setInput('text', () => this.value() || this.ownText());
          this.host.nativeElement.appendChild(button.location.nativeElement);
          this.button = button;
        } else if (!wanted && this.button) {
          this.button.destroy();
          this.button = null;
        }
        this.button?.setInput('ariaLabel', label);
      });
    });
    inject(DestroyRef).onDestroy(() => this.button?.destroy());
  }

  /** What the element says, without the copy button. */
  private ownText(): string {
    const clone = this.host.nativeElement.cloneNode(true) as HTMLElement;
    clone.querySelector('naif-copy')?.remove();
    return clone.textContent?.trim() ?? '';
  }
}

/**
 * Text to be read as it is written (K-45): a configuration, a command, a
 * certificate, a request's body, a log's lines. It is shown as it comes —
 * no colours of a language: colour is state (spec §4), and a word in red
 * would be read as an error.
 *
 *   <naif-code [code]="config" title="cloud-init.yaml" language="yaml" />
 *   <naif-code [code]="pem" wrap />                         a certificate, broken anywhere
 *   <naif-code [code]="log" lineNumbers [maxLines]="12" />  scrolls past twelve lines
 *
 * The error's code box grown up (spec §19): mono on the ground's tone,
 * lifted by the sheet's shadow (K-80). A name or a language puts a band head over it, the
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
 * `collapsible` folds it to its head, with the tree's turning arrow at the
 * head's start; `collapsed` is two-way. `maxHeight` scrolls past a height in
 * pixels, `maxLines` past a number of lines.
 *
 * The text is a named group (`ariaLabel`, else the title, the language or
 * the words' "Code"); while it has more to show than its room it takes the
 * keyboard's focus, so it can be scrolled from the keys.
 */
@Component({
  selector: 'naif-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifCopy, NaifIcon],
  template: `@if (head()) {
      <div class="naif-code__head">
        @if (collapsible()) {
          <button
            type="button"
            class="naif-code__toggle"
            [attr.aria-expanded]="!collapsed()"
            [attr.aria-label]="(collapsed() ? expandWord() : collapseWord()) + ' ' + name()"
            (click)="collapsed.set(!collapsed())"
          >
            <naif-icon name="chev-r" [size]="12" />
          </button>
        }
        @if (title()) {
          <span class="naif-code__title">{{ title() }}</span>
        }
        @if (language()) {
          <span class="naif-code__language" lang="en">{{ language() }}</span>
        }
        @if (copyable()) {
          <naif-copy [text]="code()" [ariaLabel]="copyLabel()" />
        }
      </div>
    }
    @if (!folded()) {
      <div class="naif-code__body">
        <div
          #scroll
          class="naif-code__scroll"
          dir="ltr"
          role="group"
          [attr.aria-label]="name()"
          [attr.tabindex]="scrolls() ? 0 : null"
          [style.max-height.px]="maxHeight()"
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
      </div>
    }`,
  host: {
    class: 'naif-code',
    '[class.naif-code--wrap]': 'wrap()',
    '[class.naif-code--collapsed]': 'folded()',
    '[style.--naif-code-lines]': 'maxLines()',
    // The title is the head's words, never a native tooltip (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      /* The ground's tone, lifted by the sheet's shadow: the code box of an error
         (spec §19), with room for more. */
      .naif-code {
        display: block;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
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
      .naif-code__title {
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
      /* Folded to its head: the frame closes it, the head's own line goes. */
      .naif-code--collapsed > .naif-code__head {
        border-block-end: 0;
      }
      /* The tree's turning arrow, at the head's start (spec §14). */
      .naif-code__toggle {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-control-s);
        height: var(--nf-control-s);
        margin-inline: -8px -6px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--nf-text-tertiary);
        cursor: pointer;
      }
      .naif-code__toggle:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      .naif-code__toggle > .naif-icon {
        transition: transform var(--nf-motion-twist);
      }
      .naif-code__toggle:dir(rtl) > .naif-icon {
        transform: scaleX(-1);
      }
      .naif-code__toggle[aria-expanded='true'] > .naif-icon {
        transform: rotate(90deg);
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
  readonly title = input('');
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
  /** Scroll past this height, in pixels. Null: as tall as the text. */
  readonly maxHeight = input<number | null>(null);
  /** It folds to its head, with an arrow at the head's start. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Folded (two-way); only with `collapsible`. */
  readonly collapsed = model(false);
  /** The arrow's word while open. Empty: the words' "Collapse". */
  readonly collapseLabel = input('');
  /** The arrow's word while folded. Empty: the words' "Expand". */
  readonly expandLabel = input('');
  /** The text's accessible name, over the title and the language. */
  readonly ariaLabel = input('');
  /**
   * UIStruct's name for {@link ariaLabel}. As in UIStruct, it names the text
   * only when there is no title and no language.
   */
  readonly regionLabel = input('');

  protected readonly words = inject(NAIF_TEXT);

  /** A last line break ends the last line; it does not start one. */
  protected readonly shown = computed(() => this.code().replace(/\r?\n$/, ''));
  protected readonly head = computed(
    () => !!(this.title() || this.language() || this.collapsible()),
  );
  protected readonly folded = computed(() => this.collapsible() && this.collapsed());
  protected readonly name = computed(
    () =>
      this.ariaLabel() || this.title() || this.language() || this.regionLabel() || this.words.code,
  );
  protected readonly collapseWord = computed(() => this.collapseLabel() || this.words.collapse);
  protected readonly expandWord = computed(() => this.expandLabel() || this.words.expand);
  protected readonly copyLabel = computed(() =>
    this.title() ? this.words.copy(this.title()) : this.words.copyCode,
  );
  protected readonly numbered = computed(() => this.lineNumbers() && !this.wrap());
  protected readonly numbers = computed(() => {
    const count = this.shown().split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1).join('\n');
  });

  /** Whether the text has more than its room: then it takes the focus. Until measured, it does. */
  protected readonly scrolls = signal(true);
  private readonly scroll = viewChild<ElementRef<HTMLElement>>('scroll');

  constructor() {
    // Measured whenever the text is drawn: at first, and each time it unfolds.
    afterRenderEffect((onCleanup) => {
      const box = this.scroll()?.nativeElement;
      if (!box) return;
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
      onCleanup(() => watch.disconnect());
    });
  }
}
