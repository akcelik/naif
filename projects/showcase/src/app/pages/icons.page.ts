import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  NAIF_ICON_NAMES,
  NAIF_SPEC_ICONS,
  NaifField,
  NaifIcon,
  NaifInput,
  naifIconWeight,
} from '@akcelik/naif';
import { Demo } from '../ui/demo';
import { Page } from '../ui/page';

/** Every icon at 24 and 16px (spec §21), with its weight; the spec's set marked. */
@Component({
  selector: 'app-icons-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Demo, NaifIcon, NaifField, NaifInput],
  template: `
    <app-page
      label="İkonlar · Girih · §21 · Faz 1b"
      heading="İkonlar"
      lead="16 × 16 ızgara, her yönde 1.5 birim pay; kare uç, sivri köşe, yuvarlatma yok; dolgu yalnızca küçük noktalarda. Kalınlık bileşenden gelir: nesne glifi 1.1, arayüz ikonu 1.3, chevron 1.5 — her boyutta aynı. Ad anlamdır, şekil değil."
    >
      <div class="filter">
        <naif-field label="Filtre" icon="search" class="filter__field">
          <input
            naif-input
            type="search"
            placeholder="host, chev, lock…"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown.escape)="query.set('')"
          />
        </naif-field>
        <span class="filter__count" aria-live="polite"
          >{{ shown().length }} / {{ all.length }}</span
        >
      </div>

      <app-demo
        [level]="2"
        heading="Set"
        description="Her hücrede 24 ve 16 px. Altı çizili adlar spec'in referans setindeki 46 ikondur (14 nesne glifi, 32 arayüz ikonu)."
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
      align-items: flex-end;
      gap: 16px;
      margin-top: 56px;
    }
    .filter__field {
      width: 320px;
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
    }
    .cell {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 16px 12px 14px 0;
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
