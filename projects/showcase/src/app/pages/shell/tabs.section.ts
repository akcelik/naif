import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  signal,
} from '@angular/core';
import { NaifTab, NaifTabItem, NaifTabPanel, NaifTabs } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/**
 * Documentation only: fixes `data-naif-state` on elements a component drew
 * itself from its inputs (a tab, a crumb), the way a page writes it on a
 * button — `{ selector: 'hover' }`.
 */
@Directive({ selector: '[appForceState]' })
export class ForceState {
  readonly appForceState = input.required<Record<string, string>>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      for (const [selector, state] of Object.entries(this.appForceState()))
        for (const el of Array.from(host.querySelectorAll(selector)))
          el.setAttribute('data-naif-state', state);
    });
  }
}

/** The sections of a volume group page, as in the reference overview. */
export const VG_SECTIONS: NaifTabItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'config', label: 'Configuration' },
  { id: 'csvs', label: 'CSVs', count: 4 },
  { id: 'recs', label: 'Recommendations', count: 1, countStatus: 'warning', countLabel: '1 open' },
  { id: 'perm', label: 'Permissions' },
  { id: 'activity', label: 'Activity History' },
];

/** §10's tabs: the page's sections, a line of words on the ground. */
@Component({
  selector: 'app-tabs-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifTabs, NaifTab, NaifTabPanel, ForceState],
  template: `
    <section class="component" id="tabs" aria-labelledby="tabs-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Tabs</div>
      <h2 id="tabs-h" class="component__title">Sekmeler</h2>
      <p class="component__lead">
        Sayfanın bölümleri: zeminin üstünde bir sıra söz, altında çubuğun kendi çizgisi. Açık bölüm
        çini mavisiyle yazılır ve çizginin üstüne 2 px'lik bir işaret konur; açılan sekmenin sözü
        kalınlaşır ama yanındakiler kımıldamaz, çünkü her söz kalın hâlinin yerini baştan tutar.
        Sayaç sözün yanında sessizce durur; saydığı şey bir bakış istiyorsa durumun rengine geçer ve
        bunu sözle de söyler. Çubuk sığmazsa yana kayar, açık sekmeyi görünürde tutar. Sayfa
        sekmeleri bağlantıdır; aynı sayfada görünüm değiştiren sekmeler tablist olur ve oklarla
        gezilir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>14/400 (<code>type-body</code>), iç boşluk 11 22 10 ve altında 2 px işaret;
          açık sekme 500
        </p>
        <p class="nf-note">
          <b>Çizgi</b>çubuk <code>inset 0 -1px 0 line-rule</code> (§6); işaret 2 px
          <code>accent</code>, bir öğeyle çizilir, odak hâlesiyle birlikte görünür
        </p>
        <p class="nf-note">
          <b>Sayaç</b>mono 12, 8 px sol boşluk, <code>text-tertiary</code>; sorunluysa
          <code>status-watch</code> ya da <code>status-critical</code> ve <code>countLabel</code>
        </p>
        <p class="nf-note">
          <b>Klavye</b>bağlantılar Tab ile, açık olan <code>aria-current="page"</code>; tablist ← →
          Home End, tek sekme durağı
        </p>
        <p class="nf-note">
          <b>Taşma</b>yalnız sığmayınca <code>overflow-x: auto</code>, sütunun kenarında kesilir;
          hâle için çubuğun üstünde ve altında 10 px pay
        </p>
        <p class="nf-note">
          <b>Forced colors</b>çubuk çizgisi <code>border</code>, işaret <code>Highlight</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §6, §15; K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="Sayfa sekmeleri"
        description="Bir birim grubunun bölümleri. Tıklayın: açık sekme değişir, yanındakiler yerinden oynamaz. CSVs'in sayacı sessiz, Recommendations'ınki bir bakış istediği için kehribar. Gerçek sayfada her sekmenin bir link'i ya da href'i olur; burada sayfa değişmesin diye yerinde değişir."
      >
        <ng-template>
          <naif-tabs aria-label="Volume group sections" [items]="sections" [(activeId)]="open" />
          <p class="said" aria-live="polite">
            <span class="said__key" lang="tr">Açık</span>
            <span class="mono">{{ open() }}</span>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="Dinlenen, imlecin altındaki, açık, klavyenin odakladığı, açık ve odakta (işaret ile hâle birlikte), yetkisiz; sonra sayacın üç tonu. Hover ve odak data-naif-state ile sabitlendi. Hiçbir hâlde söz yerinden oynamaz."
      >
        <ng-template>
          <div class="states" inert aria-hidden="true">
            @for (s of states; track s.id) {
              <div class="state">
                <!-- "Sayaç · critical": the tone is the API's English word, so it
                     is uppercased in English (no dotted İ). -->
                @let words = s.name.split(' · ');
                <p class="nf-label state__name" lang="tr">
                  {{ words[0] }}
                  @if (words[1]) {
                    · <span lang="en">{{ words[1] }}</span>
                  }
                </p>
                <naif-tabs
                  [aria-label]="s.name"
                  [items]="[s.tab]"
                  [activeId]="s.active ? s.tab.id : null"
                  [appForceState]="s.force ? { '.naif-tab': s.force } : {}"
                />
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dar çubuk"
        description="Aynı sekmeler 360 px'lik bir sütunda. Çubuk yana kayar; açık sekme sonda olsa da görünürde tutulur. Sayfa kaymaz, yalnız çubuk."
      >
        <ng-template>
          <div class="narrow">
            <naif-tabs
              aria-label="Volume group sections, narrow"
              [items]="sections"
              [(activeId)]="narrowOpen"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Aynı sayfada: tablist"
        description="Görünümü sayfayı değiştirmeden değiştiren sekmeler role=tablist'tir: tek bir sekme durağı, ← → ile gezilir ve açılır, Home ve End uçlara gider. Her panel kendi sekmesine bağlanır (naifTabPanel)."
      >
        <ng-template>
          <naif-tabs
            #capacity
            mode="tablist"
            aria-label="Capacity views"
            [items]="views"
            [(activeId)]="view"
          />
          @switch (view()) {
            @case ('summary') {
              <div class="panel" naifTabPanel="summary" [naifTabPanelOf]="capacity">
                Four CSVs, 24.0 TB in all; 276 GB used.
              </div>
            }
            @case ('trend') {
              <div class="panel" naifTabPanel="trend" [naifTabPanelOf]="capacity">
                Used grew 2.1 GB a day over the last 30 days.
              </div>
            }
            @case ('forecast') {
              <div class="panel" naifTabPanel="forecast" [naifTabPanelOf]="capacity">
                At this rate the 80% limit is more than five years away.
              </div>
            }
          }
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Yerinde yazılan sekmeler"
        description="Sekmeler naif-tab çocuklarıyla da yazılır: her birinin label'ı çubuktaki sözü, içeriği paneli olur; açık olan selectedIndex'tir. Çubuk tablist'tir, okla gezilir. Kilitli sekme ziyaret edilir, açılmaz, gerekçesini tooltip'te söyler. keepAlive kapanan panelin içeriğini sayfada tutar: süzgece yazılan kalır."
      >
        <ng-template>
          <naif-tabs aria-label="VLAN 1200" [(selectedIndex)]="vlanTab" keepAlive>
            <naif-tab label="Summary">
              <p class="panel">Eight hosts on 172.16.75.0/24; MTU 9000.</p>
            </naif-tab>
            <naif-tab label="Addresses">
              <p class="panel">1,204 of 1,254 addresses are free.</p>
            </naif-tab>
            <naif-tab label="Audit" disabled disabledReason="Needs the auditor role">
              <p class="panel">Changes to VLAN 1200.</p>
            </naif-tab>
          </naif-tabs>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTabs"
        [rows]="[
          ['naif-tab', 'content', '—', 'Yerinde yazılan sekmeler: tablist + paneller'],
          ['selectedIndex', 'model<number>', '0', 'Açık naif-tab; tıklama ve oklar da yazar'],
          ['keepAlive', 'boolean', 'false', 'Kapanan panelin içeriği sayfada kalır'],
          ['select(index)', 'method', '—', 'Açar; kilitliyse açmaz'],
          ['items', 'NaifTabItem[]', '[]', 'Ya da sekmeler bir diziden, kimlikle'],
          ['activeId', 'model<string | null>', 'null', 'Açık öğe; tıklama ve oklar da yazar'],
          ['mode', 'links | tablist', 'links', 'Bağlantılı nav ya da tablist + panel'],
          ['aria-label', 'string', 'Sections', 'Çubuğun adı'],
          ['tabId(id) · panelId(id)', 'string', '—', 'Panel bağlamak için kimlikler'],
        ]"
      />
      <app-api-table
        of="NaifTab"
        [rows]="[
          ['naif-tab', 'component', '—', 'Bir sekme ve paneli; içerik açıkken çizilir'],
          ['label', 'string', 'zorunlu', 'Çubuktaki söz'],
          [
            'disabled / disabledReason',
            'boolean / string',
            'false / —',
            'Açılmaz; gerekçe yalnız disabled iken tooltip’te',
          ],
        ]"
      />
      <app-api-table
        of="NaifTabItem"
        [rows]="[
          ['id · label', 'string', '—', 'Kimlik ve söz'],
          ['count', 'number | string', '—', 'Sözden sonra mono sayaç; sayı Intl ile'],
          ['countStatus', 'neutral | warning | critical', 'neutral', 'Sayacın rengi'],
          ['countLabel', 'string', '—', 'Ekran okuyucu için sayacın sözü (1 open)'],
          ['link', 'string | any[]', '—', 'routerLink; href’ten önce gelir'],
          ['href', 'string', '—', 'Düz bağlantı'],
          ['disabled', 'boolean', 'false', 'Açılmaz: aria-disabled; oklar uğrar, açmaz'],
          ['disabledReason', 'string', '—', 'Gerekçe; yalnız disabled iken tooltip’te'],
        ]"
      />
      <app-api-table
        of="naifTabPanel"
        [rows]="[
          ['naifTabPanel', 'string', '—', 'Panelin sekmesinin id’si'],
          ['naifTabPanelOf', 'NaifTabs', '—', 'Sekmenin çubuğu; aria-controls ve aria-labelledby'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .said {
        display: flex;
        gap: 10px;
        margin: 16px 0 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .said__key {
        color: var(--nf-text-secondary);
      }
      .mono {
        font-family: var(--nf-font-mono);
      }
      .states {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 32px 40px;
      }
      .state__name {
        margin-bottom: 10px;
      }
      .narrow {
        width: 360px;
        max-width: 100%;
      }
      .panel {
        padding: 18px 0 0;
        color: var(--nf-text-secondary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class TabsSection {
  protected readonly sections = VG_SECTIONS;
  protected readonly open = signal<string | null>('overview');
  protected readonly narrowOpen = signal<string | null>('activity');
  protected readonly view = signal<string | null>('summary');
  protected readonly vlanTab = signal(0);
  protected readonly views: NaifTabItem[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'trend', label: 'Trend' },
    { id: 'forecast', label: 'Forecast' },
  ];
  protected readonly states: {
    id: string;
    name: string;
    tab: NaifTabItem;
    active?: boolean;
    force?: string;
  }[] = [
    { id: 'rest', name: 'Dinlenme', tab: { id: 'a', label: 'Configuration' } },
    { id: 'hover', name: 'Hover', tab: { id: 'b', label: 'Configuration' }, force: 'hover' },
    { id: 'active', name: 'Açık', tab: { id: 'c', label: 'Overview' }, active: true },
    { id: 'focus', name: 'Odak', tab: { id: 'd', label: 'Configuration' }, force: 'focus' },
    {
      id: 'active-focus',
      name: 'Açık ve odak',
      tab: { id: 'e', label: 'Overview' },
      active: true,
      force: 'focus',
    },
    {
      id: 'off',
      name: 'Yetkisiz',
      tab: {
        id: 'f',
        label: 'Permissions',
        disabled: true,
        disabledReason: 'Requires Storage Admin role',
      },
    },
    { id: 'neutral', name: 'Sayaç', tab: { id: 'g', label: 'CSVs', count: 4 } },
    {
      id: 'warning',
      name: 'Sayaç · warning',
      tab: { id: 'h', label: 'Recommendations', count: 1, countStatus: 'warning' },
    },
    {
      id: 'critical',
      name: 'Sayaç · critical',
      tab: { id: 'i', label: 'Alerts', count: 2, countStatus: 'critical' },
    },
  ];
}
