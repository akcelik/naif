import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  NaifBadge,
  NaifBarRanking,
  NaifButton,
  NaifCardGrid,
  NaifDesc,
  NaifDescriptionList,
  NaifGauge,
  NaifLedger,
  NaifList,
  NaifListItem,
  NaifListItemDescription,
  NaifListItemMeta,
  NaifListItemTrailing,
  NaifLiveIndicator,
  NaifMeter,
  NaifObjectCard,
  NaifObjectCardContext,
  NaifObjectCardMeasure,
  NaifPageHeader,
  NaifPageHeaderActions,
  NaifPageHeaderTitleMeta,
  NaifSectionHeader,
  NaifSegmented,
  NaifSheet,
  NaifSheetActions,
  NaifSheetFooter,
  NaifStat,
  NaifStatStrip,
  NaifTimeSeries,
  NaifTooltip,
  type NaifSegmentedOption,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { SECTION_STYLES } from '../../ui/section.css';
import { EXAMPLE_STYLES } from './example.css';
import {
  ACTIVITY,
  ALERTS,
  BUSIEST,
  CAPACITY,
  CLUSTERS,
  EVENTS,
  MEMORY,
  NOW,
  STALE,
  type Severity,
} from './dashboard.data';

type Filter = 'all' | Severity;

/** Plate I of the examples (K-81): dashboard, a whole screen from Naif's parts. */
@Component({
  selector: 'app-dashboard-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    NaifBadge,
    NaifBarRanking,
    NaifButton,
    NaifCardGrid,
    NaifDesc,
    NaifDescriptionList,
    NaifGauge,
    NaifLedger,
    NaifList,
    NaifListItem,
    NaifListItemDescription,
    NaifListItemMeta,
    NaifListItemTrailing,
    NaifLiveIndicator,
    NaifMeter,
    NaifObjectCard,
    NaifObjectCardContext,
    NaifObjectCardMeasure,
    NaifPageHeader,
    NaifPageHeaderActions,
    NaifPageHeaderTitleMeta,
    NaifSectionHeader,
    NaifSegmented,
    NaifSheet,
    NaifSheetActions,
    NaifSheetFooter,
    NaifStat,
    NaifStatStrip,
    NaifTimeSeries,
    NaifTooltip,
  ],
  template: `
    <section class="component" id="pano" aria-labelledby="pano-h">
      <div class="component__label nf-cetvel">
        <span>Levha I · <span lang="en">Dashboard</span></span>
      </div>
      <h2 id="pano-h" class="component__title">Pano</h2>
      <p class="component__lead">
        Bir veri merkezinin öğleden sonrası, tek ekranda: iki yerleşke, dört küme. Saat 14:20'de bir
        ana makine susar; o andan sonra ekranın her parçası aynı olayı kendi diliyle söyler. Şerit
        düşen makineyi ve açık uyarıları sayar, kümenin kartı kırmızı noktayla bozulduğunu, bellek
        ölçeri eşiği geçtiğini gösterir; zaman serisi olayı kırmızı bir çizgiyle işaretler, defter
        devralmaları sırayla yazar. Toplayıcısı susan küme sağlıklı görünmez: gri kalır, son
        okunduğu saati taşır. Renk yalnız sorunun olduğu yerdedir; geri kalanı mürekkeptir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Bileşenler</b>page header · stat strip · live indicator · section header · object card
          · meter · time series · sheet · gauge · description list · bar ranking · segmented · list
          · badge · button · ledger
        </p>
        <p class="nf-note">
          <b>Yerleşim</b>satırlar arası 16 px (<code>object-gap</code>); kartlar 2 kolon, 620 px
          altında 1. Levha 960 px'ten genişken grafik 2fr · kapasite 1fr, sıralama ve uyarılar 1fr ·
          1fr; daha dar olunca tek kolon. Grafikler 480 px'in, defter 980 px'in altında kendi
          bölgelerinde yana kayar; sayfa taşmaz
        </p>
        <p class="nf-note">
          <b>Durumlar</b>sağlıklı, bozulmuş, eşiği aşan ölçer; eski veri (kesik halka, gri değer,
          “as of 16:05”); süren ve düşen iş; onaylanan uyarının butonu gerekçesiyle kilitli
        </p>
        <p class="nf-note">
          <b>Etkileşim</b>uyarılar önem derecesine göre süzülür ve onaylanır; grafik ve sıralama
          klavyeyle okunur
        </p>
        <p class="nf-note"><b>Kaynak</b>K-81; UIStruct dashboard senaryosu</p>
      </div>

      <app-demo
        term="Levha"
        letter="I"
        heading="Veri merkezine genel bakış"
        description="2 Aralık 2026, 16:40. HV-DC2-N03 14:20'den beri yanıt vermiyor; VM'leri öbür düğümlere geçti, DC2.Prd.CL.01'in belleği eşiği aştı. DC1.TnD.CL.01'in toplayıcısı 16:05'ten beri susuyor: kartı gri, kapasite toplamına ve grafiğe katılmıyor. Uyarıları süzün, birini onaylayın; grafiğin ve sıralamanın üzerinde gezinin."
      >
        <ng-template>
          <div class="plate pano">
            <naif-page-header
              kind="datacenter"
              context="DC1 · DC2"
              title="Overview"
              description="Four clusters in two sites, production and test."
              [level]="4"
            >
              <naif-badge naifPageHeaderTitleMeta status="critical">1 cluster degraded</naif-badge>
              <naif-live-indicator naifPageHeaderActions state="live" [interval]="30000" />
              <naif-stat-strip aria-label="Datacenter summary">
                <div
                  naif-stat
                  label="Clusters"
                  [value]="clusters.length"
                  description="2 sites"
                ></div>
                <div naif-stat label="Hosts" [value]="hosts" description="HV-DC2-N03 down"></div>
                <div
                  naif-stat
                  label="Virtual machines"
                  [value]="vms"
                  description="529 running"
                ></div>
                <div
                  naif-stat
                  label="Open alerts"
                  [value]="alerts.length"
                  status="critical"
                  [statusLabel]="critical + ' critical'"
                  [description]="
                    critical + ' critical · ' + (alerts.length - critical) + ' warning'
                  "
                ></div>
                <div
                  naif-stat
                  label="N+1 held"
                  value="3 of 4"
                  status="warning"
                  statusLabel="At risk"
                  description="DC2.Prd.CL.01 cannot lose a host"
                ></div>
                <div
                  naif-stat
                  label="Tasks"
                  [value]="1"
                  description="running · 2 failed today"
                ></div>
              </naif-stat-strip>
            </naif-page-header>

            <div class="pano__block">
              <naif-section-header title="Clusters" [level]="5" />
              <naif-card-grid [columns]="2">
                @for (c of clusters; track c.name) {
                  <naif-object-card
                    kind="cluster"
                    [name]="c.name"
                    [context]="c.site"
                    [status]="c.status"
                    [statusText]="c.statusText"
                    [stale]="!!c.stale"
                    [asOf]="c.stale ? stale : null"
                    href="#pano"
                    (opened)="stay($event)"
                  >
                    <div
                      naif-object-card-measure
                      label="Hosts"
                      [value]="c.up ?? c.hosts"
                      [unit]="c.up === undefined ? '' : '/ ' + c.hosts"
                      [status]="c.up === undefined ? 'neutral' : 'critical'"
                      [statusLabel]="c.up === undefined ? '' : c.up + ' of ' + c.hosts + ' up'"
                    ></div>
                    <div naif-object-card-measure label="VMs" [value]="c.vms"></div>
                    <div
                      naif-object-card-measure
                      label="Storage"
                      [value]="c.storage"
                      unit="%"
                    ></div>
                    <div naifObjectCardContext class="pano__meters">
                      <naif-meter label="CPU" [value]="c.cpu" [threshold]="70" />
                      <naif-meter label="Memory" [value]="c.memory" [threshold]="70" />
                      @if (c.note) {
                        <p class="pano__note">{{ c.note }}</p>
                      }
                    </div>
                  </naif-object-card>
                }
              </naif-card-grid>
            </div>

            <div class="pano__row pano__row--wide">
              <div
                class="figure-scroll"
                role="region"
                tabindex="0"
                aria-label="Memory by cluster, scrolls sideways when narrow"
              >
                <naif-time-series
                  class="pano__chart"
                  title="Memory by cluster"
                  context="3 of 4 reporting"
                  [level]="5"
                  [ranges]="['24h']"
                  [height]="248"
                  [series]="memory"
                  [guardrail]="70"
                  [events]="events"
                  [now]="now"
                  [interval]="fiveMinutes"
                />
              </div>
              <naif-sheet title="Capacity" context="now" [level]="5">
                <div class="pano__gauges">
                  <naif-gauge
                    label="CPU"
                    [value]="capacity.cpu.share"
                    [thresholds]="limits"
                    [size]="96"
                  />
                  <naif-gauge
                    label="Memory"
                    [value]="capacity.memory.share"
                    [thresholds]="limits"
                    [size]="96"
                  />
                  <naif-gauge
                    label="Storage"
                    [value]="capacity.storage.share"
                    [thresholds]="limits"
                    [size]="96"
                  />
                </div>
                <naif-description-list>
                  <div naifDesc label="Cores">{{ count(capacity.cpu.whole) }}</div>
                  <div naifDesc label="Memory">
                    <span>{{ tb(capacity.memory.used) }}</span><span class="pano__unit">
                      TB of {{ tb(capacity.memory.whole) }} TB</span
                    >
                  </div>
                  <div naifDesc label="Storage">
                    <span>{{ tb(capacity.storage.used) }}</span><span class="pano__unit">
                      TB of {{ tb(capacity.storage.whole) }} TB</span
                    >
                  </div>
                </naif-description-list>
                <naif-sheet-footer>
                  <span
                    >Without DC1.TnD.CL.01, last read
                    <time [attr.datetime]="iso(stale)" [naifTooltip]="iso(stale)">{{
                      clock(stale)
                    }}</time></span
                  >
                </naif-sheet-footer>
              </naif-sheet>
            </div>

            <div class="pano__row">
              <div
                class="figure-scroll"
                role="region"
                tabindex="0"
                aria-label="Busiest VMs, scrolls sideways when narrow"
              >
                <naif-bar-ranking
                  class="pano__chart"
                  title="Busiest VMs"
                  context="CPU"
                  noun="virtual machines"
                  [level]="5"
                  [items]="busiest"
                  [limit]="80"
                />
              </div>
              <naif-sheet title="Active alerts" [level]="5" [description]="acknowledgedWords()">
                <naif-segmented
                  naifSheetActions
                  size="sm"
                  ariaLabel="Filter alerts by severity"
                  [options]="filters"
                  [(value)]="filter"
                />
                <ul naif-list aria-label="Active alerts">
                  @for (a of shown(); track a.id) {
                    <li naif-list-item [status]="a.severity">
                      {{ a.what }}
                      <span naifListItemDescription mono>{{ a.object }}</span>
                      <span naifListItemMeta
                        ><span [class]="'pano__severity pano__severity--' + a.severity">{{
                          a.severity === 'critical' ? 'Critical' : 'Warning'
                        }}</span>
                        · since
                        <time [attr.datetime]="iso(a.since)" [naifTooltip]="iso(a.since)">{{
                          clock(a.since)
                        }}</time></span
                      >
                      <button
                        naif-button
                        size="sm"
                        naifListItemTrailing
                        [disabled]="acknowledged().has(a.id)"
                        [disabledReason]="acknowledged().has(a.id) ? 'Acknowledged by you' : ''"
                        (click)="acknowledge(a.id)"
                      >
                        Acknowledge
                      </button>
                    </li>
                  }
                </ul>
                <naif-sheet-footer
                  ><span
                    >{{ shown().length }} of {{ alerts.length }} alerts</span
                  ></naif-sheet-footer
                >
              </naif-sheet>
            </div>

            <naif-sheet title="Recent activity" [level]="5">
              <naif-ledger flush ariaLabel="Recent activity" [entries]="activity" [now]="now" />
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>
    </section>
  `,
  styles: [
    SECTION_STYLES,
    EXAMPLE_STYLES,
    `
      .pano {
        container: pano / inline-size;
      }
      .pano__block {
        min-width: 0;
      }
      .pano__row {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: var(--nf-object-gap);
        align-items: stretch;
        min-width: 0;
      }
      @container pano (min-width: 960px) {
        .pano__row {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .pano__row--wide {
          grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
        }
      }
      .pano__meters {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pano__note {
        margin: 0;
        font: var(--nf-type-meta);
        color: var(--nf-status-critical);
      }
      .pano__gauges {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-around;
        gap: 16px;
        padding: 16px;
      }
      /* A chart keeps room to be read; a narrower page scrolls it in its region. */
      .pano__chart {
        display: block;
        min-width: 480px;
      }
      /* The alert's state in words beside its dot, as a badge says it past a threshold. */
      .pano__severity {
        font-weight: 500;
      }
      .pano__severity--critical {
        color: var(--nf-status-critical);
      }
      .pano__severity--warning {
        color: var(--nf-status-watch);
      }
      .pano__unit {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class DashboardExample {
  private readonly locale = inject(LOCALE_ID);
  private readonly clockFormat = new Intl.DateTimeFormat(this.locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  private readonly counts = new Intl.NumberFormat(this.locale);
  private readonly tenths = new Intl.NumberFormat(this.locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  protected readonly now = NOW;
  protected readonly stale = STALE;
  protected readonly fiveMinutes = 5 * 60_000;
  protected readonly clusters = CLUSTERS;
  protected readonly hosts = CLUSTERS.reduce((n, c) => n + c.hosts, 0);
  protected readonly vms = CLUSTERS.reduce((n, c) => n + c.vms, 0);
  protected readonly memory = MEMORY;
  protected readonly events = EVENTS;
  protected readonly capacity = CAPACITY;
  protected readonly limits = { warning: 70, critical: 90 };
  protected readonly busiest = BUSIEST;
  protected readonly activity = ACTIVITY;
  protected readonly alerts = ALERTS;
  protected readonly critical = ALERTS.filter((a) => a.severity === 'critical').length;

  protected readonly filter = signal<Filter | null>('all');
  protected readonly filters: NaifSegmentedOption<Filter>[] = [
    { value: 'all', label: 'All', count: ALERTS.length },
    { value: 'critical', label: 'Critical', count: this.critical, countStatus: 'critical' },
    {
      value: 'warning',
      label: 'Warning',
      count: ALERTS.length - this.critical,
      countStatus: 'warning',
    },
  ];
  protected readonly shown = computed(() => {
    const f = this.filter();
    return f && f !== 'all' ? this.alerts.filter((a) => a.severity === f) : this.alerts;
  });

  protected readonly acknowledged = signal<ReadonlySet<string>>(new Set());
  protected readonly acknowledgedWords = computed(() => {
    const n = this.acknowledged().size;
    return n ? `${n} acknowledged` : '';
  });

  protected acknowledge(id: string): void {
    if (this.acknowledged().has(id)) return;
    this.acknowledged.update((s) => new Set(s).add(id));
  }

  /** A local time, as the reader's clock says it: "14:20". */
  protected clock(d: Date): string {
    return this.clockFormat.format(d);
  }
  /** The same moment in UTC, ISO 8601, for `datetime` and the tooltip (§9). */
  protected iso(d: Date): string {
    return d.toISOString().slice(0, 16) + 'Z';
  }
  protected count(n: number): string {
    return this.counts.format(n);
  }
  protected tb(n: number): string {
    return this.tenths.format(n);
  }

  /** The cards' links stay on this page. */
  protected stay(event: MouseEvent): void {
    event.preventDefault();
  }
}
