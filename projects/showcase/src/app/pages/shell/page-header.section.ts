import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-page-header-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="page-header" aria-labelledby="page-header-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Page header</div>
      <h2 id="page-header-h" class="component__title">Nesne başlığı</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class PageHeaderSection {}
