import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NaifCellStatus,
  NaifChips,
  NaifField,
  NaifInlineEdit,
  NaifInput,
  NaifSearchbox,
  NaifValidationState,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One field shown in one state: hover and focus are held by data-naif-state. */
interface Shown<T> {
  label: string;
  force: 'hover' | 'focus' | null;
  control: FormControl<T>;
  error?: string;
  hint?: string;
}

function states<T>(name: string, empty: T, filled: T, error: string, hint: string): Shown<T>[] {
  const make = (value: T, disabled = false) =>
    new FormControl({ value, disabled }) as FormControl<T>;
  return [
    { label: `${name} · rest`, force: null, control: make(empty) },
    { label: `${name} · hover`, force: 'hover', control: make(empty) },
    { label: `${name} · focus`, force: 'focus', control: make(filled) },
    { label: `${name} · filled`, force: null, control: make(filled), hint },
    { label: `${name} · error`, force: null, control: make(filled), error },
    { label: `${name} · disabled`, force: null, control: make(filled, true) },
  ];
}

/** A host's checks, as a grid's cell would draw them. */
interface Probe {
  host: string;
  check: string;
  state: NaifValidationState;
  icon?: 'arrow-u';
}

/**
 * Decision K-51: the form parts UIStruct had beyond Naif's field — tags
 * typed in, a search with its × and key hint, words edited where they
 * stand, and a check's state in a field and in a cell.
 */
@Component({
  selector: 'app-form-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ReactiveFormsModule,
    NaifCellStatus,
    NaifChips,
    NaifField,
    NaifInlineEdit,
    NaifInput,
    NaifSearchbox,
  ],
  template: `
    <section class="component" id="chips" aria-labelledby="chips-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Chips</div>
      <h2 id="chips-h" class="component__title">Chips</h2>
      <p class="component__lead">
        Yazılan sözler etiket olur, alanın plakasında: bir söz ve Enter — ya da virgül — bir etiket
        yapar; boş input'ta Backspace sonuncuyu geri alır; alandan çıkınca yazılan da etiket olur.
        Etiketler Naif'in etiketleridir, her birinin × butonu adıyla. Etiketler sardıkça plaka satır
        satır uzar. Değer <code>string[]</code>.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Etiket</b><code>naif-tag removable</code>; plakada bir ton koyu
          <code>fill-plate-pressed</code>
        </p>
        <p class="nf-note"><b>Plaka</b>sarar; satır arası 4 px, etiket arası 6 px</p>
        <p class="nf-note">
          <b>Tekrar</b>aynı söz iki kez olmaz; <code>allowDuplicates</code> izin verir
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Alanın hâlleri; hover ve odak data-naif-state ile sabitlendi. Kapalıyken etiketler × butonlarını yitirir."
      >
        <ng-template>
          <div class="grid">
            @for (s of chips; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-chips [formControl]="s.control" placeholder="env:prod" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifChips"
        [rows]="[
          ['value', 'string[]', '[]', 'formControl ve ngModel bağlanır'],
          ['placeholder', 'string', '—', 'Etiket yokken'],
          ['allowDuplicates', 'boolean', 'false', 'Aynı söz iki kez etiket olabilir'],
          ['ariaLabel', 'string', '—', 'Alan dışında (ızgara hücresi) input’un adı'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
        ]"
      />
    </section>

    <section class="component" id="searchbox" aria-labelledby="searchbox-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Searchbox</div>
      <h2 id="searchbox-h" class="component__title">Searchbox</h2>
      <p class="component__lead">
        Alanın araması — 14 px büyüteç, Esc temizler — ve UIStruct'ın kutusunda olanlar: temizleyen
        bir ×, yazarken kenara çekilen bir tuş ipucu ("Ctrl K"), Enter'da <code>(search)</code> ve
        yalnızca başka bir şeyi açan buton biçimi (komut paleti). Esc sözler varken onları siler ve
        orada durur; söz yokken yukarıdaki dinleyiciye (bir dialog) gider.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>İpucu</b>mono 12, alanın sessiz mürekkebi; çerçevesiz</p>
        <p class="nf-note"><b>Temizle</b>ghost × ikon butonu; sözler varken ipucunun yerinde</p>
        <p class="nf-note">
          <b>Buton biçimi</b>adı gördüğüdür: placeholder + ipucu, sonra <code>ariaLabel</code> (WCAG
          2.5.3)
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Alanın hâlleri; hover ve odak data-naif-state ile sabitlendi. Dolu kutuda ipucunun yerini × alır."
      >
        <ng-template>
          <div class="grid">
            @for (s of searches; track s.label) {
              <naif-field
                [label]="s.label"
                [attr.data-naif-state]="s.force"
                [error]="s.error ?? ''"
              >
                <naif-searchbox [formControl]="s.control" placeholder="Search VMs" hint="Ctrl K" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Arama ve buton"
        description="Yazın ve Enter'a basın: (search) yazılanı verir. Değer iki yönlüdür; × ya da Esc onu boşaltır. Altta buton biçimi: yalnız basıldığını söyler (activated), bir komut paletini açmak için."
      >
        <ng-template>
          <div class="live">
            <naif-field label="Search hosts" labelHidden>
              <naif-searchbox
                [(value)]="query"
                placeholder="Search hosts"
                (search)="searched.set($event)"
              />
            </naif-field>
            <naif-field class="live__next" label="Command palette" labelHidden>
              <naif-searchbox
                trigger
                placeholder="Search everything"
                hint="Ctrl K"
                ariaLabel="Ctrl or Cmd K"
                (activated)="paletteOpened.set(paletteOpened() + 1)"
              />
            </naif-field>
            <p class="readout">
              value <code>{{ query() || '—' }}</code> (search)
              <code>{{ searched() || '—' }}</code> (activated) <code>{{ paletteOpened() }}</code>
            </p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Alanın dışında"
        description="Bir araç çubuğunda field olmadan: kutu kendi plakasıdır, büyüteci kendisi çizer, adı ariaLabel'dır. Üç boy — sm 28, md 32, lg 40 px; bir kapsayıcının naifControlSize'ı da boyu verir."
      >
        <ng-template>
          <div class="grid">
            @for (z of searchSizes; track z) {
              <naif-searchbox
                [size]="z"
                [ariaLabel]="'Filter hosts, ' + z"
                placeholder="Filter hosts"
              />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSearchbox"
        [rows]="[
          ['value', 'string', '—', 'İki yönlü; formControl ve ngModel de'],
          ['placeholder', 'string', 'Search', 'Boş kutunun ve butonun sözleri'],
          ['hint', 'string', '—', 'Tuş ipucu; yazarken kenara çekilir'],
          ['clearable', 'boolean', 'true', 'Sözleri silen ×'],
          ['trigger', 'boolean', 'false', 'Yalnız basıldığını söyleyen buton biçimi'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['ariaLabel', 'string', '—', 'Butonda görünenin ardındaki sözler'],
          ['clearLabel', 'string', 'Clear search', '×’in adı'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          ['isDisabled()', 'boolean', '—', 'disabled ile formunki, birlikte'],
          ['(search)', 'string', '—', 'Enter: yazılanı ara'],
          ['(activated)', 'void', '—', 'Buton biçimine basıldı'],
          ['focus() / clear()', '—', '—', 'Sayfanın kendi kısayolundan'],
        ]"
      />
    </section>

    <section class="component" id="inline-edit" aria-labelledby="inline-edit-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Inline edit</div>
      <h2 id="inline-edit-h" class="component__title">Inline edit</h2>
      <p class="component__lead">
        Durduğu yerde düzenlenen sözler: bir başlıktaki ad, bir hücredeki not. Okurken değer sessiz
        bir butondur — işaretçi plakayı ve yanına bir kalem getirir — ve birine basmak yerinde bir
        alan açar. Enter ya da alandan çıkmak kaydeder, Esc geri koyar ve orada durur (çevredeki
        dialog açık kalır). Kaydedilen nazikçe söylenir. Özellik sayfasının satırı da yerinde
        düzenlenir, Kaydet ve Vazgeç ile; bu, sayfanın dışındaki sözler için yalın biçimdir.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Okurken</b>plakasız; hover <code>fill-plate</code>, odak hâlesi</p>
        <p class="nf-note"><b>Kalem</b>ghost s, sekme sırasında değil; hover ve odakta görünür</p>
        <p class="nf-note">
          <b>Duyuru</b>"Changed to …", "Value cleared"; <code>aria-live</code> polite
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Okuma, hover, odak, boş, düzenleme ve kapalı. Hover ve odak data-naif-state ile sabitlendi; düzenleme editing ile açık."
      >
        <ng-template>
          <dl class="edits">
            @for (e of edits; track e.label) {
              <div class="edits__row">
                <dt>{{ e.label }}</dt>
                <dd>
                  <naif-inline-edit
                    [formControl]="e.control"
                    [placeholder]="e.placeholder ?? ''"
                    [editing]="!!e.editing"
                    [editLabel]="'Edit ' + e.name"
                    [attr.data-naif-state]="e.force ?? null"
                  />
                </dd>
              </div>
            }
          </dl>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifInlineEdit"
        [rows]="[
          ['value', 'string', '—', 'formControl ve ngModel bağlanır'],
          ['editing', 'boolean', 'false', 'İki yönlü; sayfa da açabilir'],
          ['placeholder', 'string', 'Empty', 'Değer boşken, sessiz'],
          ['editLabel', 'string', 'Edit', 'Kalemin ve alanın adı'],
          ['announcement', '(value) => string', '—', 'Kaydedince söylenen; boş: Naif’in sözleri'],
          ['disabled', 'boolean', 'false', 'Yalnız okunur; setDisabledState de verir'],
        ]"
      />
    </section>

    <section class="component" id="validation" aria-labelledby="validation-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Validation</div>
      <h2 id="validation-h" class="component__title">Validation</h2>
      <p class="component__lead">
        Bir denetimin nerede durduğu: sorulmadı, sürüyor, ve hükmü. Sayfa "denetleniyor…", işaret ve
        gerekçeyi elle bir araya getirmez; <code>naif-field</code> bunu
        <code>validationState</code> olarak alır ve ipucunun yerinde çizer, bir ızgara hücresi
        <code>naif-cell-status</code> ile. Sürerken yükleme çizgisi, hükümde durum noktası ve söz;
        spinner yok. Hata hâli kontrolü <code>aria-invalid</code> yapar. Zorunlu alan etiketinin
        ardında sessiz bir yıldız taşır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Hüküm</b>ok yeşil nokta · warning kehribar · error kırmızı · accent çini mavisi · info
          işaretsiz
        </p>
        <p class="nf-note"><b>Sürerken</b>plakanın dibinde 2 px yükleme çizgisi</p>
        <p class="nf-note">
          <b>Duyuru</b>alanın hükmü <code>aria-live</code> polite; hata <code>role="alert"</code>
        </p>
        <p class="nf-note">
          <b>Zorunlu</b><code>*</code> <code>aria-hidden</code>; kontrolde
          <code>aria-required</code>
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Alanda"
        description="Bir konağın adresi yazılırken erişilebilirliği denetlenir. Hüküm ipucunun yerinde durur; alanın kendi hatası her zaman daha güçlüdür."
      >
        <ng-template>
          <div class="grid">
            @for (v of checks; track v.label) {
              <naif-field
                [label]="v.label"
                hint="A name or an IPv4 address."
                [required]="!!v.required"
                [validationState]="v.state"
              >
                <input naif-input [value]="v.value" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hücrede"
        description="Aynı durum bir tablonun hücresinde: sürerken sözler yükleme çizgisinin üstünde, hükümde nokta ve gerekçe. Yeni bir hüküm nazikçe söylenir; yalnız bir gerçeği söyleyen satır söylenmez."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Denetim durumları">
            <table class="probes">
              <thead>
                <tr>
                  <th scope="col">Host</th>
                  <th scope="col">Check</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                @for (p of probes; track p.host + p.check) {
                  <tr>
                    <td>{{ p.host }}</td>
                    <td>{{ p.check }}</td>
                    <td>
                      <naif-cell-status
                        [state]="p.state"
                        [icon]="p.icon ?? ''"
                        [announce]="p.state.status !== 'info'"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifField · NaifCellStatus"
        [rows]="[
          [
            'required',
            'boolean',
            'false',
            'naif-field: etiketin ardında *; kontrolde aria-required',
          ],
          [
            'validationState',
            'NaifValidationState | null',
            'null',
            'naif-field: status + message, ipucunun yerinde',
          ],
          [
            'NaifValidationStatus',
            'idle | checking | ok | warning | error | accent | info',
            '—',
            'error kontrolü aria-invalid yapar',
          ],
          ['state', 'NaifValidationState', '—', 'naif-cell-status: zorunlu'],
          ['icon', 'NaifIconKey', '—', 'Noktanın yerine sayfanın ikonu, hükmün renginde'],
          ['announce', 'boolean', 'true', 'Değişen sözler nazikçe söylenir'],
          ['loadingLabel', 'string', 'Loading', 'Yükleme çizgisinin adı'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        align-items: start;
        gap: 22px 16px;
      }
      @media (max-width: 900px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .live {
        max-width: 360px;
      }
      .live__next {
        margin-top: 16px;
      }
      .readout {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 16px;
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
      .edits {
        display: grid;
        grid-template-columns: max-content minmax(0, 360px);
        align-items: center;
        gap: 10px 24px;
        margin: 0;
      }
      .edits__row {
        display: contents;
      }
      .edits dt {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .edits dd {
        min-width: 0;
        margin: 0;
      }
      @media (max-width: 560px) {
        .edits {
          grid-template-columns: minmax(0, 1fr);
          gap: 4px;
        }
        .edits dd {
          margin-bottom: 10px;
        }
      }
      .probes {
        width: 100%;
        min-width: 480px;
        border-collapse: collapse;
        font: var(--nf-type-cell);
      }
      .probes th {
        padding: 8px 12px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        text-align: start;
        color: var(--nf-text-tertiary);
      }
      .probes td {
        padding: var(--nf-grid-cell-y) 12px;
        border-top: 1px solid var(--nf-line-rule);
      }
    `,
  ],
})
export class FormSection {
  protected readonly chips = states<string[]>(
    'Labels',
    [],
    ['env:prod', 'tier:db', 'owner:ops'],
    'At most three labels.',
    'Enter or a comma adds a label.',
  );

  protected readonly searches = states<string>(
    'Search VMs',
    '',
    'sql-prd',
    'Use at least two characters.',
    '',
  ).filter((s) => !s.label.endsWith('error'));
  protected readonly query = signal('');
  protected readonly searched = signal('');
  protected readonly paletteOpened = signal(0);
  protected readonly searchSizes = ['sm', 'md', 'lg'] as const;

  protected readonly edits: {
    label: string;
    name: string;
    control: FormControl<string>;
    force?: 'hover' | 'focus';
    editing?: boolean;
    placeholder?: string;
  }[] = [
    {
      label: 'Name · rest',
      name: 'name',
      control: new FormControl('SQL-PRD-01', { nonNullable: true }),
    },
    {
      label: 'Description · hover',
      name: 'description',
      force: 'hover',
      control: new FormControl('Billing database, primary', { nonNullable: true }),
    },
    {
      label: 'Owner · focus',
      name: 'owner',
      force: 'focus',
      control: new FormControl('Platform operations', { nonNullable: true }),
    },
    {
      label: 'Notes · empty',
      name: 'notes',
      placeholder: 'No notes',
      control: new FormControl('', { nonNullable: true }),
    },
    {
      label: 'Cost center · editing',
      name: 'cost center',
      editing: true,
      control: new FormControl('CC-4410', { nonNullable: true }),
    },
    {
      label: 'Datacenter · disabled',
      name: 'datacenter',
      control: new FormControl({ value: 'DC2', disabled: true }, { nonNullable: true }),
    },
  ];

  protected readonly checks: {
    label: string;
    value: string;
    state: NaifValidationState | null;
    required?: boolean;
  }[] = [
    { label: 'Host address · required', value: '', state: null, required: true },
    {
      label: 'Host address · checking',
      value: 'hv-dc2-n04',
      state: { status: 'checking', message: 'Checking reachability…' },
    },
    {
      label: 'Host address · ok',
      value: 'hv-dc2-n02',
      state: { status: 'ok', message: 'Reachable over WinRM, 4 ms.' },
    },
    {
      label: 'Host address · warning',
      value: 'hv-dc2-n03',
      state: { status: 'warning', message: 'Reachable, but the certificate expires in 6 days.' },
    },
    {
      label: 'Host address · error',
      value: '10.20.4.300',
      state: { status: 'error', message: 'Not an IPv4 address.' },
    },
    {
      label: 'Host address · accent',
      value: 'hv-dc1-a02',
      state: { status: 'accent', message: 'An agent update is available.' },
    },
  ];

  protected readonly probes: Probe[] = [
    { host: 'HV-DC2-N01', check: 'WinRM', state: { status: 'checking', message: 'Probing' } },
    { host: 'HV-DC2-N02', check: 'WinRM', state: { status: 'ok', message: 'Reachable' } },
    {
      host: 'HV-DC2-N03',
      check: 'Certificate',
      state: { status: 'warning', message: 'Expires in 6 days' },
    },
    { host: 'HV-DC2-N05', check: 'WinRM', state: { status: 'error', message: 'Port 5986 closed' } },
    {
      host: 'HV-DC1-A02',
      check: 'Agent',
      state: { status: 'accent', message: 'Update available' },
      icon: 'arrow-u',
    },
    {
      host: 'HV-DC1-A01',
      check: 'Agent',
      state: { status: 'info', message: 'Version 4.12, current' },
    },
    { host: 'HV-DC2-T01', check: 'Agent', state: { status: 'idle' } },
  ];
}
