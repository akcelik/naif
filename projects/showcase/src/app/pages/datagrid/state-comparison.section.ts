import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 4. */
@Component({
  selector: 'app-state-comparison-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="state-comparison" aria-labelledby="state-comparison-h">
      <div class="component__label nf-cetvel" lang="en">§13 · State comparison</div>
      <h2 id="state-comparison-h" class="component__title">Durum karşılaştırması</h2>
      <p class="component__lead">Bu bölüm Faz 4'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class StateComparisonSection {}
