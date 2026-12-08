import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifAccordion,
  NaifAccordionPanelMeta,
  NaifAccordionPanel,
  NaifButton,
  NaifCode,
  NaifModal,
  NaifModalFooter,
  NaifReadonly,
  NaifSheet,
  NaifBadge,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const DELIVERY = `POST /hooks/alarms HTTP/1.1
Content-Type: application/json
X-Signature: sha256=6f1c0e2a9b…

{"alarm": "Node unreachable", "object": "HV-DC2-N05", "at": "2026-12-03T14:20:00Z"}
`;

/** Decision K-47: something that folds away, on its own or in a stack. */
@Component({
  selector: 'app-accordion-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ForceState,
    NaifAccordion,
    NaifAccordionPanelMeta,
    NaifAccordionPanel,
    NaifButton,
    NaifCode,
    NaifModal,
    NaifModalFooter,
    NaifReadonly,
    NaifSheet,
    NaifBadge,
  ],
  template: `
    <section class="component" id="accordion" aria-labelledby="accordion-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Accordion</div>
      <h2 id="accordion-h" class="component__title">Akordeon</h2>
      <p class="component__lead">
        Katlanıp açılan bir başlık. Tek başına metnin içinde bir kıvrımdır: bir şeyin nasıl
        çalıştığı, eski sürümler, isteğin ham hâli; okumak isteyen açar, istemeyenin önüne çıkmaz.
        Bir yığında her panel bir satırdır, çizgisi listeninki gibi durduğu yerden gelir; sheet'te
        başlık satırının tamamı hedeftir. Ok ağacın okudur, aynı 140 ms ile döner. Kapalı panelin
        içi sayfada kalır: tarayıcıda aranan bir söz onu bulur ve açar, içindeki alanlar yazılanı
        unutmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kıvrım</b>ok 12 px, 16 px kutuda, <code>text-tertiary</code>; söz 14/500
          <code>text-secondary</code>, imleçte <code>text-primary</code>; içerik sözün hizasından, 8
          px altta
        </p>
        <p class="nf-note">
          <b>Yığın</b>satır datagrid'inki: <code>grid-cell-y</code>, <code>type-cell</code> 500.
          Çizgi yerden: sayfada <code>line-rule</code>, kartta <code>line-divider</code>, pencerede
          ve sheet'te <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Sheet'te</b>satır kenardan kenara, 16 px içeriden; imleçte <code>surface-hover</code>,
          odak içe dönük hâle (K-14)
        </p>
        <p class="nf-note">
          <b>Tek başına</b><code>boxed</code>: çizgisiz, <code>sheet-shadow</code> ile kalkar, sheet
          zemini, satır yığınınki; <code>quiet</code>: metinde kıvrım
        </p>
        <p class="nf-note">
          <b>Yan</b>durumun noktası (sözü ekran okuyucuya), başlığın yanındaki rozet ya da buton,
          butonun dışındadır; butonu tanımlar
        </p>
        <p class="nf-note">
          <b>Erişim</b>başlık (h3) içinde buton; <code>aria-expanded</code>,
          <code>aria-controls</code>. Kapalı içerik <code>hidden="until-found"</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §14; K-42, K-47, K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Metnin içinde bir kıvrım"
        description="Bir sayfanın açıklaması, okumak isteyene. Kapalı, imleç üstünde, klavye odağında (imleç ve odak data-naif-state ile sabitlendi) ve açık. Açık olanın içinde bir kod bloğu: katlanan kod budur, kod bloğunun kendisi katlanmaz (K-45)."
      >
        <ng-template>
          <div
            class="page"
            [appForceState]="{
              '.hover .naif-accordion-panel__toggle': 'hover',
              '.focus .naif-accordion-panel__toggle': 'focus',
            }"
          >
            <p class="say">
              Alarms are sent to each endpoint as they are raised, and again when they clear.
            </p>
            <naif-accordion-panel variant="quiet" title="How deliveries are signed and retried">
              <p class="say">
                Each delivery is an HTTPS POST, retried with backoff until the endpoint accepts it.
              </p>
            </naif-accordion-panel>
            <naif-accordion-panel variant="quiet" class="hover" title="Which events are sent">
              <p class="say">Raised, acknowledged and cleared alarms; nothing else.</p>
            </naif-accordion-panel>
            <naif-accordion-panel
              variant="quiet"
              class="focus"
              title="What an endpoint must answer"
            >
              <p class="say">A 2xx within 10 seconds; anything else is retried.</p>
            </naif-accordion-panel>
            <naif-accordion-panel variant="quiet" title="The last delivery" [(expanded)]="lastOpen">
              <naif-code [code]="delivery" title="Delivery 4127" language="http" />
            </naif-accordion-panel>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Sheet'te bir yığın: bir VM'in sürücüleri"
        description="Her sürücü bir satır. Başlık satırının tamamı hedeftir: imleçte ton, klavyede içe dönük hâle (sabitlendi). İkinci sürücünün yanında durumu ve geri alma butonu durur; butonun dışındadırlar ve onu tanımlarlar. Açık panelin içi başlığın sözünün hizasından başlar."
      >
        <ng-template>
          <naif-sheet
            class="wide"
            title="Disks"
            [appForceState]="{
              '.d3 .naif-accordion-panel__toggle': 'hover',
              '.d4 .naif-accordion-panel__toggle': 'focus',
            }"
          >
            <naif-accordion>
              <naif-accordion-panel title="Disk 1 · os.vhdx" [(expanded)]="osOpen">
                <div class="facts">
                  <naif-readonly
                    label="Path"
                    value="C:\\ClusterStorage\\Volume1\\SQL-PRD-01\\os.vhdx"
                    mono
                  />
                  <naif-readonly label="Size"
                    ><span dir="ltr">128 <span class="unit">GB</span></span></naif-readonly
                  >
                  <naif-readonly label="Controller" value="SCSI 0 · location 0" />
                </div>
              </naif-accordion-panel>
              <naif-accordion-panel title="Disk 2 · data.vhdx">
                <naif-badge naifAccordionPanelMeta status="warning">Changed</naif-badge>
                <button naif-button size="sm" variant="flat" naifAccordionPanelMeta>Undo</button>
                <div class="facts">
                  <naif-readonly label="Size"
                    ><span dir="ltr"
                      >512 <span class="unit">GB</span> → 768 <span class="unit">GB</span></span
                    ></naif-readonly
                  >
                </div>
              </naif-accordion-panel>
              <naif-accordion-panel class="d3" title="Disk 3 · logs.vhdx">
                <div class="facts">
                  <naif-readonly label="Size"
                    ><span dir="ltr">64 <span class="unit">GB</span></span></naif-readonly
                  >
                </div>
              </naif-accordion-panel>
              <naif-accordion-panel class="d4" title="DVD drive">
                <div class="facts"><naif-readonly label="Media" value="None" /></div>
              </naif-accordion-panel>
            </naif-accordion>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Sayfada ve pencerede"
        description="Sayfada bir yığın cetvelle kapanır, üstünden altından da: sürüm notları gibi. Pencerede satır çizgisiyle kapanır, pencerenin metniyle aynı kenardan başlar; ileri ayarlar açmak isteyene kalır."
      >
        <ng-template>
          <div class="pair">
            <div class="page">
              <p class="say">Release notes</p>
              <naif-accordion>
                <naif-accordion-panel title="0.7.0 · 4 December" [(expanded)]="notesOpen">
                  <p class="say">A wizard, a list and a progress bar.</p>
                </naif-accordion-panel>
                <naif-accordion-panel title="0.6.0 · 3 December">
                  <p class="say">Search in the showcase.</p>
                </naif-accordion-panel>
                <naif-accordion-panel title="0.5.0 · 2 December">
                  <p class="say">The public API is written down.</p>
                </naif-accordion-panel>
              </naif-accordion>
            </div>
            <naif-modal inline title="Export the inventory" size="sm">
              <p class="say">A CSV of every VM, with its host and its state.</p>
              <naif-accordion>
                <naif-accordion-panel title="Advanced options">
                  <p class="say">Columns, separator and time zone.</p>
                </naif-accordion-panel>
              </naif-accordion>
              <naif-modal-footer>
                <button naif-button variant="flat">Cancel</button>
                <button naif-button variant="primary">Export</button>
              </naif-modal-footer>
            </naif-modal>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Tek başına, gölgeli; durumuyla"
        description="Bir yığında olmayan panel zeminden gölgesiyle kalkan bir satırdır (boxed, varsayılan): bir denetimin sonucu gibi. Durum başlığın yanında bir noktadır, sözünü ekran okuyucu okur; butonun dışında durur ve onu tanımlar; renkli bir ray yoktur."
      >
        <ng-template>
          <div class="page stack">
            <naif-accordion-panel title="VLAN 1200 reaches every host" status="success">
              <p class="say">Eight of eight hosts answered on 172.16.75.0/24.</p>
            </naif-accordion-panel>
            <naif-accordion-panel
              title="CSV-DC2-03 is reachable from every node"
              status="critical"
              [(expanded)]="checkOpen"
            >
              <p class="say">HV-DC2-N02 and HV-DC2-N05 lost both paths at 11:46.</p>
            </naif-accordion-panel>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifAccordion"
        [rows]="[
          ['naif-accordion', 'component', '—', 'Yığın: panel başına bir satır, çizgi yerden'],
          ['naif-accordion-panel', 'component', '—', 'Katlanan başlık; yığında bir satır'],
          ['title', 'string', '—', 'Başlık: butonun adı'],
          ['level', '2 … 6', '3', 'Başlığın düzeyi'],
          [
            'variant',
            'boxed | quiet',
            'boxed',
            'Tek başına: gölgeyle kalkan satır ya da metinde kıvrım',
          ],
          ['status', 'NaifStatus', 'neutral', 'Başlığın yanında nokta; sözü ekran okuyucuya'],
          ['expanded', 'boolean (model)', 'false', 'Açık; iki yönlü'],
          ['toggle()', 'method', '—', 'Açar ya da kapatır'],
          [
            '[naifAccordionPanelMeta]',
            'directive',
            '—',
            'Başlığın yanında, butonun dışında; tanımlar',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .wide {
        max-width: 640px;
      }
      .page {
        max-width: 560px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .say {
        margin: 0 0 12px;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .say:last-child {
        margin-bottom: 0;
      }
      .page > naif-accordion-panel + naif-accordion-panel {
        margin-block-start: 8px;
      }
      .page > naif-accordion-panel {
        margin-block-end: 8px;
      }
      .stack > naif-accordion-panel {
        margin-block-end: 0;
      }
      .facts {
        display: grid;
        gap: 4px;
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 720px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class AccordionSection {
  protected readonly delivery = DELIVERY;
  protected readonly lastOpen = signal(true);
  protected readonly osOpen = signal(true);
  protected readonly notesOpen = signal(false);
  protected readonly checkOpen = signal(true);
}
