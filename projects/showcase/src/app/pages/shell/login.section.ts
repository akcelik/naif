import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifField,
  NaifIcon,
  NaifInput,
  NaifPageHeader,
  NaifLogin,
  NaifBadge,
  NaifTag,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-48: the one screen with nothing else on it. */
@Component({
  selector: 'app-login-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifField,
    NaifIcon,
    NaifInput,
    NaifPageHeader,
    NaifLogin,
    NaifBadge,
    NaifTag,
  ],
  template: `
    <section class="component" id="login" aria-labelledby="login-h">
      <div class="component__label nf-cetvel" lang="en">§18 · Login</div>
      <h2 id="login-h" class="component__title">Giriş sayfası</h2>
      <p class="component__lead">
        Üzerinde başka hiçbir şey olmayan tek ekran. Ürünün yanı zemindedir: üstte marka, ortada bir
        resim, dipte ürünün ne olduğu. Form sonda, kabuğun kâğıdından bir sütunda durur; bir
        çizgiyle ayrılır, gölgesi ve parıltısı yoktur. Kurulumun ne olduğu (üretim, deneme) en üstte
        bir şeritte okunur, parola yazılmadan önce. Dar ekranda tek sütun olur: marka ve sözler
        önce, form ardından; resim çekilir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yan</b>zemin; marka 48 px glif kutusu + ad 20/600; resim <code>text-tertiary</code>,
          çizgiyle; söz 14 <code>text-secondary</code>, başlığı 26/600
        </p>
        <p class="nf-note">
          <b>Form</b><code>surface-sheet</code> sütunu, başında <code>line-frame</code>; formun eni
          küçük pencereninki, 440 px; 48 px iç boşluk
        </p>
        <p class="nf-note">
          <b>Şerit</b><code>surface-band</code>, altında <code>line-frame</code>; üretimde
          <code>fill-critical-quiet</code>, tehlikeli butonun tonu
        </p>
        <p class="nf-note">
          <b>Dokunmatik</b>alanlar <code>size="lg"</code>, buton <code>size="lg"</code>, 40 px:
          tabletten açılan ekran
        </p>
        <p class="nf-note">
          <b>Erişim</b>yan <code>header</code>, şerit adlı bir <code>section</code>, resim
          <code>aria-hidden</code>; formun çevresine <code>main</code>
        </p>
        <p class="nf-note">
          <b>Yükseklik</b>en az pencere kadar, <code>100vh</code> (varsa <code>100dvh</code>),
          UIStruct'ınki gibi: kabı kısa bir sayfada form ve resim ekranın dibine iner. Şekillerin
          pencereleri kendi yüksekliklerini verir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §18; K-48</p>
      </div>

      <app-demo
        letter="A"
        heading="Üretimdeki bir kurulum"
        description="Şerit kurulumun üretim olduğunu söyler, tehlikeli butonun plakasıyla; adın yanında bir tag, ortada bir kümenin çizimi, dipte ürünün iki cümlesi. Form kullanıcı adı, parola ve iki yol: dizin hesabı ya da tek oturum. Pencere 640 px yüksek; dar bir pencerede tek sütuna döner."
      >
        <ng-template>
          <div class="window bleed window--a">
            <naif-login layout="full" brandIcon="cl" brandName="Console" bandStatus="critical">
              <div naifLoginBand>Production · <span class="mono">dc2-console</span></div>
              <naif-tag naifLoginBrandMeta>Evaluation</naif-tag>
              <svg naifLoginArt class="art" viewBox="0 0 480 272" fill="none">
                <rect x="40" y="40" width="48" height="48" />
                <rect x="160" y="24" width="48" height="48" />
                <rect x="272" y="24" width="48" height="48" />
                <rect x="392" y="40" width="48" height="48" />
                <path class="dash" d="M88 64 H160 M208 48 H272 M320 48 H392" />
                <path d="M64 88 L184 216 M184 72 L216 216 M296 72 L264 216 M416 88 L296 216" />
                <rect x="160" y="216" width="160" height="32" />
                <path d="M176 232 H304" />
                <path d="M432 216 l16 16 -16 16 -16 -16 z" />
                <path class="dash" d="M320 232 H416" />
              </svg>
              <div naifLoginAside>
                <h3>Hosts, clusters and the storage they share.</h3>
                <p>One console for the estate; every change it makes is recorded.</p>
              </div>
              <form naifLoginMain class="form" (submit)="$event.preventDefault()">
                <naif-page-header title="Sign in" [level]="3" />
                <p class="say">Use your directory account.</p>
                <naif-field label="Username" size="lg">
                  <input naif-input autocomplete="username" spellcheck="false" />
                </naif-field>
                <naif-field label="Password" size="lg">
                  <input naif-input type="password" autocomplete="current-password" />
                </naif-field>
                <div class="actions">
                  <button naif-button variant="primary" size="lg" type="submit">Sign in</button>
                  <button naif-button size="lg" icon="key">Single sign-on</button>
                </div>
                <p class="audit">
                  <naif-icon name="shield" [size]="14" />
                  <span>Every sign-in, accepted or refused, is recorded.</span>
                </p>
              </form>
            </naif-login>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Dar ekranda, ikinci adım"
        description="360 px: tek sütun. Şerit nötr, kurulumun durumu yanındaki sözdedir. Marka ve sözler üstte, resim yok; form ardından. Parola kabul edildi, yalnız kod kaldı: kod alanı hatasıyla, kurtarma kodu sessiz bir butonda."
      >
        <ng-template>
          <div class="window window--b">
            <naif-login layout="full" brandIcon="cl" brandName="Console">
              <div naifLoginBand><naif-badge status="warning">Staging</naif-badge></div>
              <div naifLoginAside>
                <p>One console for the estate; every change it makes is recorded.</p>
              </div>
              <form naifLoginMain class="form" (submit)="$event.preventDefault()">
                <naif-page-header title="Enter the code" [level]="3" />
                <p class="say">Step 2 of 2. Open your authenticator app for ops-compute.</p>
                <naif-field
                  label="Code"
                  size="lg"
                  error="That code has expired. Enter the one your app shows now."
                >
                  <input
                    naif-input
                    class="mono"
                    dir="ltr"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    value="482 913"
                  />
                </naif-field>
                <div class="actions">
                  <button naif-button variant="primary" size="lg" type="submit">Verify</button>
                  <button naif-button variant="flat" size="lg">Use a recovery code</button>
                </div>
              </form>
            </naif-login>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifLogin"
        [rows]="[
          [
            'naif-login',
            'component',
            '—',
            'Giriş sayfası; kabını doldurur, kaba bir yükseklik verin',
          ],
          [
            'layout',
            'center · split · full',
            'center',
            'Ortada tek sütun; iki yan gölgeli tek kâğıtta; iki yan kenardan kenara',
          ],
          ['maxWidth', 'number', '880', 'center sütununun ve split kâğıdının en geniş hâli, px'],
          ['mainWidth', 'number', 'küçük pencere + 96', 'full’da form sütununun eni, px'],
          ['brandIcon', 'NaifIconKey', '—', 'Markanın glifi; verilmezse kutu çizilmez'],
          ['brandName', 'string', '—', 'Ürünün adı, glifin yanında'],
          ['tagline', 'string', '—', 'Ürünün sözlerinin üstünde kısa satır, LABEL'],
          [
            'bandStatus',
            'NaifStatus',
            'neutral',
            'Şeridin durumu: sözlerin önünde nokta; critical tehlike plakası',
          ],
          ['bandLabel', 'string', 'Environment', 'Şeridin ekran okuyucudaki adı'],
          [
            'art',
            'none · network · grid',
            'none',
            'Naif kendi resmini çizmez; resim naifLoginArt’ta',
          ],
          ['[naifLoginBand]', 'slot', '—', 'Ortam şeridi, en üstte; boşsa çizilmez'],
          ['[naifLoginBrandMeta]', 'slot', '—', 'Adın yanında: kurulumun türü'],
          ['[naifLoginArt]', 'slot', '—', 'Ortadaki resim; süstür, dar ekranda çekilir'],
          ['[naifLoginAside]', 'slot', '—', 'Yanın dibinde: ürün bir iki cümleyle'],
          ['[naifLoginStatus]', 'slot', '—', 'Yanın en dibinde: hizmetlerin durumu'],
          [
            '[naifLoginMain]',
            'slot',
            '—',
            'split ve full’da form sütunu; 440 px, dikeyde ortada. center’da içerik',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      /* A window on the page: the sign-in is a whole screen, so it is
         lifted off the page by the sheet's shadow, as the shell's is (K-80). */
      .window {
        display: grid;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }
      .bleed {
        width: min(1440px, 100vw - 64px);
        margin-inline-start: calc(50% - min(720px, 50vw - 32px));
      }
      .window--a {
        min-height: 640px;
      }
      /* The figures are windows of their own: the screen is the window's
         height, not the page's. */
      .window naif-login {
        min-height: 0;
      }
      .window--b {
        width: min(360px, 100%);
      }
      .art {
        width: 100%;
        max-width: 480px;
        height: auto;
        stroke: currentColor;
      }
      .art * {
        stroke-width: 1px;
        vector-effect: non-scaling-stroke;
      }
      .art .dash {
        stroke-dasharray: 4 4;
      }
      .form {
        display: grid;
        gap: 16px;
      }
      .say {
        margin: -8px 0 0;
        font: var(--nf-type-body);
        color: var(--nf-text-secondary);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .audit {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 8px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .mono {
        font-family: var(--nf-font-mono);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class LoginSection {}
