import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifBreadcrumb, NaifCrumb } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from './tabs.section';

/** The way to a volume group, as in the reference overview. Links stay on this page. */
export const VG_TRAIL: NaifCrumb[] = [
  { label: 'DC2', link: '/kabuk' },
  { label: 'Storage', link: '/kabuk' },
  { label: 'Volume groups', link: '/kabuk' },
];

/** §10's breadcrumb: where the page stands, from the top. */
@Component({
  selector: 'app-breadcrumb-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifBreadcrumb, ForceState],
  template: `
    <section class="component" id="breadcrumb" aria-labelledby="breadcrumb-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Breadcrumb</div>
      <h2 id="breadcrumb-h" class="component__title">Breadcrumb</h2>
      <p class="component__lead">
        Sayfanın nerede durduğu, en üstten: veri merkezi, depolama, grup, nesne. Nesne sayfasının
        beş parçasının ilkidir; zeminin üstünde, meta boyutunda ve en soluk mürekkeple yazılır,
        çünkü okunmak için değil yön bulmak için oradadır. Bağlantıların altı çizilmez; imleç onları
        koyulaştırır, klavye çevrelerine hâleyi koyar. Son halka sayfanın kendisidir: bağlantı
        değil, bir ton koyu bir sözdür. Uzun bir iz ortasını katlar; katlanan halkalar bir menüde
        bekler. Nesne taşınsa da iz yeni yerini gösterir, çünkü adres yola değil nesnenin kimliğine
        bağlıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>12.5 (<code>type-meta</code>), <code>text-tertiary</code>; ayırıcı
          <code>/</code>, iki yanında 8 px; altında 18 px
        </p>
        <p class="nf-note">
          <b>Hâller</b>hover <code>text-primary</code>; klavye odağı hâle (K-14); sayfanın kendisi
          <code>text-secondary</code>, bağlantı değil
        </p>
        <p class="nf-note">
          <b>Uzun iz</b><code>max</code> (5) halkayı aşınca: ilki, "…" menüsü, sonuncular; sığmayan
          ikinci satıra iner
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>nav aria-label="Breadcrumb"</code> içinde <code>ol</code>; ayırıcı
          <code>aria-hidden</code>; son halka <code>aria-current="page"</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §18; K-14</p>
      </div>

      <app-demo
        letter="A"
        heading="İz"
        description="Bir birim grubunun sayfası: veri merkezi, depolama, gruplar, sonra sayfanın kendisi. Bağlantılar bu örnekte aynı sayfaya gider."
      >
        <ng-template>
          <naif-breadcrumb [items]="trail" current="DC2.TnD.VG.01" />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hâller"
        description="DC2 dinleniyor, Storage imlecin altında, Volume groups klavyenin odağında, DC2.TnD.VG.01 sayfanın kendisi. Hover ve odak data-naif-state ile sabitlendi."
      >
        <ng-template>
          <naif-breadcrumb
            aria-label="Breadcrumb states"
            [items]="trail"
            current="DC2.TnD.VG.01"
            [appForceState]="{ 'li:nth-child(2) a': 'hover', 'li:nth-child(3) a': 'focus' }"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Uzun iz"
        description="Bir sanal diskin yolu yedi halkadır; beşi aşan iz ortasını katlar. “…” bir menü açar, katlanan halkalar orada sırasıyla durur. Altında katlanmayan aynı iz dar bir sütunda: sığmayan halkalar ikinci satıra iner."
      >
        <ng-template>
          <naif-breadcrumb
            aria-label="Folded breadcrumb"
            [items]="long"
            current="SQL-PRD-01.vhdx"
          />
          <div class="narrow">
            <naif-breadcrumb
              aria-label="Wrapped breadcrumb"
              [items]="long"
              current="SQL-PRD-01.vhdx"
              [max]="0"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifBreadcrumb"
        [rows]="[
          ['items', 'NaifCrumb[]', '—', 'Sayfanın üstündeki halkalar, en üstten (zorunlu)'],
          ['current', 'string', '—', 'Sayfanın kendisi; son halka, aria-current=page'],
          ['max', 'number', '5', 'Bu kadar halkayı aşınca orta katlanır; 0 katlamaz'],
          ['aria-label', 'string', 'Breadcrumb', 'nav’ın adı'],
          ['foldLabel', 'string', 'More levels', '“…” düğmesinin adı'],
        ]"
      />
      <app-api-table
        of="NaifCrumb"
        [rows]="[
          ['label', 'string', '—', 'Halkanın adı'],
          ['link', 'string | any[]', '—', 'routerLink; href’ten önce gelir'],
          ['href', 'string', '—', 'Düz bağlantı; ikisi de yoksa yalnız ad'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .narrow {
        width: 320px;
        max-width: 100%;
        margin-top: 32px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class BreadcrumbSection {
  protected readonly trail = VG_TRAIL;
  protected readonly long: NaifCrumb[] = [
    { label: 'DC2', link: '/kabuk' },
    { label: 'DC2.TnD.CL.01', link: '/kabuk' },
    { label: 'Storage', link: '/kabuk' },
    { label: 'Volume groups', link: '/kabuk' },
    { label: 'DC2.TnD.VG.01', link: '/kabuk' },
    { label: 'Volume1', link: '/kabuk' },
  ];
}
