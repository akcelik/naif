import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField, NaifKnob, type NaifKnobStatus } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One knob shown in one state: hover and focus are held by data-naif-state. */
interface Shown {
  label: string;
  force: 'hover' | 'focus' | null;
  control: FormControl<number | null>;
  error?: string;
}

/** Decision K-56: a value on a dial — a fan's duty, a limit, a weight. */
@Component({
  selector: 'app-knob-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifField, NaifKnob, ReactiveFormsModule],
  template: `
    <section class="component" id="knob" aria-labelledby="knob-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Knob</div>
      <h2 id="knob-h" class="component__title">Düğme</h2>
      <p class="component__lead">
        Bir aralıktaki değeri kadranda tutan kontrol: bir fanın devri, bir sınır, bir ağırlık.
        Altında tarayıcının kendi kaydırıcısı durur; ok tuşları, Page Up ve Page Down, Home ve End
        onunla çalışır, alanın etiketi onu adlandırır. İmleçle yukarı sürüklemek ya da tekerlek
        çevirmek değeri adım adım değiştirir. Yay meter'ın 2 px çizgisidir, iz kontrol çizgisinin
        tonunda, dolgu ve uçtaki çentik etkileşimin mavisinde; renk durum değildir, hata kırmızıdır.
        Değerin kendisi bir durum taşıyorsa <code>status</code> yayı o durumun tonuna çevirir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yay</b>270°, 2 px; iz <code>line-control</code>, dolgu ve çentik <code>accent</code>,
          imleçte <code>accent-hover</code>
        </p>
        <p class="nf-note">
          <b>Değer</b>ortada 22/600, adımın ondalığıyla; altında ad 12.5
          <code>text-tertiary</code>
        </p>
        <p class="nf-note"><b>Sürükleme</b>150 px bütün aralık; tekerlek bir adım</p>
        <p class="nf-note"><b>Odak</b>kadranın çevresinde hâle; hata kırmızı, kapalı soluk</p>
        <p class="nf-note">
          <b>Durum</b><code>status</code>: dolgu ve çentik <code>status-ok</code>,
          <code>status-watch</code>, <code>status-critical</code>; hata ve kapalı yine önce gelir
        </p>
        <p class="nf-note">
          <b>Kalınlık</b><code>thickness</code> alınır, çizilmez: yay her boyda 2 px
        </p>
        <p class="nf-note">
          <b>Erişim</b>native <code>input type="range"</code>; etiket alandan, hata ve not
          <code>aria-describedby</code> ile
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct knob; K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Düğmenin durumları"
        description="Alanın içinde: dinlenirken, imleç üstündeyken, odaktayken, hatalı ve kapalı. Hata alanın altında söylenir ve yay kırmızıya döner."
      >
        <ng-template>
          <div class="states">
            @for (s of shown; track s.label) {
              <div class="state">
                <span class="state__name" lang="en">{{ s.label }}</span>
                <naif-field
                  [label]="'Fan duty'"
                  [error]="s.error ?? ''"
                  [attr.data-naif-state]="s.force"
                >
                  <naif-knob [formControl]="s.control" [size]="88" />
                </naif-field>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Kendi adıyla ve kendi adımıyla"
        description="Alansız bir düğme adını kadranın altında taşır. Adım ondalıklıysa değer o kadar ondalıkla yazılır; ölçü ve aralık sayfanın işidir."
      >
        <ng-template>
          <div class="row">
            <naif-knob
              label="CPU weight"
              [min]="0"
              [max]="10000"
              [step]="100"
              [formControl]="cpu"
            />
            <naif-knob
              label="Memory weight"
              [min]="0"
              [max]="1"
              [step]="0.05"
              [formControl]="memory"
            />
            <naif-knob
              label="Queue depth"
              [min]="1"
              [max]="64"
              [size]="120"
              [formControl]="queue"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Durumun tonunda"
        description="Değer bir eşiğe göre okunuyorsa yay o durumun tonunu alır: varsayılan etkileşimin mavisi, sonra sağlıklı, dikkat ve kritik. Kalınlık verilse de yay 2 px kalır; sondaki düğmeye on dört verildi."
      >
        <ng-template>
          <div class="row">
            @for (t of toned; track t.status) {
              <naif-knob
                [label]="t.label"
                [status]="t.status"
                [thickness]="t.thickness"
                [formControl]="t.control"
              />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifKnob"
        [rows]="[
          ['formControl · ngModel', 'number', 'min', 'Değer forma bağlanır (ControlValueAccessor)'],
          ['min · max', 'number', '0 · 100', 'Aralığın uçları'],
          ['step', 'number', '1', 'Adım; değer bu adıma oturur, ondalığı yazımı belirler'],
          ['size', 'number', '96', 'Kadranın çapı, px'],
          [
            'status',
            'NaifKnobStatus',
            'accent',
            'accent · success · warning · critical: yayın ve çentiğin tonu',
          ],
          ['thickness', 'number', '9', 'UIStruct adı; alınır, çizilmez: yay 2 px'],
          ['label', 'string', '—', 'Alansızken kadranın altındaki ad ve erişilebilir ad'],
          ['disabled', 'boolean', 'false', 'Kapalı; formun disable() çağrısı da kapatır'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .states {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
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
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 32px;
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 1080px) {
        .states {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `,
  ],
})
export class KnobSection {
  protected readonly cpu = new FormControl(5000);
  protected readonly memory = new FormControl(0.65);
  protected readonly queue = new FormControl(32);
  protected readonly toned: {
    label: string;
    status: NaifKnobStatus;
    thickness: number;
    control: FormControl<number | null>;
  }[] = [
    { label: 'Fan duty', status: 'accent', thickness: 9, control: new FormControl(40) },
    { label: 'Cache hit', status: 'success', thickness: 9, control: new FormControl(92) },
    { label: 'Disk busy', status: 'warning', thickness: 9, control: new FormControl(78) },
    { label: 'Pool used', status: 'critical', thickness: 14, control: new FormControl(97) },
  ];
  protected readonly shown: Shown[] = [
    { label: 'rest', force: null, control: new FormControl(40) },
    { label: 'hover', force: 'hover', control: new FormControl(40) },
    { label: 'focus', force: 'focus', control: new FormControl(40) },
    {
      label: 'error',
      force: null,
      control: new FormControl(100),
      error: 'Full duty is held for the cooling test.',
    },
    { label: 'disabled', force: null, control: new FormControl({ value: 60, disabled: true }) },
  ];
}
