import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A leaf of the book (decision K-12): its unvan — a label, the title, one
 * paragraph — in the text column, and the margin beside it for notes
 * (`<div hasiye>…</div>`, the hâşiye). Then the leaf's own content.
 *
 *   <app-page label="Faz 2 · §7–§9" heading="Temel kontroller" lead="…">
 *     <div hasiye><p class="nf-note"><b>Ortak dil</b>…</p></div>
 *     …
 *   </app-page>
 */
@Component({
  selector: 'app-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="page" lang="tr">
      <header class="unvan leaf">
        <div>
          <p class="nf-label">{{ label() }}</p>
          <h1>{{ heading() }}</h1>
          @if (lead()) {
            <p class="lead">{{ lead() }}</p>
          }
        </div>
        <div class="hasiye">
          <ng-content select="[hasiye]" />
        </div>
      </header>
      <ng-content />
    </article>
  `,
  styles: `
    .page {
      display: block;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(24px, 6vw, 80px);
    }
    .unvan {
      padding-top: clamp(56px, 8vw, 112px);
    }
    h1 {
      margin: 16px 0 0;
      font: var(--nf-type-title);
      font-weight: 500;
      letter-spacing: var(--nf-type-title-tracking);
    }
    .lead {
      max-width: 60ch;
      margin: 16px 0 0;
      color: var(--nf-text-secondary);
    }
    .hasiye {
      padding-top: 30px;
    }
  `,
})
export class Page {
  readonly label = input('');
  readonly heading = input.required<string>();
  readonly lead = input('');
}
