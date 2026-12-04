import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { AppShellSection } from './shell/app-shell.section';
import { BreadcrumbSection } from './shell/breadcrumb.section';
import { PageHeaderSection } from './shell/page-header.section';
import { TabsSection } from './shell/tabs.section';
import { StatStripSection } from './shell/stat-strip.section';
import { AdvisorySection } from './shell/advisory.section';
import { SignInSection } from './shell/sign-in.section';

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
    AdvisorySection,
    SignInSection,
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
      </div>
      <app-fihrist route="kabuk" [entries]="entries" />
      <app-app-shell-section />
      <app-breadcrumb-section />
      <app-page-header-section />
      <app-tabs-section />
      <app-stat-strip-section />
      <app-advisory-section />
      <app-sign-in-section />
    </app-page>
  `,
})
export class ShellPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/kabuk');
}
