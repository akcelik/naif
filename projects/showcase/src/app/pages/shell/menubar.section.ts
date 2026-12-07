import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownItem,
  NaifMenubar,
  NaifMenubarItem,
  NaifMenubarPick,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A console's menus: File, View, Help. */
const CONSOLE_MENUS: NaifMenubarItem[] = [
  {
    id: 'file',
    label: 'File',
    items: [
      { label: 'New virtual machine', icon: 'plus' },
      { label: 'Open console', icon: 'console' },
      { divider: true },
      { label: 'Export inventory', icon: 'download', hint: 'CSV, every host and VM' },
      { label: 'Turn off host', icon: 'power', disabled: true, disabledReason: 'operator only' },
      { divider: true },
      { label: 'Remove from inventory', icon: 'trash', critical: true },
    ],
  },
  {
    id: 'view',
    label: 'View',
    items: [
      { label: 'Density', children: [{ label: 'Comfortable' }, { label: 'Compact' }] },
      { label: 'Refresh', icon: 'refresh' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    items: [{ label: 'Rescan storage', icon: 'storage' }, { label: 'Run health check' }],
  },
  { id: 'help', label: 'Help', items: [{ label: 'Keyboard shortcuts', icon: 'keyboard' }] },
];

/** Decision K-55: an application's menu strip, its menus Naif's own. */
@Component({
  selector: 'app-menubar-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifDropdown, NaifDropdownDivider, NaifDropdownItem, NaifMenubar],
  template: `
    <section class="component" id="menubar" aria-labelledby="menubar-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Menubar</div>
      <h2 id="menubar-h" class="component__title">Menü çubuğu</h2>
      <p class="component__lead">
        Araçla dolu bir konsolun menü şeridi: File, View, Help. Başlıklar flat butonlardır, menüsü
        açık olanın plakası kalır; menüler Naif’in menüsüdür. Çubuk tek sekme durağıdır: ← →
        başlıklar arasında, ↓ menüyü ilk öğesinde, ↑ son öğesinde açar. Açık bir menüde → ve ← komşu
        menüye geçer; alt menüsü olan öğe → ile kendi menüsünü açar. Çalışamayan öğe menüde kalır,
        nedeni sağında yazar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Başlık</b>flat sm buton, 13/400 <code>text-primary</code>; açık olanın
          <code>fill-plate</code> plakası
        </p>
        <p class="nf-note"><b>Menü</b><code>naif-dropdown</code>: sheet + gölge (K-76), 32 px öğe</p>
        <p class="nf-note">
          <b>Erişim</b><code>role="menubar"</code>, başlıklar <code>menuitem</code> +
          <code>aria-haspopup</code>, <code>aria-expanded</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-menubar</code>; K-55</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir konsolun menüleri"
        description="Çubuk canlıdır: bir başlığa basın ya da odaklayıp ↓ deyin. Seçilen öğe çubuğun altında yazar."
      >
        <ng-template>
          <div class="stack">
            <naif-menubar ariaLabel="Console menu" [menus]="menus" (select)="onPick($event)" />
            <p class="said">{{ said() }}</p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Açık File menüsü"
        description="File menüsü açıkken nasıl durur: simgeli öğeler, bir dışa aktarmanın notu, yetkisi olmayana kalan ve nedenini söyleyen öğe, en sonda kritik eylem. Sayfa içinde çizildi (inline)."
      >
        <ng-template>
          <naif-dropdown inline aria-label="File">
            <button naifDropdownItem icon="plus">New virtual machine</button>
            <button naifDropdownItem icon="console">Open console</button>
            <naif-dropdown-divider />
            <button naifDropdownItem icon="download" hint="CSV">Export inventory</button>
            <button naifDropdownItem icon="power" disabled disabledReason="operator only">
              Turn off host
            </button>
            <naif-dropdown-divider />
            <button naifDropdownItem icon="trash" critical>Remove from inventory</button>
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMenubar"
        [rows]="[
          ['naif-menubar', 'component', '—', 'role=menubar; menüleri naif-menu'],
          ['menus', 'NaifMenubarItem[]', 'zorunlu', 'Menüler sırasıyla: id, label, items'],
          ['ariaLabel', 'string', 'Application menu', 'Çubuğun adı; aria-label da olur'],
          ['(select)', 'NaifMenubarPick', '—', 'Bir öğe çalıştı: menü ve öğe (action sonra)'],
          ['NaifMenubarEntry.label', 'string', '—', 'Öğenin sözü'],
          ['NaifMenubarEntry.icon', 'NaifIconKey', '—', '14 px simge'],
          ['NaifMenubarEntry.critical', 'boolean', 'false', 'Geri dönüşsüz eylem'],
          ['NaifMenubarEntry.disabled', 'boolean', 'false', 'Çalışamaz; menüde kalır'],
          [
            'NaifMenubarEntry.disabledReason',
            'string',
            '—',
            'Neden çalışamadığı; yalnız disabled iken yazar (K-64)',
          ],
          [
            'NaifMenubarEntry.hint',
            'string',
            '—',
            'Çalışanda tooltip; çalışamayanda, gerekçe yoksa nedeni (UIStruct)',
          ],
          ['NaifMenubarEntry.divider', 'boolean', 'false', 'Öğe yerine ayırıcı'],
          ['NaifMenubarEntry.children', 'NaifMenubarEntry[]', '—', 'Tek düzey alt menü'],
          ['NaifMenubarEntry.action', '(data) => void', '—', 'Seçilince çalışır'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: grid;
        gap: 16px;
        justify-items: start;
      }
      .said {
        margin: 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class MenubarSection {
  protected readonly menus = CONSOLE_MENUS;
  protected readonly said = signal('Nothing picked yet.');

  protected onPick(pick: NaifMenubarPick): void {
    this.said.set(`${pick.menu.label} → ${pick.item.label}`);
  }
}
