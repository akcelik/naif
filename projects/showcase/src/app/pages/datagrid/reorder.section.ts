import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifIcon,
  NaifReorder,
  NaifReorderEvent,
  NaifReorderGroup,
  NaifReorderHandle,
  NaifReorderItem,
  NaifReorderMoveEvent,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface Step {
  id: string;
  label: string;
}

const STEPS: Step[] = [
  { id: 'drain', label: 'Drain HV-DC2-N02' },
  { id: 'patch', label: 'Install cumulative update' },
  { id: 'reboot', label: 'Restart the host' },
  { id: 'validate', label: 'Run cluster validation' },
  { id: 'resume', label: 'Resume the node' },
];

function move<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}

/** A list whose order is the user's: by the handle, or Alt and the arrows. */
@Component({
  selector: 'app-reorder-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifIcon,
    NaifReorder,
    NaifReorderGroup,
    NaifReorderHandle,
    NaifReorderItem,
  ],
  template: `
    <section class="component" id="reorder" aria-labelledby="reorder-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Reorder</div>
      <h2 id="reorder-h" class="component__title">Sıralama</h2>
      <p class="component__lead">
        Sırası kullanıcıya ait bir liste: bir bakım planının adımları, bir önyükleme sırası. Bir
        bileşen değil, bir listeye eklenen dört yönergedir; dizi uygulamanındır, liste yalnızca
        hangi öğenin nereye gittiğini söyler. Öğe tutamağından sürüklenir ya da klavyede Alt ile
        oklarla taşınır. Eldeki öğe seçimin tonunu alır; düşeceği yer, gireceği kenarda 2 px'lik bir
        accent işaretidir. Biten taşıma kibarca okunur: “Moved Drain to position 2 of 5”.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Eldeki</b><code>surface-selected</code>, yerinde</p>
        <p class="nf-note">
          <b>Düşeceği yer</b>2 px <code>accent</code>, <code>box-shadow: inset</code>; zorunlu
          renklerde çizgi
        </p>
        <p class="nf-note">
          <b>Tutamak</b><code>drag-handle</code>; metin seçilmeyen tek yer (<code
            >user-select: none</code
          >)
        </p>
        <p class="nf-note"><b>Klavye</b>Alt+↑ Alt+↓; grupta Alt+← Alt+→ okuma yönüyle</p>
        <p class="nf-note"><b>Kaynak</b>spec §12; K-27, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Bakım planı"
        description="Beş adım. Tutamaktan sürükleyin ya da bir adıma odaklanıp Alt+↑ / Alt+↓ basın: odak taşınan adımla gider. Altta dizinin sırası."
      >
        <ng-template>
          <ol class="plan" naifReorder (reordered)="steps.set(move(steps(), $event))">
            @for (s of steps(); track s.id; let i = $index) {
              <li naifReorderItem class="plan__item">
                <naif-icon class="plan__handle" name="drag-handle" naifReorderHandle />
                <span class="plan__no" dir="ltr">{{ i + 1 }}</span>
                {{ s.label }}
              </li>
            }
          </ol>
          <p class="said" dir="ltr">{{ order() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="İkinci adım elde (surface-selected), dördüncü düşeceği yer (üst kenarında accent işaret); ikisi de sınıfla sabit. Sağda yalnız okunan bir liste: reorderDisabled, ne tutamak ne sekme durağı."
      >
        <ng-template>
          <div class="pair">
            <ol class="plan" naifReorder>
              @for (s of steps0; track s.id; let i = $index) {
                <li
                  naifReorderItem
                  class="plan__item"
                  [class.naif-reorder--dragging]="i === 1"
                  [class.naif-reorder--over]="i === 3"
                >
                  <naif-icon class="plan__handle" name="drag-handle" naifReorderHandle />
                  {{ s.label }}
                </li>
              }
            </ol>
            <ol class="plan" naifReorder reorderDisabled>
              @for (s of steps0; track s.id) {
                <li naifReorderItem class="plan__item">{{ s.label }}</li>
              }
            </ol>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Listeler arası"
        description="Bir grup içinde iki liste: öğe öbür listeye sürüklenir ya da Alt+← / Alt+→ ile aynı sıraya geçer. Sağdan sola okunurken oklar okuma yönünü izler."
      >
        <ng-template>
          <div class="pair" naifReorderGroup (moved)="across($event)">
            @for (col of board(); track col.id) {
              <div>
                <h4 class="board__head">{{ col.label }}</h4>
                <ul
                  class="plan"
                  naifReorder
                  [listId]="col.label"
                  (reordered)="within(col.id, $event)"
                >
                  @for (s of col.items; track s.id) {
                    <li naifReorderItem class="plan__item" [attr.data-id]="s.id">
                      <naif-icon class="plan__handle" name="drag-handle" naifReorderHandle />
                      {{ s.label }}
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifReorder"
        [rows]="[
          ['[naifReorder]', 'directive', '—', 'Liste; dizi uygulamanın'],
          ['(reordered)', 'NaifReorderEvent', '—', '{ from, to }'],
          ['reorderDisabled', 'boolean', 'false', 'Yalnız okunan liste'],
          [
            'instructions',
            'string | null',
            'Press Alt+ArrowUp…',
            'Öğelerin aria-describedby’ı; “” yok',
          ],
          [
            'announcement',
            '(label, position, total) => string',
            'Moved … to position …',
            'Taşımanın sözü',
          ],
          [
            'listId / moveAnnouncement',
            'string / function',
            '“” / Moved … to …',
            'Grupta listenin adı',
          ],
          ['[naifReorderItem]', 'directive', '—', 'Öğe: draggable, tabindex, aria-posinset'],
          ['[naifReorderHandle]', 'directive', '—', 'Sürüklemenin başlayabildiği tek yer'],
          ['[naifReorderGroup]', 'directive', '—', 'Listeler arası; (moved): NaifReorderMoveEvent'],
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
      .plan {
        min-height: 40px;
        margin: 0;
        padding: 0;
        list-style: none;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .plan__item {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        padding-inline: 10px 16px;
        border-block-end: 1px solid var(--nf-line-row);
      }
      .plan__item:last-child {
        border-block-end: 0;
      }
      .plan__item:focus-visible {
        box-shadow: var(--nf-focus-halo-inset);
      }
      .plan__handle {
        color: var(--nf-text-tertiary);
      }
      .plan__no {
        min-width: 2ch;
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
      .board__head {
        margin: 0 0 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .said {
        margin: 12px 0 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-tertiary);
      }
      @media (max-width: 720px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class ReorderSection {
  protected readonly steps0 = STEPS;
  protected readonly steps = signal(STEPS);
  protected readonly order = () =>
    this.steps()
      .map((s) => s.id)
      .join(' → ');
  protected readonly move = (list: Step[], e: NaifReorderEvent) => move(list, e.from, e.to);

  protected readonly board = signal([
    { id: 'tonight', label: 'Tonight', items: STEPS.slice(0, 3) },
    { id: 'weekend', label: 'Weekend', items: STEPS.slice(3) },
  ]);

  protected within(id: string, e: NaifReorderEvent): void {
    this.board.update((cols) =>
      cols.map((c) => (c.id === id ? { ...c, items: move(c.items, e.from, e.to) } : c)),
    );
  }

  protected across(e: NaifReorderMoveEvent): void {
    this.board.update((cols) => {
      const from = cols.find((c) => c.label === e.fromList)!;
      const item = from.items[e.fromIndex];
      return cols.map((c) => {
        if (c.label === e.fromList) return { ...c, items: c.items.filter((s) => s !== item) };
        if (c.label === e.toList) {
          const items = [...c.items];
          items.splice(e.toIndex, 0, item);
          return { ...c, items };
        }
        return c;
      });
    });
  }
}
