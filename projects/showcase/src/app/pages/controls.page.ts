import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist, anchorOf } from '../ui/fihrist';
import { Page } from '../ui/page';
import { ButtonSection } from './controls/button.section';
import { SplitButtonSection } from './controls/split-button.section';
import { ChoiceSection } from './controls/choice.section';
import { DisplaySection } from './controls/display.section';
import { EntrySection } from './controls/entry.section';
import { FieldSection } from './controls/field.section';
import { FormSection } from './controls/form.section';
import { PickerSection } from './controls/picker.section';
import { ProgressSection } from './controls/progress.section';
import { KnobSection } from './controls/knob.section';
import { RatingSection } from './controls/rating.section';
import { ColorPickerSection } from './controls/color-picker.section';

/**
 * Phase 2, the basic controls (spec §7–§9): a chapter of the book, one bâb
 * per component. Every example is drawn in the theme chosen in the bar and
 * every state is on the page.
 */
@Component({
  selector: 'app-controls-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    Fihrist,
    ButtonSection,
    SplitButtonSection,
    FieldSection,
    EntrySection,
    PickerSection,
    FormSection,
    ChoiceSection,
    DisplaySection,
    ProgressSection,
    KnobSection,
    RatingSection,
    ColorPickerSection,
  ],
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
        <p class="nf-note"><b>Kaynak</b>spec §7–§9; kararlar K-7, K-8, K-10, K-43, K-50, K-51</p>
      </div>
      <app-fihrist route="kontroller" [entries]="controls" [anchor]="anchor" />
      <app-button-section />
      <app-split-button-section />
      <app-field-section />
      <app-entry-section />
      <app-picker-section />
      <app-form-section />
      <app-choice-section />
      <app-display-section />
      <app-progress-section />
      <app-knob-section />
      <app-rating-section />
      <app-color-picker-section />
    </app-page>
  `,
})
export class ControlsPage {
  protected readonly controls = COMPONENTS.filter((c) => c.phase === '2');
  /** The select lives in the text field's chapter (spec §8). */
  protected readonly anchor = (name: string): string =>
    name === 'Select' ? 'text-field' : anchorOf(name);
}
