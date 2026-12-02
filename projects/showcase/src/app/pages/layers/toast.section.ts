import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NaifButton, NaifToast, NaifToastOptions, NaifToastRef, NaifToasts } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const noop = () => undefined;

/** §17: the toast — the result of work the user started, and nothing else. */
@Component({
  selector: 'app-toast-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifToast],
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
          <b>Yer</b>sağ alt, kenardan 20 px; <code>toast-w</code> 360; en yeni üstte, en fazla üç
        </p>
        <p class="nf-note">
          <b>Anatomi</b>8 px nokta · başlık 13/500 · meta 12, nesne mono · eylem quiet S · ×
        </p>
        <p class="nf-note">
          <b>Süre</b>ok ve info <code>toast-success</code> 6 s, watch <code>toast-warning</code> 10
          s, critical ve eylem taşıyan kalıcı; üzerine gelince ve odakta durur
        </p>
        <p class="nf-note">
          <b>Süren iş</b>alt kenarda 2 px <code>accent</code> çizgi; <code>aria-busy</code>,
          yüzdeler okunmaz
        </p>
        <p class="nf-note"><b>ARIA</b><code>role=status</code>; critical <code>role=alert</code></p>
      </div>

      <app-demo
        letter="A"
        heading="Üç sonuç"
        description="Bir tarama bitti, bir canlı taşıma yüzde 64’te, bir düzeltme tutmadı. Her toast paspartulu bir kâğıttır, kenarı yoktur; durum noktada ve hatada başlığın mürekkebinde."
      >
        <ng-template>
          <div class="column">
            @for (t of samples; track t.title) {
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
            <button naif-button variant="quiet" (click)="many()">Five rescans at once</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifToasts"
        [rows]="[
          ['show(options)', 'NaifToastRef', '—', 'Yalnız kullanıcının başlattığı işin sonucu'],
          ['tone', 'ok | info | watch | critical', '—', 'Nokta rengi ve süre'],
          ['title', 'string', '—', 'Ne oldu; 13/500'],
          ['meta · object', 'string · string', '—', 'Alt satır, 12; nesne adı mono'],
          [
            'action',
            'NaifToastAction | NaifToastAction[]',
            '—',
            'label, run(ref), keepOpen; eylemli toast süreyle kapanmaz',
          ],
          ['progress', 'number | indeterminate', '—', 'Süren iş: 2 px accent çizgi'],
          ['ref.update(changes)', 'method', '—', 'Aynı toast sonuca döner; süre yeniden başlar'],
          ['ref.close()', 'method', '—', 'Kapatır'],
          ['provideNaifToasts', 'NaifToastsConfig', '—', 'overflow, closeLabel, moreLabel'],
          ['overflow', '() => void', '—', '“+N more” satırı; görev paneline bağlanır'],
          [
            '<naif-toast-outlet>',
            'element',
            'body’de kendiliğinden',
            'Kabukta yerleştirilirse temayı ve dili oradan alır',
          ],
          ['--naif-toasts-bottom', 'CSS', '20px', 'Faz 3: görev çubuğunun 12 px üstü'],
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
  private readonly toasts = inject(NaifToasts);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  protected readonly said = signal('');
  protected readonly samples: NaifToastOptions[] = [
    {
      tone: 'ok',
      title: 'Storage rescan completed',
      object: 'DC2.TnD.VG.01',
      meta: '4.1 s',
      action: { label: 'View', run: noop },
    },
    {
      tone: 'info',
      title: 'Live migration · 64%',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      meta: '2\u00a0m 14\u00a0s',
      action: { label: 'Open task', run: noop },
      progress: 64,
    },
    {
      tone: 'critical',
      title: 'Remediation failed',
      object: 'BATCH-NGT-07',
      meta: 'guest is powered off',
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
    const job = this.toasts.show({
      tone: 'info',
      title: 'Live migration · 0%',
      object: 'SQL-PRD-01 → HV-DC2-N01',
      progress: 0,
    });
    let percent = 0;
    const step = () => {
      percent += 8;
      if (percent < 100) {
        job.update({ title: `Live migration · ${percent}%`, progress: percent });
        this.later(320, step);
      } else {
        job.update({
          tone: 'ok',
          title: 'Live migration completed',
          meta: '4.0 s',
          progress: undefined,
          action: { label: 'View', run: () => this.said.set('View: SQL-PRD-01 açılırdı.') },
        });
      }
    };
    this.later(320, step);
  }

  /** An unknown share: the line drifts until the result. */
  protected rescan(): void {
    const job = this.toasts.show({
      tone: 'info',
      title: 'Rescanning storage',
      object: 'DC2.TnD.VG.01',
      progress: 'indeterminate',
    });
    this.later(2400, () =>
      job.update({
        tone: 'ok',
        title: 'Storage rescan completed',
        meta: '2.4 s',
        progress: undefined,
      }),
    );
  }

  /** A failure stays; Retry turns it back into a running job, in place. */
  protected remediate(): void {
    this.toasts.show({
      tone: 'critical',
      title: 'Remediation failed',
      object: 'BATCH-NGT-07',
      meta: 'guest is powered off',
      action: [
        { label: 'Retry', keepOpen: true, run: (t) => this.retry(t) },
        { label: 'Details', run: () => this.said.set('Details: görev kaydı açılırdı.') },
      ],
    });
  }

  private retry(toast: NaifToastRef): void {
    toast.update({
      tone: 'info',
      title: 'Retrying remediation',
      meta: 'starting the guest',
      progress: 'indeterminate',
      action: undefined,
    });
    this.later(2400, () =>
      toast.update({
        tone: 'ok',
        title: 'Remediation completed',
        meta: '2 settings applied',
        progress: undefined,
      }),
    );
  }

  protected policy(): void {
    this.toasts.show({
      tone: 'watch',
      title: 'Policy applied with 2 warnings',
      object: 'CL-DC2-01',
      meta: '2 nodes need a restart',
    });
  }

  protected many(): void {
    for (const [n, meta] of ['1.9 s', '2.6 s', '3.3 s', '4.1 s', '4.8 s'].entries()) {
      this.toasts.show({
        tone: 'ok',
        title: 'Storage rescan completed',
        object: `DC2.TnD.VG.0${n + 1}`,
        meta,
      });
    }
  }
}
