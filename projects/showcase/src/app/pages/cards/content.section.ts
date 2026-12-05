import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifAvatar,
  NaifButton,
  NaifDivider,
  NaifKbd,
  NaifSectionHeader,
  NaifSectionHeaderActions,
  NaifSectionHeaderMeta,
  NaifSheet,
  NaifBadge,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

/**
 * Decision K-54, the small parts of a page's content: who did it (avatar),
 * which keys (kbd), what parts two runs (divider) and what heads a part of
 * a page (section header).
 */
@Component({
  selector: 'app-content-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ForceState,
    NaifAvatar,
    NaifButton,
    NaifDivider,
    NaifKbd,
    NaifSectionHeader,
    NaifSectionHeaderActions,
    NaifSectionHeaderMeta,
    NaifSheet,
    NaifBadge,
  ],
  template: `
    <section class="component" id="avatar" aria-labelledby="avatar-h">
      <div class="component__label nf-cetvel" lang="en">§11 · Avatar</div>
      <h2 id="avatar-h" class="component__title">Avatar</h2>
      <p class="component__lead">
        Bir işi kimin ya da neyin yaptığını gösteren küçük kare: resmi varsa resmi, yoksa bir ikon
        (bir grup, bir asistan, bir uygulama), o da yoksa adının baş harfleri. Naif'te her köşe
        düzdür; avatar da daire değil, çerçeveyle kapanan bir kutudur, glif kutusunun dili. Adın
        tamamı Naif tooltip'indedir, çünkü baş harfler onu kısaltır. Varlık durumu kutunun köşesinde
        6 px'lik bir durum noktasıdır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b>sm 28, md 32, lg 48 px; 1 px <code>line-frame</code>, lg'de
          <code>line-rule-strong</code>; dolgu yok
        </p>
        <p class="nf-note">
          <b>Durum</b>köşede 6 px nokta: online <code>status-ok</code>, busy
          <code>status-critical</code>, offline halka
        </p>
        <p class="nf-note">
          <b>Ton</b>bir duruma ait avatar için (alarmın kaynağı): çerçeve ve harf durumun renginde.
          accent okurun kendisidir (oturumdaki hesap): accent çerçeve; accent-soft soluk accent
          plakası. UIStruct'ın yuvarlak biçimi alınır, çizilmez
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code>, adı "Ada Lovelace, busy"; adsız avatar süstür,
          gizlenir
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §11; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Kişiler, gruplar, durumlar"
        description="Baş harfler, bir ikon ve üç boy. Köşedeki nokta varlıktır: çevrimiçi yeşil, meşgul kırmızı, çevrimdışı boş bir halka. İmleç üstüne gelince tooltip adın tamamını söyler."
      >
        <ng-template>
          <div class="row">
            <naif-avatar name="Ada Lovelace" size="sm" />
            <naif-avatar name="Ada Lovelace" />
            <naif-avatar name="Ada Lovelace" size="lg" />
            <naif-avatar name="Grace Hopper" status="online" />
            <naif-avatar name="Alan Turing" status="busy" />
            <naif-avatar name="Edsger Dijkstra" status="offline" />
            <naif-avatar name="Platform admins" icon="users" />
            <naif-avatar name="Backup service" icon="robot" size="lg" status="online" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Bir duruma ait avatar; okurun kendisi"
        description="Bir alarmın kaynağı durumunu taşıyabilir: çerçeve ve harf durumun renginde. Gündelik bir kişi listesinde ton yoktur; renk durumdur. Accent yalnız okurun kendi hesabı içindir: accent çerçeve ya da soluk accent plakası."
      >
        <ng-template>
          <div class="row">
            <naif-avatar name="HV-DC2-N04" icon="host" tone="success" />
            <naif-avatar name="HV-DC2-N05" icon="host" tone="warning" />
            <naif-avatar name="HV-DC2-N06" icon="host" tone="critical" />
            <naif-avatar name="Ada Lovelace" tone="accent" />
            <naif-avatar name="Ada Lovelace" tone="accent-soft" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifAvatar"
        [rows]="[
          ['naif-avatar', 'component', '—', 'Resim, ikon ya da baş harfler; kare kutu'],
          ['src', 'string', '—', 'Resmin adresi; alt metni boş, ad avatarındır'],
          ['name', 'string', '—', 'Ad: baş harfler, tooltip ve erişilebilir ad'],
          ['icon', 'NaifIconKey', '—', 'Resim yokken ikon: grup, asistan, uygulama'],
          ['size', 'sm | md | lg', 'md', '28, 32, 48 px'],
          ['status', 'none | online | busy | offline', 'none', 'Köşedeki varlık noktası'],
          [
            'tone',
            'NaifStatus | accent-soft',
            'neutral',
            'Duruma ait avatarın rengi; accent okurun kendisi',
          ],
          ['shape', 'circle | square', 'circle', 'Alınır, çizilmez: kutu karedir'],
        ]"
      />
    </section>

    <section class="component" id="kbd" aria-labelledby="kbd-h">
      <div class="component__label nf-cetvel" lang="en">§5 · Kbd</div>
      <h2 id="kbd-h" class="component__title">Kbd</h2>
      <p class="component__lead">
        Metnin içinde bir tuş: kısayolun yazıldığı yer, bir menünün sonundaki ipucu. Mono yazı,
        çerçeveyle kapanan bir kapak; tuşun altındaki kalın kenar bir gölge sayılır ve Naif'te tek
        çizgi kalınlığı vardır, kapak da düz durur. Birden çok tuş arasına + yazılır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kapak</b>1 px <code>line-frame</code>, iç boşluk 0 5 px; mono 12
          <code>text-secondary</code>
        </p>
        <p class="nf-note"><b>Öğe</b>native <code>kbd</code></p>
        <p class="nf-note"><b>Kaynak</b>spec §5; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Metnin içinde kısayollar"
        description="Tuşlar satırın yazısıyla aynı hizada durur; satır aralığını büyütmez."
      >
        <ng-template>
          <p class="prose">
            Press <naif-kbd>Ctrl</naif-kbd>+<naif-kbd>K</naif-kbd> to search,
            <naif-kbd>?</naif-kbd> for every shortcut, and <naif-kbd>Esc</naif-kbd> to close a
            dialog.
          </p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifKbd"
        [rows]="[['naif-kbd', 'component', '—', 'Bir tuş; içine tuşun adı yazılır']]"
      />
    </section>

    <section class="component" id="divider" aria-labelledby="divider-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Divider</div>
      <h2 id="divider-h" class="component__title">Divider</h2>
      <p class="component__lead">
        İki içerik akışını ayıran çizgi. Yataydır; <code>vertical</code> onu satır içi şeylerin
        arasına dikine koyar. İçine bir söz yazılırsa sözcük ortada, iki çizginin arasında bir LABEL
        olarak durur: iki giriş yolunun arasındaki "or" gibi. Çizgi, listeninki gibi, durduğu yerden
        gelir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Çizgi</b>sayfada <code>line-rule</code>; kartta, sheet'te, pencerede, sihirbazda ve
          giriş formunda <code>line-divider</code>
        </p>
        <p class="nf-note">
          <b>Söz</b>LABEL 10.5/600, <code>text-tertiary</code>, iki yanda 12 px; kapsayıcıda doğru
          <code>lang</code>
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="separator"</code>, dikeyde
          <code>aria-orientation="vertical"</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §6; K-42, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Sayfada, kartta, iki yol arasında"
        description="Sayfadaki çizgi line-rule'dur; sheet'in içindeki çizgi nesneyi içeriden böler, çerçeveye değmez ve line-divider olur. Ortadaki söz büyük harfle yazılır."
      >
        <ng-template>
          <div class="pair">
            <div class="column">
              <p class="prose">Sign in with your directory account.</p>
              <naif-divider>or</naif-divider>
              <p class="prose">Use a recovery code.</p>
            </div>
            <naif-sheet heading="HV-DC2-N04">
              <div class="column pad">
                <p class="prose">8 VMs · 62% CPU</p>
                <naif-divider />
                <p class="prose">Last backup 03:00</p>
              </div>
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Dikine"
        description="Satır içi şeylerin arasında: bir araç çubuğunun gruplarını ayırır, kendi satırının yüksekliğini alır."
      >
        <ng-template>
          <div class="row">
            <button naif-button size="sm">Start</button>
            <button naif-button size="sm">Stop</button>
            <naif-divider vertical />
            <button naif-button size="sm" icon="snapshot">Snapshot</button>
            <naif-divider vertical />
            <naif-badge status="success">Running</naif-badge>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDivider"
        [rows]="[
          ['naif-divider', 'component', '—', 'Ayıran çizgi; içine yazılan söz ortada durur'],
          ['vertical', 'boolean', 'false', 'Satır içi şeylerin arasında dikine'],
        ]"
      />
    </section>

    <section class="component" id="section-header" aria-labelledby="section-header-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Section header</div>
      <h2 id="section-header-h" class="component__title">Bölüm başlığı</h2>
      <p class="component__lead">
        Bir sayfanın bir bölümünün başlığı, zeminde ve çerçevesiz. Sayfa başlığı sayfanın h1'idir,
        sheet'in band şeridi sheet'i başlatır; bu ikisinin arasındakini adlandırır: bir ayarlar
        sayfasında Proxy, Time, Certificates. Gerçek bir başlıktır, düzeyi görünüşünden ayrıdır;
        yanında bir durum, satırın sonunda eylemler durur.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Başlık</b><code>title</code> 16/600 <code>text-primary</code></p>
        <p class="nf-note">
          <b>Üst yazı</b><code>overline</code> LABEL 10.5/600 <code>text-tertiary</code>
        </p>
        <p class="nf-note"><b>Açıklama</b>12.5 <code>text-secondary</code>, başlığın altında</p>
        <p class="nf-note">
          <b>Aralık</b>üstte 24, altta 10 px; <code>divider</code> altına <code>line-rule</code>
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>headingLevel</code> 2–6; görünüş düzeyi değiştirmez
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §5, §10; K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir ayarlar sayfasının bölümleri"
        description="Başlık, bir satır açıklama, yanında durum, sonda eylem. Odak buradaki butonda data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="column column--wide" [appForceState]="{ '.edit': 'focus' }">
            <naif-section-header
              heading="Proxy"
              description="How the appliance reaches the internet."
              [headingLevel]="3"
              divider
            >
              <naif-badge naifSectionHeaderMeta status="success">Tested</naif-badge>
              <button naif-button naifSectionHeaderActions size="sm" class="edit">
                Edit proxy…
              </button>
            </naif-section-header>
            <p class="prose">http://proxy.corp.example:3128 · bypass *.corp.example</p>
            <naif-section-header
              heading="Certificates"
              description="Three certificates, one expires in 21 days."
              [headingLevel]="3"
            >
              <naif-badge naifSectionHeaderMeta status="warning">Expiring</naif-badge>
              <button naif-button naifSectionHeaderActions size="sm">Renew…</button>
            </naif-section-header>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Üst yazı"
        description="overline bir LABEL'dır: küçük, büyük harf, üçüncü mürekkep. Bir kartlar ızgarasının ya da bir listenin üstünde, başlıktan çok bir ara söz."
      >
        <ng-template>
          <div class="column column--wide">
            <naif-section-header
              heading="Recent activity"
              appearance="overline"
              [headingLevel]="3"
            />
            <p class="prose">HV-DC2-N04 entered maintenance · 14:02</p>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSectionHeader"
        [rows]="[
          ['naif-section-header', 'component', '—', 'Bölüm başlığı; zeminde, çerçevesiz'],
          ['heading', 'string', 'zorunlu', 'Başlığın sözü'],
          ['description', 'string', '—', 'Başlığın altındaki bir satır'],
          ['headingLevel', '2–6', '2', 'Başlık düzeyi (UIStruct level)'],
          ['appearance', 'title | overline', 'title', 'Görünüş; düzeyi değiştirmez'],
          ['divider', 'boolean', 'false', 'Altına sayfanın çizgisi'],
          ['[naifSectionHeaderMeta]', 'slot', '—', 'Başlığın yanında: durum, sayı'],
          ['[naifSectionHeaderActions]', 'slot', '—', 'Satırın sonunda: eylemler'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
        gap: 32px;
        max-width: 720px;
      }
      .column {
        display: grid;
        gap: 12px;
        align-content: start;
      }
      .pad {
        padding: 16px var(--nf-card-pad-x);
      }
      .column--wide {
        max-width: 640px;
      }
      .prose {
        margin: 0;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class ContentSection {}
