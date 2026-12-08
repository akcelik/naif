import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  NAIF_KINDS,
  NaifObjectCard,
  NaifObjectCardContext,
  NaifKind,
  NaifStatus,
  NaifStatusExtra,
  NaifBadge,
  NaifTree,
  NaifTreeId,
  NaifTreeNode,
  NaifTreeNodeData,
  NaifDropdown,
  NaifDropdownItem,
  NaifMenuItem,
  NaifProblem,
  NaifTreePanel,
  NaifTreeRowAction,
  NaifTreeRowMenu,
  naifTreePath,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { HOSTS_AND_CLUSTERS, HOSTS_OPEN, InventoryNode, VM_COUNT, countOf } from './inventory';

const n = new Intl.NumberFormat('en-US');

const N = (
  id: string,
  kind: string,
  over: Partial<NaifTreeNodeData> = {},
  children?: NaifTreeNodeData[],
): NaifTreeNodeData => ({ id, kind, label: id, ...over, ...(children ? { children } : {}) });

const vms = (host: string, count: number) =>
  Array.from({ length: count }, (_, i) =>
    N(`${host}-VM${i}`, 'vm', { label: `APP-TND-0${i + 10}` }),
  );

/** Every case of the joining lines in eleven rows (figure B). */
const GUIDES: NaifTreeNodeData[] = [
  N('DC2', 'datacenter', {}, [
    N('DC2.Prd.CL.01', 'cluster', { count: 231 }, [N('HV-DC2-A01', 'host')]),
    N('DC2.TnD.CL.01', 'cluster', {}, [
      N('Nodes', 'group', {}, [
        N('HV-DC2-N02', 'host', { count: 39 }, vms('N02', 2)),
        N('HV-DC2-N03', 'host', {}, [N('SQL-PRD-01', 'vm')]),
      ]),
      N('Storage', 'group', {}, [
        N('DC2.TnD.VG.01', 'vg', {}, [
          N('DC2.CSV.Prd.Int.T01.L001', 'csv'),
          N('DC2.CSV.Prd.Int.T01.L002', 'csv'),
        ]),
      ]),
    ]),
  ]),
];
const GUIDES_OPEN = new Set([
  'DC2',
  'DC2.TnD.CL.01',
  'Nodes',
  'HV-DC2-N03',
  'Storage',
  'DC2.TnD.VG.01',
]);

/** The signal's rules in one cluster (figure C). */
const SIGNALS: NaifTreeNodeData[] = [
  N('Nodes', 'group', {}, [
    N('HV-DC2-N02', 'host', { count: 39 }, vms('S02', 3)),
    N('HV-DC2-N03', 'host', { count: 1 }, [
      N('SQL-PRD-01', 'vm', { status: 'warning', statusText: 'CPU 71%' }),
    ]),
    N('HV-DC2-N04', 'host', { count: 2 }, [
      N('MQ-PRD-01', 'vm', { status: 'warning', statusText: 'Drift · 2' }),
      N('BATCH-NGT-07', 'vm', { power: 'off' }),
    ]),
    N('HV-DC2-N05', 'host', { status: 'critical', statusText: 'Unreachable' }),
    N('HV-DC2-N06', 'host', { count: 2 }, [
      N('CBS-APP-06', 'vm', { status: 'unknown' }),
      N('CBS-APP-07', 'vm', { status: 'unknown' }),
    ]),
    N('HV-DC2-N07', 'host', { status: 'warning', statusText: 'Memory 74%', count: 1 }, [
      N('SQL-PRD-02', 'vm', { status: 'critical', statusText: 'Failed' }),
    ]),
  ]),
  N('Storage', 'group', { count: 1 }, [N('DC2.TnD.VG.01', 'vg')]),
];
const SIGNALS_OPEN = new Set(['Nodes', 'HV-DC2-N04']);

/** One row per state (figure D). */
interface RowState {
  title: string;
  note: string;
  nodes: NaifTreeNodeData[];
  state?: string;
  selected?: string;
  filter?: string;
}
const STATES: RowState[] = [
  {
    title: 'Dinlenme',
    note: 'Kapalı dalın sayacı sağda.',
    nodes: [N('HV-DC2-N02', 'host', { count: 39 }, vms('R1', 1))],
  },
  {
    title: 'Hover',
    note: 'Satırın tonu koyulaşır; hiçbir şey yerinden oynamaz.',
    nodes: [N('HV-DC2-N02', 'host', { count: 39 }, vms('R2', 1))],
    state: 'hover',
  },
  {
    title: 'Seçili',
    note: 'Datagrid seçimiyle aynı ton, ad 500.',
    nodes: [N('DC2.TnD.VG.01', 'vg')],
    selected: 'DC2.TnD.VG.01',
  },
  {
    title: 'Klavye odağı',
    note: 'İçe dönük hâle (K-14); odak ağaçta, satır aria-activedescendant.',
    nodes: [N('CBS-APP-01', 'vm')],
    state: 'focus',
  },
  {
    title: 'Seçili · odak',
    note: 'İkisi birlikte: ton ve hâle.',
    nodes: [N('SQL-PRD-01', 'vm', { status: 'warning', statusText: 'CPU 71%' })],
    state: 'focus',
    selected: 'SQL-PRD-01',
  },
  {
    title: 'Filtre eşleşmesi',
    note: 'Eşleşen parça: zemin yok, 600, altında accent çizgi.',
    nodes: [N('CBS-APP-02', 'vm')],
    filter: 'app',
  },
  {
    title: 'Kapalı',
    note: 'Çalışmayan VM’in adı text-tertiary’ye çekilir, glifin alt köşesinde kapalı halkası durur; ekran okuyucu “Off” duyar. Askıdaki VM aynı halkayı taşır, “Suspended” duyulur.',
    nodes: [N('BATCH-NGT-07', 'vm', { power: 'off' })],
  },
  {
    title: 'Erişilemiyor',
    note: 'Ad geri çekilir, glif de; üstünden 1 px eğik bir çizgi geçer. Son bilinen uyarı sonda kalır: “Not reachable, Watch”. Öksüz düğümde çizgi kesiklidir.',
    nodes: [N('HV-DC2-N08', 'host', { reach: 'unreachable', health: 'warning' })],
  },
  {
    title: 'Eski',
    note: 'Yalnız ad geri çekilir, glif olduğu gibi: cevap verdi, söylediğinin yaşı şüpheli. Yirmi dakikalık alarm hâlâ alarmdır, nokta kalır (K-73).',
    nodes: [N('SQL-PRD-03', 'vm', { reach: 'stale', status: 'critical', statusText: 'Failed' })],
  },
];

/** A state's word for an object in the normal state (the card says it). */
const NORMAL: Record<string, string> = {
  datacenter: 'Online',
  cluster: 'Healthy',
  host: 'Up',
  vm: 'Running',
  vg: 'Ready',
  csv: 'Online',
  vswitch: 'Up',
};

/** §14's tree: the navigator's inventory. */
@Component({
  selector: 'app-tree-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifTree,
    NaifTreeNode,
    NaifBadge,
    NaifTreePanel,
    NaifTreeRowAction,
    NaifTreeRowMenu,
    NaifDropdown,
    NaifDropdownItem,
    NaifObjectCard,
    NaifObjectCardContext,
  ],
  template: `
    <section class="component" id="tree" aria-labelledby="tree-h">
      <div class="component__label nf-cetvel" lang="en">§14 · Tree</div>
      <h2 id="tree-h" class="component__title">Ağaç</h2>
      <p class="component__lead">
        Gezginin envanteri: veri merkezi, cluster, host, sanal makine. Derinlik büyük girintilerle
        değil, her seviyede 16 px'lik bir kolonun ortasından inen ince bağlantı çizgileriyle
        söylenir; satır otuz piksel, sakin. Bir nesnenin kendi sorunu dolu bir noktadır; kapalı bir
        dalın içindeki sorun dalın kendisine halka olarak yükselir, açmadan görülür. Filtre
        eşleşenleri ve yollarını gösterir, eşleşen parçanın altını çizer. Bin iki yüz makinede de
        akıcıdır, çünkü yalnız görünen satırlar çizilir; klavyeyle baştan sona gezilir, odak ağaçta
        kalır, etkin satır ekran okuyucuya adıyla söylenir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>30 px (<code>tree-row</code>) · iç boşluk 0 12 0 10 ·
          <code>type-control</code> 13, 400; host adı <code>type-mono</code> 12.5
        </p>
        <p class="nf-note">
          <b>Girinti</b>seviye başına 16 px (<code>tree-indent</code>), satır boyunca; dikey çizgi
          kolonun 7. pikselinde · ok alanı 16, chevron 12 / 1.5, <code>text-tertiary</code> · glif
          16, sol 4 sağ 8, <code>text-secondary</code> · grup düğümü glifsiz, LABEL, sol 6
        </p>
        <p class="nf-note">
          <b>Bağlantı</b><code>line-divider</code>, 1 px, öğeyle çizilir; ├ ortadan 9 px, yaprakta
          24 px
        </p>
        <pre class="nf-note algo" lang="en"><b lang="tr">Algoritma</b>for (k = 0; k &lt; d - 1; k++)
  col(k, guides[k + 1]
    ? 'vertical' : 'empty');
if (d &gt; 0)
  col(d - 1, isLast
    ? 'elbow' : 'tee',
    {{ '{' }} leaf: !hasChildren {{ '}' }});</pre>
        <p class="nf-note">
          <b>Sinyal</b>sağda, sol 10, ara 8 · kendi durumu dolu nokta · kapalı dalda en kötü alt
          durum halka (critical &gt; warning), 4 px yanında sorunlu nesne sayısı, mono 12
          <code>text-secondary</code>, renksiz · sayaç mono 12, yalnız dal kapalıyken
        </p>
        <p class="nf-note">
          <b>Geri çekilme</b>ad <code>text-tertiary</code> · erişilemeyen: glif
          <code>text-tertiary</code>, üstünde 1 px eğik çizgi <code>text-secondary</code>, öksüzde
          kesikli · kapalı ve askıda: glifin alt köşesinde kapalı halkası · eski: yalnız ad
        </p>
        <p class="nf-note">
          <b>Eski veri</b>son bilinen uyarı ve alarm kalır, kapalı dalın halkası ve sayısı da ·
          sağlıklı işaret bilinmeyenin kesik halkası (K-73)
        </p>
        <p class="nf-note">
          <b>Hâl</b>hover <code>surface-hover</code> · seçili <code>surface-selected</code> + 500 ·
          odak <code>focus-halo-inset</code> (K-14; spec'teki 1 px accent çizgi yüksek kontrastta)
        </p>
        <p class="nf-note">
          <b>Filtre</b>büyük-küçük harf duyarsız alt dize, 120 ms sonra · eşleşme
          <code>&lt;mark&gt;</code> 600, içte 1 px accent · atalar açık ve kapanmaz
        </p>
        <p class="nf-note">
          <b>Klavye</b>↑ ↓ satırlar · → aç, sonra ilk çocuk · ← kapat, sonra üst · Home End · Enter
          Space seç · çift tık aç/kapat · ok yalnız fareyle
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>tree</code> + düz <code>treeitem</code>; level, setsize, posinset,
          selected, expanded; odak ağaçta, <code>aria-activedescendant</code>
        </p>
        <p class="nf-note">
          <b>Hız</b>yalnız görünen satırlar (+8) çizilir, CDK'sız; adlar ve rollup veri gelince bir
          kez
        </p>
        <p class="nf-note">
          <b>Yoğunluk</b>ağaçta yoğunlukla değişen değer yok; iki yoğunluk aynı görünür
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §14, §18, §19; karar K-13, K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="Envanter"
        [description]="
          'Referansın ağacı, ' +
          vmCount +
          ' sanal makineyle, kendi panelinde: band başlık, filtre, kendi kaydırması, alt bant. Tıklayın, oklarla gezin ya da filtreye yazın; ↓ filtreden ağaca geçer. Seçili nesne yandaki kartta. Bantta seçiliyi göster ve tümünü kapat. Yalnız görünen satırlar sayfadadır.'
        "
      >
        <ng-template>
          <div class="inventory">
            <naif-tree-panel
              class="inventory__panel"
              title="Hosts & clusters"
              [summary]="summary"
              [total]="total"
            >
              <naif-tree
                ariaLabel="Hosts and clusters"
                [nodes]="hosts"
                [(expandedIds)]="open"
                [(selectedId)]="selected"
                [(filter)]="filter"
              />
            </naif-tree-panel>
            <div class="inventory__side">
              <p class="nf-label" lang="en">Selected object</p>
              @if (chosen(); as c) {
                <naif-object-card
                  [kind]="c.kind"
                  [name]="c.name"
                  [context]="c.context"
                  [status]="c.status"
                  [statusText]="c.statusText"
                >
                  <div naifObjectCardContext class="inventory__context">
                    <p>{{ c.info }}</p>
                    <p class="mono">{{ c.path }}</p>
                  </div>
                </naif-object-card>
              }
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Bağlantı çizgileri"
        description="Her satır derinliği kadar kolon çizer. Bir atanın ardından kardeşi geliyorsa onun kolonu boyunca │ iner, gelmiyorsa kolon boştur; satırın kendi kolonu kardeşi varsa ├, sonuncuysa └. Yaprağın yatayı boş ok alanını geçip glife yaklaşır (24 px). Sağda her satırın kolonları."
      >
        <ng-template>
          <div class="guides" inert aria-hidden="true">
            <naif-tree class="guides__tree" [nodes]="guides" [expandedIds]="guidesOpen" />
            <ol class="callouts" lang="tr">
              @for (c of guideNotes; track $index) {
                <li>
                  <code>{{ c[0] }}</code><span>{{ c[1] }}</span>
                </li>
              }
            </ol>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Sinyal"
        description="Kendi durumu olan nesne dolu bir noktadır (MQ-PRD-01, HV-DC2-N05). Kapalı bir dalda alt ağaçtaki en kötü durum halka olur: HV-DC2-N03 açılmadan sorunlu bir VM taşıdığını söyler, halkanın yanındaki renksiz sayı kaç nesnenin sorunlu olduğunu; açılınca halka iner, satırlar söyler. Altında yalnız bilinmeyen nesneler olan dal kesik halka taşır (HV-DC2-N06, K-23): kapalı dal hiçbir zaman sağlıklı görünmez. Sayaç yalnız dal kapalıyken görünür (HV-DC2-N02 39, açık HV-DC2-N04'te yok). Kapalı VM'in adı geri çekilir; host adları mono. Ekran okuyucu sinyali görmez, duyar: adın ardından durumlar (erişim, bakım, güç, kendi durumu), kapalı dalda içeride kaç sorun ve en ağırının ne olduğu (halkanın rengi, K-77) ya da kaç bilinmeyen olduğu, sonra meta, rozet ve sayaç, çizildikleri sırayla; her söz bir kez. HV-DC2-N07 “HV-DC2-N07, Memory 74%, 1 issue inside, critical, 1” diye söylenir."
      >
        <ng-template>
          <div class="guides" inert aria-hidden="true">
            <naif-tree class="guides__tree" [nodes]="signals" [expandedIds]="signalsOpen" />
            <ol class="callouts" lang="tr">
              @for (c of signalNotes; track $index) {
                <li>
                  <span>{{ c }}</span>
                </li>
              }
            </ol>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Satır hâlleri"
        description="Dinlenen, imlecin altındaki, seçili, klavyenin etkin satırı, ikisi birden, filtre eşleşmesi; sonra geri çekilen üç satır: kapalı VM, erişilemeyen host ve eski veri. Üçünün adı aynı mürekkeple geri çekilir, glifleri ayrılır. İmleç ve klavye gereken hâller data-naif-state ile (rowState) sabitlendi."
      >
        <ng-template>
          <dl class="states" inert aria-hidden="true">
            @for (s of states; track s.title) {
              <div class="state">
                <dt>
                  <naif-tree
                    [nodes]="s.nodes"
                    [rowState]="s.rowState"
                    [selectedId]="s.selected ?? null"
                    [filter]="s.filter ?? ''"
                  />
                </dt>
                <dd lang="tr">
                  <b>{{ s.title }}.</b> {{ s.note }}
                </dd>
              </div>
            }
          </dl>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Eşleşme yok"
        description="Filtre hiçbir şey bulamayınca ağacın yerinde tek satır: sorgu metin olarak, tırnak içinde, ve sessiz bir Clear filter. Panelin bandı, filtresi ve alt bandı yerinde kalır; kullanıcı nerede olduğunu bilir. Ekran okuyucu için boş bir ağaç bırakılmaz."
      >
        <ng-template>
          <naif-tree-panel
            class="none__panel"
            title="Hosts & clusters"
            [summary]="summary"
            [total]="total"
          >
            <naif-tree ariaLabel="Hosts and clusters" [nodes]="hosts" [(filter)]="noneFilter" />
          </naif-tree-panel>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Menü ve sonradan gelen dal"
        description="Nesnenin menüsü ağaç için bir kez yazılır (naifTreeRowAction): klavyede etkin satırda Shift+F10 ya da Menu tuşu, imleçte satırın sonundaki sessiz ⋯ ya da sağ tık açar; Esc odağı ağaca geri verir. ⋯ hiçbir zaman sekme durağı değildir. DC3'ün cluster'ları lazy: açılınca (loadChildren) bir kez çıkar, çocuklar gelene kadar yerlerinde sessiz bir Loading… satırı durur."
      >
        <ng-template>
          <naif-tree-panel class="menu__panel" title="DC3" summary="2 clusters" total="lazy">
            <naif-tree
              ariaLabel="DC3"
              [nodes]="lazyNodes()"
              [(expandedIds)]="lazyOpen"
              (loadChildren)="fetchChildren($event)"
            >
              <ng-template naifTreeRowAction let-node>
                <naif-dropdown naifTreeRowMenu [title]="node.label">
                  <button naifDropdownItem icon="refresh" (click)="did('Refresh', node)">
                    Refresh
                  </button>
                  <button naifDropdownItem (click)="did('Put in maintenance', node)">
                    Put in maintenance
                  </button>
                </naif-dropdown>
              </ng-template>
            </naif-tree>
          </naif-tree-panel>
          <p class="readout" lang="tr" aria-live="polite">{{ menuSaid() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Okunamadı"
        description="Başarısız okuma boş değildir (§19). Yenileme düşerse ağaç yerinde kalır, üstte as of ve Retry now; gördükleriniz o andandır. Son bilinen uyarı ve alarm noktaları, kapalı dalın halkası ve sayısı kalır (K-73); sağlıklı işaret sağlık iddia etmez, bilinmeyenin kesik halkasına döner. İlk okuma düşerse hata ağacın yerinde durur."
      >
        <ng-template>
          <div class="failures">
            <naif-tree-panel title="Hosts & clusters" [summary]="summary" [total]="total">
              <naif-tree
                ariaLabel="Hosts and clusters, refresh failed"
                [nodes]="signals"
                [expandedIds]="signalsOpen"
                [problem]="failedRefresh"
                (retry)="failedSaid.set('(retry): VMM')"
              />
            </naif-tree-panel>
            <naif-tree-panel title="Hosts & clusters" summary="—" total="—">
              <naif-tree
                ariaLabel="Hosts and clusters, first read failed"
                [nodes]="[]"
                [problem]="failedFirst"
                (retry)="failedSaid.set('(retry): VMM')"
              />
            </naif-tree-panel>
          </div>
          <p class="readout" lang="tr" aria-live="polite">{{ failedSaid() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="H"
        heading="UIStruct’ın yazdığı gibi"
        description="Kimliksiz veri (anahtar label; label yinelenirse üst düğümün anahtarı ve label, K-73), health, mode, power, reach, rollup ve tag; menü veriden (nodeMenu), sürükle-bırak canDrag ve canDrop ile. VM'leri bir host'a sürükleyin; bakıma giren host cümleyle reddeder. framed çerçeveyi çizer, maxHeight içinde kaydırır. Erişilemeyen düğümün glifi kesik, kapalı VM'in glifinde kapalı halkası. Sağdaki ağacın tümü eski (stale): söz bir kez üstte, son bilinen alarmlar kalır, sağlıklı işaret bilinmeyenin kesik halkası olur, adlar geri çekilir."
      >
        <ng-template>
          <div class="estate">
            <div>
              <naif-tree
                aria-label="Estate"
                framed
                [maxHeight]="240"
                [nodes]="estate"
                [nodeMenu]="estateMenu"
                [canDrag]="estateDrag"
                [canDrop]="estateDrop"
                (nodeActivated)="estateSaid.set('nodeActivated: ' + $event.label)"
                (nodeMenuSelect)="estateSaid.set($event.item.label + ': ' + $event.node.label)"
                (nodeDrop)="estateSaid.set($event.source.label + ' → ' + $event.target.label)"
              />
              <p class="readout" lang="tr" aria-live="polite">{{ estateSaid() }}</p>
            </div>
            <naif-tree
              aria-label="Estate, not current"
              framed
              [nodes]="estate"
              stale="Not current since 14:02"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="I"
        heading="İçerikle yazılmış"
        description="Şekil H'nin ağacı, bu kez veriyle değil işaretlemeyle: naif-tree'nin içinde iç içe naif-tree-node'lar. Ağaç onları veri olarak okur ve nodes'u çizdiği gibi çizer; satırlar, işaretler, klavye, seçim ve menü aynıdır. Her düğümün [(expanded)]'ı kendi satırınındır, seçilen düğüm (activated) der, [naifTreeTrailing] satırın sonuna konur. HV-DC1-N02'nin çocukları burada yazılıdır; kapalıyken rollup'ı halkadır."
      >
        <ng-template>
          <div class="estate">
            <div>
              <naif-tree
                aria-label="Estate, written as content"
                framed
                [maxHeight]="240"
                [nodeMenu]="estateMenu"
                (nodeMenuSelect)="writtenSaid.set($event.item.label + ': ' + $event.node.label)"
              >
                <naif-tree-node
                  label="DC1"
                  icon="datacenter"
                  [(expanded)]="writtenOpen"
                  (activated)="writtenSaid.set('activated: DC1')"
                >
                  <naif-tree-node
                    label="HV-DC1-N01"
                    icon="host"
                    mode="maintenance"
                    status="warning"
                    [expanded]="true"
                    (activated)="writtenSaid.set('activated: HV-DC1-N01')"
                  >
                    <naif-tree-node
                      label="APP-PRD-01"
                      icon="vm"
                      (activated)="writtenSaid.set('activated: APP-PRD-01')"
                    >
                      <naif-badge naifTreeTrailing status="accent">new</naif-badge>
                    </naif-tree-node>
                    <naif-tree-node label="APP-PRD-02" icon="vm" power="off" />
                    <naif-tree-node label="APP-PRD-03" icon="vm" reach="unreachable" />
                  </naif-tree-node>
                  <naif-tree-node label="HV-DC1-N02" icon="host" [rollup]="{ warning: 3 }">
                    @for (vm of writtenVms; track vm) {
                      <naif-tree-node [label]="vm" icon="vm" status="warning" />
                    }
                  </naif-tree-node>
                  <naif-tree-node
                    label="HV-DC1-N03"
                    icon="host"
                    mode="maintenanceEntering"
                    status="unknown"
                  />
                </naif-tree-node>
              </naif-tree>
              <p class="readout" lang="tr" aria-live="polite">{{ writtenSaid() }}</p>
            </div>
            <pre class="algo written" dir="ltr">{{ writtenMarkup }}</pre>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTree"
        [rows]="[
          ['naif-tree', 'component', '—', 'Satırlar ve kendi kaydırması; yalnız görünen satırlar'],
          [
            'nodes',
            'NaifTreeNodeData[] | null',
            'null',
            'Kökler; children altında. Anahtar (id, yoksa label) ağaçta tektir',
          ],
          [
            'içerik',
            'naif-tree-node',
            '—',
            'nodes verilmezse içine yazılan düğümler, yazıldığı gibi iç içe; nodes verilirse o geçer',
          ],
          [
            'expandedIds',
            'model<string[] | null>',
            'null',
            'Verilirse açık dalları o tutar; yoksa ağaç tutar, expanded diyenler açık başlar',
          ],
          ['(expandedChange)', 'output<string[]>', '—', 'Her değişiklikte açık anahtarların tümü'],
          [
            '(nodeToggled)',
            'output<{ node, expanded }>',
            '—',
            'Kullanıcı bir dalı açtı ya da kapadı',
          ],
          ['selectedId', 'model<id | null>', 'null', 'Seçili nesne; verideki active onu seçer'],
          [
            '(nodeActivate)',
            'output<NaifTreeNodeData>',
            '—',
            'Tıklama, Enter, Space; seçili olana yeniden de. (nodeActivated) UIStruct adı',
          ],
          ['filter', 'model<string>', '“”', '120 ms sonra; Clear filter boşaltır'],
          ['monoKinds', 'string[]', '[host]', 'Adı mono 12.5 olan türler'],
          [
            'ariaLabel',
            'string | null',
            'null',
            'role=tree adı: görünümün adı; aria-label da olur',
          ],
          [
            'flush',
            'boolean',
            'gölgesiz',
            'false: sheet, sheet-shadow ile kalkar (K-80). framed UIStruct adı, ters',
          ],
          ['maxHeight', 'number | null', 'null', 'En çok bu kadar uzar, px; içinde kayar'],
          [
            'density',
            'comfortable | compact',
            'sayfanınki',
            'data-naif-density; satır 30 px kalır',
          ],
          [
            'stale',
            'string | null',
            'null',
            'Ağacın tümü eski: üstte bir kez; alarmlar kalır, sağlıklı işaret kesik halka',
          ],
          [
            'stateWords',
            'NaifTreeStateWords',
            'ağacın sözleri',
            'Durumların adı: off, maintenance…',
          ],
          ['loadingLabel', 'string', 'Loading…', 'Okunan dalın yerindeki sessiz satır'],
          [
            'nodeMenu / (nodeMenuSelect)',
            '(node) => NaifMenuItem[]',
            'null',
            'Veriden menü: ⋯, sağ tık, Shift+F10. Yalnız açılan satır için; açıkken kaynağını izler',
          ],
          [
            'canDrag / canDrop',
            '(node) => boolean / (s, t) => boolean | string',
            'null',
            'Sürükle-bırak; kendine ve altına asla. Cümle reddeder, imlecin yanında',
          ],
          ['dragExpandDelay', 'number', '700', 'Sürüklerken tutulan kapalı dal açılır, ms'],
          ['(nodeDrop) / (dropRefused)', 'output', '—', 'Bırakılan; gerekçeli ret'],
          ['chevronAriaLabel', '(expanded, label) => string', 'UIStruct’ın', 'Alınır, kullanılmaz'],
          ['rowState', '(node) => string', 'null', 'hover, focus: belge için'],
          [
            'reveal(id, { focus? })',
            'boolean',
            '—',
            'Ataları açar, ortaya kaydırır, etkin satır yapar; gizleyen filtreyi temizler',
          ],
          ['collapseAll() / expandAll()', 'method', '—', 'Tüm dalları kapat / aç'],
          ['focus()', 'method', '—', 'Odak ağaca; eşleşme yoksa Clear filter’a'],
        ]"
      />
      <app-api-table
        of="NaifTreeNodeData"
        [rows]="[
          [
            'id',
            'string',
            'label',
            'Her görünümde aynı nesne, aynı kimlik (§18). Yoksa label; yinelenen label yolla anahtarlanır',
          ],
          ['label', 'string', '—', 'Taşarsa üç nokta, tamamı ipucunda'],
          [
            'kind / icon',
            'NaifKind | group | ikon adı',
            '—',
            'Kartın glifi; group etiket düğümü (glifsiz, LABEL, seçilmez). icon glifi doğrudan adlar',
          ],
          [
            'status / health / statusText',
            'NaifStatus / NaifTreeHealth / string',
            '—',
            'warning, critical nokta; unknown kesik halka; söz ekran okuyucuya',
          ],
          [
            'badge / mode',
            'NaifIconBadge / NaifIconMode',
            'none',
            'İkon durumu: off, paused geri çekilir; mode bakım glifi',
          ],
          [
            'power / reach',
            'NaifTreePower / NaifTreeReach',
            'on / ok',
            'Ad text-tertiary, söylenir. Kapalı, askıda: glifte kapalı halkası; ulaşılamayan: glif kesik',
          ],
          [
            'rollup',
            '{ warning, critical, unknown }',
            '—',
            'Görünmeyen altın en kötüsü: halka; kaç tane olduğu söylenir',
          ],
          ['stateLabel', 'string', '—', 'Durum için söylenenin tümü; “” hiçbir şey'],
          ['count', 'number', '—', 'Dal kapalıyken, mono 12; söylenir'],
          [
            'meta / tag',
            'string / { label, status }',
            '—',
            'Sağda her zaman: mono söz, rozet; ikisi de söylenir',
          ],
          ['children', 'NaifTreeNodeData[]', '—', 'Alt düğümler'],
          [
            'hasChildren / loading',
            'boolean',
            'false',
            'Çocuklar sonra gelir: dal sayılır, açılınca (loadChildren); [] yaprak yapar',
          ],
          ['active / expanded', 'boolean', 'false', 'Seçili olan; ilk görüşte açık'],
          ['data', 'unknown', '—', 'Uygulamanın; düğümle geri gelir'],
        ]"
      />
      <app-api-table
        of="NaifTreeNode"
        [rows]="[
          [
            'naif-tree-node',
            'component',
            '—',
            'Ağacın içine yazılan düğüm; ağaç onu veri olarak okur, nodes gibi çizer. Ağaç dışında kendi ağacını çizer',
          ],
          [
            'id',
            'NaifTreeId',
            '—',
            'Kim olduğu; yeniden çizilen düğüm açık ve seçili kalır. Öğeye konmaz',
          ],
          ['label / icon', 'string', '“” / —', 'Satırdaki ad; glifin adı'],
          [
            'status',
            'NaifStatus | unknown',
            '—',
            'Kendi durumu: warning, critical nokta; unknown kesik halka',
          ],
          ['badge / mode', 'NaifIconBadge / NaifIconMode', 'none', 'İkon durumu; bakım glifi'],
          [
            'power / reach',
            'NaifTreePower / NaifTreeReach',
            'on / ok',
            'Ad geri çekilir, söylenir. Kapalı, askıda: glifte kapalı halkası; ulaşılamayan: glif kesik',
          ],
          [
            'rollup',
            'NaifTreeRollup | null',
            'null',
            'Kapalıyken alttakilerin en kötüsü: halka; kaç tane olduğu söylenir',
          ],
          ['stateLabel', 'string', '—', 'Durum için söylenenin tümü; “” hiçbir şey'],
          ['active', 'boolean', 'false', 'Seçili olan'],
          ['expanded', 'model<boolean>', 'false', 'Satırı açık; ok, → ve ← geri yazar'],
          ['(activated)', 'output<void>', '—', 'Seçildi: tık, Enter, Space'],
          [
            'nodeMenu / (nodeMenuSelect)',
            '(node) => NaifMenuItem[]',
            'null',
            'Kendi menüsü; yoksa ağacınki',
          ],
          [
            'node / (nodeActivate)',
            'NaifTreeNodeData | null',
            'null',
            'Veri düğümü: children’ıyla çizilir, içine yazılan çizilmez; satırlarının seçimi',
          ],
          ['[naifTreeTrailing]', 'slot', '—', 'Satırın sonunda, sinyalden sonra'],
          [
            'toggle() / isOpen() / hasChildren()',
            'method',
            '—',
            'Aç ya da kapa; açık mı; altı var mı',
          ],
          [
            'parent / level / contentChildNodes()',
            'NaifTreeNode / number / NaifTreeNode[]',
            '—',
            'Yazıldığı düğüm; derinlik, kökte 1; içine doğrudan yazılanlar',
          ],
          [
            'rowEl() / typeaheadLabel()',
            'HTMLElement | null / string',
            '—',
            'Çizilen satır (odak ağaçtadır); harfle aramanın adı',
          ],
        ]"
      />
      <app-api-table
        of="NaifTreePanel · yardımcılar"
        [rows]="[
          [
            'naif-tree-panel',
            'component',
            '—',
            'Sheet + sheet-shadow, çizgisiz; band, filtre, ağaç, alt bant. Kabuk dışında',
          ],
          ['title / summary / total', 'string', '—', 'Bant LABEL’ı; alt bant sözü ve mono sayı'],
          ['nav[naif-shell-nav]', 'component', '—', 'Kabuktaki aynı panel; ağaç içine konur'],
          [
            'provideNaifTreeText()',
            'Provider',
            'English',
            'Sözler: no match, Clear filter, 3 issues inside…',
          ],
          [
            'naifTreeRows / naifTreeGuides',
            'function',
            '—',
            'Düzleştirme ve §14 çizgi algoritması',
          ],
          [
            'naifTreePath(nodes, id)',
            'NaifTreeNodeData[] | null',
            '—',
            'Düğüm ve ataları: breadcrumb için',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .algo {
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--nf-text-secondary);
        white-space: pre;
        overflow-x: auto;
      }
      .algo b {
        font-family: var(--nf-font-sans);
      }
      .mono {
        font-family: var(--nf-font-mono);
      }
      /* Figure A: the panel and the card beside it. */
      .inventory {
        display: grid;
        grid-template-columns: 340px minmax(0, 1fr);
        gap: 32px;
        align-items: start;
      }
      .inventory__panel {
        height: 640px;
      }
      .inventory__side {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: 0;
        max-width: 480px;
      }
      .inventory__context p {
        margin: 0 0 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
        overflow-wrap: anywhere;
      }
      .inventory__context .mono {
        margin: 0;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--nf-text-tertiary);
      }
      @media (max-width: 820px) {
        .inventory {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      /* Figures B and C: a tree on its sheet, its rows told on the right. */
      .guides {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 24px 40px;
      }
      .guides__tree {
        flex: none;
        width: 340px;
        max-width: 100%;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .callouts {
        margin: 0;
        padding: 5px 0 0;
        list-style: none;
      }
      .callouts li {
        display: flex;
        align-items: center;
        gap: 14px;
        height: var(--nf-tree-row);
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .callouts code {
        min-width: 128px;
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        color: var(--nf-text-secondary);
      }
      /* Figure D: one row per state, its words beside it. */
      .states {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        max-width: 720px;
        margin: 0;
        border-top: 1px solid var(--nf-line-rule);
      }
      .state {
        display: grid;
        grid-template-columns: 300px minmax(0, 1fr);
        align-items: center;
        gap: 24px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .state dt {
        background: var(--nf-surface-sheet);
        --naif-tree-pad: 0;
      }
      .state dd {
        margin: 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .state dd b {
        font-weight: 600;
        color: var(--nf-text-primary);
      }
      /* Narrow: the row on top, its words under it. */
      @media (max-width: 600px) {
        .state {
          grid-template-columns: minmax(0, 1fr);
          gap: 6px;
          padding-bottom: 12px;
        }
      }
      .none__panel,
      .menu__panel {
        width: 340px;
        max-width: 100%;
      }
      .readout {
        min-height: 1.4em;
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .failures {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
      }
      .failures > naif-tree-panel {
        width: 340px;
        max-width: 100%;
      }
      /* Figure H: two trees side by side, each as wide as its column. */
      .estate {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
        align-items: start;
        gap: 24px;
      }
      /* Figure I: the markup beside the tree it writes. */
      .written {
        margin: 0;
      }
    `,
  ],
})
export class TreeSection {
  protected readonly hosts = HOSTS_AND_CLUSTERS;
  protected readonly vmCount = n.format(VM_COUNT);
  protected readonly summary = `${countOf(HOSTS_AND_CLUSTERS, 'cluster')} clusters · ${countOf(HOSTS_AND_CLUSTERS, 'host')} hosts`;
  protected readonly total = `${n.format(VM_COUNT)} VMs`;
  protected readonly open = signal<string[] | null>([...HOSTS_OPEN]);
  protected readonly selected = signal<NaifTreeId | null>('vg:DC2.TnD.VG.01');
  protected readonly filter = signal('');
  protected readonly noneFilter = signal('zzz');

  protected readonly guides = GUIDES;
  protected readonly guidesOpen = [...GUIDES_OPEN];
  /** Figure B's rows, column by column: · empty, │ vertical, ├ tee, └ elbow. */
  protected readonly guideNotes: [string, string][] = [
    ['—', 'kök: kolon yok'],
    ['├', 'ardından kardeşi var; dal kapalı'],
    ['└', 'son çocuk; dal açık'],
    ['· ├', 'atası son: onun kolonu boş'],
    ['· │ ├', 'Nodes’un ardından Storage var: │ iner'],
    ['· │ └', 'son host'],
    ['· │ · └', 'yaprak: yatay 24 px, boş ok alanını geçer'],
    ['· └', 'son grup'],
    ['· · └', 'tek çocuk'],
    ['· · · ├', 'yaprak, ardından kardeşi var'],
    ['· · · └', 'son yaprak'],
  ];
  // F · the objects' menu, and branches that come later
  protected readonly lazyNodes = signal<NaifTreeNodeData[]>([
    N('DC3', 'datacenter', {}, [
      N('DC3.Prd.CL.01', 'cluster', { hasChildren: true }),
      N('DC3.TnD.CL.01', 'cluster', { hasChildren: true }),
    ]),
  ]);
  protected readonly lazyOpen = signal<string[] | null>(['DC3']);
  protected readonly menuSaid = signal('');
  protected fetchChildren(node: NaifTreeNodeData): void {
    const hosts = [1, 2, 3].map((k) => N(`${node.id!.slice(0, 3)}-HV-N0${k}`, 'host'));
    setTimeout(() => {
      this.lazyNodes.update((roots) =>
        roots.map((dc) => ({
          ...dc,
          children: dc.children?.map((c) => (c.id === node.id ? { ...c, children: hosts } : c)),
        })),
      );
    }, 900);
  }
  protected did(action: string, node: NaifTreeNodeData): void {
    this.menuSaid.set(`${action}: ${node.label}`);
  }

  // G · a read that failed
  /** What the failed trees' Retry asked; Retry is drawn because the page listens (K-73). */
  protected readonly failedSaid = signal('');
  protected readonly failedRefresh: NaifProblem = {
    kind: 'error',
    source: 'VMM-DC2',
    asOf: new Date(Date.UTC(2026, 11, 1, 10, 46)),
  };
  protected readonly failedFirst: NaifProblem = {
    kind: 'error',
    description: 'VMM-DC2 did not answer. The inventory of DC2 cannot be shown.',
    source: 'VMM-DC2',
    errorKind: 'HTTP 503',
  };

  // H · written as UIStruct writes it
  protected readonly estate: NaifTreeNodeData[] = [
    {
      label: 'DC1',
      icon: 'datacenter',
      expanded: true,
      children: [
        {
          label: 'HV-DC1-N01',
          icon: 'host',
          mode: 'maintenance',
          health: 'warning',
          expanded: true,
          children: [
            { label: 'APP-PRD-01', icon: 'vm', tag: { label: 'new', status: 'accent' } },
            { label: 'APP-PRD-02', icon: 'vm', power: 'off' },
            { label: 'APP-PRD-03', icon: 'vm', reach: 'unreachable' },
          ],
        },
        { label: 'HV-DC1-N02', icon: 'host', hasChildren: true, rollup: { warning: 3 } },
        { label: 'HV-DC1-N03', icon: 'host', mode: 'maintenanceEntering', health: 'unknown' },
      ],
    },
  ];
  protected readonly estateSaid = signal('');
  protected readonly estateMenu = (): NaifMenuItem[] => [
    { label: 'Open' },
    { label: 'Migrate…', icon: 'migrate' },
  ];
  protected readonly estateDrag = (node: NaifTreeNodeData) => node.icon === 'vm';
  protected readonly estateDrop = (_source: NaifTreeNodeData, target: NaifTreeNodeData) =>
    target.icon !== 'host'
      ? false
      : target.mode === 'maintenanceEntering'
        ? `${target.label} is entering maintenance`
        : true;

  // I · the same tree, written as content
  protected readonly writtenOpen = signal(true);
  protected readonly writtenSaid = signal('');
  protected readonly writtenVms = ['APP-TND-010', 'APP-TND-011', 'APP-TND-012'];
  protected readonly writtenMarkup = [
    '<naif-tree aria-label="Estate" framed [nodeMenu]="menu">',
    '  <naif-tree-node label="DC1" icon="datacenter"',
    '                  [(expanded)]="open">',
    '    <naif-tree-node label="HV-DC1-N01" icon="host"',
    '        mode="maintenance" status="warning">',
    '      <naif-tree-node label="APP-PRD-01" icon="vm"',
    '                      (activated)="show()">',
    '        <naif-badge naifTreeTrailing',
    '                    status="accent">new</naif-badge>',
    '      </naif-tree-node>',
    '      <naif-tree-node label="APP-PRD-02" icon="vm"',
    '                      power="off" />',
    '      …',
    '    </naif-tree-node>',
    '    <naif-tree-node label="HV-DC1-N02" icon="host"',
    '        [rollup]="{ warning: 3 }"> … </naif-tree-node>',
    '    …',
    '  </naif-tree-node>',
    '</naif-tree>',
  ].join('\n');

  protected readonly signals = SIGNALS;
  protected readonly signalsOpen = [...SIGNALS_OPEN];
  protected readonly signalNotes = [
    'Açık grup: halka ve sayaç yok',
    'Kapalı dal: sayaç 39',
    'İçeride sorun: halka (warning) + sayaç',
    'Açık dal: sayaç ve halka iner',
    'Kendi durumu: dolu nokta',
    'Kapalı VM: ad geri çekilir',
    'Kendi durumu (critical); yaprakta sayaç yok',
    'İçeride bilinmeyen: kesik halka (K-23)',
    'Kendi durumu ve içeride daha kötüsü: nokta ve halka (D-1)',
    'Kapalı grup: sayaç 1',
  ];
  protected readonly states = STATES.map((s) => ({
    ...s,
    rowState: s.state ? () => s.state ?? null : null,
  }));

  /** The card's object: the selected node, where it lives, how it is. */
  protected readonly chosen = computed(() => {
    const id = this.selected();
    const path = id === null ? null : naifTreePath(HOSTS_AND_CLUSTERS, id);
    const node = path?.at(-1) as InventoryNode | undefined;
    if (!path || !node || !node.kind || !(node.kind in NAIF_KINDS)) return null;
    const above = path.slice(0, -1).filter((p) => p.kind !== 'group');
    const status: NaifStatus | NaifStatusExtra =
      node.status ?? (node.power === 'off' ? 'off' : 'success');
    return {
      kind: node.kind as NaifKind,
      name: node.label,
      context: above.at(-1)?.label ?? '',
      status,
      statusText: node.statusText ?? (node.power === 'off' ? 'Off' : (NORMAL[node.kind] ?? '')),
      info: node.info ?? (node.children ? `${node.children.length} items` : ''),
      path: above.length ? above.map((p) => p.label).join(' / ') : 'Inventory root',
    };
  });
}
