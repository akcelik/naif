import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 5b. */
@Component({
  selector: 'app-bar-ranking-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="bar-ranking" aria-labelledby="bar-ranking-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Bar ranking</div>
      <h2 id="bar-ranking-h" class="component__title">Sıralı çubuk</h2>
      <p class="component__lead">Bu bölüm Faz 5b'de yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class BarRankingSection {}
