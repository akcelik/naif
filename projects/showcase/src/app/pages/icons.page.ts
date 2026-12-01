import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NAIF_ICON_NAMES, NAIF_SPEC_ICONS, NaifIcon, naifIconWeight } from 'naif';
import { Demo } from '../ui/demo';
import { Page } from '../ui/page';

/** Every icon at 24 and 16px (spec §21), with its weight; the spec's set marked. */
@Component({
  selector: 'app-icons-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Demo, NaifIcon],
  template: `
    <app-page
      label="İkonlar · Girih · §21 · Faz 1b"
      heading="İkonlar"
      lead="16 × 16 ızgara, her yönde 1.5 birim pay; kare uç, sivri köşe, yuvarlatma yok; dolgu yalnızca küçük noktalarda. Kalınlık bileşenden gelir: nesne glifi 1.1, arayüz ikonu 1.3, chevron 1.5 — her boyutta aynı. Ad anlamdır, şekil değil."
    >
      <label class="filter">
        <span class="filter__label">Filtre</span>
        <span class="filter__box">
          <naif-icon name="search" [size]="14" />
          <input
            type="search"
            placeholder="host, chev, lock…"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown.escape)="query.set('')"
          />
        </span>
        <span class="filter__count">{{ shown().length }} / {{ all.length }}</span>
      </label>

      <app-demo
        heading="Set"
        description="Her hücrede 24 ve 16 px. Altı çizili adlar spec'in referans setindeki 46 ikondur (14 nesne glifi, 32 arayüz ikonu)."
        stack
      >
        <ng-template>
          <ul class="grid">
            @for (name of shown(); track name) {
              <li class="cell" [title]="name + ' · ' + weight(name)">
                <span class="cell__icons">
                  <naif-icon [name]="name" [size]="24" />
                  <naif-icon [name]="name" [size]="16" />
                </span>
                <span class="cell__name" [class.cell__name--spec]="spec.has(name)">{{ name }}</span>
              </li>
            }
          </ul>
        </ng-template>
      </app-demo>
    </app-page>
  `,
  styles: `
    .filter {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 28px;
    }
    .filter__label {
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    .filter__box {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      width: 320px;
      height: var(--nf-control-m);
      padding: 0 10px;
      border: 1px solid var(--nf-line-control);
      background: var(--nf-surface-sheet);
      color: var(--nf-text-tertiary);
    }
    .filter__box:focus-within {
      border-color: var(--nf-text-primary);
      outline: 1px solid var(--nf-accent);
      outline-offset: 2px;
    }
    input {
      flex: 1;
      min-width: 0;
      border: 0;
      background: transparent;
      color: var(--nf-text-primary);
      font: var(--nf-type-body);
      outline: none;
    }
    .filter__count {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
      border-top: 1px solid var(--nf-line-row);
      border-left: 1px solid var(--nf-line-row);
    }
    .cell {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px 12px 10px;
      border-right: 1px solid var(--nf-line-row);
      border-bottom: 1px solid var(--nf-line-row);
    }
    .cell__icons {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .cell__name {
      font: var(--nf-type-small);
      font-family: var(--nf-font-mono);
      color: var(--nf-text-tertiary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cell__name--spec {
      color: var(--nf-text-primary);
      text-decoration: underline;
      text-decoration-color: var(--nf-line-control);
      text-underline-offset: 3px;
    }
  `,
})
export class IconsPage {
  protected readonly all = NAIF_ICON_NAMES;
  protected readonly spec = new Set<string>(NAIF_SPEC_ICONS);
  protected readonly query = signal('');
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.all.filter((n) => n.includes(q)) : this.all;
  });
  protected weight(name: string): string {
    return naifIconWeight(name);
  }
}
