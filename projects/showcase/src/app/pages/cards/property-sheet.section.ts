import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-property-sheet-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="property-sheet" aria-labelledby="property-sheet-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Property sheet</div>
      <h2 id="property-sheet-h" class="component__title">Property sheet</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class PropertySheetSection {}
