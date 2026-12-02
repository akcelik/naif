import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-sheet-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="sheet" aria-labelledby="sheet-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Sheet</div>
      <h2 id="sheet-h" class="component__title">Sheet ve band</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class SheetSection {}
