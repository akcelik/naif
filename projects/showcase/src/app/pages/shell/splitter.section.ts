import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifResizeHandle, NaifSplitter, NaifBadge } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-55: two panes and the line between them, which the user moves. */
@Component({
  selector: 'app-splitter-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifResizeHandle, NaifSplitter, NaifBadge],
  template: `
    <section class="component" id="splitter" aria-labelledby="splitter-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Splitter</div>
      <h2 id="splitter-h" class="component__title">Bölücü</h2>
      <p class="component__lead">
        İki bölme ve aralarındaki çizgi; çizgiyi kullanıcı taşır. Bir liste ve ayrıntısı, bölüşü
        kullanıcınındır. Çizgi bir pencere bölücüsüdür: sekme durağı, değeri ilk bölmenin payı; ← →
        bir adım, Home End sınırlar, Enter ilk bölmeyi katlar. Görünüşü kabuğun gezgin kenarıyla
        aynıdır, çünkü aynı tutamaktır: dinlenirken çerçevenin çizgisi, imleç ve sürükleme çizgiyi
        koyulaştırır, klavye hâleyi getirir. Bölücünün sahip olmadığı bir yerleşim (yerleşik bir
        panel, bir satır) aynı tutamağı tek başına alır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Çizgi</b>1 px <code>line-frame</code>; tutamak 7 px, çizgi ortasında
        </p>
        <p class="nf-note">
          <b>Hâller</b>imleç ve sürükleme <code>line-frame-hover</code>; odak hâle
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="separator"</code>, <code>aria-valuenow</code> ilk bölmenin payı;
          katlanınca değer sözü “Collapsed”
        </p>
        <p class="nf-note">
          <b>Kaynak</b>UIStruct <code>strct-splitter</code>, <code>strctResizeHandle</code>; kabuğun
          gezgin kenarı bu tutamağa taşındı; K-55
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Liste ve ayrıntısı"
        description="İlk bölme yüzde 36; çizgiyi sürükleyin ya da odaklayıp oklarla taşıyın. Enter listeyi katlar, bir ok geri getirir. Bölüş sayfanındır: altında yazar."
      >
        <ng-template>
          <naif-splitter
            class="split"
            [(split)]="share"
            [(collapsed)]="folded"
            collapsible
            [min]="20"
            [max]="70"
            gutterLabel="Resize the host list"
          >
            <ul naifPaneStart class="list">
              @for (host of hosts; track host) {
                <li>{{ host }}</li>
              }
            </ul>
            <div naifPaneEnd class="detail">
              <h4 class="detail__name">HV-DC2-N05</h4>
              <naif-badge status="critical">Not responding</naif-badge>
              <p class="detail__words">Last heartbeat 11:42. 14 virtual machines on it.</p>
            </div>
          </naif-splitter>
          <p class="said">Split {{ folded() ? 'collapsed' : share() + ' %' }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Üst üste, piksel olarak"
        description="Dikey bölücü: üstte konsolun çıktısı, altta görev paneli; pay piksel olarak tutulur, 120 ile 260 px arasında."
      >
        <ng-template>
          <naif-splitter
            class="split split--tall"
            orientation="vertical"
            unit="px"
            [(split)]="top"
            [minSize]="120"
            [maxSize]="260"
          >
            <pre naifPaneStart class="out" dir="ltr">
$ Get-ClusterNode -Cluster DC2.TnD.CL.01
HV-DC2-N01  Up
HV-DC2-N05  Down</pre>
            <div naifPaneEnd class="detail">Tasks · 2 running</div>
          </naif-splitter>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Tek başına tutamak, hâlleriyle"
        description="Bir panelin üst kenarı: dinlenen, imlecin altındaki, klavyenin odağındaki tutamak (data-naif-state). Değeri panelin yüksekliğidir."
      >
        <ng-template>
          <div class="handles">
            @for (state of ['', 'hover', 'focus']; track state) {
              <div class="panel">
                <div
                  naifResizeHandle="y"
                  class="panel__edge"
                  aria-label="Resize the task panel"
                  [attr.data-naif-state]="state || null"
                  [(size)]="panel"
                  [min]="120"
                  [max]="480"
                ></div>
                <span class="panel__words">{{ state || 'rest' }}</span>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSplitter"
        [rows]="[
          ['naif-splitter', 'component', '—', 'İki bölme: [naifPaneStart], [naifPaneEnd]'],
          ['split', 'number (model)', '50', 'İlk bölmenin payı: yüzde ya da px'],
          ['min · max', 'number', '15 · 85', 'Payın sınırları, yüzde'],
          ['unit', 'percent · px', 'percent', 'Pay neyle sayılır'],
          ['minSize · maxSize', 'number | null', 'null', 'unit cinsinden sınırlar; min/max’ı ezer'],
          ['collapsible', 'boolean', 'false', 'Enter ya da Space ilk bölmeyi katlar'],
          ['collapsed', 'boolean (model)', 'false', 'Katlı'],
          ['orientation', 'horizontal | vertical', 'horizontal', 'vertical: bölmeler üst üste'],
          ['gutterLabel', 'string', 'Resize panes', 'Çizginin adı'],
          ['collapsedLabel', 'string', 'Collapsed', 'Katlıyken değer sözü'],
          ['step', 'number', '3', 'Bir okun adımı (px’te sekiz katı)'],
          [
            '[naifResizeHandle]',
            'x · y',
            'x',
            'Tek başına tutamak; size (model), min, max, step, collapsible, side',
          ],
          [
            'NAIF_RESIZE_HANDLE_STYLES',
            'string',
            '—',
            'Tutamağın görünüşü; kullanan bileşenin stillerine',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .split {
        height: 240px;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .split--tall {
        height: 360px;
      }
      .list {
        margin: 0;
        padding: 8px 0;
        list-style: none;
      }
      .list > li {
        padding-block: 6px;
        padding-inline: 16px;
        font: var(--nf-type-mono);
        white-space: nowrap;
      }
      .detail {
        display: grid;
        align-content: start;
        gap: 8px;
        padding: 16px;
      }
      .detail__name {
        margin: 0;
        font: var(--nf-type-body);
        font-weight: 600;
      }
      .detail__words,
      .said {
        margin: 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .said {
        margin-top: 12px;
      }
      .out {
        margin: 0;
        padding: 12px 16px;
        font: var(--nf-type-mono);
        white-space: pre-wrap;
      }
      .handles {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
      }
      .panel {
        display: flex;
        flex-direction: column;
        width: 200px;
        max-width: 100%;
        height: 96px;
        background: var(--nf-surface-sheet);
        --naif-resize-line: var(--nf-line-frame);
      }
      .panel__edge {
        flex: none;
      }
      .panel__words {
        padding: 12px 16px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SplitterSection {
  protected readonly share = signal(36);
  protected readonly folded = signal(false);
  protected readonly top = signal(180);
  protected readonly panel = signal(240);
  protected readonly hosts = [
    'HV-DC2-N01',
    'HV-DC2-N02',
    'HV-DC2-N03',
    'HV-DC2-N04',
    'HV-DC2-N05',
    'HV-DC2-N06',
  ];
}
