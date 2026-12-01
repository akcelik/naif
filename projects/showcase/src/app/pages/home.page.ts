import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NaifIcon } from 'naif';
import { Girih } from '../ui/girih';

interface Concept {
  id: string;
  name: string;
  rule: string;
  text: string;
}

/**
 * The opening page. Naif's seven principles (spec §2) and its measures, read
 * through the concepts they share with the Turkish and Islamic arts of the
 * line and the book — and with the Sufi path those arts were made beside.
 * Every specimen on it is drawn with the library's own tokens and rules.
 */
@Component({
  selector: 'app-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Girih, NaifIcon, RouterLink],
  template: `
    <div class="page" lang="tr">
      <section class="hero" aria-labelledby="hero-h">
        <div class="hero__text">
          <div class="label">Çizgi dili · altyapı konsolları için</div>
          <h1 id="hero-h">Naif</h1>
          <p class="hero__lead">
            Her kenar tek bir çizgidir. Bir çizginin anlamı kalınlığından değil, tonundan ve
            yerinden gelir. Renk yalnızca bir hâl olduğunda görünür; geri kalan her şey sükûndadır.
          </p>
          <p class="hero__note">
            Türkçede <em>naif</em>, saf ve ince olanı anlatır. Bu kütüphane bir tasarım dilini koda
            aktarır; ölçüsünü hattın, tezhibin ve girihin çizgisinden, ahlâkını da o sanatların
            yanında yürüyen yolun kavramlarından alır.
          </p>
        </div>
        <div class="hero__elif" aria-hidden="true">
          <span class="elif"></span>
          <span class="nokta"></span>
        </div>
      </section>

      <app-girih class="band" [cols]="22" [rows]="2" />

      <section class="concepts" aria-labelledby="concepts-h">
        <div class="label">Kavramlar · spec §2, §5, §9, §21</div>
        <h2 id="concepts-h">İlkeler ve karşılıkları</h2>
        <div class="grid">
          @for (c of concepts; track c.id) {
            <article class="plate" [attr.aria-labelledby]="'c-' + c.id">
              <div class="plate__specimen" aria-hidden="true">
                @switch (c.id) {
                  @case ('elif') {
                    <span class="s-elif"></span>
                  }
                  @case ('nokta') {
                    <span class="s-status"><span class="dot dot--ok"></span>Running</span>
                  }
                  @case ('cetvel') {
                    <span class="s-lines">
                      <span class="l l--rule"></span><span class="l l--frame"></span
                      ><span class="l l--divider"></span><span class="l l--row"></span>
                    </span>
                  }
                  @case ('aher') {
                    <span class="s-surface"
                      ><span class="s-surface__sheet"><span class="s-surface__band"></span></span
                    ></span>
                  }
                  @case ('kunye') {
                    <span class="s-kunye">
                      <span class="tile"><naif-icon name="vg" [size]="15" /></span>
                      <span
                        ><span class="mini-label" lang="en">Volume group · DC2</span
                        ><span class="mini-name">DC2.TnD.VG.01</span></span
                      >
                    </span>
                  }
                  @case ('edep') {
                    <span class="s-edep" lang="en">
                      <span><span class="dot dot--quiet"></span>Online</span>
                      <span><span class="dot dot--quiet"></span>Online</span>
                      <span class="watch"><span class="dot dot--watch"></span>Redirected I/O</span>
                    </span>
                  }
                  @case ('hal') {
                    <span class="s-hal"
                      ><span class="box">Makam</span><span class="box box--hal">Hâl</span></span
                    >
                  }
                  @case ('fakr') {
                    <span class="s-fakr"><span class="box box--empty"></span></span>
                  }
                  @case ('mizan') {
                    <span class="s-mizan">
                      @for (w of [4, 8, 16, 32, 64]; track w) {
                        <span class="bar" [style.width.px]="w"></span>
                      }
                    </span>
                  }
                  @case ('sukun') {
                    <span class="s-sukun">
                      <naif-icon name="chev-r" [size]="12" />
                      <span class="loading"></span>
                    </span>
                  }
                  @case ('kundekari') {
                    <svg class="s-svg" viewBox="0 0 64 40">
                      <path d="M8 8h20v8h-8v16H8zM36 8h20v24H36v-8h8v-8h-8zM28 16h16v8H28z" />
                    </svg>
                  }
                  @case ('girih') {
                    <svg class="s-svg" viewBox="0 0 64 40">
                      <path d="M52 20 32 40 12 20 32 0zM46.1 34.1H17.9V5.9h28.2z" />
                    </svg>
                  }
                }
              </div>
              <div class="plate__label">{{ c.rule }}</div>
              <h3 [id]="'c-' + c.id">{{ c.name }}</h3>
              <p>{{ c.text }}</p>
            </article>
          }
        </div>
      </section>

      <section class="path" aria-labelledby="path-h">
        <app-girih class="path__girih" [cols]="4" [rows]="2" [circles]="true" />
        <div class="path__text">
          <div class="label">Seyr-i süluk · fazlar</div>
          <h2 id="path-h">Yol, makam makam</h2>
          <p>
            Yolcu bir makamı geçmeden ötekine varmaz. Naif de böyle kurulur: önce çizgi ve renk,
            sonra ikon, sonra kontroller, katmanlar, kabuk, veri ve ağaç. Her faz bitince durulur,
            bakılır, sonra yürünür.
          </p>
          <a class="more" routerLink="/durum">Yolun neresindeyiz →</a>
        </div>
      </section>
    </div>
  `,
  styles: `
    .page {
      max-width: 1440px;
      margin: 0 auto;
      padding: 40px clamp(16px, 3vw, 40px) 64px;
    }
    .label {
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-secondary);
    }

    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 160px;
      gap: 40px;
      align-items: end;
      padding-bottom: 28px;
    }
    h1 {
      margin: 10px 0 0;
      font: var(--nf-type-kpi);
      letter-spacing: var(--nf-type-kpi-tracking);
    }
    .hero__lead {
      max-width: 60ch;
      margin: 14px 0 0;
      font: var(--nf-type-value-s);
      font-weight: 400;
      color: var(--nf-text-primary);
    }
    .hero__note {
      max-width: 78ch;
      margin: 14px 0 0;
      color: var(--nf-text-secondary);
    }
    em {
      font-style: italic;
    }

    /* An elif and the dot it is measured in. */
    .hero__elif {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .elif {
      width: 1px;
      height: 168px;
      background: var(--nf-text-primary);
    }
    .nokta {
      width: var(--nf-dot);
      height: var(--nf-dot);
      border-radius: 50%;
      background: var(--nf-text-primary);
    }

    .band {
      height: 96px;
      border-top: 1px solid var(--nf-line-rule);
      border-bottom: 1px solid var(--nf-line-rule);
    }

    .concepts {
      margin-top: 56px;
    }
    h2 {
      margin: 8px 0 0;
      font: var(--nf-type-section);
      letter-spacing: var(--nf-type-section-tracking);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--nf-object-gap);
      margin-top: 24px;
    }
    .plate {
      display: flex;
      flex-direction: column;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
    }
    .plate__specimen {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 112px;
      border-bottom: 1px solid var(--nf-line-row);
      background: var(--nf-surface-ground);
    }
    .plate__label {
      padding: 16px 18px 0;
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    h3 {
      margin: 4px 18px 0;
      font: var(--nf-type-heading);
    }
    .plate p {
      margin: 8px 18px 18px;
      color: var(--nf-text-secondary);
    }

    /* specimens — every one drawn with the library's tokens */
    .dot {
      display: inline-block;
      width: var(--nf-dot);
      height: var(--nf-dot);
      margin-right: 7px;
      border-radius: 50%;
      vertical-align: 1px;
    }
    .dot--ok {
      background: var(--nf-status-ok);
    }
    .dot--quiet {
      background: var(--nf-status-ok);
    }
    .dot--watch {
      background: var(--nf-status-watch);
    }
    .s-elif {
      width: 1px;
      height: 72px;
      background: var(--nf-text-primary);
    }
    .s-status {
      font: var(--nf-type-body);
    }
    .s-lines {
      display: grid;
      gap: 12px;
      width: 60%;
    }
    .l {
      border-top: 1px solid;
    }
    .l--rule {
      border-top-color: var(--nf-line-rule);
    }
    .l--frame {
      border-top-color: var(--nf-line-frame);
    }
    .l--divider {
      margin: 0 18px;
      border-top-color: var(--nf-line-divider);
    }
    .l--row {
      border-top-color: var(--nf-line-row);
    }
    .s-surface {
      width: 70%;
      padding: 12px;
      border: 1px solid var(--nf-line-rule);
      background: var(--nf-surface-ground);
    }
    .s-surface__sheet {
      display: block;
      height: 52px;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
    }
    .s-surface__band {
      display: block;
      height: 14px;
      background: var(--nf-surface-band);
      border-bottom: 1px solid var(--nf-line-row);
    }
    .s-kunye {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .tile {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--nf-glyph-tile);
      height: var(--nf-glyph-tile);
      border: 1px solid var(--nf-line-frame);
      color: var(--nf-text-secondary);
    }
    .mini-label {
      display: block;
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    .mini-name {
      display: block;
      font: var(--nf-type-name);
    }
    .s-edep {
      display: grid;
      gap: 6px;
      font: var(--nf-type-meta);
    }
    .watch {
      color: var(--nf-status-watch);
      font-weight: 500;
    }
    .s-hal {
      display: flex;
      gap: 16px;
    }
    .box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 40px;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
      font: var(--nf-type-meta);
    }
    .box--hal {
      border-color: var(--nf-line-frame-hover);
      background: var(--nf-surface-hover);
    }
    .box--empty {
      width: 96px;
      height: 56px;
    }
    .s-mizan {
      display: grid;
      gap: 6px;
    }
    .bar {
      height: 6px;
      border: 1px solid var(--nf-line-control);
    }
    .s-sukun {
      display: flex;
      align-items: center;
      gap: 16px;
      width: 60%;
      color: var(--nf-text-secondary);
    }
    .loading {
      flex: 1;
      height: 2px;
      background: var(--nf-text-secondary);
    }
    .s-svg {
      width: 96px;
      height: 60px;
    }
    .s-svg path {
      fill: none;
      stroke: var(--nf-text-secondary);
      stroke-width: 1;
      vector-effect: non-scaling-stroke;
    }

    .path {
      display: grid;
      grid-template-columns: 256px minmax(0, 1fr);
      gap: 40px;
      align-items: center;
      margin-top: 64px;
      padding-top: 40px;
      border-top: 1px solid var(--nf-line-rule);
    }
    .path__girih {
      height: 128px;
    }
    .path__text p {
      max-width: 70ch;
      margin: 8px 0 0;
      color: var(--nf-text-secondary);
    }
    .more {
      display: inline-block;
      margin-top: 14px;
      color: var(--nf-accent);
      text-decoration: none;
    }
    .more:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    @media (max-width: 1080px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 720px) {
      .grid,
      .hero,
      .path {
        grid-template-columns: 1fr;
      }
      .hero__elif {
        display: none;
      }
    }
    @media (forced-colors: active) {
      .elif,
      .s-elif,
      .nokta,
      .dot,
      .loading {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class HomePage {
  protected readonly concepts: Concept[] = [
    {
      id: 'elif',
      name: 'Elif',
      rule: 'Tek çizgi kalınlığı',
      text: 'Elif, tek bir dik çizgidir; tasavvuf geleneğinde birliğin harfi sayılır, hattat öteki harflerin boyunu ona göre ölçer. Naif’te her kenar tek bir çizgidir: 1 px. İstisna yalnız üç işarettir: sekme alt çizgisi, ilerleme çizgisi, meter dolgusu.',
    },
    {
      id: 'nokta',
      name: 'Nokta',
      rule: 'Durum = nokta + söz',
      text: 'Hatta ölçü birimi kalemin bıraktığı noktadır; İbn Mukle’den bu yana harfler noktayla ölçülür. Hz. Ali’ye atfedilen bir söze göre bütün mana bir noktada toplanır. Naif’te tek dolu işaret durum noktasıdır: 6 px, yanında daima bir söz.',
    },
    {
      id: 'cetvel',
      name: 'Cetvel',
      rule: 'Dört çizgi görevi',
      text: 'Tezhipte yazıyı çerçeveleyen ince çizgilerin her birinin bir görevi vardır. Naif’te de dört görev, dört ton vardır: sayfayı ayıran rule, nesneyi kapatan frame, içini bölen divider, satırı taşıyan row.',
    },
    {
      id: 'aher',
      name: 'Âher',
      rule: 'Üç yüzey',
      text: 'Hattatın kâğıdı aharlanır: yüzey yazıyı taşır, kendini göstermez; mürekkep ona yavaşça işler. Naif’te üç yüzey vardır: zemin, veri yüzeyi (sheet) ve başlık şeridi (band). Bir butonun üzerine gelindiğinde de ton, mürekkep gibi plakaya işler.',
    },
    {
      id: 'kunye',
      name: 'Künye',
      rule: 'Nesne kendini tanıtır',
      text: 'Bir eserin ve bir kişinin kimlik kaydı künyedir. Naif’te her nesne kendini aynı künyeyle tanıtır: tür glifi, TÜR · BAĞLAM etiketi, ad ve durum.',
    },
    {
      id: 'edep',
      name: 'Edep',
      rule: 'Renk = durum',
      text: 'Tekke kapılarında “Edep yâ Hû” yazardı: ölçülü olmak, yerini bilmek. Naif’te renk edeplidir; normal durum sessizdir, renk ancak bir eşik aşıldığında ya da bir etkileşim olduğunda görünür.',
    },
    {
      id: 'hal',
      name: 'Hâl ve makam',
      rule: 'Durum çerçevede taşınır',
      text: 'Tasavvufta hâl gelip geçendir, makam ise erişilip kalınan yer. Naif’te hover, seçim ve odak birer hâldir: yalnız çerçeveyi, çizgiyi ya da zemin tonunu değiştirir; içerik makamında kalır, yerinden oynamaz.',
    },
    {
      id: 'fakr',
      name: 'Fakr',
      rule: 'Gölge, köşe, süs yok',
      text: 'Derviş fazlalıktan arınır. Naif’te gölge, süs ve yuvarlak köşe yoktur; bir buton bile çizilmez, yalnız bir ton olarak hissedilir. Açılan bir katman bulanıklıkla değil, zeminden 6 px’lik bir paspartuyla ayrılır.',
    },
    {
      id: 'mizan',
      name: 'Mizan',
      rule: 'Ölçü ve aralık',
      text: 'Denge bir ölçüyle kurulur. Naif’in aralığı on sekiz adımlık tek bir ölçektir, 2’den 64’e. Nesnenin içindeki boşluk, nesneler arasındaki boşluktan her zaman küçüktür.',
    },
    {
      id: 'sukun',
      name: 'Sükûn',
      rule: 'Yalnız üç şey hareket eder',
      text: 'Ağacın açılma oku, yükleme çizgisi ve butona yayılan ton: Naif’te yalnız bu üçü hareket eder. Seçim anidir, katmanlar kaymaz, solmaz. Hareketin azaltılması istendiğinde bu üçü de durur.',
    },
    {
      id: 'kundekari',
      name: 'Kündekâri',
      rule: 'Bağımlılık yok',
      text: 'Selçuklu ve Osmanlı ahşabında parçalar çivi ve tutkal kullanılmadan, geçmelerle birbirine kilitlenir. Naif dışarıdan hiçbir paket almaz: katman, ağaç ve grafik kendi parçalarıyla birbirine geçer.',
    },
    {
      id: 'girih',
      name: 'Girih',
      rule: '16’lık ızgara',
      text: 'Girih, cetvel ve pergelle bir ızgara üzerinde kurulur. Naif’in ikonları da 16 × 16 bir ızgarada, her yönden 1.5 birim payla çizilir; kare uç, sivri köşe, yalnız çizgi.',
    },
  ];
}
