import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifField,
  NaifInput,
  NaifToolbar,
  NaifToolbarCaption,
  NaifToolbarSpacer,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-55: a row of actions over a table, a list or a card. */
@Component({
  selector: 'app-toolbar-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifField,
    NaifInput,
    NaifToolbar,
    NaifToolbarCaption,
    NaifToolbarSpacer,
  ],
  template: `
    <section class="component" id="toolbar" aria-labelledby="toolbar-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Toolbar</div>
      <h2 id="toolbar-h" class="component__title">Araç çubuğu</h2>
      <p class="component__lead">
        Bir tablonun, listenin ya da kartın üstündeki eylemler: sayfanın kendi butonları yan yana,
        tek bir sekme durağı. Oklar butonlar arasında gezer; bir alan oklarını kendi imlecine, bir
        menü açmış buton açtığı şeye bırakır. Seçim varsa en başta “3 selected” seçimin tonunda
        durur, yanındaki × seçimi bırakır. Ayraç sonrakini satırın sonuna yollar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>butonlar arası 4; seçim ile eylemler arası bir <code>line-divider</code>
        </p>
        <p class="nf-note">
          <b>Seçim</b><code>surface-selected</code> plakası, söz meta tipinde, sayı tablo rakamıyla;
          × flat sm buton
        </p>
        <p class="nf-note"><b>Çizgi</b><code>divided</code>: altında <code>line-rule</code></p>
        <p class="nf-note">
          <b>Erişim</b><code>role="toolbar"</code>, adı <code>aria-label</code>; sağdan sola oklar
          döner
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-toolbar</code>; K-55</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir tablonun üstünde"
        description="Sanal makinelerin eylemleri; ayraç yeni makineyi sona yollar, altında sayfanın çizgisi. İkinci satırda üç makine seçili: sayı başta seçimin tonunda, × seçimi bırakır. Shut down imlecin, Migrate klavyenin altında (data-naif-state)."
      >
        <ng-template>
          <div class="stack">
            <naif-toolbar ariaLabel="Virtual machine actions" divided>
              <button naif-button icon="start">Start</button>
              <button naif-button icon="stop">Shut down</button>
              <button naif-button icon="snapshot">Checkpoint</button>
              <naif-toolbar-spacer />
              <span naifToolbarCaption>Updated 11:46</span>
              <button naif-button variant="primary" icon="plus">New VM</button>
            </naif-toolbar>
            <naif-toolbar
              ariaLabel="Selected virtual machine actions"
              [selectionCount]="selected()"
              (cleared)="selected.set(0)"
            >
              <button naif-button icon="start">Start</button>
              <button naif-button icon="stop" data-naif-state="hover">Shut down</button>
              <button naif-button icon="migrate" data-naif-state="focus">Migrate</button>
              <button
                naif-button
                icon="trash"
                disabled
                disabledReason="Requires Compute Operator role"
              >
                Delete
              </button>
            </naif-toolbar>
            @if (!selected()) {
              <button naif-button variant="flat" size="sm" (click)="selected.set(3)">
                Select three again
              </button>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Bir alanla, ve dikey"
        description="Bir süzgeç alanı oklarını imlecine bırakır; ötekiler arasında oklar gezer. Yanında dikey bir araç çubuğu: ↑ ↓ gezer, ayrım çizgisi yanında durur."
      >
        <ng-template>
          <div class="row">
            <naif-toolbar ariaLabel="Host filters">
              <naif-field label="Filter hosts" labelHidden size="sm">
                <input naif-input placeholder="Filter hosts" />
              </naif-field>
              <button naif-button size="sm" icon="filter">Filters</button>
              <button naif-button size="sm" variant="flat" icon="refresh">Refresh</button>
            </naif-toolbar>
            <naif-toolbar ariaLabel="Zoom" orientation="vertical" divided>
              <button
                naif-button
                variant="flat"
                icon="zoom-in"
                iconOnly
                aria-label="Zoom in"
              ></button>
              <button
                naif-button
                variant="flat"
                icon="zoom-out"
                iconOnly
                aria-label="Zoom out"
              ></button>
              <button
                naif-button
                variant="flat"
                icon="fullscreen"
                iconOnly
                aria-label="Fit"
              ></button>
            </naif-toolbar>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifToolbar"
        [rows]="[
          ['naif-toolbar', 'component', '—', 'role=toolbar; içerik sayfanın butonları'],
          ['ariaLabel', 'string', 'Toolbar', 'Çubuğun adı; aria-label özniteliği de olur'],
          ['orientation', 'horizontal · vertical', 'horizontal', 'Okların yönü'],
          ['selectionCount', 'number', '0', '0 üstünde seçim sayısı ve × başta'],
          ['selectionLabel', '(count) => string', 'null', 'Seçimin sözü; boşsa “3 selected”'],
          ['clearLabel', 'string', 'Clear selection', '× butonun adı'],
          ['divided', 'boolean', 'false', 'Altında (dikeyde yanında) sayfanın çizgisi'],
          ['(cleared)', 'void', '—', '× basıldı'],
          ['naif-toolbar-spacer', 'component', '—', 'Sonrakini satırın sonuna yollar'],
          ['[naifToolbarCaption]', 'directive', '—', 'Sessiz bir not, eylemlerden önce'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: grid;
        gap: 24px;
        justify-items: start;
      }
      .stack > naif-toolbar {
        justify-self: stretch;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 32px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ToolbarSection {
  protected readonly selected = signal(3);
}
