import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifWiring, NaifWiringLink, NaifWiringNode } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const NODES: NaifWiringNode[] = [
  {
    id: 'hv1',
    label: 'HV-PRD-01',
    sublabel: 'SET team',
    column: 0,
    icon: 'host',
    detail: {
      rows: [
        { label: 'Team', value: 'SETswitch-PRD' },
        { label: 'Members', value: '2 × 25 GbE' },
      ],
    },
    ports: [
      {
        id: 'p1',
        label: 'SLOT 3 Port 1',
        meta: '25G · RDMA',
        status: 'success',
        detail: {
          rows: [
            { label: 'Adapter', value: 'Mellanox ConnectX-4 Lx' },
            { label: 'MAC', value: '00:15:5d:0a:11:01', mono: true },
            { label: 'Switch port', value: 'tor-a Eth1/11' },
          ],
          note: 'Heard by LLDP 2 min ago.',
        },
      },
      { id: 'p2', label: 'SLOT 3 Port 2', meta: 'PFC 3', status: 'critical' },
    ],
  },
  {
    id: 'hv2',
    label: 'HV-PRD-02',
    sublabel: 'SET team',
    column: 0,
    icon: 'host',
    ports: [
      { id: 'q1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
      {
        id: 'q2',
        label: 'SLOT 3 Port 2',
        meta: 'not heard',
        status: 'neutral',
        unlinked: 'nothing heard from a switch',
      },
    ],
  },
  {
    id: 'tora',
    label: 'tor-a',
    sublabel: 'Nexus 93180',
    column: 1,
    ports: [
      { id: 'a11', label: 'Eth1/11', meta: 'PFC 3' },
      { id: 'a12', label: 'Eth1/12', meta: 'PFC 4' },
    ],
  },
  {
    id: 'torb',
    label: 'tor-b',
    sublabel: 'Nexus 93180',
    column: 1,
    ports: [
      { id: 'b11', label: 'Eth1/11', meta: 'PFC 3' },
      { id: 'b12', label: 'Eth1/12', meta: 'flapping' },
    ],
  },
];

const LINKS: NaifWiringLink[] = [
  { id: 'l1', from: 'p1', to: 'a11' },
  { id: 'l2', from: 'p2', to: 'a12', status: 'critical', label: 'PFC 3 ≠ 4' },
  { id: 'l3', from: 'q1', to: 'b11', style: 'dashed', label: 'from CMDB' },
  { id: 'l4', from: 'q1', to: 'b12', status: 'warning', label: '6 flaps in 1 h' },
];

/** Decision K-56: which port on this goes to which port on that. */
@Component({
  selector: 'app-wiring-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifWiring],
  template: `
    <section class="component" id="wiring" aria-labelledby="wiring-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Wiring</div>
      <h2 id="wiring-h" class="component__title">Kablo haritası</h2>
      <p class="component__lead">
        Bir ağ incelemesinin ilk sorusu: bu cihazın hangi portu, ötekinin hangi portuna gider; LLDP
        ne duydu, iki uç anlaşıyor mu. Her kablo iki port arasında 1 px bir eğridir, kutular
        arasında değil; düz çıkar, düz girer. Anlaşmazlık kablonun rengindedir ve kablonun üstünde
        bir söz plakasıyla yazılır, hiçbir cihazın üstüne taşmaz. Bir kablo seçilince 2 px olur, iki
        portu seçimin zeminini ve kablonun çıktığı kenarda 2 px bir ray taşır; geri kalan çizim
        çekilir, sözler çekilmez. Kartı olan bir port imleçte ya da odakta yanında bir katman açar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Cihaz</b>çizgisiz, <code>sheet-shadow</code> (K-80); baş <code>surface-band</code>, ad
          13/500
        </p>
        <p class="nf-note">
          <b>Port</b>12.5; nokta 6 px durum renginde; okuma 12 <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Kablo</b>1 px <code>text-tertiary</code>; durumla renklenir; tahmin 5 4 kesik; seçili 2
          px
        </p>
        <p class="nf-note">
          <b>Seçili uç</b><code>surface-selected</code> + 2 px ray, kablonun rengi ya da
          <code>accent</code>
        </p>
        <p class="nf-note">
          <b>Kart</b>katman: <code>surface-sheet</code> + gölge; 300 ms bekler, odakta hemen; Esc
          kapatır
        </p>
        <p class="nf-note">
          <b>Erişim</b>her port kablosunu ve kartını sözle söyler; kablolar ve kart
          <code>aria-hidden</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct wiring; K-9, K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Hostlardan raf üstü anahtarlara"
        description="İki hostun SET ekibi iki anahtara: biri PFC uyuşmazlığıyla kırmızı, biri sık kopmayla kehribar, biri CMDB'den tahmin edildiği için kesik. Bir porta ya da kabloya tıklayın; SLOT 3 Port 1'in üstünde bekleyin."
      >
        <ng-template>
          <naif-wiring
            [nodes]="nodes"
            [links]="links"
            [columns]="['Hosts · SET team', 'Top of rack']"
            label="LLDP, 2 min ago"
            navigable
            [(selected)]="picked"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Çizilecek kablo yok"
        description="Harita boşken yerini durum bileşeni alır."
      >
        <ng-template>
          <naif-wiring [nodes]="[]" />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifWiring"
        [rows]="[
          [
            'nodes',
            'NaifWiringNode[]',
            '[]',
            '{ id, label, sublabel?, column?, icon?, ports, detail? }',
          ],
          [
            'links',
            'NaifWiringLink[]',
            '[]',
            '{ id, from, to, status?, style?, label? } — portlar arasında',
          ],
          [
            'columns',
            'string[] | null',
            'null',
            'Sütun başlıkları; sütunlar yoksa kablolardan çıkar',
          ],
          ['label', 'string', '—', 'Altındaki söz; özetin parçası'],
          [
            'emptyText',
            'string',
            'No wiring to show.',
            'Çizilecek bir şey yokken; boş dize: hiçbir şey',
          ],
          [
            'unlinkedText',
            'string',
            'not wired',
            'Kablosu olmayan port; port kendi unlinked’ini verebilir; boş dize: söz yok',
          ],
          ['navigable', 'boolean', 'false', 'Tek sekme durağı; portlar düğme, kablolar tıklanır'],
          ['isolate', 'boolean', 'true', 'Seçiliyken çizimin geri kalanı çekilir'],
          ['selected', 'string | null (model)', 'null', 'Seçili kablonun kimliği'],
          ['(linkActivate)', 'NaifWiringLink', '—', 'Seçilen kablo'],
          ['(portActivate)', 'NaifWiringPortEvent', '—', '{ node, port, links }'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      naif-wiring {
        max-width: 760px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class WiringSection {
  protected readonly nodes = NODES;
  protected readonly links = LINKS;
  protected readonly picked = signal<string | null>('l2');
}
