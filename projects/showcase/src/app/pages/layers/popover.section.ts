import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifField,
  NaifInput,
  NaifPopover,
  NaifPopoverPlacement,
  NaifPopoverTrigger,
  NaifBadge,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17: the popover, a small sheet a button opens and the page keeps (K-52). */
@Component({
  selector: 'app-popover-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifField,
    NaifInput,
    NaifPopover,
    NaifPopoverTrigger,
    NaifBadge,
  ],
  template: `
    <section class="component" id="popover" aria-labelledby="popover-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Popover</div>
      <h2 id="popover-h" class="component__title">Açılır kâğıt</h2>
      <p class="component__lead">
        Bir butonun açtığı, sayfayı kilitlemeyen küçük bir kâğıt: bir özet, birkaç alan, iki eylem.
        Menüden farkı içindekilerin kendi başına kontroller olmasıdır; içine basmak onu kapatmaz.
        Dışarı basmak, Esc ya da tetiğe yeniden basmak kapatır. Odağı almaz; içinde form taşıyan
        kâğıt odağı içeri alır ve orada tutar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>iç boşluk 12 16; en fazla 320 px (<code>menu-max-w</code>),
          <code>maxWidth</code> ile değişir
        </p>
        <p class="nf-note">
          <b>Yer</b>altı yer; tetikle arasında paspartu kadar 6 px; ekranın kenarında döner
        </p>
        <p class="nf-note">
          <b>Odak</b>almaz; <code>trap</code> ile ilk öğeye gider ve içeride döner; Esc tetiğe geri
          verir
        </p>
        <p class="nf-note">
          <b>Erişim</b>kipsiz <code>role="dialog"</code>; tetik <code>aria-haspopup</code>,
          <code>aria-expanded</code>, <code>aria-controls</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Özet ve form"
        description="Solda bir özet: birkaç satır ve eylemler. Sağda ad değiştiren küçük form; odak alanda. İkisi de yerinde, tetiklerinin altında çizildi."
      >
        <ng-template>
          <div class="pairs">
            <div class="pair">
              <button naif-button icon="alarm">3 alarms</button>
              <naif-popover inline ariaLabel="Active alarms">
                <div class="alarm">
                  <naif-badge status="critical">CSV-02 is 94% full</naif-badge>
                </div>
                <div class="alarm">
                  <naif-badge status="warning">HV-DC2-N04 memory 88%</naif-badge>
                </div>
                <div class="alarm">
                  <naif-badge status="warning">Certificate expires in 9 days</naif-badge>
                </div>
                <div class="actions">
                  <button naif-button size="sm" variant="flat">Acknowledge all</button>
                  <button naif-button size="sm">Open alarms</button>
                </div>
              </naif-popover>
            </div>
            <div class="pair">
              <button naif-button icon="pencil">Rename</button>
              <naif-popover inline ariaLabel="Rename SQL-PRD-01" [maxWidth]="280">
                <naif-field label="Name" data-naif-state="focus">
                  <input naif-input value="SQL-PRD-01" />
                </naif-field>
                <div class="actions">
                  <button naif-button size="sm" variant="flat">Cancel</button>
                  <button naif-button size="sm" variant="primary">Rename</button>
                </div>
              </naif-popover>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı: altı yer"
        description="Her buton kendi kâğıdını açar; yer ekranın kenarında döner, right ve left sağdan sola sayfada yer değiştirir. Esc kapatır ve odağı butona geri verir."
      >
        <ng-template>
          <div class="grid">
            @for (p of placements; track p) {
              <naif-popover [placement]="p" ariaLabel="Placement">
                <button naif-button naifPopoverTrigger>{{ p }}</button>
                <p class="small">
                  Opens <code>{{ p }}</code> of its button.
                </p>
              </naif-popover>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Canlı: odağı tutan"
        description="trap ile açılan kâğıt odağı ilk alana alır, Tab içeride döner; nasıl kapanırsa kapansın odak tetiğe döner."
      >
        <ng-template>
          <naif-popover trap [(open)]="renaming" ariaLabel="Rename SQL-PRD-01" [maxWidth]="280">
            <button naif-button icon="pencil" naifPopoverTrigger>Rename SQL-PRD-01</button>
            <naif-field label="Name">
              <input naif-input [value]="name()" (input)="draft = $any($event.target).value" />
            </naif-field>
            <div class="actions">
              <button naif-button size="sm" variant="flat" (click)="renaming.set(false)">
                Cancel
              </button>
              <button naif-button size="sm" variant="primary" (click)="rename()">Rename</button>
            </div>
          </naif-popover>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPopover"
        [rows]="[
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; [(open)]'],
          [
            'placement',
            'bottom-start | bottom-end | top-start | top-end | right | left',
            'bottom-start',
            'Tetiğin neresinde; kenarda döner',
          ],
          ['ariaLabel', 'string', 'Details', 'Kâğıdın adı'],
          ['maxWidth', 'number | null', 'null', 'En fazla genişlik, px; yoksa 320'],
          ['trap', 'boolean', 'false', 'Odağı içeri alır ve tutar; form taşıyan kâğıt'],
          ['inline', 'boolean', 'false', 'Yerinde, katmansız çizim; yalnız belge ve test için'],
          ['toggle() · close(restore?)', 'method', '—', 'restore odağı açılıştaki yere verir'],
          ['[naifPopoverTrigger]', 'yönerge', '—', 'Tetik butonu; bir basış açar, biri kapatır'],
          ['--naif-popover-max-w', 'CSS', 'menu-max-w', 'Genişliğin CSS karşılığı'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .pairs {
        display: flex;
        flex-wrap: wrap;
        gap: 40px 72px;
      }
      .pair {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      .alarm {
        padding: 4px 0;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 16px;
        max-width: 640px;
      }
      .small {
        margin: 0;
        font: var(--nf-type-small);
        color: var(--nf-text-secondary);
      }
      .said {
        min-height: 1.4em;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class PopoverSection {
  protected readonly placements: NaifPopoverPlacement[] = [
    'bottom-start',
    'bottom-end',
    'top-start',
    'top-end',
    'right',
    'left',
  ];
  protected readonly renaming = signal(false);
  protected readonly name = signal('SQL-PRD-01');
  protected readonly said = signal('');
  protected draft = 'SQL-PRD-01';

  protected rename(): void {
    this.name.set(this.draft);
    this.said.set(`Yeni ad: ${this.draft}.`);
    this.renaming.set(false);
  }
}
