import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Page } from '../ui/page';
import { ButtonSection } from './controls/button.section';
import { ChoiceSection } from './controls/choice.section';
import { DisplaySection } from './controls/display.section';
import { FieldSection } from './controls/field.section';

/**
 * Phase 2, the basic controls (spec §7–§9): a chapter of the book, one bâb
 * per component. Every example is drawn in the theme chosen in the bar and
 * every state is on the page.
 */
@Component({
  selector: 'app-controls-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, ButtonSection, FieldSection, ChoiceSection, DisplaySection],
  template: `
    <app-page
      label="Faz 2 · §7–§9"
      heading="Temel kontroller"
      lead="Kontroller çizilmez, hissedilir. Kenar ve çerçeve yoktur; her kontrol zeminden bir ton ayrı bir plakadır ya da plaka üzerinde bir işarettir. Hover tonu koyulaştırır, etkileşimin yeri soluk çini mavisidir, hata soluk bir kırmızıdır."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>dinlenme plaka · hover bir ton koyu · etkileşim soluk çini mavisi · hata
          soluk kırmızı
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §7–§9; kararlar K-7, K-8, K-10</p>
      </div>
      <nav class="fihrist" aria-labelledby="fihrist-h">
        <h2 id="fihrist-h" class="nf-label nf-cetvel">Fihrist</h2>
        <ol class="fihrist__list" lang="en">
          @for (c of controls; track c.name) {
            <li>
              <a class="fihrist__item" [href]="'kontroller#' + anchor(c.name)">
                <span class="fihrist__name">{{ c.name }}</span>
                <span class="fihrist__sec">{{ c.section }}</span>
              </a>
            </li>
          }
        </ol>
      </nav>
      <app-button-section />
      <app-field-section />
      <app-choice-section />
      <app-display-section />
    </app-page>
  `,
  styles: `
    .fihrist {
      margin-top: 72px;
    }
    .fihrist__list {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px 32px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }
    .fihrist__item {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      color: var(--nf-text-primary);
      text-decoration: none;
    }
    .fihrist__item:hover .fihrist__name {
      color: var(--nf-accent);
    }
    .fihrist__sec {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
    @media (max-width: 1080px) {
      .fihrist__list {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class ControlsPage {
  protected readonly controls = COMPONENTS.filter((c) => c.phase === '2');
  /** The select lives in the text field's chapter (spec §8). */
  protected anchor(name: string): string {
    return name === 'Select' ? 'text-field' : name.toLowerCase().replace(/\s+/g, '-');
  }
}
