import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-object-card-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="object-card" aria-labelledby="object-card-h">
      <div class="component__label nf-cetvel" lang="en">§11 · Object card</div>
      <h2 id="object-card-h" class="component__title">Nesne kartı</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class ObjectCardSection {}
