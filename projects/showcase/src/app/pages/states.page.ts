import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { SpinnerSection } from './states/spinner.section';
import { StateSection } from './states/state.section';

/**
 * Phase 5b, the states (spec §19): empty, no match, loading, refreshing,
 * partial, error, stale, forbidden, not found — one component, always in the
 * content's own place.
 */
@Component({
  selector: 'app-states-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Fihrist, StateSection, SpinnerSection],
  template: `
    <app-page
      label="Faz 5b · §19"
      heading="Durumlar"
      lead="Veri her zaman orada değildir: henüz gelmemiştir, hiç yoktur, yarısı gelmiştir, eskimiştir ya da görmeye yetkiniz yoktur. Naif bunları tek bir dille ve içeriğin kendi yerinde söyler; çerçeve, şerit ve başlık satırı hiç kaybolmaz, kullanıcı nerede olduğunu bilir. Dönen çark, iskelet ve resim yoktur."
    >
      <div hasiye>
        <p class="nf-note"><b>Ortak dil</b>ne oldu · neyi etkiliyor · şimdi ne yapılabilir</p>
        <p class="nf-note"><b>Kaynak</b>spec §19, §9</p>
      </div>
      <app-fihrist route="durumlar" [entries]="entries" />
      <app-state-section />
      <app-spinner-section />
    </app-page>
  `,
})
export class StatesPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/durumlar');
}
