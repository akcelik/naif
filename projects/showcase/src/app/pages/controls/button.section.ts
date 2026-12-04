import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifButton, NaifButtonGroup, NaifButtonVariant } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

@Component({
  selector: 'app-button-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifButtonGroup],
  template: `
    <section class="component" id="button" aria-labelledby="button-h">
      <div class="component__label nf-cetvel">§7 · Button</div>
      <h2 id="button-h" class="component__title">Button</h2>
      <p class="component__lead">
        Butonlar çizilmez, hissedilir: kenarsız, çizgisiz bir plaka, zeminden bir ton ayrı. Primary
        ağırlıkla değil tonla ayrılır: aynı plaka, çini mavisinin soluk bir tonunda; kalabalık bir
        ekranda öbürlerini bastırmaz, yalnızca yolu gösterir. Üzerine gelindiğinde buton kendini
        söyler: daha koyu bir ton plakanın bütününde yavaşça belirir, imleç gidince yine yavaşça
        söner. Etiket yerinden oynamaz. Yetkisiz bir eylem gizlenmez: pasif görünür ve nedenini
        söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>28 · 32 · 40 px; iç boşluk 10 · 14 · 18</p>
        <p class="nf-note">
          <b>Plaka</b><code>fill-plate</code>; primary <code>fill-accent-plate</code>
        </p>
        <p class="nf-note">
          <b>Hareket</b>ton belirir ve söner, 320 ms; basış anidir; azaltılmış harekette durur
        </p>
        <p class="nf-note"><b>Odak</b>soluk hâle, <code>focus-halo</code> (K-10)</p>
      </div>
      <app-demo
        letter="A"
        heading="Varyantlar ve durumlar"
        description="Her satır bir varyant, her sütun bir durum. Hover, basılı ve odak burada data-naif-state ile sabitlendi; gerçek kullanımda işaretçi ve klavye verir."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Buton durumları">
            <div class="matrix" role="presentation">
              <span></span>
              @for (state of states; track state.id) {
                <span class="col" [attr.lang]="state.id === 'reason' ? 'tr' : null">{{
                  state.label
                }}</span>
              }
              @for (v of variants; track v.id) {
                <span class="col col--row">{{ v.id }}</span>
                @for (state of states; track state.id) {
                  <span class="cell">
                    <button
                      naif-button
                      [variant]="v.id"
                      [iconOnly]="v.id === 'ghost'"
                      [icon]="v.id === 'ghost' ? 'more' : undefined"
                      [attr.aria-label]="v.id === 'ghost' ? 'More actions' : null"
                      [attr.data-naif-state]="state.force"
                      [disabled]="state.id === 'disabled'"
                      [disabledReason]="
                        state.id === 'reason' ? 'Requires Compute Operator role' : ''
                      "
                      [busy]="state.id === 'busy' ? true : false"
                      tabindex="-1"
                    >
                      {{ state.id === 'busy' ? v.busyLabel : v.label }}
                    </button>
                  </span>
                }
              }
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kalabalıkta"
        description="Bir nesne sayfasının eylem çubuğu: beş eylem yan yana. Primary yolu gösterir ama öbürlerini bastırmaz; hepsi aynı ağırlıkta plakalardır."
      >
        <ng-template>
          <div class="crowd">
            <div class="crowd__id">
              <div class="crowd__label">Volume group · DC2</div>
              <div class="crowd__name">DC2.TnD.VG.01</div>
              <div class="crowd__meta">
                <span class="crowd__dot"></span>4 of 4 ready · as of 11:46
              </div>
            </div>
            <div class="crowd__actions">
              <button naif-button icon="refresh">Rescan</button>
              <button naif-button icon="download">Export</button>
              <button naif-button variant="primary" icon="plus">Add CSV</button>
              <button naif-button variant="danger">Remove</button>
              <button naif-button variant="quiet">Activity</button>
              <button
                naif-button
                variant="ghost"
                icon="more"
                iconOnly
                aria-label="More actions"
              ></button>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Boyutlar"
        description="S 28 px, M 32 px (varsayılan), L 40 px. İkon her boyutta 14 px. Dokunmatik yoğunlukta L kullanılır."
      >
        <ng-template>
          <div class="row">
            <button naif-button size="s" icon="plus">Add CSV</button>
            <button naif-button icon="plus">Add CSV</button>
            <button naif-button size="l" icon="plus">Add CSV</button>
          </div>
          <div class="row">
            <button naif-button variant="primary" size="s">Live migrate</button>
            <button naif-button variant="primary">Live migrate</button>
            <button naif-button variant="primary" size="l">Live migrate</button>
          </div>
          <div class="row">
            <button naif-button size="s" icon="refresh" iconOnly aria-label="Refresh"></button>
            <button naif-button icon="refresh" iconOnly aria-label="Refresh"></button>
            <button naif-button size="l" icon="refresh" iconOnly aria-label="Refresh"></button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="İkon, yön oku ve bağlantı"
        description="İkon etiketten önce; yön oku etiketten sonra. Bir yere götüren eylem bir <a>'dır."
      >
        <ng-template>
          <div class="row">
            <button naif-button icon="refresh">Rescan</button>
            <button naif-button icon="download">Export</button>
            <a naif-button variant="quiet" href="#" icon="arrow-r" iconPosition="end"
              >Open cluster</a
            >
            <button
              naif-button
              variant="ghost"
              icon="more"
              iconOnly
              aria-label="More actions"
            ></button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Busy"
        description="Etiket fiile döner, ilerleme plakaya bir ton olarak işler: yüzde biliniyorsa plaka o kadar dolar, bilinmiyorsa ton kayar (azaltılmış harekette tam genişlikte, %40 opaklıkta durur). Tıklama yok sayılır."
      >
        <ng-template>
          <div class="row">
            <button naif-button variant="primary" [busy]="true">Adding…</button>
            <button naif-button [busy]="64">Rescanning… 64%</button>
            <button naif-button variant="danger" [busy]="true">Shutting down…</button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Bileşik butonlar"
        description="Bitişik grupta plakalar yan yana, aralarında bir kıl payı zemin. Split: primary ve kare bir chevron; chevron'un etiketi zorunludur."
      >
        <ng-template>
          <div class="row">
            <naif-button-group>
              <button naif-button>Day</button>
              <button naif-button>Week</button>
              <button naif-button>Month</button>
            </naif-button-group>
            <naif-button-group split>
              <button naif-button variant="primary">Add host</button>
              <button
                naif-button
                variant="primary"
                icon="chev-d"
                iconOnly
                aria-label="More ways to add"
              ></button>
            </naif-button-group>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Tam genişlik"
        description="block butonu tutucusunun bütün genişliğine yayar: dar bir formun tek butonu, dar bir pencerenin dibi. Plaka ve hâller aynıdır; hover burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="narrow">
            <button naif-button variant="primary" block>Sign in</button>
            <button naif-button block data-naif-state="hover">Use a recovery code</button>
            <button naif-button block [busy]="true">Checking…</button>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifButton"
        [rows]="[
          [
            'variant',
            'primary | secondary | quiet | danger | ghost',
            'secondary',
            'Ekranda en fazla bir primary',
          ],
          ['size', 's | m | l', 'm', ''],
          ['icon / iconPosition', 'ikon adı / start | end', '— / start', ''],
          ['iconOnly', 'boolean', 'false', 'Butonun aria-label’ı zorunlu'],
          ['busy', 'boolean | number (0–100)', 'false', 'Sayı = belirli ilerleme'],
          ['disabled', 'boolean', 'false', 'Native disabled'],
          ['disabledReason', 'string', '—', 'aria-disabled + gerekçe; odaklanabilir kalır'],
          ['type', 'button | submit | reset', 'button', ''],
          ['block', 'boolean', 'false', 'Tutucunun bütün genişliği (K-54)'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      /* Every column is at least its widest button: below that the matrix
         scrolls in its own region rather than overlapping (WCAG 1.4.10). */
      .matrix {
        display: grid;
        grid-template-columns: 84px repeat(7, minmax(max-content, 1fr));
        align-items: center;
        gap: 14px 12px;
      }
      .col {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .col--row {
        text-transform: none;
        letter-spacing: 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .cell {
        min-width: 0;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .row + .row {
        margin-top: 14px;
      }
      .narrow {
        display: grid;
        gap: 12px;
        max-width: 320px;
      }
      .crowd {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }
      .crowd__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .crowd__name {
        margin-top: 4px;
        font: var(--nf-type-title);
        letter-spacing: var(--nf-type-title-tracking);
      }
      .crowd__meta {
        margin-top: 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .crowd__dot {
        display: inline-block;
        width: var(--nf-dot);
        height: var(--nf-dot);
        margin-right: 7px;
        border-radius: 50%;
        background: var(--nf-status-ok);
        vertical-align: 1px;
      }
      .crowd__actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
    `,
  ],
})
export class ButtonSection {
  protected readonly variants: { id: NaifButtonVariant; label: string; busyLabel: string }[] = [
    { id: 'primary', label: 'Live migrate', busyLabel: 'Migrating…' },
    { id: 'secondary', label: 'Rescan', busyLabel: 'Rescanning…' },
    { id: 'quiet', label: 'Show all', busyLabel: 'Loading…' },
    { id: 'danger', label: 'Shut down', busyLabel: 'Shutting…' },
    { id: 'ghost', label: '', busyLabel: '' },
  ];
  protected readonly states = [
    { id: 'rest', label: 'Rest', force: null },
    { id: 'hover', label: 'Hover', force: 'hover' },
    { id: 'active', label: 'Pressed', force: 'hover active' },
    { id: 'focus', label: 'Focus', force: 'focus' },
    { id: 'disabled', label: 'Disabled', force: null },
    { id: 'reason', label: 'Yetkisiz', force: null },
    { id: 'busy', label: 'Busy', force: null },
  ];
}
