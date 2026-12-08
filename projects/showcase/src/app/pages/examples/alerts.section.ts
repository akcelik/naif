import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';

/** Plate IV of the examples (K-81): alerts console, a whole screen from Naif's parts. */
@Component({
  selector: 'app-alerts-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo],
  template: `
    <section class="component" id="uyarilar" aria-labelledby="uyarilar-h">
      <div class="component__label nf-cetvel">Levha IV · <span lang="en">Alerts console</span></div>
      <h2 id="uyarilar-h" class="component__title">Uyarı konsolu</h2>
      <p class="component__lead">Bu levha hazırlanıyor.</p>
      <div class="component__notes">
        <p class="nf-note"><b>Kaynak</b>K-81</p>
      </div>

      <app-demo term="Levha" letter="IV" heading="Uyarı konsolu" description="">
        <ng-template>
          <div class="plate"></div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [SECTION_STYLES, EXAMPLE_STYLES],
})
export class AlertsExample {}
