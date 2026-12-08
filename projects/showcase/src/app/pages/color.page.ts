import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifButton, NaifThemeSwitcher } from '@akcelik/naif';
import { ApiTable } from '../ui/api-table';
import { Demo } from '../ui/demo';

/** Surfaces, the four line tasks, text, accent and status (spec §4, §6). */
@Component({
  selector: 'app-color-sections',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifThemeSwitcher],
  template: `
    <app-demo
      [level]="2"
      heading="Yüzeyler"
      description="Ground sayfa zemini; sheet bir ton açık veri yüzeyi; band sheet içindeki başlık ve alt bilgi şeridi. Hover ve seçim yalnızca zemin tonunu değiştirir."
    >
      <ng-template>
        <div class="swatches">
          @for (s of surfaces; track s) {
            <div class="swatch">
              <span
                class="chip"
                [class.chip--ground]="s === 'surface-ground'"
                [style.background]="'var(--nf-' + s + ')'"
              ></span>
              <code>--nf-{{ s }}</code>
            </div>
          }
        </div>
      </ng-template>
    </app-demo>

    <app-demo
      [level]="2"
      heading="Dört çizgi görevi"
      description="Rule sayfanın kendi içeriğini ayırır; frame bandın kenarını, kabuğun bölgelerini ve küçük kutuları (tuş, renk örneği, glif) çizer, nesnenin kendisine çizgi çekilmez: nesne zeminden gölgesiyle (sheet-shadow) kalkar (K-80); divider nesnenin içini böler ve kenara değmez (18 px içeride); row sheet içinde kenardan kenara satır çizgisidir. Görünürlük sırası: control → frame-hover → rule-strong → frame → rule → divider → row."
    >
      <ng-template>
        <div class="lines">
          @for (l of lines; track l) {
            <div class="line">
              <span class="stroke" [style.border-top-color]="'var(--nf-' + l + ')'"></span>
              <code>--nf-{{ l }}</code>
            </div>
          }
          <div class="line">
            <span class="stroke stroke--dashed"></span>
            <code>--nf-line-dashed</code>
          </div>
        </div>
        <div class="specimen">
          <div class="specimen__band">Card · shadow</div>
          <div class="specimen__body">Inside an object</div>
          <div class="specimen__divider"></div>
          <div class="specimen__body">A divider stops 18px short of the edge</div>
        </div>
      </ng-template>
    </app-demo>

    <app-demo
      [level]="2"
      heading="Metin, accent ve durum"
      description="Metin üç okunur tonda ve bir pasif tonda; accent yalnızca etkileşim; status-ok, watch ve critical yalnızca durum."
    >
      <ng-template>
        <div class="inks">
          @for (t of inks; track t) {
            <div class="ink" [style.color]="'var(--nf-' + t + ')'">
              <span class="ink__aa">Aa 147</span>
              <code>--nf-{{ t }}</code>
            </div>
          }
          <div class="ink">
            <button naif-button disabled>Live migrate</button>
            <code>--nf-text-disabled</code>
          </div>
        </div>
        <p class="note">
          text-disabled bilerek AA altındadır; yalnız pasif kontrollerde kullanılır (WCAG pasif
          kontrolleri muaf tutar), düz metinde kullanılmaz.
        </p>
      </ng-template>
    </app-demo>

    <app-demo
      [level]="2"
      heading="Tema"
      description="NaifThemeService (UIStruct'ın StrctThemeService'i) seçimi html'e data-theme olarak yazar ve saklar; sistem seçimi özniteliği kaldırır, token'lar işletim sistemini izler. naif-theme-switcher güneşle ayın yuvarlak segmented'ıdır, ayarın kendi biçimi (K-33); üst çubuktaki seçimle aynı hizmeti okur. UIStruct'ın palet noktaları çizilmez: Naif'in tek görünüşü var, setPalette seçimi saklar, ekranda bir şey değiştirmez."
    >
      <ng-template>
        <naif-theme-switcher lang="en" />
      </ng-template>
    </app-demo>

    <app-api-table
      of="NaifThemeService"
      [rows]="[
        ['mode · isDark', 'NaifMode · boolean', 'sistemden', 'Yürürlükteki tema'],
        ['choice', 'light | dark | system', 'system', 'Yapılan seçim'],
        [
          'setMode · toggleMode',
          '(NaifThemeMode) · ()',
          '—',
          'Seçer ve saklar; açıkla koyu arasında çevirir',
        ],
        [
          'palette · palettes · setPalette',
          'NaifPalette · NaifPaletteInfo[] · (NaifPalette)',
          'naif',
          'UIStruct’ın paletleri; saklanır, çizilmez',
        ],
        [
          'naif-theme-switcher',
          'component',
          '—',
          'lightLabel · darkLabel · ariaLabel; tone alınır, çizilmez',
        ],
      ]"
    />
  `,
  styles: `
    code {
      font: var(--nf-type-mono);
      color: var(--nf-text-secondary);
    }
    .swatches {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 16px;
    }
    .swatch {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .chip {
      height: 56px;
    }
    /* The ground on the ground: the one swatch that needs an edge to be seen. */
    .chip--ground {
      border: 1px solid var(--nf-line-rule);
    }
    .lines {
      display: grid;
      gap: 14px;
    }
    .line {
      display: grid;
      grid-template-columns: 1fr 200px;
      align-items: center;
      gap: 16px;
    }
    .stroke {
      border-top: 1px solid;
    }
    .stroke--dashed {
      border-top: 1px dashed var(--nf-line-dashed);
    }
    .specimen {
      margin-top: 24px;
      border: 1px solid transparent;
      background: var(--nf-surface-sheet);
      box-shadow: var(--nf-sheet-shadow);
    }
    .specimen__band {
      padding: 8px 18px;
      background: var(--nf-surface-band);
      border-bottom: 1px solid var(--nf-line-row);
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }
    .specimen__body {
      padding: 14px 18px;
    }
    .specimen__divider {
      margin: 0 18px;
      border-top: 1px solid var(--nf-line-divider);
    }
    .inks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 18px;
    }
    .ink {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .note {
      max-width: 78ch;
      margin: 18px 0 0;
      font: var(--nf-type-meta);
      color: var(--nf-text-secondary);
    }
    .ink__aa {
      font: var(--nf-type-value);
      letter-spacing: var(--nf-type-value-tracking);
    }
  `,
})
export class ColorPage {
  protected readonly surfaces = [
    'surface-ground',
    'surface-sheet',
    'surface-band',
    'surface-hover',
    'surface-selected',
  ];
  protected readonly lines = [
    'line-control',
    'line-frame-hover',
    'line-rule-strong',
    'line-frame',
    'line-rule',
    'line-divider',
    'line-row',
    'line-selected',
  ];
  protected readonly inks = [
    'text-primary',
    'text-secondary',
    'text-tertiary',
    'accent',
    'status-ok',
    'status-watch',
    'status-critical',
  ];
}
