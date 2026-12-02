import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 5b. */
@Component({
  selector: 'app-state-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="state" aria-labelledby="state-h">
      <div class="component__label nf-cetvel" lang="en">§19 · State</div>
      <h2 id="state-h" class="component__title">Durumlar</h2>
      <p class="component__lead">Bu bölüm Faz 5b'de yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class StateSection {}
