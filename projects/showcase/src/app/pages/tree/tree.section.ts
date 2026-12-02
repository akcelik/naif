import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 5. */
@Component({
  selector: 'app-tree-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="tree" aria-labelledby="tree-h">
      <div class="component__label nf-cetvel" lang="en">§14 · Tree</div>
      <h2 id="tree-h" class="component__title">Ağaç</h2>
      <p class="component__lead">Bu bölüm Faz 5'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class TreeSection {}
