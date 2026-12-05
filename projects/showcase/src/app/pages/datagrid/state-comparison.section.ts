import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifCellDef,
  NaifDatagrid,
  NaifDatagridColumn,
  NaifStateCompare,
  NaifStateProperty,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
  provideNaifStateCompareText,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Times of the reference's day, in the reader's own time zone: 09:05, 11:40, 11:46. */
const at = (h: number, m: number) => new Date(2026, 11, 2, h, m);

/** "N01 … N04": the first and last of a list of owners. */
const owners = (v: unknown) => {
  const list = v as string[];
  return list.length > 1 ? `${list[0]} … ${list[list.length - 1]}` : (list[0] ?? null);
};

/**
 * The reference's volume group, DC2.TnD.VG.01: six properties — four in
 * sync, a QoS policy not yet applied, a CSV block cache that drifted at
 * 09:05.
 */
function reference(): NaifStateProperty[] {
  return [
    { id: 'volumes', name: 'Volume count', desired: 4, configured: 4, observed: 4 },
    {
      id: 'limit',
      name: 'Utilization limit',
      desired: 80,
      configured: 80,
      observed: 80,
      unit: '%',
    },
    {
      id: 'qos',
      name: 'Storage QoS policy',
      desired: 'QoS-TnD-Standard',
      configured: null,
      observed: null,
      mono: true,
      format: (v) => (v as string | null) ?? 'None',
    },
    {
      id: 'fs',
      name: 'File system',
      desired: 'ReFS · 64 KB',
      configured: 'ReFS · 64 KB',
      observed: 'ReFS · 64 KB',
    },
    {
      id: 'cache',
      name: 'CSV block cache',
      technical: 'BlockCacheSize',
      desired: 2048,
      configured: 2048,
      observed: 512,
      unit: 'MB',
      since: at(9, 5),
    },
    {
      id: 'owners',
      name: 'Preferred owners',
      desired: ['N01', 'N02', 'N03', 'N04'],
      configured: ['N01', 'N02', 'N03', 'N04'],
      observed: ['N01', 'N02', 'N03', 'N04'],
      mono: true,
      format: owners,
    },
  ];
}

/** One line of the comparison rule, as figure B draws it. */
interface Rule {
  id: string;
  when: string;
  state: NaifStatus | NaifStatusExtra;
  stateText: string;
  cell: string;
  sample: string | null;
  tone: 'accent' | 'warning' | 'muted' | null;
  action: string | null;
}

const RULES: Rule[] = [
  {
    id: 'sync',
    when: 'desired = configured = observed',
    state: 'success',
    stateText: 'In sync',
    cell: 'None',
    sample: null,
    tone: null,
    action: null,
  },
  {
    id: 'pending',
    when: 'desired ≠ configured',
    state: 'pending',
    stateText: 'Pending apply',
    cell: 'Configured',
    sample: 'not applied',
    tone: 'accent',
    action: 'Apply',
  },
  {
    id: 'drift',
    when: 'configured ≠ observed',
    state: 'warning',
    stateText: 'Drift · since 09:05',
    cell: 'Observed',
    sample: '512 MB',
    tone: 'warning',
    action: 'Remediate',
  },
  {
    id: 'both',
    when: 'desired ≠ configured ≠ observed',
    state: 'warning',
    stateText: 'Drift · since 09:05',
    cell: 'Configured and Observed',
    sample: null,
    tone: null,
    action: 'Apply',
  },
  {
    id: 'stale',
    when: 'observed is stale',
    state: 'unknown',
    stateText: 'Unknown · as of 11:46',
    cell: 'Observed, grey',
    sample: null,
    tone: 'muted',
    action: null,
  },
];

/** §13's state comparison: what was asked, what was applied, what is seen. */
@Component({
  selector: 'app-state-comparison-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifCellDef, NaifDatagrid, NaifStateCompare, NaifBadge],
  providers: [
    provideNaifStateCompareText({
      terms: {
        desired: 'what policy says',
        configured: 'what the controller has applied',
        observed: 'what the cluster reports',
      },
    }),
  ],
  template: `
    <section class="component" id="state-comparison" aria-labelledby="state-comparison-h">
      <div class="component__label nf-cetvel" lang="en">§13 · State comparison</div>
      <h2 id="state-comparison-h" class="component__title">Durum karşılaştırması</h2>
      <p class="component__lead">
        Bir yapılandırmanın üç hâli vardır: politikanın istediği, sistemin uyguladığı ve kümenin
        bildirdiği. Durum karşılaştırması bu üçünü bir datagrid'de yan yana dizer ve tek bir kuralla
        okur. Üçü eşitse satır susar. İstenen henüz uygulanmamışsa Configured hücresi bunu söyler;
        küme uygulanandan ayrılmışsa Observed hücresinin değeri izle tonunda koyulaşır. Her satırın
        tek bir durumu ve onu gideren tek bir eylemi vardır. Araç çubuğu satırları sayar, alt bant
        üç terimi açıklar. Renk hiçbir zaman yalnız kalmaz: anlamı durumun sözü taşır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Property</b>ad 500; teknik ad alt satırda mono 12 <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Üç katman</b>Desired · Configured · Observed bir kolon grubudur; her birinin solunda
          <code>line-row</code>. Status'un çizgisi grubu kapatır; grup başlık satırı yok
        </p>
        <p class="nf-note">
          <b>Status</b>nokta + söz: In sync (ok, söz <code>text-tertiary</code>), Pending apply
          (<code>accent</code> 500), Drift · since 09:05 (<code>status-watch</code> 500; saat
          kullanıcının diliminde, UTC ipucunda)
        </p>
        <p class="nf-note">
          <b>Vurgu</b>Configured "not applied" <code>accent</code> 500; Observed değeri
          <code>status-watch</code> 600. Ekran okuyucu farkı sözle duyar
        </p>
        <p class="nf-note">
          <b>Eylem</b>28 px neutral Apply / Remediate; sağa yaslı, kenardan 16 px
        </p>
        <p class="nf-note">
          <b>Araç çubuğu</b>özet 13 <code>text-tertiary</code>, sayılar 600 ve durum renginde
          (sıfırken sessiz); neutral History + primary Reconcile now, 8 px
        </p>
        <p class="nf-note">
          <b>Alt bant</b>üç terimin birer satırlık açıklaması, 12.5; terim
          <code>text-primary</code> 500
        </p>
        <p class="nf-note">
          <b>Yoğunluk</b>hücre <code>grid-cell-y</code> 11 / 8 px, yazı <code>type-cell</code> 14 /
          13 px; buton ve özet değişmez
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §13, §9, §12; K-13, K-17</p>
      </div>

      <app-demo
        letter="A"
        heading="Yapılandırma durumu"
        description="DC2.TnD.VG.01 birim grubunun altı özelliği: dördü eşit, bir QoS politikası henüz uygulanmadı, CSV blok önbelleği 09:05'ten beri kaydı. Saatin üzerine gelin ya da Tab ile ulaşın: UTC karşılığı ipucundadır. Düğmeler aşağıya yazar."
      >
        <ng-template>
          <naif-state-compare
            ariaLabel="Configuration state · DC2.TnD.VG.01"
            [properties]="exemplar"
            [reconciledAt]="reconciledAt"
            (apply)="log('Apply', $event.name)"
            (remediate)="log('Remediate', $event.name)"
            (history)="log('History')"
            (reconcile)="log('Reconcile now')"
          />
          <p class="log" aria-live="polite">
            <span class="log__key" lang="tr">Son eylem</span>
            <span class="mono">{{ last() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Karşılaştırma kuralı"
        description="Kural yan yana iki katmanı sorar: desired ile configured, configured ile observed. İkisi birden ayrıysa satır Drift sayılır (iki durumun ağırı, sayaçta tek yer); iki hücre de kendi sözünü söyler ve eylem Apply'dır, çünkü istenen uygulanınca üç katman birlikte eşitlenir — Remediate politikanın çoktan bıraktığı bir değeri geri getirirdi. Eski bir gözlem hiçbir şeye kefil olamaz: satır Unknown olur, yalnız bekleyen bir uygulama yine bilinir."
      >
        <ng-template>
          <naif-datagrid
            class="rule"
            ariaLabel="The comparison rule"
            [columns]="ruleColumns"
            [rows]="rules"
            [rowId]="ruleId"
          >
            <ng-template naifCell="state" let-r>
              <naif-badge [status]="r.state"
                ><span [class.quiet]="r.state === 'success'">{{ r.stateText }}</span></naif-badge
              >
            </ng-template>
            <ng-template naifCell="cell" let-r>
              <span>{{ r.cell }}</span>
              @if (r.sample) {
                <span class="quiet"> · </span>
                <span [class]="'sample sample--' + r.tone">{{ r.sample }}</span>
              }
            </ng-template>
          </naif-datagrid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Uygula, gider, uzlaştır"
        description="Gerçek: Apply bekleyen satırı, Remediate kaymış satırı bir an meşgul gösterir, sonra satır In sync olur; özet ve sayılar onunla değişir, odak bir sonraki satırın eylemine geçer. Reconcile now hepsini birden eşitler ve saati yeniler. Baştan düğmesi ilk hâle döndürür."
      >
        <ng-template>
          <naif-state-compare
            ariaLabel="Configuration state · DC2.TnD.VG.01, live"
            [properties]="live()"
            [reconciledAt]="liveReconciled()"
            [reconciling]="reconciling()"
            (apply)="applyLive($event)"
            (remediate)="remediateLive($event)"
            (history)="liveNote.set('History')"
            (reconcile)="reconcileLive()"
          />
          <div class="actions">
            <button naif-button variant="flat" icon="refresh" (click)="reset()">Start over</button>
            <span class="quiet">{{ liveNote() }}</span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sık yoğunluk"
        description='Aynı karşılaştırma data-naif-density="compact" altında: hücre 8 14, yazı 13 px. 28 px düğmeler, özet ve alt bant değişmez.'
      >
        <ng-template>
          <naif-state-compare
            ariaLabel="Configuration state · DC2.TnD.VG.01, compact"
            dense
            [properties]="exemplar"
            [reconciledAt]="reconciledAt"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Satırın hâlleri"
        description="İmlecin altındaki satır; iki fark birden (Drift, iki hücre de vurgulu, Configured'ın kendi değeri 'now' ile altında, eylem Apply); yetkisiz eylem (ekranda kalır, aria-disabled, gerekçe ipucunda); süren eylem; eski veri (kesik halka, gri değer ve as of — asla In sync değil); süren uzlaştırma. İmleç gereken hâl data-naif-state ile sabitlendi."
      >
        <ng-template>
          <naif-state-compare
            ariaLabel="Configuration state, every state"
            [properties]="states"
            [reconciledAt]="reconciledAt"
            reconciling
            [rowState]="hovered"
          />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStateCompare"
        [rows]="[
          ['naif-state-compare', 'component<V>', '—', 'Datagrid varyantı: üç katman, tek kural'],
          [
            'properties',
            'NaifStateProperty<V>[]',
            '[]',
            'id, name, technical, desired, configured, observed, unit, mono, format, equals, since, stale, asOf, loading, disabled, disabledReason',
          ],
          ['equals', '(a, b) => boolean', 'naifStateEquals', 'Özelliğin kendi equals’ı önce gelir'],
          [
            'ariaLabel / ariaLabelledby',
            'string',
            '—',
            'Tablonun adı; ya da onu adlandıran başlığın kimliği',
          ],
          ['reconciledAt', 'Date | string', '—', 'reconciled 11:40; UTC ipucunda'],
          [
            'reconciling / reconcileDisabled / reconcileDisabledReason',
            'boolean / boolean / string',
            'false / false / —',
            'Reconcile now meşgul / aria-disabled + gerekçe',
          ],
          ['dense', 'boolean', 'false', 'data-naif-density: compact (K-15); yoksa sayfanınki'],
          ['loading / flush', 'boolean', 'false / false', 'Grid’in yükleme çizgisi; çerçevesiz'],
          ['rowState', '(property) => hover', '—', 'Belge için sabit hâl'],
          ['(apply) / (remediate)', 'NaifStateProperty<V>', '—', 'Satırın eylemi'],
          ['(reconcile) / (history)', 'void', '—', 'Araç çubuğunun düğmeleri'],
          [
            'summary',
            'Signal<NaifStateSummary>',
            '—',
            '{ drift, pending, inSync, unknown, total }',
          ],
          [
            'naifStateCompare(layers, equals?)',
            'NaifStateComparison',
            '—',
            '{ state, highlight: { configured, observed }, action }; stale gözlem unknown',
          ],
          [
            'naifStateEquals(a, b)',
            'boolean',
            '—',
            'Boşlar eşit; sayı, söz, boolean katı; tarih anıyla; dizi sırayla; nesne anahtarla',
          ],
          ['naifStateSummary(comparisons)', 'NaifStateSummary', '—', 'Araç çubuğunun sayıları'],
          [
            'provideNaifStateCompareText(text)',
            'Provider',
            'İngilizce',
            'Sözler; columns, summary ve terms anahtar anahtar birleşir',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .quiet {
        color: var(--nf-text-tertiary);
      }
      .mono {
        font: var(--nf-type-mono);
      }
      code {
        font: var(--nf-type-mono);
      }
      .rule {
        max-width: 960px;
      }
      .sample--accent {
        color: var(--nf-accent);
        font-weight: 500;
      }
      .sample--warning {
        color: var(--nf-status-watch);
        font-weight: 600;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        margin-top: 16px;
        font: var(--nf-type-meta);
      }
      .log {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .log__key {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class StateComparisonSection {
  // A · the reference
  protected readonly exemplar = reference();
  protected readonly reconciledAt = at(11, 40);
  protected readonly last = signal('—');

  protected log(action: string, name?: string): void {
    this.last.set(name ? `${action} · ${name}` : action);
  }

  // B · the rule
  protected readonly rules = RULES;
  protected readonly ruleId = (r: Rule) => r.id;
  protected readonly ruleColumns: NaifDatagridColumn<Rule>[] = [
    { key: 'when', label: 'Comparison', strong: true },
    { key: 'state', label: 'State' },
    { key: 'cell', label: 'Highlighted cell' },
    { key: 'action', label: 'Action', value: (r) => r.action },
  ];

  // C · live: apply, remediate, reconcile
  protected readonly live = signal<NaifStateProperty[]>(reference());
  protected readonly liveReconciled = signal<Date>(at(11, 40));
  protected readonly reconciling = signal(false);
  protected readonly liveNote = signal('');
  private timers: ReturnType<typeof setTimeout>[] = [];

  private change(id: unknown, f: (p: NaifStateProperty) => NaifStateProperty): void {
    this.live.update((list) => list.map((p) => (p.id === id ? f(p) : p)));
  }

  /** A job that takes a moment, then lands. */
  private later(ms: number, done: () => void): void {
    this.timers.push(setTimeout(done, ms));
  }

  protected applyLive(p: NaifStateProperty): void {
    this.change(p.id, (x) => ({ ...x, loading: true }));
    this.liveNote.set(`Applying ${p.name}…`);
    this.later(700, () => {
      this.change(p.id, (x) => ({
        ...x,
        loading: false,
        configured: x.desired,
        observed: x.desired,
        since: null,
      }));
      this.liveNote.set(`${p.name} applied`);
    });
  }

  protected remediateLive(p: NaifStateProperty): void {
    this.change(p.id, (x) => ({ ...x, loading: true }));
    this.liveNote.set(`Remediating ${p.name}…`);
    this.later(700, () => {
      this.change(p.id, (x) => ({ ...x, loading: false, observed: x.configured, since: null }));
      this.liveNote.set(`${p.name} remediated`);
    });
  }

  protected reconcileLive(): void {
    this.reconciling.set(true);
    this.liveNote.set('Reconciling…');
    this.later(1200, () => {
      this.live.update((list) =>
        list.map((x) => ({
          ...x,
          loading: false,
          configured: x.desired,
          observed: x.desired,
          since: null,
        })),
      );
      this.liveReconciled.set(new Date());
      this.reconciling.set(false);
      this.liveNote.set('Reconciled');
    });
  }

  protected reset(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.live.set(reference());
    this.liveReconciled.set(at(11, 40));
    this.reconciling.set(false);
    this.liveNote.set('');
  }

  // E · the states of a row
  protected readonly states: NaifStateProperty[] = [
    { id: 'volumes', name: 'Volume count', desired: 4, configured: 4, observed: 4 },
    {
      id: 'qos',
      name: 'Storage QoS policy',
      desired: 'QoS-TnD-Gold',
      configured: 'QoS-TnD-Standard',
      observed: null,
      mono: true,
      format: (v) => (v as string | null) ?? 'None',
      since: at(10, 12),
    },
    {
      id: 'cache',
      name: 'CSV block cache',
      technical: 'BlockCacheSize',
      desired: 2048,
      configured: 2048,
      observed: 512,
      unit: 'MB',
      since: at(9, 5),
      disabled: true,
      disabledReason: 'Requires Storage Operator role',
    },
    {
      id: 'rebalance',
      name: 'Rebalance above',
      desired: 15,
      configured: 10,
      observed: 10,
      unit: 'pts',
      loading: true,
    },
    {
      id: 'alert',
      name: 'Alert on redirected I/O',
      desired: true,
      configured: true,
      observed: true,
      stale: true,
      asOf: at(11, 46),
    },
  ];
  protected readonly hovered = (p: NaifStateProperty) => (p.id === 'volumes' ? 'hover' : null);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const t of this.timers) clearTimeout(t);
    });
  }
}
