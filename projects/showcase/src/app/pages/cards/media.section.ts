import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifMediaFrame, NaifQr } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

/** Decision K-54: a live picture in a frame, and a code to be scanned. */
@Component({
  selector: 'app-media-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifMediaFrame, NaifQr],
  template: `
    <section class="component" id="media-frame" aria-labelledby="media-frame-h">
      <div class="component__label nf-cetvel" lang="en">§19 · Media frame</div>
      <h2 id="media-frame-h" class="component__title">Görüntü çerçevesi</h2>
      <p class="component__lead">
        Oranı sabit bir çerçevede canlı bir görüntü: bir konsolun küçük resmi, bir kamera. Henüz
        görüntü yoksa ya da hiç olmayacaksa, çerçeve nedenini kendi küçük alanında söyler; durum
        bileşeni 240 px'lik bir kart için büyüktür. Yüklenirken spinner yoktur: 2 px yükleme çizgisi
        çerçevenin üstünden akar. Kapalı bir ekran her temada karanlıktır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yüzey</b><code>surface-ground</code>, çizgisiz, <code>sheet-shadow</code> (K-80); oran
          CSS
          <code>aspect-ratio</code>
        </p>
        <p class="nf-note">
          <b>Hâller</b>loading üstte yükleme çizgisi; empty ikon ve söz; off karanlık temanın
          zemini; error <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>interactive</b>çerçevenin tamamı bir buton; hover gölgeyi derinleştirir
          (<code>sheet-shadow-hover</code>), odak hâle (K-10)
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §19; K-10, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir konsolun hâlleri"
        description="Görüntü, yükleniyor, görüntü yok, makine kapalı ve hata. Son ikisi tıklanabilir: biri imleç altında, biri klavye odağında; ikisi de data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="frames" [appForceState]="{ '.hovered': 'hover', '.focused': 'focus' }">
            <figure class="frame">
              <naif-media-frame ratio="16 / 10" fit="contain">
                <pre class="screen">
Ubuntu 24.04 LTS web-03 tty1

web-03 login: _</pre>
              </naif-media-frame>
              <figcaption>web-03 · content</figcaption>
            </figure>
            <figure class="frame">
              <naif-media-frame
                ratio="16 / 10"
                state="loading"
                message="Connecting to the console…"
              />
              <figcaption>loading</figcaption>
            </figure>
            <figure class="frame">
              <naif-media-frame ratio="16 / 10" state="empty" message="No screenshot yet" />
              <figcaption>empty</figcaption>
            </figure>
            <figure class="frame">
              <naif-media-frame
                class="hovered"
                ratio="16 / 10"
                state="off"
                message="The VM is off"
                interactive
                activateLabel="Start web-03"
                (activated)="started.set(started() + 1)"
              />
              <figcaption>off · interactive · hover</figcaption>
            </figure>
            <figure class="frame">
              <naif-media-frame
                class="focused"
                ratio="16 / 10"
                state="error"
                message="The console did not answer"
                interactive
                activateLabel="Retry the console"
              />
              <figcaption>error · interactive · focus</figcaption>
            </figure>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMediaFrame"
        [rows]="[
          ['naif-media-frame', 'component', '—', 'Oranı sabit çerçeve; içine görüntü'],
          ['ratio', 'string', '4 / 3', 'CSS aspect-ratio'],
          ['fit', 'cover | contain', 'cover', 'Doldurup kırp ya da bütününü göster'],
          [
            'state',
            'content | loading | empty | off | error',
            'content',
            'Görüntü ya da neden yok',
          ],
          ['message', 'string', '—', 'Yer tutucunun sözü'],
          ['icon', 'NaifIconKey', 'hâlin', 'Hâlin ikonu yerine'],
          ['interactive', 'boolean', 'false', 'Çerçevenin tamamı bir buton'],
          ['activateLabel', 'string', 'message', 'Butonun adı'],
          ['(activated)', 'void', '—', 'Çerçeveye basıldı'],
        ]"
      />
    </section>

    <section class="component" id="qr-code" aria-labelledby="qr-code-h">
      <div class="component__label nf-cetvel" lang="en">§8 · QR code</div>
      <h2 id="qr-code-h" class="component__title">QR kod</h2>
      <p class="component__lead">
        Kütüphanenin kendi çizdiği QR kod; tarayıcının istediği sessiz bölge ve karşıtlıkla, her
        temada. Koyu ekranda açık modüller pek çok tarayıcıda okunmaz: çizim kendi için açık temayı
        alır, modüller birinci mürekkep, sessiz bölge sheet olur; değerler yine token'lardan gelir.
        Kodlayıcı Naif'in kendisidir, bağımlılıksız. Gizli anahtarı yanında metin olarak da
        gösterin; kamerası olmayan da kaydolabilsin.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Çizim</b>SVG, <code>color-scheme: light</code>; modül <code>text-primary</code>, sessiz
          bölge <code>surface-sheet</code>; köşe düz
        </p>
        <p class="nf-note">
          <b>Kodlayıcı</b>bayt kipi, sürüm 1–10, L · M · Q · H; sessiz bölge 4 modül
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code>, adı <code>label</code> ya da "QR code"
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §8; K-48, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Doğrulayıcıya kayıt"
        description="Bir otpauth adresi M düzeyinde. Koyu temada da kod açık zeminde, koyu modüllerle çizilir; yanında anahtar metin olarak durur."
      >
        <ng-template>
          <div class="enrol">
            <naif-qr [value]="otpauth" label="Scan with your authenticator app" />
            <div class="enrol__text">
              <p class="prose">Scan the code with your authenticator app, or enter the key:</p>
              <p class="prose mono">JBSW Y3DP EHPK 3PXP</p>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifQr"
        [rows]="[
          ['naif-qr', 'component', '—', 'QR kod; SVG, açık temada'],
          ['value', 'string', 'zorunlu', 'Taşıdığı: otpauth adresi, URL, metin'],
          ['size', 'number', '176', 'Boyu, px; kare'],
          ['label', 'string', 'QR code', 'Erişilebilir adı'],
          ['errorCorrection', 'L | M | Q | H', 'M', 'Kaybedilip okunabilecek pay'],
          ['quietZone', 'number', '4', 'Sessiz bölge, modül'],
          ['naifQrMatrix()', '(value, ecc) => boolean[][]', '—', 'Kodlayıcının kendisi'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .frames {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
        gap: 24px;
        max-width: 760px;
      }
      .frame {
        display: grid;
        gap: 8px;
        margin: 0;
      }
      .frame figcaption {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      .screen {
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 12px;
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
        white-space: pre;
        overflow: hidden;
      }
      .enrol {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 24px;
      }
      .enrol__text {
        display: grid;
        gap: 8px;
        max-width: 32ch;
      }
      .prose {
        margin: 0;
      }
      .mono,
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class MediaSection {
  protected readonly otpauth =
    'otpauth://totp/Naif:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Naif';
  protected readonly started = signal(0);
}
