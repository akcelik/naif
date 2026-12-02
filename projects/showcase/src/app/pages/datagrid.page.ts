import { ChangeDetectionStrategy, Component } from '@angular/core';
import { COMPONENTS } from '../catalog';
import { Fihrist } from '../ui/fihrist';
import { Page } from '../ui/page';
import { DatagridSection } from './datagrid/datagrid.section';
import { LedgerSection } from './datagrid/ledger.section';
import { StateComparisonSection } from './datagrid/state-comparison.section';

/**
 * Phase 4, the datagrid (spec §12) and its two readings: the ledger of what
 * was done, and the comparison of what was asked, applied and seen (§13).
 */
@Component({
  selector: 'app-datagrid-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Fihrist, DatagridSection, LedgerSection, StateComparisonSection],
  template: `
    <app-page
      label="Faz 4 · §12, §13"
      heading="Datagrid"
      lead="Bir operatörün gününün çoğu bir tablonun önünde geçer. Tablo zeminden bir kâğıt olarak ayrılır; başlığı ve alt bilgisi şeritte, satırları en silik çizgiyle kenardan kenara akar. Sayılar sağa yaslanır, birimler sessizdir; seçilen satır tonunu değiştirir, hiçbir şey yerinden oynamaz."
    >
      <div hasiye>
        <p class="nf-note">
          <b>Ortak dil</b>sheet zemin · line-frame çerçeve · band başlık ve alt bilgi · line-row
          satır
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §12, §13, §19; kararlar K-14, K-15</p>
      </div>
      <app-fihrist route="datagrid" [entries]="entries" />
      <app-datagrid-section />
      <app-ledger-section />
      <app-state-comparison-section />
    </app-page>
  `,
})
export class DatagridPage {
  protected readonly entries = COMPONENTS.filter((c) => c.path === '/datagrid');
}
