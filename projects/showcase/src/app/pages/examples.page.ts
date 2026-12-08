import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Page } from '../ui/page';
import { DashboardExample } from './examples/dashboard.section';
import { InventoryExample } from './examples/inventory.section';
import { HostExample } from './examples/host.section';
import { AlertsExample } from './examples/alerts.section';

/**
 * The examples (K-81): whole screens of an application made only of Naif's
 * parts, one plate (levha) each — where the parts are seen together, at the
 * theme and density chosen in the bar.
 */
@Component({
  selector: 'app-examples-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, DashboardExample, InventoryExample, HostExample, AlertsExample],
  template: `
    <app-page
      label="Levhalar"
      heading="Örnekler"
      lead="Bileşenler tek tek değil, bir uygulamanın ekranında birlikte okunur. Her levha bir ekranın içerik alanıdır: bir veri merkezinin panosu, makinelerin envanteri, bir makinenin ayrıntısı, uyarı konsolu. Hepsi yalnız Naif'in parçalarıyla kurulur; üst çubukta seçilen tema ve yoğunlukla çizilir, dar ekranda kendini toplar."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Okuma</b>levha · içerik alanı · uygulamanın kabuğu Kabuk bölümünde
        </p>
        <p class="nf-note"><b>Veri</b>örnek; saatler sabit, sayılar uydurma</p>
        <p class="nf-note"><b>Kaynak</b>K-81; UIStruct senaryoları</p>
      </div>
      <app-dashboard-example />
      <app-inventory-example />
      <app-host-example />
      <app-alerts-example />
    </app-page>
  `,
})
export class ExamplesPage {}
