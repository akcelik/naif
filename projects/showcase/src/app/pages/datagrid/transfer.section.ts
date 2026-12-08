import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifTransfer, NaifTransferItem } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const NETWORKS: NaifTransferItem[] = [
  { id: 'v711', label: 'VLAN 711 · DC2.mVS.Prd.Int.Gen.1' },
  { id: 'v712', label: 'VLAN 712 · DC2.mVS.Prd.Int.Gen.2' },
  { id: 'v720', label: 'VLAN 720 · DC2.mVS.Prd.Dmz.Web' },
  {
    id: 'v730',
    label: 'VLAN 730 · DC2.mVS.Prd.Bck',
    disabled: true,
    disabledReason: 'In use by 3 VMs',
  },
  { id: 'v740', label: 'VLAN 740 · DC2.mVS.Prd.Mgmt', disabled: true },
  { id: 'v750', label: 'VLAN 750 · DC2.mVS.Tst.Int' },
  { id: 'v760', label: 'VLAN 760 · DC2.mVS.Tst.Dmz' },
];

/** Two lists and the moves between them: what is assigned and what could be. */
@Component({
  selector: 'app-transfer-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifTransfer],
  template: `
    <section class="component" id="transfer" aria-labelledby="transfer-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Transfer</div>
      <h2 id="transfer-h" class="component__title">Aktarma</h2>
      <p class="component__lead">
        Bir kümeden seçip öbürüne geçirmek: bir host'a atanacak ağlar, bir role verilecek izinler.
        İki liste iki kâğıttır; başlıkları şeritte, adlarıyla ve sayılarıyla. Her listenin kendi
        araması var. Seçilen satır seçimin tonunu alır; aradaki iki buton seçim yokken kapanmaz,
        pasif durur ve nedenini söyler. Dar bir sütunda listeler alt alta dizilir, oklar döner.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Liste</b><code>surface-sheet</code> + <code>sheet-shadow</code>, çizgisiz (K-80);
          başlık <code>surface-band</code>, LABEL ve mono sayı
        </p>
        <p class="nf-note">
          <b>Satır</b>naif-checkbox; seçili <code>surface-selected</code>, aralarında
          <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Taşı</b>neutral ikon butonları; seçim yokken “Select items first”
          (<code>disabledReason</code>)
        </p>
        <p class="nf-note"><b>Boş, eşleşme yok</b>naif-empty-state, listenin yerinde</p>
        <p class="nf-note"><b>Kaynak</b>spec §8, §12, §19; K-8, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Host ağları"
        description="Yedi VLAN, ikisi atanmış; biri değiştirilemez (disabled). Atanmış biri kullanımda olduğu için geri alınamaz; odak alır, nedenini Naif tooltip'inde söyler (disabledReason). Soldan seçip sağa geçirin, aramayla daraltın. Altta atanmış kimlikler."
      >
        <ng-template>
          <naif-transfer
            [items]="networks"
            [(assigned)]="assigned"
            sourceLabel="Available networks"
            targetLabel="Assigned to HV-DC2-N02"
            noun="networks"
          />
          <p class="said" dir="ltr">{{ assigned().join(', ') || '—' }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Boş liste ve dar alan"
        description="Hepsi atanmışken sol liste boştur ve bunu kendi cümlesiyle söyler. 420 px'lik bir sütunda listeler alt alta durur."
      >
        <ng-template>
          <div class="narrow">
            <naif-transfer
              [items]="networks.slice(0, 3)"
              [assigned]="['v711', 'v712', 'v720']"
              sourceLabel="Available"
              targetLabel="Assigned"
              emptyText="Nothing left to assign"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTransfer"
        [rows]="[
          ['naif-transfer', 'component', '—', 'İki liste, iki taşıma butonu'],
          [
            'items',
            'NaifTransferItem[]',
            '—',
            '{ id, label, icon?, disabled?, disabledReason?, data? }',
          ],
          ['assigned', 'model<string[]>', '[]', 'Sağdaki kimlikler'],
          ['sourceLabel / targetLabel', 'string', 'Available / Assigned', 'Listelerin adı'],
          ['searchPlaceholder', 'string', 'Search', 'Aramaların adı'],
          ['emptyText', 'string', 'No items', 'Boş listenin cümlesi'],
          [
            'assignLabel / unassignLabel',
            'string',
            'Assign selected / Unassign selected',
            'Butonların adı',
          ],
          ['noun', 'string', 'items', 'Eşleşme yok cümlesinde'],
          ['(moved)', 'NaifTransferMove', '—', '{ direction: assign | unassign, ids }'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      code {
        font: var(--nf-type-mono);
      }
      .narrow {
        max-width: 420px;
      }
      .said {
        margin: 12px 0 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class TransferSection {
  protected readonly networks = NETWORKS;
  protected readonly assigned = signal(['v711', 'v730']);
}
