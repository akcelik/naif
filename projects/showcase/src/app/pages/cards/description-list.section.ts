import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifBadge,
  NaifButton,
  NaifDesc,
  NaifDescActions,
  NaifDescriptionList,
  NaifSheet,
  type NaifDescItem,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** UIStruct's description list (K-61): label · value rows in a dl. */
@Component({
  selector: 'app-description-list-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifBadge,
    NaifButton,
    NaifDesc,
    NaifDescActions,
    NaifDescriptionList,
    NaifSheet,
  ],
  template: `
    <section class="component" id="description-list" aria-labelledby="description-list-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Description list</div>
      <h2 id="description-list-h" class="component__title">Tanım listesi</h2>
      <p class="component__lead">
        Bir şeyin olguları, ad ve değer olarak: adresi, sürümü, nerede çalıştığı. Gerçek bir
        <code>dl</code>'dir; satırları bir <code>items</code> dizisinden ya da yazılarak gelir,
        böylece bir değer bir rozet, bir bağlantı ya da bir buton taşıyabilir. Kendi çerçevesi
        yoktur: satırlarını durduğu yerin çizgisiyle ayırır. Bir nesnenin gruplanmış ayarları ise
        property sheet'tir; o da aynı satırları kullanır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>ad <code>text-tertiary</code>, değer <code>text-primary</code>, 14; iç boşluk
          6 dikey; satırlar arası çizgi yalnız aralarında
        </p>
        <p class="nf-note">
          <b>Çizgi</b>sayfada <code>line-rule</code>, kartta <code>line-divider</code>, sheet'te
          <code>line-row</code> (kenardan kenara, 16 içeride)
        </p>
        <p class="nf-note">
          <b>Hizalama</b>between (değer sonda) · start (addan hemen sonra) · grid (tek ad kolonu) ·
          inline (yan yana, ad değerin üstünde 12)
        </p>
        <p class="nf-note">
          <b>Değer</b>mono 13; muted <code>text-tertiary</code>; bağlantı <code>accent</code> 500;
          sorunlu <code>status-watch</code> 600; altında 12 sessiz satır
        </p>
        <p class="nf-note"><b>Durum</b>addan önce 6 px nokta, sözü ekran okuyucuya</p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §9, §13; K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Sayfada ve sheet'te"
        description="Solda sayfanın üstünde, değer satırın sonunda: adres mono, durum adın önünde bir nokta, sürüm bir bağlantı ve altında sessiz bir satır. Sağda aynı liste bir sheet'in içinde: satırlar kenardan kenara line-row ile ayrılır; atanmamış QoS izle renginde, yanında Assign."
      >
        <ng-template>
          <div class="pair">
            <naif-description-list>
              <div naifDesc label="IPv4" mono>172.16.75.100/24</div>
              <div
                naifDesc
                label="Agent"
                status="success"
                statusLabel="Connected"
                description="last seen 12 s ago"
              >
                connected
              </div>
              <div naifDesc label="Version" href="#description-list">1.4.2</div>
              <div naifDesc label="Previous" muted>1.4.1</div>
              <div naifDesc label="IPv6"><naif-badge status="success">Enabled</naif-badge></div>
            </naif-description-list>
            <naif-sheet title="HV-DC2-N03">
              <naif-description-list>
                <div naifDesc label="Cluster" href="#description-list">DC2.TnD.CL.01</div>
                <div naifDesc label="Object ID" mono copyable copyLabel="Copy object ID">
                  01JDZ8K4T6R2M9V3QX5HB7C1NE
                </div>
                <div naifDesc label="Storage QoS" status="warning">
                  None
                  <button naif-button size="sm" naifDescActions>Assign</button>
                </div>
              </naif-description-list>
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hizalama"
        description="start: değer adın hemen ardında. grid: bütün değerler tek bir çizgide başlar; ad kolonu en uzun adın genişliğinde ya da labelWidth ile sabit. Satırlar items dizisinden: sayı yerel biçimle yazılır."
      >
        <ng-template>
          <div class="pair">
            <naif-description-list align="start" [items]="vlan" />
            <naif-description-list align="grid" labelWidth="120px" [items]="vlan" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Yan yana"
        description="inline: çiftler yan yana durur, her ad değerinin üstünde. Sayfanın bir şeridi değil, bir şeyin birkaç olgusudur; şerit stat strip'tir."
      >
        <ng-template>
          <naif-description-list inline>
            <div naifDesc label="Hosts">8</div>
            <div naifDesc label="VMs">214</div>
            <div naifDesc label="Datastore" mono>DS-DC2-03</div>
            <div naifDesc label="Owner">Platform team</div>
          </naif-description-list>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDescriptionList"
        [rows]="[
          ['naif-description-list', 'component', '—', 'Bir dl; çerçevesiz, çizgi yerden'],
          ['items', 'NaifDescItem[]', '[]', 'label, value, mono, muted; yazılanlardan önce'],
          ['align', 'between | start | grid', 'between', 'Değerin yeri'],
          ['labelWidth', 'string | null', 'null', 'grid’in ad kolonu: 160px'],
          ['inline', 'boolean', 'false', 'Yan yana; ad değerin üstünde'],
        ]"
      />
      <app-api-table
        of="NaifDesc"
        [rows]="[
          ['div[naifDesc] · naif-desc', 'component', '—', 'dt + dd; listede div, tek başına öğe'],
          ['label', 'string', 'zorunlu', 'dt, text-tertiary'],
          ['mono / muted', 'boolean', 'false', 'Mono 13 / sessiz mürekkep'],
          [
            'status / statusLabel',
            'NaifStatus | null / string',
            'null',
            'Addan önce nokta; uyarı ve kritik değeri boyar',
          ],
          ['icon', 'NaifIconKey', '—', 'Addan önce ikon'],
          ['description', 'string', '—', 'Değerin altında sessiz satır'],
          ['href / routerLink', 'string / NaifRouterLink', '—', 'Değer bağlantı olur'],
          [
            'queryParams / queryParamsHandling / fragment',
            'Params / … / string',
            '—',
            'routerLink’in sorgusu ve parçası',
          ],
          ['target', 'string', '—', '_blank güvenli rel ile'],
          ['copyable / copyLabel', 'boolean / string', 'false', '28 px flat kopyala'],
          ['[naifDescActions]', 'directive', '—', 'Sağda değeri düzelten eylem'],
          ['editable …', '—', '—', 'Yerinde düzenleme: property sheet’in künyesinde'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 32px;
        align-items: start;
      }
      @media (max-width: 760px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class DescriptionListSection {
  protected readonly vlan: NaifDescItem[] = [
    { label: 'VLAN', value: '1200' },
    { label: 'Subnet', value: '172.16.75.0/24', mono: true },
    { label: 'Gateway', value: '172.16.75.1', mono: true },
    { label: 'Free addresses', value: 1204, muted: true },
  ];
}
