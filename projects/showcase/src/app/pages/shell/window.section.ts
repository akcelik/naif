import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NaifButton, NaifBadge, NaifWindow, NaifWindowBounds, NaifWindowDock } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-55: work that lives in a window beside the page. */
@Component({
  selector: 'app-window-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifBadge, NaifWindow, NaifWindowDock],
  template: `
    <section class="component" id="window" aria-labelledby="window-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Window</div>
      <h2 id="window-h" class="component__title">Pencere</h2>
      <p class="component__lead">
        Sayfanın yanında yaşayan iş: operatör gezinirken bir makinenin konsolu açık kalır. Pencere
        taşınır, boyutlanır, küçülür ve rıhtımdan geri gelir. Diyalog sayfayı durdurur, çekmece bir
        kenara iğnelidir; ikisi de pencere değildir. Pencere bir katmandır: sheet ve paspartusu,
        başlık çubuğu bir şerit. Modal değildir, odağı tutmaz; Esc onu kapatmaz, küçültür. En son
        basılan öbürlerinin üstüne çıkar, menülerin ve tooltip’lerin altında kalır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Başlık</b><code>surface-band</code>, 40 px, altında <code>line-row</code>; ad 14/600;
          denetimler flat sm simge butonları, adları tooltip’te
        </p>
        <p class="nf-note">
          <b>Taşıma</b>başlıktan imleçle ya da Alt+oklar (Shift 64 px); başlık hiçbir zaman ekrandan
          çıkmaz
        </p>
        <p class="nf-note">
          <b>Boyut</b>dört köşe tutamağı, odakta içe dönük hâle; en az 480 × 320
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="dialog"</code>, <code>aria-modal="false"</code>; açılınca odak
          başlıkta, kapanınca geldiği yere
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-window</code>; K-55</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir makinenin konsolu"
        description="Koyu tutulan bir konsol penceresi: başlıkta durumu, yanında bir eylem, altta bağlantının satırı. Sayfa içinde çizildi (inline); köşe tutamakları ve denetimler canlı. Küçültün: rıhtımda bir çip olur."
      >
        <ng-template>
          <div class="frame">
            <naif-window
              inline
              title="SQL-PRD-01"
              icon="console"
              palette="dark"
              [(open)]="consoleOpen"
              [(minimized)]="consoleMin"
              [(bounds)]="consoleBounds"
              [minWidth]="280"
              [minHeight]="200"
              [labels]="{ minimizeHint: 'Minimize — the session stays connected' }"
            >
              <naif-badge naifWindowTitleMeta status="success">Running</naif-badge>
              <button naifWindowActions naif-button variant="flat" size="sm">Ctrl+Alt+Del</button>
              <pre class="screen" dir="ltr">
Windows Server 2025 Datacenter
SQL-PRD-01 login: _</pre>
              <span naifWindowStatus>Connected · 1280 × 800 · Enhanced session</span>
            </naif-window>
          </div>
          @if (!consoleOpen()) {
            <button naif-button size="sm" (click)="consoleOpen.set(true)">
              Open the console again
            </button>
          }
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Rıhtım"
        description="Küçültülen pencereler rıhtımda bekler: çip pencereyi geri getirir, × onu kapatır. Aşağıdaki iki pencere küçültülmüş başlar; Şekil A’daki konsolu küçültürseniz o da buraya gelir."
      >
        <ng-template>
          <div class="dock">
            <naif-window-dock />
            @if (!dockWindows()) {
              <span class="said">Nothing minimized.</span>
            }
          </div>
          <naif-window
            title="APP01"
            [(open)]="app01"
            [minimized]="true"
            [bounds]="{ x: 120, y: 120, width: 640, height: 400 }"
          >
            <p class="body">The console of APP01.</p>
          </naif-window>
          <naif-window
            title="Cluster validation report"
            [(open)]="report"
            [minimized]="true"
            [bounds]="{ x: 180, y: 160, width: 640, height: 420 }"
          >
            <p class="body">23 tests passed, 1 warning.</p>
          </naif-window>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifWindow"
        [rows]="[
          ['naif-window', 'component', '—', 'Modal olmayan pencere; içerik gövdesi'],
          [
            'open · minimized · maximized',
            'boolean (model)',
            'false',
            'Ekranda, rıhtımda, ekranı dolduruyor',
          ],
          [
            'bounds',
            'NaifWindowBounds | null (model)',
            'null',
            'Yer ve boyut, px; null: kendi yerini seçer',
          ],
          ['title', 'string', '—', 'Başlık ve pencerenin adı'],
          ['heading', 'string', '—', 'UIStruct adı; title verilmezse okunur'],
          ['icon', 'NaifIconKey', '—', 'Başlıktan önce simge'],
          ['resizable', 'boolean', 'true', 'Köşe tutamakları'],
          ['minWidth · minHeight', 'number', '480 · 320', 'En küçük boyut'],
          ['palette', 'inherit · dark · light', 'inherit', 'İçinde tutulan renk şeması'],
          ['closeOnOutside', 'none · minimize', 'none', 'Dışarıya basınca'],
          ['labels', 'Partial<NaifWindowLabels>', '{}', 'Denetimlerin sözleri ve ipuçları'],
          [
            'resizeLabel',
            '(corner) => string',
            'null',
            'Tutamağın adı; boşsa “Resize (south-east)”',
          ],
          ['data', 'unknown', 'null', 'Rıhtım çipinin şablonuna gider'],
          ['titleDblclick', 'maximize · none', 'maximize', 'Başlığa çift tık'],
          ['inline', 'boolean', 'false', 'Sayfa içinde; belge ve test için'],
          [
            '(closed) · (titleDblclicked) · (outsidePointer)',
            'output',
            '—',
            'Kapandı; çift tık; dışarıya basış (cancel ile durdurulur)',
          ],
          [
            '[naifWindowTitleMeta] · [naifWindowActions] · [naifWindowStatus]',
            'slot',
            '—',
            'Başlıkta durum, eylemler; altta durum satırı',
          ],
          [
            'naif-window-dock',
            'component',
            '—',
            'Rıhtım: label, closeLabel, restoreLabel, restoreMode, (restoreRequest)',
          ],
          [
            'ng-template[naifWindowDockItem]',
            'directive',
            '—',
            'Çipin içeriği; bağlam pencere ve data',
          ],
          [
            'minimize() · restore() · close() · raise()',
            'method',
            '—',
            'Rıhtıma; rıhtımdan geri; kapat; öteki pencerelerin üstüne',
          ],
          [
            'NaifWindowService',
            'service',
            '—',
            'windows (signal), minimized; register(w), unregister(w); raise(): sıradaki üst sıra',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .frame {
        min-width: 0;
        max-width: 100%;
        padding: var(--nf-overlay-mat);
      }
      .screen {
        margin: 0;
        padding: 16px;
        font: var(--nf-type-mono);
        white-space: pre-wrap;
      }
      .dock {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px;
        min-height: 40px;
        padding-block: 4px;
        padding-inline: 10px;
        border-top: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-sheet);
      }
      .said,
      .body {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .body {
        margin: 0;
        padding: 16px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class WindowSection {
  protected readonly consoleOpen = signal(true);
  protected readonly consoleMin = signal(false);
  protected readonly consoleBounds = signal<NaifWindowBounds | null>({
    x: 0,
    y: 0,
    width: 640,
    height: 320,
  });
  protected readonly app01 = signal(true);
  protected readonly report = signal(true);
  protected readonly dockWindows = computed(
    () => this.app01() || this.report() || this.consoleMin(),
  );
}
