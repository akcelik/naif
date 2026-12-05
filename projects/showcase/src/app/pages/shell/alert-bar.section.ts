import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NaifAlertBar, type NaifAlertBarItem, NaifButton } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from './tabs.section';

/** The system's alerts, the newest first: one down, two to watch, a note, a result. */
const ALERTS: readonly NaifAlertBarItem[] = [
  {
    id: 'n05',
    text: 'HV-DC2-N05 has not answered since 15:56 — its 38 VMs are not monitored.',
    type: 'critical',
  },
  { id: 'l004', text: 'DC2.CSV.Prd.Int.T01.L004 is 91% full.', type: 'warning' },
  { id: 'cert', text: 'The WinRM certificate of HV-DC2-N02 expires in 6 days.', type: 'warning' },
  { id: 'rescan', text: 'The next storage rescan starts at 18:00.', type: 'info' },
  { id: 'ckpt', text: 'Checkpoint of SQL-PRD-01 completed.', type: 'success' },
];

/** A critical that arrives while the reader is elsewhere. */
const ARRIVING: NaifAlertBarItem = {
  id: 'n07',
  text: 'HV-DC2-N07 lost its storage path to DC2.TnD.VG.01.',
  type: 'critical',
};

/** UIStruct's alert bar: the system's alerts in one band, paged. */
@Component({
  selector: 'app-alert-bar-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifAlertBar, NaifButton],
  template: `
    <section class="component" id="alert-bar" aria-labelledby="alert-bar-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Alert bar</div>
      <h2 id="alert-bar-h" class="component__title">Alert bar</h2>
      <p class="component__lead">
        Sistemin uyarıları üst üste dizilmez, tek bir şeritte sayfalanır. Şerit bir alert’tir:
        işareti ve rengi, hangisi okunursa okunsun, içindeki en kötü uyarınındır; bir kritik varken
        şerit uzaktan da kritik okunur. Sonda defter durur: her türün işareti ve sayısı, en kötüsü
        önce; okunan türün sayısı etkileşimin soluk plakasındadır, birine basmak o türün ilk
        uyarısına götürür. Ardından yer, “2 / 5”, iki sayfa düğmesinin arasında. Tek uyarı sade bir
        alert’tir. Toast değildir, katman değildir: sayfanın içinde bir banttır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>alert’in satırı; sayı ve sayfa düğmeleri 28, işaret 14; defter ile sayfa
          arasında 16 px <code>line-divider</code>
        </p>
        <p class="nf-note">
          <b>Renk</b>şeridin işareti en kötü türün: critical <code>status-critical</code>, warning
          <code>status-watch</code>, success <code>status-ok</code>, info <code>accent</code>;
          okunan tür <code>fill-accent-plate</code>
        </p>
        <p class="nf-note">
          <b>Sıra</b>en kötü tür önce açılır; okunan uyarı listede değişiklik olunca da izlenir;
          success, info’nun altındadır
        </p>
        <p class="nf-note">
          <b>Klavye</b>← → sayfa çevirir, sayfanın yönünde; sayılar ve düğmeler Tab ile
        </p>
        <p class="nf-note">
          <b>Erişim</b>sayfalarken adı “Alerts” olan bir <code>group</code>; çevrilen sayfa nazikçe,
          gelen yeni kritik hemen ve bir kez söylenir
        </p>
        <p class="nf-note">
          <b>Kaynak</b>spec §10, §9; UIStruct <code>strct-alert-bar</code>; karar K-61, K-62
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Beş uyarı, tek şerit"
        description="Beş uyarı beş satır yerine tek bir şeritte. Şerit kritik açılır ve kritik kalır; Next ile uyarılar arasında gezin, defterdeki sayılar türün ilk uyarısına götürür. × okunan uyarıyı listeden atar; listeyi sayfa tutar. “Add a critical” okuyanı yerinden oynatmadan yeni bir kritik ekler: defter sayar, ekran okuyucu hemen duyar."
      >
        <ng-template>
          <naif-alert-bar
            [alerts]="alerts()"
            (dismissed)="drop($event)"
            (shown)="read.set($event.text)"
          />
          <p class="tools">
            <button naif-button size="sm" icon="plus" [disabled]="arrived()" (click)="arrive()">
              Add a critical
            </button>
            <button naif-button size="sm" variant="flat" icon="refresh" (click)="reset()">
              Reset
            </button>
            <span class="said" lang="en">{{ read() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Tek uyarı ve sakin bir şerit"
        description="Tek uyarı sayfalanmaz: sade bir alert’tir, kendi canlı bölgesidir. Altta bir bilgi ile bir sonuç: success bir sorun değil bir çözümdür, info’nun altında sayılır; şerit bilgi rengindedir ve bilgiyle açılır."
      >
        <ng-template>
          <naif-alert-bar [alerts]="one" />
          <naif-alert-bar class="gap" [alerts]="calm" />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Hâller ve dar şerit"
        description="Üstte bir sayının üstünde imleç, sonraki sayfa düğmesinde klavye odağı; hâller data-naif-state ile sabitlendi. Altta 480 px’lik bir şerit: işaret, etiket ve × ilk satırda kalır; cümle altında sarar, defter ve sayfa düğmeleri onun altına, sona iner."
      >
        <ng-template>
          <naif-alert-bar
            [alerts]="all"
            [appForceState]="{
              '.naif-alert-bar__count:nth-child(2)': 'hover',
              '.naif-alert-bar__step:last-child': 'focus',
            }"
          />
          <div class="narrow">
            <naif-alert-bar [alerts]="all" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifAlertBar"
        [rows]="[
          [
            'alerts',
            'readonly NaifAlertBarItem[]',
            '[]',
            'Sayfanın sırasıyla; { id?, text, type? }',
          ],
          ['dismissible', 'boolean', 'true', 'Sonda ×; okunan uyarı için dismissed'],
          [
            'labels',
            'Partial<NaifAlertBarLabels>',
            '{}',
            'Bu şeridin sözleri; NaifText.alertBar ve provideNaifAlertBarText’in üstüne',
          ],
          ['(dismissed)', 'NaifAlertBarItem', '—', 'Atılan uyarı; listeyi sayfa günceller'],
          ['(shown)', 'NaifAlertBarItem', '—', 'Sayfa ya da sayıyla açılan uyarı'],
          [
            'NaifAlertBarLabels',
            'region · ledger · prev · next · dismiss · position() · severity() · info · success · warning · critical',
            'NAIF_ALERT_BAR_LABELS',
            'İngilizce; provideNaifAlertBarText ya da provideNaifText({ alertBar }) ile uygulamanın dilinde',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .tools {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin: 14px 0 0;
      }
      .said {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .gap {
        margin-top: 24px;
      }
      .narrow {
        max-width: 480px;
        margin-top: 24px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class AlertBarSection {
  protected readonly alerts = signal<readonly NaifAlertBarItem[]>(ALERTS);
  protected readonly read = signal('');
  protected readonly arrived = computed(() => this.alerts().some((a) => a.id === ARRIVING.id));
  protected readonly all = ALERTS;
  protected readonly one: NaifAlertBarItem[] = [ALERTS[1]];
  protected readonly calm: NaifAlertBarItem[] = [ALERTS[4], ALERTS[3]];

  protected drop(item: NaifAlertBarItem): void {
    this.alerts.update((list) => list.filter((a) => a.id !== item.id));
  }

  protected arrive(): void {
    this.alerts.update((list) => [ARRIVING, ...list]);
  }

  protected reset(): void {
    this.alerts.set(ALERTS);
    this.read.set('');
  }
}
