import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The head of a plate page: a label, the title, one paragraph — then the
 * plates. Text is set in a measure the eye can hold (78ch), the plates take
 * the width.
 */
@Component({
  selector: 'app-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="head">
        <div class="label">{{ label() }}</div>
        <h1>{{ heading() }}</h1>
        @if (lead()) {
          <p class="lead">{{ lead() }}</p>
        }
      </header>
      <ng-content />
    </div>
  `,
  styles: `
    .page {
      max-width: 1440px;
      margin: 0 auto;
      padding: 40px clamp(16px, 3vw, 40px) 64px;
    }
    .label {
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-secondary);
    }
    h1 {
      margin: 8px 0 0;
      font: var(--nf-type-section);
      letter-spacing: var(--nf-type-section-tracking);
    }
    .lead {
      max-width: 78ch;
      margin: 8px 0 0;
      color: var(--nf-text-secondary);
    }
  `,
})
export class Page {
  readonly label = input('');
  readonly heading = input.required<string>();
  readonly lead = input('');
}
