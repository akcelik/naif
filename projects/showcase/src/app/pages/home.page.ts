import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAIF_BOOT_SCRIPT, NaifButton, NaifCode, NaifIcon, NaifBadge } from '@akcelik/naif';
import { NAIF_NPM, NAIF_README, NAIF_RELEASE, NAIF_REPO, NAIF_VERSION } from '../release';

interface Concept {
  id: string;
  name: string;
  rule: string;
  text: string;
}

/**
 * The serlevha — the opening leaf of the book (decision K-12) — and its
 * lügat: Naif's principles read through the concepts they share with the
 * Turkish and Islamic arts of the book and with the Sufi path those arts were
 * made beside. Every mark in the margin is the library's own component or
 * token, not a picture of one.
 */
@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NaifButton, NaifCode, NaifIcon, NaifBadge, RouterLink],
  template: `
    <article class="home" lang="tr">
      <section class="serlevha leaf" aria-labelledby="naif-h">
        <div>
          <p class="nf-label">Çizgi dili · altyapı konsolları için</p>
          <h1 id="naif-h" class="kpi">Naif</h1>
          <p class="lead">Çizilmez, hissedilir.</p>
          <p class="body">
            Bir kontrolün kenarı yoktur; zeminden bir ton ayrı bir plakadır. Renk ancak bir hâl
            olduğunda konuşur, geri kalan her şey sükûndadır. Naif ölçüsünü hattın ve tezhibin
            kâğıdından, ahlâkını o sanatların yanında yürüyen yolun kavramlarından alır.
          </p>
          <a class="more" href="#kurulum">Kurulum</a>
        </div>
        <div class="hasiye">
          <p class="nf-note">
            <b>naif · sıfat</b>Saf, ince, gösterişsiz. Kendini öne sürmeyen; dokununca hissedilen.
          </p>
          <p class="nf-note">
            <b>hâşiye</b>Kitabın kenarına düşülen not. Bu kitapta ölçüler, token'lar ve kaynaklar
            kenarda durur; metin yalnız anlatır.
          </p>
          <p class="nf-note">
            <b>Sürüm</b><a class="note-link" [href]="release">{{ version }}</a> ·
            <a class="note-link" [href]="repo">GitHub</a> ·
            <a class="note-link" [href]="npm">npm</a>
          </p>
          <div class="specimen" lang="en">
            <button naif-button variant="primary">Live migrate</button>
            <button naif-button>Rescan</button>
            <naif-badge status="success">Running</naif-badge>
          </div>
        </div>
      </section>

      <section class="kurulum leaf" id="kurulum" aria-labelledby="kurulum-h">
        <div>
          <p class="nf-label nf-cetvel">Hâl kuşanmak</p>
          <h2 id="kurulum-h" class="h2">Kendi nüshanız</h2>
          <p class="body">
            Naif bir Angular kütüphanesidir; Angular'dan başka bağımlılığı yoktur, yazı tipleri de
            içindedir. Paketi kurun, temayı stillerin arasına koyun, bileşeni içe aktarıp kullanın.
          </p>
          <ol class="steps">
            <li>
              <p class="step">Paketi kurun.</p>
              <naif-code [code]="install" language="sh" />
            </li>
            <li>
              <p class="step">Temayı <code>angular.json</code>'daki stillere ekleyin.</p>
              <naif-code [code]="themeCss" title="angular.json" language="json" />
            </li>
            <li>
              <p class="step">Bileşeni içe aktarın ve şablonda kullanın.</p>
              <naif-code [code]="use" title="toolbar.ts" language="ts" />
            </li>
            <li>
              <p class="step">
                İsteğe bağlı: kayıtlı tema ve yoğunluk ilk boyamadan önce gelsin diye bu betiği
                <code>index.html</code>'in <code>&lt;head&gt;</code>'ine koyun.
              </p>
              <naif-code [code]="boot" title="index.html" language="html" wrap />
            </li>
          </ol>
          <a class="more" [href]="readme">Kullanımın tamamı README'de</a>
        </div>
        <div class="hasiye">
          <p class="nf-note">
            <b>Sürüm</b><a class="note-link" [href]="release">{{ version }}</a
            >, sürüm notları GitHub'da
          </p>
          <p class="nf-note"><b>Gerekenler</b>Angular 22 ve RxJS 7 (Angular'ın kendisi ister)</p>
          <p class="nf-note">
            <b>Tarayıcılar</b>Chrome ve Edge 120, Firefox 121, Safari 16.4 ve sonrası
          </p>
          <p class="nf-note">
            <b>Giriş noktaları</b><code>&#64;akcelik/naif</code> hepsini açar; her aile kendi
            yolundan da gelir: <code>&#64;akcelik/naif/datagrid</code>
          </p>
          <p class="nf-note">
            <b>Bağlantılar</b><a class="note-link" [href]="repo">GitHub</a> ·
            <a class="note-link" [href]="npm">npm</a>
          </p>
        </div>
      </section>

      <section class="lugat" aria-labelledby="lugat-h">
        <div class="leaf">
          <div>
            <p class="nf-label nf-cetvel">Lügat</p>
            <h2 id="lugat-h" class="h2">Kavramlar ve kuralları</h2>
            <p class="body">
              Her ilke, Türk kitap sanatlarında ve tasavvufta aynı şeyi söyleyen bir kavramla
              okunur. Kavram süs değildir; kuralın adıdır.
            </p>
          </div>
          <div class="hasiye">
            <p class="nf-note">
              <b>Kaynak</b>spec §2 ilkeler, §5 hareket, §9 durum, §21 ikon; kararlar K-6 … K-12,
              K-32
            </p>
          </div>
        </div>
        <dl class="entries">
          @for (c of concepts; track c.id) {
            <div class="entry leaf">
              <dt class="term">
                {{ c.name }}<span class="term__rule">{{ c.rule }}</span>
              </dt>
              <dd class="def">{{ c.text }}</dd>
              <dd class="mark" lang="en">
                @switch (c.id) {
                  @case ('elif') {
                    <span class="m-elif" aria-hidden="true"></span>
                  }
                  @case ('nokta') {
                    <naif-badge status="success">Online</naif-badge>
                    <naif-badge status="warning">Degraded</naif-badge>
                  }
                  @case ('cetvel') {
                    <span class="m-lines" aria-hidden="true">
                      <span class="m-line m-line--rule"></span>
                      <span class="m-line m-line--frame"></span>
                      <span class="m-line m-line--divider"></span>
                      <span class="m-line m-line--row"></span>
                    </span>
                  }
                  @case ('aher') {
                    <span class="m-swatches" aria-hidden="true">
                      <span class="m-swatch m-swatch--ground"></span>
                      <span class="m-swatch m-swatch--sheet"></span>
                      <span class="m-swatch m-swatch--band"></span>
                      <span class="m-swatch m-swatch--plate"></span>
                    </span>
                  }
                  @case ('sems') {
                    <span class="m-icons" aria-hidden="true">
                      <naif-icon name="sun" [size]="16" />
                      <naif-icon name="moon" [size]="16" />
                    </span>
                  }
                  @case ('kunye') {
                    <span class="m-kunye">
                      <span class="m-glyph" aria-hidden="true"><naif-icon name="vg" /></span>
                      <span>
                        <span class="nf-label">Volume group · DC2</span>
                        <span class="m-name">DC2.TnD.VG.01</span>
                      </span>
                    </span>
                  }
                  @case ('edep') {
                    <naif-badge status="success">Healthy</naif-badge>
                    <naif-badge status="critical">Failed</naif-badge>
                  }
                  @case ('hal') {
                    <button naif-button>Rescan</button>
                    <button naif-button data-naif-state="hover">Rescan</button>
                  }
                  @case ('fakr') {
                    <button naif-button data-naif-state="focus">Rescan</button>
                  }
                  @case ('mizan') {
                    <span class="m-scale" aria-hidden="true">
                      @for (w of scale; track w) {
                        <span [style.width.px]="w"></span>
                      }
                    </span>
                  }
                  @case ('sukun') {
                    <span class="m-still" aria-hidden="true">
                      <naif-icon name="chev-r" />
                      <span class="m-loading"></span>
                    </span>
                  }
                  @case ('kundekari') {
                    <code class="m-code">peerDependencies: &#64;angular/*</code>
                  }
                  @case ('girih') {
                    <span class="m-icons" aria-hidden="true">
                      <naif-icon name="vm" [size]="16" />
                      <naif-icon name="host" [size]="16" />
                      <naif-icon name="vg" [size]="16" />
                      <naif-icon name="dc" [size]="16" />
                      <naif-icon name="cl" [size]="16" />
                    </span>
                  }
                }
              </dd>
            </div>
          }
        </dl>
      </section>

      <section class="yol leaf" aria-labelledby="yol-h">
        <div>
          <p class="nf-label nf-cetvel">Seyr-i süluk</p>
          <h2 id="yol-h" class="h2">Yol, makam makam</h2>
          <p class="body">
            Yolcu bir makamı geçmeden ötekine varmaz. Naif de böyle kurulur: önce çizgi ve renk,
            sonra ikon, kontroller, katmanlar, kabuk, veri ve ağaç. Her faz bitince durulur,
            bakılır, sonra yürünür.
          </p>
          <a class="more" routerLink="/durum">Yolun neresindeyiz</a>
        </div>
      </section>
    </article>
  `,
  styles: `
    .home {
      display: block;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 clamp(24px, 6vw, 80px);
    }
    .serlevha {
      padding: clamp(72px, 10vw, 136px) 0 clamp(56px, 8vw, 112px);
    }
    .kpi {
      margin: 18px 0 0;
      font: var(--nf-type-kpi);
      letter-spacing: var(--nf-type-kpi-tracking);
    }
    .lead {
      margin: 20px 0 0;
      font: var(--nf-type-section);
      font-weight: 400;
      letter-spacing: var(--nf-type-section-tracking);
    }
    .body {
      max-width: 58ch;
      margin: 16px 0 0;
      color: var(--nf-text-secondary);
    }
    .hasiye {
      padding-top: 4px;
    }
    .specimen {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      margin-top: 40px;
    }
    .h2 {
      margin: 14px 0 0;
      font: var(--nf-type-section);
      font-weight: 500;
      letter-spacing: var(--nf-type-section-tracking);
    }

    /* The lügat: a term, its rule, its sentence; its mark in the margin. */
    /* Kurulum: four steps, each a sentence and the code to copy. */
    .kurulum {
      padding-top: 40px;
    }
    .steps {
      display: grid;
      gap: 24px;
      max-width: 72ch;
      margin: 32px 0 0;
      padding: 0;
      list-style: none;
      counter-reset: step;
    }
    .steps > li {
      display: grid;
      gap: 10px;
      counter-increment: step;
    }
    .step {
      margin: 0;
      color: var(--nf-text-secondary);
    }
    .step::before {
      content: counter(step) '. ';
      color: var(--nf-text-tertiary);
    }
    .step code {
      font: var(--nf-type-mono);
      color: var(--nf-text-primary);
    }
    .note-link {
      color: inherit;
      text-decoration: none;
    }
    .note-link:hover {
      color: var(--nf-text-primary);
    }
    .lugat {
      padding-top: 120px;
    }
    .entries {
      display: grid;
      gap: 48px;
      margin: 56px 0 0;
    }
    .entry > .term {
      grid-column: 1;
      grid-row: 1;
    }
    .entry > .def {
      grid-column: 1;
      grid-row: 2;
    }
    .entry > .mark {
      grid-column: 2;
      grid-row: 1 / span 2;
      align-self: center;
    }
    .term {
      font: var(--nf-type-name);
    }
    .term__rule {
      margin-left: 10px;
      font: var(--nf-type-small);
      font-style: italic;
      color: var(--nf-text-tertiary);
    }
    .def {
      max-width: 64ch;
      margin: 6px 0 0;
      font: var(--nf-type-meta);
      color: var(--nf-text-secondary);
    }
    .mark {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px 16px;
      margin: 0;
      min-height: 40px;
    }
    @media (max-width: 1080px) {
      .entry > .mark {
        grid-column: 1;
        grid-row: 3;
      }
    }

    .m-elif {
      width: 1px;
      height: 36px;
      background: var(--nf-text-primary);
    }
    .m-lines {
      display: grid;
      gap: 8px;
      width: 64px;
    }
    .m-line {
      border-top: 1px solid;
    }
    .m-line--rule {
      border-top-color: var(--nf-line-rule);
    }
    .m-line--frame {
      border-top-color: var(--nf-line-frame);
    }
    .m-line--divider {
      border-top-color: var(--nf-line-divider);
    }
    .m-line--row {
      border-top-color: var(--nf-line-row);
    }
    .m-swatches {
      display: flex;
      gap: 6px;
    }
    .m-swatch {
      width: 30px;
      height: 30px;
    }
    .m-swatch--ground {
      border: 1px solid var(--nf-line-rule);
      background: var(--nf-surface-ground);
    }
    .m-swatch--sheet {
      background: var(--nf-surface-sheet);
    }
    .m-swatch--band {
      background: var(--nf-surface-band);
    }
    .m-swatch--plate {
      background: var(--nf-fill-plate);
    }
    .m-kunye {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .m-kunye .nf-label {
      display: block;
    }
    .m-glyph {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--nf-glyph-tile);
      height: var(--nf-glyph-tile);
      background: var(--nf-fill-plate);
      color: var(--nf-text-secondary);
    }
    .m-name {
      display: block;
      margin-top: 3px;
      font: var(--nf-type-name);
    }
    .m-scale {
      display: flex;
      align-items: flex-end;
      gap: 6px;
    }
    .m-scale span {
      height: 6px;
      background: var(--nf-fill-plate-pressed);
    }
    .m-still {
      display: flex;
      align-items: center;
      gap: 14px;
      color: var(--nf-text-secondary);
    }
    .m-loading {
      width: 48px;
      height: var(--nf-mark);
      background: var(--nf-accent);
    }
    .m-code {
      font: var(--nf-type-mono);
      color: var(--nf-text-secondary);
    }
    .m-icons {
      display: flex;
      gap: 16px;
      color: var(--nf-text-secondary);
    }

    .yol {
      padding-top: 120px;
    }
    .more {
      display: inline-block;
      margin-top: 18px;
      color: var(--nf-accent);
      text-decoration: none;
    }
    .more::after {
      content: ' →';
    }
    .more:hover {
      color: var(--nf-accent-hover);
    }
    @media (forced-colors: active) {
      .m-elif,
      .m-loading,
      .m-scale span,
      .m-swatch {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class HomePage {
  protected readonly version = NAIF_VERSION;
  protected readonly release = NAIF_RELEASE;
  protected readonly repo = NAIF_REPO;
  protected readonly npm = NAIF_NPM;
  protected readonly readme = NAIF_README;
  protected readonly install = 'npm install @akcelik/naif';
  protected readonly themeCss = '"styles": ["node_modules/@akcelik/naif/styles/naif.css"]';
  protected readonly use = [
    "import { Component } from '@angular/core';",
    "import { NaifButton } from '@akcelik/naif';",
    '',
    '@Component({',
    "  selector: 'app-toolbar',",
    '  imports: [NaifButton],',
    '  template: `<button naif-button variant="primary" icon="plus">Add CSV</button>`,',
    '})',
    'export class Toolbar {}',
  ].join('\n');
  protected readonly boot = `<script>${NAIF_BOOT_SCRIPT}</script>`;
  protected readonly scale = [4, 8, 12, 16, 24, 32, 48, 64];
  protected readonly concepts: Concept[] = [
    {
      id: 'elif',
      name: 'Elif',
      rule: 'tek çizgi',
      text: 'Hattat bütün harflerin boyunu elifle ölçer; tasavvufta elif birliğin harfidir. Naif’te bir çizgi varsa tek kalınlıktadır: 1 px. Kontrollerde çizgi hiç yoktur; çizgi yalnız sayfayı ve tabloyu ölçer.',
    },
    {
      id: 'nokta',
      name: 'Nokta',
      rule: 'durum',
      text: 'Hatta ölçü birimi kalemin bıraktığı noktadır; Hz. Ali’ye atfedilen bir söze göre bütün mana bir noktada toplanır. Naif’te tek dolu işaret durum noktasıdır: 6 px ve yanında daima bir söz.',
    },
    {
      id: 'cetvel',
      name: 'Cetvel',
      rule: 'çizginin görevi',
      text: 'Tezhipte yazıyı çevreleyen ince çizgilerin her birinin bir görevi vardır. Naif’te de dört çizgi, dört görev: sayfayı ayıran, nesneyi kapatan, içini bölen ve satırı taşıyan.',
    },
    {
      id: 'aher',
      name: 'Âher',
      rule: 'yüzey',
      text: 'Hattatın kâğıdı aharlanır: yüzey yazıyı taşır, kendini göstermez; mürekkep ona yavaşça işler. Üç yüzey vardır: zemin, veri yüzeyi, şerit. Buton da bu kâğıttan bir plakadır; üzerine gelindiğinde ton ona mürekkep gibi işler.',
    },
    {
      id: 'sems',
      name: 'Şems ve Kamer',
      rule: 'tema',
      text: 'Şems güneş, Kamer aydır; ay kendi ışığıyla değil, güneşten aldığıyla parlar. Naif’in iki teması da öyledir: Kamer ayrı bir çizim değil, aynı token’ların gece değeridir; her token iki değerini tek satırda taşır. Sistem seçilirse cihazın tercihine uyulur.',
    },
    {
      id: 'kunye',
      name: 'Künye',
      rule: 'kimlik',
      text: 'Bir eserin kimlik kaydı künyedir. Naif’te her nesne kendini aynı künyeyle tanıtır: tür glifi, TÜR · BAĞLAM etiketi, ad ve durum.',
    },
    {
      id: 'edep',
      name: 'Edep',
      rule: 'renk',
      text: 'Tekke kapısında “Edep yâ Hû” yazardı: yerini bilmek. Renk edeplidir; normal durum sessizdir, renk ancak bir eşik aşıldığında ya da bir etkileşimde görünür.',
    },
    {
      id: 'hal',
      name: 'Hâl ve makam',
      rule: 'etkileşim',
      text: 'Hâl gelip geçendir, makam kalınan yer. Hover, seçim ve odak birer hâldir: yalnız tonu değiştirir. İçerik makamında kalır, yerinden oynamaz.',
    },
    {
      id: 'fakr',
      name: 'Fakr',
      rule: 'süssüzlük',
      text: 'Derviş fazlalıktan arınır. Gölge, köşe ve süs yoktur. Yumuşak gölge iki yerdedir: klavye odağının soluk hâlesi ve sayfanın üstünde açılan katmanlar; menü, pencere ve panel sayfadan bir gölgeyle kalkar, çerçeve çizilmez.',
    },
    {
      id: 'mizan',
      name: 'Mizan',
      rule: 'ölçü',
      text: 'Denge bir ölçüyle kurulur. Naif’in aralığı 2’den 64’e on sekiz adımlık tek bir ölçektir; nesnenin içindeki boşluk, nesneler arasındakinden hep küçüktür.',
    },
    {
      id: 'sukun',
      name: 'Sükûn',
      rule: 'hareket',
      text: 'Ağacın açılma oku, yükleme çizgisi ve butonda belirip sönen ton: yalnız bu üçü hareket eder. Seçim anidir; katman kaymaz, solmaz. Azaltılmış hareket istendiğinde üçü de durur.',
    },
    {
      id: 'kundekari',
      name: 'Kündekâri',
      rule: 'bağımsızlık',
      text: 'Kündekâride parçalar çivi ve tutkal olmadan geçmelerle birbirine kilitlenir. Naif Angular’dan başka paket almaz: katman, ağaç ve grafik kendi parçalarıyla birbirine geçer.',
    },
    {
      id: 'girih',
      name: 'Girih',
      rule: 'ızgara',
      text: 'Girih cetvel ve pergelle bir ızgarada kurulur. Naif’in ikonları da 16 × 16 bir ızgarada, her yandan 1.5 birim payla çizilir: kare uç, sivri köşe, yalnız çizgi.',
    },
  ];
}
