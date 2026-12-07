import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NAIF_MASKS,
  NaifField,
  NaifFile,
  NaifInputMask,
  NaifInputOtp,
  NaifNumber,
  NaifPassword,
  NaifRange,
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
  unit?: string;
}

function states<T>(
  name: string,
  empty: T,
  filled: T,
  extra: Partial<Record<'error' | 'hint' | 'unit', string>> = {},
  wrong: T = filled,
): Shown<T>[] {
  return [
    { label: `${name} · rest`, force: null, control: new FormControl(empty) as FormControl<T> },
    { label: `${name} · hover`, force: 'hover', control: new FormControl(empty) as FormControl<T> },
    { label: `${name} · focus`, force: 'focus', control: new FormControl(empty) as FormControl<T> },
    {
      label: `${name} · filled`,
      force: null,
      control: new FormControl(filled) as FormControl<T>,
      hint: extra.hint,
      unit: extra.unit,
    },
    {
      label: `${name} · error`,
      force: null,
      control: new FormControl(wrong) as FormControl<T>,
      error: extra.error,
      unit: extra.unit,
    },
    {
      label: `${name} · disabled`,
      force: null,
      control: new FormControl({ value: filled, disabled: true }) as FormControl<T>,
      unit: extra.unit,
    },
  ];
}

/**
 * Decision K-50: the fields UIStruct has beyond the text field — a password,
 * a number, a masked value, a one-time code, files and a slider. Each sits
 * in naif-field as an input does, and takes its plate, label and states.
 */
@Component({
  selector: 'app-entry-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ReactiveFormsModule,
    NaifField,
    NaifFile,
    NaifInputMask,
    NaifInputOtp,
    NaifNumber,
    NaifPassword,
    NaifRange,
  ],
  template: `
    <section class="component" id="password" aria-labelledby="password-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Password</div>
      <h2 id="password-h" class="component__title">Password</h2>
      <p class="component__lead">
        Parola, alanın plakasında bir input ve bir göz. Göz basılı olduğu sürece yazılanı gösterir;
        adı değişmez, basılı olduğunu söyler. Caps Lock açıksa plaka bunu kehribar bir notla söyler:
        tarayıcı Caps Lock'u sormaya izin vermez, ancak bir tuşla öğrenilir. Yeni parolada
        <code>meter</code> gücü bir sözle ve plakanın dibinde 2 px'lik bir çizgiyle çizer.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Göz</b>flat ikon butonu, <code>aria-pressed</code>; tek ad</p>
        <p class="nf-note">
          <b>Güç</b>uzunluk, iki harf boyu, rakam, işaret: dört basamak · söz + 2 px çizgi
        </p>
        <p class="nf-note">
          <b>Parola yöneticisi</b><code>autocomplete</code> current-password / new-password
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Alanın bütün hâlleri: plaka tonu, odakta çini mavisinin soluğu, hatada kırmızının soluğu. Caps Lock notunu görmek için dolu alana Caps Lock açıkken bir harf yazın."
      >
        <ng-template>
          <div class="grid">
            @for (s of passwords; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-password [formControl]="s.control" placeholder="Password" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yeni parola"
        description="meter açıkken güç, sözle ve plakanın dibindeki çizgiyle gösterilir; ikisi de durum rengini taşır. Söz aria-describedby ile alana bağlıdır ve değiştiğinde nazikçe duyurulur."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (s of strengths; track s.label) {
              <naif-field [label]="s.label">
                <naif-password [formControl]="s.control" meter autocomplete="new-password" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPassword"
        [rows]="[
          ['placeholder', 'string', '—', 'Boşken'],
          ['meter', 'boolean', 'false', 'Güç: söz + plakanın dibinde 2 px çizgi'],
          ['strengthLabels', 'string[]', 'Weak · Fair · Good · Strong', 'Zayıftan güçlüye'],
          [
            'showLabel',
            'string',
            'Show password',
            'Gözün tek adı; aria-pressed basılı olduğunu söyler',
          ],
          ['hideLabel', 'string', '—', 'UIStruct API’si için; ad değişmez'],
          ['autocomplete', 'string', 'current-password', 'Yeni parolada new-password'],
          ['size', 'sm | md | lg', '—', 'Plakanın boyu; verilmezse field’ınki'],
          ['capsLockText', 'string', 'Caps Lock is on', 'Boş dize: uyarı hiç çıkmaz'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          ['(capsLock)', 'boolean', '—', 'Bir tuşla öğrenilen Caps Lock değişti'],
          ['naifPasswordScore(value)', '0–4', '—', 'Gücün hesabı'],
        ]"
      />
    </section>

    <section class="component" id="number" aria-labelledby="number-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Number</div>
      <h2 id="number-h" class="component__title">Number</h2>
      <p class="component__lead">
        Sayı alanı bir spinbutton'dır: oklar birer adım, Page Up ve Page Down onar adım, Home ve End
        sınırlara gider. Yazmak serbesttir ("-" ve "1." yazılırken kalır); alandan çıkınca değer
        sınırlara çekilir ya da sayı değilse önceki değere döner. − ve + işaretçi içindir, birimden
        sonra durur, sekme sırasına girmez; sınırda söner. Sayı sağa yaslıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Rol</b><code>spinbutton</code>, aria-valuemin/max/now</p>
        <p class="nf-note"><b>Adım</b>↑↓ step · PgUp/PgDn ×10 · Home/End sınır</p>
        <p class="nf-note"><b>Butonlar</b>flat, tabindex −1, birimin ardında</p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Birim alanındır; − ve + birimden sonra gelir. Değer en çoğa ulaşınca + söner."
      >
        <ng-template>
          <div class="grid">
            @for (s of numbers; track s.label) {
              <naif-field
                [label]="s.label"
                [unit]="s.unit ?? ''"
                [error]="s.error ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-number [formControl]="s.control" [min]="1" [max]="64" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Üç boy, ondalık adım"
        description="Field'ın üç boyu: butonlar küçük alanda küçük, büyükte orta. Adım 0.5 olduğunda değer adımın ondalığıyla yazılır."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (z of sizes; track z.size) {
              <naif-field [label]="z.label" [size]="z.size" unit="GB">
                <naif-number [formControl]="z.control" [min]="0" [step]="0.5" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifNumber"
        [rows]="[
          ['min / max', 'number | null', 'null', 'Sınırlar; çıkışta değer buraya çekilir'],
          ['step', 'number', '1', 'Bir adım; ondalığı yazımı belirler'],
          ['placeholder', 'string', '—', 'Boşken'],
          ['ariaLabel', 'string', '—', 'Field dışında kullanılırsa'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          [
            'incrementLabel / decrementLabel',
            'string',
            'Increment / Decrement',
            '+ ve − butonlarının adı',
          ],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
        ]"
      />
    </section>

    <section class="component" id="input-mask" aria-labelledby="mask-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Input mask</div>
      <h2 id="mask-h" class="component__title">Input mask</h2>
      <p class="component__lead">
        Biçimi olan bir değer: maske yazıldıkça uygulanır, uymayan karakter düşer. 9 rakam, A harf,
        H onaltılık rakam, * ikisinden biri; geri kalanını maske kendisi yazar. Değer biçimli
        metindir. Maske, verilmezse placeholder'dır. Kimlik ve sayı gibi her dilde soldan sağa
        okunur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Hazır maskeler</b><code>NAIF_MASKS</code>: phoneTr, nationalIdTr, creditCard, mac, wwpn
        </p>
        <p class="nf-note"><b>Yön</b><code>dir="ltr"</code>, sağdan sola sayfada da</p>
      </div>

      <app-demo
        letter="A"
        heading="Maskeler ve durumlar"
        description="Bir MAC adresi ve bir WWPN büyük harfle yazılır; telefon boşluklarını maske koyar. Yazın: uymayan karakter düşer."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (s of masks; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-input-mask [mask]="s.mask" [uppercase]="s.upper" [formControl]="s.control" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Üç boy"
        description="Boyu kontrolün kendisi taşır: size verilince alan onunla çizilir, verilmezse alanın ya da çevresindeki naifControlSize'ın boyu geçer."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (z of maskSizes; track z.size) {
              <naif-field [label]="z.label">
                <naif-input-mask [mask]="mac" uppercase [size]="z.size" [formControl]="z.control" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifInputMask"
        [rows]="[
          ['mask', 'string', '—', 'Zorunlu; 9 · A · H · * ve yazılan karakterler'],
          ['placeholder', 'string', 'maske', 'Boşken'],
          ['uppercase', 'boolean', 'false', 'Harfler büyük (MAC, WWPN)'],
          [
            'size',
            'sm | md | lg',
            '—',
            'Plakanın boyu; verilmezse field’ınki ya da naifControlSize',
          ],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          ['naifMask(raw, mask, uppercase)', 'string', '—', 'Biçimlendirmenin kendisi'],
        ]"
      />
    </section>

    <section class="component" id="one-time-code" aria-labelledby="otp-h">
      <div class="component__label nf-cetvel" lang="en">§8 · One-time code</div>
      <h2 id="otp-h" class="component__title">One-time code</h2>
      <p class="component__lead">
        Tek kullanımlık kod, her karakter bir hücre. Hücre de bir plakadır: alan kadar yüksek,
        sekizde yedisi kadar geniş. Karakter imleci ileri taşır, boş hücrede Backspace geri gider, ←
        → gezer. Yapıştırılan ya da sistemin doldurduğu kod hücrelere yayılır. Hücreler alanın
        etiketiyle adlanmış bir gruptur; her hücre "Character 2 of 6" der.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Hücre</b>alan boyu × 7/8; mono, type-value-s</p>
        <p class="nf-note"><b>Gruplama</b><code>groupSize</code> 3: 123 – 456</p>
        <p class="nf-note"><b>Sistem</b>ilk hücre <code>autocomplete="one-time-code"</code></p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Alanın hâli ilk hücrede gösterilir; gerçekte imlecin olduğu hücre çini mavisini alır."
      >
        <ng-template>
          <div class="grid grid--2">
            @for (s of codes; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-input-otp [formControl]="s.control" [groupSize]="3" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Gizli, dört hane, üç boy"
        description="masked her karakteri bir nokta yapar. Hücrenin ölçüsü alanın boyundan gelir."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (z of pins; track z.size) {
              <naif-field [label]="z.label" [size]="z.size">
                <naif-input-otp [formControl]="z.control" [length]="4" masked />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifInputOtp"
        [rows]="[
          ['length', 'number', '6', 'Hücre sayısı'],
          ['groupSize', 'number', '0', 'Bu kadar hücrede bir tire; 0 yok'],
          ['masked', 'boolean', 'false', 'Karakter nokta olarak'],
          ['autofocus', 'boolean', 'false', 'Çizilince ilk hücre odak alır'],
          ['fill', 'boolean', 'false', 'Hücreler alanın genişliğine yayılır'],
          ['align', 'start | center | end', 'start', 'Hücrelerin yeri'],
          ['size', 'md | lg', 'md', 'Alanın dışında hücrelerin boyu; içindeyken field’ınki'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          ['focus(index)', 'yöntem', '—', 'Reddedilen koddan sonra imleci ilk hücreye'],
        ]"
      />
    </section>

    <section class="component" id="file" aria-labelledby="file-h">
      <div class="component__label nf-cetvel" lang="en">§8 · File</div>
      <h2 id="file-h" class="component__title">File</h2>
      <p class="component__lead">
        Gönderilecek dosyalar: alana sürüklenir ya da sistemin seçicisiyle seçilir. Kontrol, native
        dosya input'udur; Tab ona ulaşır, Enter seçiciyi açar, etiket onundur. Çevresindeki bölge
        bir plakadır, kesik çizgi yok: işaretçide bir ton koyu, klavyede ve dosya üstündeyken çini
        mavisinin soluğu. Seçilen dosyalar altında boyutlarıyla listelenir; bırakılanlar
        <code>accept</code>'e tabidir.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Bölge</b>alan boyu × 2; plaka, çizgisiz</p>
        <p class="nf-note"><b>Boyut</b>1024 tabanı; değer ve birim ayrı</p>
        <p class="nf-note"><b>Kaldır</b>flat ikon butonu, adı dosyanın adıyla</p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Dolu bölgede dosyalar listelenir; her birinin boyutu ve kaldıran bir butonu vardır."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (s of files; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-file accept=".pem,.crt,.pfx" multiple [formControl]="s.control" />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifFile"
        [rows]="[
          ['multiple', 'boolean', 'false', 'Birden çok dosya'],
          ['accept', 'string', '—', '.pem,.pfx · image/* · tam tür; bırakılanlar da'],
          ['dropLabel', 'string', 'Drag files here or', 'Bölgenin sözü'],
          ['browseLabel', 'string', 'browse', 'Seçiciyi açan söz'],
          ['removeLabel', 'string', 'Remove', 'Kaldır butonunun adı; dosya adı ardından'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
          ['remove(file)', 'yöntem', '—', 'Bir dosyayı çıkarır'],
          ['naifFileAccepted(file, accept)', 'boolean', '—', 'Bir dosya listeye uyuyor mu'],
        ]"
      />
    </section>

    <section class="component" id="range" aria-labelledby="range-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Range</div>
      <h2 id="range-h" class="component__title">Range</h2>
      <p class="component__lead">
        Kaydırıcı, native range input'unun üstündedir. İz 2 px'lik bir çizgi, değere kadarki kısmı
        çini mavisi; tutamak bir anahtarınki gibi 10 px'lik bir kare. Tuşlar platformun: oklar adım,
        Page Up ve Page Down, Home ve End. <code>valueFormat</code> gösterilen ve okunan değeri
        yazar ("20%"); model sayı kalır.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>İz</b>2 px <code>line-control</code>; dolgu accent</p>
        <p class="nf-note"><b>Tutamak</b>10 × 10; odak hâlesi yalnız tutamakta</p>
        <p class="nf-note"><b>Okunan</b><code>aria-valuetext</code> valueFormat'tan</p>
      </div>

      <app-demo
        letter="A"
        heading="Durumlar"
        description="Hover ve odak tutamakta gösterilir; iz yerinde kalır."
      >
        <ng-template>
          <div class="grid grid--3">
            @for (s of ranges; track s.label) {
              <naif-field
                [label]="s.label"
                [error]="s.error ?? ''"
                [hint]="s.hint ?? ''"
                [attr.data-naif-state]="s.force"
              >
                <naif-range
                  [formControl]="s.control"
                  [min]="5"
                  [max]="50"
                  [step]="5"
                  showValue
                  [valueFormat]="percent"
                />
              </naif-field>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifRange"
        [rows]="[
          ['min / max', 'number', '0 / 100', 'Sınırlar'],
          ['step', 'number', '1', 'Bir adım'],
          ['showValue', 'boolean', 'false', 'Değer izin ardında yazılır'],
          ['valueFormat', '(value) => string', '—', 'Gösterilen ve okunan değer; model sayı kalır'],
          ['disabled', 'boolean', 'false', 'Formun setDisabledState’i de verir'],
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
      .grid--2 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      @media (max-width: 900px) {
        .grid,
        .grid--3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .grid,
        .grid--2,
        .grid--3 {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class EntrySection {
  protected readonly percent = (value: number): string => `${value}%`;

  protected readonly passwords = states('Password', '', 'Correct-Horse-9', {
    error: 'The password is not right.',
    hint: 'At least 12 characters.',
  });
  protected readonly strengths = [
    { label: 'New password · weak', control: new FormControl('vmware') },
    { label: 'New password · fair', control: new FormControl('vmware2024') },
    { label: 'New password · strong', control: new FormControl('Correct-Horse-9') },
  ];

  protected readonly numbers = states<number | null>(
    'vCPU',
    null,
    8,
    {
      error: 'Leave two vCPU to the host: at most 62.',
      unit: 'vCPU',
    },
    64,
  );
  protected readonly sizes = (['sm', 'md', 'lg'] as const).map((size) => ({
    size,
    label: `Size · ${size === 'sm' ? 'small' : size === 'md' ? 'medium' : 'large'}`,
    control: new FormControl<number | null>(127.5),
  }));

  protected readonly mac = NAIF_MASKS.mac;
  protected readonly maskSizes = (['sm', 'md', 'lg'] as const).map((size) => ({
    size,
    label: `MAC address · ${size === 'sm' ? 'small' : size === 'md' ? 'medium' : 'large'}`,
    control: new FormControl<string | null>('001b44a1c2d3'),
  }));

  protected readonly masks: (Shown<string | null> & { mask: string; upper: boolean })[] = [
    {
      label: 'MAC address · rest',
      mask: NAIF_MASKS.mac,
      upper: true,
      force: null,
      control: new FormControl(''),
    },
    {
      label: 'MAC address · focus',
      mask: NAIF_MASKS.mac,
      upper: true,
      force: 'focus',
      control: new FormControl('001b44'),
    },
    {
      label: 'WWPN · filled',
      mask: NAIF_MASKS.wwpn,
      upper: true,
      force: null,
      hint: 'Eight hex octets.',
      control: new FormControl('20000025b51a000f'),
    },
    {
      label: 'Phone · filled',
      mask: NAIF_MASKS.phoneTr,
      upper: false,
      force: null,
      control: new FormControl('2125550142'),
    },
    {
      label: 'Phone · error',
      mask: NAIF_MASKS.phoneTr,
      upper: false,
      force: null,
      error: 'Enter all ten digits.',
      control: new FormControl('212555'),
    },
    {
      label: 'National ID · disabled',
      mask: NAIF_MASKS.nationalIdTr,
      upper: false,
      force: null,
      control: new FormControl({ value: '10000000146', disabled: true }),
    },
  ];

  protected readonly codes = states(
    'Code',
    '',
    '913482',
    { error: 'The code has expired. Request a new one.', hint: 'Sent to the authenticator app.' },
    '913',
  );
  protected readonly pins = (['sm', 'md', 'lg'] as const).map((size) => ({
    size,
    label: `PIN · ${size === 'sm' ? 'small' : size === 'md' ? 'medium' : 'large'}`,
    control: new FormControl('4071'),
  }));

  protected readonly files = states<File[]>(
    'Certificate',
    [],
    typeof File === 'undefined'
      ? []
      : [
          new File([new Uint8Array(3891)], 'vcenter.example.lan.crt'),
          new File([new Uint8Array(1700)], 'vcenter.example.lan.pem'),
        ],
    { error: 'The certificate has expired.', hint: 'PEM, CRT or PFX, up to 64 KB.' },
  );

  protected readonly ranges = states<number>(
    'Rebalance above',
    20,
    35,
    {
      error: 'Above the 30% guardrail.',
      hint: 'Hosts further apart than this are evened out.',
    },
    40,
  );
}
