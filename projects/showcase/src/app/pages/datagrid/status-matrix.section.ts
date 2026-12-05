import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifMatrixAxis,
  NaifMatrixCell,
  NaifMatrixCellEvent,
  NaifMatrixCellRef,
  NaifStatusMatrix,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const CHECKS: NaifMatrixAxis[] = [
  { id: 'H4', label: 'Jumbo frames', hint: 'MTU 9014 on storage NICs' },
  { id: 'H9', label: 'Priority flow control' },
  { id: 'H12', label: 'Live migration network' },
  { id: 'H19', label: 'CSV block cache' },
  { id: 'H23', label: 'Guest integration services' },
];

const NODES: NaifMatrixAxis[] = [
  { id: 'n01', label: 'N01' },
  { id: 'n02', label: 'N02' },
  { id: 'n03', label: 'N03' },
  { id: 'n04', label: 'N04' },
  { id: 'cl', label: 'Cluster', hint: 'roll-up', kind: 'summary' },
];

const CELLS: NaifMatrixCell[] = [
  { row: 'H4', col: 'n01', state: 'success' },
  { row: 'H4', col: 'n02', state: 'success' },
  { row: 'H4', col: 'n03', state: 'success' },
  { row: 'H4', col: 'n04', state: 'unjudged', detail: 'host unreachable since 11:40' },
  { row: 'H4', col: 'cl', state: 'unjudged' },
  { row: 'H9', col: 'n01', state: 'success' },
  { row: 'H9', col: 'n02', state: 'critical', detail: 'PFC 3 ≠ 4 · policy and adapter' },
  { row: 'H9', col: 'n03', state: 'success' },
  { row: 'H9', col: 'n04', state: 'unjudged' },
  { row: 'H9', col: 'cl', state: 'critical' },
  { row: 'H12', col: 'n01', state: 'success' },
  { row: 'H12', col: 'n02', state: 'warning', detail: 'one of two NICs' },
  { row: 'H12', col: 'n03', state: 'success' },
  { row: 'H12', col: 'n04', state: 'unjudged' },
  { row: 'H12', col: 'cl', state: 'warning' },
  { row: 'H19', col: 'n01', state: 'accent', detail: 'cache size changed at 09:05' },
  { row: 'H19', col: 'n02', state: 'neutral' },
  { row: 'H19', col: 'n03', state: 'neutral' },
  { row: 'H19', col: 'n04', state: 'unjudged' },
  { row: 'H19', col: 'cl', state: 'accent' },
  { row: 'H23', col: 'cl', state: 'neutral' },
];

/** N checks against M subjects, each cell a judgement. */
@Component({
  selector: 'app-status-matrix-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifStatusMatrix],
  template: `
    <section class="component" id="status-matrix" aria-labelledby="status-matrix-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Status matrix</div>
      <h2 id="status-matrix-h" class="component__title">Durum matrisi</h2>
      <p class="component__lead">
        Bir dizi denetim, bir dizi nesneye karşı: her hücre bir hükümdür. Renk durumdur: geçen tamam
        rengi, uyarı izleme rengi, kritik kendi rengi, not accent'in bilgi rengi, bulgu yok sessiz
        bir çizgi. Her durumun bir de şekli vardır, matris renksiz de okunur. İki yokluk ayrı
        çizilir: hükmedilemeyen bir plaka üstündedir, çünkü okumada bir boşluktur ve görülmelidir;
        bu nesneye uymayan denetim boş, kesik bir kutudur. Isı haritası değildir: hükümler
        kategoridir, aralarına sıra uydurulmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>İşaret</b>22 × 18, ikon 12; <code>status-ok</code> · <code>status-watch</code> ·
          <code>status-critical</code> · <code>accent</code> · <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Hükmedilemedi</b><code>fill-plate</code> + eye-off <code>text-secondary</code>
        </p>
        <p class="nf-note"><b>Konu dışı</b>boş kutu, 1 px kesik <code>line-dashed</code></p>
        <p class="nf-note">
          <b>Çizgi</b>başlık altı ve toplam ayrımı <code>line-rule</code>; sayfa içeriği, çerçevesiz
        </p>
        <p class="nf-note">
          <b>Seçim, odak</b><code>surface-selected</code>; hücre içinde
          <code>focus-halo-inset</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §15; K-14, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Küme yapılandırma denetimi"
        description="Beş denetim, dört düğüm ve bir küme toplamı; altta her kolonun en kötüsü. Matris gezilebilir: bir sekme durağı, oklarla hücreden hücreye; Enter ya da tıklama hücreyi seçer, bir daha bırakır. Altında anahtar: yalnız verideki durumlar. N02 × H9 seçili."
      >
        <ng-template>
          <naif-status-matrix
            label="Configuration checks of DC2.TnD.CL.01"
            rowHeading="Check"
            [rows]="checks"
            [cols]="nodes"
            [cells]="cells"
            rollup="row"
            navigable
            legend
            [(selected)]="picked"
            (cellActivate)="last.set($event)"
          />
          <p class="said">{{ said() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Dar alan"
        description="Kolonlar sığmayınca her satır bir blok olur, her hücre kendi cümlesini yazar: ekran okuyucunun duyduğu cümlenin aynısı. Yanında satırı olmayan matris: naif-empty-state, matrisin yerinde."
      >
        <ng-template>
          <div class="pair">
            <div class="narrow">
              <naif-status-matrix
                [rows]="checks.slice(0, 3)"
                [cols]="nodes.slice(0, 3)"
                [cells]="cells"
                defaultState="unjudged"
              />
            </div>
            <naif-status-matrix [rows]="[]" [cols]="nodes" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStatusMatrix"
        [rows]="[
          ['naif-status-matrix', 'component', '—', 'Denetim × nesne; hücre bir hüküm'],
          [
            'rows / cols',
            'NaifMatrixAxis[]',
            '[]',
            '{ id, label, code?, hint?, kind?: subject | summary }',
          ],
          ['cells', 'NaifMatrixCell[]', '[]', '{ row, col, state, detail? }'],
          [
            'state',
            'NaifMatrixState',
            '—',
            'neutral · accent · success · warning · critical · unjudged · off-subject',
          ],
          ['defaultState', 'NaifMatrixState', 'off-subject', 'Hücresi olmayan çift'],
          [
            'rollup / rollupLabel',
            'none | row | col | both / string',
            'none / Worst',
            'En kötünün satırı, kolonu',
          ],
          ['rowHeading / label', 'string', '“”', 'Köşe LABEL’ı; altyazı ve adın başı'],
          ['rowIds', 'boolean', 'true', 'Satırın kodu (code, yoksa id) adından önce'],
          [
            'stateText',
            'Partial<Record<state, string>>',
            'null',
            'Durumların sözü; yoksa NaifText',
          ],
          ['navigable', 'boolean', 'false', 'grid; oklar, Home/End, Ctrl+Home/End, Enter'],
          ['selected', 'model<{ row, col } | null>', 'null', 'Seçili hücre'],
          ['legend', 'boolean', 'false', 'Verideki durumların anahtarı'],
          ['emptyText', 'string', 'No checks to show.', 'naif-empty-state'],
          ['(cellActivate)', 'NaifMatrixCellEvent', '—', '{ row, col, state, cell }'],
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
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .narrow {
        max-width: 420px;
      }
      .said {
        margin: 16px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      @media (max-width: 1080px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class StatusMatrixSection {
  protected readonly checks = CHECKS;
  protected readonly nodes = NODES;
  protected readonly cells = CELLS;
  protected readonly picked = signal<NaifMatrixCellRef | null>({ row: 'H9', col: 'n02' });
  protected readonly last = signal<NaifMatrixCellEvent | null>(null);
  protected readonly said = () => {
    const e = this.last();
    return e
      ? `cellActivate: ${e.row.id} × ${e.col.label} — ${e.state}`
      : 'Pick a cell: its event is written here.';
  };
}
