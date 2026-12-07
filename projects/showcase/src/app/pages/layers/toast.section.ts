import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifToastItem,
  NaifToastOptions,
  NaifToastRef,
  NaifToastService,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const noop = () => undefined;

/** §17: the toast — the result of work the user started, and nothing else. */
@Component({
  selector: 'app-toast-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifToastItem],
  template: `
    <section class="component" id="toast" aria-labelledby="toast-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Toast</div>
      <h2 id="toast-h" class="component__title">Toast</h2>
      <p class="component__lead">
        Toast yalnızca kullanıcının başlattığı bir işin sonucudur: bir tarama bitti, bir taşıma
        sürüyor, bir düzeltme tutmadı. Alarm, sistem olayı ve başkasının işi toast olmaz; görev
        çubuğuna ve alarm listesine düşer, böylece bildirim yormaz. Süren iş aynı kâğıtta sonucuna
        döner; yenisi açılmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yer</b>sağ alt, kenardan 20 px; <code>toast-w</code> 360; en yeni üstte, en fazla üç.
          Açık bir pencere, çekmece ya da palet varken yığın onun içine geçer: sayfanın geri kalanı
          eylemsizken de × ve eylem fareyle ve Tab ile erişilir; katman kapanınca yerine döner
          (K-73)
        </p>
        <p class="nf-note">
          <b>Anatomi</b>8 px nokta · ileti 13/500 (başlık varsa altında, 12) · açıklama 12, nesne
          mono · eylem flat sm · ×
        </p>
        <p class="nf-note">
          <b>Süre</b>success ve info <code>toast-success</code> 6 s, warning
          <code>toast-warning</code> 10 s, critical kalıcı; <code>duration</code> verilirse o kadar,
          0 kalıcı. Eylem taşıyan ve süren iş hiç kapanmaz; üzerine gelince, odakta ve
          <code>pause()</code> ile durur
        </p>
        <p class="nf-note">
          <b>Süren iş</b>alt kenarda 2 px <code>accent</code> çizgi; <code>aria-busy</code>,
          yüzdeler okunmaz, sonucu okunur
        </p>
        <p class="nf-note">
          <b>ARIA</b>yığın <code>role=region</code> "Notifications"; toast'u duyurucu okur, kibarca;
          critical araya girer
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17; UIStruct <code>StrctToastService</code></p>
      </div>

      <app-demo
        letter="A"
        heading="Üç sonuç"
        description="Bir tarama bitti, bir canlı taşıma yüzde 64’te, bir düzeltme tutmadı. Her toast paspartulu bir kâğıttır, kenarı yoktur; durum noktada ve hatada iletinin mürekkebinde."
      >
        <ng-template>
          <div class="column">
            @for (t of samples; track t.message) {
              <naif-toast [toast]="t" />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="Gerçek toast’lar sağ altta açılır. Taşıma ilerler ve aynı toast’ta sonuca döner; tarama bilinmeyen sürede çizgiyi kaydırır. Retry hatayı yeniden süren işe çevirir. Beş iş birden: üçü görünür, gerisi “+2 more”."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="vm-migration" (click)="migrate()">
              Live migrate SQL-PRD-01
            </button>
            <button naif-button icon="refresh" (click)="rescan()">Rescan storage</button>
            <button naif-button icon="wand" (click)="remediate()">Remediate BATCH-NGT-07</button>
            <button naif-button icon="shield" (click)="policy()">Apply policy</button>
            <button naif-button variant="flat" (click)="many()">Five rescans at once</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Tek satırla"
        description="UIStruct’ın dört kısayolu: yalnız ileti, türü adından. Her biri toast’ın kimliğini döndürür; update, dismiss, pause ve resume o kimliği alır. Gösterilen her toast geçmişte kalır; okunmamışlar sayılır."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button (click)="one('success')">success()</button>
            <button naif-button (click)="one('info')">info()</button>
            <button naif-button (click)="one('warning')">warning()</button>
            <button naif-button (click)="one('critical')">critical()</button>
            <button naif-button variant="flat" (click)="toasts.markAllRead()">Mark all read</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">
            Geçmişte {{ toasts.history().length }}, okunmamış {{ toasts.unreadCount() }}.
          </p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifToastService"
        [rows]="[
          ['show(message, options?)', 'number', '—', 'Yalnız kullanıcının başlattığı işin sonucu'],
          [
            'success · info · warning · critical',
            '(message, duration?) => number',
            '—',
            'Türü adından',
          ],
          ['update(id, changes)', 'method', '—', 'Aynı toast sonuca döner; süre yeniden başlar'],
          ['dismiss(id) · clear()', 'method', '—', 'Birini, hepsini kapatır'],
          ['pause(id) · resume(id)', 'method', '—', 'Süreyi durdurur, kalanıyla sürdürür'],
          ['toasts', 'Signal<NaifToast[]>', '—', 'Ekrandakiler, eskiden yeniye'],
          ['history · unreadCount', 'Signal', '—', 'Son 50 toast; okunmamışların sayısı'],
          ['markRead(id) · markAllRead() · clearHistory()', 'method', '—', 'Geçmiş'],
          ['type', 'info | success | warning | critical', 'info', 'Nokta rengi ve süre'],
          ['duration', 'number', 'türün süresi', 'ms; 0 kalıcı'],
          ['title', 'string', '—', 'İletinin üstünde, 13/500'],
          ['description · object', 'string · string', '—', 'Alt satır, 12; nesne adı mono'],
          [
            'action',
            'NaifToastAction | NaifToastAction[]',
            '—',
            'label, run(ref), keepOpen; eylemli toast süreyle kapanmaz',
          ],
          ['progress', 'number | indeterminate', '—', 'Süren iş: 2 px accent çizgi'],
          ['provideNaifToastDefaults', 'NaifToastDefaults', '—', 'overflow, closeLabel, moreLabel'],
          ['overflow', '() => void', '—', '“+N more” satırı; görev paneline bağlanır'],
          [
            '<naif-toast-outlet>',
            'element',
            'body’de kendiliğinden',
            'Kabukta yerleştirilirse temayı ve dili oradan alır; ariaLabel, closeLabel',
          ],
          ['--naif-toasts-bottom', 'CSS', '20px', 'Faz 3: görev çubuğunun 12 px üstü'],
        ]"
      />
      <app-api-table
        of="NaifAnnouncer"
        [rows]="[
          [
            'announce(message, politeness?)',
            'polite | assertive',
            'polite',
            'Görünmeyen bir söz; tek canlı bölgeden, açık bir modal varsa onun içinden okunur',
          ],
          ['ngOnDestroy()', 'void', '—', 'Canlı bölgeleri kaldırır; sunucuda hiçbir şey yapmaz'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .column {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 24px;
      }
      .triggers {
        display: flex;
        flex-wrap: wrap;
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
export class ToastSection {
  protected readonly toasts = inject(NaifToastService);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  protected readonly said = signal('');
  protected readonly samples: (NaifToastOptions & { message: string })[] = [
    {
      type: 'success',
      message: 'Storage rescan completed',
      object: 'DC2.TnD.VG.01',
      description: '4.1 s',
      action: { label: 'View', run: noop },
    },
    {
      type: 'info',
      message: 'Live migration · 64%',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      description: '2 m 14 s',
      action: { label: 'Open task', run: noop },
      progress: 64,
    },
    {
      type: 'critical',
      message: 'Remediation failed',
      object: 'BATCH-NGT-07',
      description: 'guest is powered off',
      action: [
        { label: 'Retry', run: noop },
        { label: 'Details', run: noop },
      ],
    },
  ];

  constructor() {
    this.toasts.configure({
      overflow: () => this.said.set('“+N more” görev paneline bağlanır; panel Faz 3’te gelir.'),
    });
    inject(DestroyRef).onDestroy(() => this.timers.forEach((t) => clearTimeout(t)));
  }

  private later(ms: number, fn: () => void): void {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
  }

  /** A known share: the line grows, then the same toast is the result. */
  protected migrate(): void {
    const job = this.toasts.show('Live migration · 0%', {
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 0,
    });
    let percent = 0;
    const step = () => {
      percent += 8;
      if (percent < 100) {
        this.toasts.update(job, { message: `Live migration · ${percent}%`, progress: percent });
        this.later(320, step);
      } else {
        this.toasts.update(job, {
          type: 'success',
          message: 'Live migration completed',
          description: '4.0 s',
          progress: undefined,
          action: { label: 'View', run: () => this.said.set('View: SQL-PRD-01 açılırdı.') },
        });
      }
    };
    this.later(320, step);
  }

  /** An unknown share: the line drifts until the result. */
  protected rescan(): void {
    const job = this.toasts.show('Rescanning storage', {
      object: 'DC2.TnD.VG.01',
      progress: 'indeterminate',
    });
    this.later(2400, () =>
      this.toasts.update(job, {
        type: 'success',
        message: 'Storage rescan completed',
        description: '2.4 s',
        progress: undefined,
      }),
    );
  }

  /** A failure stays; Retry turns it back into a running job, in place. */
  protected remediate(): void {
    this.toasts.show('Remediation failed', {
      type: 'critical',
      object: 'BATCH-NGT-07',
      description: 'guest is powered off',
      action: [
        { label: 'Retry', keepOpen: true, run: (t) => this.retry(t) },
        { label: 'Details', run: () => this.said.set('Details: görev kaydı açılırdı.') },
      ],
    });
  }

  private retry(toast: NaifToastRef): void {
    toast.update({
      type: 'info',
      message: 'Retrying remediation',
      description: 'starting the guest',
      progress: 'indeterminate',
      action: undefined,
    });
    this.later(2400, () =>
      toast.update({
        type: 'success',
        message: 'Remediation completed',
        description: '2 settings applied',
        progress: undefined,
      }),
    );
  }

  protected policy(): void {
    this.toasts.show('Policy applied with 2 warnings', {
      type: 'warning',
      object: 'CL-DC2-01',
      description: '2 nodes need a restart',
    });
  }

  protected many(): void {
    for (const [n, description] of ['1.9 s', '2.6 s', '3.3 s', '4.1 s', '4.8 s'].entries()) {
      this.toasts.show('Storage rescan completed', {
        type: 'success',
        object: `DC2.TnD.VG.0${n + 1}`,
        description,
      });
    }
  }

  /** UIStruct's one-liners: the message, its type from the name. */
  protected one(type: 'success' | 'info' | 'warning' | 'critical'): void {
    const words = {
      success: 'Backup policy applied to SQL-PRD-01',
      info: 'Rescan queued for DC2.TnD.VG.01',
      warning: 'Checkpoint kept: VLAN 120 is still in use',
      critical: 'Could not reach HV-DC2-N03',
    };
    this.toasts[type](words[type]);
  }
}
