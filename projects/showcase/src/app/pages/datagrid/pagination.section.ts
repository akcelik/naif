import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifPagination } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** The pager under a list that is read a page at a time. */
@Component({
  selector: 'app-pagination-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifPagination],
  template: `
    <section class="component" id="pagination" aria-labelledby="pagination-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Pagination</div>
      <h2 id="pagination-h" class="component__title">Sayfalama</h2>
      <p class="component__lead">
        Sunucunun sayfa sayfa verdiği bir listenin altında durur. Sayfalar 28 px'lik flat
        butonlardır; bulunulan sayfa soluk accent plakasında, accent yazıyla durur ve
        <code>aria-current</code> taşır. Uzak sayfalar üç noktaya çekilir. Baştayken “önceki”,
        sondayken “sonraki” gizlenmez ve kapanmaz: pasif görünür, nedenini ipucunda söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Sayfa</b>flat sm 28 px, mono; seçili <code>fill-accent-plate</code> +
          <code>accent</code> 500
        </p>
        <p class="nf-note">
          <b>Uçlar</b><code>aria-disabled</code> + <code>disabledReason</code>: “Already on the
          first page”
        </p>
        <p class="nf-note"><b>Yön</b>sağdan sola okunurken oklar döner</p>
        <p class="nf-note"><b>Kaynak</b>spec §7, §12; K-13, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Ortada bir sayfa"
        description="248 kayıt, sayfada 10: 25 sayfa. Altıncı sayfadayken iki yanda birer komşu, uçlarda ilk ve son sayfa, aralarda üç nokta."
      >
        <ng-template>
          <naif-pagination [total]="248" [(page)]="page" />
          <p class="said">Page {{ page() }} of 25</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Uçlar ve az sayfa"
        description="Yukarıda ilk sayfa: “önceki” pasif, nedeni ipucunda. Ortada son sayfa: “sonraki” pasif. Altta yedi sayfa: hepsi yazılır, üç nokta yok."
      >
        <ng-template>
          <div class="stack">
            <naif-pagination [total]="248" [page]="1" />
            <naif-pagination [total]="248" [page]="25" />
            <naif-pagination [total]="64" [page]="3" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPagination"
        [rows]="[
          ['naif-pagination', 'component', '—', 'nav; sayfalar flat buton'],
          ['total', 'number', '—', 'Kayıt sayısı'],
          ['pageSize', 'number', '10', 'Sayfadaki kayıt'],
          ['page', 'model<number>', '1', 'Bulunulan sayfa, 1’den; aralığa çekilir'],
          ['prevLabel / nextLabel', 'string', 'Previous page / Next page', 'Okların adı ve ipucu'],
          ['pageLabel', 'string', 'Page', 'Sayfa butonunun adı: Page 3'],
          ['ariaLabel', 'string', 'Pagination', 'nav’ın adı; aria-label da olur'],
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
      .stack {
        display: grid;
        gap: 24px;
        justify-items: start;
      }
      .said {
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class PaginationSection {
  protected readonly page = signal(6);
}
