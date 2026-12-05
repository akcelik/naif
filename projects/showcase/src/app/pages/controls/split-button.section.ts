import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifMenuItem, NaifSplitButton } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

/** The split button in each of its states. */
interface SplitState {
  label: string;
  /** Which plate shows which state (data-naif-state). */
  force: Record<string, string>;
  solid?: boolean;
  disabled?: boolean;
  reason?: string;
  /** The label's language: a prop's name is English. */
  lang?: string;
}

const STATES: SplitState[] = [
  { label: 'Dinlenme', force: {} },
  { label: 'İmleç · eylem', force: { '.naif-split-button__action': 'hover' } },
  { label: 'İmleç · chevron', force: { '.naif-split-button__more': 'hover' } },
  { label: 'Basılı · eylem', force: { '.naif-split-button__action': 'active' } },
  { label: 'Odak · chevron', force: { '.naif-split-button__more': 'focus' } },
  { label: 'solid', force: {}, solid: true, lang: 'en' },
  { label: 'Pasif', force: {}, disabled: true },
  {
    label: 'Yetkisiz',
    force: {},
    disabled: true,
    reason: 'Requires Deployment Operator role',
  },
];

/** UIStruct's strct-split-button: an action and its variants (K-61). */
@Component({
  selector: 'app-split-button-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifSplitButton],
  template: `
    <section class="component" id="split-button" aria-labelledby="split-button-h">
      <div class="component__label nf-cetvel" lang="en">§7 · Split button</div>
      <h2 id="split-button-h" class="component__title">Bölünmüş buton</h2>
      <p class="component__lead">
        Bir eylem ve onun çeşitleri: “Deploy”, yanında “Deploy with snapshot”, “Deploy paused”. İki
        plaka yan yana durur, aralarında 1 px zemin: eylemin plakası ve kare bir chevron. İkisi de
        primary’nin soluk accent tonundadır; kalabalık bir ekranda öbürlerini bastırmaz. Eylemin
        plakası eylemi yapar, chevron çeşitlerin Naif menüsünü sonuna hizalı açar. Seçilen çeşidi
        sayfa çalıştırır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Plakalar</b>iki primary <code>naif-button</code>, bölünmüş grup: aralarında 1 px zemin;
          chevron 32 px kare, <code>chev-d</code>
        </p>
        <p class="nf-note">
          <b>solid</b>kabul edilir, dolgu eklemez: her Naif plakası zaten doludur (K-7)
        </p>
        <p class="nf-note">
          <b>Gerekçe</b><code>disabled</code> karar verir, <code>disabledReason</code> açıklar:
          plakalar sekme durağında kalır, <code>aria-disabled</code>, gerekçe Naif tooltip’inde
          (K-64)
        </p>
        <p class="nf-note">
          <b>Erişim</b>chevron’un adı “More actions: Deploy”; <code>aria-haspopup="menu"</code>,
          <code>aria-expanded</code>
        </p>
        <p class="nf-note">
          <b>Kaynak</b>spec §7 (split); UIStruct <code>strct-split-button</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Eylem ve çeşitleri"
        description="Butonlar canlıdır: eylemin plakasına ya da chevron’a basın. Menüde bir ayırıcı, nedenini söyleyen ve seçilemeyen bir çeşit, en sonda geri dönüşsüz olanı durur. Ne olduğu altta yazar."
      >
        <ng-template>
          <div class="row" lang="en">
            <naif-split-button
              label="Deploy"
              icon="start"
              [items]="deploys"
              (action)="said.set('Deploy')"
              (select)="said.set($event.label ?? '')"
            />
            <naif-split-button
              label="Take snapshot"
              icon="snapshot"
              menuLabel="Snapshot options"
              [items]="snapshots"
              (action)="said.set('Take snapshot')"
              (select)="said.set($event.label ?? '')"
            />
          </div>
          <p class="said" lang="en" aria-live="polite">
            <span class="said__key" lang="tr">Son eylem</span>
            <span class="mono">{{ said() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="İki plakanın her biri bir butondur ve hâlleri butonunkidir. İmleç ve odak burada data-naif-state ile sabitlendi. Gerekçesiz disabled iki plakayı native olarak kapatır; gerekçeli olan onları sekme durağında tutar ve nedenini tooltip’te söyler."
      >
        <ng-template>
          <div class="states" lang="en">
            @for (s of states; track s.label) {
              <div class="state">
                <span class="nf-label state__name" [attr.lang]="s.lang">{{ s.label }}</span>
                <naif-split-button
                  label="Deploy"
                  [items]="deploys"
                  [solid]="s.solid"
                  [disabled]="s.disabled"
                  [disabledReason]="s.reason"
                  [appForceState]="s.force"
                />
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSplitButton"
        [rows]="[
          ['naif-split-button', 'component', '—', 'Bölünmüş grup: eylem + chevron, Naif menüsü'],
          ['label', 'string', 'zorunlu', 'Eylemin sözü; chevron’un adında da'],
          [
            'items',
            'NaifMenuItem[]',
            '[]',
            'Çeşitler: label, icon, critical, disabled, hint, divider',
          ],
          ['icon', 'NaifIconKey', '—', 'Eylemin sözünden önce'],
          ['solid', 'boolean', 'false', 'Kabul edilir, dolgu eklemez (K-7)'],
          ['disabled', 'boolean', 'false', 'İki plaka da kullanılamaz'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; sekme durağı kalır (K-64)',
          ],
          ['menuLabel', 'string', 'More actions', 'Chevron’un adının başı: “More actions: Deploy”'],
          ['(action)', 'void', '—', 'Eylemin plakasına basıldı'],
          ['(select) · (picked)', 'NaifMenuItem', '—', 'Bir çeşit seçildi; picked UIStruct’ın adı'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 16px;
      }
      .said {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin: 16px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .said__key {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .states {
        display: flex;
        flex-wrap: wrap;
        gap: 24px 32px;
      }
      .state {
        display: grid;
        gap: 10px;
        justify-items: start;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SplitButtonSection {
  protected readonly said = signal('—');
  protected readonly deploys: NaifMenuItem[] = [
    { label: 'Deploy with snapshot', icon: 'snapshot' },
    { label: 'Deploy paused', icon: 'pause' },
    { divider: true },
    { label: 'Deploy to DC1', disabled: true, hint: 'DC1 is in maintenance' },
    { label: 'Force deploy', icon: 'bolt', critical: true },
  ];
  protected readonly snapshots: NaifMenuItem[] = [
    { label: 'Snapshot with memory', icon: 'memory' },
    { label: 'Quiesced snapshot', icon: 'pause' },
  ];
  protected readonly states = STATES.map((s) => ({
    solid: false,
    disabled: false,
    reason: '',
    lang: 'tr',
    ...s,
  }));
}
