import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 4. */
@Component({
  selector: 'app-datagrid-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="datagrid" aria-labelledby="datagrid-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Datagrid</div>
      <h2 id="datagrid-h" class="component__title">Datagrid</h2>
      <p class="component__lead">Bu bölüm Faz 4'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class DatagridSection {}
