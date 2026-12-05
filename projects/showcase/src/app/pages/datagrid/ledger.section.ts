import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NaifButton, NaifLedger, NaifLedgerColumn, NaifLedgerEntry } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A local moment in the days around 1 December 2026, the reference's "today". */
const at = (month: number, day: number, h: number, m: number, s = 0) =>
  new Date(2026, month - 1, day, h, m, s);

/** Noon of 1 December 2026: the book's "now", so its days read the same whenever it opens. */
const NOON = at(12, 1, 12, 0);

/** Three days of DC2.TnD.CL.01, newest first: one operation still running, one failed. */
const HISTORY: NaifLedgerEntry[] = [
  {
    id: 'migration',
    at: at(12, 1, 11, 57, 46),
    event: 'Live migration',
    object: 'SQL-PRD-01 → HV-DC2-N01',
    initiator: 'ops-compute',
    state: 'running',
    progress: 64,
    duration: 134_000,
  },
  {
    id: 'rescan',
    at: at(12, 1, 11, 46, 2),
    event: 'Storage rescan',
    object: 'DC2.TnD.VG.01',
    initiator: 'svc-orchestrator',
    state: 'done',
    duration: 4_100,
  },
  {
    id: 'remediation',
    at: at(12, 1, 10, 58, 20),
    event: 'Integration services remediation',
    object: 'BATCH-NGT-07',
    initiator: 'policy-engine',
    state: 'failed',
    detail: 'Guest is powered off — remediation needs a running VM.',
    duration: 800,
  },
  {
    id: 'ownership',
    at: at(12, 1, 9, 12, 5),
    event: 'CSV ownership move',
    object: 'DC2.CSV.Prd.Int.T01.L003',
    initiator: 'svc-orchestrator',
    state: 'done',
    duration: 1_200,
  },
  {
    id: 'backup',
    at: at(11, 30, 23, 0, 0),
    event: 'Scheduled backup',
    object: 'DC2.TnD.CL.01',
    initiator: 'scheduler',
    state: 'done',
    detail: '42 virtual machines',
    duration: 3_960_000,
  },
  {
    id: 'maintenance',
    at: at(11, 30, 18, 44, 31),
    event: 'Host maintenance mode',
    object: 'HV-DC2-N04',
    initiator: 'ops-compute',
    state: 'done',
    duration: 400_000,
  },
  {
    id: 'checkpoint',
    at: at(11, 30, 14, 5, 12),
    event: 'Checkpoint',
    object: 'CBS-APP-01',
    initiator: 'ops-compute',
    state: 'done',
    duration: 38_000,
  },
  {
    id: 'validation',
    at: at(11, 29, 22, 30, 0),
    event: 'Cluster validation',
    object: 'DC2.TnD.CL.01',
    initiator: 'scheduler',
    state: 'done',
    detail: '2 warnings: network 1, storage 1',
    duration: 292_000,
  },
  {
    id: 'patching',
    at: at(11, 29, 16, 20, 44),
    event: 'Host patching',
    object: 'HV-DC2-N02',
    initiator: 'ops-compute',
    state: 'cancelled',
    detail: 'Stopped before the drain finished; no update applied.',
    duration: 723_000,
  },
];

/** One of each: what a line can say, and the row under the pointer. */
const STATES: NaifLedgerEntry[] = [
  { ...HISTORY[1], id: 's-done' },
  { ...HISTORY[0], id: 's-share' },
  {
    id: 's-drift',
    at: at(12, 1, 11, 52, 9),
    event: 'Storage rescan',
    object: 'DC1.Prd.VG.02',
    initiator: 'ops-storage',
    state: 'running',
    duration: 21_000,
  },
  { ...HISTORY[2], id: 's-failed' },
  { ...HISTORY[8], at: at(12, 1, 8, 2, 40), id: 's-cancelled' },
  { ...HISTORY[3], id: 's-hover' },
];

/** The task panel's reading: task, object, status with its line, started. */
const PANEL: NaifLedgerColumn[] = ['event', 'object', 'result', 'at'];

/** §12's ledger: the history of what was done, read down from now. */
@Component({
  selector: 'app-ledger-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifLedger],
  template: `
    <section class="component" id="ledger" aria-labelledby="ledger-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Ledger</div>
      <h2 id="ledger-h" class="component__title">Defter</h2>
      <p class="component__lead">
        Defter bir kümenin başına gelenlerin kaydıdır: ne yapıldı, neye, kimin elinden, nasıl bitti.
        Yeni bir tablo değil, datagrid'in tek bir okumasıdır: sık satırlar, üste hizalı hücreler, en
        yenisi üstte, günlere bölünmüş. Saat okuyanın saat diliminde yazılır, UTC karşılığı ipucunda
        durur. Düşen iş nedenini olayın altında, kendi renginde söyler; süren iş ince bir accent
        çizgiyle ilerler. Her uygulama aynı dört hücre şablonunu yeniden yazmasın diye
        <code>naif-ledger</code> datagrid'i bu okumaya sabitler; kabuğun görev paneli de aynı
        defterdir. Defter tanımı gereği sıktır, sayfanın yoğunluğu onu değiştirmez; bu yüzden iki
        yoğunluk ayrı çizilmez.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>daima sık: td 8 14, 13 px (<code>grid-cell-y</code>, <code>type-cell</code>);
          hücreler üstte hizalı; altında <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Gün</b>14 16 6; LABEL <code>text-primary</code> + 8 px + tarih 12.5
          <code>text-tertiary</code>; Today, Yesterday, sonra gün adı — <code>Intl</code>, okuyanın
          saat dilimi
        </p>
        <p class="nf-note">
          <b>Saat</b>HH:mm:ss mono 12.5 <code>text-tertiary</code>; UTC ISO 8601 Naif ipucunda
        </p>
        <p class="nf-note"><b>Nesne, başlatan</b>mono 12.5; başlatan <code>text-tertiary</code></p>
        <p class="nf-note">
          <b>Açıklama</b>olayın altında 12 px; düşen işte <code>status-critical</code>, öbürlerinde
          <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Süren</b>56 px <code>accent</code> meter + 10 px + “Running · 64%”
          <code>accent</code> 500; payı bilinmezse yükleme çizgisi kayar
        </p>
        <p class="nf-note">
          <b>Süre</b>sağa yaslı; değer ve birim ayrı span, birim <code>text-tertiary</code> 400
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §12, §9, §19; K-13, K-15, K-17</p>
      </div>

      <app-demo
        letter="A"
        heading="Etkinlik geçmişi"
        description="DC2.TnD.CL.01'in üç günü, 1 Aralık 2026 öğlen itibarıyla: süren bir live migration, nedeni olayın altında yazan bir başarısız remediation, iptal edilmiş bir yama. Saatlerin üzerine gelin: UTC karşılığı ipucundadır. Gün adları ve tarihler tarayıcının yerel ayarından gelir."
      >
        <ng-template>
          <naif-ledger
            ariaLabel="Activity history of DC2.TnD.CL.01"
            [entries]="history"
            [now]="noon"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Satırın hâlleri"
        description="Yukarıdan aşağı, zamana göre: süren, payı bilinen (accent meter); süren, payı bilinmeyen (çizgi kayar); başarılı; başarısız, nedeni olayın altında; imlecin altındaki satır, surface-hover (data-naif-state ile sabit); iptal (halka). Defterde seçim ve odak yoktur; satır bir kayıttır, eylem değil."
      >
        <ng-template>
          <naif-ledger
            ariaLabel="Ledger row states"
            [entries]="states"
            [now]="noon"
            [rowState]="hoverOne"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Yükleniyor ve boş"
        description="Başlık yerinde kalır (§19). Solda ilk yükleme: band altındaki çizgi ve 'Loading activity…'. Sağda boş defter, uygulamanın kendi cümlesiyle (empty). Yenilemede satırlar son veriyle kalır, yalnız çizgi akar."
      >
        <ng-template>
          <div class="pair">
            <naif-ledger
              ariaLabel="Activity history, loading"
              [columns]="short"
              [entries]="[]"
              minWidth=""
              loading
            />
            <naif-ledger
              ariaLabel="Activity history, empty"
              [columns]="short"
              [entries]="[]"
              minWidth=""
              empty="No activity in the last 30 days."
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Dar alan"
        description="420 px'lik bir sütunda defter kırılmaz: tablo kendi en küçük genişliğini (referanstaki 980 px) taşır ve sheet içinde yana kayar; kayan bölge klavyeyle de odak alır. Olay kolonu sarılabilir; başarısızlığın nedeni orada satır satır kırılır."
      >
        <ng-template>
          <div class="narrow">
            <naif-ledger ariaLabel="Activity history, narrow" [entries]="today" [now]="noon" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Görev panelinin okuması"
        description="Kolonlar seçilip sıralanabilir, gün satırları kapatılabilir. Kabuğun görev paneli (§18) defteri böyle okur: iş, nesne, çizgisiyle durum, başlangıç; sözleri NAIF_SHELL_TEXT'ten, katmanın içinde çerçevesiz, başlığı sabit."
      >
        <ng-template>
          <naif-ledger
            ariaLabel="Tasks"
            [columns]="panel"
            [days]="false"
            [entries]="tasks"
            minWidth="560px"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Canlı"
        description="Başlatınca live migration ilerler, bitince Succeeded olur ve süresi yazılır; birkaç saniyede bir yeni bir iş en üste gelir. Satırlar kimlikle izlenir. İmleç satırların üstündeyken yeni iş sonda bekler, hiçbir satır imlecin altından kaymaz; çıkınca sıra yeniden kurulur."
      >
        <ng-template>
          <naif-ledger ariaLabel="Activity history, live" [entries]="live()" [now]="noon" />
          <div class="actions">
            <button naif-button [icon]="ticking() ? 'stop' : 'start'" (click)="toggleLive()">
              {{ ticking() ? 'Stop live updates' : 'Start live updates' }}
            </button>
            <button naif-button variant="flat" (click)="resetLive()">Reset</button>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifLedger"
        [rows]="[
          [
            'naif-ledger',
            'component',
            '—',
            'Datagrid’in defter okuması: sık, üste hizalı, en yeni üstte',
          ],
          [
            'entries',
            'NaifLedgerEntry[]',
            '[]',
            '{ id?, at, event, object?, initiator?, state, progress?, detail?, duration? }',
          ],
          [
            'state',
            'running | done | failed | cancelled',
            '—',
            'Meter ve sözler; success, critical, off',
          ],
          [
            'at / duration',
            'Date | ISO / ms',
            '—',
            'HH:mm:ss + UTC ipucu; 0.8 s, 2 m 14 s, 1 h 06 m',
          ],
          ['progress / detail', 'number / string', '—', 'Pay bilinmezse çizgi kayar; ikinci satır'],
          [
            'ariaLabel / ariaLabelledby',
            'string',
            '—',
            'Tablonun adı; ya da onu adlandıran başlığın kimliği',
          ],
          ['noun / empty', 'string', 'activity / —', 'Loading activity…; boş defterin cümlesi'],
          [
            'columns',
            'NaifLedgerColumn[]',
            'at, event, object, initiator, result, duration',
            'Seçim ve sıra; sıralama her zaman zamana göre',
          ],
          [
            'days / now',
            'boolean / Date | null',
            'true / şimdi',
            'Gün satırları; günlerin sayıldığı an',
          ],
          ['loading', 'boolean', 'false', '400 ms sonra çizgi; satırlar kalır'],
          [
            'flush / fixedHeader / maxHeight',
            'boolean / boolean | auto / string',
            'false / auto / 20 satır',
            'Katmanda çerçevesiz; sabit başlık',
          ],
          ['minWidth', 'string', '980px', 'Altında sheet içinde yana kayar; olay sıkışmaz'],
          ['rowState', '(entry) => hover', '—', 'Belge için sabit hâl'],
          [
            'words',
            'NaifTextPart<NaifLedgerText> | null',
            'null',
            'Yalnız bu ledger’ın sözleri; verilmeyen sağlanandan gelir (görev paneli)',
          ],
          ['scrollElement', 'HTMLElement', '—', 'Grid’in kendi kaydırması (odak, konum)'],
          [
            'provideNaifLedgerText(text)',
            'Provider',
            'İngilizce',
            'NaifTextPart<NaifLedgerText>: lang, columns, states, units; bir grubun verilmeyen sözü de İngilizce kalır',
          ],
          [
            'naifLedgerDays({ locale, now })',
            'function',
            '—',
            '(at) => { key, label: Today | Yesterday | gün adı, meta: tarih }',
          ],
          [
            'naifDuration(ms, locale, units)',
            'function',
            '—',
            '[{ value: 2, unit: m }, { value: 14, unit: s }]',
          ],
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
      .narrow {
        max-width: 420px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        margin-top: 16px;
      }
      @media (max-width: 1080px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class LedgerSection {
  protected readonly noon = NOON;
  protected readonly history = HISTORY;
  protected readonly states = STATES;
  protected readonly today = HISTORY.slice(0, 4);
  protected readonly short: NaifLedgerColumn[] = ['at', 'event', 'object', 'result'];
  protected readonly panel = PANEL;
  protected readonly hoverOne = (e: NaifLedgerEntry) => (e.id === 's-hover' ? 'hover' : null);

  /** The task panel's work: a few minutes of tasks the user started. */
  protected readonly tasks: NaifLedgerEntry[] = [
    { ...HISTORY[0], id: 't-migration' },
    { ...STATES[2], id: 't-rescan' },
    { ...HISTORY[2], id: 't-remediation', detail: 'guest is powered off' },
    {
      id: 't-checkpoint',
      at: at(12, 1, 11, 49, 30),
      event: 'Checkpoint',
      object: 'SQL-PRD-01',
      state: 'done',
      detail: '1 m 12 s',
    },
  ];

  // F · live
  protected readonly live = signal<readonly NaifLedgerEntry[]>(HISTORY.slice(0, 4));
  protected readonly ticking = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;
  private tick = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected toggleLive(): void {
    if (this.ticking()) this.stop();
    else {
      this.ticking.set(true);
      this.timer = setInterval(() => this.step(), 700);
    }
  }

  protected resetLive(): void {
    this.stop();
    this.tick = 0;
    this.live.set(HISTORY.slice(0, 4));
  }

  private stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.ticking.set(false);
  }

  /** The migration moves on and ends; every sixth step a rescan arrives at the top. */
  private step(): void {
    this.tick++;
    this.live.update((list) => {
      const next = list.map((e) => {
        if (e.state !== 'running') return e;
        const progress = Math.min(100, (e.progress ?? 0) + 4);
        const duration = (e.duration ?? 0) + 4_000;
        return progress >= 100
          ? { ...e, state: 'done' as const, progress: undefined, duration }
          : { ...e, progress, duration };
      });
      if (this.tick % 6 === 0)
        next.unshift({
          id: `rescan-${this.tick}`,
          at: new Date(NOON.getTime() + this.tick * 5_000),
          event: 'Storage rescan',
          object: 'DC2.TnD.VG.01',
          initiator: 'svc-orchestrator',
          state: 'done',
          duration: 3_000 + (this.tick % 5) * 400,
        });
      return next;
    });
  }
}
