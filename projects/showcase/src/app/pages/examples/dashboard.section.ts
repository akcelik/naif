import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';

/** Plate I of the examples (K-81): dashboard, a whole screen from Naif's parts. */
@Component({
  selector: 'app-dashboard-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo],
  template: `
    <section class="component" id="pano" aria-labelledby="pano-h">
      <div class="component__label nf-cetvel">Levha I · <span lang="en">Dashboard</span></div>
      <h2 id="pano-h" class="component__title">Pano</h2>
      <p class="component__lead">Bu levha hazırlanıyor.</p>
      <div class="component__notes">
        <p class="nf-note"><b>Kaynak</b>K-81</p>
      </div>

      <app-demo term="Levha" letter="I" heading="Pano" description="">
        <ng-template>
          <div class="plate"></div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [SECTION_STYLES, EXAMPLE_STYLES],
})
export class DashboardExample {}
