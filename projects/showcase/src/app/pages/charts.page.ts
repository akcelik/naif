import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { TimeSeriesSection } from './charts/time-series.section';
import { BarRankingSection } from './charts/bar-ranking.section';
import { SmallMultiplesSection } from './charts/small-multiples.section';

/**
 * Phase 5b, the charts (spec §20): the same line language — ink for series,
 * colour only past a threshold or at an event, names on the lines instead of
 * a legend.
 */
@Component({
  selector: 'app-charts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Fihrist, TimeSeriesSection, BarRankingSection, SmallMultiplesSection],
  template: `
    <app-page
      label="Faz 5b · §20"
      heading="Grafikler"
      lead="Grafik de aynı çizgi dilini konuşur: ızgara yalnız yataydır ve en silik tondadır, seriler mürekkeple çizilir, renk ancak bir eşik aşılınca ya da bir olay işaretlenince girer. Lejant yoktur; her çizgi adını ve son değerini kendi ucunda taşır. Kısa tepeler ortalamanın içinde kaybolmaz."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>yatay ızgara line-divider · seri mürekkep · eşik kesik · olay critical
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20, §9, §15</p>
      </div>
      <app-fihrist route="grafikler" [entries]="entries" />
      <app-time-series-section />
      <app-bar-ranking-section />
      <app-small-multiples-section />
    </app-page>
  `,
})
export class ChartsPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/grafikler');
}
