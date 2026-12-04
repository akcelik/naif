import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { NaifButton, NaifNotificationCenter, NaifTask, NaifTasks } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

type Scenario = 'none' | 'done' | 'failed';

/**
 * One figure's own list of tasks, seeded with the work a user started
 * (documentation only): the bell and its panel read it.
 */
@Component({
  selector: 'app-nc-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NaifButton, NaifNotificationCenter],
  providers: [NaifTasks],
  template: `<div class="bar">
      <naif-notification-center [inline]="inline()" (activated)="opened.set($event.name)" />
      @if (!inline()) {
        <button naif-button variant="quiet" size="s" (click)="finishOne()">Finish a task</button>
      }
    </div>
    @if (opened()) {
      <p class="said">Opened {{ opened() }}</p>
    }`,
  styles: `
    :host {
      display: block;
      min-width: 0;
      max-width: 100%;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 8px;
    }
    .said {
      margin: 12px 0 0;
      font: var(--nf-type-small);
      color: var(--nf-text-tertiary);
    }
  `,
})
export class NcFigure implements OnInit {
  private readonly tasks = inject(NaifTasks);
  readonly scenario = input<Scenario>('done');
  readonly inline = input(false);
  protected readonly opened = signal('');
  private serial = 0;

  ngOnInit(): void {
    const scenario = this.scenario();
    if (scenario === 'none') return;
    const started = new Date(Date.now() - 6 * 60_000);
    this.tasks
      .add({ name: 'Checkpoint', object: 'SQL-PRD-01', started })
      .finish('Production checkpoint, 41 s');
    this.tasks
      .add({ name: 'Live migration', object: 'SQL-PRD-01 → HV-DC2-N01', started })
      .finish('2 m 14 s');
    if (scenario === 'failed') {
      this.tasks
        .add({ name: 'Storage rescan', object: 'HV-DC2-N05', started })
        .fail('The host did not answer within 30 s');
      // The oldest was seen already.
      const first = this.tasks.all().at(-1) as NaifTask;
      this.tasks.markRead(first.id);
    }
    this.tasks.add({ name: 'Remediation', object: 'DC2.TnD.CL.01', progress: 40 });
  }

  protected finishOne(): void {
    this.tasks.add({ name: `Storage rescan ${++this.serial}`, object: 'HV-DC2-N02' }).finish();
  }
}

/** Decision K-55: the bell in the top bar, the results of the user's work kept. */
@Component({
  selector: 'app-notification-center-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NcFigure],
  template: `
    <section class="component" id="notification-center" aria-labelledby="notification-center-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Notification center</div>
      <h2 id="notification-center-h" class="component__title">Bildirim merkezi</h2>
      <p class="component__lead">
        Üst çubuktaki zil ve tuttuğu şey: kullanıcının başlattığı işlerin sonuçları, toast’ları
        gittikten sonra. Görev çubuğunun okuduğu listeyi okur; biten iş — tamam ya da başarısız —
        bir bildirimdir ve görülene kadar okunmamıştır, süren iş görev çubuğunundur. Alarm ve sistem
        olayı bildirim değildir: onlar alarm özetinin ve nesnenin durumudur. Okunmamış sonuç varsa
        zilin yanında sayısı yazar; aralarında bir hata varsa kritik renkte.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Zil</b>hayalet buton; sayı mono, <code>text-primary</code>; hata varsa
          <code>status-critical</code> 600
        </p>
        <p class="nf-note">
          <b>Panel</b>katman: sheet + paspartu, toast eninde (360); başlık LABEL, satır arası
          <code>line-row</code>, en çok 320 px kayar
        </p>
        <p class="nf-note"><b>Okunmamış</b>ad 600 ve bir nokta: iki işaret, yalnız renk değil</p>
        <p class="nf-note">
          <b>Erişim</b>modal olmayan <code>role="dialog"</code>; Esc zile döner; saat kullanıcının
          diliminde, UTC tooltip’te
        </p>
        <p class="nf-note">
          <b>Kaynak</b>UIStruct <code>strct-notification-center</code>; tarih toast geçmişi yerine
          <code>NaifTasks</code>; K-55
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Zilin üç hâli"
        description="Okunacak bir şey yok; iki sonuç okunmamış; aralarında bir hata var. Zillere basılabilir; “Finish a task” bir iş daha bitirir."
      >
        <ng-template>
          <div class="row">
            <app-nc-figure scenario="none" />
            <app-nc-figure scenario="done" />
            <app-nc-figure scenario="failed" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Açık panel, ve boş"
        description="Panel açıkken: en yeni sonuç başta, hatası kritik işaretiyle, okunmamışlar 600 ve noktalı; süren düzeltme listede yok. Yanında hiçbir şey olmayan panel. Sayfa içinde çizildi (inline)."
      >
        <ng-template>
          <div class="row row--panels">
            <app-nc-figure scenario="failed" [inline]="true" />
            <app-nc-figure scenario="none" [inline]="true" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifNotificationCenter"
        [rows]="[
          ['naif-notification-center', 'component', '—', 'Zil ve paneli; NaifTasks’ı okur'],
          ['title', 'string', 'Notifications', 'Panelin başlığı, zilin tooltip’i'],
          ['clearLabel', 'string', 'Clear all', 'Biten işleri listeden kaldırır'],
          ['markAllReadLabel', 'string', 'Mark all read', 'Hepsini okundu sayar'],
          ['emptyText', 'string', 'No notifications', 'Boş panelin sözü'],
          ['maxItems', 'number', '20', 'Paneldeki en çok sonuç'],
          [
            'bellLabelFormat',
            '(unread) => string',
            'null',
            'Zilin adı; boşsa “Notifications, 3 unread”',
          ],
          ['timeFormat', '(timestamp) => string', 'null', 'Saatin yazılışı'],
          ['inline', 'boolean', 'false', 'Panel sayfa içinde açık; belge ve test için'],
          ['(activated)', 'NaifTask', '—', 'Bir sonuç basıldı, okundu; panel kapandı'],
          ['NaifTasks.unread', 'Signal<NaifTask[]>', '—', 'Görülmemiş biten işler (K-55)'],
          ['NaifTasks.markRead · markAllRead · isRead', 'method', '—', 'Okundu bilgisi (K-55)'],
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
        align-items: flex-start;
        gap: 48px;
      }
      .row--panels {
        gap: 64px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class NotificationCenterSection {}
