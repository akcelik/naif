import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NaifIcon, NaifIconKey, NaifNav, NaifNavItem } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A sidebar's sections: the inventory, its storage, its networks, its alarms. */
const VIEWS: { id: string; label: string; icon: NaifIconKey; rows: string[] }[] = [
  {
    id: 'hosts',
    label: 'Hosts & clusters',
    icon: 'cl',
    rows: ['DC2.Prd.CL.01', 'HV-DC2-N01', 'HV-DC2-N02', 'HV-DC2-N03'],
  },
  { id: 'storage', label: 'Storage', icon: 'vg', rows: ['VG-PRD-01', 'CSV-01', 'CSV-02'] },
  { id: 'networks', label: 'Networks', icon: 'net', rows: ['VS-Prod', 'VS-Mgmt', 'PG-App-210'] },
  { id: 'alarms', label: 'Alarms', icon: 'alarm', rows: ['3 critical', '5 warning'] },
];

/** UIStruct's strct-nav: the icon tabs at the top of a sidebar (K-61). */
@Component({
  selector: 'app-nav-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifIcon, NaifNav, NaifNavItem],
  template: `
    <section class="component" id="nav" aria-labelledby="nav-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Nav</div>
      <h2 id="nav-h" class="component__title">Yan çubuk sekmeleri</h2>
      <p class="component__lead">
        Bir yan çubuğun başındaki simge sekmeleri: envanter, depolama, ağlar, alarmlar. Her sekme
        rayın görünüm butonunun dilindedir: dururken plakasız, imleçle plaka gelir, gösterilen bölüm
        accent’in soluk plakasında, simgesi accent’te. Hiçbir şey yerinden oynamaz. Sekme bir native
        butondur; adı <code>label</code>, imleçte Naif tooltip’inde de okunur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>32 px kare, aralarında 4 px; şerit kâğıdın kenarından 8 px içeride, altında 1
          px
          <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Hâller</b>imleç <code>fill-plate</code>; gösterilen <code>fill-accent-plate</code> +
          <code>accent</code>; odak hâle (K-14)
        </p>
        <p class="nf-note">
          <b>Erişim</b>native <code>button</code>, gösterilen <code>aria-pressed="true"</code>; adı
          <code>aria-label</code>, native <code>title</code> yok (K-13)
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-nav</code>; K-61</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir yan çubuğun bölümleri"
        description="Şerit canlıdır: bir sekmeye basın ya da Tab ile varıp Enter deyin; altındaki liste o bölümün nesnelerine geçer. Sekmenin adı imleçte Naif tooltip’inde okunur."
      >
        <ng-template>
          <div class="side" lang="en">
            <naif-nav>
              @for (v of views; track v.id) {
                <naif-nav-item
                  [label]="v.label"
                  [active]="view() === v.id"
                  (click)="view.set(v.id)"
                >
                  <naif-icon [name]="v.icon" />
                </naif-nav-item>
              }
            </naif-nav>
            <p class="nf-label side__head">{{ shown().label }}</p>
            <ul class="side__rows">
              @for (row of shown().rows; track row) {
                <li class="side__row">{{ row }}</li>
              }
            </ul>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="Dinlenme, imleç, basılı, gösterilen, gösterilen ve imleç, klavye odağı. İmleç, basış ve odak burada data-naif-state ile sabitlendi; sözlü bir sekmenin adı kendi sözleridir."
      >
        <ng-template>
          <div class="states" lang="en">
            @for (s of states; track s.label) {
              <div class="state">
                <span class="nf-label state__name" lang="tr">{{ s.label }}</span>
                <naif-nav-item label="Storage" [active]="s.active" [attr.data-naif-state]="s.force">
                  <naif-icon name="vg" />
                </naif-nav-item>
              </div>
            }
            <div class="state">
              <span class="nf-label state__name" lang="tr">Sözlü</span>
              <naif-nav-item active>Storage</naif-nav-item>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifNav · NaifNavItem"
        [rows]="[
          ['naif-nav', 'component', '—', 'Sekmelerin şeridi; yuvası sekmeler'],
          ['naif-nav-item', 'component', '—', 'İçinde native button; yuvası simge ya da söz'],
          ['active', 'boolean', 'false', 'Gösterilen bölüm: aria-pressed, accent plakası'],
          ['label', 'string', '—', 'Adı: aria-label ve Naif tooltip; sözlü sekmede gerekmez'],
          ['(click)', 'MouseEvent', '—', 'Butona basış sekmenin tıklamasıdır; Enter ve Space da'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .side {
        width: 240px;
        background: var(--nf-surface-sheet);
      }
      .side__head {
        margin: 0;
        padding: 14px 18px 6px;
      }
      .side__rows {
        margin: 0;
        padding: 0 0 8px;
        list-style: none;
      }
      .side__row {
        padding: 0 18px;
        font: var(--nf-type-control);
        font-weight: 400;
        line-height: var(--nf-menu-item-h);
      }
      .states {
        display: flex;
        flex-wrap: wrap;
        gap: 24px 32px;
      }
      .state {
        display: grid;
        gap: 10px;
        justify-items: start;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class NavSection {
  protected readonly views = VIEWS;
  protected readonly view = signal('hosts');
  protected readonly shown = computed(() => VIEWS.find((v) => v.id === this.view()) ?? VIEWS[0]);
  protected readonly states = [
    { label: 'Dinlenme', active: false, force: null },
    { label: 'İmleç', active: false, force: 'hover' },
    { label: 'Basılı', active: false, force: 'active' },
    { label: 'Gösterilen', active: true, force: null },
    { label: 'Gösterilen · imleç', active: true, force: 'hover' },
    { label: 'Klavye odağı', active: false, force: 'focus' },
  ];
}
