import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NaifButton, NaifFilterBar, NaifFilterChip } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const VMS = [
  'SQL-PRD-01',
  'SQL-PRD-02',
  'CBS-APP-01',
  'CBS-APP-02',
  'BATCH-NGT-07',
  'WEB-FE-01',
  'WEB-FE-02',
  'WEB-FE-03',
];

const START: NaifFilterChip[] = [
  { id: 'state', label: 'state: running' },
  { id: 'host', label: 'host: HV-DC2-N02' },
  { id: 'tag', label: 'tag: production' },
];

/** The strip above a list: search, the filters in force, the count. */
@Component({
  selector: 'app-filter-bar-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifFilterBar],
  template: `
    <section class="component" id="filter-bar" aria-labelledby="filter-bar-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Filter bar</div>
      <h2 id="filter-bar-h" class="component__title">Süzgeç çubuğu</h2>
      <p class="component__lead">
        Bir listenin üstündeki şerit: arama, yürürlükteki süzgeçler, “Clear filters”, sayfanın kendi
        kontrolleri ve en sonda sayı. Kendisi bir şey süzmez; durumu gösterir, kullanıcının
        istediğini söyler. Süzgeçler kendini kaldıran Naif tag'leridir; bir tag gidince odak yerine
        gelen tag'in kaldırma butonuna, yoksa arama alanına geçer, hiçbir zaman sayfanın başına
        düşmez. Sayı değiştikçe kibarca okunur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Arama</b>naif-field, 260 px, native search: Esc boşaltır, Enter yollar
        </p>
        <p class="nf-note"><b>Süzgeç</b>naif-tag removable; adı “Remove filter state: running”</p>
        <p class="nf-note"><b>Temizle</b>quiet s buton; yalnız süzgeç varken</p>
        <p class="nf-note">
          <b>Sayı</b>sonda, <code>type-meta</code>, <code>text-tertiary</code>,
          <code>aria-live="polite"</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §8, §12; K-8, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Süzgeçli liste"
        description="Üç süzgeç ve bir arama; sayı aramayla değişir. Bir tag'i kaldırın: odak bir sonrakinin kaldırma butonuna geçer. 'Clear filters' hepsini kaldırır; sayfanın kendi butonu süzgeçlerden sonra durur."
      >
        <ng-template>
          <naif-filter-bar
            placeholder="Search virtual machines"
            [(query)]="query"
            [filters]="filters()"
            [count]="shown().length"
            (removed)="drop($event)"
            (cleared)="filters.set([])"
          >
            <button naif-button variant="quiet" size="s" icon="filter">More filters</button>
          </naif-filter-bar>
          <p class="said" dir="ltr">{{ shown().join(' · ') || '—' }}</p>
          @if (!filters().length) {
            <button naif-button variant="quiet" size="s" (click)="filters.set(start)">
              Put the filters back
            </button>
          }
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Süzgeçsiz"
        description="Süzgeç yokken yalnız arama ve sayı durur; 'Clear filters' çizilmez. Sayı verilmezse yazılmaz."
      >
        <ng-template>
          <div class="stack">
            <naif-filter-bar placeholder="Search hosts" [count]="4" />
            <naif-filter-bar />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifFilterBar"
        [rows]="[
          ['naif-filter-bar', 'component', '—', 'Arama, süzgeç tag’leri, temizle, içerik, sayı'],
          ['query', 'model<string>', '“”', 'Arama metni'],
          ['filters', 'NaifFilterChip[]', '[]', '{ id, label, data? }'],
          ['count', 'number | null', 'null', 'Sonuç sayısı; null yazılmaz'],
          ['placeholder', 'string', 'Search', 'Arama alanının adı ve yer tutucusu'],
          ['countLabel', 'string', 'results', 'Sayıdan sonraki söz: 12 results'],
          ['clearLabel / removeLabel', 'string', 'Clear filters / Remove filter', 'Sözler'],
          ['(searched)', 'string', '—', 'Enter'],
          ['(removed) / (cleared)', 'NaifFilterChip / void', '—', 'Bir süzgeç; hepsi'],
          ['ng-content', 'slot', '—', 'Süzgeçlerden sonra, sayıdan önce'],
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
      }
      .said {
        margin: 12px 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class FilterBarSection {
  protected readonly start = START;
  protected readonly query = signal('');
  protected readonly filters = signal<NaifFilterChip[]>(START);
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return VMS.filter((v) => v.toLowerCase().includes(q));
  });

  protected drop(chip: NaifFilterChip): void {
    this.filters.update((list) => list.filter((c) => c.id !== chip.id));
  }
}
