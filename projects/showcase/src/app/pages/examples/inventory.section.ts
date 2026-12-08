import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';

/** Plate II of the examples (K-81): inventory, a whole screen from Naif's parts. */
@Component({
  selector: 'app-inventory-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo],
  template: `
    <section class="component" id="envanter" aria-labelledby="envanter-h">
      <div class="component__label nf-cetvel">Levha II · <span lang="en">Inventory</span></div>
      <h2 id="envanter-h" class="component__title">Envanter</h2>
      <p class="component__lead">Bu levha hazırlanıyor.</p>
      <div class="component__notes">
        <p class="nf-note"><b>Kaynak</b>K-81</p>
      </div>

      <app-demo term="Levha" letter="II" heading="Envanter" description="">
        <ng-template>
          <div class="plate"></div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [SECTION_STYLES, EXAMPLE_STYLES],
})
export class InventoryExample {}
