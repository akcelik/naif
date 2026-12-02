import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS, PROGRESS_WORD } from '../catalog';
import { Page } from '../ui/page';
import { ButtonSection } from './controls/button.section';
import { ChoiceSection } from './controls/choice.section';
import { DisplaySection } from './controls/display.section';
import { FieldSection } from './controls/field.section';

/**
 * Phase 2, the basic controls (spec §7–§9), one section each. Every example
 * is drawn in the theme chosen in the bar, and every state is on the page.
 */
@Component({
  selector: 'app-controls-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, ButtonSection, FieldSection, ChoiceSection, DisplaySection],
  template: `
    <app-page
      label="Kontroller · §7–§9 · Faz 2"
      heading="Temel kontroller"
      lead="Kontroller çizilmez, hissedilir: kenar ve çerçeve yok; her kontrol zeminden bir ton ayrı bir plakadır ya da plaka üzerinde bir işarettir. Hover tonu koyulaştırır; etkileşimin yeri soluk çini mavisidir; hata soluk bir kırmızı tondur. Örnekler üstteki seçimle açık ya da koyu temada çizilir; her durum sayfada."
    >
      <nav class="index" aria-label="Bu sayfadaki bileşenler">
        @for (c of controls; track c.name) {
          <a
            class="index__item"
            [class]="'index__item index__item--' + c.progress"
            [href]="'kontroller#' + anchor(c.name)"
          >
            <span class="dot" aria-hidden="true"></span>{{ c.name }}
            <span class="index__state">{{ word[c.progress] }}</span>
          </a>
        }
      </nav>
      <app-button-section />
      <app-field-section />
      <app-choice-section />
      <app-display-section />
    </app-page>
  `,
  styles: `
    .index {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 1px;
      margin-top: 28px;
      background: var(--nf-line-rule);
      border-top: 1px solid var(--nf-line-rule);
      border-bottom: 1px solid var(--nf-line-rule);
    }
    .index__item {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 12px 14px;
      background: var(--nf-surface-ground);
      color: var(--nf-text-primary);
      text-decoration: none;
    }
    .index__item:hover {
      background: var(--nf-surface-hover);
    }
    .index__state {
      margin-left: auto;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }
    .dot {
      flex: none;
      width: var(--nf-dot);
      height: var(--nf-dot);
      border-radius: 50%;
    }
    .index__item--done .dot {
      background: var(--nf-status-ok);
    }
    .index__item--active .dot {
      background: var(--nf-accent);
    }
    .index__item--pending {
      color: var(--nf-text-tertiary);
    }
    .index__item--pending .dot {
      box-shadow: inset 0 0 0 1px var(--nf-text-tertiary);
    }
    @media (max-width: 1080px) {
      .index {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (forced-colors: active) {
      .dot {
        border: 1px solid CanvasText;
      }
    }
  `,
})
export class ControlsPage {
  protected readonly controls = COMPONENTS.filter((c) => c.phase === '2');
  protected readonly word = PROGRESS_WORD;
  protected anchor(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-');
  }
}
