import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifButton, NaifCombobox, NaifField, NaifOption, NaifSelect } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface TriggerState {
  id: string;
  label: string;
  value: string | null;
  force: string | null;
  error?: string;
  disabled?: boolean;
  reason?: string;
}

/** §17's select panel: Naif's own list under a field's plate — a select, and a combobox to type in. */
@Component({
  selector: 'app-select-panel-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ReactiveFormsModule, NaifButton, NaifField, NaifSelect, NaifCombobox],
  template: `
    <section class="component" id="select-panel" aria-labelledby="select-panel-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Select</div>
      <h2 id="select-panel-h" class="component__title">Select paneli</h2>
      <p class="component__lead">
        Seçim kendi kâğıdında açılır. Tetikleyici bir alanın plakasıdır; açıkken plaka odağın tonunu
        alır ve chevron yukarı döner, çizgi çekilmez. Liste bir katmandır: tetikleyiciyle en az aynı
        genişlikte, 6 px altında, paspartusuyla. Seçili seçenek ağırlığıyla ve sağındaki onay
        işaretiyle okunur; seçilemeyen saklanmaz, nedenini sağında söyler. Sekizden fazla seçenekte
        üstte bir filtre çıkar. Platformun listesi bu dille çizilemediği için combobox deseni
        kullanılır: odak tetikleyicide kalır, liste <code>aria-activedescendant</code> ile gezilir.
        Seçenekler bir dizidir (<code>options</code>); her biri bir değer ve bir sözdür, isterse bir
        grup, bir ikon ve bir açıklama satırı taşır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>seçenek 32 px, 0 12, 13/400; panel en çok 320 px (<code>listbox-max-h</code>),
          sonra liste kayar
        </p>
        <p class="nf-note">
          <b>Hâller</b>açık <code>fill-accent-plate-hover</code> + chevron yukarı · hover
          <code>surface-hover</code> · klavye içte 1 px <code>accent</code>
        </p>
        <p class="nf-note">
          <b>Seçili</b>500 ağırlık + 14 px <code>check</code>; seçilemeyen
          <code>aria-disabled</code>, nedeni 12 px <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Hiçbiri</b>değeri <code>null</code> olan seçenek (None) değer boşken seçilidir;
          tetikleyici yer tutucuyu değil onun sözünü gösterir
        </p>
        <p class="nf-note">
          <b>Klavye</b>↑ ↓ uçlarda durur, seçilemeyende de durup nedenini okutur · Home/End · Enter,
          Space seçer · Esc vazgeçer · Tab seçmeden kapatır · harf atlar
        </p>
        <p class="nf-note">
          <b>Erişilebilirlik</b><code>combobox</code> (native button) + <code>listbox</code> +
          <code>option</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Açık panel"
        description="Panel tetikleyicinin 6 px altında, onunla aynı genişlikte; kenarı yok, paspartusu var. Seçili seçenek 500 ağırlık ve sağda onay; üzerine gelinen satır surface-hover tonunda; yetkisiz seçenek gizlenmez, nedenini sağda yazar. Burada panel yerinde çizildi (inline); gerçek kullanımda tarayıcının üst katmanında açılır."
      >
        <ng-template>
          <div class="open">
            <naif-field label="On owner failure">
              <naif-select #opened inline value="least" [options]="policies" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Tetikleyici"
        description="Alanın plakası, alanın ölçüsü; sağda 12 px chev-d. Açıkken plaka odağın tonunu alır ve chevron yukarı döner (K-9). Placeholder ve chevron alanın sessiz mürekkebini paylaşır; koyu tonlarda bir kademe koyulaşır. Hover ve açık burada data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="grid">
            @for (s of states; track s.id) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-select
                  placeholder="Choose a policy"
                  [options]="choices"
                  [value]="s.value"
                  [disabled]="!!s.disabled"
                  [disabledReason]="s.reason ?? ''"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Formda"
        description="Gerçek bir panel: tıklayın ya da odaklayıp ↓'ye basın. Reaktif forma ControlValueAccessor ile bağlıdır; değer altta. Dışarı basınca, sayfa kayınca ya da Esc ile kapanır; Esc ve seçim odağı tetikleyiciye geri verir."
      >
        <ng-template>
          <div class="live">
            <naif-field label="On owner failure" hint="Where the role goes when its owner fails.">
              <naif-select [options]="policies" [formControl]="policy" />
            </naif-field>
          </div>
          <div class="readout">
            <span
              >value <code>{{ policy.value ?? 'null' }}</code></span
            >
            <button naif-button size="sm" type="button" (click)="toggleLock()">
              {{ locked() ? 'Enable' : 'Disable' }}
            </button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Uzun liste"
        description="On dört seçenek, iki grupta: panelin üstünde bir filtre çıkar ve açılınca odak ona geçer. Yazdıkça liste daralır; ↑ ↓ ve Enter filtreden çalışır. Panel 320 px'te durur, liste kayar; klavyenin üzerinde durduğu seçenek görünür kalır. Bakımdaki node gizlenmez."
      >
        <ng-template>
          <div class="live">
            <naif-field label="Preferred owner">
              <naif-select placeholder="Any node" [options]="nodes" [(value)]="owner" />
            </naif-field>
          </div>
          <p class="readout">
            value <code>{{ owner() ?? 'null' }}</code>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        id="combobox"
        letter="E"
        heading="Yazarak seçim"
        description="naif-combobox aynı listeyi bir metin alanının altında açar: yazılan sözler listeyi daraltır ve bulunan yer sözün ağırlığıyla gösterilir. clearable seçimi silen bir × koyar. multiple değeri bir diziye çevirir; seçilenler plakada çip olur, liste seçerken açık kalır, boş alanda Backspace son çipi kaldırır. allowCustomValue hiçbir seçeneğe uymayan sözü değerin kendisi olarak önerir."
      >
        <ng-template>
          <div class="grid">
            <naif-field label="Host">
              <naif-combobox
                placeholder="Pick a host"
                clearable
                [options]="hosts"
                [formControl]="host"
              />
            </naif-field>
            <naif-field label="Tags" hint="Pick several; Backspace takes the last off.">
              <naif-combobox multiple clearable [options]="tags" [formControl]="picked" />
            </naif-field>
            <naif-field label="Label" hint="Type a label of your own.">
              <naif-combobox allowCustomValue placeholder="Any label" [options]="tags" />
            </naif-field>
          </div>
          <p class="readout">
            tags <code>{{ picked.value.join(', ') || '—' }}</code>
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Yüklenirken"
        description="Seçenekler yoldayken (loading) panel en üstte 2 px yükleme çizgisini çizer ve bunu söyler; satır yoktur, iskelet de yoktur. Liste gelince satırlar yerine oturur. Açıp düğmeye basın."
      >
        <ng-template>
          <div class="live">
            <naif-field label="Datastore">
              <naif-combobox
                placeholder="Pick a datastore"
                [loading]="fetching()"
                [options]="stores()"
              />
            </naif-field>
          </div>
          <div class="readout">
            <button naif-button size="sm" type="button" (click)="refetch()">Reload</button>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSelect"
        [rows]="[
          ['options', 'NaifOption<T>[]', '[]', 'Seçenekler; group başlık çizer'],
          ['value', 'T | null', 'null', 'İki yönlü [(value)]; formControl ve ngModel de bağlanır'],
          [
            'placeholder',
            'string',
            'Select…',
            'Seçim yokken; alanın sessiz mürekkebi; boş dize: söz yok',
          ],
          ['ariaLabel', 'string', '—', 'Alan dışında tetikleyicinin adı'],
          ['listLabel', 'string', 'alanın etiketi', 'Listenin adı'],
          [
            'emptyText',
            'string',
            'No options / No match',
            'Gösterilecek seçenek yokken; boş dize: söz yok',
          ],
          ['disabled', 'boolean', 'false', 'Native disabled; formdan setDisabledState'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odak alır, açılmaz, değer kalır',
          ],
          ['compareWith', '(a, b) => boolean', '===', 'Nesne değerlerinde kimlik karşılaştırması'],
          ['size', 'sm | md | lg', 'alanın', 'Tetikleyici 28 · 32 · 40 px'],
          [
            'filterLabel',
            'string',
            'Filter',
            'Filtrenin adı ve placeholder’ı; 8’den fazla seçenek',
          ],
          ['inline', 'boolean', 'false', 'Paneli yerinde açık çizer; belge ve test'],
          ['data-naif-state', 'open', '—', 'Alanda; yalnız belge ve görsel test'],
        ]"
      />
      <app-api-table
        of="NaifCombobox"
        [rows]="[
          ['options', 'NaifOption<T>[]', '[]', 'Yazılan söz bunları daraltır'],
          ['placeholder · ariaLabel', 'string', '—', 'Boşken söz; alan dışında ad'],
          ['clearable', 'boolean', 'false', 'Seçimi silen ×'],
          ['multiple', 'boolean', 'false', 'Değer dizi; seçilenler çip'],
          ['loading', 'boolean', 'false', 'Panelde 2 px yükleme çizgisi, aria-busy'],
          ['emptyText', 'string', 'No match', 'Söz hiçbir seçeneğe uymayınca'],
          [
            'allowCustomValue · customText',
            'boolean · string',
            'false · Use',
            'Yazılan söz değer olur',
          ],
          ['clearLabel · removeLabel', 'string', 'Clear selection · Remove', '× düğmelerinin adı'],
          ['disabled · compareWith · size', '', '', 'naif-select ile aynı'],
        ]"
      />
      <app-api-table
        of="NaifOption"
        [rows]="[
          ['value', 'T', '—', 'Zorunlu'],
          ['label', 'string', '—', 'Zorunlu; tetikleyici, filtre ve harfle atlama bunu okur'],
          ['group', 'string', '—', 'Grubun ilk seçeneğinden önce başlık'],
          ['icon · description', 'ikon adı · string', '—', 'Solda 14 px ikon; altta ikinci satır'],
          [
            'disabled · disabledReason',
            'boolean · string',
            'false · —',
            'aria-disabled; neden sağda; oklarla okunur, seçilmez. Neden tek başına yeter',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .open {
        max-width: 300px;
        padding-bottom: 148px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        align-items: start;
        gap: 22px 16px;
      }
      @media (max-width: 900px) {
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .live {
        max-width: 320px;
      }
      .readout {
        display: flex;
        align-items: center;
        gap: 16px;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      .readout code {
        color: var(--nf-text-secondary);
      }
    `,
  ],
})
export class SelectPanelSection {
  protected readonly policies: NaifOption<string>[] = [
    { value: 'preferred', label: 'Move to preferred owner' },
    { value: 'least', label: 'Least-loaded node' },
    { value: 'domain', label: 'Same fault domain' },
    { value: 'none', label: 'Do not move', disabled: true, disabledReason: 'locked by policy' },
  ];
  /** The trigger's states show the words only: no reason row in the closed list. */
  protected readonly choices: NaifOption<string>[] = this.policies.map(({ value, label }) => ({
    value,
    label,
  }));

  protected readonly states: TriggerState[] = [
    { id: 'rest', label: 'Failover · rest', value: 'least', force: null },
    { id: 'empty', label: 'Failover · placeholder', value: null, force: null },
    { id: 'hover', label: 'Failover · hover', value: 'least', force: 'hover' },
    { id: 'open', label: 'Failover · open', value: 'least', force: 'open' },
    {
      id: 'error',
      label: 'Failover · error',
      value: null,
      force: null,
      error: 'Choose where the role goes.',
    },
    { id: 'disabled', label: 'Failover · disabled', value: 'least', force: null, disabled: true },
    {
      id: 'reason',
      label: 'Failover · unauthorised',
      value: 'least',
      force: null,
      disabled: true,
      reason: 'Requires Cluster Admin role',
    },
  ];

  protected readonly nodes: NaifOption<string>[] = [
    ...Array.from({ length: 8 }, (_, i) => ({ name: `TND-HV-0${i + 1}`, group: 'TnD' })),
    ...Array.from({ length: 6 }, (_, i) => ({ name: `DC3-HV-0${i + 1}`, group: 'DC3' })),
  ].map((n) => ({
    value: n.name,
    label: n.name,
    group: n.group,
    disabled: n.name === 'TND-HV-05',
    disabledReason: n.name === 'TND-HV-05' ? 'in maintenance' : undefined,
  }));

  protected readonly hosts: NaifOption<string>[] = [
    { value: 'hv-01', label: 'TND-HV-01', icon: 'host', description: '24 cores · 256 GiB' },
    { value: 'hv-02', label: 'TND-HV-02', icon: 'host', description: '24 cores · 256 GiB' },
    { value: 'hv-03', label: 'TND-HV-03', icon: 'host', description: '48 cores · 512 GiB' },
    {
      value: 'hv-04',
      label: 'DC3-HV-01',
      icon: 'host',
      disabled: true,
      disabledReason: 'in maintenance',
    },
  ];
  protected readonly tags: NaifOption<string>[] = [
    { value: 'gold', label: 'gold', group: 'Tier' },
    { value: 'silver', label: 'silver', group: 'Tier' },
    { value: 'bronze', label: 'bronze', group: 'Tier' },
    { value: 'backup', label: 'backup', group: 'Role' },
    { value: 'replica', label: 'replica', group: 'Role' },
  ];
  protected readonly host = new FormControl<string | null>('hv-02');
  protected readonly picked = new FormControl<string[]>(['gold', 'backup'], { nonNullable: true });

  protected readonly policy = new FormControl<string | null>('least');
  protected readonly locked = signal(false);
  protected readonly owner = signal<string | null>(null);

  protected readonly fetching = signal(false);
  protected readonly stores = signal<NaifOption<string>[]>([
    { value: 'ds-01', label: 'DC2.TnD.DS.01' },
    { value: 'ds-02', label: 'DC2.TnD.DS.02' },
  ]);
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** The open panel's third row under the pointer: the hover a picture cannot hold. */
  private readonly opened = viewChild('opened', { read: ElementRef });

  constructor() {
    afterRenderEffect(() => {
      const host = this.opened()?.nativeElement as HTMLElement | undefined;
      host?.querySelectorAll('.naif-listbox__option')[2]?.setAttribute('data-naif-state', 'hover');
    });
  }

  protected toggleLock(): void {
    this.locked.update((v) => !v);
    if (this.locked()) this.policy.disable();
    else this.policy.enable();
  }

  protected refetch(): void {
    clearTimeout(this.timer);
    this.fetching.set(true);
    this.timer = setTimeout(() => this.fetching.set(false), 2000);
  }
}
