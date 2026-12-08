import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NaifBadge,
  NaifBadgeStatus,
  NaifButton,
  NaifCode,
  NaifDesc,
  NaifEmptyState,
  NaifField,
  NaifFilterBar,
  NaifInput,
  NaifList,
  NaifListItem,
  NaifListItemDescription,
  NaifListItemLeading,
  NaifListItemMeta,
  NaifListLink,
  NaifMenuItem,
  NaifPropertyGrid,
  NaifPropertySheet,
  NaifSectionHeader,
  NaifSectionHeaderMeta,
  NaifSegmented,
  NaifSegmentedOption,
  NaifSheet,
  NaifSheetActions,
  NaifSheetFooter,
  NaifSplitButton,
  NaifToastService,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';
import {
  ALERTS,
  AlertSeverity,
  AlertSource,
  ConsoleAlert,
  NOW,
  ago,
  later,
  short,
  when,
} from './alerts.data';

type Severity = AlertSeverity | 'all';
type Source = AlertSource | 'all';
interface Ack {
  by: string;
  at: string;
}

const RANK: Record<AlertSeverity, number> = { critical: 0, watch: 1, info: 2 };
const WORD: Record<AlertSeverity, string> = { critical: 'Critical', watch: 'Watch', info: 'Info' };
const BADGE: Record<AlertSeverity, NaifBadgeStatus> = {
  critical: 'critical',
  watch: 'warning',
  info: 'neutral',
};
const SOURCES: { value: Source; label: string }[] = [
  { value: 'all', label: 'All sources' },
  { value: 'cluster', label: 'Clusters' },
  { value: 'host', label: 'Hosts' },
  { value: 'vm', label: 'VMs' },
  { value: 'storage', label: 'Storage' },
  { value: 'backup', label: 'Backup' },
];
/** What the object is, and which plate of the book shows its kind. */
const KIND: Record<AlertSource, { word: string; plate: string }> = {
  cluster: { word: 'cluster', plate: 'pano' },
  storage: { word: 'volume', plate: 'pano' },
  host: { word: 'host', plate: 'makine' },
  vm: { word: 'VM', plate: 'envanter' },
  backup: { word: 'VM', plate: 'envanter' },
};
/** Worst first; then the latest seen; then the older alert. */
const ORDERED = [...ALERTS].sort(
  (a, b) =>
    RANK[a.severity] - RANK[b.severity] ||
    b.lastSeen.localeCompare(a.lastSeen) ||
    a.id.localeCompare(b.id),
);
/** How long an acknowledgement takes to come back: the button's busy line. */
const ROUND_TRIP = 600;

/**
 * The screen of plate IV (K-81): an operations alert console — a filter bar,
 * the alerts in a sheet, the picked one beside them. Its first state comes
 * in by its models, so a figure can show the filter matching nothing.
 */
@Component({
  selector: 'app-alerts-console',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NaifBadge,
    NaifButton,
    NaifCode,
    NaifDesc,
    NaifEmptyState,
    NaifField,
    NaifFilterBar,
    NaifInput,
    NaifList,
    NaifListItem,
    NaifListItemDescription,
    NaifListItemLeading,
    NaifListItemMeta,
    NaifListLink,
    NaifPropertyGrid,
    NaifPropertySheet,
    NaifSectionHeader,
    NaifSectionHeaderMeta,
    NaifSegmented,
    NaifSheet,
    NaifSheetActions,
    NaifSheetFooter,
    NaifSplitButton,
  ],
  template: `
    <div class="plate">
      <naif-filter-bar
        placeholder="Search alerts"
        [(query)]="query"
        [count]="shown().length"
        [countLabel]="shown().length === 1 ? 'alert' : 'alerts'"
      >
        <naif-segmented ariaLabel="Severity" [options]="severities()" [(value)]="severity" />
        <naif-field class="source" label="Source" labelHidden>
          <select naif-input (change)="source.set($any($event.target).value)">
            @for (s of sources; track s.value) {
              <option [value]="s.value" [selected]="s.value === source()">{{ s.label }}</option>
            }
          </select>
        </naif-field>
      </naif-filter-bar>

      <div class="panes" [class.panes--alone]="!current()">
        <naif-sheet #list title="Alerts" [level]="4" [description]="openWords()">
          <button
            naif-button
            naifSheetActions
            variant="flat"
            size="sm"
            icon="check"
            [attr.aria-label]="'Acknowledge all ' + open().length + ' shown'"
            [loading]="busy() === 'all'"
            [disabled]="!open().length"
            [disabledReason]="
              shown().length ? 'Every alert shown is acknowledged' : 'No alert shown'
            "
            (click)="acknowledgeShown()"
          >
            Acknowledge all
          </button>
          @if (shown().length) {
            <ul naif-list ariaLabel="Alerts">
              @for (a of shown(); track a.id) {
                <li naif-list-item>
                  <naif-badge naifListItemLeading [status]="badge[a.severity]">{{
                    word[a.severity]
                  }}</naif-badge>
                  <button naifListLink [current]="a.id === current()?.id" (click)="pick(a)">
                    {{ a.title }}
                  </button>
                  <span naifListItemDescription
                    ><span class="mono">{{ a.object }}</span>
                    @if (ackOf(a)) {
                      · Acknowledged
                    }
                    @if (silences()[a.id]) {
                      · Silenced
                    }
                  </span>
                  <span naifListItemMeta
                    ><time [attr.datetime]="a.lastSeen">{{ short(a.lastSeen) }}</time></span
                  >
                </li>
              }
            </ul>
          } @else {
            <naif-empty-state
              variant="no-match"
              noun="alerts"
              [query]="query().trim()"
              [filter]="filterWords()"
              (clear)="clear()"
            />
          }
          <naif-sheet-footer>
            <span>Worst first, then the latest seen</span>
            <span
              >As of <time [attr.datetime]="now">{{ when(now) }}</time></span
            >
          </naif-sheet-footer>
        </naif-sheet>

        @if (current(); as a) {
          <div #detail class="detail">
            <naif-section-header [title]="a.title" [level]="4">
              <naif-badge naifSectionHeaderMeta [status]="badge[a.severity]">{{
                word[a.severity]
              }}</naif-badge>
              <p class="what">{{ a.what }}</p>
              <div class="actions">
                <button
                  naif-button
                  variant="primary"
                  icon="check"
                  [loading]="busy() === a.id"
                  [disabled]="!!ackOf(a)"
                  [disabledReason]="ackReason(a)"
                  (click)="acknowledge(a)"
                >
                  Acknowledge
                </button>
                <naif-split-button
                  label="Silence 1 h"
                  icon="bell-off"
                  menuLabel="Silence for longer"
                  [items]="silenceFor"
                  (action)="silence(a, 60)"
                  (select)="silence(a, $any($event.data))"
                />
                <a
                  naif-button
                  variant="flat"
                  icon="external"
                  routerLink="/ornekler"
                  [fragment]="kind[a.source].plate"
                >
                  Open {{ kind[a.source].word }}
                </a>
              </div>
            </naif-section-header>

            <naif-property-grid>
              <naif-property-sheet title="Details" [level]="5">
                <div naifDesc label="Alert" mono copyable copyLabel="Copy alert ID">{{ a.id }}</div>
                <div naifDesc label="Object" mono copyable copyLabel="Copy object name">
                  {{ a.object }}
                </div>
                <div naifDesc label="Where" mono>{{ a.place }}</div>
                <div naifDesc label="Rule" mono>{{ a.rule }}</div>
                <div naifDesc label="First seen">
                  <time [attr.datetime]="a.firstSeen">{{ when(a.firstSeen) }}</time>
                  <span class="quiet"> · {{ ago(a.firstSeen) }}</span>
                </div>
                <div naifDesc label="Last seen">
                  <time [attr.datetime]="a.lastSeen">{{ when(a.lastSeen) }}</time>
                  <span class="quiet"> · {{ ago(a.lastSeen) }}</span>
                </div>
                <div naifDesc label="Fired">
                  <span>{{ a.count }}</span>&ngsp;<span class="quiet">{{
                    a.count === 1 ? 'time' : 'times'
                  }}</span>
                </div>
                <div naifDesc label="Acknowledged">
                  @if (ackOf(a); as k) {
                    By {{ k.by }}
                    <span class="quiet"
                      >· <time [attr.datetime]="k.at">{{ when(k.at) }}</time></span
                    >
                  } @else {
                    Not yet
                  }
                </div>
                @if (silences()[a.id]; as until) {
                  <div naifDesc label="Silenced">
                    Until <time [attr.datetime]="until">{{ when(until) }}</time>
                    <span class="quiet"> · by you</span>
                  </div>
                }
              </naif-property-sheet>
            </naif-property-grid>

            <naif-code [code]="a.evidence" title="Evidence" language="log" wrap />
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    EXAMPLE_STYLES,
    `
      /* The plate measures itself: the detail goes under the list when the
         plate, not the window, is narrow. */
      .plate {
        container-type: inline-size;
      }
      .source {
        width: 152px;
        max-width: 100%;
      }
      .panes {
        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        gap: 24px;
        align-items: start;
      }
      .panes--alone {
        grid-template-columns: minmax(0, 1fr);
      }
      @container (max-width: 760px) {
        .panes {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .detail {
        display: grid;
        gap: 24px;
        min-width: 0;
      }
      .what {
        max-width: 64ch;
        margin: 8px 0 0;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 16px;
      }
      .mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .quiet {
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class AlertsConsole {
  private readonly toasts = inject(NaifToastService);
  private readonly injector = inject(Injector);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  /** The search. */
  readonly query = model('');
  /** The severity shown: one of the three, or all. */
  readonly severity = model<Severity | null>('all');
  /** The source shown. */
  readonly source = model<Source>('all');

  protected readonly now = NOW;
  protected readonly sources = SOURCES;
  protected readonly badge = BADGE;
  protected readonly word = WORD;
  protected readonly kind = KIND;
  protected readonly when = when;
  protected readonly short = short;
  protected readonly ago = ago;
  protected readonly silenceFor: NaifMenuItem[] = [
    { label: 'Silence 4 h', icon: 'bell-off', data: 240 },
    // From 14:32 to 08:00 the next morning.
    { label: 'Silence until 08:00 tomorrow', icon: 'bell-off', data: 17 * 60 + 28 },
  ];

  private readonly picked = signal(ORDERED[0].id);
  private readonly acks = signal<Record<string, Ack>>({});
  protected readonly silences = signal<Record<string, string>>({});
  /** What is waiting for its round trip: an alert's id, or all shown. */
  protected readonly busy = signal<string | null>(null);

  private readonly list = viewChild('list', { read: ElementRef });
  private readonly detail = viewChild<ElementRef<HTMLElement>>('detail');

  /** The alerts the search and the source let through, every severity. */
  private readonly matching = computed(() => {
    const q = this.query().trim().toLowerCase();
    const source = this.source();
    return ORDERED.filter(
      (a) =>
        (source === 'all' || a.source === source) &&
        (!q || [a.id, a.title, a.object, a.place, a.rule].some((s) => s.toLowerCase().includes(q))),
    );
  });

  /** The severity's segments, each saying how many it would show. */
  protected readonly severities = computed((): NaifSegmentedOption<Severity>[] => {
    const all = this.matching();
    const n = (s: AlertSeverity) => all.filter((a) => a.severity === s).length;
    return [
      { value: 'all', label: 'All', count: all.length },
      {
        value: 'critical',
        label: 'Critical',
        count: n('critical'),
        status: n('critical') ? 'critical' : undefined,
      },
      {
        value: 'watch',
        label: 'Watch',
        count: n('watch'),
        status: n('watch') ? 'warning' : undefined,
      },
      { value: 'info', label: 'Info', count: n('info') },
    ];
  });

  protected readonly shown = computed(() => {
    const s = this.severity();
    return this.matching().filter((a) => !s || s === 'all' || a.severity === s);
  });

  /** The picked alert while it is shown; else the first shown. */
  protected readonly current = computed(() => {
    const shown = this.shown();
    return shown.find((a) => a.id === this.picked()) ?? shown[0] ?? null;
  });

  protected readonly open = computed(() => this.shown().filter((a) => !this.ackOf(a)));

  protected readonly openWords = computed(() => {
    if (!this.shown().length) return '';
    const n = this.open().length;
    return n ? `${n} unacknowledged` : 'All acknowledged';
  });

  /** The filters in force, in words: "Critical · Hosts". */
  protected readonly filterWords = computed(() => {
    const s = this.severity();
    const parts = [
      s && s !== 'all' ? WORD[s] : '',
      SOURCES.find((x) => x.value === this.source() && x.value !== 'all')?.label ?? '',
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((t) => clearTimeout(t)));
  }

  protected ackOf(a: ConsoleAlert): Ack | null {
    return this.acks()[a.id] ?? a.acked ?? null;
  }

  protected ackReason(a: ConsoleAlert): string {
    const k = this.ackOf(a);
    return k ? `Acknowledged by ${k.by} at ${when(k.at)}` : '';
  }

  /** Show an alert; where the detail stands under the list, bring it to the eye. */
  protected pick(a: ConsoleAlert): void {
    this.picked.set(a.id);
    afterNextRender(
      () => {
        const list = this.list()?.nativeElement as HTMLElement | undefined;
        const detail = this.detail()?.nativeElement;
        if (!list || !detail) return;
        const top = detail.getBoundingClientRect().top;
        if (top < list.getBoundingClientRect().bottom) return;
        // What stays at the window's top (the bar, where it is sticky) does
        // not cover the detail's heading; the panes' own gap stays above it.
        const doc = detail.ownerDocument;
        const view = doc.defaultView!;
        let cover = 0;
        for (
          let el = doc.elementFromPoint(view.innerWidth / 2, 0);
          el && el !== doc.body;
          el = el.parentElement
        ) {
          if (/sticky|fixed/.test(view.getComputedStyle(el).position)) {
            cover = el.getBoundingClientRect().bottom;
            break;
          }
        }
        view.scrollBy({ top: top - cover - 24 });
      },
      { injector: this.injector },
    );
  }

  protected clear(): void {
    this.query.set('');
    this.severity.set('all');
    this.source.set('all');
  }

  protected acknowledge(a: ConsoleAlert): void {
    this.roundTrip(a.id, () => {
      this.acks.update((k) => ({ ...k, [a.id]: { by: 'you', at: NOW } }));
      this.toasts.show('Alert acknowledged', {
        type: 'success',
        object: a.object,
        description: a.title,
      });
    });
  }

  protected acknowledgeShown(): void {
    const open = this.open();
    if (!open.length) return;
    this.roundTrip('all', () => {
      this.acks.update((k) => {
        const next = { ...k };
        for (const a of open) next[a.id] = { by: 'you', at: NOW };
        return next;
      });
      const n = open.length;
      this.toasts.show(n === 1 ? '1 alert acknowledged' : `${n} alerts acknowledged`, {
        type: 'success',
        description: this.filterWords() ?? 'Every alert shown',
      });
    });
  }

  protected silence(a: ConsoleAlert, minutes: number): void {
    const until = later(minutes);
    this.silences.update((s) => ({ ...s, [a.id]: until }));
    const said = minutes === 60 ? 'for 1 h' : minutes === 240 ? 'for 4 h' : 'until 08:00 tomorrow';
    this.toasts.show(`Alert silenced ${said}`, {
      type: 'success',
      object: a.object,
      description: `Until ${when(until)}`,
    });
  }

  /** The work goes out; the button shows its busy line until it is back. */
  private roundTrip(key: string, done: () => void): void {
    this.busy.set(key);
    const t = setTimeout(() => {
      this.timers.delete(t);
      this.busy.set(null);
      done();
    }, ROUND_TRIP);
    this.timers.add(t);
  }
}

/** Plate IV of the examples (K-81): alerts console, a whole screen from Naif's parts. */
@Component({
  selector: 'app-alerts-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, AlertsConsole],
  template: `
    <section class="component" id="uyarilar" aria-labelledby="uyarilar-h">
      <div class="component__label nf-cetvel">
        <span>Levha IV · <span lang="en">Alerts console</span></span>
      </div>
      <h2 id="uyarilar-h" class="component__title">Uyarı konsolu</h2>
      <p class="component__lead">
        Bir işletim ekibinin uyarı konsolu: üstte süzgeç çubuğu, solda uyarıların listesi, yanında
        seçilenin ayrıntısı. Önem bir segmented'dır ve her bölümü kaç uyarı göstereceğini söyler;
        kaynak bir select, arama bir alandır, sayı sonda durur. Listenin satırı hedeftir: basılan
        uyarı yanda açılır; olguları bir property sheet'te, ne olduğu bir paragrafta, kanıtı bir kod
        kutusundadır. Renk yalnız önemi söyler; uyarı hiçbir zaman toast olmaz, toast yalnız
        kullanıcının kendi işinin sonucunu bildirir: “4 alerts acknowledged”.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Bileşenler</b>naif-filter-bar · naif-segmented, sayaçlı · select[naif-input] ·
          naif-sheet · naif-list, naifListLink current · naif-badge · naif-section-header ·
          naif-property-sheet · naif-code · naif-button · naif-split-button · naif-empty-state ·
          NaifToastService
        </p>
        <p class="nf-note">
          <b>Yerleşim</b>süzgeç çubuğu levhanın genişliğinde; altında iki kolon 7fr · 5fr, 24 px
          ara: 1120 px'lik levhada yaklaşık 640 ve 456 px. Levha 760 px'ten darsa ayrıntı listenin
          altına iner ve basılan uyarı göze getirilir; ayrıntıda 24 px ara, property sheet'in ad
          kolonu 130 px
        </p>
        <p class="nf-note">
          <b>Durumlar</b>gösterilen satır, imleç ve odak; onaylanmış uyarının Acknowledge'ı yerinde,
          gerekçesi tooltip'te; dönüşü beklenen butonun yükleme çizgisi; susturulmuş uyarı; eşleşme
          yok, listenin yerinde; toast yalnız onay ve susturmanın sonucu
        </p>
        <p class="nf-note"><b>Veri</b>on beş uyarı; “şimdi” 4 Aralık 2026, 14:32</p>
        <p class="nf-note"><b>Kaynak</b>K-81; UIStruct alerts senaryosu</p>
      </div>

      <app-demo
        term="Levha"
        letter="IV"
        heading="Uyarı konsolu"
        description="DC2'de bir düğüm düştükten sonraki öğleden sonra: on beş uyarı, dördü kritik. Süzün, arayın, bir uyarıya basın; Acknowledge onu onaylar, sonucu bir toast söyler. Open, nesnenin türünü gösteren levhaya gider."
      >
        <ng-template>
          <app-alerts-console />
        </ng-template>
      </app-demo>

      <app-demo
        letter="A"
        heading="Süzgeç hiçbir şeye uymayınca"
        description="Aynı ekran, kritik uyarılarda “N05” aranırken. Sheet'in bandı ve alt bandı yerinde kalır; satırların yerinde tek satırlık durum bileşeni ne arandığını söyler ve süzgeci temizler. Gösterecek uyarı olmadığı için ayrıntı kolonu çizilmez, liste genişliği alır."
      >
        <ng-template>
          <app-alerts-console query="N05" severity="critical" />
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [SECTION_STYLES],
})
export class AlertsExample {}
