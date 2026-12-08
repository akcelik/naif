import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  contentChild,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * One figure of the book (decision K-12): the example set on the paper with
 * no frame and no panel, its caption under it as a book has it — "Şekil A",
 * the title, one sentence. Drawn in the theme chosen in the bar (K-11).
 *
 *   <app-demo letter="A" heading="Variants" description="…">
 *     <ng-template> …examples… </ng-template>
 *   </app-demo>
 *
 * The caption comes first in the document, so a screen reader meets the
 * title before the example; it is set under the example on the page.
 * `level` is the caption's heading level: 3 under a component, 2 on a page
 * of its own.
 */
@Component({
  selector: 'app-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <figure class="fig" [attr.aria-labelledby]="id">
      <figcaption class="cap">
        @if (letter()) {
          <span class="nf-label cap__no">{{ term() }} {{ letter() }}</span>
        }
        <span class="cap__text">
          @if (level() === 2) {
            <h2 class="cap__title" [id]="id">{{ heading() }}</h2>
          } @else {
            <h3 class="cap__title" [id]="id">{{ heading() }}</h3>
          }
          @if (description()) {
            <span class="cap__desc">{{ description() }}</span>
          }
        </span>
      </figcaption>
      <div class="body" lang="en">
        <ng-container [ngTemplateOutlet]="body()" />
      </div>
    </figure>
  `,
  styles: `
    .fig {
      display: flex;
      flex-direction: column-reverse;
      margin: 72px 0 0;
      padding: 0;
    }
    .body {
      min-width: 0;
    }
    .cap {
      display: flex;
      gap: 16px;
      margin-top: 24px;
      max-width: 88ch;
    }
    .cap__no {
      flex: none;
      padding-top: 3px;
      color: var(--nf-text-secondary);
    }
    .cap__text {
      display: block;
    }
    .cap__title {
      display: inline;
      margin: 0;
      font: var(--nf-type-meta);
      font-weight: 500;
      color: var(--nf-text-primary);
    }
    .cap__title::after {
      content: ' ';
    }
    .cap__desc {
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
  `,
})
export class Demo {
  private static next = 0;
  protected readonly id = `demo-${Demo.next++}`;
  readonly heading = input.required<string>();
  /** The figure's letter on the page (A, B, C …). */
  readonly letter = input('');
  /**
   * What the caption calls it: "Şekil", a figure, or "Levha", a plate —
   * a whole screen set on a page of its own (the examples, K-81).
   */
  readonly term = input<'Şekil' | 'Levha'>('Şekil');
  readonly description = input('');
  /** The caption's heading level: 3 under a component section, 2 on a page. */
  readonly level = input<2 | 3>(3);
  protected readonly body = contentChild.required(TemplateRef);
}
