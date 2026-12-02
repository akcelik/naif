import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-tabs-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="tabs" aria-labelledby="tabs-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Tabs</div>
      <h2 id="tabs-h" class="component__title">Sekmeler</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class TabsSection {}
