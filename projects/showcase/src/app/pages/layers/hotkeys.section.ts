import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifField,
  NaifHotkeysService,
  NaifHotkeysHelp,
  NaifInput,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17: the hotkeys, registered in one place, and their help (K-52). */
@Component({
  selector: 'app-hotkeys-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifField, NaifHotkeysHelp, NaifInput],
  template: `
    <section class="component" id="hotkeys" aria-labelledby="hotkeys-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Hotkeys</div>
      <h2 id="hotkeys-h" class="component__title">Klavye kısayolları</h2>
      <p class="component__lead">
        Uygulamanın kısayolları tek yerde kaydedilir; böylece hepsi bir listede görünür. Tek tuşluk
        bir kısayol bir alana yazılırken bekler, Ctrl, ⌘ ya da Alt ile basılan her yerde çalışır.
        Yardım küçük bir penceredir: ? açar ve kapatır, kısayolları gruplarıyla, tuşlarıyla sayar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Biçim</b><code>g</code> · <code>shift+?</code> · <code>ctrl+k</code> ·
          <code>mod+k</code>; mod Ctrl ya da ⌘
        </p>
        <p class="nf-note">
          <b>Yardım</b>440 px pencere (<code>dialog-w-s</code>); grup adı LABEL, tuş plaka
          (<code>fill-plate</code>), mono 12
        </p>
        <p class="nf-note"><b>Öncelik</b>ilk eşleşen alır; başka birinin aldığı tuşa dokunmaz</p>
      </div>

      <app-demo
        letter="A"
        heading="Yardım"
        description="Bu sayfada kayıtlı kısayollar: yardımın kendi tuşu Genel’de, bölümün örnekleri kendi gruplarında. Yerinde ve kipsiz çizildi."
      >
        <ng-template>
          <div class="help">
            <naif-hotkeys-help inline />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="Bu sayfadayken ? yardımı açar ve kapatır; Ctrl Shift M, Alt N ve R örnek eylemleri çalıştırır. R bir alana yazılırken beklemede kalır."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="keyboard" (click)="helpOpen.set(true)">
              Keyboard shortcuts
            </button>
            <naif-field label="Note" labelHidden>
              <input naif-input placeholder="Type here: R waits" />
            </naif-field>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
          <naif-hotkeys-help [(open)]="helpOpen" />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifHotkeysService"
        [rows]="[
          ['register(hotkey)', '() => void', '—', 'Kaydeder; dönen fonksiyon geri alır'],
          ['hotkeys', 'Signal<NaifHotkey[]>', '[]', 'Kayıtlı kısayollar, kayıt sırasıyla'],
          [
            'NaifHotkey',
            '{ combo, description, group?, handler }',
            '—',
            'group yoksa “General” altında',
          ],
        ]"
      />
      <app-api-table
        of="NaifHotkeysHelp"
        [rows]="[
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; ? de açar ve kapatır'],
          ['title', 'string', 'Keyboard shortcuts', 'Başlık ve adı'],
          ['emptyText', 'string', 'No shortcuts registered.', 'Hiç kısayol yokken'],
          ['closeLabel', 'string', 'Close', '× butonunun adı'],
          ['inline', 'boolean', 'false', 'Yerinde çizim; ? tuşunu kaydetmez'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .help {
        max-width: 440px;
      }
      .triggers {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .said {
        min-height: 1.4em;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class HotkeysSection {
  protected readonly helpOpen = signal(false);
  protected readonly said = signal('');

  constructor() {
    const hotkeys = inject(NaifHotkeysService);
    const said = (what: string) => () => this.said.set(`Kısayol: ${what}.`);
    const disposers = [
      hotkeys.register({
        combo: 'mod+shift+m',
        description: 'Live migrate the selected VM',
        group: 'Virtual machines',
        handler: said('Live migrate'),
      }),
      hotkeys.register({
        combo: 'alt+n',
        description: 'New virtual machine',
        group: 'Virtual machines',
        handler: said('New virtual machine'),
      }),
      hotkeys.register({
        combo: 'r',
        description: 'Refresh the view',
        group: 'View',
        handler: said('Refresh'),
      }),
    ];
    inject(DestroyRef).onDestroy(() => disposers.forEach((dispose) => dispose()));
  }
}
