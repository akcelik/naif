import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NaifButton, NaifField, NaifInput, NaifReadonly, NaifSelect } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface FieldState {
  id: string;
  label: string;
  value: string;
  force: string | null;
  unit?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-field-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ReactiveFormsModule,
    NaifButton,
    NaifField,
    NaifInput,
    NaifSelect,
    NaifReadonly,
  ],
  template: `
    <section class="component" id="text-field" aria-labelledby="field-h">
      <div class="component__label nf-cetvel" lang="en">
        §8 · Text field, search, select, read-only
      </div>
      <h2 id="field-h" class="component__title">Text field</h2>
      <p class="component__lead">
        Alanlar da çizilmez, hissedilir: kenarsız bir plaka, zeminden bir ton ayrı. Plaka alanın
        kutusudur, input'un değil; input saydamdır. Üzerine gelindiğinde plaka bir ton koyulaşır;
        odakta — fareyle de klavyeyle de — çini mavisinin tonunu alır, çizgi çekilmez. Hata plakayı
        kırmızının soluk tonuna boyar ve ne olduğunu altında söyler. Etiket üstte gerçek bir
        &lt;label&gt;'dır. Angular formları doğrudan native input'a ve select'e bağlanır.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>32 px; iç boşluk 0 10; etiket üstte, 6 px</p>
        <p class="nf-note">
          <b>Hâller</b>hover <code>fill-plate-hover</code> · odak
          <code>fill-accent-plate-hover</code> · hata <code>fill-critical-quiet</code>
        </p>
        <p class="nf-note">
          <b>Erişilebilirlik</b>gerçek <code>&lt;label for&gt;</code>; ipucu ve hata
          <code>aria-describedby</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Her alan bir durum; etiket hangisi olduğunu söylüyor. Hover ve odak burada data-naif-state ile sabitlendi; gerçek kullanımda işaretçi ve klavye verir. Birim, ikon ve placeholder aynı sessiz mürekkebi paylaşır; koyu tonlarda 4.5:1'i tutmak için bir kademe koyulaşır."
      >
        <ng-template>
          <div class="grid">
            @for (s of states; track s.id) {
              <naif-field
                [label]="s.label"
                [unit]="s.unit ?? ''"
                [hint]="s.hint ?? ''"
                [error]="s.error ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <input
                  naif-input
                  [value]="s.value"
                  [disabled]="!!s.disabled"
                  placeholder="e.g. DC2.TnD.VG.01"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Formda"
        description="Gerçek bir reaktif form: formControlName doğrudan native input'a, select'e ve textarea'ya bağlı; arada ControlValueAccessor yok. Alana dokunup boş bırakın ya da gönderin: hata plakayı boyar, mesaj altında belirir, input aria-invalid olur. İki panel aynı forma bağlı."
      >
        <ng-template>
          <form class="form" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
            <naif-field label="Name" hint="Letters, digits and dots." [error]="nameError()">
              <input naif-input formControlName="name" placeholder="e.g. DC2.TnD.VG.02" />
            </naif-field>
            <div class="form__pair">
              <naif-field label="Size" unit="GB" [error]="sizeError()">
                <input naif-input formControlName="size" inputmode="numeric" />
              </naif-field>
              <naif-field label="Cluster">
                <select naif-select formControlName="cluster">
                  @for (c of clusters; track c.id) {
                    <option [value]="c.id">{{ c.name }}</option>
                  }
                </select>
              </naif-field>
            </div>
            <naif-field label="Notes" hint="Shown on the volume group's page.">
              <textarea naif-input formControlName="notes" rows="3"></textarea>
            </naif-field>
            <div class="form__actions">
              <button naif-button variant="primary" type="submit">Create volume group</button>
              <button naif-button type="button" (click)="form.reset()">Reset</button>
            </div>
          </form>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Arama"
        description='Soldan 14 px büyüteç, 8 px aralık; type="search" olan alana field kendiliğinden koyar. Esc değeri temizler ve bir input olayı gönderir, form ve liste bunu görür; boş aramada Esc yukarıya geçer (bir dialog&apos;u kapatabilir). Araç çubuğunda etiket görünmez ama oradadır (labelHidden).'
      >
        <ng-template>
          <naif-field class="search" label="Filter virtual machines" labelHidden>
            <input
              #q
              naif-input
              type="search"
              placeholder="Filter by name, host or OS"
              [value]="query()"
              (input)="query.set(q.value)"
            />
          </naif-field>
          <p class="count">{{ matches().length }} of {{ vms.length }} virtual machines</p>
          <ul class="list">
            @for (vm of matches(); track vm.name) {
              <li>
                <span class="mono">{{ vm.name }}</span><span class="muted">{{ vm.host }}</span>
              </li>
            }
          </ul>
        </ng-template>
      </app-demo>

      <app-demo
        id="select"
        letter="D"
        heading="Select"
        description="Faz 2'de native select[naif-select]: alan ölçüsünde, appearance: none, sağda field'ın çizdiği 12 px chev-d. Bütün plaka listeyi açar; chevron işaretçiyi geçirir. Naif'in kendi paneliyle seçim naif-combobox'tır (Katmanlar, §17)."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (s of selects; track s.id) {
              <naif-field [label]="s.label" [attr.data-naif-state]="s.force">
                <select naif-select [disabled]="s.disabled">
                  <option>Least-loaded node</option>
                  <option>Preferred owner</option>
                  <option>Do not move</option>
                </select>
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Read-only"
        description='Plaka yok, kesik çizgi yok: etiket ve değer. Kimlikler mono. Kopyala isteğe bağlı bir flat butondur; değeri panoya yazar, ekran okuyucuya "Copied" der. Metin her zaman seçilebilir. Satır bir kontrol yüksekliğindedir; yanındaki alanlarla aynı hizaya oturur.'
      >
        <ng-template>
          <div class="grid">
            <naif-readonly label="Owner node" value="TND-HV-04" />
            <naif-readonly label="Object ID" value="01JDZ8K4T6R2M9V3QX5HB7C1NE" mono />
            <naif-readonly label="Volume group" value="DC2.TnD.VG.01" mono copy />
            <naif-field label="Size" unit="GB">
              <input naif-input value="147" inputmode="numeric" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Üç boy"
        description="Field butonun üç boyunu alır (control-s / m / l): araç çubuğunda küçük butonun yanında 28 px, formda 32 px, dokunmatikte 40 px. Plaka ile buton aynı çizgide durur; söz boyu değişmez."
      >
        <ng-template>
          <div class="sizes">
            @for (z of sizes; track z.size) {
              <div class="sizes__row">
                <naif-field [label]="z.label" labelHidden [size]="z.size">
                  <input naif-input type="search" placeholder="Filter by name" />
                </naif-field>
                <button naif-button [size]="z.button" icon="refresh">Refresh</button>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifField"
        [rows]="[
          ['label', 'string', '—', 'Zorunlu; gerçek <label for>'],
          ['labelHidden', 'boolean', 'false', 'Etiket yalnız yardımcı teknolojiye'],
          ['hint', 'string', '—', 'Plakanın altında; aria-describedby'],
          ['error', 'string', '—', 'Plaka fill-critical-quiet; aria-invalid + aria-describedby'],
          ['unit', 'string', '—', 'Plakanın içinde, değerden sonra; aria-describedby'],
          ['icon', 'ikon adı', '— (search: search)', '14 px, 8 px aralık'],
          ['size', 's | m | l', 'm', 'Plaka 28 · 32 · 40 px; butonun boylarıyla aynı çizgi'],
          ['data-naif-state', 'hover | focus', '—', 'Yalnız belge ve görsel test'],
          [
            'input[naif-input]',
            'input | textarea',
            '—',
            'Field id verir; type=search: Esc temizler',
          ],
          ['select[naif-select]', 'select', '—', 'Native; chevron’u field çizer'],
          ['naif-readonly: label / value', 'string', '—', 'value boşsa içerik değerdir'],
          ['mono', 'boolean', 'false', 'Kimlikler için type-mono'],
          ['copy', 'boolean', 'false', 'Ghost kopyala butonu (navigator.clipboard)'],
          [
            'copyLabel / copiedLabel',
            'string',
            'Copy {label} / Copied',
            'Erişilebilir ad ve duyuru',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .sizes {
        display: grid;
        gap: 16px;
      }
      .sizes__row {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        max-width: 420px;
      }
      .sizes__row naif-field {
        flex: 1;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        align-items: start;
        gap: 22px 16px;
      }
      .grid--3 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      @media (max-width: 900px) {
        .grid,
        .grid--3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .form {
        display: grid;
        gap: 18px;
        max-width: 480px;
      }
      .form__pair {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: start;
        gap: 16px;
      }
      .form__actions {
        display: flex;
        gap: 8px;
      }
      .search {
        max-width: 360px;
      }
      .count {
        margin: 14px 0 6px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .list {
        margin: 0;
        padding: 0;
        list-style: none;
        max-width: 360px;
      }
      .list li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 6px 0;
        border-bottom: 1px solid var(--nf-line-rule);
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .muted {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class FieldSection {
  protected readonly sizes = [
    { size: 's', button: 'sm', label: 'Filter, small' },
    { size: 'm', button: 'md', label: 'Filter, medium' },
    { size: 'l', button: 'lg', label: 'Filter, large' },
  ] as const;
  protected readonly states: FieldState[] = [
    { id: 'rest', label: 'Name · rest', value: '', force: null },
    { id: 'hover', label: 'Name · hover', value: '', force: 'hover' },
    { id: 'focus', label: 'Name · focus', value: '', force: 'focus' },
    { id: 'filled', label: 'Name · filled', value: 'DC2.TnD.VG.01', force: null },
    {
      id: 'error',
      label: 'Limit · error',
      value: '95',
      unit: '%',
      error: 'Above the 80% CSV guardrail.',
      force: null,
    },
    {
      id: 'disabled',
      label: 'Name · disabled',
      value: 'DC2.TnD.VG.01',
      disabled: true,
      force: null,
    },
    { id: 'unit', label: 'Size · unit', value: '147', unit: 'GB', force: null },
    {
      id: 'hint',
      label: 'Name · hint',
      value: 'DC2.TnD.VG.01',
      hint: 'Letters, digits and dots.',
      force: null,
    },
  ];

  protected readonly selects = [
    { id: 'rest', label: 'Failover · rest', force: null, disabled: false },
    { id: 'focus', label: 'Failover · focus', force: 'focus', disabled: false },
    { id: 'disabled', label: 'Failover · disabled', force: null, disabled: true },
  ];

  protected readonly clusters = [
    { id: 'c1', name: 'DC2.TnD.CL.01' },
    { id: 'c2', name: 'DC2.TnD.CL.02' },
    { id: 'c3', name: 'DC3.Prod.CL.01' },
  ];

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9.]+$/)],
    }),
    size: new FormControl('147', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d+$/)],
    }),
    cluster: new FormControl('c1', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
  });

  protected nameError(): string {
    const c = this.form.controls.name;
    if (!c.touched || c.valid) return '';
    return c.hasError('required') ? 'Enter a name.' : 'Use letters, digits and dots only.';
  }

  protected sizeError(): string {
    const c = this.form.controls.size;
    if (!c.touched || c.valid) return '';
    return 'Enter a whole number of GB.';
  }

  protected readonly vms = [
    { name: 'TND-SQL-01', host: 'TND-HV-04' },
    { name: 'TND-SQL-02', host: 'TND-HV-05' },
    { name: 'TND-WEB-01', host: 'TND-HV-04' },
    { name: 'TND-WEB-02', host: 'TND-HV-06' },
    { name: 'TND-DC-01', host: 'TND-HV-05' },
    { name: 'TND-FS-01', host: 'TND-HV-06' },
  ];
  protected readonly query = signal('sql');
  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.vms.filter((vm) => !q || `${vm.name} ${vm.host}`.toLowerCase().includes(q));
  });
}
