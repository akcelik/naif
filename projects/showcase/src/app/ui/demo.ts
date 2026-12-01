import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  booleanAttribute,
  contentChild,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

/**
 * One example, drawn twice: in the light theme and in the dark, side by side.
 * The tokens are light-dark() pairs, so a subtree's `color-scheme` is all it
 * takes — the same component, the same CSS, both themes at once.
 *
 *   <app-demo heading="Variants" description="…">
 *     <ng-template> …examples… </ng-template>
 *   </app-demo>
 *
 * `stack` puts the two panels one above the other, for wide examples.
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
      <div class="pair" [class.pair--stack]="stack()">
        @for (scheme of schemes; track scheme.id) {
          <div class="panel" [class]="'panel panel--' + scheme.id" lang="en">
            <div class="panel__label" lang="tr">{{ scheme.label }}</div>
            <div class="panel__body">
              <ng-container [ngTemplateOutlet]="body()" />
            </div>
          </div>
        }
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
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 18px;
    }
    .pair--stack {
      grid-template-columns: 1fr;
    }
    .panel {
      min-width: 0;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-ground);
      color: var(--nf-text-primary);
    }
    .panel--light {
      color-scheme: light;
    }
    .panel--dark {
      color-scheme: dark;
    }
    .panel__label {
      padding: 6px 14px;
      border-bottom: 1px solid var(--nf-line-row);
      background: var(--nf-surface-band);
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    .panel__body {
      padding: 18px;
    }
    @media (max-width: 1200px) {
      .pair {
        grid-template-columns: 1fr;
      }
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
  readonly stack = input(false, { transform: booleanAttribute });
  protected readonly body = contentChild.required(TemplateRef);
  protected readonly schemes = [
    { id: 'light', label: 'Açık' },
    { id: 'dark', label: 'Koyu' },
  ];
}
