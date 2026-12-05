import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { AppShellSection } from './shell/app-shell.section';
import { BreadcrumbSection } from './shell/breadcrumb.section';
import { PageHeaderSection } from './shell/page-header.section';
import { TabsSection } from './shell/tabs.section';
import { StatStripSection } from './shell/stat-strip.section';
import { MetricTileSection } from './shell/metric-tile.section';
import { AdvisorySection } from './shell/advisory.section';
import { AlertBarSection } from './shell/alert-bar.section';
import { LoginSection } from './shell/login.section';
import { ToolbarSection } from './shell/toolbar.section';
import { MenubarSection } from './shell/menubar.section';
import { NavSection } from './shell/nav.section';
import { SplitterSection } from './shell/splitter.section';
import { StackSection } from './shell/stack.section';
import { SectionMenuSection } from './shell/section-menu.section';
import { ProductSwitcherSection } from './shell/product-switcher.section';
import { NotificationCenterSection } from './shell/notification-center.section';
import { SpeedDialSection } from './shell/speed-dial.section';
import { WindowSection } from './shell/window.section';
import { ChatSection } from './shell/chat.section';

/**
 * Phase 3, the shell (spec §18) and the object page's head (§10): the frame
 * an operator works in, then the five parts every object page opens with.
 */
@Component({
  selector: 'app-shell-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    Fihrist,
    AppShellSection,
    BreadcrumbSection,
    PageHeaderSection,
    TabsSection,
    StatStripSection,
    MetricTileSection,
    AdvisorySection,
    AlertBarSection,
    LoginSection,
    ToolbarSection,
    MenubarSection,
    NavSection,
    SplitterSection,
    StackSection,
    SectionMenuSection,
    ProductSwitcherSection,
    NotificationCenterSection,
    SpeedDialSection,
    WindowSection,
    ChatSection,
  ],
  template: `
    <app-page
      label="Faz 3 · §10, §18"
      heading="Kabuk"
      lead="Bir operatörün bütün gün içinde durduğu çerçeve: üstte çubuk, solda görünümler ve gezgin, altta süren işler, ortada nesnenin sayfası. Bölgeler birbirinden yalnız bir çizgiyle ayrılır; gölge, renkli şerit ya da koyu kenar yoktur. Kabuk kâğıttır, içerik zemindir."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>kabuk sheet · içerik ground · bölgeler arası 1 px line-frame
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §18; karar K-14, K-48</p>
        <p class="nf-note">
          <b>Yerleşim</b>araç ve menü çubuğu, bölücü, yığın, bölüm menüsü, ürün değiştirici,
          bildirim merkezi, hızlı eylem, pencere, sohbet: UIStruct’tan; K-55
        </p>
      </div>
      <app-fihrist route="kabuk" [entries]="entries" />
      <app-app-shell-section />
      <app-breadcrumb-section />
      <app-page-header-section />
      <app-tabs-section />
      <app-stat-strip-section />
      <app-metric-tile-section />
      <app-advisory-section />
      <app-alert-bar-section />
      <app-login-section />
      <app-toolbar-section />
      <app-menubar-section />
      <app-nav-section />
      <app-splitter-section />
      <app-stack-section />
      <app-section-menu-section />
      <app-product-switcher-section />
      <app-notification-center-section />
      <app-speed-dial-section />
      <app-window-section />
      <app-chat-section />
    </app-page>
  `,
})
export class ShellPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/kabuk');
}
