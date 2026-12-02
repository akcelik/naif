import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 3. */
@Component({
  selector: 'app-app-shell-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="app-shell" aria-labelledby="app-shell-h">
      <div class="component__label nf-cetvel" lang="en">§18 · App shell</div>
      <h2 id="app-shell-h" class="component__title">Uygulama kabuğu</h2>
      <p class="component__lead">Bu bölüm Faz 3'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class AppShellSection {}
