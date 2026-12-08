import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifFlow, NaifFlowEdge, NaifFlowNode, NaifFlowNodeTemplate } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-56: what goes where — a replication, a pipeline, a fan-out of paths. */
@Component({
  selector: 'app-flow-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifFlow, NaifFlowNodeTemplate],
  template: `
    <section class="component" id="flow" aria-labelledby="flow-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Flow</div>
      <h2 id="flow-h" class="component__title">Akış</h2>
      <p class="component__lead">
        Neyin nereye gittiği. Zincir iki ucu ya da bir sırayı bağlar: bir kopyalama, bir eşitleme,
        bir iş hattı. Bağlantı meter'ın 2 px çizgisidir ve okuyla yönü söyler; canlıysa üstünde
        yükleme çizgisinin vuruşu yürür, azaltılmış harekette durur. Yelpaze kutuları sütunlara
        dizer ve aralarındaki yolları çizer: her yol kendi şeridinde, köşeleri dik, hiçbir kutunun
        üstünden geçmez. Yol üstündeki söz bir etiket plakasıdır. Gezinilebilir bir yelpaze tek bir
        sekme durağıdır; bir kutu seçilince onun yolları kalır, öbürleri geri çekilir, sözler asla.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b>çizgisiz, <code>sheet-shadow</code> (K-80), <code>surface-sheet</code>, köşe 0;
          durum 6 px nokta
        </p>
        <p class="nf-note">
          <b>Zincir</b>2 px mürekkep, ok <code>chevron</code> kalınlığında; canlı: iz
          <code>line-divider</code>, vuruş yükleme çizgisi gibi 1.2 s
        </p>
        <p class="nf-note">
          <b>Yol</b>1 px <code>line-control</code>, dik köşe; kesik 4 3, trafik 5 4; seçili yolda 2
          px
        </p>
        <p class="nf-note">
          <b>Söz</b><code>fill-plate</code> plakası 12 <code>text-secondary</code>; kritikte
          <code>fill-critical-quiet</code>
        </p>
        <p class="nf-note">
          <b>Seçili</b><code>surface-selected</code> + <code>line-selected</code>; komşular
          <code>sheet-shadow-hover</code>
        </p>
        <p class="nf-note">
          <b>Dar</b>480 px altında sütunlar alt alta, yollar gider; her kutu nereye gittiğini söyler
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct flow; K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Zincir: kopyalama ve iş hattı"
        description="İki düğüm arasında canlı bir kopyalama; altında üç adımlı bir yedekleme hattı, ilerlemiyor; en altta tek ucu kalmış bir bağlantı. Renk yalnız durumla girer."
      >
        <ng-template>
          <div class="chains">
            <naif-flow [nodes]="pair" live direction="both" label="replication · 0 lag" />
            <naif-flow [nodes]="pipeline" label="nightly backup · waiting for the window" />
            <naif-flow [nodes]="lone" status="critical" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yelpaze: bir host düşerse VM'ler nereye gider"
        description="Sütunlar başlıklı; boş bir sütun da cevabın parçasıdır, notuyla çizilir. Yol üstündeki söz, sığmadığı yerde kesilir ve kaynağın cümlesinde tam söylenir. Bir kutu seçin: yolları kalır."
      >
        <ng-template>
          <naif-flow
            layout="fan-out"
            [nodes]="nodes"
            [edges]="edges"
            [columns]="columns"
            navigable
            [(selected)]="picked"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Ağaç ve kendi içeriğiyle kutular"
        description="Ağaçta sütunlar derinlikten gelir. Bir kutunun içeriği sayfanın şablonuyla çizilebilir: burada her kutu kaç VM taşıdığını söyler."
      >
        <ng-template>
          <naif-flow layout="tree" [nodes]="tree" [edges]="treeEdges">
            <ng-template naifFlowNode let-node>
              <span class="node-name">{{ node.label }}</span>
              <span class="node-count">{{ node.data }} VMs</span>
            </ng-template>
          </naif-flow>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifFlow"
        [rows]="[
          [
            'nodes',
            'NaifFlowNode[]',
            '[]',
            '{ id, label, sublabel?, role?, status?, icon?, column?, emphasis?, data? }',
          ],
          [
            'layout',
            'chain | fan-out | tree',
            'chain',
            'Zincir, sütunlu yelpaze ya da derinlikten ağaç',
          ],
          [
            'edges',
            'NaifFlowEdge[] | null',
            'null',
            '{ from, to, status?, style?, animated?, label? }',
          ],
          [
            'columns',
            '(string | { heading, emptyText })[]',
            'null',
            'Sütun başlıkları; boş sütunun notu',
          ],
          ['live', 'boolean', 'false', 'Zincirde vuruş yürür; azaltılmış harekette durur'],
          ['direction', 'forward | reverse | both', 'forward', 'Trafiğin yönü: ok ve vuruş'],
          ['status', 'NaifStatus | null', 'null', 'Zincirin rengi; yoksa mürekkep'],
          ['orientation', 'horizontal | vertical', 'horizontal', 'Zincirin ekseni'],
          ['label', 'string', '—', 'Altındaki söz; özetin parçası'],
          ['navigable', 'boolean', 'false', 'Tek sekme durağı, oklarla gezinme, seçme'],
          ['selected', 'string | null (model)', 'null', 'Seçili kutunun kimliği'],
          ['isolate', 'boolean', 'true', 'Seçiliyken öbür yollar geri çekilir'],
          ['(nodeActivate)', 'NaifFlowNode', '—', 'Tıklanan ya da Enter/Space ile seçilen kutu'],
          ['ng-template naifFlowNode', 'let-node', '—', 'Kutunun kendi içeriği'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .chains {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 32px;
        max-width: 640px;
        min-width: 0;
      }
      .node-name {
        font: var(--nf-type-name);
      }
      .node-count {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class FlowSection {
  protected readonly pair: NaifFlowNode[] = [
    { id: 'n1', label: 'SQL-PRD-01', role: 'Primary', status: 'success' },
    { id: 'n2', label: 'SQL-DR-01', role: 'Replica', status: 'success' },
  ];
  protected readonly pipeline: NaifFlowNode[] = [
    { id: 'a', label: 'Snapshot' },
    { id: 'b', label: 'Copy to vault', sublabel: 'DC2.BKP.01' },
    { id: 'c', label: 'Verify' },
  ];
  protected readonly lone: NaifFlowNode[] = [
    { id: 'x', label: 'HV-DC2-N05', status: 'critical', sublabel: 'lost at 14:20' },
  ];
  protected readonly columns = [
    'Host',
    'Moves to',
    { heading: 'Cannot move', emptyText: 'Every VM has a place.' },
  ];
  protected readonly nodes: NaifFlowNode[] = [
    { id: 'h5', label: 'HV-DC2-N05', sublabel: '12 VMs', status: 'critical', column: 0 },
    { id: 'h1', label: 'HV-DC2-N01', sublabel: '+5 VMs, memory 81%', status: 'warning', column: 1 },
    { id: 'h2', label: 'HV-DC2-N02', sublabel: '+4 VMs, memory 66%', column: 1 },
    { id: 'h3', label: 'HV-DC2-N03', sublabel: '+3 VMs, memory 59%', column: 1 },
  ];
  protected readonly edges: NaifFlowEdge[] = [
    { from: 'h5', to: 'h1', label: '5 VMs · live migration', status: 'warning' },
    { from: 'h5', to: 'h2', label: '4 VMs' },
    { from: 'h5', to: 'h3', label: '3 VMs', style: 'dashed' },
  ];
  protected readonly picked = signal<string | null>(null);
  protected readonly tree: NaifFlowNode[] = [
    { id: 'c', label: 'DC2.TnD.CL.01', data: 64 },
    { id: 'r1', label: 'Rack A', data: 40 },
    { id: 'r2', label: 'Rack B', data: 24 },
    { id: 'n1', label: 'HV-DC2-N01', data: 22 },
    { id: 'n2', label: 'HV-DC2-N02', data: 18 },
    { id: 'n3', label: 'HV-DC2-N03', data: 24 },
  ];
  protected readonly treeEdges: NaifFlowEdge[] = [
    { from: 'c', to: 'r1' },
    { from: 'c', to: 'r2' },
    { from: 'r1', to: 'n1' },
    { from: 'r1', to: 'n2' },
    { from: 'r2', to: 'n3' },
  ];
}
