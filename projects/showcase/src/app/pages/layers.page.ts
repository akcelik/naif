import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Page } from '../ui/page';
import { LayerFoundationSection } from './layers/foundation.section';
import { MenuSection } from './layers/menu.section';
import { SelectPanelSection } from './layers/select.section';
import { DialogSection } from './layers/dialog.section';
import { ToastSection } from './layers/toast.section';
import { TooltipSection } from './layers/tooltip.section';

/**
 * Phase 2b, the layers (spec §17): everything that opens over the page, one
 * bâb each. A layer is a sheet laid on the page with its mat, never a line
 * (decision K-9).
 */
@Component({
  selector: 'app-layers-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    LayerFoundationSection,
    MenuSection,
    SelectPanelSection,
    DialogSection,
    ToastSection,
    TooltipSection,
  ],
  template: `
    <app-page
      label="Faz 2b · §17"
      heading="Katmanlar"
      lead="Sayfanın üstünde açılan her şey tek kuralla çizilir: sayfaya konmuş bir kâğıt, kenarsız. Zeminden tonuyla, alttaki çizgilerden paspartunun boşluğuyla ayrılır. Hiçbiri kaymaz, solmaz; açılır ve kapanır."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · 6 px paspartu · kenar yok · gölge yok · hareket yok
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17; kararlar K-9, K-10</p>
      </div>
      <nav class="fihrist" aria-labelledby="fihrist-h">
        <h2 id="fihrist-h" class="nf-label nf-cetvel">Fihrist</h2>
        <ol class="fihrist__list" lang="en">
          @for (c of layers; track c.name) {
            <li>
              <a class="fihrist__item" [href]="'katmanlar#' + anchor(c.name)">
                <span class="fihrist__name">{{ c.name }}</span>
                <span class="fihrist__sec">{{ c.section }}</span>
              </a>
            </li>
          }
        </ol>
      </nav>
      <app-layer-foundation-section />
      <!-- Phase 2b sections, in spec order: menu, select panel, dialog, toast, tooltip. -->
      <app-menu-section />
      <app-select-panel-section />
      <app-dialog-section />
      <app-toast-section />
      <app-tooltip-section />
    </app-page>
  `,
  styles: `
    .fihrist {
      margin-top: 72px;
    }
    .fihrist__list {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px 32px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }
    .fihrist__item {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      color: var(--nf-text-primary);
      text-decoration: none;
    }
    .fihrist__item:hover .fihrist__name {
      color: var(--nf-accent);
    }
    .fihrist__sec {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
    @media (max-width: 1080px) {
      .fihrist__list {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class LayersPage {
  protected readonly layers = COMPONENTS.filter((c) => c.phase === '2b');
  protected anchor(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-');
  }
}
