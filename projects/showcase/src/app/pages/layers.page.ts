import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { LayerFoundationSection } from './layers/foundation.section';
import { MenuSection } from './layers/menu.section';
import { SelectPanelSection } from './layers/select.section';
import { DialogSection } from './layers/dialog.section';
import { WizardSection } from './layers/wizard.section';
import { ToastSection } from './layers/toast.section';
import { TooltipSection } from './layers/tooltip.section';
import { DrawerSection } from './layers/drawer.section';
import { PopoverSection } from './layers/popover.section';
import { SignpostSection } from './layers/signpost.section';
import { CommandPaletteSection } from './layers/command-palette.section';
import { TourSection } from './layers/tour.section';
import { HotkeysSection } from './layers/hotkeys.section';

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
    Fihrist,
    LayerFoundationSection,
    MenuSection,
    SelectPanelSection,
    DialogSection,
    WizardSection,
    ToastSection,
    TooltipSection,
    DrawerSection,
    PopoverSection,
    SignpostSection,
    CommandPaletteSection,
    TourSection,
    HotkeysSection,
  ],
  template: `
    <app-page
      label="Faz 2b · §17"
      heading="Katmanlar"
      lead="Sayfanın üstünde açılan her şey tek kuralla çizilir: sayfaya konmuş bir kâğıt, kenarsız. Zeminden tonuyla, alttaki çizgilerden paspartunun boşluğuyla ayrılır; menü ise yumuşak bir gölgeyle. Hiçbiri kaymaz, solmaz; açılır ve kapanır."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · 6 px paspartu, menüde gölge · kenar yok · hareket yok
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17; kararlar K-9, K-10, K-46, K-52, K-76</p>
      </div>
      <app-fihrist route="katmanlar" [entries]="layers" />
      <app-layer-foundation-section />
      <!-- Phase 2b sections, in spec order: menu, select panel, dialog (and the
           wizard, its wide form), toast, tooltip. -->
      <app-menu-section />
      <app-select-panel-section />
      <app-dialog-section />
      <app-wizard-section />
      <app-toast-section />
      <app-tooltip-section />
      <!-- UIStruct's other layers (K-52): drawer, popover, signpost, command
           palette, tour, hotkeys. -->
      <app-drawer-section />
      <app-popover-section />
      <app-signpost-section />
      <app-command-palette-section />
      <app-tour-section />
      <app-hotkeys-section />
    </app-page>
  `,
})
export class LayersPage {
  protected readonly layers = COMPONENTS.filter((c) => c.phase === '2b');
}
