import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifColorPicker, NaifField } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One picker shown in one state: hover and focus are held by data-naif-state. */
interface Shown {
  label: string;
  force: 'hover' | 'focus' | null;
  control: FormControl<string | null>;
  error?: string;
  reason?: string;
}

/** Decision K-56: a colour the user gives a thing — a tag, a rack, a cluster on a map. */
@Component({
  selector: 'app-color-picker-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifField, NaifColorPicker, ReactiveFormsModule],
  template: `
    <section class="component" id="color-picker" aria-labelledby="color-picker-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Color picker</div>
      <h2 id="color-picker-h" class="component__title">Renk seçici</h2>
      <p class="component__lead">
        Kullanıcının bir şeye verdiği renk: bir etiketin, bir kabinin, haritadaki bir kümenin.
        Renkler kullanıcının verisidir, arayüzün değil; bu yüzden örnekler kendi renklerinde
        çizilir, seçicinin kendisi Naif'in plakası ve katmanıdır. Düğme bir alan plakasıdır; açılan
        panel kenarsız bir sheet ve paspartudur. Bir örnek seçmek paneli kapatır ve odağı düğmeye
        geri verir; altı haneli bir hex yazmak da seçer.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Düğme</b>alan plakası; 16 px örnek 1 px <code>line-frame</code> çerçeveyle, değer mono
        </p>
        <p class="nf-note">
          <b>Panel</b>katman: <code>surface-sheet</code> + paspartu; 216 px, altı sütun örnek, 8 px
          aralık; altında hex alanı
        </p>
        <p class="nf-note">
          <b>Seçili</b>örneğin çevresinde 2 px <code>accent</code> halka, içe dönük gölgeyle
        </p>
        <p class="nf-note">
          <b>Erişim</b>düğme <code>aria-haspopup="dialog"</code>; örnekler
          <code>aria-pressed</code>, adı hex; Esc kapatır
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct color-picker; K-9, K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Seçicinin durumları"
        description="Alanın içinde boş, imleç üstündeyken, odaktayken, dolu, hatalı, kapalı ve yetkisiz. Boşken örnek kesik çerçevedir; düğme açıldığında örnekler bir katmanda belirir. Yetkisiz düğme odak alır, açılmaz; gerekçe Naif tooltip'indedir."
      >
        <ng-template>
          <div class="states">
            @for (s of shown; track s.label) {
              <div class="state">
                <span class="state__name" lang="en">{{ s.label }}</span>
                <naif-field
                  label="Rack colour"
                  [error]="s.error ?? ''"
                  [attr.data-naif-state]="s.force"
                >
                  <naif-color-picker [formControl]="s.control" [disabledReason]="s.reason ?? ''" />
                </naif-field>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Panel açık, sayfada"
        description="Belgelemek için panel yerinde açık çizilir; gerçek kullanımda tarayıcının üst katmanında açılır. Örnekler sayfanın verdiği listedir; seçilen örnek halkasını taşır, hex alanı yazılanı denetler."
      >
        <ng-template>
          <div class="narrow">
            <naif-field label="Cluster colour on the map">
              <naif-color-picker inline [swatches]="clusterColours" [formControl]="cluster" />
            </naif-field>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifColorPicker"
        [rows]="[
          ['formControl · ngModel', 'string', '—', 'Seçilen renk, #rrggbb (ControlValueAccessor)'],
          ['swatches', 'string[]', 'NAIF_COLOR_SWATCHES', 'Panelde sunulan renkler'],
          ['placeholder', 'string', 'Pick a color', 'Boşken düğmenin sözü'],
          ['inline', 'boolean', 'false', 'Paneli sayfanın akışında açık çizer (belge)'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['disabled', 'boolean', 'false', 'Kapalı; formun disable() çağrısı da kapatır'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odak alır, açılmaz, değer kalır',
          ],
          [
            'toggle() / pick(color)',
            '—',
            '—',
            'Sayfadan açar ya da kapatır; bir rengi seçip kapatır',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .states {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 20px 16px;
      }
      .state {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .state__name {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .narrow {
        max-width: 280px;
        min-width: 0;
        padding-block-end: 140px;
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
export class ColorPickerSection {
  protected readonly shown: Shown[] = [
    { label: 'empty', force: null, control: new FormControl('') },
    { label: 'hover', force: 'hover', control: new FormControl('') },
    { label: 'focus', force: 'focus', control: new FormControl('') },
    { label: 'filled', force: null, control: new FormControl('#7b9ec8') },
    {
      label: 'error',
      force: null,
      control: new FormControl(''),
      error: 'Pick a colour for the rack.',
    },
    {
      label: 'disabled',
      force: null,
      control: new FormControl({ value: '#bfae6a', disabled: true }),
    },
    {
      label: 'unauthorised',
      force: null,
      control: new FormControl({ value: '#bfae6a', disabled: true }),
      reason: 'Requires Facilities Admin role',
    },
  ];
  protected readonly clusterColours = [
    '#7b9ec8',
    '#5a8f6a',
    '#bfae6a',
    '#c87b7b',
    '#8f7bc8',
    '#5a5a64',
  ];
  protected readonly cluster = new FormControl('#5a8f6a');
}
