import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 5b. */
@Component({
  selector: 'app-time-series-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="time-series" aria-labelledby="time-series-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Time series</div>
      <h2 id="time-series-h" class="component__title">Zaman serisi</h2>
      <p class="component__lead">Bu bölüm Faz 5b'de yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class TimeSeriesSection {}
