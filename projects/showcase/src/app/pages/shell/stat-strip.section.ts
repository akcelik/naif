import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-stat-strip-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="stat-strip" aria-labelledby="stat-strip-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Stat strip</div>
      <h2 id="stat-strip-h" class="component__title">Stat strip</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class StatStripSection {}
