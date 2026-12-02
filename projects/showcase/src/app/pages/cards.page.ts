import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { SheetSection } from './cards/sheet.section';
import { ObjectCardSection } from './cards/object-card.section';
import { PropertySheetSection } from './cards/property-sheet.section';

/**
 * Phase 3, the objects (spec §6, §11, §13): the sheet a data surface is laid
 * on, the card that stands for another object, and the property sheet that
 * holds an object's configuration.
 */
@Component({
  selector: 'app-cards-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Fihrist, SheetSection, ObjectCardSection, PropertySheetSection],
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
        <p class="nf-note"><b>Kaynak</b>spec §6, §11, §13</p>
      </div>
      <app-fihrist route="kartlar" [entries]="entries" />
      <app-sheet-section />
      <app-object-card-section />
      <app-property-sheet-section />
    </app-page>
  `,
})
export class CardsPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/kartlar');
}
