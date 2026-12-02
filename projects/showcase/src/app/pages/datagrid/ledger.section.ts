import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SECTION_STYLES } from '../../ui/section.css';

/** Placeholder bâb, filled in Phase 4. */
@Component({
  selector: 'app-ledger-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="component" id="ledger" aria-labelledby="ledger-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Ledger</div>
      <h2 id="ledger-h" class="component__title">Defter</h2>
      <p class="component__lead">Bu bölüm Faz 4'te yazılıyor.</p>
    </section>
  `,
  styles: SECTION_STYLES,
})
export class LedgerSection {}
