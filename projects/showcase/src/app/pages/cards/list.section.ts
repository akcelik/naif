import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifObjectCard,
  NaifObjectCardContext,
  NaifObjectCardMeasure,
  NaifModal,
  NaifModalFooter,
  NaifIcon,
  NaifList,
  NaifListItemTrailing,
  NaifListItemDescription,
  NaifListItem,
  NaifListItemLeading,
  NaifListLink,
  NaifListItemMeta,
  NaifSheet,
  NaifSheetActions,
  NaifSheetFooter,
  NaifEmptyState,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

interface Alarm {
  state: NaifStatus | NaifStatusExtra;
  said: string;
  what: string;
  object: string;
  at: string;
  acked?: string;
}

interface Run {
  id: number;
  state: NaifStatus | NaifStatusExtra;
  said: string;
  scope: string;
  took: string;
}

/** Decision K-42: a short list of things, its lines taken from where it stands. */
@Component({
  selector: 'app-list-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ForceState,
    NaifButton,
    NaifObjectCard,
    NaifObjectCardContext,
    NaifObjectCardMeasure,
    NaifModal,
    NaifModalFooter,
    NaifIcon,
    NaifList,
    NaifListItemTrailing,
    NaifListItemDescription,
    NaifListItem,
    NaifListItemLeading,
    NaifListLink,
    NaifListItemMeta,
    NaifSheet,
    NaifSheetActions,
    NaifSheetFooter,
    NaifEmptyState,
    NaifBadge,
  ],
  template: `
    <section class="component" id="list" aria-labelledby="list-h">
      <div class="component__label nf-cetvel" lang="en">§6 · List</div>
      <h2 id="list-h" class="component__title">Liste</h2>
      <p class="component__lead">
        Birkaç şeyin kısa dökümü: etkin alarmlar, bulgular, bir grubun üyeleri, bir eylemin
        dokunacağı nesneler. Tablo, satırlarını hak etmek için kolonlar ve bir başlık satırı ister;
        durumu olan kısa bir döküm ikisini de istemez. Her satır aynı dört kolonu paylaşır: başta
        durum, tür ya da saat; ortada başlık ve altında sessiz bir satır; sonda saat ya da sayı; en
        sonda eylem. Satırda ne olursa olsun başlıklar tek bir hizadan başlar. Liste çizgisini
        durduğu yerden alır: sheet'te kenardan kenara en silik çizgi, kartta çerçeveye değmeyen
        ayırıcı, pencerede satır çizgisi, sayfada cetvel. Sheet'te başlığı bir yol olan satırın
        tamamı hedeftir, ağacın satırı gibi; başka yerde yalnız ad bağlantıdır. Bir iş gören satır
        etkileşimlidir: nerede durursa dursun hedeftir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>datagrid'inki: iç boşluk <code>grid-cell-y</code> (11, sıkta 8), yazı
          <code>type-cell</code> (14, sıkta 13); 28 px buton satırı uzatmaz
        </p>
        <p class="nf-note">
          <b>Kolonlar</b>baş · başlık ve ayrıntı · bilgi · eylem; başın ardından 12, bilgiden önce
          16, eylemden önce 12 px. Ayrıntı 12 <code>text-tertiary</code>, bilgi 12.5
          <code>text-tertiary</code> ve sona yaslı
        </p>
        <p class="nf-note">
          <b>Çizgi</b>sheet'te <code>line-row</code>, 16 px içeriden kenardan kenara; kartta
          <code>line-divider</code>; pencerede <code>line-row</code>, sayfada
          <code>line-rule</code>, ikisinde listenin üstünde ve altında da
        </p>
        <p class="nf-note">
          <b>Hedef</b>sheet'te satır: <code>surface-hover</code>; gösterilen
          <code>surface-selected</code> ve başlık 500; odak içe dönük hâle. Başka yerde ad: accent,
          500
        </p>
        <p class="nf-note">
          <b>Etkileşimli</b>baş, başlık ve bilgi tek bir native buton; hover
          <code>surface-hover</code>, seçili <code>surface-selected</code>; kilitli
          <code>text-disabled</code>, gerekçesi tooltip'te
        </p>
        <p class="nf-note"><b>Dar</b>400 px'ten dar listede bilgi başlığın altına iner, eylem başlığın satırında kalır</p>
        <p class="nf-note"><b>Boş</b>boş liste çizilmez; yerinde durum bileşeni (§19)</p>
        <p class="nf-note"><b>Kaynak</b>spec §6, §12, §17; K-42, K-61, K-64</p>
      </div>

      <app-demo
        letter="A"
        heading="Sheet'te: etkin alarmlar"
        description="Bir veri listesi sheet'e çıkar. Başta durum, sözüyle; ortada ne olduğu ve hangi nesnede; sonda ne zamandan beri; en sonda eylem. Onaylanmış alarmın butonu gerekçesini söyler, gizlenmez. Satırların başlıkları, baştaki sözün uzunluğu ne olursa olsun tek hizadadır."
      >
        <ng-template>
          <naif-sheet class="wide" title="Active alarms">
            <a naif-button variant="flat" size="sm" naifSheetActions href="#list">View all</a>
            <ul naif-list>
              @for (a of alarms; track a.what) {
                <li naif-list-item>
                  <naif-badge naifListItemLeading [status]="a.state">{{ a.said }}</naif-badge>
                  {{ a.what }}
                  <span naifListItemDescription mono>{{ a.object }}</span>
                  <span naifListItemMeta>{{ a.at }}</span>
                  <button
                    naif-button
                    size="sm"
                    naifListItemTrailing
                    [disabled]="!!a.acked"
                    [disabledReason]="a.acked ? 'Acknowledged by ' + a.acked : ''"
                  >
                    Acknowledge
                  </button>
                </li>
              }
            </ul>
            <naif-sheet-footer><span>3 of 12 alarms</span></naif-sheet-footer>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Satır hedeftir: hangisi gösterilsin"
        description="Ana ve ayrıntı: başlık bir buton, ayrıntı yanda açılır. Satırın neresine basılsa başlığa gider; eylem butonu ve seçilen metin kendinindir. Dinlenen, imlecin altındaki, gösterilen ve klavyenin odakladığı (içe dönük hâle, K-14) satır; imleç ve odak data-naif-state ile sabitlendi."
      >
        <ng-template>
          <naif-sheet
            class="narrow"
            title="Backup runs"
            [appForceState]="{ '.run-411': 'hover', '.run-409': 'focus' }"
          >
            <ol naif-list>
              @for (r of runs; track r.id) {
                <li naif-list-item [class]="'run-' + r.id">
                  <naif-badge naifListItemLeading [status]="r.state">{{ r.said }}</naif-badge>
                  <button naifListLink [current]="r.id === shown()" (click)="shown.set(r.id)">
                    Run {{ r.id }}
                  </button>
                  <span naifListItemDescription>{{ r.scope }}</span>
                  <span naifListItemMeta>{{ r.took }}</span>
                </li>
              }
            </ol>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Kartta ve pencerede"
        description="Kartta liste kartın yazısından başlar, satırlarını çerçeveye değmeyen ayırıcı böler. 400 px'ten dar bir listede bilgi başlığın altına iner, eylem başlığın satırının sonunda kalır. Pencerede liste gövdenin metniyle aynı kenardan başlar ve üstünden altından satır çizgisiyle kapanır, onay penceresinin nesneleri gibi. Ad bir bağlantıysa accent ve 500'dür."
      >
        <ng-template>
          <div class="pair">
            <naif-object-card kind="cluster" name="DC2.TnD.CL.01" context="DC2" statusText="Up">
              <div naif-object-card-measure label="Hosts" [value]="3"></div>
              <div naif-object-card-measure label="VMs" [value]="64"></div>
              <div naifObjectCardContext>
                <ul naif-list aria-label="Nodes">
                  @for (n of nodes; track n[0]) {
                    <li naif-list-item>
                      <naif-badge
                        naifListItemLeading
                        [status]="n[1] === 'Up' ? 'success' : 'accent'"
                        >{{ n[1] }}</naif-badge
                      >
                      <a naifListLink href="#list">{{ n[0] }}</a>
                      <span naifListItemMeta>{{ n[2] }}</span>
                    </li>
                  }
                </ul>
              </div>
            </naif-object-card>
            <naif-modal inline title="Move 3 VMs to HV-DC2-N04?" size="sm">
              <p class="ask">Each keeps running; memory is copied while the guest works.</p>
              <ul naif-list>
                @for (v of vms; track v[0]) {
                  <li naif-list-item mono>
                    <naif-icon naifListItemLeading name="vm" />
                    {{ v[0] }}
                    <span naifListItemDescription mono>{{ v[1] }}</span>
                    <span naifListItemMeta>{{ v[2] }} <span class="unit">GB</span></span>
                  </li>
                }
              </ul>
              <naif-modal-footer>
                <button naif-button variant="flat">Cancel</button>
                <button naif-button variant="primary">Move 3 VMs</button>
              </naif-modal-footer>
            </naif-modal>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sayfada ve boşken"
        description="Sayfanın kendi bilgisi zeminde kalır: liste metnin arasında, üstünden altından cetvelle kapanır. Gösterecek bir şey yoksa boş liste çizilmez; yerinde durum bileşeni durur, sheet'in bandı yerinde kalır (§19)."
      >
        <ng-template>
          <div class="pair">
            <div class="page">
              <p class="say">Before the cluster is upgraded:</p>
              <ul naif-list aria-label="Checks">
                @for (c of checks; track c[1]) {
                  <li naif-list-item>
                    <naif-badge naifListItemLeading [status]="c[0]">{{ c[2] }}</naif-badge>
                    {{ c[1] }}
                  </li>
                }
              </ul>
            </div>
            <naif-sheet title="Active alarms">
              <naif-empty-state variant="empty" noun="alarms" title="No active alarms" />
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Etkileşimli satır"
        description="interactive satırın başı, başlığı ve bilgisi tek bir native buton olur; satırın neresine basılsa activated çıkar, sondaki eylem ayrı bir hedeftir. Durum başın önünde bir noktadır, seçili satır seçim tonundadır. Kilitli satır sekme durağını korur, aria-disabled taşır ve gerekçesini tooltip'te yalnız kilitliyken söyler. Sağda sık liste ve satırı olmayan listenin emptyText'i."
      >
        <ng-template>
          <div class="pair">
            <naif-sheet title="VLANs">
              <naif-list ariaLabel="VLANs">
                @for (v of vlans; track v.id) {
                  <naif-list-item
                    interactive
                    [status]="v.status"
                    [selected]="v.id === vlan()"
                    [disabled]="!!v.locked"
                    [disabledReason]="v.locked ?? ''"
                    (activated)="vlan.set(v.id)"
                  >
                    VLAN {{ v.id }}
                    <span naifListItemDescription mono>{{ v.subnet }}</span>
                    <span naifListItemMeta>{{ v.hosts }} hosts</span>
                    <button naif-button variant="flat" size="sm" naifListItemTrailing>Edit</button>
                  </naif-list-item>
                }
              </naif-list>
            </naif-sheet>
            <div class="stack">
              <naif-sheet title="Volumes">
                <naif-list dense ariaLabel="Volumes">
                  @for (d of volumes; track d[0]) {
                    <naif-list-item interactive>
                      {{ d[0] }}
                      <span naifListItemMeta>{{ d[1] }} <span class="unit">TB</span></span>
                    </naif-list-item>
                  }
                </naif-list>
              </naif-sheet>
              <naif-sheet title="Snapshots">
                <naif-list ariaLabel="Snapshots" emptyText="No snapshots on this volume" />
              </naif-sheet>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifList"
        [rows]="[
          [
            'naif-list · ul|ol[naif-list]',
            'component',
            '—',
            'Liste: satırlar tek ızgarada; çizgisi yerinden',
          ],
          ['ariaLabel', 'string', '—', 'Listenin adı; yoksa aria-label'],
          ['dense', 'boolean', 'false', 'Sık satırlar: data-naif-density'],
          ['flush', 'boolean', 'false', 'Kendi üst ve alt çizgisi, satırların iç boşluğu yok'],
          ['dividers', 'boolean', 'true', 'Satırlar arası çizgi'],
          ['wrap', 'boolean', 'false', 'Baş ve bilgi başlığın ilk satırında'],
          ['emptyText', 'string', '—', 'Satır yokken durum bileşeninin cümlesi'],
          [
            'naif-list-item · li[naif-list-item]',
            'component',
            '—',
            'Satır: baş · başlık ve açıklama · bilgi · son',
          ],
          ['interactive', 'boolean', 'false', 'Baş, başlık ve bilgi tek bir native buton'],
          ['(activated)', 'void', '—', 'Etkileşimli satıra basıldı'],
          ['selected', 'boolean', 'false', 'aria-current, seçim tonu'],
          [
            'disabled / disabledReason',
            'boolean / string',
            'false / —',
            'aria-disabled; gerekçe tooltip’te, yalnız kilitliyken',
          ],
          ['status', 'NaifStatus | null', 'null', 'Başın önünde nokta ve sözü'],
          ['wrap', 'boolean', 'false', 'Bu satır için listenin wrap’i'],
          ['mono', 'boolean', 'false', 'Başlık bir tanımlayıcı: mono'],
          ['[naifListItemLeading]', 'directive', '—', 'Baştaki durum, tür ya da saat; ortak kolon'],
          ['[naifListItemDescription]', 'directive', '—', 'Başlığın altındaki sessiz satır; mono'],
          ['[naifListItemMeta]', 'directive', '—', 'Sondaki sessiz söz: saat, sayı; sona yaslı'],
          ['[naifListItemTrailing]', 'directive', '—', 'Sondaki eylem; kendi sekme durağı'],
          [
            'a|button[naifListLink]',
            'directive',
            '—',
            'Başlık bir yol; sheet içinde satırın tamamı',
          ],
          ['current', 'boolean', 'false', 'Şimdi gösterilen: aria-current, seçim tonu'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .wide {
        max-width: 760px;
      }
      .narrow {
        max-width: 520px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .stack {
        display: grid;
        gap: 24px;
      }
      .ask,
      .say {
        margin: 0 0 12px;
      }
      .say {
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .unit {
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
export class ListSection {
  protected readonly alarms: Alarm[] = [
    {
      state: 'critical',
      said: 'Critical',
      what: 'Node unreachable',
      object: 'HV-DC2-N05',
      at: '14:20',
    },
    {
      state: 'warning',
      said: 'Watch',
      what: 'Datastore latency above 40 ms for 10 minutes',
      object: 'DC2.CSV.Prd.Int.T01.L001',
      at: '11:46',
    },
    {
      state: 'warning',
      said: 'Watch',
      what: 'Checkpoint older than 30 days',
      object: 'SQL-PRD-01',
      at: 'Nov 30',
      acked: 'ops-storage',
    },
  ];
  protected readonly runs: Run[] = [
    { id: 412, state: 'success', said: 'Done', scope: 'nightly · 2.4 TB', took: '42 min' },
    {
      id: 411,
      state: 'critical',
      said: 'Failed',
      scope: 'nightly · stopped at 61%',
      took: '18 min',
    },
    { id: 410, state: 'success', said: 'Done', scope: 'weekly full · 9.1 TB', took: '3 h 05 min' },
    { id: 409, state: 'success', said: 'Done', scope: 'nightly · 2.3 TB', took: '40 min' },
  ];
  protected readonly shown = signal(412);
  protected readonly vlan = signal(1200);
  protected readonly vlans: {
    id: number;
    subnet: string;
    hosts: number;
    status: NaifStatus | null;
    locked?: string;
  }[] = [
    { id: 1200, subnet: '172.16.75.0/24', hosts: 8, status: 'success' },
    { id: 1210, subnet: '172.16.76.0/24', hosts: 6, status: 'warning' },
    {
      id: 1300,
      subnet: '10.30.0.0/22',
      hosts: 12,
      status: null,
      locked: 'Owned by the storage team',
    },
  ];
  protected readonly volumes = [
    ['CSV-DC2-01', '4.2'],
    ['CSV-DC2-02', '3.8'],
    ['CSV-DC2-03', '6.1'],
  ];
  protected readonly nodes = [
    ['HV-DC2-N01', 'Up', '24 VMs'],
    ['HV-DC2-N02', 'Paused', '0 VMs'],
    ['HV-DC2-N03', 'Up', '40 VMs'],
  ];
  protected readonly vms = [
    ['SQL-PRD-01', 'HV-DC2-N01', '128'],
    ['MQ-PRD-01', 'HV-DC2-N01', '32'],
    ['JUMP-ADM-02', 'HV-DC2-N03', '8'],
  ];
  protected readonly checks: [NaifStatus | NaifStatusExtra, string, string][] = [
    ['success', 'Quorum holds with one node down', 'Ready'],
    ['warning', 'HV-DC2-N02 is paused and drained', 'Watch'],
    ['success', 'Every CSV is reachable from every node', 'Ready'],
  ];
}
