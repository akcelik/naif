import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifCheckbox,
  NaifContextMenuTrigger,
  NaifIcon,
  NaifList,
  NaifListItemTrailing,
  NaifListItem,
  NaifListItemLeading,
  NaifListItemMeta,
  NaifDropdown,
  NaifDropdownDivider,
  NaifDropdownGroup,
  NaifDropdownItem,
  NaifDropdownItemAction,
  NaifDropdownItemDescription,
  NaifDropdownItemLabel,
  NaifDropdownTrigger,
  NaifMenuItem,
  NaifMenuPanel,
  NaifMenuService,
  NaifSheet,
  NaifSubmenu,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17's dropdown: the actions of an object, a sheet laid over the table. */
@Component({
  selector: 'app-menu-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifCheckbox,
    NaifIcon,
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownItemAction,
    NaifDropdownItemDescription,
    NaifDropdownItemLabel,
    NaifDropdownDivider,
    NaifDropdownGroup,
    NaifDropdownTrigger,
    NaifContextMenuTrigger,
    NaifMenuPanel,
    NaifSubmenu,
    NaifSheet,
    NaifList,
    NaifListItem,
    NaifListItemLeading,
    NaifListItemMeta,
    NaifListItemTrailing,
    NaifBadge,
  ],
  template: `
    <section class="component" id="dropdown" aria-labelledby="dropdown-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Dropdown</div>
      <h2 id="dropdown-h" class="component__title">Açılır menü</h2>
      <p class="component__lead">
        Bir nesnenin eylemleri, tablonun üstüne konmuş bir kâğıtta; kâğıt sayfadan yumuşak bir
        gölgeyle kalkar. Başta kimin için olduğu yazar; eylemler gruplarla ayrılır, tehlikeli olan
        en sondadır. Yetkisi olmayan eylem saklanmaz: soluk durur ve nedenini sağda söyler. İmleç
        satırı tonlar, klavye içine ince bir çizgi çeker; hiçbir şey yerinden oynamaz. Tetikleyici
        menünün içine yazılır ya da menüyü adıyla çağırır; menü bir diziden de kurulur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>öğe 32 px, yanlardan 12; ikon 14 + 10 px; yazı 13/400; genişlik 200–320 px
        </p>
        <p class="nf-note">
          <b>Kenar</b>paspartu yok; menü sayfadan <code>overlay-shadow</code> ile kalkar, kenar
          çizgisi yok, öteki katmanlar gibi. Alt menü öğesinin yanında, kenar kenara. Zorlanmış
          renklerde 1 px kenar (K-76, K-79)
        </p>
        <p class="nf-note">
          <b>Alt menü</b>basışla açılır, ikinci basış kapatır; işaretçi üstünden geçince açılmaz,
          başka bir öğeye geçince kapanmaz. Odak işaretçiyi izler (K-76)
        </p>
        <p class="nf-note"><b>Ayırıcı</b><code>line-divider</code>, iki yandan 12 px içeride</p>
        <p class="nf-note">
          <b>Hâller</b>hover <code>surface-hover</code>; klavye içte 1 px <code>accent</code>;
          <code>critical</code> öğe <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Yetkisiz</b><code>aria-disabled</code>, <code>text-disabled</code>; gerekçe (<code
            >disabledReason</code
          >
          ya da <code>hint</code>) sağda, odaklanabilir; adla bir satıra sığmazsa adın altında,
          ikinci satırda, ara 2 px. Ad kesilmez, satır uzar (K-73)
        </p>
        <p class="nf-note">
          <b>Kaydırma</b>tetikleyiciden açılan menü sayfa kayarken tetikleyicisini izler; panelin
          içindeki kaydırma panelindir. Tetikleyici görünümden çıkınca kapanır. Sağ tıkla ya da
          servisle açılan menü kaydırmada kapanır (K-73)
        </p>
        <p class="nf-note">
          <b>Klavye</b>↑ ↓ döner · Home End · harf · Enter çalıştırır · Esc kapatır, odak
          tetikleyiciye · → alt menü ya da ikinci eylem, ← geri · Delete ikinci eylem
        </p>
        <p class="nf-note">
          <b>Sağ tık</b>aynı menü imleçte; menünün köşesi imlece değer, kenarda öbür yana döner.
          Shift+F10, Menu tuşu odaktakinin yanında. Hep görünür bir tetikleyicinin kısayolu (K-46)
        </p>
        <p class="nf-note">
          <b>Tarayıcının</b>seçili metinde, alanda ve Shift'le sağ tıkta tarayıcının menüsü kalır
        </p>
        <p class="nf-note">
          <b>Kaynak</b>spec §17; UIStruct <code>strct-dropdown</code>,
          <code>StrctMenuService</code>, <code>[strctContextMenu]</code>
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
              <naif-dropdown inline title="VM · SQL-PRD-01">
                <naif-dropdown-item icon="console" shortcut="Ctrl+↵"
                  >Open console</naif-dropdown-item
                >
                <naif-dropdown-item icon="migrate" data-naif-state="hover">
                  Live migrate…
                </naif-dropdown-item>
                <naif-dropdown-item icon="ckpt" data-naif-state="focus">
                  Create checkpoint
                </naif-dropdown-item>
                <naif-dropdown-divider />
                <naif-dropdown-item icon="tune">Apply IS policy</naif-dropdown-item>
                <naif-dropdown-divider />
                <naif-dropdown-item icon="power" critical>Shut down…</naif-dropdown-item>
                <naif-dropdown-item icon="stop" disabled disabledReason="operator only">
                  Turn off
                </naif-dropdown-item>
              </naif-dropdown>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Öğenin hâlleri"
        description="Dinlenen, imlecin altındaki, klavyenin odakladığı, tehlikeli, yetkisiz ve sağında kısayol ya da hint taşıyan öğe. İçerik hiçbir hâlde yerinden oynamaz. Sonuncunun gerekçesi adıyla bir satıra sığmaz: adın altına, ikinci satıra iner, öğe onu taşıyacak kadar uzar. Ad hiçbir zaman kesilmez, gerekçe menünün dışına taşmaz (K-73)."
      >
        <ng-template>
          <div class="states">
            @for (s of states; track s.id) {
              <div class="state">
                <p class="nf-label state__name" lang="tr">{{ s.label }}</p>
                <naif-dropdown inline [ariaLabel]="s.label">
                  <naif-dropdown-item
                    [icon]="s.icon"
                    [critical]="s.critical"
                    [disabled]="!!s.reason"
                    [disabledReason]="s.reason"
                    [shortcut]="s.shortcut"
                    [hint]="s.hint"
                    [attr.data-naif-state]="s.force"
                  >
                    {{ s.words }}
                  </naif-dropdown-item>
                </naif-dropdown>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Canlı"
        description="Gerçek menüler. ⋯ menüyü adıyla çağırır; Actions · 3 VMs UIStruct’taki gibi menünün içine yazıldı ve align=end ile menüyü kendi sonuna hizalar. Tıklayın ya da odaklayıp ↓'ye basın: odak ilk öğeye gider. Live migrate to → ile ya da tıklayınca yanında bir alt menü açar, üstünden geçmek açmaz; ← ve Esc geri götürür. Bir eylem çalışınca menü kapanır, odak tetikleyiciye döner."
      >
        <ng-template>
          <div class="live">
            <button
              naif-button
              variant="flat"
              icon="more"
              iconOnly
              aria-label="Actions for SQL-PRD-01"
              [naifDropdownTrigger]="actions"
            ></button>
            <naif-dropdown align="end" title="3 VMs">
              <button naif-button icon="chev-d" iconPosition="end" naifDropdownTrigger>
                Actions · 3 VMs
              </button>
              <naif-dropdown-item icon="start" (click)="ran('Start 3 VMs')"
                >Start</naif-dropdown-item
              >
              <naif-dropdown-item icon="ckpt" (click)="ran('Create 3 checkpoints')">
                Create checkpoint
              </naif-dropdown-item>
              <naif-dropdown-divider />
              <naif-dropdown-item icon="power" critical (click)="ran('Shut down 3 VMs…')">
                Shut down…
              </naif-dropdown-item>
            </naif-dropdown>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son eylem</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
          <naif-dropdown #actions title="VM · SQL-PRD-01">
            <naif-dropdown-item icon="console" shortcut="Ctrl+↵" (click)="ran('Open console')">
              Open console
            </naif-dropdown-item>
            <naif-dropdown-item icon="migrate" [naifSubmenu]="hosts"
              >Live migrate to</naif-dropdown-item
            >
            <naif-dropdown-item icon="ckpt" (click)="ran('Create checkpoint')">
              Create checkpoint
            </naif-dropdown-item>
            <naif-dropdown-divider />
            <naif-dropdown-item icon="tune" (click)="ran('Apply IS policy')">
              Apply IS policy
            </naif-dropdown-item>
            <naif-dropdown-divider />
            <naif-dropdown-item icon="power" critical (click)="ran('Shut down…')">
              Shut down…
            </naif-dropdown-item>
            <naif-dropdown-item
              icon="stop"
              disabled
              disabledReason="operator only"
              (click)="ran('Turn off')"
            >
              Turn off
            </naif-dropdown-item>
          </naif-dropdown>
          <naif-dropdown #hosts ariaLabel="Live migrate to">
            @for (h of targets; track h.name) {
              <naif-dropdown-item
                icon="host"
                [disabled]="!!h.reason"
                [disabledReason]="h.reason"
                [hint]="h.hint"
                (click)="ran('Live migrate to ' + h.name)"
              >
                {{ h.name }}
              </naif-dropdown-item>
            }
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Sağ tık: aynı menünün kısayolu"
        description="Bir satıra sağ tıklayın: satırın ⋯ menüsü imlecin olduğu yerde açılır. Klavyede ⋯'ye gelip Shift+F10 ya da Menu tuşu da açar. Sağ tık görünmez ve dokunmatik ekranda bulunmaz; bu yüzden aynı menü hep görünür ⋯ ile de açılır. Bir adı seçip sağ tıklayan tarayıcının menüsünü bulur: seçili metin kopyalanabilsin. Shift'le sağ tık da tarayıcınındır."
      >
        <ng-template>
          <naif-sheet class="vms" title="Virtual machines">
            <ul naif-list>
              @for (vm of vms; track vm.name) {
                <li
                  naif-list-item
                  mono
                  [naifContextMenu]="vmMenu"
                  (contextmenu)="vmShown.set(vm.name)"
                >
                  <naif-badge naifListItemLeading [status]="vm.state">{{ vm.said }}</naif-badge>
                  {{ vm.name }}
                  <span naifListItemMeta>{{ vm.host }}</span>
                  <button
                    naif-button
                    variant="flat"
                    size="sm"
                    icon="more"
                    iconOnly
                    naifListItemTrailing
                    [attr.aria-label]="'Actions for ' + vm.name"
                    [naifDropdownTrigger]="vmMenu"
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
          <naif-dropdown #vmMenu [title]="'VM · ' + vmShown()">
            <naif-dropdown-item icon="console" (click)="ran('Open console · ' + vmShown())">
              Open console
            </naif-dropdown-item>
            <naif-dropdown-item icon="ckpt" (click)="ran('Create checkpoint · ' + vmShown())">
              Create checkpoint
            </naif-dropdown-item>
            <naif-dropdown-divider />
            <naif-dropdown-item icon="power" critical (click)="ran('Shut down… · ' + vmShown())">
              Shut down…
            </naif-dropdown-item>
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Diziden menü"
        description="Menü bir NaifMenuItem dizisinden kurulur: NaifMenuService.open bir butonun yanında, [naifContextMenu] sağ tıkta imleçte açar. children alt menüdür, divider ayırıcı, disabled ile hint gerekçe; seçilen öğenin action’ı veriyle çalışır, (menuSelect) hangisi olduğunu söyler."
      >
        <ng-template>
          <div class="live">
            <button naif-button icon="chev-d" iconPosition="end" (click)="openData($event)">
              Host actions
            </button>
            <p
              class="target"
              tabindex="0"
              [naifContextMenu]="hostItems"
              [naifContextMenuData]="'HV-DC2-N03'"
              (menuSelect)="ran('menuSelect · ' + $event.label)"
            >
              HV-DC2-N03 · sağ tıklayın
            </p>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son eylem</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Gruplar, ikinci satır, ikinci eylem"
        description="naif-dropdown-group adlı bir grup kurar; adı LABEL’dır, ok tuşları üstünden geçer. naifDropdownItemLabel ile işaretli ad ikinci satırdan önce okunur. Kayıtlı görünümün sonunda ikinci bir eylem durur: tıklaması kendinedir, öğe çalışmaz ve menü kapanmaz; → ile ona varılır, Delete ona basar."
      >
        <ng-template>
          <naif-dropdown inline ariaLabel="Views">
            <naif-dropdown-group label="Saved views">
              @for (v of views(); track v.name) {
                <naif-dropdown-item icon="filter" (click)="ran('Open view · ' + v.name)">
                  <span naifDropdownItemLabel>{{ v.name }}</span>
                  <span naifDropdownItemDescription>{{ v.said }}</span>
                  <button
                    naif-button
                    naifDropdownItemAction
                    variant="flat"
                    size="sm"
                    icon="trash"
                    iconOnly
                    [attr.aria-label]="'Delete the view ' + v.name"
                    (click)="forget(v.name)"
                  ></button>
                </naif-dropdown-item>
              }
            </naif-dropdown-group>
            <naif-dropdown-group label="Create">
              <naif-dropdown-item icon="plus" (click)="ran('Save the view')">
                Save the current view…
              </naif-dropdown-item>
            </naif-dropdown-group>
          </naif-dropdown>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Popover: denetimler taşıyan menü"
        description="popover ile panel eylem değil denetim taşır: role=dialog, adı popoverLabel; içine basmak kapatmaz, ok tuşları denetimlerindir; Esc, tetikleyici ve dışarı basmak kapatır."
      >
        <ng-template>
          <naif-dropdown popover popoverLabel="Alarm filters">
            <button naif-button icon="filter" naifDropdownTrigger>Filters</button>
            <div class="filters">
              <naif-checkbox [(checked)]="onlyCritical">Only critical</naif-checkbox>
              <naif-checkbox [(checked)]="onlyMine">Only my objects</naif-checkbox>
            </div>
          </naif-dropdown>
          <p class="said" lang="tr" aria-live="polite">
            Süzgeç: {{ onlyCritical() ? 'yalnız critical' : 'hepsi' }} ·
            {{ onlyMine() ? 'benim nesnelerim' : 'tüm nesneler' }}
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="H"
        heading="Menünün içine yazılan alt menü"
        description="naif-submenu bir öğedir; içine yazılan öğeler yanında açılan kendi menüsünündür. Basışla, Enter, Space ve → ile açılır, odak ilk öğesine geçer; ← ve Esc onu kapatıp odağı öğesine verir. [naifSubmenuLabel] öğenin sözüne eklenir. Menü burada sayfada çizildi (inline); alt menü katmanında, öğesinin yanında açılır. Sayfadaki bir menü, üstünden geçen işaretçiye odağı vermez; okur menüye girince odak işaretçiyi izler, alt menü yine basışla açılır."
      >
        <ng-template>
          <div class="live live--top">
            <naif-dropdown inline ariaLabel="VM actions" lang="en">
              <naif-dropdown-item icon="console" (click)="ran('Open console')">
                Open console
              </naif-dropdown-item>
              <naif-submenu label="Power" icon="power">
                <naif-dropdown-item icon="start" (click)="ran('Start')">Start</naif-dropdown-item>
                <naif-dropdown-item icon="pause" (click)="ran('Pause')">Pause</naif-dropdown-item>
                <naif-dropdown-item icon="stop" disabled disabledReason="operator only">
                  Turn off
                </naif-dropdown-item>
              </naif-submenu>
              <naif-submenu label="Live migrate to" icon="migrate">
                <span naifSubmenuLabel class="count"> · 2 ready</span>
                @for (h of targets; track h.name) {
                  <naif-dropdown-item
                    icon="host"
                    [disabled]="!!h.reason"
                    [disabledReason]="h.reason"
                    [hint]="h.hint"
                    (click)="ran('Live migrate to ' + h.name)"
                  >
                    {{ h.name }}
                  </naif-dropdown-item>
                }
              </naif-submenu>
              <naif-dropdown-divider />
              <naif-dropdown-item icon="power" critical (click)="ran('Shut down…')">
                Shut down…
              </naif-dropdown-item>
            </naif-dropdown>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son eylem</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="I"
        heading="Sayfaya yazılan menü paneli"
        description="naif-menu-panel menüyü bir diziden çizer: menü servisinin ve [naifContextMenu]’nün paneli, sayfa da yazabilir. Çizilince açılır: anchorRect verildiyse onun yanında, placement tarafında, offset uzakta; yoksa x · y noktasında. Seçim select ile söylenir, girdinin action’ını sayfa çalıştırır; kapanınca closed der, sayfa onu kaldırır. submenu ile sayfanın akışında çizilir; orada ← sayfadan onu kaldırmasını ister (back). Açan düğmeye yeniden basmak menüyü kapatır: anchorRect’in kutusundaki basış düğmenindir, dışarısı sayılmaz."
      >
        <ng-template>
          <div class="live">
            <button
              naif-button
              icon="chev-d"
              iconPosition="end"
              aria-haspopup="menu"
              [attr.aria-expanded]="panelAt() ? 'true' : 'false'"
              (click)="togglePanel($event)"
            >
              Cluster actions
            </button>
            <button
              naif-button
              [attr.aria-expanded]="flowOpen() ? 'true' : 'false'"
              (click)="toggleFlow($event)"
            >
              In the page
            </button>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son eylem</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
          @if (panelAt(); as rect) {
            <naif-menu-panel
              lang="en"
              [items]="clusterItems"
              [anchorRect]="rect"
              placement="bottom-start"
              (select)="ran($event.label + ' · DC2.Prd.CL.01')"
              (closed)="panelAt.set(null)"
            />
          }
          @if (flowOpen()) {
            <div class="flow" lang="en">
              <naif-menu-panel
                submenu
                [items]="clusterItems"
                (select)="ran($event.label + ' · DC2.Prd.CL.01'); closeFlow()"
                (closed)="closeFlow()"
                (back)="closeFlow()"
              />
            </div>
          }
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDropdown"
        [rows]="[
          [
            'naif-dropdown',
            'component',
            '—',
            'Panel: role=menu, sheet + gölge (K-76); tetikleyici içine yazılabilir',
          ],
          ['title', 'string', '—', 'LABEL satırı: VM · SQL-PRD-01, 3 VMs; menünün adı'],
          ['ariaLabel', 'string', '—', 'Başlık yoksa ad; HTML aria-label da okunur'],
          ['align', 'start | end', 'start', 'Tetikleyicinin başına ya da sonuna hizalar'],
          ['placement', 'NaifPlacement', 'below · align', 'Alt menü after tarafında açılır'],
          ['popover', 'boolean', 'false', 'Denetim paneli: role=dialog, içine basmak kapatmaz'],
          ['popoverLabel', 'string', '—', 'Popover’ın adı; yoksa tetikleyici adlandırır'],
          ['focusable', 'boolean', 'false', 'Popover’da öğeler sekme durağı olur'],
          ['inline', 'boolean', 'false', 'Sayfa akışında açık; belge ve test için'],
          ['open', 'Signal<boolean>', 'false', 'Açık mı; salt okunur'],
          [
            'toggle() · openMenu() · close(restoreFocus?)',
            'method',
            '—',
            'Tetikleyiciden açar, kapatır',
          ],
          [
            'openFrom(anchor) · openAt(opener, point)',
            'method',
            '—',
            'Bir öğenin yanında, bir noktada',
          ],
          ['(opened) / (closed)', 'output', '—', 'Açıldı / kapandı'],
          [
            '[naifDropdownTrigger]',
            'NaifDropdown | boş',
            '—',
            'İçeride boş, dışarıda menünün adıyla; aria-haspopup, aria-expanded, aria-controls',
          ],
          [
            'naif-dropdown-item · a[naifDropdownItem] · button[naifDropdownItem]',
            'component',
            '—',
            'role=menuitem; (click) eylemdir; Enter ve Space çalıştırır',
          ],
          ['icon', 'ikon adı', '—', '14 px, yazıdan 10 px önce'],
          ['shortcut · hint', 'string', '—', 'Sağda, 12 px; kısayol mono; hint tanımdır'],
          ['critical', 'boolean', 'false', 'status-critical yazı ve ikon'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + gerekçe sağda; odaklanabilir',
          ],
          ['disabled', 'boolean', 'false', 'Pasif; gerekçesi disabledReason ya da hint'],
          ['selected', 'boolean | null', 'null', 'Bağlanırsa menuitemradio; seçilen 500 ve ✓'],
          ['[naifSubmenu]', 'NaifDropdown', '—', 'Yanında açılan alt menü'],
          [
            '[naifDropdownItemIcon] · Label · Description · Action',
            'yuva',
            '—',
            'İkon (tone çizilmez), ad, ikinci satır, ikinci eylem',
          ],
          ['naif-dropdown-group', 'label: string', '—', 'role=group; adı LABEL'],
          [
            'naif-dropdown-divider',
            'component',
            '—',
            'role=separator; line-divider, 12 px içeride',
          ],
          [
            '[naifContextMenu]',
            'NaifMenuItem[] | NaifDropdown | null',
            '—',
            'Sağ tıkta imleçte, Shift+F10 ve Menu tuşunda yanında; [naifContextMenuData], (menuSelect)',
          ],
          [
            'NaifMenuService.open',
            'NaifMenuOpenOptions',
            '—',
            'items, anchor | x · y, placement, offset, data, onSelect; tek menü',
          ],
          [
            'NaifMenuItem',
            'interface',
            '—',
            'label, icon, critical, disabled, hint, divider, children, action, data',
          ],
        ]"
      />

      <app-api-table
        of="NaifMenuPanel · NaifSubmenu"
        [rows]="[
          [
            'naif-menu-panel',
            'component',
            '—',
            'Diziden menü: naif-dropdown, children için yanında alt menüler',
          ],
          ['items', 'NaifMenuItem[]', 'zorunlu', 'Girdiler'],
          ['data', 'unknown', '—', 'Alt menülere geçer; servis action’a verir'],
          ['x · y', 'number', '0', 'anchorRect yoksa açıldığı nokta, px'],
          ['anchorRect', 'DOMRect | null', 'null', 'Yanında açıldığı kutu; üstüne binmez'],
          ['placement', 'NaifMenuPlacement', 'bottom-start', 'anchorRect’in tarafı; kenarda döner'],
          ['offset', 'number', '6', 'anchorRect’e uzaklık, px'],
          ['submenu', 'boolean', 'false', 'Sayfanın akışında; ← back ister'],
          ['(select)', 'NaifMenuItem', '—', 'Bir girdi seçildi; action’ı sayfa çalıştırır'],
          ['(closed) · (close)', 'void', '—', 'Kapandı; close UIStruct’ın adı'],
          ['(back)', 'void', '—', 'submenu’de ← (sağdan sola →)'],
          ['naif-submenu', 'component', '—', 'Menünün içinde, yanında menü açan öğe'],
          ['label · icon', 'string · NaifIconKey', '—', 'Öğenin sözü ve simgesi'],
          ['[naifSubmenuLabel]', 'yuva', '—', 'Öğenin sözüne eklenir'],
          [
            'open',
            'WritableSignal<boolean>',
            'false',
            'Açık mı; yazılınca, menüsü açıkken, açar ya da kapatır',
          ],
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
      .target {
        margin: 0;
        padding: 6px 12px;
        background: var(--nf-fill-plate);
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .filters {
        display: grid;
        gap: 12px;
      }
      .live--top {
        align-items: flex-start;
      }
      .count {
        color: var(--nf-text-tertiary);
      }
      .flow {
        width: 260px;
        margin-top: 16px;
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
      @media (max-width: 720px) {
        .states {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class MenuSection {
  private readonly menus = inject(NaifMenuService);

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
    { id: 'rest', label: 'Dinlenme', words: 'Open console', icon: 'console', force: null },
    { id: 'hover', label: 'Hover', words: 'Open console', icon: 'console', force: 'hover' },
    {
      id: 'focus',
      label: 'Klavye odağı',
      words: 'Open console',
      icon: 'console',
      force: 'focus',
    },
    { id: 'critical', label: 'Tehlikeli', words: 'Shut down…', icon: 'power', critical: true },
    {
      id: 'critical-hover',
      label: 'Tehlikeli · hover',
      words: 'Shut down…',
      icon: 'power',
      force: 'hover',
      critical: true,
    },
    { id: 'off', label: 'Yetkisiz', words: 'Turn off', icon: 'stop', reason: 'operator only' },
    {
      id: 'off-focus',
      label: 'Yetkisiz · odak',
      words: 'Turn off',
      icon: 'stop',
      force: 'focus',
      reason: 'operator only',
    },
    { id: 'key', label: 'Kısayol', words: 'Open console', icon: 'console', shortcut: 'Ctrl+↵' },
    { id: 'hint', label: 'Hint', words: 'Live migrate…', icon: 'migrate', hint: '2 hosts ready' },
    {
      id: 'off-long',
      label: 'Yetkisiz · uzun gerekçe',
      words: 'Delete all checkpoints',
      icon: 'ckpt',
      reason: 'Requires the Compute Operator role on HV-DC2-N04',
    },
  ].map((s) => ({ force: null, critical: false, reason: '', shortcut: '', hint: '', ...s }));
  protected readonly targets = [
    { name: 'HV-DC2-N01', reason: '', hint: '' },
    { name: 'HV-DC2-N02', reason: '', hint: 'least loaded' },
    { name: 'HV-DC2-N03', reason: 'current host', hint: '' },
    { name: 'HV-DC2-N04', reason: 'drained', hint: '' },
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

  /** A host's actions, as data. */
  protected readonly hostItems: NaifMenuItem[] = [
    { label: 'Pause node', icon: 'pause', action: (d) => this.ran(`Pause node · ${d}`) },
    {
      label: 'Drain roles',
      icon: 'migrate',
      children: [
        {
          label: 'To the least loaded',
          action: (d) => this.ran(`Drain to the least loaded · ${d}`),
        },
        { label: 'To HV-DC2-N04', action: (d) => this.ran(`Drain to HV-DC2-N04 · ${d}`) },
      ],
    },
    { divider: true },
    {
      label: 'Evict from cluster',
      icon: 'trash',
      critical: true,
      action: (d) => this.ran(`Evict… · ${d}`),
    },
    {
      label: 'Update firmware',
      icon: 'refresh',
      disabled: true,
      hint: 'drain the node first',
    },
  ];

  protected readonly onlyCritical = signal(false);
  protected readonly onlyMine = signal(false);
  protected readonly views = signal([
    { name: 'Last week’s alarms', said: '12 alarms · DC2' },
    { name: 'Hosts in maintenance', said: '2 hosts' },
  ]);

  protected ran(action: string): void {
    this.last.set(action);
  }

  /** A cluster's actions, for the panel written in the page. */
  protected readonly clusterItems: NaifMenuItem[] = [
    { label: 'Add host…', icon: 'plus' },
    {
      label: 'Rebalance',
      icon: 'migrate',
      children: [{ label: 'By memory' }, { label: 'By processor' }],
    },
    { label: 'Rescan storage', icon: 'refresh' },
    { divider: true },
    {
      label: 'Enter maintenance',
      icon: 'maintenance',
      disabled: true,
      hint: 'two hosts are draining',
    },
  ];
  /** Where the written panel opens: the box of its button. */
  protected readonly panelAt = signal<DOMRect | null>(null);
  protected readonly flowOpen = signal(false);

  /** The button that showed the panel in the page: the focus goes back to it. */
  private flowButton: HTMLElement | null = null;

  /** Pressed again, the button closes it: a press in the box is the button's, not outside. */
  protected togglePanel(event: Event): void {
    this.panelAt.update((open) =>
      open ? null : (event.currentTarget as HTMLElement).getBoundingClientRect(),
    );
  }

  protected toggleFlow(event: Event): void {
    this.flowButton = event.currentTarget as HTMLElement;
    this.flowOpen.update((open) => !open);
  }

  /** The panel in the page goes; the focus back to what showed it. */
  protected closeFlow(): void {
    this.flowOpen.set(false);
    this.flowButton?.focus();
  }

  protected openData(event: MouseEvent): void {
    this.menus.open({
      anchor: event.currentTarget as HTMLElement,
      placement: 'bottom-start',
      items: this.hostItems,
      data: 'HV-DC2-N03',
    });
  }

  protected forget(name: string): void {
    this.views.update((views) => views.filter((v) => v.name !== name));
    this.ran(`Delete view · ${name}`);
  }
}
