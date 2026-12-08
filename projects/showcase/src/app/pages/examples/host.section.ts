import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';

/** Plate III of the examples (K-81): host detail, a whole screen from Naif's parts. */
@Component({
  selector: 'app-host-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo],
  template: `
    <section class="component" id="makine" aria-labelledby="makine-h">
      <div class="component__label nf-cetvel">Levha III · <span lang="en">Host detail</span></div>
      <h2 id="makine-h" class="component__title">Ana makine</h2>
      <p class="component__lead">Bu levha hazırlanıyor.</p>
      <div class="component__notes">
        <p class="nf-note"><b>Kaynak</b>K-81</p>
      </div>

      <app-demo term="Levha" letter="III" heading="Ana makine" description="">
        <ng-template>
          <div class="plate"></div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [SECTION_STYLES, EXAMPLE_STYLES],
})
export class HostExample {}
