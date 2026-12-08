import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { SheetSection } from './cards/sheet.section';
import { CardSection } from './cards/card.section';
import { ObjectCardSection } from './cards/object-card.section';
import { DescriptionListSection } from './cards/description-list.section';
import { PropertySheetSection } from './cards/property-sheet.section';
import { ListSection } from './cards/list.section';
import { CodeSection } from './cards/code.section';
import { AccordionSection } from './cards/accordion.section';
import { ContentSection } from './cards/content.section';
import { BannerSection } from './cards/banner.section';
import { MediaSection } from './cards/media.section';
import { StepsSection } from './cards/steps.section';
import { MarkdownSection } from './cards/markdown.section';
import { LogViewerSection } from './cards/log-viewer.section';

/**
 * Phase 3, the objects (spec §6, §11, §13): the sheet a data surface is laid
 * on, the card that stands for another object, the property sheet that
 * holds an object's configuration, the list of a few things (K-42), text
 * to be read as it is written (K-45) and what folds away (K-47); the
 * content's smaller parts, a page's verdict and state, steps, Markdown and
 * a log's tail (K-54).
 */
@Component({
  selector: 'app-cards-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    Fihrist,
    SheetSection,
    CardSection,
    ObjectCardSection,
    DescriptionListSection,
    PropertySheetSection,
    ListSection,
    CodeSection,
    AccordionSection,
    ContentSection,
    BannerSection,
    MediaSection,
    StepsSection,
    MarkdownSection,
    LogViewerSection,
  ],
  template: `
    <app-page
      label="Faz 3 · §6, §11, §13"
      heading="Nesne kartları"
      lead="Bir nesne başka bir nesneyi hep aynı sırayla tanıtır: kimlik, ölçüler, bağlam, eylemler. Kartları birbirinden ayıran süs değil, sabit düzen, zeminden kaldıran gölge ve aradaki boşluktur; kartın çevresine çizgi çekilmez. Yapılandırma ise gruplar hâlinde, satır satır okunur."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · sheet-shadow gölge, çizgisiz · band şerit · line-row satır
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §11, §13, §19; K-42, K-45, K-47, K-54, K-80</p>
      </div>
      <app-fihrist route="kartlar" [entries]="entries" />
      <app-sheet-section />
      <app-card-section />
      <app-object-card-section />
      <app-description-list-section />
      <app-property-sheet-section />
      <app-list-section />
      <app-code-section />
      <app-accordion-section />
      <app-content-section />
      <app-banner-section />
      <app-media-section />
      <app-steps-section />
      <app-markdown-section />
      <app-log-viewer-section />
    </app-page>
  `,
})
export class CardsPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/kartlar');
}
