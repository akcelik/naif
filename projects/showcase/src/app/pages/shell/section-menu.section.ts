import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifMenuSection, NaifSectionMenu } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from './tabs.section';

/** A virtual machine's settings, as a settings window lists them. */
const VM_SETTINGS: NaifMenuSection[] = [
  {
    label: 'Hardware',
    icon: 'vm',
    items: [
      { id: 'cpu', label: 'Processor', icon: 'cpu', value: '8 vCPU', trailingIcon: 'lock' },
      { id: 'memory', label: 'Memory', icon: 'memory', value: '64 GiB static', dot: true },
      {
        id: 'disks',
        label: 'Hard drives',
        icon: 'disk',
        value: '2 · 628 GiB',
        badge: 1,
        badgeStatus: 'warning',
      },
      { id: 'net', label: 'Network adapters', icon: 'nic', badge: 2 },
      {
        id: 'gpu',
        label: 'GPU partition',
        icon: 'gpu',
        disabled: true,
        disabledReason: 'Turn the VM off to change it',
      },
    ],
  },
  {
    label: 'Management',
    icon: 'settings',
    items: [
      { id: 'checkpoints', label: 'Checkpoints', icon: 'snapshot', value: 'Production' },
      { id: 'integration', label: 'Integration services', icon: 'service' },
      { id: 'replica', label: 'Replication', icon: 'replicate', badge: 3, badgeStatus: 'critical' },
    ],
  },
  {
    label: 'Security',
    icon: 'shield',
    expanded: false,
    items: [{ id: 'tpm', label: 'Virtual TPM', icon: 'key' }],
  },
];

/** Decision K-55: a settings window's left column, two levels deep. */
@Component({
  selector: 'app-section-menu-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifSectionMenu],
  template: `
    <section class="component" id="section-menu" aria-labelledby="section-menu-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Section menu</div>
      <h2 id="section-menu-h" class="component__title">Bölüm menüsü</h2>
      <p class="component__lead">
        İki düzeyli bir menü: kategoriler ve her birinin düz satırları — ağaç değil. Bir ayar
        penceresinin sol sütunu, bir nesnenin sayfaları. Kategoriler okla katlanır ya da başlık
        olarak durur. Satır bir yönlendirici bağlantısı, bir bağlantı ya da bir butondur; şu anki
        satır rayın şu anki görünümü gibi çizilir: accent’in soluk plakası, sözler accent’te.
        Satırın sonunda bölümün değeri (“8 vCPU”), sessiz bir simge, bir sayı ya da bir nokta durur;
        nötrdür, bir durum söylenmedikçe.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>satır <code>--nf-menu-item-h</code> (32 · sık 28); katlanan altında satırlar 30
          px içeride
        </p>
        <p class="nf-note">
          <b>Hâller</b>imleç <code>fill-plate</code>; şu anki <code>fill-accent-plate</code> +
          accent, 500; odak hâle; açılamayan <code>text-tertiary</code>, nedeni tooltip’te
        </p>
        <p class="nf-note">
          <b>Sayı</b>mono 12, nötr <code>text-tertiary</code>; durumu varsa onun rengi, 600
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>nav</code>, şu anki <code>aria-current="page"</code>; değerli satırın
          adı “Processor, 8 vCPU”
        </p>
        <p class="nf-note">
          <b>Kaynak</b>UIStruct <code>strct-section-menu</code>; <code>select</code> çıktısı
          <code>itemSelect</code> oldu (native ad); K-55
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Bir sanal makinenin ayarları"
        description="Katlanan kategoriler, simgeler, değerler; işlemci kilitli (makine açıkken değişmez), bellekte kaydedilmemiş bir değişiklik noktası, diskte bir uyarı, replikasyonda üç hata. GPU bölümü açılamaz, nedeni tooltip’te. Hard drives imlecin, Network adapters klavyenin altında (data-naif-state)."
      >
        <ng-template>
          <div class="column">
            <naif-section-menu
              aria-label="Virtual machine settings"
              [sections]="settings"
              [(activeId)]="active"
              [appForceState]="{
                '.naif-section-menu__section:first-child .naif-section-menu__item:nth-child(3)':
                  'hover',
                '.naif-section-menu__section:first-child .naif-section-menu__item:nth-child(4)':
                  'focus',
              }"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Başlıklarla, sık"
        description="Katlanmayan kategoriler LABEL olarak durur, simgeler gizli; menünün yoğunluğu sayfanınkinden bağımsız olarak sık (28 px)."
      >
        <ng-template>
          <div class="column">
            <naif-section-menu
              aria-label="Virtual machine settings, compact"
              [sections]="settings"
              [collapsible]="false"
              [showIcons]="false"
              density="compact"
              [(activeId)]="active"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSectionMenu"
        [rows]="[
          ['naif-section-menu', 'component', '—', 'İki düzeyli nav'],
          ['sections', 'NaifMenuSection[]', 'zorunlu', 'Kategoriler: label, icon, expanded, items'],
          ['activeId', 'string | null (model)', 'null', 'Şu anki satır; null ise yönlendiricinin'],
          ['collapsible', 'boolean', 'true', 'Kategoriler okla katlanır; false: LABEL'],
          ['showIcons', 'boolean', 'true', 'Simgeler'],
          [
            'density',
            'comfortable · compact · null',
            'null',
            'Menünün kendi yoğunluğu; null: sayfanınki',
          ],
          ['aria-label', 'string', 'Sections', 'Bölgenin adı'],
          ['(itemSelect)', 'NaifMenuLink', '—', 'Bir satır seçildi (UIStruct select)'],
          ['NaifMenuLink.value', 'string', '—', 'Bölümün değeri, sonda sessiz'],
          [
            'NaifMenuLink.badge · badgeStatus',
            'string | number · accent…critical',
            '—',
            'Sondaki sayı ve durumu',
          ],
          ['NaifMenuLink.dot · dotStatus', 'boolean · accent…critical', '—', 'Sondaki nokta'],
          ['NaifMenuLink.trailingIcon', 'NaifIconKey', '—', 'Sessiz son simge'],
          ['NaifMenuLink.routerLink · href', 'NaifRouterLink · string', '—', 'Bağlantı olarak'],
          ['NaifMenuLink.disabled · disabledReason', 'boolean · string', '—', 'Açılamaz ve neden'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .column {
        width: 280px;
        max-width: 100%;
        padding-block: 8px;
        background: var(--nf-surface-sheet);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SectionMenuSection {
  protected readonly settings = VM_SETTINGS;
  protected readonly active = signal<string | null>('memory');
}
