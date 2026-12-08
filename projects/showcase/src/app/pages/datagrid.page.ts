import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { DatagridSection } from './datagrid/datagrid.section';
import { LedgerSection } from './datagrid/ledger.section';
import { StateComparisonSection } from './datagrid/state-comparison.section';
import { TableSection } from './datagrid/table.section';
import { PaginationSection } from './datagrid/pagination.section';
import { FilterBarSection } from './datagrid/filter-bar.section';
import { TransferSection } from './datagrid/transfer.section';
import { ReorderSection } from './datagrid/reorder.section';
import { TimelineSection } from './datagrid/timeline.section';
import { ChangeSection } from './datagrid/change.section';
import { DiffSection } from './datagrid/diff.section';
import { StatusMatrixSection } from './datagrid/status-matrix.section';
import { HeatmapSection } from './datagrid/heatmap.section';
import { FormatSection } from './datagrid/format.section';

/**
 * Phase 4, the datagrid (spec §12) and its two readings: the ledger of what
 * was done, and the comparison of what was asked, applied and seen (§13).
 */
@Component({
  selector: 'app-datagrid-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Page,
    Fihrist,
    DatagridSection,
    LedgerSection,
    StateComparisonSection,
    TableSection,
    PaginationSection,
    FilterBarSection,
    TransferSection,
    ReorderSection,
    TimelineSection,
    ChangeSection,
    DiffSection,
    StatusMatrixSection,
    HeatmapSection,
    FormatSection,
  ],
  template: `
    <app-page
      label="Faz 4 · §12, §13"
      heading="Datagrid"
      lead="Bir operatörün gününün çoğu bir tablonun önünde geçer. Tablo zeminden bir kâğıt olarak ayrılır; başlığı ve alt bilgisi şeritte, satırları en silik çizgiyle kenardan kenara akar. Sayılar sağa yaslanır, birimler sessizdir; seçilen satır tonunu değiştirir, hiçbir şey yerinden oynamaz."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · sheet-shadow gölge, çizgisiz · band başlık ve alt bilgi ·
          line-row satır
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §12, §13, §19; kararlar K-14, K-15, K-80</p>
        <p class="nf-note">
          <b>Komşular</b>tablo, sayfalama, süzgeç, aktarma, sıralama, zaman çizgisi, değişim, fark,
          durum matrisi, ısı haritası, biçim: UIStruct'tan (K-53)
        </p>
      </div>
      <app-fihrist route="datagrid" [entries]="entries" />
      <app-datagrid-section />
      <app-ledger-section />
      <app-state-comparison-section />
      <app-table-section />
      <app-pagination-section />
      <app-filter-bar-section />
      <app-transfer-section />
      <app-reorder-section />
      <app-timeline-section />
      <app-change-section />
      <app-diff-section />
      <app-status-matrix-section />
      <app-heatmap-section />
      <app-format-section />
    </app-page>
  `,
})
export class DatagridPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/datagrid');
}
