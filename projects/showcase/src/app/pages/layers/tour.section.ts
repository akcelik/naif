import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifButton, NaifTour, NaifTourStep } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17: the tour, cards over the live page (K-52). */
@Component({
  selector: 'app-tour-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifTour],
  template: `
    <section class="component" id="tour" aria-labelledby="tour-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Tour</div>
      <h2 id="tour-h" class="component__title">Tanıtım turu</h2>
      <p class="component__lead">
        Canlı sayfanın üstünde birkaç kart: yeni gelen bir şey ya da nereden başlanacağı. Her kart
        söz ettiği şeyin yanında durur; o şey kararan sayfada aydınlık kalır, çevresinde 6 px'lik
        bir şerit de; paspartu ve çerçeve yok (K-79). Halka ve ok yok, kart ve ışık yer
        değiştirirken hiçbir şey kaymaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kart</b>320 px (<code>menu-max-w</code>); iç boşluk 14 16 12; sayaç LABEL, başlık
          16/600
        </p>
        <p class="nf-note">
          <b>Işık</b>hedef ve çevresinde 6 px aydınlık, kalanı <code>overlay-scrim</code>; hedefsiz
          adımda kart ortada
        </p>
        <p class="nf-note">
          <b>Klavye</b>odak her adımda Next’te, içeride döner; ← → adım (sağdan sola ters), Home ·
          End uçlar, Esc biter
        </p>
        <p class="nf-note">
          <b>Sonuç</b>son Done <code>finished</code>; Esc, Skip ya da dışarı basmak
          <code>closed</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Bir butonun yanında"
        description="Araç çubuğundaki Live migrate kaldırıldı, sayfanın kalanı perdenin altında; kart altında, ışığın kenarında. Yerinde ve hareketsiz çizildi."
      >
        <ng-template>
          <div class="stage">
            <div class="bar" inert aria-hidden="true">
              <span class="lifted"
                ><button naif-button size="sm" icon="migrate">Live migrate</button></span
              >
              <button naif-button size="sm">Connect</button>
              <button naif-button size="sm">Shut down</button>
              <span class="bar__grow"></span>
              <span class="bar__name">SQL-PRD-01</span>
            </div>
            <div class="rows" aria-hidden="true">
              @for (r of rows; track r) {
                <div class="row">{{ r }}</div>
              }
            </div>
            <div class="scrim"></div>
            <div class="card">
              <naif-tour inline [steps]="pictured" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="Üç adım: arama, Live migrate ve hedefsiz bir son. Next ilerletir, Back geri alır; ← → de adım atar ama uçta durur, yalnız Done bitirir. Esc ya da kartın dışına basmak turu keser; odak Start tour’a döner."
      >
        <ng-template>
          <div class="toolbar">
            <button id="tour-search" naif-button icon="search" variant="flat">Search</button>
            <button id="tour-migrate" naif-button icon="migrate">Live migrate</button>
            <button naif-button>Shut down</button>
          </div>
          <div class="triggers">
            <button naif-button variant="primary" (click)="touring.set(true)">Start tour</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
          <naif-tour
            [(open)]="touring"
            [steps]="steps"
            (finished)="said.set('Tur bitti: finished.')"
            (closed)="said.set('Tur kesildi: closed.')"
          />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTour"
        [rows]="[
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; her açılış ilk adımdan'],
          ['steps', 'NaifTourStep[]', '—', '{ target: seçici | null, title, body }'],
          ['nextLabel · backLabel', 'string', 'Next · Back', 'İleri ve geri butonları'],
          ['skipLabel · doneLabel', 'string', 'Skip · Done', 'Çıkış ve son adımın butonu'],
          ['inline', 'boolean', 'false', 'İlk kart yerinde, perdesiz; yalnız belge ve test için'],
          ['(finished)', 'void', '—', 'Son adımın Done’ı'],
          ['(closed)', 'void', '—', 'Esc, Skip ya da kartın dışına basmak'],
          ['close()', 'method', '—', 'Turu keser: closed'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stage {
        position: relative;
        max-width: 640px;
        height: 320px;
        overflow: hidden;
        background: var(--nf-surface-sheet);
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 18px;
        background: var(--nf-surface-band);
      }
      .row {
        display: flex;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .scrim {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: var(--nf-overlay-scrim);
      }
      .bar__name {
        font: var(--nf-type-control);
        color: var(--nf-text-primary);
      }
      .bar__grow {
        flex: 1;
      }
      /* The lifted target, as the tour draws it: its mat, over the scrim. */
      .lifted {
        display: inline-flex;
        position: relative;
        z-index: 2;
        background: var(--nf-surface-band);
        box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color);
      }
      /* The card under it, the mats meeting, as the tour places it. */
      .card {
        position: absolute;
        z-index: 2;
        top: calc(18px + 28px + var(--nf-overlay-offset));
        inset-inline-start: 18px;
      }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 18px;
      }
      .triggers {
        display: flex;
        gap: 12px;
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
export class TourSection {
  protected readonly rows = ['SQL-PRD-01-os.vhdx', 'SQL-PRD-01-data.vhdx', 'SQL-PRD-01-log.vhdx'];
  protected readonly pictured: NaifTourStep[] = [
    {
      target: null,
      title: 'Live migration',
      body: 'Moves a running VM to another host without downtime. Pick the host; the VM keeps its address.',
    },
    { target: null, title: 'Checkpoints', body: '' },
    { target: null, title: 'That is all', body: '' },
  ];
  protected readonly steps: NaifTourStep[] = [
    {
      target: '#tour-search',
      title: 'Find anything',
      body: 'Search finds a VM, a host or a volume by its name, across every cluster.',
    },
    {
      target: '#tour-migrate',
      title: 'Live migration',
      body: 'Moves a running VM to another host without downtime. Pick the host; the VM keeps its address.',
    },
    {
      target: null,
      title: 'That is all',
      body: 'The tour is in Help when you need it again.',
    },
  ];
  protected readonly touring = signal(false);
  protected readonly said = signal('');
}
