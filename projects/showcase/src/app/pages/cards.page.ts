import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { SheetSection } from './cards/sheet.section';
import { ObjectCardSection } from './cards/object-card.section';
import { PropertySheetSection } from './cards/property-sheet.section';
import { ListSection } from './cards/list.section';
import { CodeSection } from './cards/code.section';
import { AccordionSection } from './cards/accordion.section';

/**
 * Phase 3, the objects (spec §6, §11, §13): the sheet a data surface is laid
 * on, the card that stands for another object, the property sheet that
 * holds an object's configuration, the list of a few things (K-42), text
 * to be read as it is written (K-45) and what folds away (K-47).
 */
@Component({
  selector: 'app-cards-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    Fihrist,
    SheetSection,
    ObjectCardSection,
    PropertySheetSection,
    ListSection,
    CodeSection,
    AccordionSection,
  ],
  template: `
    <app-page
      label="Faz 3 · §6, §11, §13"
      heading="Nesne kartları"
      lead="Bir nesne başka bir nesneyi hep aynı sırayla tanıtır: kimlik, ölçüler, bağlam, eylemler. Kartları birbirinden ayıran süs değil, sabit düzen, dört yanlı çerçeve ve aradaki boşluktur. Yapılandırma ise gruplar hâlinde, satır satır okunur."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · line-frame çerçeve · band şerit · line-row satır
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §11, §13, §19; K-42, K-45, K-47</p>
      </div>
      <app-fihrist route="kartlar" [entries]="entries" />
      <app-sheet-section />
      <app-object-card-section />
      <app-property-sheet-section />
      <app-list-section />
      <app-code-section />
      <app-accordion-section />
    </app-page>
  `,
})
export class CardsPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/kartlar');
}
