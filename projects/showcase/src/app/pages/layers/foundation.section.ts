import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  signal,
  viewChild,
} from '@angular/core';
import { NAIF_LAYER_STYLES, NaifButton, NaifLayer, NaifSide } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17's foundation: the layer as a sheet with its mat, and where it opens. */
@Component({
  selector: 'app-layer-foundation-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton],
  host: { '(document:keydown.escape)': 'closeProbe(true)' },
  template: `
    <section class="component" id="overlay" aria-labelledby="overlay-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Overlay</div>
      <h2 id="overlay-h" class="component__title">Katman</h2>
      <p class="component__lead">
        Açılan her şey sayfaya konmuş bir kâğıttır: veri yüzeyi tonunda, kenarsız. Zeminden tonuyla,
        alttaki çizgilerden paspartuyla ayrılır. Paspartu bulanık bir gölge değil, zemin renginde 6
        px'lik bir boşluktur; altındaki satır çizgilerini keser, böylece açılan panel alttaki
        tablonun parçası gibi okunmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Paspartu</b>6 px, <code>overlay-mat-color</code> = <code>surface-ground</code>; kenar
          yok (K-9)
        </p>
        <p class="nf-note">
          <b>Uzaklık</b>6 px, paspartu kadar; ekranın kenarında karşı yöne döner
        </p>
        <p class="nf-note">
          <b>Katman sırası</b>tarayıcının üst katmanı; yoksa z 1000 · 1100 · 1200 · 1300
        </p>
        <p class="nf-note"><b>Kapanma</b>dışarı basınca, sayfa kayınca; Esc bileşenin kendisi</p>
      </div>

      <app-demo
        letter="A"
        heading="Paspartu"
        description="Bir tablonun üstünde açık bir katman. Satır çizgileri paspartuya varınca kesilir; katmanın kendi kenarı yoktur."
      >
        <ng-template>
          <div class="stage">
            <div class="rows" aria-hidden="true">
              @for (r of rows; track r[0]) {
                <div class="row">
                  <span>{{ r[0] }}</span><span class="mono">{{ r[1] }}</span
                  ><span class="num">{{ r[2] }}</span>
                </div>
              }
            </div>
            <div class="naif-layer naif-layer--inline sample">
              <p class="nf-label sample__head">VM · SQL-PRD-01</p>
              <p class="sample__line">Open console</p>
              <p class="sample__line">Live migrate…</p>
              <p class="sample__line">Create checkpoint</p>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Konum"
        description="Gerçek bir katman: tetikleyiciden paspartu kadar, 6 px uzakta açılır, ekranın kenarında karşı yöne döner. Dışarı basınca, sayfa kayınca ya da Esc ile kapanır ve odak tetikleyiciye döner."
      >
        <ng-template>
          <div class="triggers">
            @for (s of sides; track s.side) {
              <button
                naif-button
                [attr.aria-expanded]="probeSide() === s.side"
                aria-controls="layer-probe"
                (click)="toggleProbe($event, s.side)"
              >
                {{ s.label }}
              </button>
            }
          </div>
        </ng-template>
      </app-demo>
      <div #probe id="layer-probe" class="naif-layer probe" lang="tr" hidden>
        <p class="probe__text">
          6 px uzakta, <code>{{ placedSide() }}</code> tarafında. Ekranın kenarına yaklaşınca karşı
          yöne döner.
        </p>
      </div>

      <app-api-table
        of="NaifLayer"
        [rows]="[
          ['NAIF_LAYER_STYLES', 'string', '—', 'Katmanın görünüşü: sheet + paspartu; .naif-layer'],
          [
            'new NaifLayer(panel, opts)',
            'class',
            '—',
            'Paneli üst katmanda açar, tetikleyicinin yanına koyar',
          ],
          ['opts.anchor', '() => Element', '—', 'Tetikleyici; içeride sayılır'],
          [
            'opts.placement',
            'NaifPlacement',
            'below · start · 4',
            'side, align, offset, margin, matchWidth',
          ],
          ['opts.dismiss', '(reason) => void', '—', 'outside | scroll; Esc bileşenin işidir'],
          ['opts.inside', '() => Element[]', '—', 'İçeride sayılan başka öğeler (alt menü)'],
          ['opts.closeOnScroll', 'boolean', 'true', 'false: kayınca kapanmaz, izler'],
          ['naifPlace(anchor, size, view, p)', 'function', '—', 'Saf hesap: top, left, side'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    NAIF_LAYER_STYLES,
    `
      .stage {
        position: relative;
        max-width: 720px;
        height: 260px;
      }
      .rows {
        background: var(--nf-surface-sheet);
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr 64px;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .mono {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .num {
        text-align: right;
      }
      .sample {
        position: absolute;
        top: 62px;
        right: 48px;
        width: 240px;
        padding: 6px 0;
      }
      .sample__head {
        padding: 6px 12px 8px;
      }
      .sample__line {
        margin: 0;
        padding: 0 12px;
        line-height: var(--nf-menu-item-h);
      }
      .triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .probe {
        width: 280px;
      }
      .probe__text {
        margin: 0;
        padding: 12px 14px;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class LayerFoundationSection implements OnDestroy {
  protected readonly rows = [
    ['CBS-APP-01', 'HV-DC2-N01', '34%'],
    ['SQL-PRD-01', 'HV-DC2-N03', '71%'],
    ['MQ-PRD-01', 'HV-DC2-N04', '12%'],
    ['RPT-PRD-02', 'HV-DC2-N02', '22%'],
    ['WEB-DMZ-03', 'HV-DC2-N02', '—'],
    ['BATCH-NGT-07', '—', '—'],
  ];
  protected readonly sides: { side: NaifSide; label: string }[] = [
    { side: 'below', label: 'Altta aç' },
    { side: 'above', label: 'Üstte aç' },
    { side: 'after', label: 'Sonda aç' },
  ];
  protected readonly probeSide = signal<NaifSide | null>(null);
  protected readonly placedSide = signal<string>('below');
  private readonly probe = viewChild.required<ElementRef<HTMLElement>>('probe');
  private trigger: HTMLElement | null = null;
  private layer: NaifLayer | null = null;

  constructor() {
    afterNextRender(() => {
      this.layer = new NaifLayer(this.probe().nativeElement, {
        anchor: () => this.trigger,
        dismiss: () => this.closeProbe(false),
      });
    });
  }

  protected toggleProbe(event: Event, side: NaifSide): void {
    const button = event.currentTarget as HTMLElement;
    if (this.probeSide() === side) {
      this.closeProbe(false);
      return;
    }
    this.layer?.close();
    this.trigger = button;
    this.layer = new NaifLayer(this.probe().nativeElement, {
      anchor: () => this.trigger,
      placement: { side },
      dismiss: () => this.closeProbe(false),
    });
    this.probeSide.set(side);
    const placed = this.layer.open();
    this.placedSide.set(placed?.side ?? side);
  }

  /** Esc closes and gives focus back to what opened it. */
  protected closeProbe(returnFocus: boolean): void {
    if (!this.probeSide()) return;
    this.layer?.close();
    this.probeSide.set(null);
    if (returnFocus) this.trigger?.focus();
  }

  ngOnDestroy(): void {
    this.layer?.destroy();
  }
}
