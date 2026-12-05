import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  NAIF_ICON_NAMES,
  NAIF_SPEC_ICONS,
  NaifField,
  NaifIcon,
  NaifInput,
  naifIconWeight,
  type NaifIconBadge,
  type NaifIconMode,
  type NaifIconSizeName,
  type NaifIconStatus,
} from '@akcelik/naif';
import { ApiTable } from '../ui/api-table';
import { Demo } from '../ui/demo';
import { Page } from '../ui/page';

/** Every icon at 24 and 16px (spec §21), with its weight; the spec's set marked. */
@Component({
  selector: 'app-icons-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, Demo, ApiTable, NaifIcon, NaifField, NaifInput],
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

      <app-demo
        [level]="2"
        heading="İşaret, sayı, durum ve ölçü adları"
        description="UIStruct'ın ikonunun bütün girdileri. Üst köşede sağlık, alt köşede güç: 6 px durum noktası, sheet tonunda 1 px payla glifi keser. Operatörün seçtiği bakım modu kare bir işarettir, hiçbir noktanın biçimi olmayan; yoldayken kesik. Sayı glifin yanında mono yazılır, çip değildir; 99'u geçince 99+. status glifin kendi tonudur. Ölçü adları xs 12 · sm 14 · md 16 · lg 20 · xl 24."
      >
        <ng-template>
          <div class="marks" lang="en">
            @for (m of marks; track m.caption) {
              <figure class="mark">
                <naif-icon
                  name="host"
                  size="xl"
                  [badge]="m.badge"
                  [mode]="m.mode"
                  [lifecycle]="m.lifecycle"
                  [ariaLabel]="'HV-DC2-N03, ' + m.caption"
                />
                <figcaption>{{ m.caption }}</figcaption>
              </figure>
            }
            <figure class="mark">
              <naif-icon name="bell" size="lg" [count]="7" ariaLabel="Alarms" />
              <figcaption>count 7</figcaption>
            </figure>
            <figure class="mark">
              <naif-icon
                name="bell"
                size="lg"
                [count]="240"
                countStatus="warning"
                ariaLabel="Alarms"
              />
              <figcaption>count 240 · warning</figcaption>
            </figure>
          </div>
          <div class="marks" lang="en">
            @for (t of tones; track t) {
              <figure class="mark">
                <naif-icon name="warning" size="lg" [status]="t" />
                <figcaption>{{ t }}</figcaption>
              </figure>
            }
            @for (z of sizes; track z) {
              <figure class="mark">
                <naif-icon name="vm" [size]="z" />
                <figcaption>{{ z }}</figcaption>
              </figure>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifIcon"
        [rows]="[
          [
            'name · strictName',
            'NaifIconKey · NaifIconName',
            '—',
            'Ad; strictName yalnız yerleşik adları alır',
          ],
          [
            'size',
            'number | xs · sm · md · lg · xl',
            'miras, yoksa 16',
            'px ya da ad: 12 · 14 · 16 · 20 · 24',
          ],
          ['weight', 'glyph · ui · chevron', 'addan', 'Kalınlık 1.1 · 1.3 · 1.5'],
          [
            'status',
            'neutral · info · success · warning · critical',
            'neutral',
            'Glifin kendi tonu',
          ],
          [
            'badge · lifecycle',
            'NaifIconBadge · running · paused · off',
            'none',
            'Üstte sağlık, altta güç noktası',
          ],
          [
            'mode · modeLabel',
            'maintenance · maintenanceEntering',
            'none',
            'Altta kare; sözü ada eklenir',
          ],
          [
            'count · countMax · countStatus · countLabel',
            'number · number · NaifStatus · fn',
            '— · 99 · critical',
            'Glifin yanında sayı',
          ],
          ['ariaLabel', 'string', '—', 'Erişilebilir ad; boşsa süs, gizli'],
          ['strokeWidth', 'number', '1.4', 'Alınır, çizilmez: kalınlık weight’ten'],
          [
            'provideNaifIconDefaults · registerNaifIcon',
            'provider · function',
            '—',
            'Set, varsayılanlar; uygulamanın kendi ikonu',
          ],
        ]"
      />
    </app-page>
  `,
  styles: `
    .marks {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 28px;
    }
    .marks + .marks {
      margin-top: 28px;
    }
    .mark {
      display: grid;
      justify-items: center;
      gap: 8px;
      margin: 0;
    }
    .mark figcaption {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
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
  protected readonly marks: {
    caption: string;
    badge: NaifIconBadge;
    mode: NaifIconMode;
    lifecycle: 'none' | 'running' | 'paused' | 'off';
  }[] = [
    { caption: 'badge critical', badge: 'critical', mode: 'none', lifecycle: 'none' },
    { caption: 'badge warning · running', badge: 'warning', mode: 'none', lifecycle: 'running' },
    { caption: 'lifecycle off', badge: 'none', mode: 'none', lifecycle: 'off' },
    { caption: 'maintenance', badge: 'none', mode: 'maintenance', lifecycle: 'none' },
    {
      caption: 'entering maintenance',
      badge: 'none',
      mode: 'maintenanceEntering',
      lifecycle: 'none',
    },
  ];
  protected readonly tones: NaifIconStatus[] = [
    'neutral',
    'info',
    'success',
    'warning',
    'critical',
  ];
  protected readonly sizes: NaifIconSizeName[] = ['xs', 'sm', 'md', 'lg', 'xl'];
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
