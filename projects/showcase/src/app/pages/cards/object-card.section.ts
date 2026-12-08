import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifObjectCard,
  NaifObjectCardActions,
  NaifObjectCardContext,
  NaifCardGrid,
  NaifObjectCardMeasure,
  NaifMeter,
  NaifStatus,
  NaifStatusExtra,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Memory of a cluster over 24 h, in the sparkline's 240 × 40 box (spec §9). */
const MEMORY = [
  18, 18.4, 18.8, 18.8, 18, 16.8, 15.2, 13.6, 12.4, 11.6, 11, 10.8, 11.2, 11.6, 11.2, 10.6, 10.4,
  10.8, 11, 10.6, 10.4, 10.6, 10.8, 10.4, 10.4,
];
/** The 70% guardrail, as a y in the box. */
const GUARDRAIL = 12;

/**
 * The line in two inks (spec §20): the part over the guardrail is drawn
 * again in the warning colour, cut where it crosses.
 */
function spark(ys: number[], limit: number): { all: string; over: string[] } {
  const step = 240 / (ys.length - 1);
  const pts = ys.map((y, i) => [i * step, y] as const);
  const over: string[] = [];
  let run: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const prev = pts[i - 1];
    if (prev && prev[1] > limit !== y > limit) {
      const t = (prev[1] - limit) / (prev[1] - y);
      const cx = prev[0] + t * (x - prev[0]);
      run.push(`${cx.toFixed(1)},${limit}`);
      if (y > limit) {
        over.push(run.join(' '));
        run = [];
      }
    }
    if (y <= limit) run.push(`${x.toFixed(1)},${y}`);
  }
  if (run.length > 1) over.push(run.join(' '));
  return { all: pts.map(([x, y]) => `${x.toFixed(1)},${y}`).join(' '), over };
}

interface StateCard {
  key: string;
  label: string;
  name: string;
  context: string;
  status: NaifStatus | NaifStatusExtra;
  statusText: string;
  line: string;
  force: string | null;
  selected: boolean;
  stale: boolean;
}

interface Compact {
  name: string;
  status: NaifStatus | NaifStatusExtra;
  statusText: string;
  summary: string;
  cpu: number;
  mem: number;
  memStatus: 'neutral' | 'warning';
}

/** §11's object card: another object, introduced the way every object is. */
@Component({
  selector: 'app-object-card-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifObjectCard,
    NaifObjectCardMeasure,
    NaifObjectCardContext,
    NaifObjectCardActions,
    NaifCardGrid,
    NaifMeter,
  ],
  template: `
    <section class="component" id="object-card" aria-labelledby="object-card-h">
      <div class="component__label nf-cetvel" lang="en">§11 · Object card</div>
      <h2 id="object-card-h" class="component__title">Nesne kartı</h2>
      <p class="component__lead">
        Kart başka bir nesneyi temsil eder ve onu her nesne gibi aynı sırayla tanıtır: kimlik,
        ölçüler, bağlam, eylemler. Kartları birbirinden ayıran süs değildir; sabit düzen, her kartı
        zeminden kaldıran gölge ve aralarındaki on altı piksellik havadır, ortak kenar hiç yoktur;
        etraflarına çizgi çekilmez. Hâl kartın kenarında taşınır: imleç gölgeyi derinleştirir, seçim
        bir mürekkep çizgisi çeker, klavye yumuşak bir hâle bırakır; içerik yerinden oynamaz.
        Sorunlu nesnenin kenarı değişmez; onu durum noktası ve ölçünün rengi söyler. İçinde buton
        yoksa kartın tamamı bir bağlantıdır; eylemi varsa kart bir article olur ve yalnız adı
        bağlantıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kimlik</b>glif kutusu 28, ikon 15; LABEL TÜR · BAĞLAM; ad 15/600, host adı mono 15/500;
          sağda durum 12.5. İç boşluk 16 18 14, aralık 12
        </p>
        <p class="nf-note">
          <b>Ayırıcı</b><code>line-divider</code>, kenardan 18 px içeride
          (<code>divider-inset</code>)
        </p>
        <p class="nf-note">
          <b>Ölçüler</b>3 kolon; LABEL <code>text-tertiary</code>, değer 18/600, birim 12
          <code>text-tertiary</code>; 2. ve 3. kolonda iç ayırıcı, sol boşluk 14. İç boşluk 12 18
        </p>
        <p class="nf-note">
          <b>Bağlam · eylemler</b>bağlam 14 18 0, kalan yüksekliği alır; eylemler 16 18, aralık 8 —
          yan yana kartlarda aynı hizada
        </p>
        <p class="nf-note">
          <b>Yüzey</b><code>surface-sheet</code>, çizgisiz; zeminden <code>sheet-shadow</code> ile
          kalkar (K-80)
        </p>
        <p class="nf-note">
          <b>Hâller</b>hover <code>sheet-shadow-hover</code> + ad altı çizgisi (4 px); seçili
          <code>text-primary</code> çift çizgi, ikincisi 3 px dışarıda; odak
          <code>focus-halo</code> (K-14)
        </p>
        <p class="nf-note">
          <b>Kompakt</b>tek satır, iç boşluk 14 16, aralık 14; ölçü LABEL 10.5 + 14/600. Izgara 3
          kolon, aralık 16 (<code>object-gap</code>); 1100 px altında 2, 620 altında 1
        </p>
        <p class="nf-note">
          <b>Yoğunluk</b>kart ölçüleri yoğunlukla değişmez; sık bir liste kompakt varyanttır
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §2, §9, §11, §20; K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="Kimlik · ölçüler · bağlam · eylemler"
        description="Dört tür, dört bağlam: cluster'da bellek çizgisi (eşiği aşan parça izle renginde), host'ta iki meter, VM'de ilişkiler, CSV'de doluluk ve yol. Eylemli kart bir article'dır, yalnız adı bağlantıdır; bağlam kalan yüksekliği aldığı için eylemler aynı hizada durur. Grafikler Faz 5b'de gelecek; çizgi burada sayfanın kendi SVG'sidir."
      >
        <ng-template>
          <naif-card-grid [columns]="4">
            <naif-object-card
              kind="cluster"
              name="DC2.Prd.CL.01"
              context="DC2"
              status="warning"
              statusText="Watch"
              href="#object-card"
              (opened)="stay($event)"
            >
              <div naif-object-card-measure label="Hosts" [value]="8"></div>
              <div naif-object-card-measure label="VMs" [value]="231"></div>
              <div
                naif-object-card-measure
                label="Memory"
                [value]="74"
                unit="%"
                status="warning"
              ></div>
              <div naifObjectCardContext>
                <svg
                  class="spark"
                  viewBox="0 0 240 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <line
                    class="spark__limit"
                    x1="0"
                    x2="240"
                    [attr.y1]="guardrail"
                    [attr.y2]="guardrail"
                    vector-effect="non-scaling-stroke"
                  />
                  <polyline
                    class="spark__line"
                    [attr.points]="line.all"
                    vector-effect="non-scaling-stroke"
                  />
                  @for (run of line.over; track $index) {
                    <polyline
                      class="spark__over"
                      [attr.points]="run"
                      vector-effect="non-scaling-stroke"
                    />
                  }
                </svg>
                <p class="spark__caption">
                  <span>Memory · 24 h</span><span>above 70% since 08:10</span>
                </p>
              </div>
              <div naifObjectCardActions>
                <button naif-button>Review plan</button>
                <a naif-button variant="flat" href="#object-card">Open</a>
              </div>
            </naif-object-card>

            <naif-object-card
              kind="host"
              name="HV-DC2-N03"
              context="DC2.TnD.CL.01"
              status="success"
              statusText="Up"
              href="#object-card"
              (opened)="stay($event)"
            >
              <div naif-object-card-measure label="VMs" [value]="31"></div>
              <div naif-object-card-measure label="Cores" [value]="64"></div>
              <div naif-object-card-measure label="RAM" value="1.0" unit="TB"></div>
              <div naifObjectCardContext class="meters">
                <naif-meter label="CPU" [value]="48" [threshold]="70" />
                <naif-meter label="Memory" [value]="66" [threshold]="70" />
              </div>
              <div naifObjectCardActions>
                <a naif-button href="#object-card">Open host</a>
                <button naif-button variant="flat">Drain roles</button>
              </div>
            </naif-object-card>

            <naif-object-card
              kind="vm"
              name="SQL-PRD-01"
              status="success"
              statusText="Running"
              href="#object-card"
              (opened)="stay($event)"
            >
              <div naif-object-card-measure label="vCPU" [value]="16"></div>
              <div naif-object-card-measure label="Memory" value="128" unit="GB"></div>
              <div
                naif-object-card-measure
                label="CPU"
                [value]="71"
                unit="%"
                status="warning"
              ></div>
              <dl naifObjectCardContext class="relations">
                <div>
                  <dt>Host</dt>
                  <dd><a class="mono" href="#object-card">HV-DC2-N03</a></dd>
                </div>
                <div>
                  <dt>Storage</dt>
                  <dd>
                    <a class="mono" href="#object-card">L001</a>
                    <span class="quiet"> · 1.41 <span>TB</span></span>
                  </dd>
                </div>
                <div>
                  <dt>Guest</dt>
                  <dd>Windows Server 2022</dd>
                </div>
              </dl>
              <div naifObjectCardActions>
                <button naif-button>Console</button>
                <button naif-button variant="flat">Live migrate</button>
              </div>
            </naif-object-card>

            <naif-object-card
              kind="csv"
              name="DC2.CSV.Prd.Int.T01.L001"
              context="Volume1"
              status="success"
              statusText="Online"
              href="#object-card"
              (opened)="stay($event)"
            >
              <div naif-object-card-measure label="Used" value="147" unit="GB"></div>
              <div naif-object-card-measure label="Free" value="5.86" unit="TB"></div>
              <div naif-object-card-measure label="VMs" [value]="14"></div>
              <div naifObjectCardContext class="volume">
                <naif-meter label="Used · limit 80%" [value]="2.4" [threshold]="80" />
                <p class="mono quiet path">C:\\ClusterStorage\\Volume1 · owner N03</p>
              </div>
              <div naifObjectCardActions>
                <a naif-button href="#object-card">Open volume</a>
                <button naif-button variant="flat">Move owner</button>
              </div>
            </naif-object-card>
          </naif-card-grid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="Dinlenen, imlecin altındaki, seçili, klavyenin odakladığı, sorunlu ve eski veriyle çizilen kart. Hâl kartın kenarındadır; hiçbir hâlde içerik yerinden oynamaz. Sorunlu nesnenin kenarı aynı kalır: noktası ve rengi söyler. Eski veri asla sağlıklı görünmez: kesik halka, gri değer, as of saati; bağlamdaki meter de grileşir, eşiği aşsa da amber olmaz. Hover ve odak burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <naif-card-grid class="states">
            @for (s of states; track s.key) {
              <div class="state">
                <naif-object-card
                  [kind]="'cluster'"
                  [name]="s.name"
                  [context]="s.context"
                  [status]="s.status"
                  [statusText]="s.statusText"
                  [selected]="s.selected"
                  [stale]="s.stale"
                  [asOf]="s.stale ? asOf : null"
                  href="#object-card"
                  [attr.data-naif-state]="s.force"
                  (opened)="stay($event)"
                >
                  @if (s.stale) {
                    <div naifObjectCardContext class="meters">
                      <p class="line">{{ s.line }}</p>
                      <naif-meter label="CPU at last poll" [value]="82" [threshold]="70" />
                    </div>
                  } @else {
                    <p naifObjectCardContext class="line">{{ s.line }}</p>
                  }
                </naif-object-card>
                <p class="nf-label state__name" lang="tr">{{ s.label }}</p>
              </div>
            }
          </naif-card-grid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Kompakt kartlar, ızgarada"
        description="Çok nesnenin yan yana durduğu liste: tek satır, sağda iki küçük ölçü. Normal durum susar — yalnız nokta ve sayılar; izlenen ve bozulan nesne sözünü önce söyler, renginde. Nesneler arasında 16 px hava vardır, hiçbiri bir kenarı paylaşmaz."
      >
        <ng-template>
          <p class="grid-head">
            Clusters <span class="mono quiet">{{ compact.length }}</span>
          </p>
          <naif-card-grid>
            @for (c of compact; track c.name) {
              <naif-object-card
                variant="compact"
                kind="cluster"
                [name]="c.name"
                [status]="c.status"
                [statusText]="c.statusText"
                [summary]="c.summary"
                href="#object-card"
                (opened)="stay($event)"
              >
                <div naif-object-card-measure label="CPU" [value]="c.cpu" unit="%"></div>
                <div
                  naif-object-card-measure
                  label="Mem"
                  [value]="c.mem"
                  unit="%"
                  [status]="c.memStatus"
                ></div>
              </naif-object-card>
            }
          </naif-card-grid>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifObjectCard"
        [rows]="[
          [
            'naif-object-card',
            'component',
            '—',
            'Kimlik, ölçüler, bağlam, eylemler; çizgisiz, sheet-shadow',
          ],
          [
            'kind',
            'cluster | host | vm | csv | vg | datacenter | vswitch',
            '—',
            'Glifi ve LABEL’ın ilk sözünü verir',
          ],
          ['name / context', 'string', '—', 'LABEL = TÜR · context; host adı mono'],
          [
            'status / statusText',
            'NaifStatus | NaifStatusExtra / string',
            'success / —',
            'Sağda nokta + söz',
          ],
          ['href', 'string', '—', 'Eylem yoksa tüm kart bağlantı; varsa yalnız ad'],
          ['selected', 'boolean', 'false', 'Çift çizgi; aria-current'],
          ['variant', 'default | compact', 'default', 'Kompakt: tek satır, iki küçük ölçü'],
          ['summary', 'string', '—', 'Kompaktın ikinci satırı: 8 hosts · 214 VMs'],
          [
            'stale / asOf',
            'boolean / Date | string',
            'false',
            'Kesik halka, gri değer, as of saati',
          ],
          ['mono', 'boolean', 'host', 'Adı mono yazar'],
          ['icon', 'ikon adı', '—', 'Türün glifi yerine'],
          ['(opened)', 'MouseEvent', '—', 'Bağlantı izlendi; preventDefault() ile router'],
          [
            'div[naif-object-card-measure]',
            'component',
            '—',
            'label, value (number | string), unit, status, statusLabel',
          ],
          ['[naifObjectCardContext]', 'directive', '—', 'Bağlam bölgesi; kalan yüksekliği alır'],
          [
            '[naifObjectCardActions]',
            'directive',
            '—',
            'Bir neutral + bir flat; kartı article yapar',
          ],
          [
            'naif-card-grid',
            'component',
            '—',
            'columns (3); aralık object-gap; ≤1100 px 2, ≤620 px 1',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .spark {
        display: block;
        width: 100%;
        height: 40px;
        overflow: visible;
      }
      .spark__limit {
        stroke: var(--nf-line-dashed);
        stroke-width: 1;
        stroke-dasharray: 2 3;
      }
      .spark__line,
      .spark__over {
        fill: none;
        stroke-width: 1.25;
      }
      .spark__line {
        stroke: var(--nf-text-primary);
      }
      .spark__over {
        stroke: var(--nf-status-watch);
      }
      .spark__caption {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        margin: 6px 0 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .meters {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .relations {
        margin: 0;
        padding-top: 6px;
        font: var(--nf-type-control);
        font-weight: 400;
      }
      .relations div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 6px 0;
      }
      .relations dt {
        color: var(--nf-text-tertiary);
      }
      .relations dd {
        margin: 0;
        text-align: right;
      }
      .relations a {
        color: var(--nf-accent);
        text-decoration: none;
      }
      .mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .quiet {
        color: var(--nf-text-tertiary);
      }
      .volume {
        padding-top: 18px;
      }
      .path {
        margin: 10px 0 0;
        font: var(--nf-type-mono);
        overflow-wrap: anywhere;
      }
      .line {
        margin: -3px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .state__name {
        margin-top: 12px;
      }
      .grid-head {
        margin: 0 0 18px;
        font: var(--nf-type-heading);
      }
      .grid-head .mono {
        margin-left: 6px;
        font-weight: 400;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ObjectCardSection {
  protected readonly guardrail = GUARDRAIL;
  protected readonly line = spark(MEMORY, GUARDRAIL);
  /** The time the stale card was last heard from: twenty minutes ago. */
  protected readonly asOf = new Date(Date.now() - 20 * 60_000);

  protected readonly states: StateCard[] = [
    {
      key: 'rest',
      label: 'Dinlenme',
      name: 'DC1.Prd.CL.01',
      context: 'DC1',
      status: 'success',
      statusText: 'Healthy',
      line: '8 hosts · 214 VMs · CPU 41%',
      force: null,
      selected: false,
      stale: false,
    },
    {
      key: 'hover',
      label: 'Hover · ad altı çizili',
      name: 'DC1.Prd.CL.02',
      context: 'DC1',
      status: 'success',
      statusText: 'Healthy',
      line: '8 hosts · 197 VMs · CPU 36%',
      force: 'hover',
      selected: false,
      stale: false,
    },
    {
      key: 'selected',
      label: 'Seçili · çift çizgi',
      name: 'DC2.Prd.CL.02',
      context: 'DC2',
      status: 'success',
      statusText: 'Healthy',
      line: '8 hosts · 205 VMs · CPU 44%',
      force: null,
      selected: true,
      stale: false,
    },
    {
      key: 'focus',
      label: 'Klavye odağı · hâle',
      name: 'DC1.TnD.CL.01',
      context: 'DC1',
      status: 'success',
      statusText: 'Healthy',
      line: '6 hosts · 162 VMs · CPU 22%',
      force: 'focus',
      selected: false,
      stale: false,
    },
    {
      key: 'trouble',
      label: 'Sorunlu · kenar aynı',
      name: 'DC2.TnD.CL.01',
      context: 'DC2',
      status: 'critical',
      statusText: 'Degraded',
      line: '7 of 8 hosts · N+1 lost',
      force: null,
      selected: false,
      stale: false,
    },
    {
      key: 'stale',
      label: 'Eski veri · kesik halka',
      name: 'DC3.Prd.CL.01',
      context: 'DC3',
      status: 'unknown',
      statusText: 'Unknown',
      line: '8 hosts · 188 VMs · CPU —',
      force: null,
      selected: false,
      stale: true,
    },
  ];

  protected readonly compact: Compact[] = [
    {
      name: 'DC1.Prd.CL.01',
      status: 'success',
      statusText: 'Healthy',
      summary: '8 hosts · 214 VMs',
      cpu: 41,
      mem: 63,
      memStatus: 'neutral',
    },
    {
      name: 'DC1.Prd.CL.02',
      status: 'success',
      statusText: 'Healthy',
      summary: '8 hosts · 197 VMs',
      cpu: 36,
      mem: 59,
      memStatus: 'neutral',
    },
    {
      name: 'DC1.TnD.CL.01',
      status: 'success',
      statusText: 'Healthy',
      summary: '6 hosts · 162 VMs',
      cpu: 22,
      mem: 48,
      memStatus: 'neutral',
    },
    {
      name: 'DC2.Prd.CL.01',
      status: 'warning',
      statusText: 'Watch',
      summary: '231 VMs',
      cpu: 52,
      mem: 74,
      memStatus: 'warning',
    },
    {
      name: 'DC2.Prd.CL.02',
      status: 'success',
      statusText: 'Healthy',
      summary: '8 hosts · 205 VMs',
      cpu: 44,
      mem: 62,
      memStatus: 'neutral',
    },
    {
      name: 'DC2.TnD.CL.01',
      status: 'critical',
      statusText: 'Degraded',
      summary: '7 of 8 hosts',
      cpu: 61,
      mem: 68,
      memStatus: 'neutral',
    },
  ];

  /** The figures' links stay on this page. */
  protected stay(event: MouseEvent): void {
    event.preventDefault();
  }
}
