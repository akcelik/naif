import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 5b. */
@Component({
  selector: 'app-small-multiples-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="small-multiples" aria-labelledby="small-multiples-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Small multiples</div>
      <h2 id="small-multiples-h" class="component__title">Küçük çoklular</h2>
      <p class="component__lead">Bu bölüm Faz 5b'de yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class SmallMultiplesSection {}
