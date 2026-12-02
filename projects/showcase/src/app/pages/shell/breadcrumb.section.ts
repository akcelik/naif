import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-breadcrumb-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="breadcrumb" aria-labelledby="breadcrumb-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Breadcrumb</div>
      <h2 id="breadcrumb-h" class="component__title">Breadcrumb</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class BreadcrumbSection {}
