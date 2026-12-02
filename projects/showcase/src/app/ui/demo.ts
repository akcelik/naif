import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  contentChild,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * One example, drawn in the theme chosen in the bar — light, dark, or the
 * system's (decision K-11). The panel takes the page's `color-scheme`, so
 * switching the theme switches every example with it.
 *
 *   <app-demo heading="Variants" description="…">
 *     <ng-template> …examples… </ng-template>
 *   </app-demo>
 */
@Component({
  selector: 'app-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <section class="demo" [attr.aria-labelledby]="id">
      @if (letter()) {
        <div class="demo__label">{{ letter() }} · {{ heading() }}</div>
      }
      <h2 [id]="id">{{ heading() }}</h2>
      @if (description()) {
        <p class="desc">{{ description() }}</p>
      }
      <div class="panel" lang="en">
        <ng-container [ngTemplateOutlet]="body()" />
      </div>
    </section>
  `,
  styles: `
    .demo {
      margin-top: 56px;
    }
    .demo__label {
      margin-bottom: 6px;
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    h2 {
      margin: 0;
      font: var(--nf-type-section);
      letter-spacing: var(--nf-type-section-tracking);
    }
    .desc {
      max-width: 78ch;
      margin: 8px 0 0;
      color: var(--nf-text-secondary);
    }
    .panel {
      min-width: 0;
      margin-top: 18px;
      padding: 18px;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-ground);
      color: var(--nf-text-primary);
    }
  `,
})
export class Demo {
  private static next = 0;
  protected readonly id = `demo-${Demo.next++}`;
  readonly heading = input.required<string>();
  /** The plate's letter on the page (A, B, C …), as the reference marks them. */
  readonly letter = input('');
  readonly description = input('');
  protected readonly body = contentChild.required(TemplateRef);
}
