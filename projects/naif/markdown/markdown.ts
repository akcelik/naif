import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  type Signal,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { NaifCode } from '@akcelik/naif/code';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import {
  NaifMdBlock,
  NaifMdTokenizer,
  naifClassifyHref,
  naifParseMarkdown,
} from './markdown-parser';

/**
 * A template for a span the consumer claimed through `tokens`, keyed by the
 * token's kind:
 *
 *   <ng-template naifMarkdownToken="object" let-text let-data="data">
 *     <a naif-tag [href]="data.url">{{ text }}</a>
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[naifMarkdownToken]' })
export class NaifMarkdownToken {
  /** Which token kind this template draws. */
  readonly naifMarkdownToken = input('');
  /**
   * The template itself: its context is the token's text (`$implicit`) and
   * its `data`.
   * @internal
   */
  readonly template = inject<TemplateRef<{ $implicit: string; data: unknown }>>(TemplateRef);
}

/**
 * Markdown as a tree of elements, never as HTML (UIStruct
 * `strct-markdown`, decision K-54).
 *
 *   <naif-markdown [source]="reply()" [streaming]="busy()" />
 *
 * A model's reply, a release note, a runbook's step: drawn as plain text it
 * leaves tables as rows of pipes and `**` everywhere, and a Markdown library
 * hands the browser HTML — `innerHTML` and a sanitiser — which a strict
 * content policy (K-40) does not let in.
 *
 * - **Every word is a text node.** Raw HTML is shown as the characters it is.
 *   Images are never loaded: an image's alt text is all a reader gets.
 * - **Each block takes its direction from its own words** (`dir="auto"`):
 *   an English reply on a right-to-left page reads left to right, and a
 *   value keeps its unit after it. A list turns as one, so its numbers
 *   stay on the side its padding is on.
 * - **Links:** one opens in a new tab only when it is plainly http(s), with
 *   the external glyph and "(opens in a new tab)" for a screen reader; an
 *   in-app path is handed to `(navigate)`; anything else — `javascript:`,
 *   `data:`, `//host` — stays the text that was written. A link in running
 *   text is the accent and underlined, so it is told without colour too.
 * - **The page's outline is not the text's to set:** `#` is pulled down by
 *   `headingOffset` (2: an `h3`).
 * - A fence is `naif-code`, wrapped; a table is a table, with Naif's rules
 *   and the alignment the text asked for; a quote is set in by a rule.
 * - `streaming`: an unclosed fence is already code, and a caret stands at
 *   the end of the last line — still: Naif's only motions are the tree's
 *   chevron, the loading line and the hover tone.
 */
@Component({
  selector: 'naif-markdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifCode, NaifIcon],
  template: `
    @for (block of blocks(); track $index) {
      @switch (block.kind) {
        @case ('p') {
          <p class="naif-markdown__p" dir="auto">
            <ng-container
              [ngTemplateOutlet]="inlineRun"
              [ngTemplateOutletContext]="{ $implicit: block.inlines }"
            />
            @if (caretOn($index)) {
              <span class="naif-markdown__caret" aria-hidden="true"></span>
            }
          </p>
        }
        @case ('heading') {
          @switch (level(block.level)) {
            @case (1) {
              <h1 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h1>
            }
            @case (2) {
              <h2 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h2>
            }
            @case (3) {
              <h3 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h3>
            }
            @case (4) {
              <h4 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h4>
            }
            @case (5) {
              <h5 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h5>
            }
            @default {
              <h6 class="naif-markdown__h" dir="auto">
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: block.inlines }"
                />
              </h6>
            }
          }
        }
        @case ('code') {
          <naif-code class="naif-markdown__code" [code]="block.text" [language]="block.lang" wrap />
        }
        @case ('rule') {
          <hr class="naif-markdown__rule" />
        }
        @case ('quote') {
          <blockquote class="naif-markdown__quote" dir="auto">
            <ng-container
              [ngTemplateOutlet]="blockRun"
              [ngTemplateOutletContext]="{ $implicit: block.blocks }"
            />
          </blockquote>
        }
        @case ('list') {
          @if (block.ordered) {
            <ol class="naif-markdown__list" dir="auto" [attr.start]="block.start">
              @for (item of block.items; track $index) {
                <li>
                  <ng-container
                    [ngTemplateOutlet]="blockRun"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                </li>
              }
            </ol>
          } @else {
            <ul class="naif-markdown__list" dir="auto">
              @for (item of block.items; track $index) {
                <li>
                  <ng-container
                    [ngTemplateOutlet]="blockRun"
                    [ngTemplateOutletContext]="{ $implicit: item }"
                  />
                </li>
              }
            </ul>
          }
        }
        @case ('table') {
          <div class="naif-markdown__table-wrap">
            <table class="naif-markdown__table">
              <thead>
                <tr>
                  @for (cell of block.head; track $index) {
                    <th scope="col" dir="auto" [style.text-align]="block.align[$index] ?? 'start'">
                      <ng-container
                        [ngTemplateOutlet]="inlineRun"
                        [ngTemplateOutletContext]="{ $implicit: cell }"
                      />
                    </th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of block.rows; track $index) {
                  <tr>
                    @for (cell of row; track $index) {
                      <td dir="auto" [style.text-align]="block.align[$index] ?? 'start'">
                        <ng-container
                          [ngTemplateOutlet]="inlineRun"
                          [ngTemplateOutletContext]="{ $implicit: cell }"
                        />
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    }

    <!-- Blocks inside a list item or a quote: drawn by a nested view, which
         is handed this view's token templates. -->
    <ng-template #blockRun let-blocks>
      @for (b of blocks; track $index) {
        <naif-markdown
          [tree]="[b]"
          [headingOffset]="headingOffset()"
          [linkPolicy]="linkPolicy()"
          [tokens]="tokens()"
          [breaks]="breaks()"
          [newTabLabel]="newTabLabel()"
          (navigate)="navigate.emit($event)"
        />
      }
    </ng-template>

    <!-- One run of inline nodes. -->
    <ng-template #inlineRun let-inlines>
      @for (node of inlines; track $index) {
        @switch (node.kind) {
          @case ('text') {
            <ng-container>{{ node.text }}</ng-container>
          }
          @case ('code') {
            <code class="naif-markdown__codespan">{{ node.text }}</code>
          }
          @case ('break') {
            <br />
          }
          @case ('strong') {
            <strong>
              <ng-container
                [ngTemplateOutlet]="inlineRun"
                [ngTemplateOutletContext]="{ $implicit: node.children }"
              />
            </strong>
          }
          @case ('em') {
            <em>
              <ng-container
                [ngTemplateOutlet]="inlineRun"
                [ngTemplateOutletContext]="{ $implicit: node.children }"
              />
            </em>
          }
          @case ('del') {
            <del>
              <ng-container
                [ngTemplateOutlet]="inlineRun"
                [ngTemplateOutletContext]="{ $implicit: node.children }"
              />
            </del>
          }
          @case ('token') {
            @if (tokenTemplate(node.token); as tpl) {
              <ng-container
                [ngTemplateOutlet]="tpl"
                [ngTemplateOutletContext]="{ $implicit: node.text, data: node.data }"
              />
            } @else {
              <ng-container>{{ node.text }}</ng-container>
            }
          }
          @case ('link') {
            @switch (hrefKind(node.href)) {
              @case ('external') {
                <a
                  class="naif-markdown__link"
                  [attr.href]="node.href"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ng-container
                    [ngTemplateOutlet]="inlineRun"
                    [ngTemplateOutletContext]="{ $implicit: node.children }"
                  />
                  <naif-icon class="naif-markdown__external" name="external" [size]="12" />
                  <span class="naif-markdown__sr">{{ ' ' + newTab() }}</span>
                </a>
              }
              @case ('internal') {
                <a
                  class="naif-markdown__link"
                  [attr.href]="node.href"
                  (click)="onInternal($event, node.href)"
                >
                  <ng-container
                    [ngTemplateOutlet]="inlineRun"
                    [ngTemplateOutletContext]="{ $implicit: node.children }"
                  />
                </a>
              }
              @default {
                <!-- Not a link to follow: the characters, as written. -->
                <ng-container
                  [ngTemplateOutlet]="inlineRun"
                  [ngTemplateOutletContext]="{ $implicit: node.children }"
                />
              }
            }
          }
        }
      }
    </ng-template>
  `,
  host: { class: 'naif-markdown' },
  styles: [
    `
      .naif-markdown {
        display: block;
        min-width: 0;
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        overflow-wrap: anywhere;
      }
      /* A nested view is a block of its holder's, not a text of its own. */
      .naif-markdown .naif-markdown {
        display: contents;
      }
      .naif-markdown__p {
        margin: 0 0 var(--nf-space-8);
      }
      .naif-markdown__h {
        margin: var(--nf-space-16) 0 var(--nf-space-6);
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
      }
      .naif-markdown__list {
        margin: 0 0 var(--nf-space-8);
        padding-inline-start: 20px;
      }
      .naif-markdown__list > li {
        margin-block: var(--nf-space-2);
      }
      .naif-markdown__list > li > .naif-markdown:last-child > :last-child {
        margin-block-end: 0;
      }
      .naif-markdown__list > li::marker {
        color: var(--nf-text-tertiary);
      }
      /* A quote is set in by a rule of the page (spec §4: one line weight). */
      .naif-markdown__quote {
        margin: 0 0 var(--nf-space-8);
        padding-inline-start: var(--nf-space-12);
        border-inline-start: 1px solid var(--nf-line-rule-strong);
        color: var(--nf-text-secondary);
      }
      .naif-markdown__rule {
        margin: var(--nf-space-16) 0;
        border: 0;
        border-block-start: 1px solid var(--nf-line-rule);
      }
      .naif-markdown__codespan {
        padding: 0 var(--nf-space-4);
        background: var(--nf-fill-plate);
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .naif-markdown__code {
        margin-block-end: var(--nf-space-8);
      }
      .naif-markdown__link {
        color: var(--nf-accent);
        text-decoration: underline;
        text-decoration-thickness: 1px;
        text-underline-offset: 2px;
      }
      .naif-markdown__link:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-accent-hover);
      }
      .naif-markdown__link:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      .naif-markdown__external {
        margin-inline-start: var(--nf-space-2);
        vertical-align: -1px;
      }
      .naif-markdown__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-markdown__table-wrap {
        margin-block-end: var(--nf-space-8);
        overflow-x: auto;
      }
      .naif-markdown__table {
        min-width: 100%;
        border-collapse: collapse;
      }
      .naif-markdown__table th,
      .naif-markdown__table td {
        padding: var(--nf-space-6) var(--nf-space-12);
        border-block-end: 1px solid var(--nf-line-rule);
        text-align: start;
        vertical-align: top;
      }
      .naif-markdown__table th {
        border-block-end-color: var(--nf-line-rule-strong);
        color: var(--nf-text-secondary);
        font-weight: 600;
      }
      .naif-markdown > :last-child,
      .naif-markdown__quote > .naif-markdown:last-child > :last-child {
        margin-block-end: 0;
      }
      .naif-markdown > .naif-markdown__h:first-child {
        margin-block-start: 0;
      }
      /* The caret stands at the end of the last line while the text comes;
         it does not blink. */
      .naif-markdown__caret {
        display: inline-block;
        width: var(--nf-mark);
        height: 1em;
        margin-inline-start: var(--nf-space-2);
        vertical-align: -2px;
        background: var(--nf-accent);
      }
      @media (forced-colors: active) {
        .naif-markdown__caret {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifMarkdown {
  private readonly words = inject(NAIF_TEXT);

  /** The Markdown to read. */
  readonly source = input('');
  /**
   * A tree read elsewhere, instead of `source` — how the component draws the
   * blocks inside a list item or a quote without reading them again.
   */
  readonly tree = input<NaifMdBlock[] | null>(null);
  /**
   * The text is still arriving: an unclosed fence is already a code block,
   * so streamed code does not flash as a paragraph first, and the caret
   * stands at the end of the last line.
   */
  readonly streaming = input(false, { transform: booleanAttribute });
  /**
   * How far the text's headings are pulled down. A message is a region
   * inside a page, so `#` should not be the page's `h1`: 2 makes it an `h3`.
   */
  readonly headingOffset = input(2);
  /** What a link may do, when the default rule is not the app's; `null` leaves it text. */
  readonly linkPolicy = input<((href: string) => 'external' | 'internal' | null) | null>(null);
  /** Claim runs of plain text — an inventory id becomes an object chip. */
  readonly tokens = input<NaifMdTokenizer | null>(null);
  /**
   * A single newline is a line break, the way a comment box reads ("Host:
   * X\nCPU: 40 %" means two lines). Off by default, which is CommonMark.
   */
  readonly breaks = input(false, { transform: booleanAttribute });
  /** What a screen reader hears after an external link; empty, the words' `newTab`. */
  readonly newTabLabel = input('');
  /**
   * Token templates handed to this view by another (UIStruct's
   * `inheritedTokens`): drawn with when it has none of its own. A view
   * nested in a list item or a quote gets its parent's without them, through
   * the injector; this is for a view drawn elsewhere, with another's
   * templates.
   */
  readonly inheritedTokens = input<readonly NaifMarkdownToken[]>([]);
  /** An in-app link was followed; the consumer routes it. */
  readonly navigate = output<string>();

  private readonly ownTokenDefs = contentChildren(NaifMarkdownToken);
  /**
   * The view that nested this one: a list item or a quote is drawn by a
   * nested view, with no projected content, and draws with its templates.
   */
  private readonly outer = inject(NaifMarkdown, { optional: true, skipSelf: true });
  /** This view's own templates, else the ones handed to it, else its parent's. */
  protected readonly allTokenDefs: Signal<readonly NaifMarkdownToken[]> = computed(
    (): readonly NaifMarkdownToken[] => {
      const own = this.ownTokenDefs();
      if (own.length) return own;
      const handed = this.inheritedTokens();
      return handed.length ? handed : (this.outer?.allTokenDefs() ?? []);
    },
  );

  protected readonly blocks = computed<NaifMdBlock[]>(() => {
    const given = this.tree();
    if (given) return given;
    return naifParseMarkdown(this.source(), {
      streaming: this.streaming(),
      tokenize: this.tokens() ?? undefined,
      breaks: this.breaks(),
    });
  });

  protected readonly newTab = computed(() => this.newTabLabel().trim() || this.words.newTab);

  protected level(level: number): number {
    return Math.min(6, Math.max(1, level + this.headingOffset()));
  }

  protected hrefKind(href: string): 'external' | 'internal' | null {
    const own = this.linkPolicy();
    return own ? own(href) : naifClassifyHref(href);
  }

  protected tokenTemplate(kind: string): TemplateRef<unknown> | null {
    return this.allTokenDefs().find((d) => d.naifMarkdownToken() === kind)?.template ?? null;
  }

  /** The caret belongs to the last block, and only while streaming. */
  protected caretOn(index: number): boolean {
    return this.streaming() && !this.tree() && index === this.blocks().length - 1;
  }

  protected onInternal(event: Event, href: string): void {
    // A modified click is the browser's: a new tab, a saved link.
    const e = event as MouseEvent;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    event.preventDefault();
    this.navigate.emit(href);
  }
}
