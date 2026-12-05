import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifContextMenu,
  NaifIcon,
  NaifList,
  NaifListAction,
  NaifListItem,
  NaifListLead,
  NaifListMeta,
  NaifMenu,
  NaifMenuDivider,
  NaifMenuItem,
  NaifMenuTrigger,
  NaifSheet,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17's menu: the actions of an object, a sheet laid over the table. */
@Component({
  selector: 'app-menu-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifIcon,
    NaifMenu,
    NaifMenuItem,
    NaifMenuDivider,
    NaifMenuTrigger,
    NaifContextMenu,
    NaifSheet,
    NaifList,
    NaifListItem,
    NaifListLead,
    NaifListMeta,
    NaifListAction,
    NaifBadge,
  ],
  template: `
    <section class="component" id="menu" aria-labelledby="menu-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Menu</div>
      <h2 id="menu-h" class="component__title">Menü</h2>
      <p class="component__lead">
        Bir nesnenin eylemleri, tablonun üstüne konmuş bir kâğıtta. Başta kimin için olduğu yazar;
        eylemler gruplarla ayrılır, tehlikeli olan en sondadır. Yetkisi olmayan eylem saklanmaz:
        soluk durur ve nedenini sağda söyler. İmleç satırı tonlar, klavye içine ince bir çizgi
        çeker; hiçbir şey yerinden oynamaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>öğe 32 px, yanlardan 12; ikon 14 + 10 px; yazı 13/400; genişlik 200–320 px
        </p>
        <p class="nf-note"><b>Ayırıcı</b><code>line-divider</code>, iki yandan 12 px içeride</p>
        <p class="nf-note">
          <b>Hâller</b>hover <code>surface-hover</code>; klavye içte 1 px <code>accent</code>;
          tehlikeli <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Yetkisiz</b><code>aria-disabled</code>, <code>text-disabled</code>; gerekçe sağda,
          odaklanabilir
        </p>
        <p class="nf-note">
          <b>Klavye</b>↑ ↓ döner · Home End · harf · Enter çalıştırır · Esc kapatır, odak
          tetikleyiciye · → alt menü, ← geri
        </p>
        <p class="nf-note">
          <b>Sağ tık</b>aynı menü imleçte; paspartunun köşesi imlece değer, kenarda öbür yana döner.
          Shift+F10, Menu tuşu odaktakinin yanında. Hep görünür bir tetikleyicinin kısayolu (K-46)
        </p>
        <p class="nf-note">
          <b>Tarayıcının</b>seçili metinde, alanda ve Shift'le sağ tıkta tarayıcının menüsü kalır
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Satır eylemleri"
        description="Bir VM satırının menüsü, açık: başta bağlam, sağda kısayol, ayırıcılarla gruplar; tehlikeli eylem son grupta, yetkisiz eylem gizlenmeden nedeniyle. Hover ve klavye odağı burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="stage">
            <div class="rows" aria-hidden="true">
              <div class="row row--head">
                <span>Name</span><span>Host</span><span class="num">CPU</span><span></span>
              </div>
              @for (r of rows; track r[0]) {
                <div class="row" [class.row--on]="r[0] === 'SQL-PRD-01'">
                  <span>{{ r[0] }}</span><span class="mono">{{ r[1] }}</span
                  ><span class="num">{{ r[2] }}</span
                  ><span class="more">
                    @if (r[0] === 'SQL-PRD-01') {
                      <naif-icon name="more" [size]="14" />
                    }
                  </span>
                </div>
              }
            </div>
            <div class="stage__menu">
              <naif-menu inline context="VM · SQL-PRD-01">
                <button naif-menu-item icon="console" shortcut="Ctrl+↵">Open console</button>
                <button naif-menu-item icon="migrate" data-naif-state="hover">Live migrate…</button>
                <button naif-menu-item icon="ckpt" data-naif-state="focus">
                  Create checkpoint
                </button>
                <naif-menu-divider />
                <button naif-menu-item icon="tune">Apply IS policy</button>
                <naif-menu-divider />
                <button naif-menu-item icon="power" danger>Shut down…</button>
                <button naif-menu-item icon="stop" disabledReason="operator only">Turn off</button>
              </naif-menu>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Öğenin hâlleri"
        description="Dinlenen, imlecin altındaki, klavyenin odakladığı, tehlikeli, yetkisiz ve sağında kısayol ya da not taşıyan öğe. İçerik hiçbir hâlde yerinden oynamaz."
      >
        <ng-template>
          <div class="states">
            @for (s of states; track s.id) {
              <div class="state">
                <p class="nf-label state__name" lang="tr">{{ s.label }}</p>
                <naif-menu inline [attr.aria-label]="s.label">
                  <button
                    naif-menu-item
                    [icon]="s.icon"
                    [danger]="s.danger"
                    [disabledReason]="s.reason"
                    [shortcut]="s.shortcut"
                    [note]="s.note"
                    [attr.data-naif-state]="s.force"
                  >
                    {{ s.words }}
                  </button>
                </naif-menu>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Canlı"
        description="Gerçek bir menü. Tıklayın ya da odaklayıp ↓'ye basın: odak ilk öğeye gider. Live migrate to → ile ya da imleçle yanında bir alt menü açar; ← ve Esc geri götürür. Bir eylem çalışınca menü kapanır, odak tetikleyiciye döner."
      >
        <ng-template>
          <div class="live">
            <button
              naif-button
              variant="ghost"
              icon="more"
              iconOnly
              aria-label="Actions for SQL-PRD-01"
              [naifMenuTrigger]="actions"
            ></button>
            <button naif-button icon="chev-d" iconPosition="end" [naifMenuTrigger]="bulk">
              Actions · 3 VMs
            </button>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son eylem</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
          <naif-menu #actions context="VM · SQL-PRD-01">
            <button naif-menu-item icon="console" shortcut="Ctrl+↵" (click)="ran('Open console')">
              Open console
            </button>
            <button naif-menu-item icon="migrate" [naifSubmenu]="hosts">Live migrate to</button>
            <button naif-menu-item icon="ckpt" (click)="ran('Create checkpoint')">
              Create checkpoint
            </button>
            <naif-menu-divider />
            <button naif-menu-item icon="tune" (click)="ran('Apply IS policy')">
              Apply IS policy
            </button>
            <naif-menu-divider />
            <button naif-menu-item icon="power" danger (click)="ran('Shut down…')">
              Shut down…
            </button>
            <button
              naif-menu-item
              icon="stop"
              disabledReason="operator only"
              (click)="ran('Turn off')"
            >
              Turn off
            </button>
          </naif-menu>
          <naif-menu #hosts aria-label="Live migrate to">
            @for (h of targets; track h.name) {
              <button
                naif-menu-item
                icon="host"
                [disabledReason]="h.reason"
                [note]="h.note"
                (click)="ran('Live migrate to ' + h.name)"
              >
                {{ h.name }}
              </button>
            }
          </naif-menu>
          <naif-menu #bulk context="3 VMs">
            <button naif-menu-item icon="start" (click)="ran('Start 3 VMs')">Start</button>
            <button naif-menu-item icon="ckpt" (click)="ran('Create 3 checkpoints')">
              Create checkpoint
            </button>
            <naif-menu-divider />
            <button naif-menu-item icon="power" danger (click)="ran('Shut down 3 VMs…')">
              Shut down…
            </button>
          </naif-menu>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sağ tık: aynı menünün kısayolu"
        description="Bir satıra sağ tıklayın: satırın ⋯ menüsü imlecin olduğu yerde açılır. Klavyede ⋯'ye gelip Shift+F10 ya da Menu tuşu da açar. Sağ tık görünmez ve dokunmatik ekranda bulunmaz; bu yüzden aynı menü hep görünür ⋯ ile de açılır. Bir adı seçip sağ tıklayan tarayıcının menüsünü bulur: seçili metin kopyalanabilsin. Shift'le sağ tık da tarayıcınındır."
      >
        <ng-template>
          <naif-sheet class="vms" heading="Virtual machines">
            <ul naif-list>
              @for (vm of vms; track vm.name) {
                <li
                  naif-list-item
                  mono
                  [naifContextMenu]="vmMenu"
                  (contextmenu)="vmShown.set(vm.name)"
                >
                  <naif-badge naifListLead [status]="vm.state">{{ vm.said }}</naif-badge>
                  {{ vm.name }}
                  <span naifListMeta>{{ vm.host }}</span>
                  <button
                    naif-button
                    variant="ghost"
                    size="s"
                    icon="more"
                    iconOnly
                    naifListAction
                    [attr.aria-label]="'Actions for ' + vm.name"
                    [naifMenuTrigger]="vmMenu"
                    (click)="vmShown.set(vm.name)"
                    (keydown)="vmShown.set(vm.name)"
                  ></button>
                </li>
              }
            </ul>
          </naif-sheet>
          <p class="live__last vms__last" aria-live="polite">
            <span class="live__key" lang="tr">Son eylem</span>
            <span class="mono">{{ last() }}</span>
          </p>
          <naif-menu #vmMenu [context]="'VM · ' + vmShown()">
            <button naif-menu-item icon="console" (click)="ran('Open console · ' + vmShown())">
              Open console
            </button>
            <button naif-menu-item icon="ckpt" (click)="ran('Create checkpoint · ' + vmShown())">
              Create checkpoint
            </button>
            <naif-menu-divider />
            <button naif-menu-item icon="power" danger (click)="ran('Shut down… · ' + vmShown())">
              Shut down…
            </button>
          </naif-menu>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMenu"
        [rows]="[
          ['naif-menu', 'component', '—', 'Panel: role=menu, sheet + paspartu'],
          ['context', 'string', '—', 'LABEL satırı: VM · SQL-PRD-01, 3 VMs; menünün adı'],
          ['placement', 'NaifPlacement', 'below · start', 'Alt menü after tarafında açılır'],
          ['inline', 'boolean', 'false', 'Sayfa akışında açık; belge ve test için'],
          ['(opened) / (closed)', 'output', '—', 'Açıldı / kapandı'],
          ['[naifMenuTrigger]', 'NaifMenu', '—', 'aria-haspopup, aria-expanded, aria-controls'],
          ['button[naif-menu-item]', 'component', '—', 'role=menuitem; (click) eylemdir'],
          ['icon', 'ikon adı', '—', '14 px, yazıdan 10 px önce'],
          ['shortcut / note', 'string', '—', 'Sağda, 12 px; kısayol mono'],
          ['danger', 'boolean', 'false', 'status-critical yazı ve ikon'],
          ['disabledReason', 'string', '—', 'aria-disabled + gerekçe sağda; odaklanabilir'],
          ['disabled', 'boolean', 'false', 'Gerekçesiz pasif; yine aria-disabled'],
          ['[naifSubmenu]', 'NaifMenu', '—', 'Yanında açılan alt menü; tek seviye'],
          ['naif-menu-divider', 'component', '—', 'role=separator; line-divider, 12 px içeride'],
          [
            '[naifContextMenu]',
            'NaifMenu | null',
            '—',
            'Sağ tıkta imleçte, Shift+F10 ve Menu tuşunda yanında açar',
          ],
          ['openAt(opener, point)', 'method', '—', 'Bir noktada açar; odak kapanınca openera'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stage {
        position: relative;
        max-width: 720px;
        height: 400px;
      }
      .rows {
        background: var(--nf-surface-sheet);
      }
      .row {
        display: grid;
        grid-template-columns: 1.3fr 1fr 0.5fr 28px;
        align-items: center;
        gap: 12px;
        height: 40px;
        padding: 0 10px 0 18px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-control);
        font-weight: 400;
      }
      .row--head {
        height: 34px;
        background: var(--nf-surface-band);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .row--on {
        background: var(--nf-surface-selected);
        font-weight: 500;
      }
      .mono {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .num {
        text-align: right;
      }
      .more {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 28px;
        color: var(--nf-text-primary);
      }
      .row--on .more {
        background: var(--nf-fill-plate);
      }
      .stage__menu {
        position: absolute;
        top: 112px;
        right: 16px;
      }
      .states {
        display: grid;
        grid-template-columns: repeat(3, max-content);
        gap: 32px 40px;
      }
      .state__name {
        margin-bottom: 10px;
      }
      .live {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .vms {
        max-width: 560px;
      }
      .vms__last {
        margin: 12px 0 0;
      }
      .live__last {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin: 0 0 0 20px;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .live__key {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 720px) {
        .states {
          grid-template-columns: max-content;
        }
      }
    `,
  ],
})
export class MenuSection {
  protected readonly rows = [
    ['CBS-APP-01', 'HV-DC2-N01', '34%'],
    ['SQL-PRD-01', 'HV-DC2-N03', '71%'],
    ['MQ-PRD-01', 'HV-DC2-N04', '12%'],
    ['RPT-PRD-02', 'HV-DC2-N02', '22%'],
    ['WEB-DMZ-03', 'HV-DC2-N02', '—'],
    ['BATCH-NGT-07', '—', '—'],
    ['JUMP-ADM-02', 'HV-DC2-N01', '6%'],
    ['FS-PRD-04', 'HV-DC2-N04', '18%'],
    ['DC-ADM-01', 'HV-DC2-N03', '9%'],
  ];
  protected readonly states = [
    {
      id: 'rest',
      label: 'Dinlenme',
      words: 'Open console',
      icon: 'console',
      force: null,
      danger: false,
      reason: '',
      shortcut: '',
      note: '',
    },
    {
      id: 'hover',
      label: 'Hover',
      words: 'Open console',
      icon: 'console',
      force: 'hover',
      danger: false,
      reason: '',
      shortcut: '',
      note: '',
    },
    {
      id: 'focus',
      label: 'Klavye odağı',
      words: 'Open console',
      icon: 'console',
      force: 'focus',
      danger: false,
      reason: '',
      shortcut: '',
      note: '',
    },
    {
      id: 'danger',
      label: 'Tehlikeli',
      words: 'Shut down…',
      icon: 'power',
      force: null,
      danger: true,
      reason: '',
      shortcut: '',
      note: '',
    },
    {
      id: 'danger-hover',
      label: 'Tehlikeli · hover',
      words: 'Shut down…',
      icon: 'power',
      force: 'hover',
      danger: true,
      reason: '',
      shortcut: '',
      note: '',
    },
    {
      id: 'off',
      label: 'Yetkisiz',
      words: 'Turn off',
      icon: 'stop',
      force: null,
      danger: false,
      reason: 'operator only',
      shortcut: '',
      note: '',
    },
    {
      id: 'off-focus',
      label: 'Yetkisiz · odak',
      words: 'Turn off',
      icon: 'stop',
      force: 'focus',
      danger: false,
      reason: 'operator only',
      shortcut: '',
      note: '',
    },
    {
      id: 'key',
      label: 'Kısayol',
      words: 'Open console',
      icon: 'console',
      force: null,
      danger: false,
      reason: '',
      shortcut: 'Ctrl+↵',
      note: '',
    },
    {
      id: 'note',
      label: 'Not',
      words: 'Live migrate…',
      icon: 'migrate',
      force: null,
      danger: false,
      reason: '',
      shortcut: '',
      note: '2 hosts ready',
    },
  ];
  protected readonly targets = [
    { name: 'HV-DC2-N01', reason: '', note: '' },
    { name: 'HV-DC2-N02', reason: '', note: 'least loaded' },
    { name: 'HV-DC2-N03', reason: 'current host', note: '' },
    { name: 'HV-DC2-N04', reason: 'drained', note: '' },
  ];
  protected readonly last = signal('—');
  protected readonly vms: {
    name: string;
    state: NaifStatus | NaifStatusExtra;
    said: string;
    host: string;
  }[] = [
    { name: 'SQL-PRD-01', state: 'success', said: 'Running', host: 'HV-DC2-N04' },
    { name: 'WEB-03', state: 'success', said: 'Running', host: 'HV-DC2-N02' },
    { name: 'BUILD-11', state: 'accent', said: 'Off', host: 'HV-DC2-N01' },
  ];
  /** The VM whose row opened the shared menu. */
  protected readonly vmShown = signal('SQL-PRD-01');

  protected ran(action: string): void {
    this.last.set(action);
  }
}
