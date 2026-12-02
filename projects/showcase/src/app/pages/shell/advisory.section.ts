import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-advisory-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="advisory" aria-labelledby="advisory-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Advisory</div>
      <h2 id="advisory-h" class="component__title">Advisory</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class AdvisorySection {}
