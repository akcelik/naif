# Naif — karar kaydı

Spec'i (`naif-spec.md`) değiştiren ya da tamamlayan kararlar, tarihleriyle. Bir karar spec'le çelişirse buradaki daha yeni karar geçerlidir; spec metni de karara göre güncellenir.

## 1 Aralık 2026

**K-1 — Naif bağımsız bir projedir.** Kütüphane kendi deposunda (`naif`, herkese açık) ve kendi npm paketinde (`@akcelik/naif`) yaşar. UIStruct yalnızca deneyim ve bilgi referansıdır; görsel tasarım, şema ve yerleşimler Naif'e özgüdür.
- UIStruct içinde palet olarak yapılan Faz 1 ve 1b, UIStruct'ın `naif/faz-1-tema` dalında referans olarak kalır (8791f08, bd582f7). Token, font, ikon çizimi ve kapı betikleri buraya taşındı.
- `naif-uistruct-map.md` artık bir eşleme değil, UIStruct'tan öğrenilenlerin notudur.
- **Paket adı `@akcelik/naif`** (kullanıcı kararı, 2 Aralık 2026): npm'de `naif` adı 2022'den beri başka bir pakete ait (0.0.7). Kapsamlı ad seçildi; depo, bileşen öneki (`naif-`), sınıf adları (`Naif…`) ve token öneki (`--nf-`) değişmez. Kurulum `npm install @akcelik/naif`, içe aktarma `from '@akcelik/naif'`, tema `node_modules/@akcelik/naif/styles/naif.css`.

**K-2 — Adlar.** Token öneki `--nf-` (spec'teki adlar aynen). Bileşen öneki `naif`: `naif-icon`, `button[naif-button]`, sınıflar `NaifIcon`, CSS sınıfları `.naif-…`, sağlayıcılar `provideNaif…`.

**K-3 — Token'lar JSON'dan üretilir.** `scripts/tokens-build.mjs`, `naif-tokens.json`'dan hem `naif-tokens.css`'i hem kütüphanenin `tokens.css`'ini yazar; `--check` üçünün bayt bayt aynı olduğunu doğrular.

**K-4 — İkon adları anlamdır.** Spec'in 46 referans adı aynen (`dc`, `cl`, `vg`, `csv`, `chev-r`, `more` …); kalan 152 ikon kebab-case anlam adıyla. 198 ikon; ayrıntı `naif-icon-map.csv`'de.

**K-5 — Showcase Naif'in kendi biçimindedir.** Referans sayfanın mimarisi: tek bir üst çubuk (işaret, spec alanları sekme olarak, açık/koyu/sistem seçimi), altında tek sütun plakalar. Ray ve yan liste yoktur. ~~Her örnek açık ve koyu temada yan yana çizilir.~~ (K-11 ile değişti: örnekler seçilen temada çizilir.)

**K-6 — Türk, İslam ve tasavvuf kavramları.** Naif'in ilkeleri, onlarla aynı şeyi söyleyen kavramlarla okunur ve showcase'in açılışında anlatılır:
- Elif: tek çizgi.
- Nokta: durum noktası.
- Cetvel: dört çizgi görevi.
- Âher: yüzeyler.
- Künye: nesnenin kimliği.
- Edep: renk = durum.
- Hâl ve makam: durum çerçevede taşınır.
- Fakr: süs yok.
- Mizan: ölçü.
- Sükûn: hareketsizlik.
- Kündekâri: bağımlılık yok.
- Girih: ızgara.
- Seyr-i süluk: fazlar.

Süsleme yalnız 1 px çizgiyle kurulan girihtir (Selçuklu yıldız ve haç örgüsü) ve görsel kurallara uyar. Hat taklidi yapılmaz; söze dayanan bilgiler "atfedilen" diye verilir.

**K-7 — Butonlar hissedilir, çizilmez.** Butonda kenar, çizgi ve çerçeve yoktur; keskin bir çizgi naifliğin ötesine geçer.
- Dinlenen buton zeminden bir ton ayrı bir plakadır (`fill-plate`).
- Hover'da buton kendini bir hareketle söyler: daha koyu bir ton, mürekkebin aharlı kâğıda işlemesi gibi plakaya baştan sona yayılır (`--nf-motion-hover`, 320 ms).
  - Primary ağırlıkla değil tonla ayrılır: accent'in soluk tonunda bir plaka (`fill-accent-plate`), yazı `accent` 600. Yayılan ton bir kademe koyusu (`fill-accent-plate-hover`).
  - Danger'da yayılan ton durumun kendi hafif tonudur (`fill-critical-quiet`).
- Basılıyken ton bir kademe daha koyulaşır.
- Busy'de ilerleme de bir tondur.
- Etiket yerinden oynamaz.
- Hareket listesi böylece üçe çıktı; üçü de azaltılmış harekette durur.
- Yalnız iki istisna var:
  - klavye odak halkası (erişilebilirlik için zorunlu, fareyle görünmez);
  - forced colors altındaki 1 px `ButtonText` kenarı.
- Yeni token'lar: `fill-plate`, `fill-plate-hover`, `fill-plate-pressed`, `fill-critical-quiet` (yeni primitive'ler red-50, red-950), `fill-accent-plate`, `fill-accent-plate-hover`, `fill-accent-plate-pressed` ve `motion-hover`.
- Plakanın aldığı her tonda yazı 4.5:1'i aşar (`scripts/contrast.mjs`).
- İlk deneme hover'da iki ince çizgi çekiyordu; kullanıcı çizgiyi istemedi, ton geldi.
- İlk primary siyah bir mürekkep plakasıydı; kalabalık bir ekranda öbür her şeyi bastırdığı için naif kültürüne aykırı bulundu. Primary artık ağırlıkla değil tonla ayrılır.

**K-8 — Bütün kontroller hissedilir, çizilmez.** K-7'nin ilkesi her kontrole uygulanır (kullanıcı onayı, 1 Aralık 2026): kenar, çerçeve ve keskin çizgi yok; bir kontrol bir plakadır ya da plaka üzerinde bir işarettir. Spec §8'in 1 px `line-control` kenarları bu kararla kalkar.

Ortak dil:

| Hâl | Nasıl söylenir |
| --- | --- |
| Dinlenme | `fill-plate` plaka |
| Hover | plaka `fill-plate-hover`'a döner; `transition: background-color var(--nf-motion-hover)`. Butondaki gibi yayılan ton yalnız butona özgüdür |
| Etkileşimin yeri: odaktaki alan, seçili parça | `fill-accent-plate`. Focus'ta alan `fill-accent-plate-hover`. Metin `text-primary` kalır; seçilide `accent` 500 |
| Hata | plaka `fill-critical-quiet`; altında 6 px aralıkla `type-small` mesaj, `status-critical` |
| Pasif | plaka `fill-plate`, metin ve işaret `text-disabled`; yetkisizse `aria-disabled` + gerekçe |
| Klavye odağı | metin alanında plaka tonu (fareyle odakta da görünür, çizgi yok); checkbox, radio, switch ve segmented'da `:focus-visible` soluk accent hâlesi, yalnız klavyede (K-10; ilk hâli 1 px outline'dı) |
| Forced colors | plakalar kaybolur; her kontrol o kipte 1 px `ButtonText`/`CanvasText` kenar alır |

Kontrol kontrol:

- **Text field** (`naif-field` + `input[naif-input]`):
  - Ölçü: 32 px, iç boşluk 0 10 px, yazı `type-body`.
  - Plaka `fill-plate`.
  - Etiket üstte LABEL stilinde, 6 px aralık; gerçek `<label for>`.
  - İpucu ve hata `aria-describedby`; hata varken `aria-invalid`.
  - Birim soneki `type-meta`, `text-tertiary`.
  - Placeholder `text-tertiary`.
- **Search field:** soldan 14 px büyüteç, 8 px aralık. `Esc` temizler.
- **Read-only değer:** plaka yok.
  - Etiket ve değer; kimlikler `type-mono`.
  - İsteğe bağlı kopyala ghost butonu.
  - Kesik alt çizgi yok.
- **Select:** Faz 2'de native `select[naif-select]`; panel Faz 2b'de gelir.
  - Text field ölçüsünde, `appearance: none`.
  - Sağda 12 px `chev-d`.
- **Checkbox:** etiketiyle birlikte tek tıklanabilir satır.
  - Kutu 16 × 16, plaka `fill-plate-pressed`.
  - Checked: 1.5 kalınlıkta onay işareti, `text-primary`.
  - Indeterminate: 8 × 1.5 çubuk.
  - Satır hover'da `fill-plate` tonu alır. Kutu çevresine karşı 3:1'e ulaşmaz (bilinçli); kontrolü etiketi tanıtır, durumunu ≥3:1 işaret söyler (WCAG 1.4.11 okuması).
  - Native `input`, `appearance: none`.
- **Radio:** checkbox gibi; 16 px daire plaka; checked'de içte 6 px `text-primary` nokta.
- **Switch:** 30 × 16 iz, plaka `fill-plate-pressed`; 10 × 10 kare düğme `text-tertiary`, solda 3 px.
  - On: iz `fill-accent-plate-hover`, düğme `accent`, sağda.
  - Düğme anında yer değiştirir (yeni hareket eklenmez).
  - Native `input type="checkbox" role="switch"`.
- **Segmented:** 30 px yükseklik.
  - Bölümler 1 px zemin aralığıyla yan yana plakalar.
  - Metin `type-meta`, `text-secondary`.
  - Seçili bölüm `fill-accent-plate` + `accent` 500. Spec'teki 2 px alt çizgi kalkar.
  - Sayaç `type-mono` 12.
  - Native radio'larla `radiogroup`; ok tuşları native.
- **Tag:** `type-small` mono, iç boşluk 2 8, plaka `fill-plate`.
  - Kaldırılabilir: 16 px × ghost.
  - Ekle: plaka yok, `text-tertiary` "+ Add"; hover'da plaka.
- **Status:** §9 aynen.
  - 6 px nokta + metin. Halka ve kesik halka durum işaretidir, çerçeve değildir; kalır.
  - "as of" saati `text-tertiary`.
- **Meter:** §9 aynen. 2 px iz ve dolgu ölçümün kendisidir; çerçeve değildir, kalır.

Uygulamada ortaya çıkan düzeltmeler (Faz 2):
- **Placeholder, birim ve ikon:** `text-tertiary`, hover ve focus plakasında 4.5:1'in altına düşer (3.88–4.27). Bu yüzden placeholder, birim, ikon ve chevron dinlenirken ve hatada `text-tertiary`, hover ve focus'ta `text-secondary` olur. Segmented sayacı da hover'da `text-secondary`'ye çıkar.
- **Çakışan hâller:** focus > hata > hover. Disabled hepsinin önündedir. Çizgi olmadığı için focus tonunu hata tonu örtemez; hata mesajı ve `aria-invalid` focus'ta da kalır.
- **Pasif segmented:** seçili parça `fill-plate-pressed` kalır, yoksa değer yalnız yazı ağırlığıyla okunurdu.
- **Pasif checkbox, radio ve switch:** plaka `fill-plate`'e iner; pasif işaret basılı plakada 2:1'in altına düşüyordu.
- **Eski veri:** her durumda (yalnız ok değil) eski veri `unknown` olarak çizilir.
- **Meter:** meter'ın `aria-valuetext`'i eşiğin hangi yanında olduğunu da söyler; bilgi yalnız renge kalmaz.

## 2 Aralık 2026

**K-7 eki — Basılı danger bir tondur.** Danger basılıyken artık kırmızıyla dolmaz: plaka bir kademe koyulaşır (`fill-critical-pressed`, yeni primitive'ler red-100 `#EDCCC6` ve red-900 `#472621`), yazı `status-critical-pressed`. Primary'nin basılı hâliyle aynı dil: her basış aynı plakanın bir kademe koyusudur. Yazı bu tonda 5.86:1 (açık) ve 6.20:1 (koyu).

**K-9 — Katmanlar çizgisiz.** K-8'in ilkesi katmanlara da uygulanır. Menü, select paneli, dialog ve toast `surface-sheet` bir kâğıttır; spec §17'deki 1 px `line-control` kenar kalkar. Katman zeminden tonuyla, alttaki tablo ve kartlardan 6 px paspartunun boşluğuyla ayrılır.
- Açık select'in tetikleyicisi kenar değil odak tonu alır (`fill-accent-plate-hover`), chevron yukarı döner.
- Menü ve listbox öğesinde klavye odağı içte 1 px accent çizgi olarak kalır (CLAUDE.md kuralı; satırla aynı).
- Konumlandırma CDK'sız: kütüphanenin kendi `naifPlace` işlevi (UIStruct'taki `[strctOverlay]` deneyimi). Katmanlar tarayıcının üst katmanında açılır: menü, select ve tooltip Popover API (`popover="manual"`), dialog native `<dialog>` + `showModal()`. Destek yoksa `position: fixed` ve `--nf-z-*` token'ları. Katman DOM'da yerinde kaldığı için temayı (`color-scheme`) tetikleyicisinden miras alır.
- Forced colors: paspartu çizilmez, 1 px `CanvasText` kenar.

**K-10 — Butonun odağı gölgedir.** Kullanıcı isteği: butonda odak çizgiyle değil gölgeyle gösterilir, ve gölge naif olmalı.
- `--nf-focus-halo: 0 0 8px 2px var(--nf-fill-accent-plate-pressed)`: plakanın çevresinde soluk accent tonunda yumuşak bir hâle. Naif'te bulanık tek gölge budur; stil kapısı yalnız bu token'a izin verir.
- İlk deneme accent'in kendisiydi (`0 0 6px 2px accent`, kenarı 3.17:1); kullanıcı "çok koyu" buldu.
- Bedeli: soluk hâle zemine karşı 3:1'in altında kalır (WCAG 1.4.11'in katı okuması). Bu yüzden `prefers-contrast: more` altında hâle accent'e döner (base.css; kontrast kapısı bunu da ölçer). Forced colors altında şeffaf outline sistem rengiyle çizilir.
- Kapsam: `naif-button`, tag'in ekle ve kaldır butonları; aynı gün kullanıcı isteğiyle checkbox, radio, switch ve segmented de ("checkbox focus'ta da çizgi kullanmışsın… gölge olsun"). Odakta çizgi yalnız satırda, menü öğesinde (içte 1 px accent, CLAUDE.md) ve bağlantıda kalır.

**K-11 — Showcase seçilen temayı gösterir.** Kullanıcı isteği: örnekler artık açık ve koyu yan yana çizilmez; üst çubuktaki seçim (açık, koyu, sistem) neyse bileşenler o temada görünür. K-5'teki yan yana kuralı kalkar. Token tabloları iki değeri de yazmaya devam eder.

**K-12 — Showcase bir kitaptır.** Kullanıcı eski showcase'i "kıdemli bir kreatif direktör için kötü ve hiç naif değil" buldu; üç yön sunuldu (Kitap, Pano, Silsile; artifact "Naif showcase — üç tasarım"), kullanıcı Kitap'ı seçti. K-5'in yerleşimi bununla değişir.
- **Serlevha:** açılış. Bol boşluk, ad, tek cümle ("Çizilmez, hissedilir."), kısa bir paragraf; kenarda "naif" kelimesinin tanımı ve gerçek bileşenlerden küçük bir örnek. Kart ve girih bandı yok.
- **Metin ve hâşiye:** her sayfa iki sütundur. Metin solda yalnız anlatır; ölçüler, token'lar ve kaynaklar sağda, kenar notu olarak durur.
- **Lügat:** kavramlar (K-6) kart değil sözlük maddesidir; her maddenin işareti kenarda kütüphanenin kendi bileşeni ya da token'ıdır.
- **Şekil:** örnekler çerçevesiz, panelsiz, kâğıdın üstündedir; altında "Şekil A" altyazısı.
- **Künye:** API tablosu çerçevesiz ve bantsız; başlığın altında bir rule, satırlar arasında row çizgisi.
- **Bâb:** her bileşen bir bölümdür; etiketinin önünde kısa bir cetvel işareti (28 px).
- **Üst çubuk:** marka (elif + ad), yazılmış bölümler ve tema sözcükleri. Bulunulan yer sözcüğün önünde bir noktadır; kutu ve alt çizgi yok, çubuğun altında da çizgi yok. Henüz gelmemiş bölümler çubukta yer almaz; Yol sayfası (eski Durum) onları gösterir. Tema ve yoğunluk için K-32.
- **Ketebe:** her sayfanın sonunda bir nokta ve kısa kayıt (faz durumu, lisans).
- Bu kitaptaki tek çizgiler, çizgi token'larını gösteren örnek ve tablo satırlarıdır.

**K-13 — Faz 2b: katmanların adları ve ayrıntıları.** Üç paralel işin birleşmesinde verilen kararlar (kullanıcının "kendin karar ver" yetkisiyle).
- **Adlar:**
  - menü: `naif-menu`, `button[naif-menu-item]`, `naif-menu-divider`, `[naifMenuTrigger]`, `[naifSubmenu]`;
  - select paneli: `naif-combobox` ve `naif-option` (native `select[naif-select]` basit formlar için kalır);
  - pencere: `naif-dialog` ve `naif-dialog-footer`; onay `NaifConfirm` servisi (`naif-confirm` bildirimsel karşılığı);
  - toast: `NaifToasts` servisi ve `naif-toast-outlet`;
  - tooltip: `[naifTooltip]`, `NaifTooltips` servisi ve bileşen içinden `injectNaifTooltip()`.
- **Mesafe paspartu kadardır:** `--nf-overlay-offset` 4 px'ten 6 px'e çıktı. 4 px'te 6 px'lik paspartu tetikleyici plakanın 2 px'ini örtüyordu; şimdi paspartu tetikleyiciye değer, onu kesmez. Alt menü de bir paspartu genişliği yanda açılır, ilk öğesi kendisini açan öğeyle aynı hizadadır. Tooltip 6 px'te kalır (paspartusu yoktur).
- **Native `title` yoktur:** yetkisiz eylemin gerekçesi ve eski verinin UTC saati Naif tooltip'indedir: buton, tag ekle, checkbox, radio, switch (satırın tamamı), status ve onay penceresinin eylem butonu. Bir öğenin kendi sözü ve gerekçesi birlikte söylenir: "Shut down · Requires Compute Operator role".
- **Field:** `NaifFieldControl` artık odaklanan öğeyi kendisi söyleyebilir (`element`, `wiresHost`). Combobox'ta etiket, ipucu, hata ve `aria-invalid` tetikleyici butona bağlanır.
- **Select paneli:**
  - `listbox` iç listedir; filtre alanı listbox'ın içinde olamayacağı için yanındadır. `aria-activedescendant` odağın olduğu öğededir (kısa listede tetikleyici, filtreli listede filtre).
  - Oklar uçlarda durur (menüde döner).
  - Pencere odağı kaybedince panel açık kalır; yukarı açılan uzun listede filtre yine üsttedir.
- **Menü:**
  - İmleç öğeye gelince odak da gelir; oklar oradan sürer.
  - Panel 4 px dikey iç boşluk taşır. Harfle atlama 500 ms sonra sıfırlanır (davranış süresi, token değil).
  - Compact 28 px satır yapılmadı: yoğunluk düzeni Faz 3'te gelecek.
- **Dialog:**
  - Cancel `quiet` varyanttır.
  - Açık bir modal varken toast'lar görünür ama tıklanamaz; platform modal dışını etkisizleştirir.
  - Kaydırma kilidi kaydırma çubuğu genişliği kadar dolgu bırakır, sayfa yana kaymaz.
- **Toast:**
  - Rolü tonuna göredir (critical `alert`, öbürleri `status`). Süren iş `aria-busy`'dir: yüzdeler okunmaz, yalnız sonuç okunur.
  - Bir toast birden çok eylem taşıyabilir (Retry, Details).
  - "+N more" arkasındaki toast'ların süresi işlemeye devam eder (sonuç görev panelinde kalır, Faz 3). Hover ve odak yalnız o toast'u durdurur.
  - Nokta 8 px'tir; yeni token `--nf-toast-dot`.

**K-14 — Odak hiçbir yerde çizgi değildir.** Kullanıcı butonda ve checkbox'ta odak çizgisini iki kez reddetti; Faz 2b raporunda menü öğesi ve satırlar için soruldu, kullanıcı "devam et" dedi ve karar bana kaldı. K-10'un ilkesi her yere uygulanır.
- Tek başına duran her şey (buton, seçim kontrolleri, tag, bağlantı, sekme, kart, kabuk düğmeleri) `--nf-focus-halo` alır. base.css'teki varsayılan `:focus-visible` artık budur; eski 1 px accent outline kalktı.
- Sheet içindeki öğe (menü öğesi, select seçeneği; Faz 4–5'te datagrid ve ağaç satırı) aynı hâleyi içe döndürür: `--nf-focus-halo-inset: inset 0 0 8px 2px fill-accent-plate-pressed` (yeni token). Dışa taşan hâle komşu satırların ve paspartunun üstüne yayılırdı.
- `prefers-contrast: more` altında dış hâle accent'e (K-10), içe dönük hâle 1 px accent çizgiye döner; kontrast kapısı ikisini de arar.
- Object card'ın odağı (spec §11'de 3 px dışarıda 1 px accent outline) hâle olur. Seçili kartın çift çizgisi odak değil seçimdir, kalır.
- Stil kapısı bulanık gölge olarak yalnız bu iki token'a izin verir.

**K-15 — Yoğunluk Naif'in kendi düzenidir.** Spec "UIStruct'ın density mekanizması" diyordu, ama UIStruct'ta tek bir mekanizma yok (`naif-uistruct-map.md` K7).
- `data-naif-density="compact|comfortable"` herhangi bir öğeye yazılır; yoğunlukla değişen token'lar en yakın değeri izler. Böylece bir bölge kendi yoğunluğunu seçebilir.
- Değerler `naif-tokens.json`'da `{ comfortable, compact }` biçimindedir; `tokens-build.mjs` `:root`'a comfortable değeri, `[data-naif-density]` bloklarına ikisini yazar. İlk değer `menu-item-h` (32 / 28): menü öğesi ve select seçeneği. Datagrid değerleri Faz 4'te eklenir.
- `NaifDensity` servisi sayfanın seçimini `<html>`'e yazar ve hatırlar (`NaifTheme` gibi). Bileşenlerdeki `density` girdisi kendi sunucusuna aynı özniteliği yazar.
- Showcase çubuğunda tema sözcüklerinin yanında "Rahat · Sık" seçimi vardır.

**K-16 — Faz 3: kabuk, sayfa başı ve kartlar.** Üç paralel işin birleşmesinde verilen kararlar (kullanıcının "kendin karar ver" yetkisiyle).
- **Adlar:**
  - kabuk: `naif-shell`, `header[naif-shell-bar]`, `[naifShellSearch]`, `nav[naif-shell-rail]`, `button[naif-shell-view]`, `nav[naif-shell-nav]`, `[naifShellMain]`, `footer[naif-taskbar]`; işler için `NaifTasks` servisi;
  - sayfa başı: `naif-breadcrumb`, `naif-page-header`, `naif-tabs` (+ `[naifTabPanel]`), `naif-stat-strip` + `div[naif-stat]`, `naif-advisory`;
  - nesneler: `naif-sheet` (+ `[naifSheetActions]`, `[naifSheetRow]`, `naif-sheet-footer`), `naif-card` (+ `div[naif-card-measure]`, `[naifCardContext]`, `[naifCardActions]`, `naif-card-grid`), `naif-property-sheet` + `div[naif-property]` (+ `[naifPropertyAction]`, `naif-property-grid`), `naif-copy`.
  - `<dl>` içinde duran satırlar `div[…]` öznitelik seçicisidir: `<dl>`'nin doğrudan çocuğu özel öğe olamaz.
- **Router:** breadcrumb ve sekmeler `routerLink` alır; `@angular/router` peer dependency oldu. Angular'ın kendi paketidir, bağımlılık kuralını bozmaz.
- **Etiketteki kimlik kendi harfiyle kalır:** LABEL'da yalnız tür sözü büyük harftir ("VOLUME GROUP"); bağlam ("DC2.TnD.CL.01") büyütülmez, büyütmek kimliği değiştirir. Nesne başlığı ve kart aynı kuralla.
- **Kabuk:**
  - Raydaki etkin görünüm soluk accent plakası ve `accent` ikondur (K-8 dili; spec'teki `line-frame` kenarlı kutu kalktı).
  - Genişlik kademeleri konteyner sorgusuyla çalışır: kabuk bir pencerenin içinde de doğru davranır.
  - Gezginin genişliği ve daraltılmışlığı `localStorage`'da tutulur (`storageKey`).
  - Çekmece yalnız içerik alanını örter; görev paneli içerik sütununun üstünde, paspartulu bir katmandır (Faz 4'e kadar düz tablo). Toast yığınındaki "+N more" bu paneli açar.
  - F6 her bölgede odağın son kaldığı yere döner. İçerik ve görev listesi bölge odağında içe dönük hâleyi alır (K-14).
  - Bir tooltip öğenin kendi adını (`aria-label`) tekrarlıyorsa `aria-describedby` ile bağlanmaz; ekran okuyucu adı iki kez okumaz. Raydaki görünüm düğmeleri böyledir.
- **Sayfa başı:**
  - Sekmenin 2 px işareti ayrı bir öğedir: stil kapısı yalnız çıplak hâle token'ına izin verdiği için içe gölge ile hâle bir arada yazılamıyordu. Sekme sözcükleri 500 ağırlığın genişliğini ayırır, seçilince hiçbir şey kaymaz.
  - Nesne başlığı bir durum taşır (§2 kural 4: her başlıkta durum).
  - Uzun adlar `.` ve `-` sonrasında `<wbr>` ile kırılır; kopyalanan metin değişmez.
  - Stat strip kolon sayısını hücre sayısına göre dengeler: 4 hücre dar alanda 3 + 1 değil 2 + 2 dizilir. Hücre sayısı bölünmüyorsa son hücre satırın kalanını kaplar.
  - Advisory yalnız watch ve critical tonundadır: renk = durum, accent etkileşimdir.
- **Kartlar ve property sheet:**
  - Kartın adı tek satırdır; kesilirse tamamı Naif tooltip'inde. Yan yana kartların bölgeleri hizalı kalır.
  - Property satırı `6px 16px` iç boşluk taşır (spec `0 16px`): tek satırda yine 44 px, kırılan değerde nefes payı; düzenlenen satır 32 + 6 + 6.
  - Düzenlenen satırda primary Save bir ton koyu plakada durur: `fill-accent-plate` ile `surface-selected` iki temada da aynı renk.
  - Her düzenlenebilir satırın kendi kalem düğmesi vardır; odak Esc ve kayıttan sonra oraya döner. Bir satır düzenlenirken öbür kalemler `aria-disabled` ve gerekçeleri tooltip'tedir.
  - Kopyala düğmesi `naif-copy` olarak ayrıldı; read-only değer de onu kullanır.
- **Yoğunluk:** §10, §11, §13 ve §18'de yoğunlukla değişen değer yok; iki yoğunluk aynı görünür. Kabuktaki menüler K-15 ile izler.
- **Açık konular:**
  - Kabuğun kendi sözleri ("Recent tasks", "Collapse navigator" …) K-17'de değiştirilebilir oldu.
  - Spec'in ölçüleri olan 240 px orta kademe gezgin ve 240 px görev paneli ile mono 13 için tür rolü K-17'de token oldu.
  - npm adı K-1'de kapandı: `@akcelik/naif`.

**K-17 — Faz 4'ün token'ları.** Faz 3'ten kalan öneriler ve datagrid'in yoğunluğu (kullanıcı "devam" dedi; karar bana kaldı).
- **`type-mono-m`** (400 13px/1.4 mono): spec'in "mono 13"ü. Property sheet'teki kimlikler ve read-only değer bunu kullanır (`naif-readonly` 12.5'ten 13'e çıktı, §8'e uydu).
- **`shell-nav-mid`** (240 px) ve **`shell-task-panel`** (240 px): spec §18'in ölçüleri; kabuk artık sayıyı değil token'ı okur.
- **Datagrid yoğunluğu** (K-15 düzeniyle):
  - `grid-cell-y`: gövde hücresinin dikey iç boşluğu, rahatta 11 px, sıkta 8 px. Yatay boşluk ikisinde de 14 px.
  - `type-cell`: gövde hücresinin yazısı, rahatta 14 px (body), sıkta 13 px. Bir tür rolüdür (`font: var(--nf-type-cell)`); stil kapısı `font-size` yazdırmaz, yoğunluğa göre değişen yazı ancak böyle olur.
- **Kabuğun sözleri:** gezginin araçları, görev çubuğu, görev paneli ve bir iş bitince ekran okuyucunun duyduğu cümle `NAIF_SHELL_TEXT`'ten okunur; uygulama kendi dilini `provideNaifShellText()` ile verir, verilmeyen İngilizce kalır. Sözlerin dili `lang` olarak LABEL'lara yazılır (büyük harf doğru dilde çıksın diye).

**K-18 — Faz 4: datagrid, defter ve durum karşılaştırması.** Üç işin birleşmesinde verilen kararlar (kullanıcının "kendin karar ver" yetkisiyle).
- **Adlar:** `naif-datagrid` (+ `naifDatagridCell`, `naifDatagridRowAction`, `naifDatagridRowMenu`, `naifDatagridEmpty`, `naifDatagridGroup` şablonları; `[naifDatagridToolbar]`, `[naifDatagridToolbarEnd]`, `[naifDatagridFooter]` yuvaları), `naif-loading-line` + `naifDelayed()`, `naif-ledger`, `naif-state-compare` + `naifStateCompare()`. Sözleri `provideNaifDatagridText()`, `provideNaifLedgerText()`, `provideNaifStateCompareText()` ile verilir (kabuktaki gibi).
- **Kapasite üç haneyle yazılır:** 147 GB, 41.0 GB, 5.86 TB. Spec §9'un örnekleri ve Windows böyle yazar; "100'ün altında iki ondalık" kuralı "41.00 GB" veriyordu. `naifCapacity()` ve spec §9 buna göre.
- **Büyük veri:** `mode` girdisi; `auto` 500 satırın ya da `total` 500'ün üstünde sunucuya geçer. `(query)` başta ve her değişiklikte bir kez çıkar, spec'teki alanlara ek olarak arama metnini de taşır. Gecikme (debounce) sayfanındır.
- **Canlı güncelleme:** imleç tablonun üstündeyken ya da odak gövdedeyken gelen veri gösterilen sırayı bozmaz, değerler yerinde değişir; yeni bir sıralama, filtre ya da arama hemen sıralar, imleç ayrılınca da sıralanır.
- **Yapı:**
  - İlk kolon satır başlığıdır (`th scope="row"`).
  - Başlıktaki checkbox gösterilen sayfayı seçer; seçim sayfanındır, grid hiçbir kimliği kendiliğinden düşürmez.
  - Önceki/sonraki düğmeleri uçta `disabled` değil `disabledReason` alır; odak kaybolmaz.
  - Satıra odaklanmak isteğe bağlıdır (`activatable`): tek sekme durağı, oklarla gezilir, odaktaki satır içe dönük hâleyi alır (K-14).
  - 20 satırı aşan grid'in varsayılan yüksekliği 21 satırdır; yeni token gerekmedi.
- **Görünüm:**
  - Yükleme çizgisi ilk satırın üst 2 px'inin üstüne çizilir, yer ayırmaz; içerik oynamaz. "Refreshing…" alt bantta.
  - Sağa yaslı kolonda sıralama oku sözcüğün önündedir; sıralanınca sözcük kaymaz.
  - Sorunlu filtre sözcüğü durum rengindedir; hover plakasında `status-watch` açık temada 4.06:1'e düştüğü için hover'da `text-secondary`'ye döner (K-8'deki ilkeyle).
  - Segmented seçeneği isteğe bağlı `tone` (watch, critical) alır.
- **Defter bir sarmalayıcıdır (`naif-ledger`):** her uygulama aynı dört hücre şablonunu (UTC tooltip'li saat, başarısızlık satırı, sonuç, birimleri ayrı süre) ve gün gruplamasını tekrar yazmasın diye. Gün adları `Intl.RelativeTimeFormat` ve `Intl.DateTimeFormat` ile kullanıcının saat diliminde; gece yarısı kendiliğinden döner. Süren iş 56 px accent meter'dır: `naif-meter`'a `progress` girdisi eklendi (accent dolgu: bir ölçü değil, süren bir iş). Kabuğun görev paneli artık bu defterdir.
- **Durum karşılaştırması bir bileşendir (`naif-state-compare`)** ve kuralı saf bir işlevdir (`naifStateCompare`):
  - İkisi de farklıysa (desired ≠ configured ≠ observed) satır Drift sayılır (kötü olan), iki hücre de vurgulanır, eylem Apply'dır: uygulamak üç katmanı birleştirir.
  - Gözlem eskiyse satır asla "In sync" görünmez: Unknown · as of saati, kesik halka, gri değer; sapma ve eylem gösterilmez.
  - Üç kolon `group` değil `separated` çizgiyle ayrılır: spec her birinin solunda çizgi ister, referansta grup başlık satırı yok.
  - Bekleyen satırda "not applied"ın altında uygulanmış eski değer sessizce yazılır ("now 2,048 MB").
  - Bir satır eşitlenip düğmesi kaybolunca odak sonraki satırın eylemine, yoksa "Reconcile now"a geçer.
- **Grup başlığı:** etiketle tarih arasında görünmez bir boşluk var; ekran okuyucu "TodayDec 1" demez.
- **Faz 4'ten kalan üç konu (Faz 5 başında kapandı):**
  - Bir satırın içindeki saat sekme durağı değildir; UTC karşılığı imlecin tooltip'indedir (status'un "as of"u gibi). Sayfada tek başına duran saat ("reconciled 11:40") durak olabilir. Her satıra bir durak eklemek klavye kullanıcısının yolunu uzatırdı; UTC zaten yerel saatin ek bilgisidir.
  - Grid'in `sortMark` girdisi: sıra kullanıcının seçimi değilse (defter, en yeni üstte) başlık işaretlenmez; `aria-sort` ekran okuyucuya yine doğruyu söyler.
  - Eylem hücresi, içinde plaka bir düğme (28 px secondary) varsa çerçeveden 16 px, ghost "⋯" varsa 12 px durur; grid bunu kendisi bilir.

**K-19 — Faz 5: ağaç.** (kullanıcının "kendin karar ver" yetkisiyle)
- **Adlar:** `naif-tree` (`nodes`, `[(expanded)]`, `[(selectedId)]`, `[(filter)]`, `monoKinds`, `(selectionChange)`; `reveal()`, `collapseAll()`, `expandAll()`), `naif-tree-panel`; saf işlevler `naifTreeIndex`, `naifTreeRows`, `naifTreeGuides`, `naifTreeWindow`, `naifTreePath`; sözler `provideNaifTreeText()`.
- **Sanallaştırma CDK'sızdır:** satırlar bir ara dolgunun içinde mutlak konumlu, 8 satır payla, pencere 4 satırlık adımlarla kayar; etkin satır her zaman çizilir, `aria-activedescendant` boşa işaret etmez. Spec CDK'yı anıyordu; bağımlılık kuralı (K-1) gereği kendi kodumuz. Ölçüm (üretim derlemesi, 1.284 VM): her şeyi açan filtre 120 ms gecikmesiyle birlikte ~160 ms, tümünü kapat 2–3 ms, tuşlar iki kare, tamamen açık ağaçta kaydırma medyan 16.7 ms (sayfanın kendi kaydırmasıyla aynı); DOM'da 1.368 satırdan 25–40'ı.
- **Odak** içe dönük hâledir (K-14); spec'teki 1 px accent çizgi yüksek kontrastta gelir. Ağaç kabının kendi odak halkası yoktur, etkin satır taşır.
- **Grup düğümü seçilmez:** "nesne değil, etiket" (spec); tık, Enter ve Space onu açar/kapatır, `aria-selected="false"`.
- **Filtre süresince hiçbir düğüm elle açılıp kapanmaz:** neyin açık olduğunu filtre söyler (referanstaki gibi).
- **Ekran okuyucu için ek sözler:** kapalı VM ", Off" (renk tek başına anlam taşımaz), "Unknown" kesik halka.
- **`meta`** sağda hep görünen kısa mono sözdür ("VLAN 210", "template"; §18 Networks notu).
- **Host adındaki eşleşme 500'dür, 600 değil:** IBM Plex Mono'nun 600'ü gömülü değil.
- **Hiçbir şey eşleşmezse `role="tree"` çizilmez** (boş ağaç axe'ta hata), yerinde "No objects match “x”." ve "Clear filter" durur; "Clear filter" odağı ağaca verir.
- **`naif-tree-panel` bir bileşendir:** band, alan, alt bant, ↓ ile ağaca geçiş ve band düğmeleri gezginle aynı kalsın diye. Kabukta gezgin bu paneldir; ağaç gezginin gövdesine konunca kendi kaydırmasını alır.
- **Kimlikler bir ağaçta tektir;** aynı nesne her görünümde aynı kimliği taşır, görünüm değişince yeni ağaçta açılıp gösterilir (§18).
- Satır yazısı `type-control` 400 (13 px); host adı `type-mono`; sayaç mono `type-small`. Ağacın yoğunlukla değişen değeri yok (§14 satırı sabit 30 px).
- **Faz 5'ten kalan iki konu (kullanıcı: "tümünü kapat"):**
  - Kesilmiş bir adın tamamı klavyede de görünür: ağaç klavye odağındayken etkin satırın kesilmiş adı tooltip'te açılır (imleçteki gibi 400 ms sonra), odak ağaçtan çıkınca kapanır. Tooltip servisine bunun için `point(on)` eklendi: `aria-activedescendant` ile gösterilen bir öğe odağı tutmadan odaklanmış sayılır.
  - Gezginin bandında da "tümünü kapat" var (§14'ün panel bandı gibi), "seçiliyi göster" ile "gezgini daralt" arasında. Gezginin içindeki `naif-tree`'yi gezgin kendisi kapatır; başka bir ağaç `(collapseAll)` çıktısını dinler. Sözü `NAIF_SHELL_TEXT.collapseAll`.

**K-20 — Faz 5b: durumlar ve grafikler.** (kullanıcının "kendin karar ver" yetkisiyle)
- **Adlar:** `naif-state` (`state`: empty, no-match, loading, refreshing, partial, error, stale, forbidden, not-found; `provideNaifStateText()`); `naif-time-series`, `naif-bar-ranking`, `naif-small-multiples`, `[naifChartState]` yuvası, saf işlevler (`naifChartSample`, `naifChartCut`, `naifChartNice` …), `provideNaifChartText()`.
- **Durum bileşeni:**
  - Datagrid, defter, ağaç, kart ızgarası ve grafikler aynı bileşeni kullanır; çerçeve, band ve başlık satırı yerinde kalır. Grid ve ağaç sözlerini kendi metin ayarlarından devreder; eski `provideNaifDatagridText()` / `provideNaifTreeText()` kurulumları çalışır.
  - Boş durumun kesik kutusu `line-dashed`'dır (spec `line-control` diyordu; o kontrol kenarıydı ve K-8 ile kalktı, kesik çizginin token'ı budur).
  - Yenileme yalnız çizgiyi çizer, yer ayırmaz; "Refreshing…" sözü tutanın bandındadır (sheet `note`, grid alt bandı).
  - Eski veri §9'un kesik halkasıyla gösterilir (referanstaki sarı üçgen değil): renkli görünmez, kısmi durumdan ayrılır.
  - Yetkisiz ve bulunamadı boş durum gibi ortalı, kesik kutuludur; yetkisizde kilit, bulunamadıda nesnenin kendi glifi.
  - Hata sola yaslıdır; kod kutusu `surface-ground` + 1 px `line-frame`, her parça bir satır; yanlışlıkla verilen bir yığın izi ilk satırında kesilir.
  - Girdi adı `requiredRole`: `role` statik yazılınca öğeye ARIA rolü olarak düşüyordu.
- **Sheet `context`:** sheet başlığındaki kimlik kendi harfini korur ("HOSTS · DC2.TnD.CL.01"; K-16).
- **Grafikler:**
  - d3 yok: ölçek, yuvarlak çizgiler, örnekleme ve kesişme hesabı kütüphanenin saf işlevleridir, birim testleriyle (spec §20 d3'ü anıyordu; K-1).
  - 3. seri `text-primary` noktalı (1.5 2.5), 4. seri `text-secondary` kesik-nokta (8 3 1.5 3); dördü aşan seri çizilmez, geliştirme kipinde uyarı.
  - Örnekleme: çizgi aralığın ortalamasıdır; eşiği aşan aralık en yüksek değerinde çizilir, ipucu, okunan değer ve tablonun Max kolonu da en yükseği okur. Ayda bir kez 2 dakikalık bir tepe 24 s, 7 g ve 30 g'de görünür kalır (test).
  - Eşik aşımı tam kesişme noktasından kesilir; eşiğe eşit değer aşım sayılmaz.
  - Renk tek başına anlam taşımaz: her aşım tepe değerini 12/500 sözle taşır (72 px içinde yalnız en yükseği).
  - Veri boşluğu max(aralık, 2 × örnekleme aralığı)'nı aşan sessizlikte çizgiyi keser; ara değer uydurulmaz.
  - "View as table" grafiğin yerinde açılır (dialog değil): çerçeve ve band kalır, aralık seçimi tabloda da çalışır; tablo 20 satırla sayfalanır.
  - Gezinme ipucu tooltip görünümündedir ama Naif tooltip servisini kullanmaz: servis bir öğenin üstüne yerleşir, gezinme çizgisini izleyemez. Klavyeyle okunan değer `aria-live` bölgesindedir.
  - Küçük çoklular tek bir resimdir: ← → bütün hücrelerde aynı anı gezer, ↑ ↓ hücreler arasında; yalnız değer kehribar olur.
  - Sıralı çubuk yalnız yüzde içindir (kapasite 48 px kolona sığmaz).
  - Grafiklerin varsayılan boş ve yükleniyor hâli `naif-state`'tir.
- **Paket:** `public-api.ts`'deki her satır `export *` kalmalı: adlı bir yeniden dışa aktarma (`export { X } from …`) esbuild'in bütün kütüphaneyi showcase'in ilk paketine çekmesine yol açtı (294 kB → 728 kB).
- **Açık konular:**
  - Mono 12 için tür rolü yok (`type-small` + mono aile); §20 üç yerde "mono 12" diyor. `type-mono-s` önerilir.
  - Çakışan iki olay etiketinden sonraki çizimden düşer; özette, ipucunda ve tabloda kalır.
  - Küçük çoklu tablosu 12 host için 25 kolon olur; yalnız Max gösterilmesi düşünülebilir.

**K-21 — Faz 6: doğrulamanın kararları.** İki denetim (referansla görsel karşılaştırma; yüksek kontrast, klavye, hareket, kontrast ve yeniden akış) ve sonuçlarının kapatılması; ayrıntı `naif-dogrulama.md`'de. (kullanıcının "kendin karar ver" yetkisiyle)
- **Yüzdeler her yerde en fazla bir ondalıktır** (74%, 2.4%): grid, stat strip ve kart zaten böyleydi; meter ve grafikler "48.0%" yazıyordu. Spec §9 buna göre.
- **Kolon grubunun adı grubun başından başlar**, ilk kolonunun hizası ne olursa olsun (referans).
- **Eski satırın meter'ı gridir:** `naif-meter`'a `stale` girdisi; eşiğin üstünde de renk almaz (eski veri ne sağlıklı ne alarmlı görünür).
- **Menü bağlamındaki ad kendi harfini korur:** "VM · SQL-PRD-01"de tür büyük harf, ad olduğu gibi (K-16).
- **Yükleme sırası hiçbir şeye karar vermez:** bileşenin temel kuralı başka bir bileşenin aynı ağırlıktaki kuralını ancak yükleme sırasıyla yenebiliyordu (ağaç glifi ve arama ikonu yanlış renkte, grafik yüklenirken 2 px kayıyordu). `naif-icon` artık renk yazmaz (renk zaten miras alınır); konumu dışarıdan ayarlanan öğeler (dialog ×, grafik yükleme çizgisi) iki sınıfla yazılır.
- **Görev çubuğunun LABEL'ları `text-secondary`'dir** (kabuğun öbür LABEL'ları gibi); aramanın "Ctrl K" ipucu menü kısayolu gibi mono.
- **Erişilebilirlik hedefi WCAG 2.1 AA'dır** (spec §15). WCAG 2.2'nin hedef boyutu (2.5.8) bilinen bir açıktır: grid checkbox'ı 16 px, breadcrumb bağlantıları 17.5 px yüksekliğinde. (K-22 ile kapandı.)
- **Eylem taşıyan toast kendiliğinden kapanmaz** (WCAG 2.2.1); kullanıcı kapatır ya da eylemi seçer. Toast yığını doluyken kabuğun F6 döngüsüne girer.
- **Select panelindeki pasif seçenek oklarla ulaşılır, seçilmez:** gerekçesi okunur (menüdeki pasif öğe gibi; "yetkisiz eylem gizlenmez").
- **Yüksek kontrast kipi kitaptaki sabit hâlleri de kapsar:** forced-colors kuralları `data-naif-state` gösterimlerini de hedefler. Anlam için soluk yazılan metin (kapalı VM, eski değer, pasif) o kipte `GrayText` olur.
- **Grid'in kaydırma alanı taştığında her zaman adlandırılmış, odaklanabilir bir bölgedir:** içinde odaklanabilir öğe olsa da (taşan kolonlarda olmayabilir).
- **Grafiğin klavye okuması pencere birden çok güne yayılınca günü de söyler.**
- **Hareket kuralı** CLAUDE.md'de gerçek duruma göre yazıldı: hover tonu kontrol plakalarında da bir ton geçişidir (K-8), yükleme çizgisi grid, buton, toast ve görev çubuğunda aynı çizgidir.
- **Bilerek farklı kalanlar:** ikon sayfası örnek olarak bütün ikonları birincil mürekkeple çizer (referans nesne gliflerini ikincil mürekkeple); band yüksekliği 40 px kenarıyla birlikte (referansta 41, `box-sizing` farkı).

**K-22 — Faz 6 sonrası: raporun açıkları kapatıldı.** Faz 6 raporunun "bilinen açıklar"ından kapatılabilenler. (kullanıcının "kendin karar ver" yetkisiyle)
- **Hedef WCAG 2.1 AA ve 2.2'nin hedef boyutu (2.5.8):** axe bu kuralda yalnız tek bir yerde takılıyordu: grid başlığındaki "tümünü seç" kutusu. Kutu 16 px ve ardındaki kolonun sıralama butonuna bitişikti. O butonun tıklama alanı 4 px geriden başlar (2.5.8'in boşluk istisnası: kutunun çevresindeki 24 px'lik daire başka hedefe değmez); sözü yerinden oynamaz (4 + 10 = 14). Kutu büyümez, görünüş değişmez. Breadcrumb bağlantıları boşluk istisnasıyla geçer: 1280, 640 ve 320 px'te, iki yoğunlukta, 12 sayfada axe'ta 0 bulgu.
- **Toast'ları bir anda tek yığın gösterir:** son yerleştirilen. Uygulamanın yerleştirdiği yığın (kabukta) `<body>`'de yaratılmış olanın yerini alır ve o yığın kalkar. Yerleştirilen yığın gidince bir önceki yine gösterir; hiç yığın kalmamışsa ekrandaki toast'lar `<body>`'de yaratılan yeni bir yığına geçer. Önceden kabuk gelmeden gösterilen bir toast iki kez görünüyordu, yığın gidince de ekrandaki toast'lar kayboluyordu.
- **Vitrin toast'un F6 bölgesini gösterir:** `/kabuk` Şekil F'nin kabuğu sayfanın toast yığınını taşır.
- **`npm run verify`:** Faz 6'nın tarayıcı isteyen denetimleri depoda: 12 sayfa iki temada axe (WCAG 2.0/2.1 A, AA ve 2.5.8) ve 320 px'te yeniden akış. Kapı değildir: çalışan vitrin, Chrome ve `AXE_CORE` ile verilen bir axe-core ister. Bağımlılık eklemez (K-1); Chrome Node'un kendi WebSocket'iyle sürülür. Yüksek kontrast, klavye yürüyüşü ve ekran okuyucu göz işidir; `naif-dogrulama.md`'de.
- **Paket yayına hazır** (yayın kullanıcının işi): `npm pack --dry-run` 17 dosya, 942 kB. Tek giriş noktası, `styles/*` dışa açık, CSS yan etkili, font lisansları içinde. Pakete kendi README'si girer (`projects/naif/README.md`: kurulum, tema, yoğunluk, sözler, toast yığını; ng-packagr proje kökü dışından dosya almadığı için kök README'den ayrı). Açıklama K-7/K-8'e göre yeniden yazıldı (çizgi yapı için, plaka kontrol için); `homepage`, `repository`, `bugs` GitHub `akcelik/naif`'e bakar. Vitrin derlenmiş pakete (`dist/naif`) karşı derlendi: Angular linker'ı kısmi derlemeyi sorunsuz işledi.
- **Öneri, sonraya: ikincil giriş noktaları.** Paket tek bir FESM dosyasıdır; esbuild bir modülü bölemediği için uygulama kütüphaneden ana parçada bir şey içe aktarınca kullandığı bütün Naif bileşenleri ilk yüklemeye girer. Vitrin pakete karşı derlenince ilk yükleme 751 kB (sıkıştırılmış 169 kB); kaynağa karşı 297 kB (79 kB). Angular Material gibi alan alan ikincil giriş noktaları (`@akcelik/naif/datagrid`, `/shell`, `/tree`, `/chart` …) tembel rotalardaki bileşenleri kendi parçalarına bırakır. Ana giriş hepsini yeniden dışa aktarmayı sürdürürse bu ekleme geriye dönük uyumludur; ilk yayını beklemesi gerekmez.


## 3 Aralık 2026

**K-23 — UIStruct dersleriyle inceleme, birinci grup: ekran yanlış söylüyordu.** `naif-inceleme.md`'deki R-1…R-13 kapatıldı. Her düzeltme önce başarısız olan bir testle başladı. (kullanıcının "kendin karar ver" yetkisiyle)
- **Rollup'ta `unknown` (D-2):**
  - Sıra critical > watch > unknown > sorunsuz. `NaifTreeSeverity` 0–3 oldu.
  - Altında daha kötüsü olmayan ama bilinmeyen bir nesne taşıyan kapalı dal kesik halka çizer. Ekran okuyucu ", unknown inside" duyar.
  - Kendi `unknown`'uyla aynı işarettir: spec §9'un sözlüğünde "bilinmiyor"un tek biçimi kesik halkadır, ayrımı söz yapar.
  - Vitrin Şekil C'de gösterir.
- **Satır kimliği:** id'si olmayan ya da başka satırın id'sini taşıyan satır kendi nesnesine bağlı bir anahtar alır (`naif-row-N`); satırlar birleşmez. Geliştirme kipinde uyarılır.
- **`mode="auto"` bir kez sunucuya geçince orada kalır.** Süzülmüş küçük bir cevap da sunucunun cevabıdır. Kip yalnız `mode` girdisi değişince yeniden belirlenir.
- **Sunucu kipinde sayfa:**
  - Toplam biliniyorsa var olmayan sayfa son sayfa olarak istenir ve `[(page)]`'e yazılır.
  - Toplam bilinmiyorsa (ilk yükleme) sayfa verildiği gibi istenir; derin bağlantı bozulmaz.
- **Hücre önbelleği satır dizisine de bağlı:** yeni bir dizi yeni bir okumadır, nesneler yerinde değişmiş olsa da. Ledger'da da öyle. İstemci kipi 500 satırla sınırlı olduğu için maliyeti yok.
- **Tarih olmayan tarih boş değerdir:** sona gider, sıralamayı bozmaz.
- **Eski verinin son değeri hiçbir zaman canlı değildir.**
  - Zaman serisi ve küçük çoklularda `staleFrom` verilmişse sağ uçtaki değer gridir ve aşım sayılmaz. Gezinilen bir an ise kendi zamanına göre okunur.
  - Status ve stat, saat verilmese de "out of date" der; stat kesik halkayı da çizer.
  - Grafik bandı saat yoksa yine "Stale" der; özet "Data is stale." der (`staleUnknown`, yeni söz).
- **Meter:**
  - 100'ün üstü çubuğu doldurur ve olduğu gibi söylenir ("140%"). Aşım çizilen değere değil okunan değere ve verilen eşiğe göredir.
  - Okunmamış değer (`null`, NaN) "—"dır; `aria-valuenow` yok, "Not read" söylenir.
  - Eski değer alarm gibi okunmaz ("84%, out of date").
  - Sözler şimdilik İngilizce sabit; R-42 ile sağlayıcıya geçecek.
- **Çubuk sıralaması** sayı olmayan değeri (`undefined`, NaN) sıralamadan önce boş sayar.
- **Küçük çoklular hücreyi `id`'siyle tanır** (`NaifChartSeries.id`, isteğe bağlı). Yoksa adıyla tanır; tekrarlanan ad sırasıyla ayrılır. `[(active)]` bu anahtarı taşır.
- **Her seri kendi hızında birleşir:** bağlantı mesafesi her serinin kendi örnekleme aralığından hesaplanır. `interval` verilmişse hepsine o uygulanır.

**K-24 — UIStruct dersleriyle inceleme, ikinci grup: klavye ve erişilebilirlik.** `naif-inceleme.md`'deki R-14…R-27 kapatıldı. Her biri önce başarısız olan bir testle başladı; jsdom'un göremediği dördü (R-14, R-15, R-16, R-24) ayrıca gerçek Chrome'da, düzeltmeli ve düzeltmesiz sınandı. (kullanıcının "kendin karar ver" yetkisiyle)
- **Menü öğesi hiçbir zaman native disabled değildir:** `disabled` yazılsa da öznitelik kaldırılır, `aria-disabled` söyler. jsdom devre dışı butona odak verdiği için birim testi bunu göremiyordu. `npm run verify` artık her sayfada hem `aria-disabled` hem native disabled olan öğe arar.
- **Modal dialog açıkken katmanlar:**
  - Tooltip, bağlayıcısı açık bir dialogdaysa o dialogun içinde yaşar; imleç üzerinde durabilir (WCAG 1.4.13).
  - Modal dialogun içinden açılıp dışına yazılmış bir menü ya da panel geliştirme kipinde uyarı verir.
  - Dialog dışındaki açık bir katmana (`<body>`'deki toast) basmak arka plana basmak sayılmaz; `dismissable` dialog kapanmaz.
- **Dialogda Esc** dolu bir native aramayı tarayıcıya, IME bileşimini IME'ye bırakır.
- **Dialogun açılış odağı ve Tab tuzağı** yalnız çizilmiş öğeleri sayar (`checkVisibility`; jsdom'da her şey sayılır). Naif'in select'i (`role="combobox"`) ilk alan sayılır.
- **Sadece ikonlu buton** sözcüklerini görünmez ad olarak tutar. Adı hiç yoksa geliştirme kipinde uyarı verir.
- **Field:**
  - `id` ve `aria-describedby` kontrolün girdileridir: yazılan da (`[id]`, `[aria-describedby]`) bağlanan da korunur ve izlenir. `[attr.aria-describedby]` desteklenmez, field'ın bağı onun üstüne yazar; belgede söylenir.
  - Hata `role="alert"` ile belirdiği anda duyurulur.
  - Zorunlu alan işareti eklenmedi: spec bunu söylemiyor, native `required` yetiyor.
- **Sekme:** router'ın gitmediği (guard reddi, hata) bir geçişte işaret önceki sekmeye döner.
- **Canlı güncellemede silinen odak:**
  - Ağaçta etkin satır silinirse en yakın atası etkin olur; satırın soyu bir önceki veriden hatırlanır.
  - Datagrid'de odaktaki satır silinirse odak onun yerine gelen satıra geçer, `<body>`'ye düşmez.
- **Datagrid duyurur:**
  - sıralamayı ("Sorted by CPU, descending."), eşleşen satır sayısını ("3 of 214 virtual machines.") ve sayfayı;
  - her biri yerleşince bir kez: arama her tuşta değil, sunucuda cevap gelince;
  - sıfır eşleşmeyi satırların yerindeki durum söyler;
  - yeni sözler: `sortedBy`, `unsorted`, `matching`.
- **Katman iki yana da sığmazsa kendi alanına kesilip kayar** (`NaifPlaced.maxHeight`); tetikleyicinin üstüne binmez. Kesilen menü odaktaki öğeyi görünür alana kaydırır. Yan katman pencereden uzunsa pencereye kesilir.
- **F6:**
  - `<body>`'den de çalışır: sayfa açılışında ve odaktaki öğe gittiğinde.
  - `<body>`'deki toast yığınından da çalışır.
  - Pencere daralırken odaktaki navigator gizlenirse odak içeriğe geçer.
- **Toast:**
  - Tutulurken "+N more"un arkasına itilen ya da yığını giden toast tutmayı bırakır ve süresi işler (K-13).
  - Odak ondaysa en yeni toast'a geçer.
- **Vitrin:** üst çubuk 520 px'ten kısa pencerede yapışkan değildir (%400 yakınlaştırmada ekranın yarısını örtüyordu).
- **Kalan:** combobox paneli açıkken gelen seçeneklerle büyüyünce yeniden yerleşmiyor (okundu, görülmedi). Katmana `ResizeObserver` eklemek döngü riski taşıdığı için yapılmadı.

**K-25 — UIStruct dersleriyle inceleme, üçüncü grup: sessiz yanlış kullanım.** `naif-inceleme.md`'deki R-28, R-30, R-31, R-44, R-45 ve R-50 kapatıldı (R-17 ikinci grupta kapanmıştı). Her biri önce başarısız olan bir testle başladı. R-31 jsdom'da ölçülemediği için ayrıca Chrome'da ölçüldü. (kullanıcının "kendin karar ver" yetkisiyle)
- **Dev uyarıları tek yoldan geçer:**
  - `naifWarn` (iç modül, public değil) her uyarıyı bileşenin kendi adıyla başlatır (`[naif-datagrid]`) ve sayfa başına bir kez söyler.
  - Her çağrı yeri satır içinde `typeof ngDevMode !== 'undefined' && ngDevMode` ile korunur. Üretim derlemesi bloğu sözcükleriyle birlikte atar: vitrinin üretim paketinde on uyarı metninden hiçbiri yok.
  - `isDevMode()` artık kullanılmıyor. `[naif]` ve `[naif-icon]` gibi farklı önekler de bitti.
- **`npm run verify` konsolu dinler:** vitrin, kütüphanenin doğru kullanım örneğidir. Bir sayfada `[naif…` uyarısı ya da konsol hatası çıkarsa hata sayılır. Kasıtlı yanlış bir field ile sınandı: iki temada da yakaladı.
- **Datagrid `auto` kipi (R-28):**
  - Sunucuya yalnız sayfa `(query)`'yi dinliyorsa geçer.
  - Dinleyen yoksa 500'ü aşan satırlarda sıralama, filtre, arama ve sayfa istemcide kalır; geliştirme kipinde bir kez uyarır. `mode="client"` aynı davranışı uyarısız seçer.
  - `query` artık `outputFromObservable` ile kurulur; dinleyen olup olmadığını rxjs'in `observed`'ı söyler. Yan etkisi: `query` bir `OutputRef`'tir, `.emit` yoktur.
  - Ayrıca sunucu kipinde bir sayfaya `pageSize`'dan fazla satır gelirse uyarı verir.
- **Dialog (R-30):**
  - `close()` kapatır ve `closed`'ı hemen söyler; render beklemez. Kendi bayrağıyla `@if` altına yazılmış dialog da, onun üstündeki `naif-confirm` de cevabını kaybetmez.
  - Sayfanın açıkken kaldırdığı dialog söz söylemeden kapanır, belgede yazar. Çıktılar yok edilmiş olduğundan o anda söylenemez.
  - Yeni: `<ng-template naifDialogBody>` yalnız açıkken kurulan, her açılışta yeniden kurulan gövde (UIStruct `strctModalContent`). Doğrudan yazılan içerik sayfayla birlikte kurulur; bu değişmedi.
- **Dialog footer'ı gövdede de olabilir (R-31):**
  - Formun içine yazılan `naif-dialog-footer` yerinde kalır, submit butonu formu gönderir.
  - Gövde kayarken footer `position: sticky` ile gövdenin dibini tutar; gövdenin iç boşluğuna taşarak pencerenin alt kenarına ve tam genişliğe oturur.
  - Chrome'da 1280×560 pencerede, iki temada ve üç kaydırma konumunda ölçüldü: footer 455–512 px'te, pencerenin alt kenarıyla aynı.
  - Footer'ı gövdeden dışarı taşımak (DOM'da yer değiştirmek) reddedildi: formun submit'ini koparırdı.
- **Field (R-44):** içinde Naif kontrolü (`input naif-input`, `textarea naif-input`, `select naif-select`, `naif-combobox`) olmayan field geliştirme kipinde uyarır: etiketi hiçbir şeyi adlandırmıyor.
- **İkon kaydı (R-45):**
  - Kayıt bir sinyaldir: kaydedilmeden çizilen ikon, adı kaydedildiği an çizilir.
  - Yerleşik bir adın üzerine kayıt yok sayılır ve uyarır. "host"un anlamı her uygulamada aynı kalır.
  - Nesne prototipinin adları (`constructor`, `toString`) bilinmeyen ikondur, boş çizilir.

**K-26 — UIStruct dersleriyle inceleme, dördüncü grup: API boşlukları; D-1, D-4, D-5 kararları.** `naif-inceleme.md`'deki R-29, R-32…R-43 ve ağacın bütün için eski veri hâli (R-7'nin ikinci yarısı) kapatıldı. Her biri önce başarısız olan bir testle başladı. jsdom'un ölçemediği yerler (sarılan kolon, menü, çekmece, boylar, grafik birimleri) Chrome'da iki temada ölçüldü. (kullanıcının "kendin karar ver" yetkisiyle)
- **D-1 · kendi durumu olan kapalı dal:** nokta kendi durumunu çizer. Altında daha kötüsü varsa yanında o rengin halkası durur. Ekran okuyucu ", Memory 74%, issue inside" duyar. Önerilen "sayacı boyamak" yerine ikinci işaret seçildi: sayacı olmayan dalda da görünür (UIStruct d2f0515 de ikisini birden gösterir).
- **D-4 · zaman serisinin birimleri:** `NaifChartUnit` = `percent | bytes | rate | count | duration`. Spec §20'ye ekleyici karar.
  - `rate` saniyede bayttır, kapasite gibi 1024 tabanında yazılır ("1.50 MB/s").
  - `count` sade sayıdır (IOPS); adını başlık söyler.
  - `duration` milisaniyedir, binden sonra saniye olur.
  - Eksen `naifChartAxis`'te, eşik serinin biriminde yazılır ("20 ms").
- **D-5 · ağaçta tembel dal ve satır menüsü:** spec §14'e ekleyici kararlar.
  - `NaifTreeNode.lazy`: çocukları gelmeden de dal sayılır. Açılınca `(loadChildren)` bir kez çıkar, yerlerinde sessiz bir "Loading…" satırı durur ve dal `aria-busy` olur. Spinner yok.
  - `<ng-template naifTreeRowAction let-node>` içinde `naif-menu[naifTreeRowMenu]`: ağaç için bir kez yazılır, bir nesne için açılır.
  - Klavyede etkin satırda Shift+F10 ya da Menu tuşu; imleçte sağ tık ya da satır sonundaki sessiz ⋯. ⋯ hiçbir zaman sekme durağı değildir, ağaç tek duraktır. Esc odağı ağaca geri verir.
- **R-35 · ağaç klavyesi:** harfle atlama (çabuk harfler adı heceler, aynı harf döner, 500 ms) ve PageUp / PageDown (bir sayfa satır; ölçülmemiş ağaçta on).
- **R-29 · başarısız okuma:** `NaifProblem { kind: 'error' | 'partial', … }` ve `(retry)`; datagrid, ağaç ve üç grafikte.
  - Hata, veri yokken içeriğin yerindeki durum bileşenidir; "henüz yok" demez.
  - Veri ekrandayken yenileme düşerse veri kalır ama eskidir: gri satırlar, işaretler kesik halka, eşik rengi yok, üstte "as of" ve Retry now. Grafikte bantta Retry çıkar.
  - Kısmi cevap, canlı verinin üstünde uyarı satırıdır.
- **R-41 · eskilik çevreye geçer:** `NAIF_STALE` (`status/stale.ts`). Eski kart ve yenilemesi düşmüş datagrid bunu verir; `naif-meter` ve `naif-status` okur, eski çizer. Kartın bağlam yazısı gri olur. Sayfanın kendi çizdiği şey `.naif-card--stale` ile izler.
- **R-40 · zaman:**
  - `naifMoment`: saat kullanıcının diliminde; bugün değilse günüyle, bu yıl değilse yılıyla. Status, stat, state ve durum karşılaştırması bunu kullanır.
  - Grafikler `staleFrom` verilmezse §19'u kendileri uygular: son gözlemden beri üç toplama aralığı geçtiyse veri eskidir.
  - Küçük çoklularda her serinin kendi `staleFrom`'u ve kendi kuralı var: tek host grileşir, öbürleri canlı kalır ("Stale: HV-DC2-N04.").
- **R-42 · her söz:** `provideNaifText()` (`NAIF_TEXT`) küçük bileşenlerin sözlerini taşır. Kabuk ve datagrid sözleri kendi sağlayıcılarına geçti. Aynı amaçlı girdiler kaldı ve o öğe için hâlâ kazanır; varsayılanları artık boş, sözler sağlayıcıdan gelir. Türlerin sözü (`kinds`) `lang` ile gelir: büyük harf doğru dilde.
- **R-37 · her kontrol söyler:**
  - Checkbox, switch ve radio `description` alır: etiketin dışında, adın parçası değil, adın ardından okunur.
  - Host'a yazılan `aria-describedby` native input'a geçer.
  - Segmented ve combobox `disabledReason` alır; segmented'da seçenek başına da.
  - Yalnız gerekçesi yazılmış combobox seçeneği de kullanılamaz (önceden seçilebiliyordu).
- **R-38 · değer türü korunur:** radio ve segmented'da `[value]="2"` forma 2 verir. Eşleşme `===` ile. Yalnız `String()` ile eşleşen değer geliştirme kipinde uyarır.
- **R-34 · link sorgusu:** sekme ve breadcrumb linki sorgusunu ve parçasını taşır; `UrlTree`, `queryParams` ve `fragment` alır (`NaifRouterLink`). Katlanmış breadcrumb seviyesi aynı URL'ye gider.
- **R-39 · sarılan kolon:** içeriği `contain: inline-size` olan bir kutudadır, en az 24ch. Tablo kâğıda sığar, sözler sarar.
  - 24ch yeni bir yerleşim tabanıdır, renk ya da aralık token'ı değil.
  - Bedeli: kısa içerikli sarılan kolonlar dar pencerede biraz daha yana kayar. 1280 px'te başka hiçbir grid'in genişliği değişmedi.
- **R-32 · navigator ağacını işler:** süzgeç ağacı süzer, "Reveal selected" ağacı açıp odaklar, çekmecede seçilen nesne çekmeceyi kapatır. Sayfa `objectChosen()` çağırmaz.
- **R-33 · geç gelen `storageKey`:** yeni anahtar yazılmadan önce okunur.
- **R-36 · süzgeç gidince bulunan kalır:** etkin satır görünür kalır, yolu açılır.
- **R-43 · field boyları:** `size="s | m | l"`: control-s / m / l (28 / 32 / 40 px), butonla aynı çizgi.
- **Yan bulgular:** status "Running· out of date" diyordu (nokta öncesi boşluk yoktu); R-39 örneğinin `.narrow` sınıfı bölümün kendi sınıfını ezmişti.

**K-27 — UIStruct dersleriyle inceleme, beşinci grup: tema, paket, platform; D-3 kararı.** `naif-inceleme.md`'deki R-46…R-52 ve RTL (R-48, D-3) kapatıldı. Her biri bir testle ya da bir kapıyla tutuluyor; tarayıcıya bağlı olanlar Chrome'da düzeltmeli ve düzeltmesiz sınandı. (kullanıcının "kendin karar ver" yetkisiyle)
- **R-46 · ilk boyamadan önce:** `NAIF_BOOT_SCRIPT`, kayıtlı temayı ve yoğunluğu Angular çalışmadan `<html>`'e yazar; `NAIF_THEME_KEY` ve `NAIF_DENSITY_KEY` dışa açık. README betiği ve CSP hash'ini verir; vitrin aynı betiği kullanır. `scripts/boot-check.mjs` (gates) üç kopyanın aynı kalmasını tutar.
- **R-47 · ikonlar DOM ile kurulur:** `innerHTML` ve `bypassSecurityTrustHtml` yok.
  - Çizim bir kez şekillere ayrıştırılır; yalnız şekil öğeleri ve geometri öznitelikleri geçer (`icon/shapes.ts`).
  - `svg`, `Renderer2` ile SVG ad alanında kurulur.
  - Katı Trusted Types altında 397 ikonun hepsi çizilir; önceden ilk ikon hata atıp sayfayı durduruyordu.
  - `icons-lint` artık bir işaretleme yolunun geri gelmesini de yakalar.
- **R-49 · eski tarayıcıda yüksek kontrast:** `light-dark()` bloğu `@supports` içinde. Okuyamayan tarayıcı için aynı adımları açık temada atan ayrı bir blok var; kontrast kapısı ikincisini birincinin açık yanına bağlar.
- **R-51 · paket:**
  - `scripts/package-check.mjs` (`npm run check:package`) derlenmiş paketi okur: giriş, tipler, stil dışa açımı, bildirilen ve kullanılan peer'lar, temanın içe aktarımları ve yazı yüzleri, yanlış yol.
  - Bulduğu üç şey düzeldi: `rxjs` peer oldu (^7.4.0); kullanılmayan `@angular/platform-browser` peer'ı kalktı; `naif.css` artık `@akcelik/naif` yolunu söyler.
  - `.github/workflows/ci.yml` her push ve PR'da kapıları, testleri, paket denetimini ve vitrin derlemesini koşar.
  - `SECURITY.md` eklendi.
- **R-52 · kontrast:** durum mürekkebinin oturduğu beş ton çifti kapıda. En zayıf metin artık açık temada sorunlu segmentin watch mürekkebi, 4.64:1. Hover plakalarında mürekkep ikincile döndüğü için o çiftler çizilmez.
- **D-3 · sağdan sola tamamlandı:**
  - Kenarlar mantıksal.
  - Hareket eden işaretler `var(--naif-ltr)` ile yönle döner; `clip-path` `:dir(rtl)` altında ters kesilir; yön gösteren ikonlar döner.
  - Sayı ile birimi, aralık ve sayfa her dilde soldan sağa okunur (`dir="ltr"`). Zaman serisinin zamanı her dilde soldan sağa akar. Ağaç adları veridir: `dir="auto"`.
  - Stil kapısının 10. kuralı fiziksel kenarı yasaklar; `verify` her sayfayı sağdan sola da tarar (axe ve 320 px).
  - CLAUDE.md'ye kural olarak girdi.
- **Kendi hatam:** R-47 commit'inde kapıların düştüğünü görmeden commit attım (`icons-lint` şablonu okuyordu); aynı commit'e düzeltme eklendi. Bundan sonra commit kapıların başarısına bağlı.

**K-28 — UIStruct incelemesinin küçük bulguları (§6).** On beş küçük bulgu kapatıldı ya da karara bağlandı; her düzeltme bir testle tutuluyor. (kullanıcının "kendin karar ver" yetkisiyle)
- **Datagrid:**
  - İstemcide süzgecin gizlediği satırlar yenileme sırasında da "eşleşme yok" der, "Loading…" değil.
  - Adı boş satır yeriyle adlandırılır ("Select row 2"; yeni söz `rowAt`).
  - `aria-sort` sıranın izlendiği kolon için söylenir, kullanıcı sıralayabilsin ya da sıralayamasın: ledger'ın zaman kolonu "descending".
  - Verilen `maxHeight` az satırda da başlığı tutar.
- **Sayılar:**
  - Okuma olmayan stat değeri (null, NaN) "—" olur ve birim bırakmaz.
  - Kart ölçüsünde yüzde en çok bir ondalık alır (K-21).
  - Bayt ve hız ekseni en az 1 KB'a uzanır; yuvarlanan tepe 1024'ü geçince bir üst birime çıkar (1,020 GB bir TB eksenidir). Sayı ekseni tam sayıdır.
  - `now` verilmezse grafiğin sağ ucu en yeni örneğe uzanır: tarayıcı saati sunucudan geride olsa da son örnekler düşmez.
- **Odak ve davranış:**
  - Combobox odağı sayfayı kaydırmadan verir.
  - Dialog odağı, görülemeyen bir açana (kapanmış menünün öğesi) değil, onu tutanı açan kontrole (`aria-controls`) geri verir.
  - Devre dışı link-buton orta tıkla açılmaz.
  - `naifShellMain` olmayan kabuk boş bir skip link çizmez, geliştirme kipinde uyarır.
  - Ağaç, giden düğümlerin dom anahtarlarını unutur ve bir anahtarı iki kez vermez.
- **Meter izi değişmedi (karar):** seçili satırda 1.13:1, hover'da 1.16:1. İz bir zemindir; değer hemen yanında yazıyla, dolgu yüksek kontrastla durur, okuma iz kenarına dayanmaz (WCAG 1.4.11'in "anlamak için gerekli" şartı yok). Seçili satırda izi koyulaştırmak satıra gürültü katardı; token değişmedi.

**K-29 — Giriş noktaları: paket ailelerine bölünür.** (kullanıcının "devam" onayıyla, ayrıntılar "kendin karar ver" yetkisiyle)
- **Sorun:** temiz bir uygulamada (kökte kabuk, gezgin ağacı ve görev çubuğu; ilk lazy route'ta datagrid, grafik, form, dialog) ilk yük 662.8 kB'tı (sıkıştırılmış 156 kB). Angular'ın 500 kB bütçe uyarısı düşüyordu. Tek giriş noktası tek bir FESM dosyası demekti; esbuild dosya düzeyinde böldüğü için kökün kullandığı tek bir bileşen, Naif'in lazy sayfaların kullandığı her şeyini ilk yüke çekiyordu.
- **Karar:**
  - Her klasör bir ikincil giriş noktası: `@akcelik/naif/<aile>`, 36 aile.
  - `dev`, `link` ve kabuğun bölge belirteci (`NAIF_SHELL_REGIONS`, `NaifShellRegion` tipiyle) `core`'da toplandı. Kabuk ↔ toast döngüsü böyle kırıldı.
  - Paylaşılan iç yardımcılar `ɵ` adıyla dışa açılır (`ɵnaifWarn`, `ɵnaifLinkParts`, `ɵNAIF_SHELL_REGIONS`…). Birincil giriş bunları açmaz.
  - `@akcelik/naif` her girişi `export *` ile yeniden açar. Ad listesi öncekiyle aynı (298 ad, değer/tip türleri aynı), içe aktarma yolları değişmez. Bölünme iki yolla da aynı çalışır: esbuild `export *` zincirini izler, kullanılmayan girişi almaz (`sideEffects` yalnız CSS).
- **Görev çubuğunun ledger'ı ertelendi:**
  - Kabuk her uygulamanın kökündedir. Görev çubuğu ledger'ı, ledger de datagrid'i (onunla checkbox, segmented, meter ve `@angular/forms`) tuttuğu için ~150 kB her ilk yüke giriyordu.
  - Ledger artık `@defer (when open(); prefetch on idle)` içinde: panel ilk açıldığında çizilir, tarayıcı boşta kalınca önceden indirilir.
  - Bunun için görev çubuğu ledger'ın sözlerini sağlayıcıyla değil düz nesneyle veriyor. Ledger'a eklenen `words` girdisi, yalnız o ledger'ın sözlerini sağlananların üstüne koyar. Ledger'ın kaydırma öğesi sınıfla değil şablon adıyla okunur.
  - Panel ilk kez odak isteğiyle açılırsa ("+N more") ve ledger henüz gelmemişse odak listenin bölgesine gider.
- **Sonuç** (aynı uygulama, `@akcelik/naif`'ten içe aktararak):
  - İlk yük 453.7 kB (114.5 kB sıkıştırılmış), bütçe uyarısı yok.
  - `main`'de Angular ~330 kB, gerisi kökün çizdiği Naif: kabuk, ağaç, ikonlar, durum, toast, menü.
  - Envanter sayfası 103 kB'lık kendi parçası. Datagrid, forms ve kardeşleri sayfa ile ledger arasında paylaşılan 112 kB'lık parça. Ledger 10 kB.
- **Bedel:** kütüphane derlemesi 11 sn'den 21 sn'ye çıktı.
- **Denetim:** `check:package`:
  - her giriş noktasının dışa açıldığını;
  - paketin kendi içe aktarmalarının (dinamik olanlar dahil) var olan bir girişe gittiğini;
  - kabuğun statik kapanışının datagrid'e ulaşmadığını;
  - tiplerin katı bir tüketicide `package.json` exports üzerinden derlendiğini denetler.

  Üç denetim de bozuk bir pakette düştü.

**K-30 — Butonun hover tonu yayılmaz, belirir (fade).** (kullanıcının isteğiyle: "butonlarda fade effect kullanman daha zarif olur")
- **Önce:** K-7'den beri daha koyu ton plakaya baştan sona yayılıyordu: `transform: scaleX(0 → 1)`; sağdan sola yazılan sayfada sağdan başlayarak. "Mürekkebin aharlı kâğıda işlemesi" imgesi buydu.
- **Şimdi:** aynı ton plakanın bütününde yerinde belirir, imleç gidince yine yavaşça söner: `opacity: 0 → 1`.
- **Değişmeyenler:**
  - Süre ve eğri aynı token'dan: `--nf-motion-hover`, 320 ms.
  - Basış anidir (`transition: none`), basılı ton bir kademe koyu.
  - `prefers-reduced-motion` altında ton anında gelip gider.
  - Forced colors'ta ton `Highlight` olur.
  - Etiket yerinden oynamaz; busy'deki ilerleme tonu ayrı öğedir ve olduğu gibi kalır.
- **Neden daha uygun:**
  - Kontrol plakalarının (K-8) ton geçişiyle aynı dili konuşur. Artık iki ayrı hover hareketi yok, tek hareket var: ton geçişi.
  - Yönü yoktur. Sağdan sola için ayrı başlangıç noktası gerekmez; `:dir(rtl)` kuralı kalktı.
  - İmleç çıkarken ton bir anda kesilmez, söner.
- **Ölçüm** (vitrin, Chrome, fareyle): hover'dan 90 ms sonra ton %74, sonra tam. Çıkıştan 90 ms sonra %19, sonra sıfır. Azaltılmış harekette 90 ms'de %100 ve %0.

**K-31 — Naif'in işareti Arapça elif harfidir.** (kullanıcının isteğiyle: "naif'in logosu arapça elif harfi olmalı")
- **Önce:** K-6'daki "Elif: tek çizgi" kavramı işarette düz bir çubuk olarak çiziliyordu: başlıkta 1 × 20 px, favicon'da 2 px'lik çizgi. Bir "l" ya da "I"dan ayırt edilmiyordu.
- **Şimdi:** işaret, nesih kalemiyle yazılmış elif harfidir: kalemin üstte döndüğü baş ve aşağı indikçe incelen gövde. Kendi çizimimiz; bir yazı tipinden alınmadı. Makinedeki Noto Naskh ve Nastaliq elifleri yalnızca okunuş referansı olarak kullanıldı.
- **İki çizim (optik boy):**
  - **Büyük** (48 px ve üstü, `naif-logo.svg`, README'ler): başı tam nesih elifi.
  - **Küçük** (favicon ve vitrin başlığı, 16–24 px): baş yumuşatıldı. Tam baş bu boyda Latin "1" rakamı gibi okunuyordu ("1 Naif"); başsız kesik ise harfi yine çubuğa döndürüyordu. Elifin "1"e benzerliği büsbütün silinmedi, çünkü harfin kendinden: ebced değeri birdir.
- **Bilerek dolu:** işaret bir UI ikonu değil, bir harftir; harfi kalemin kalınlık farkı yazar. "Dolu ikon yok" kuralı ikon setine aittir ve değişmedi.
- **Renk:**
  - Başlıkta `currentColor`; tema ve forced colors yazının rengini taşır (forced colors'ta LinkText).
  - Favicon ve logo dosyası `text-primary`'nin iki temadaki değerlerini kullanır: gray-950 ve gray-60, favicon zemini gray-50 ve gray-975.
- **Değişmeyen:** ana sayfadaki "Elif" kavram işareti 1 px çizgi olarak kaldı; o, çizgi kuralını gösterir.

**K-32 — Üst çubukta yer ile ayar ayrı konuşur; temaların adı Şems ve Kamer.** (kullanıcının isteğiyle: "Ana menü ile açık koyu system menüsü birbirine karışıyor" ve "açık koyu kavramlarını şems kamer diyebilirsin")
- **Önce:** K-12'den beri çubukta bölümler ile tema ve yoğunluk seçenekleri aynı biçimdeydi: üçüncül mürekkepte bir söz, seçilinin önünde nokta. "Neredesin" ile "sayfa nasıl ayarlı" aynı işaretle söyleniyordu. 320 px'te ayarlar bölümlerin arasına karışıyordu.
- **Şimdi:**
  - **Yer** kâğıt üstünde sözdür: bölümler yazılır, bulunulan yerin önünde nokta durur. K-12'deki bu kural değişmedi.
  - **Ayar** bir kontroldür: tema ve yoğunluk Naif'in kendi segmented'ıdır, yani hissedilen plakalardır (K-8). Seçim noktayla değil, plakanın soluk accent tonuyla gösterilir. Ayarlar birinci satırın sonunda durur; ikinci satır bölümlerindir.
  - **Tema seçenekleri glif taşır:** güneş Şems, ay Kamer, ekran Sistem.
  - **Dar ekranda:** 520 px altında yalnız glifler kalır (`iconOnly`). Söz radionun adı olarak kalır ve Naif tooltip'inde görünür. 375 px'te ayarlar işaretin yanına sığar; 320 px'te işaretin altına, yine satırın sonuna iner.
  - **600 px altında çubuk yapışkan değildir:** bölümler orada dört satır tutar; çubuk sayfanın üçte birini örtmesin.
- **Adlar:**
  - Açık tema Şems, koyu tema Kamer. Vitrinde ve belgelerde görünen ad budur. Kütüphane API'si (`'light' | 'dark' | 'system'`, `data-theme`) değişmedi.
  - Lügate "Şems ve Kamer — tema" maddesi eklendi: ay kendi ışığıyla değil, güneşten aldığıyla parlar. Koyu tema da ayrı bir çizim değil, aynı token'ların gece değeridir.
- **Kütüphanede:** `NaifSegmentedOption.icon` ve `NaifSegmented.iconOnly` eklendi; ikisi de geriye uyumlu.
  - Glif 14 px'tir (butondaki boy), sözle arası 6 px'tir ve sözün mürekkebini alır: seçilince accent, yetkisizken soluk mürekkep.
  - Yalnız glifte plaka 30 × 30 olur. İkonu olmayan bölüm sözünü korur.
  - Bölümün kendi yetkisizlik gerekçesi varsa tooltip gerekçeyi söyler; glif neyin yetkisiz olduğunu gösterir.
- **Yoğunlukta glif yok:** setteki `density` ve `menu` çizimleri neredeyse aynıdır (üç yatay çizgi) ve Rahat ile Sık'ı ayırt ettirmez. Sözler kısa ve yeterli.
- **Referansla karşılaştırma:** `naif-reference.html` de temayı glifli bir segment olarak çizer (güneş ya da ay, yanında söz). Bilerek farklı olan: referansta seçim alt çizgiyle gösterilir, Naif'te K-8 plakasıyla.

**K-33 — Ayarlar dairedir; dairenin zemini imleçle belirir.** (kullanıcının isteğiyle: "Şems/kamer/system rahat/sık menülerini daire yap" ve "daire butonun üzerine gelince arka planı fade effect ile belirsin")
- **Önce (K-32):** tema ve yoğunluk, sözlü segmented plakalarıydı. Tema 520 px altında yalnız glife iniyordu.
- **Şimdi:**
  - Üst çubuktaki her seçenek 30 px'lik bir dairedir, içinde 14 px glif: ☉ Şems, ☾ Kamer, ▭ Sistem; Rahat ve Sık.
  - Dururken yalnız glif görünür, zemin yoktur. İmleç gelince `fill-plate` zemini dairenin bütününde yavaşça belirir, gidince söner. Bu, ghost butonun ve kontrol plakalarının ton geçişidir (`--nf-motion-hover`, K-30). Yeni bir hareket türü değildir.
  - Seçili daire `fill-accent-plate` zemini ve accent glifi taşır.
  - Sözler her genişlikte tooltip'te ve radionun erişilebilir adındadır.
  - Gruplar arası 16 px, daireler arası 4 px. 320 px'te bile ayarlar işaretin yanına sığar. Dar ekran sinyali (520 px) kalktı.
- **Neden kurala aykırı değil:** `border-radius` 0'dır; tek istisna durum noktası ve radio'dur. Bu daireler de birer native radio'dur, radio'nun kendi biçimini alırlar. Kural metni (CLAUDE.md, spec §2) bunu açıkça söyleyecek biçimde güncellendi.
- **K-8'den sapma:** kontroller dururken plaka olarak hissedilir. Yuvarlak segmented ise ghost buton gibi davranır: plaka imleçle gelir. Bilerek böyle; yalnız `round` biçimine aittir. Kare segmented değişmedi.
- **Kütüphanede:**
  - `NaifSegmented.round` eklendi, geriye uyumlu. `iconOnly` ile birlikte anlamlıdır. İkonu olmayan bölüm sözünü ve kare plakasını korur.
  - İki yeni ikon eklendi, set 200'e çıktı: `density-comfortable` (çerçevede iki yüksek satır) ve `density-compact` (çerçevede dört alçak satır). İkisi `grid` ve `columns` ailesindendir.
- **Forced colors:** her daire 1 px `CanvasText` kenarla çizilir; seçili daire `Highlight` olur.

**K-34 — "Naif" adı da çizilir.** (kullanıcının isteğiyle: "Naif yazısını da Elif gibi yazabilir misin... zarif ince, harf yüksekliği normalde fazla")
- **Önce:** başlıkta elifin yanında ad, Inter 15 px 600 ağırlıkla yazılıyordu (`type-name`). Büyük harf yaklaşık 11 px'ti ve kalın duruyordu; elifin yanında ağırdı.
- **Şimdi:** ad da elif gibi elle çizilmiş bir SVG'dir. Bir yazı tipinden alınmadı. Gömülü Inter yalnız 400, 500 ve 600 ağırlıktadır; ince bir kesim yoktur, yeni font dosyası da eklenmedi.
  - Tek kalınlıkta ince çizgi: 1 birim, yaklaşık 1 px.
  - Büyük harf 10 px, yani bölüm adlarının büyük harfi kadar; adın marka olarak bölümlerin altına düşmemesi için. Küçük harf yüksekliği büyük harfin 0,65'idir, 6,5 px. Inter'in küçük harfi bu boyda 8 px'ten uzundu; asıl "fazla" duran oydu.
  - 9 px de denendi: ad bölüm adlarından küçük kaldı ve sıradüzen ters döndü.
  - Geometrik harfler: düz birleşimli N, yuvarlak gövdeli tek katlı a, üstte sağa dönen f.
  - i'nin noktası Naif'in noktasıdır: çizgiden bir buçuk kat geniş, tam yuvarlak.
  - Harf araları optiktir: düz–düz 2,8 birim, yuvarlak–düz 2,2 birim.
  - Ad, elifle aynı taban çizgisine oturur, sanki aynı satırda yazılmışlar gibi. Elif 20 px yükselir, ad onun dibinde durur. Aralarında 8 px var.
- **Renk ve erişilebilirlik:** `currentColor`; tema ve forced colors yazının rengini taşır. Elif `aria-hidden`'dır; adın SVG'si `role="img"` ve `aria-label="Naif"` taşır, bağlantının adı odur. Native `title` yok.
- **Değişmeyen:** favicon ve `naif-logo.svg` yalnız eliftir. Ana sayfanın büyük "Naif" başlığı bir başlıktır, işaret değildir; Inter'de kalır.

**K-35 — Public yüzey yazılıdır; 1.0'dan sonra yalnız majör sürüm onu daraltır.** (1.0 yolunun ilk adımı: yüzeyi tanımla, dondur, sürüm politikasını yaz)
- **Kayıt:** `api/naif.api.md`, yayınlanan `.d.ts` dosyalarından `scripts/api-report.mjs` ile yazılır, elle düzenlenmez.
  - Tutulanlar: her dışa açık bildirim; bileşen ve yönergenin seçicisi, girdileri (takma adıyla, zorunlu olanlar işaretli), çıktıları ve yuvaları. Her biri ayrı satırdadır; böylece bir ekleme yalnız ekleme olarak görünür.
  - Dışarıda kalanlar: yorumlar, içe aktarmalar, private ve protected üyeler, `@internal` işaretli üyeler, fabrika işaretleri, `ɵ` adları; ikon çizimlerinin ve stil metinlerinin içeriği (ad API'dir, çizim değildir).
  - `npm run check:package` paketle kaydı karşılaştırır, fark varsa düşer ve farkın türünü söyler: yalnız ekleme (minör) ya da kaldırma/değiştirme (1.0'dan sonra majör). Bilerek yapılan değişiklikte `npm run api:update`, kayıt değişiklikle birlikte commit edilir, CHANGELOG'a yazılır.
- **Public olan:** belgelenen yüzeydir. Belge sayılanlar: kararlar, CHANGELOG'daki "Added" satırları, vitrinin künyesi ve bileşenin kendi doc yorumu.
  - TypeScript: girişlerin dışa açtığı adlar; `ɵ` adları, protected üyeler ve `@internal` üyeler hariç.
  - Şablon: seçiciler, bağlanan adlarıyla girdiler ve çıktılar, yuvalar.
  - Stil: `--nf-*` token'ları, `data-theme`, `data-naif-density` ve doc yorumunda adı geçen altı bileşen özelliği: `--naif-icon-size`, `--naif-glyph-edge`, `--naif-glyph-ink`, `--naif-state-inset`, `--naif-toasts-bottom`, `--naif-tree-pad`.
  - Saklanan anahtarlar (`naif-theme`, `naif-density`) ve `NAIF_BOOT_SCRIPT` ile CSP özeti.
  - Public olmayan: bileşenin işaretlemesi ve `naif-*` sınıfları, öbür `--naif-*` özellikleri, varsayılan İngilizce sözler.
- **Daraltma (0.6.0'da, 1.0'dan önce):** `export *` ile her model dosyası olduğu gibi dışarı çıkıyordu; belgede hiç geçmeyen 30 işlev, 2 sabit ve 2 tür de public'ti ve 1.0'da donacaktı.
  - Grafik: kararlarda ve CHANGELOG'da adı geçen saf işlevler kalır (`naifChartSample`, `naifChartCut`, `naifChartNice`, `naifChartAxis`, `naifChartUnitText`, `naifChartStaleFrom`, `naifChartNewest`). Geometri (yol, ölçek, tik, etiket yeri, parçalar) grafiklerin kendisinindir.
  - Datagrid: `naifDatagridSort` ve `naifCapacity` kalır; değer okuma, karşılaştırma, sıra koruma ve bölütleme içeridedir.
  - Ağaç: K-19'un beş saf işlevi kalır (`naifTreeIndex`, `naifTreeRows`, `naifTreeGuides`, `naifTreeWindow`, `naifTreePath`); sorgu, ağırlık ve bekleme satırının kimliği içeridedir.
  - Ledger: `naifLedgerDays` ve `naifDuration` kalır. Overlay: `naifPlace` ve `NaifLayer` kalır, `naifPosition` içeridedir. Kabuk: `NaifShellTier` türü kalır, onu hesaplayan işlev içeridedir.
  - Model dosyalarını dışa açan girişler artık açık bir liste kullanır; public'e bir ad eklemek bilinçli bir satırdır.
- **Girişler arası paylaşılan:** `naifBreakable` (sayfa başlığı ve stat şeridi) ve boş değer sınaması (datagrid ve durum karşılaştırması) `core`'a `ɵ` adıyla taşındı. Stat şeridi artık sayfa başlığına bağımlı değil.
  - İstisna: `naifDatagridStateText` ızgaranın sözlerine bağlıdır; `core`'a taşınamaz. `datagrid` girişinden `ɵnaifDatagridStateText` adıyla açılır; onu kullanan ledger zaten datagrid'e bağımlıdır.
- **`@internal`:** bir bileşenin başka bir bileşenle el sıkışması için public kalan üyeler (kabuğun bölge kaydı, toast yığınının bağlanması, menünün `hovered`'ı, sekmelerin panel kaydı, alan denetiminin `kind`'ı …) doc yorumunda `@internal` taşır. Kayıt onları yazmaz; herhangi bir sürümde değişebilirler. Angular'ın kendi iç üyeleri de böyledir. `stripInternal` kullanılmadı: girişler birbirinin derlenmiş bildirimlerine karşı derlenir, iç üye bildirimden silinirse komşu giriş derlenmez.
- **API gözden geçirmesinde düzeltilenler:**
  - İkon alan bütün girdiler `NaifIconKey` türündedir (`NaifIconName | (string & {})`): yerleşik adlar otomatik tamamlanır, kayıtlı her ad geçerlidir. Açık `InputSignal<…>` notu, `.d.ts`'te 200 adlık bir birleşim yerine türün adını tutar.
  - Breadcrumb, sekmeler ve stat şeridinin erişilebilir adı `aria-label` adıyla bağlanır (önce `ariaLabel`). Breadcrumb ve sekmelerde ana öğede bu öznitelik bırakılmaz; adı `nav` / `tablist` taşır.
- **Bilerek bırakılanlar:** datagrid, ledger ve durum karşılaştırmasındaki `label` / `labelledby` çifti kendi aralarında tutarlıdır. `NaifStateHeadingLevel` 1–6'dır, `NaifHeadingLevel` 2–6'dır: durum bileşeni sayfanın tek başlığı olabilir, sheet olamaz. `NAIF_LAYER_STYLES` ve `NAIF_TOOLTIP_STYLES` künyede belgelidir.
- **Sürüm politikası:** paket README'sinin "Versioning" bölümünde. Yama: API'yi koruyan düzeltme. Minör: her ekleme, token değeri ayarı, varsayılan sözün iyileşmesi, yanına eklenen yeni Angular majörü, `@deprecated` işareti. Majör: kaldırma, yeniden adlandırma, derlenen kodu kıran tür değişikliği, bırakılan Angular majörü, açılış betiği ya da anahtarlar. `@deprecated` bir ad en erken bir sonraki majörde gider.

**K-36 — Vitrin sunucuda çizilir; her bölüm hydration ile denetlenir.** (1.0 yolunun ikinci adımı: SSR denetimi)
- **Soru:** kütüphane sunucuda çizilebiliyor mu, tarayıcıda uyuşmazlık olmadan devralınıyor mu (hydration)? Pencere ölçen, `localStorage` okuyan ya da DOM'u elle kuran bir bileşen sunucuda kırılır ya da tarayıcıda çift çizilir.
- **Yol:** vitrin her bileşeni her durumda çizdiği için deneme alanı odur. Ayrı bir test uygulaması yazılmadı.
  - `main.server.ts`, `app.config.server.ts`, `app.routes.server.ts`: her bölüm derlemede önceden çizilir (`outputMode: 'static'`, `RenderMode.Prerender`). İstemci `provideClientHydration(withEventReplay())` ile devralır.
  - `npm start` de sunucuda çizer. `npm run verify` her sayfada Angular'ın geliştirme günlüğünü okur ("hydrated N component(s) … K skipped"). Satır yoksa, atlanan bileşen varsa ya da bir NG0 uyarısı düşerse doğrulama başarısız olur. NG0751 hariçtir: dev sunucusunun HMR notudur.
  - Üretim derlemesinde (Pages) uyuşmazlık bir konsol hatasıdır; verify onu zaten sayar.
- **Sonuç:** 12 bölüm, iki tema: kütüphanede hiçbir değişiklik gerekmedi. 0 bileşen atlandı, uyarı yok, ikonlar tek çizilir, yinelenen id yok. Pages benzeri statik sunucuda üretim derlemesi de temiz: bilinmeyen adres CSR kabuğuna düşer, sonda eğik çizgili adres açılır.
- **Pages:** bölümler artık klasör başına önceden çizilmiş sayfalardır; betik çalışmadan okunur. `404.html` uygulamanın boş kabuğudur (`index.csr.html`); önceden çizilmiş bir sayfa değil, çünkü o sayfanın çizimi başka bir rotaya hydrate edilmeye çalışılırdı.
- **Tema:** önceden çizilen sayfada `data-theme` yoktur; kullanıcının seçimini çizimden önce açılış betiği uygular. Sunucu sistem temasını bilemez: tema ve yoğunluk seçicisi sunucuda varsayılanı gösterir, tarayıcıda ilk değişiklik algılamada düzelir. Bu bir uyuşmazlık değildir, bağlama değeridir.
- **Bağımlılık:** `@angular/platform-server` ve `@angular/ssr` geliştirme bağımlılığıdır; ikisi de Angular'ın kendi paketidir, kütüphanenin bağımlılığı değildir. Eş sürüm için Angular çerçeve paketleri 22.3.0'dan 22.3.2'ye yükseltildi.

**K-37 — Doğrulama Firefox'ta da koşar.** (1.0 yolunun üçüncü adımı)
- **Yol:** `scripts/browsers.mjs` iki tarayıcıyı bağımlılıksız sürer, ikisi de Node'un kendi WebSocket'iyle: Chrome DevTools protokolüyle, Firefox WebDriver BiDi ile. `verify.mjs` iki tarayıcıda aynı denetimleri koşar: axe iki temada, 320 px yeniden akış, sağdan sola, hydration ve konsol. `BROWSERS=chrome` ya da `firefox` ile tek tarayıcı seçilir.
  - Firefox her koşuda yeni bir örnek ve taze bir profille açılır (`--new-instance`); kullanıcının açık Firefox'una dokunulmaz.
  - Snap Firefox kendi `/tmp`'sini görür; profili onun okuyabildiği `~/snap/firefox/common` altına açılır.
  - Sürücüler tam sayfa ve pencere ekran görüntüsü de alır; adım 6'daki görsel regresyon bunu kullanır.
- **Sonuç (Firefox 161):** 12 sayfada axe, hydration ve sağdan sola temiz. Tek bulgu: `/kabuk`'ta 320 px'te sayfa 327 px'e taşıyordu.
  - Neden: stat'ın "as of 11:46" etiketi `nowrap`'tır ve değerle arasında boşluk yoktur. Chrome halkanın (inline-block) önünden kendiliğinden kırar; Firefox kırmaz.
  - Düzeltme: etiketten önce `<wbr>`. İki tarayıcı aynı yerde kırar, etiket alt satıra Chrome'daki gibi 8 px içeriden iner. Chrome'da görünüş değişmedi.
- **Bilinmeyen:** Safari (WebKit) bu makinede yok; kullanıcının denemesine kalır.

**K-38 — Sihirbaz: adım adım yapılan iş, çoğu zaman geniş pencerenin kendisi.** (1.0'dan önceki eksiklerden: bir altyapı konsolunda nesne oluşturmak, bir host'u kümeye katmak, bir ağı kurmak çok adımlı bir formdur. Spec §17 pencerenin 880 px genişliğini sihirbaza ayırmıştı, sihirbazın kendisi yoktu.)
- **Yapı:** `@akcelik/naif/wizard` girişi: `naif-wizard`, `naif-wizard-step` ve `[naifWizardSummary]`.
  - Sihirbaz pencerenin gövdesine yazılır (`size="l"`). Başlık ve × pencerenindir; sihirbazın ayrı bir başlığı yoktur.
  - Girdiler: `current` (model), `finishLabel` (zorunlu), `submitting`, `note`, `headingLevel`. Çıktı: `finished`. Adımın girdileri: `label` (zorunlu), `description`, `canAdvance`, `blockedReason`.
- **Liste:** adımlar başta durur, 200 px genişlikte, `nav` + `ol` olarak.
  - Açık adım `aria-current="step"` taşır, 500 ağırlıkla yazılır ve başında sekmedeki gibi accent'in 2 px işareti vardır. İşaret bir öğeyle çizilir; zorla renk kipinde Highlight olur.
  - Geçilen adım onay işaretini taşır, ekran okuyucuya "General, done" der. İşaret nötrdür: tamamlanmış adım bir durum değildir, renk almaz.
  - Numara mono yazılır, ekran okuyucudan gizlidir; liste konumu zaten söylenir.
  - Ulaşılmış adım bir butondur: hover tonu alır, odakta içe dönük hâle gösterir. İlerideki adım düz yazıdır: bir eylem değildir, o yüzden pasiflik gerekçesi de taşımaz.
  - "Ulaşılmış": o ana kadar durulmuş en uzak adım ve öncesi; şartı, öncesindeki her adımın hazır olması. Bir adım hazırlığını yitirirse ötesi listeden kapanır.
  - 560 px'ten dar sihirbazda liste çekilir. Sayaç ("Step 2 of 4", LABEL) her genişlikte bölmenin üstündedir.
  - Yatay adım çubuğu seçilmedi: 880 px'lik pencerede dikey liste adımın kısa satırını da taşır, dört adımı aşınca sıkışmaz.
- **Bölme:** sayaç, adımın adı (16/600 başlık; düzeyi `headingLevel`, pencerede 3), kısa satırı ve adımın içeriği.
  - Her adımın içeriği sihirbazla birlikte bir kez kurulur; açık olmayan adım `hidden` ile saklanır. Geri dönen yazdığını bulur.
  - UIStruct'taki ders: adımın içeriği `@if` ile çizilince sonradan açılan adım boş geliyordu.
  - Uygulanmayan adım `@if` ile bütünüyle çıkarılır; sayaç ve liste kendini düzeltir.
- **Footer:** pencerenin bandıdır (`naif-dialog-footer`) ve gövde kayarken gövdenin dibinde durur.
  - Sıra: Cancel (yalnız pencerede; pencereyi `cancel` nedeniyle kapatır), Back (ilk adımdan sonra), Next.
  - Son adımda Next eylemin adını alır (`finishLabel`: "Create VM"). "Finish" ya da "OK" yazılmaz; §17'deki onay kuralıdır. Next ile eylem aynı öğedir.
- **Hazır olmayan adım:** Next `aria-disabled` olur; gerekçe Naif tooltip'indedir (`blockedReason`, yoksa "Complete General first").
  - Eylem her adımı bekler; gerekçesi bekleyen ilk adımın adını söyler.
  - Bu §17'nin "ad tutana kadar buton pasif kalır ve nedenini söyler" kuralının aynısıdır.
- **Gönderme:** eylem `finished` yayar; sayfa beklerken `submitting` bağlar.
  - Gönderim sırasında eylem butonu belirsiz çizgisini yürütür, Back "Submitting" gerekçesiyle bekler, liste düz yazıya döner.
  - Bitince sayfa pencereyi `close('action')` ile kapatır; sonuç bir toast'tur (kullanıcının başlattığı iş).
  - Cancel, × ve Esc gönderim sırasında da kapatır; iş sürüyorsa sonucu yine toast olur.
- **Odak:** Next, Back ya da liste ile geçişte odak yeni adımın başlığına gider (`tabindex="-1"`).
  - Başlıkta hâle yoktur: denetim değil, bir varış yeridir. Ekran okuyucu nerede olduğunu duyar, Tab adımın içine girer.
  - Sayfanın verdiği `current` odağı taşımaz.
  - Pencere açılışta ilk adımın ilk alanına odaklanır (§17).
- **Özet:** `[naifWizardSummary]` öğesi bölmenin yanında, 220 px genişlikte, words'teki "Summary" LABEL'ının altında durur. 780 px'ten darda bölmenin altına iner. İki durumda da ayırıcı `line-divider`'dır.
- **Sayfada:** pencerenin dışında sihirbaz kendi çerçeveli kâğıdıdır (`line-frame`, `surface-sheet`). Cancel taşımaz: sayfadan sayfanın kendi yollarıyla çıkılır.
- **Pencere footer'ı:**
  - Stilleri `naif-dialog-footer`'ın kendisine taşındı; pencerenin dışında da aynı banttır.
  - 400 px'ten dar footer'da not kendi satırına iner. Sığmayan butonlar alt satıra geçer, sağda kalır.
  - Boş not artık çizilmez.
- **Sözler:** `NaifText`'e `steps`, `stepOf`, `stepDone`, `incomplete`, `back`, `next` ve `submitting` eklendi (yalnız ekleme: minör).
- **Bilerek dışarıda bırakılanlar:** atlanmış adım işareti (`skipped`), sihirbazın kendi başlığı, sayfada Cancel, yatay adım çubuğu ve ayrı bir adım göstergesi bileşeni. Gerekirse her biri ekleme olarak gelir.

**K-39 — Her push'ta iki tarayıcı ve görsel karşılaştırma.** (1.0 yolunun altıncı adımı: doğrulama CI'da, görsel gerileme makinede)
- **Soru:** `npm run verify` yalnız yerelde koşuyordu. Görsel bir gerilemeyi ancak göz yakalıyordu: bir token, bir çizgi ya da bir yuvarlama bir bölümü bozsa, o bölüme bakılana kadar fark edilmezdi.
- **CI (`ci.yml`), üç iş:**
  - `check`: gates, lint, test, `check:package` ve vitrin derlemesi (değişmedi).
  - `browsers`: vitrin `ng serve` ile sunucuda çizilir; `npm run verify` runner'daki Chrome ve Firefox'ta koşar (K-36, K-37).
  - axe-core bağımlılık olmadı (K-1). Sürümü (4.14.0) ve npm'deki tarball'ın sha512 bütünlük özeti iş akışına yazılıdır; indirilen dosya tutmazsa iş düşer.
  - `visual`: bu commit'in vitrinini push'tan önceki commit'inkiyle, pull request'te tabanınkiyle karşılaştırır. Taban yoksa (yeni dal, zorla push ile yeniden yazılmış geçmiş) karşılaştırma atlanır, iş özeti bunu söyler.
- **Depoda resim yok:** kayıtlı bir resim tek bir makinenin fontlarının ve tek bir tarayıcı sürümünün resmidir. Chrome güncellenince bütün resimler "değişirdi". Taban her koşuda aynı makinede yeniden derlenir, ayrı bir git worktree'sinde. `package-lock.json` aynıysa `node_modules` paylaşılır, değilse tabanın kendi paketleri kurulur.
- **Ne karşılaştırılır (`npm run visual`, `scripts/visual.mjs`):**
  - İki üretim derlemesi tarayıcının kendi çizdiği hâliyle sunulur: her adres `index.csr.html`'dir. Karşılaştırılan sunucunun çizimi değil, kütüphanenin çizimidir. Hydration'ı `browsers` işi denetler.
  - 12 sayfa, üç değişke (açık, koyu, açık ve sık), 1280 px, Chrome. `BROWSERS=chrome,firefox` Firefox'u da koşar.
  - Sayfa tam boy çekilir ve birimlere kesilir: üst çubuk, sayfanın kendi parçaları, her bölümde etiket, başlık, giriş, hâşiye, her şekil ("Şekil A") ve künye, ketebe. Birim adıyla eşlenir: üste eklenen bir şekil alttakini farklı göstermez.
  - Kıyas pikselin kendisidir. Değişen, boyutu değişen ya da kaybolan birim düşürür; yeni birim listelenir.
- **Kararlılık:** her biri bir koşuda yakalanan bir oynamanın karşılığıdır.
  - Saat tek bir anda durur (2026-12-03 11:46 UTC), saat dilimi UTC'dir, `Math.random` tohumludur, hareket azaltılmıştır.
  - Sayfa durduğunda çekilir: 5 s'den kısa bekleyen zamanlayıcı kalmamış ve 800 ms hiçbir şey değişmemiş olmalı. Yalnız "800 ms sessiz" yetmedi: datagrid'in 2,6 s süren yükleme örneği kimi koşuda yüklenirken çekildi.
  - Her birim, yukarıdan aşağı, tam piksele indirilir: eksik kesri kadar `margin` alır, düzenin içinde. Üste eklenen kesirli yükseklikte bir bölüm alttakilerin hepsini başka bir alt piksele kaydırıyordu; etiketin çizgisi bir satır iniyordu. `position: relative` ile kaydırmak yetmedi: Chrome kaydırılan öğeyi ayrı katman olarak çizer ve bir kez daha yuvarlar.
  - Metin gri antialiasing ile çizilir (`--disable-lcd-text`); renkler sRGB'dir. Chrome LCD (renkli) ya da gri antialiasing'i sayfayı nasıl katmanladığına göre seçer: sihirbaz bölümü eklenince sayfanın aşağısındaki toast butonlarının yazısı renkliden griye döndü.
  - Rasterleştirme gürültüsü: en çok 8 piksel, kanal başına en çok 8 düzey fark "aynı" sayılır. Aynı SVG çizgisi 2500 px aşağıda, Skia'nın float hesabıyla, bir iki pikselde 2–3 düzey başka örtülür. Bir token değişikliği binlerce pikseli, kayan bir çizgi ya da başka çizilen bir harf 8 düzeyden çoğunu değiştirir.
- **İstenen fark:** taban ile HEAD arasındaki herhangi bir commit'in mesajında, satır başında bir `Visual-change:` satırıyla söylenir ("Visual-change: the wizard is in the index of Katmanlar"). O zaman koşu geçer ve yine raporlar. Satır mesajın herhangi bir paragrafında olabilir: git trailer'ı yalnız son paragrafta arar, ve 0.7.0'ın üç commit'inde satır `Co-Authored-By:`'dan boş bir satırla ayrıldığı için görülmedi, main'in CI'ı istenen farklarla düştü. Okuyucu artık mesajın tamamına bakar.
- **Rapor:** `visual-artifacts/index.html` her farkı taban, head ve fark resmiyle gösterir (kırmızı: değişen piksel, turuncu: boyut farkı). CI'da artifact olarak yüklenir; özet iş özetine yazılır. Çıkış kodu: 0 aynı ya da onaylı, 1 onaysız fark, 2 koşamadı.
- **Sonuç:** 12 sayfa × 3 değişke = 975 birim. Sihirbaz commit'i tabanına karşı Chrome'da yalnız istenen farkları verdi: Katmanlar'ın fihristi ve sihirbazın 8 yeni birimi, Durum'un bileşen sayacı ve katalog tablosu. Kalan 966 birim piksel piksel aynı. Firefox'ta aynı kod iki ayrı derlemede 975 / 975 aynı, gürültüsüz.
- **Bilinmeyen:** runner'ın Chrome ve Firefox sürümleri ilk push'ta görülecek. Görsel karşılaştırma CI'da yalnız Chrome'da koşar; Firefox'unki yereldir.
- **Ek (4 Aralık, K-41 ile):** vitrinin çubuğu 2 px uzayınca altındaki her şey 2 px indi ve ikon, grafik ve datagrid şekillerinde 6 ile 500 piksel arası, 62 düzeye varan farklar çıktı. Chrome bir SVG yolunu sayfanın başka bir yüksekliğinde biraz başka yumuşatıyor; tam bir piksel aşağıda da, 256 ya da 1024 aşağıda da. Aynı yükseklikte iki çizim birebir aynı.
  - Bu yüzden iki çizim artık her bloğu aynı yükseklikte çizer. Bloklar makalenin çocuklarıdır (her bölüm, fihrist) ve ketebe. Önce taban çizilir, sonra head; her blok ikisinin alçak olanına indirilir (bölüm `padding-top` ile, öteki `margin-top` ile), yukarı çıkarılmaz.
  - Head'de içerik uzadıysa taban yeniden açılıp indirilir. Değişmeyen bir sayfa yine iki kez açılır.
  - Sonuç: çubuk 2 px uzunken 975 birimden yalnız çubuklar farklı kaldı. Bir bölümün içinde bir şekil uzarsa aynı bölümdeki alttaki şekillerde gürültü kalabilir; o bölüm zaten değişmiştir.

**K-40 — 1.0 belgeleri: tarayıcı tabanı, kullanıcının accent'i, katı CSP.** (1.0 yolunun yedinci adımı: yazılı olmayanı yaz, yazmadan önce dene)
- **Tarayıcı tabanı: Chrome ve Edge 120, Firefox 121, Safari 16.4.**
  - Taban, kütüphanenin vazgeçemediği en yeni özelliktir: kapsayıcı sorguları (Chrome 105, Firefox 110, Safari 16), `:has()` (Firefox 121), `:dir()` (Chrome 120, Safari 16.4), `inert`, `<dialog>` ve mantıksal özellikler. Bir seçiciyi tanımayan tarayıcı kuralın bütününü atar; yarım destek yoktur.
  - Sonradan gelenler yalnız varsa kullanılır: `light-dark()` iki temanın yedeğiyle, popover özellik algılamasıyla (toast'ları açık bir pencerenin üstünde tutar).
  - JS'te tabanı yükselten bir API yok: `Object.groupBy`, `Set` yöntemleri ve Iterator yardımcıları kullanılmıyor. Datagrid'deki `groupBy` bir girdidir. `checkVisibility` algılanarak kullanılır.
  - Safari makinede denetlenmez; onun için taban bir çizim sözüdür, denetim değil.
- **Tema sözleşmesi: kullanıcının rengi accent'tir.**
  - Accent ailesinin yedi anlamsal token'ı mavi ölçeğin sekiz adımından türer: `accent`, `accent-hover`, `surface-selected`, `line-selected` ve üç `fill-accent-plate`. Odak hâlesi de bunlardan gelir. Ölçek kökte verilince iki tema da, `light-dark()`'sız tarayıcının yedeği de onu izler.
  - Yedi token'ı tek tek vermek iki tema ve yedekle 21 değer olurdu; ölçek 8 değerdir. Yeni bir ad eklenmedi: ölçek zaten public'tir (K-35).
  - Denendi: mor bir ölçekle birincil butonun yazısı ve plakası iki temada beklenen değeri aldı. Aynı ölçek bir bölgeye verildiğinde etkisiz kaldı, çünkü anlamsal token'lar kökte hesaplanır. README bunu söyler.
  - Kontrast Naif'in kendi değerleri için denetlenir. Kendi ölçeğini veren için README accent'in 4.5:1 tutması gereken çiftleri sayar. Durum renkleri ve griler de verilebilir; anlamları ve kontrast tablosu Naif'in değerleri içindir.
- **Katı CSP.**
  - Kaynak tarandı: kütüphanede `eval`, `innerHTML`, `setAttribute('style')`, `cssText` ve çalışma anında yaratılan stil sayfası yok. Stil yazımı CSSOM ile (14 yer) ya da Angular bağlamalarıyla yapılır; ikon SVG'yi öğe öğe kurar.
  - Deneme: üretim derlemesi şu politikayla sunuldu: `script-src` ve `style-src` nonce ile, Trusted Types zorunlu (`trusted-types angular angular#bundler`). Uygulamanın kendi satır içi etiketleri nonce aldı. Her sayfada `securitypolicyviolation` olayları sayıldı.
  - Denemenin duyarlığı sınandı: stil nonce'u politikadan çıkınca Chrome da Firefox da ihlalleri saydı.
  - Tarayıcıda çizilen 12 sayfa Chrome'da ve Firefox'ta 0 ihlal verdi.
  - Sunucuda çizilen 12 sayfa 1 379 ihlal verdi, hepsi `style-src-attr`. Dinamik stil bağlamaları sunucunun HTML'inde öznitelik olur: ikon boyu, meter dolgusu ve çentiği, ağaç satırının yeri, stat genişliği, tablo genişliği. Hydration'da Angular hepsini CSSOM ile yeniden yazar (statik olanlar dahil); kayıp yalnız hydration'a kadardır. `style-src-attr 'unsafe-inline'` ile 0 ihlal.
  - Karar: kütüphane öznitelikten kaçınacak biçimde değiştirilmedi. Dinamik bir değer için tek başka yol nonce'lu, üretilmiş bir stil sayfası olurdu; Angular'ın kendisi de bunu yapmaz. README sunucu çizimi için `style-src-attr 'unsafe-inline'` önerir; betikler katı kalır.
- **Yükseltme:** 0.6'dan 1.0'a değişecek bir şey yok; 1.0 ekler. 0.6'dan önceki sürümler için 0.6.0 girdisi kaldırılan her adı ve yerine geleni sayar. Angular: yeni majör bir minörde yanına eklenir, eski majör ancak Naif majöründe bırakılır (K-35).
- **Küçük düzeltme:** sihirbazın sayacı `words.lang` ile değil, öbür bileşenler gibi `LOCALE_ID` ile biçimlenir. Sözlerin dili ile sayıların yerel ayarı ayrı şeylerdir.

**K-41 — Vitrinde arama.** (kullanıcının sorusu: "showcase'de bileşen arama imkânım yok mu?")
- **Soru:** bir bileşene ancak bölümünü bilerek varılıyordu: üst çubuktaki bölümler, her bölümün fihristi ve Yol'daki katalog. "NaifCombobox hangi bölümde?" sorusunun cevabı sayfa sayfa gezmekti.
- **Yer:** üst çubuğun ilk satırında, okurun araçları arasında, ayarlardan önce. Glifiyle bir sözcüktür ("⌕ Ara"); hayalet butondur, yani ne bir yer (nokta + sözcük) ne bir ayardır (glif dairesi) (K-32, K-33). Küçük boydadır (28 px), çubuğun yüksekliği değişmez. Dar çubukta yalnız glif görünür, adı "Ara" kalır. `/` ya da Ctrl+K her yerden açar; bir metin alanındayken açmaz.
- **Biçim:** geniş bir Naif dialog'u (`m`, `dismissable`: yalnız yol gösterir, yarım bir girdi kaybettirmez). Üstte "Ad, sınıf ya da seçici" alanı, altında yerler bağlantı olarak.
  - Boş sorguda bütün kitabın fihristi görünür: bölümler çubuktaki sırayla, her birinin altında bileşenleri.
  - Sonuçlar alanın altında kendi içinde kayar, dialog yazarken boyunu değiştirmez; ilk denemede alan her tuşta yer değiştiriyordu.
  - Bir combobox seçilmedi: değeri "nereye gidileceği" olan bir select hem garip hem de seçimle sayfa değiştirir. Bağlantılar orta tıkla yeni sekmede de açılır.
- **Neyle bulunur:** bileşenin adı, sınıfları ve seçicileri, başka kütüphanelerin ve Türkçenin ona verdiği adlar (modal, dropdown, stepper; pencere, sihirbaz, ağaç). Sözcükler katalogdadır (`keys`), yeni bir bileşen kendi sözcükleriyle gelir. Sıra: adın kendisi, adın başı, adın bir sözcüğü, adın içi, sonra sözcüğün başı ve içi; eşitlikte kitabın sırası. Büyük-küçük harf ve işaretler sayılmaz ("AĞAÇ", "agac"). Başka bir adla bulunan sonuç o adı yanında gösterir ("Select NaifCombobox").
- **Klavye:** alandan aşağı ok listeye iner, yukarı ok ilk sonuçtan alana döner; alanda Enter ilk sonuca gider. Escape önce alanı temizler, boş alanda dialog'u kapatır (arama alanının kendi davranışı).
- **Varış:** sayfa bölüme kayar, odak bölümün başlığına (çapası bir şekilse şekle) gider; ekran okuyucu ve klavye oradan başlar. Varılan yer bir denetim değildir, hâle taşımaz (K-38'deki adım başlığı gibi).
- **Eşleşme yok:** tek durum bileşeniyle (`no-match`), Türkçe cümle ve "Aramayı temizle".
- **Denendi:** Chrome ve Firefox'ta açma, yazma, oklar, Enter ile varış, eşleşme yok; axe açık dialog'da fihristte, sonuçta ve eşleşme yokta temiz; 320 px'te taşma yok; sağdan sola yansıyor. Gerçek tuşlarla Escape, Ctrl+K ve sayfadaki bir alanda `/` denendi.

**K-42 — Liste: birkaç şeyin kısa dökümü.** (1.0'dan önceki eksiklerden: bir altyapı konsolunda etkin alarmlar, bir denetimin bulguları, bir grubun üyeleri, bir eylemin dokunacağı nesneler kısa bir döküm olarak okunur. Tablo, satırlarını hak etmek için kolonlar ve bir başlık satırı ister; durumu olan kısa bir döküm ikisini de istemez. Bileşen olmayınca her ekran kendi satırını icat ediyordu: vitrindeki "Recent operations" bile kendi ızgarasını yazıyordu.)
- **Yapı:** `@akcelik/naif/list` girişi. Native liste: `ul[naif-list]` ya da `ol[naif-list]`, satır `li[naif-list-item]`.
  - Parçalar: `[naifListLead]` (başta durum, tür ya da saat), başlık (satırın kendi içeriği), `[naifListDetail]` (başlığın altında sessiz satır), `[naifListMeta]` (sonda saat, sayı, boyut), `[naifListAction]` (eylem).
  - Girdiler: satırda `mono` (başlık bir tanımlayıcı), ayrıntıda `mono`, başlık bağlantısında `current`. Çıktı yok: yol native `a` ya da `button`'dır, olayı onundur.
  - Liste `role="list"` taşır: Safari, işaretleri kaldırılan listeyi liste diye okumayı bırakıyor.
- **Tek ızgara:** liste dört kolonlu bir ızgaradır, satırlar onun alt ızgarası (`subgrid`; Chrome 117, Firefox 71, Safari 16 — tarayıcı tabanının içinde).
  - Başlıklar, satırda ne olursa olsun tek hizadan başlar; bilgiler tek hizada biter. Kolonlar içeriğin genişliğindedir, yazılmış bir ölçü yoktur.
  - Başın ardından 12, bilgiden önce 16, eylemden önce 12 px. Boş parça yer tutmaz.
  - Başlık ve ayrıntı sarar; hiçbir şey üç noktayla bitmez, metin seçilebilir kalır.
- **Satır:** datagrid'in satırı. İç boşluk `--nf-grid-cell-y` (11, sıkta 8), yazı `--nf-type-cell` (14, sıkta 13). Yoğunluk sayfadan ya da bölgeden gelir; listenin ayrı bir `dense` girdisi yoktur.
  - 28 px buton satırı uzatmaz: eylem kolonu satırın iç boşluğunu kullanır, datagrid'in eylem hücresi gibi.
  - Ayrıntı 12 `text-tertiary` (mono'da 12.5), bilgi 12.5 `text-tertiary` ve sona yaslı.
- **Çizgi yerden gelir (spec §6):** listenin girdisi değil, durduğu yerdir.
  - Doğrudan bir sheet'te: `line-row`, satırlar kenardan kenara, 16 px içeriden. Üstü band, altı çerçeve kapatır.
  - Kartta: `line-divider`, kartın yazısından başlar, çerçeveye değmez; yalnız satırlar arasında.
  - Pencerede ve sihirbazda: `line-row`, listenin üstünde ve altında da (onay penceresinin nesneleri gibi).
  - Sayfada: `line-rule`, üstte ve altta da.
  - Karttan açılan bir pencere katmandır: pencerenin kuralı sonra gelir, kazanır.
- **Satır hedef (yalnız doğrudan sheet'te):** başlık `a[naifListLink]` ya da `button[naifListLink]` ise satır ağacın satırı gibidir.
  - Hover'da `surface-hover`; gösterilen satır (`current`, `aria-current="true"`) `surface-selected` ve başlık 500.
  - Satırın boş bir yerine basış başlığa gider. Eylemin, bağlantının, alanın ve seçilmekte olan metnin basışı kendinindir. Klavye yalnız başlığa ve eylemlere uğrar.
  - Odak başlıktadır, hâle satırda içe döner (K-14). Zorla renk kipinde hover `CanvasText`, gösterilen `Highlight`, odak 3 px içeride `CanvasText` çizgisidir.
  - Başka yerde (kart, pencere, sayfa) yalnız ad bağlantıdır: accent, 500, alt çizgisiz (property sheet'teki bağlı nesne gibi); gösterilen ad `text-primary`.
  - Satırın tamamı yalnız sheet'te hedeftir; çünkü hover tonunun kenardan kenara bir satırı vardır. Kartta yazıdan başlayan bir satırın zemini metnin kenarına yapışırdı.
  - Başlık butonu form içinde gönderme yapmaz (`type="button"`, verilmişse verilen kalır).
- **Dar:** 400 px'ten dar listede (dialog footer'ının eşiği) bilgi başlığın altına iner, baş iki satırın ortasında durur. 320 px'te taşma yok. (K-70: eylem başlığın satırının sonunda kalır, UIStruct'ınki gibi; önce o da alta iniyordu.)
- **Yön:** bilginin sözleri kendi yönünü alır (`unicode-bidi: plaintext`): sayı ve birimi her dilde soldan sağa okunur, sağdan sola bir dildeki söz kendi yönünde. Yerleşim sayfanın yönündedir. Liste sağdan sola düzende aynalanır.
  - İlk yazılışta `dir="auto"` idi. Güçlü harfi olmayan bir içerik (satır içi ilerleme, K-43) onunla soldan sağa yerleşiyor, çizgi sağdan sola sayfada soldan doluyordu. `plaintext` yalnız metnin yönünü belirler.
  - `plaintext` yalnız düz sözlere uygulanır. Bilgideki bir Naif bileşeni (durum, ilerleme) sayfanın yönünde yerleşir; yoksa İngilizce bir durumun noktası sağdan sola sayfada sözcüğe yapışıyordu (metin soldan sağa, kenar boşluğu sağdan sola).
- **Boş:** boş liste çizilmez. Yerinde durum bileşeni durur (§19); sheet'in bandı yerinde kalır.
- **Bilerek dışarıda bırakılanlar:**
  - Satırın başında renkli şerit (UIStruct'taki `status`): durum baştaki `naif-status` ile, sözüyle söylenir; renk bir şeridin süsü olmaz.
  - `wrap` / üç nokta seçimi: her zaman sarar.
  - `dense`, `dividers`, `flush`: yoğunluk bölgeden, çizgi yerden, kenar yerden gelir.
  - `emptyText`: durum bileşeni.
  - Pasif satır: pasif olan eylemdir, gerekçesini butonun kendisi söyler (`disabledReason`).
  - Onay penceresinin nesne listesi kendi 36 px satırlarıyla kaldı (bilerek farklı): sabit yükseklikte bir özet; liste bileşenine taşınması görsel bir değişiklik olur, gerekirse ayrıca.
- **Vitrin:** Kabuk ve kartlar sayfasında "Liste" bölümü: sheet'te alarmlar, ana ve ayrıntı (dinlenen, hover, gösterilen, odak), kartta ve pencerede, sayfada ve boşken.
- **Denendi:** 11 birim testi. Chrome ve Firefox'ta açık ve koyu, rahat ve sık, 320 px ve sağdan sola ekran görüntüleri; axe ve hydration `npm run verify` ile.

**K-43 — İlerleme: süren bir işin ne kadarının bittiği.** (1.0'dan önceki eksiklerden: bir altyapı konsolunda yükleme, indirme, kopya ve geri yükleme sürerken sayfanın kendisinde gösterilir. Naif'te belirli ilerleme yalnız toast'ın, görev çubuğunun ve meşgul butonun içindeydi; sayfaya konacak bir ilerleme çubuğu yoktu. Meter'ın `progress` girdisi dolguyu accent yapar ama `role="meter"` kalır: ekran okuyucu için bir ölçüdür, süren iş değil.)
- **Yer:** `naif-progress`, `@akcelik/naif/meter` girişinde, meter'ın yanında: ikisi de 2 px çizgiyle çizilen ölçülerdir. Yeni bir giriş noktası açılmadı.
- **Girdiler:** `label` (zorunlu; adı), `value` (0–100, `null` bilinmiyor), `valueText` ("1.2 GB of 4.0 GB"), `note` (altta sessiz satır), `inline`, `surface` (meter'ınki gibi `sheet | ground`).
- **Çizim:** meter'ın başı ve çizgisi.
  - Ad 12.5 `text-tertiary` solda; sağda söz `text-secondary` ve pay 600, % ayrı ve sessiz; çizgiden 7 px yukarıda.
  - 2 px iz: sheet'te `line-divider`, zeminde `line-rule`. Dolgu `accent`, en az 2 px: elde süren işin rengi (toast, görev çubuğu, meşgul buton).
  - Not 12.5 `text-tertiary`, çizginin 7 px altında: süren adım, kalan süre.
- **Pay bilinmiyor:** dolgu yükleme çizgisinin vuruşudur, genişliğin üçte biri, `--nf-motion-loading` ile kayar (spec §19). Azaltılmış harekette tam genişlikte, %40 opaklıkta durur. Yeni bir hareket eklenmedi; üç hareketten biri.
- **Bitince:** çizgi gider, sonucu bir söz söyler (durum, toast). İlerleme yeşile ya da kırmızıya dönmez: renk bir durumdur; iş bitti diye çizgi durum rengi almaz. Toast'taki, görev çubuğundaki ve ledger'daki kural budur. UIStruct'taki `status` girdisi bu yüzden yok.
- **Satırda (`inline`):** 56 px çizgi ve 10 px sonra pay (ledger'ın süren hücresi). Ad gösterilmez, söylenir; not çizilmez.
  - Pay, o dilde yazılmış "100%"ün yerini baştan tutar (görünmez bir eşi aynı hücrede durur). Böylece bir kolonun çizgileri payları ne olursa olsun aynı yerde durur. Yazılmış bir genişlik yoktur.
- **Erişilebilirlik:** `role="progressbar"`, `label` adıdır. Pay `aria-valuenow`, `valueText` onunla birlikte `aria-valuetext` olur ("30%, 1.2 GB of 4.0 GB"). Pay bilinmiyorsa değer öznitelikleri yoktur. Not `aria-describedby` ile tanımlar.
  - İlerlerken hiçbir şey duyurulmaz (spec §18: ilerleme yüzdeleri duyurulmaz). Ekran okuyucu payı oraya geldiğinde duyar.
  - Zorla renk kipinde iz `GrayText`, dolgu `Highlight`.
- **Yön:** sağdan sola sayfada çizgi sağdan dolar, kayış sağdan başlar. Pay `dir="ltr"`, söz kendi yönünde (`dir="auto"`).
- **Sayı:** `LOCALE_ID` ile, en çok bir ondalık (meter'ınki gibi; K-21).
- **Liste düzeltmesi (K-42):** listenin bilgi kolonu `dir="auto"` taşıyordu. Satır içi ilerleme onunla soldan sağa yerleşiyordu. Artık yalnız düz sözler `unicode-bidi: plaintext` alır; bileşenler sayfanın yönünde yerleşir (K-42'deki not).
- **Meter'ın `progress` girdisi** kaldı. Ledger onu `aria-hidden` bir çizgi olarak kullanır, anlamı hücrenin sözleri taşır. Belgesi artık tek başına duran işin `naif-progress` olduğunu söylüyor.
- **Bilerek dışarıda bırakılanlar:** durum rengi (`status`), parçalı çubuk (`segments`) ve işaretler (`markers`). Parçalı ve işaretli çubuklar süren iş değil bir dağılımın ölçüsüdür, meter ailesinin ayrı bir işidir. Görünür ad ya da değer anahtarları (`visibleLabel`, `showValue`) da yok: ad ve pay hep görünür, satırda ad söylenir.
- **Vitrin:** Temel kontroller sayfasında "İlerleme" bölümü, meter'dan sonra: pay belli (en küçük pay dahil), pay bilinmiyor (zeminde ve sheet'te), satırda ve bitince.
- **Denendi:** 11 birim testi. Chrome'da açık ve koyu, rahat ve sık, 320 px ve sağdan sola ekran görüntüleri; axe ve hydration `npm run verify` ile.

**K-44 — Yayın: bir etiket ve güvenilir yayıncı.** (kullanıcının isteği: "yayınla" commit, push, release, GitHub Pages ve npm'in hepsidir; her yayında tarayıcıda bir bağlantı açılmasın.)
- **Akış:** sürüm commit'i (`projects/naif/package.json`, CHANGELOG'da "Unreleased" sürüme ve tarihe döner). Ardından main push edilir; CI ve Pages koşar. Sonra `vX` etiketi tek başına push edilir.
- **`release.yml` (etiketle koşar):**
  - Etiket paketin sürümü değilse durur. CHANGELOG'da o sürümün girdisi yoksa da durur: söylemediği bir değişikliği yayınlamaz.
  - Kapılar, lint, test ve `check:package` yeniden koşar: denetlenmemiş hiçbir şey yayınlanmaz.
  - `npm publish`, `dist/naif`'ten. Ön sürüm (`1.0.0-rc.0`) npm'de `next` etiketine gider, öbürleri `latest`'e.
  - GitHub release'in notları CHANGELOG'daki girdidir (`scripts/release-notes.mjs`, bağımlılıksız). Ön sürüm pre-release olarak işaretlenir.
- **npm kimliği: güvenilir yayıncı (OpenID Connect).** Depoda, makinede ya da GitHub secret'larında token yoktur; npm iş akışını GitHub'ın imzalı kimliğiyle tanır ve sürüme provenance ekler.
  - Bir kerelik, paketin sahibi: `npm trust github @akcelik/naif --file release.yml --repo akcelik/naif --allow-publish`.
  - Neden token değil: web girişinin oturumu kısa sürer, her yayında bir bağlantı açtırır. Uzun ömürlü bir token en çok 90 gün yaşar ve sızarsa paketi başkası yayınlar.
- **Pages** zaten main'e her push'ta yayınlanıyordu (`pages.yml`); release'in ayrı bir adımı değildir.

**K-45 — Kod: yazıldığı gibi okunacak metin.** (1.0'dan önceki eksiklerden: bir altyapı konsolu bir yapılandırma dosyasını, çalıştırılacak bir komutu, bir anahtarı, bir isteğin gövdesini ve bir günlüğün satırlarını gösterir. Naif'te mono metin yalnız tek satırlık değerlerdeydi (read-only, property sheet); çok satırlı bir kutu yalnız hata durumunun içindeydi.)
- **Yer:** `naif-code`, kendi girişinde (`@akcelik/naif/code`). Kopyala butonu `@akcelik/naif/field`'ın `naif-copy`'sidir.
- **Girdiler:** `code` (zorunlu), `label` (şeritteki ad), `language` (şeritteki dil), `copyable` (varsayılan açık), `wrap`, `lineNumbers`, `maxLines`.
  - Ad `title` değil `label`'dır: `title="…"` host'ta yerel tooltip'i de açardı (K-13).
  - `maxLines` satır sayar, piksel değil: yükseklik kodun kendi satır yüksekliğinden (`1lh`) hesaplanır.
- **Çizim:** hata durumunun kod kutusunun büyümüş hâli (§19).
  - Kutu `surface-ground`, dört yanda 1 px `line-frame`. Sheet'te ve pencerede bir basamak içeride okunur.
  - Metin mono 12.5 `text-primary`, iç boşluk 12 16.
  - Adı ya da dili olan kutunun üstünde sheet'inki gibi bir band şerit durur: en az 40 px, altında `line-frame`. Ad 12.5/500 ve kendi harfiyle yazılır, çünkü büyütülmüş bir dosya adı başka bir ad olur (K-16). Dil LABEL'dır (`text-tertiary`, `lang="en"`). Kopyala şeridin sonundadır.
  - Başsız kutuda kopyala kendi kolonunda, köşede durur ve hiçbir sözün üstüne binmez. Ortası ilk satırın ortasındadır; köşeye üstten ve yandan eşit uzaktır.
- **Dilin renkleri yok:** renk durumdur (§4). Kırmızı bir anahtar sözcük hata diye okunur. Sözdizimi boyama da bir bağımlılık isterdi.
- **Satır numaraları** `pre`'nin kendi `::before` çizimidir (`content: attr(data-lines) / ''`). Bir düğüm olmadıkları için seçilmez ve kopyalanmazlar; boş seçenek metni onları ekran okuyucudan saklar. `user-select: none` gerekmedi.
  - İlk yazılışta numaralar boş bir `span`'deydi. Chrome, numaralardan başlayan bir seçimin başına bir satır sonu ekliyordu.
  - Satırlar yana kayarken numaralar yerinde kalır (`position: sticky`).
  - `wrap` ile numara yoktur: kırılan bir satırın ikinci yarısında numara boş kalırdı.
- **Uzun satır:** yana kayar. `wrap` satırı kenarda, gerekirse her yerden kırar (`overflow-wrap: anywhere`): bir anahtar ya da sertifika bölünemez bir sözdür.
- **Odak:** metin bir gruptur (`role="group"`); adı `label`, dil ya da sözlerin "Code"udur. `region` değildir: adsız iki kutu aynı adlı iki yer işareti olurdu.
  - Sığmayan metin klavyeyle kaydırılabilsin diye odak alır. Sığan metin sekme durağı olmaz; tarayıcıda ölçülür, yeniden boyutlanınca yeniden ölçülür. Sunucuda odak alır: ölçülmeden önce güvenli olan budur.
  - Hâle içe döner (K-14) ve gövdenin üstünde bir katmanda çizilir. Kayan öğenin kendisinde, numaraların zemini hâlenin başını örtüyordu. Zorla renk kipinde aynı katmanın saydam çizgisi görünür.
- **Yön:** kod her dilde soldan sağa okunur (kayan alanda `dir="ltr"`; sağdan sola bir kayma alanı geniş bir metni sonundan gösterirdi). Baş ve kopyala sayfanın yönünü izler.
- **Sözler:** `NaifText`'e `code` ("Code") ve `copyCode` ("Copy code") eklendi.
- **Bilerek dışarıda bırakılanlar:** katlanan kod (UIStruct'taki `collapsible`/`collapsed`): bir açılır/kapanır deseni tek yerde kurulur, o da akordeondur. `regionLabel`: ad `label`'dan gelir.
- **Vitrin:** Kabuk ve kartlar sayfasında "Kod" bölümü: adı, dili ve numaralı bir dosya; pencerede başsız bir komut; altı satırdan sonra kayan, odaklı bir günlük ve kenarda kırılan bir anahtar.
- **Denendi:** 12 birim testi. Chrome ve Firefox'ta seçimin kopyası (numarasız), yapışkan numaralar, odak hâlesi; 1280 ve 320 px'te kimin odak aldığı. Açık ve koyu, sağdan sola ekran görüntüleri; axe ve hydration `npm run verify` ile.

**K-46 — Bağlam menüsü: sağ tık, aynı menünün kısayolu.** (UIStruct'ta `[strctContextMenu]` vardı: herhangi bir öğeye sağ tıklayınca imlecin yerinde bir menü. Naif'te sağ tık yalnız ağacın satırındaydı; datagrid'in satır menüsü yalnız ⋯ ile açılıyordu, sayfanın başka bir öğesine menü takılamıyordu.)
- **`[naifContextMenu]`** (`@akcelik/naif/menu`): şablonda yazılmış bir `naif-menu`'yü açar, öteki menüler gibi. UIStruct'taki gibi bir öğe dizisi almaz; öğeler, gerekçeli pasif öğe, tehlikeli öğe ve alt menü menünün kendisinindir.
  - İmleçte sağ tık: menü imlecin yerinde açılır; paspartusunun köşesi imlece değer, menü imlecin altında ve metnin yönünde açılır, ekranın kenarında öbür yana döner (iki eksende de).
  - Klavyede odaktaki öğede Shift+F10 ya da Menu tuşu: menü odaktaki öğenin yanında açılır, odak ilk öğede. Esc odağı geri verir.
  - Açan, sağ tıklanan yerdeki odaklanabilir öğedir (bağlantı, buton), yoksa direktifin öğesi: menü kapanınca odak ona döner.
  - `null` verilirse tarayıcının kendi menüsü kalır.
- **Tarayıcının menüsü şu üç yerde kalır:** seçili metnin üstünde (Kopyala), yazılabilir bir alanda (Yapıştır) ve Shift'le sağ tıkta (bağlantıyı yeni sekmede açmak, öğeyi incelemek). Metin seçilebilir kalır (CLAUDE.md); sağ tık onun kopyasını elinden almaz. Firefox Shift'le sağ tıkta zaten kendi menüsünü açar; Chrome'da da aynı olsun diye. Bu kurallar `core`'da tek yerdedir (`ɵnaifBrowserMenu`, `ɵnaifMenuKey`, `ɵnaifInField`); direktif ve datagrid ikisi de onları sorar.
- **Açık menü kendi içindeki sağ tıkı yutar:** menünün üstünde tarayıcının menüsü açılmaz. Menu tuşundan sonra tarayıcının yine bir `contextmenu` olayı gönderdiği yerde olay odaktaki menü öğesine düşer ve menü onu yutar; bir zamanlayıcıya gerek kalmadı.
- **Sağ tık hiçbir zaman tek yol değildir:** görünmez, dokunmatik ekranda ve klavyede kendiliğinden bulunmaz. Aynı menü görünür bir ⋯ ya da butonla da açılır (ağaçta D-5'in kuralı). Direktifin belgesi bunu söyler.
- **Menü (`NaifMenu.openAt`):** bir noktada açılır. Katman (`NaifLayerOptions.at`) bir öğenin yanına değil bir noktaya yerleşir; sayfa kayınca kapanır, nokta izlenmez.
- **Datagrid:** satıra sağ tıklayınca o satırın ⋯ menüsü imleçte açılır. Açan ⋯ butonudur: `aria-expanded` doğru kalır, kapanınca odak o satırın ⋯'üne döner. Odak alan satırda (`activatable`) Shift+F10 ya da Menu tuşu aynı menüyü ⋯'ün yanında açar, Enter'in ⋯'de yaptığı gibi. Satır menüsü olmayan satırda tarayıcının menüsü kalır.
  - UIStruct'ta bağlam menüsü bir hücrenin içindeki ada takılıyordu. Naif'te satırın kendisi yeter: ayrı bir direktif gerekmez.
- **Ağaç:** sağ tık artık satırın başında değil imleçte açar (klavye satırın yanında açmaya devam eder).
- **Vitrin:** Katmanlar sayfasında menü bölümüne "Şekil D · Sağ tık": sheet'te VM satırları, her satırda ⋯ ve satırın tamamında aynı menü; hâşiyede sağ tık ve tarayıcının menüsü.
- **Denendi:** 4 yerleşim, 8 direktif, 3 datagrid ve 1 ağaç testi. Chrome ve Firefox'ta gerçek bir sağ tıkla (CDP, WebDriver BiDi): menü imleçten 6 px sonra açılıyor, sağdan sola sayfada imlecin solunda; bağlam satırı tıklanan satırın adını taşıyor, odak ilk öğede. Açık ve koyu ekran görüntüleri; axe ve hydration `npm run verify` ile.

**K-47 — Akordeon: katlanan bir başlık, tek başına ya da yığında.** (UIStruct'ta `strct-accordion` bir paneller yığınıydı; `appearance` ile kutulu ya da sade, her panelde durum için bir ray. Naif'te bir şeyi katlayıp açmanın yolu yoktu: ileri ayarlar, eski sürümler, bir isteğin ham hâli ya sayfada hep açık duruyordu ya hiç görünmüyordu.)
- **`@akcelik/naif/accordion`:** `naif-accordion-panel` (katlanan başlık), `naif-accordion` (yığın) ve `[naifAccordionMeta]` (başlığın yanında duran durum ya da buton).
- **Yapı WAI-ARIA akordeonudur:** başlık (`headingLevel`, varsayılan h3; sayfanın düzeyine göre 2 … 6) içinde bir buton; `aria-expanded`, `aria-controls`. Başlığın yanındaki durum ya da buton butonun dışındadır (bir butonun içinde buton olmaz) ve `aria-describedby` ile onu tanımlar. `role="region"` yok: çok sayıda bölge ekran okuyucunun yer işaretlerini doldurur.
- **Kapalı içerik sayfada kalır:** `hidden="until-found"`. Tarayıcıda aranan bir söz onu bulur, `beforematch` paneli açar; içindeki alanlar yazılanı unutmaz. İçerik zaten yansıtılır (Angular onu kapalıyken de kurar), DOM'da tutmanın ek bir bedeli yok.
- **Ok ağacın çevirme okudur:** aynı `chev-r`, 16 px kutuda 12 px, aynı `--nf-motion-twist` (140 ms), açıkken aşağı, sağdan sola sayfada aynalı. Yeni bir hareket değil, üç hareketten biri.
- **Tek başına:** metnin içinde sessiz bir kıvrım. Söz 14/500 `text-secondary`, imleçte `text-primary`; plaka ya da çizgi yok. İçerik sözün hizasından (24 px içeriden), 8 px altta başlar.
- **Yığında:** her panel bir satırdır; satır datagrid'inki (`grid-cell-y`, `type-cell` 500, `text-primary`). Çizgi listeninki gibi yerden gelir (K-42): sayfada `line-rule` üstten ve alttan da kapatır, kartta `line-divider`, sheet'te, pencerede ve sihirbazda `line-row`. Sheet'in doğrudan içinde satırlar kenardan kenara uzanır, 16 px içeriden; başlık satırının tamamı hedeftir: imleçte `surface-hover`, odakta içe dönük hâle (K-14), yüksek kontrastta 1 px çizgi.
- **Kendi çerçevesi yok:** çerçeveli bir yığın gerekiyorsa bir sheet'in içine konur. `appearance` yok; görünüş yerden gelir.
- **Paneller birbirinden bağımsızdır:** "aynı anda tek açık" seçeneği yok. Biri açılınca ötekinin kapanması okuyanın yerini kaydırır ve karşılaştırmayı engeller. `expanded` iki yönlüdür (`model`); isteyen kendi kuralını oradan kurar.
- **UIStruct'tan geçiş:** `appearance` (kutulu/sade) → yer; panelin durum rayı → `[naifAccordionMeta]` içinde `naif-status`; panel meta direktifi → `[naifAccordionMeta]`; `[(expanded)]` aynı; katlanan kod → bir panelin içinde `naif-code` (kod bloğunun kendisi katlanmaz, K-45).
- **Vitrin:** Kabuk ve kartlar sayfasında "§6 · Accordion": Şekil A metnin içinde kıvrımlar (kapalı, imleçte, odakta, içinde kod bloğuyla açık), Şekil B sheet'te bir VM'in sürücüleri (durum ve geri alma butonu başlığın yanında), Şekil C sayfada sürüm notları ve pencerede ileri ayarlar.
- **Denendi:** 9 test (ARIA yapısı, `until-found`, aç/kapa, `beforematch`, iki yönlü bağ, meta butonun dışında, kapalıyken yazılan kalır, başlık düzeyi, yığın). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri; axe ve hydration `npm run verify` ile.

**K-48 — Giriş sayfası: üzerinde başka hiçbir şey olmayan tek ekran.** (UIStruct'ta `strct-login` üç düzen taşıyordu: ortada bir kart, iki panelli bir kart ve pencerenin kenarına uzanan iki panel; yan panelde parıltı, nokta ızgarası ve nabız atan bir ağ çizimi, üstte tonlu bir ortam şeridi. Naif'te bir giriş sayfası yoktu; her uygulama kendi düzenini kuruyordu.)
- **`@akcelik/naif/sign-in`:** `naif-sign-in`. Yuvalar: `[naifSignInBand]` (ortam şeridi), `[naifSignInMeta]` (adın yanında, kurulumun türü), `[naifSignInArt]` (resim), `[naifSignInAbout]` (ürünün bir iki cümlesi); içerik formun sütunudur. Girdiler: `product` (zorunlu), `glyph` (`app`), `tone`, `bandLabel`.
- **Tek düzen:** ürünün yanı zeminde, form sonda kabuğun kâğıdından (`surface-sheet`) bir sütunda, başında `line-frame`. Ortadaki kart düzeni yok: geniş bir pencerenin üçte ikisini boş bırakır ve sayfada başka hiçbir şey yokken kart olmanın bir anlamı yok. `layout` seçeneği de yok.
- **Ölçüler:** formun eni küçük pencereninki (`dialog-w-s`, 440 px): giriş kısa bir formdur; sütun bu ene iki yanda 48 px eklenerek çizilir. Marka büyük glif kutusu (48 px) ve ad 20/600. Ürünün sözleri en fazla orta pencerenin eninde (640 px); içindeki başlık 26/600, metin 14 `text-secondary`.
- **Resim süstür:** `aria-hidden`, renk `text-tertiary`; uygulama onu `currentColor` ile ve 1 px çizgiyle çizer. Kütüphanenin kendi resmi yok: parıltı, gradyan, bulanıklık ve hareket Naif'te yasak (CLAUDE.md), UIStruct'taki çizimin hiçbir parçası geçmedi.
- **Ortam şeridi** en üstte, iki sütunun üzerinde: kurulumun ne olduğu formun ya da markanın parçası değildir ve parola yazılmadan önce okunmalıdır. Zemini `surface-band`, altında `line-frame`, yazı 16/600 ortada. Adlı bir `section`dır (`bandLabel`, yoksa sözcüklerden "Environment"): ekran okuyucu onu bir yer işareti olarak bulur.
  - **Ton iki tanedir:** `neutral` ve `critical`. `critical` tehlikeli butonun soluk plakasıdır (`fill-critical-quiet`), yazı `text-primary` (§15'te ölçülü çift). Bir hatanın en pahalı olduğu kurulum içindir; durum değil, yerin tehlikesidir, tehlikeli butonun kırmızısı gibi. UIStruct'taki `warning`, `success` ve `accent` tonları geçmedi: Naif'te uyarı ve başarı için soluk plaka token'ı yok, accent yalnız etkileşimdir. Hazırlık ya da deneme ortamı nötr şeritte bir `naif-status` ile kendi rengini taşır.
- **Dar ekran (kabı 720 px'ten dar):** tek sütun; şerit, ürünün yanı, form. Yan markasını ve sözlerini korur, resim çekilir. Sıra okunma sırasıdır: DOM'daki sıra ile ekrandaki sıra aynıdır. UIStruct formu öne alıp markayı alta atıyordu; burada resim gittiği için form zaten ekranın üst yarısındadır.
- **Yer işaretleri:** ürünün yanı bir `header`dır (sayfanın en üstünde banner). Formun çevresine `main` uygulamanındır: sayfada zaten bir `main` olabilir, bileşen ikincisini yazmaz.
- **Kabını doldurur,** kabuk gibi: kaba bir yükseklik verilir (`100vh`); iki sütun o yüksekliği doldurur, içerik uzunsa sayfa uzar. Dar düzene geçişi pencere değil kabın eni belirler (kap sorgusu), vitrindeki 360 px'lik pencerede olduğu gibi.
- **Kontroller büyümez:** UIStruct giriş ekranında kontrol yüksekliğini 44 px'e çıkarıyordu. Naif'te bileşen token ezmez; uygulama alanlara ve butonlara `size="l"` (40 px) verir. Tabletten açılan ekran budur; vitrin örneği de öyle yapar.
- **Sözcükler:** `NaifText.environment` ("Environment").
- **UIStruct'tan geçiş:** `layout="full"` → `naif-sign-in`; `center` ve `split` → yok, aynı bileşen; `brandName` → `product`; `brandIcon` → `glyph`; `bandTone` → `tone` (critical → critical, öteki tonlar → neutral + şeritte `naif-status`); `bandLabel` aynı; `strctLoginBand` / `strctLoginBrandMeta` / `strctLoginArt` / `strctLoginAside` → `naifSignInBand` / `naifSignInMeta` / `naifSignInArt` / `naifSignInAbout`; `strctLoginMain` → içerik; `art` (yerleşik çizimler) ve `tagline` → yok; `strctLoginStatus` → yok (kullanılmıyordu).
- **Vitrin:** Kabuk sayfasında "§18 · Sign in": Şekil A geniş bir pencerede üretim şeridiyle tam bir giriş sayfası, Şekil B 360 px'te ikinci adım (kod alanı hatasıyla).
- **Denendi:** 7 test (yan bir `header`, form kendi sütununda, şerit adlı bir `section` ve en üstte, `critical` plakası, resim `aria-hidden`, şeritsiz ve resimsiz sayfa, sözcüklerden ad). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri; axe, 320 px ve hydration `npm run verify` ile.

**K-49 — Vitrin: sürüm, depo ve kurulum.** Vitrinde hangi sürümün yayında olduğu, deponun yeri ve kurulum görünmüyordu.
- Üst çubukta markanın yanında künye: sürüm (sürüm notlarına bağlı) ve GitHub; bir notun mürekkebiyle, ne yer ne ayar. Ketebede sürüm, GitHub, npm ve sürüm notları. Serlevhanın hâşiyesinde sürüm ve bağlantılar; serlevhadan "Kurulum"a bağlantı.
- Ana sayfada serlevhanın ardından "Kurulum": paketi kurmak, temayı stillere eklemek, bileşeni kullanmak ve isteğe bağlı açılış betiği; her adım kopyalanabilir bir `naif-code`. Betik `NAIF_BOOT_SCRIPT`'ten yazılır, README ile hep aynıdır.
- Sürüm kütüphanenin `package.json`'ından derlemede okunur. Bir sürüm commit'i sürümü değiştirdiği için her sayfanın çubuğunu ve ketebesini değiştirir: sürüm commit'i bir `Visual-change: the version in the bar, the ketebe and the title page` satırı taşır.

**K-50 — Formların geri kalanı: UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, birinci parti.) UIStruct'taki `strct-password`, `strct-input-number`, `strct-input-mask`, `strct-input-otp`, `strct-file` ve `strct-range` Naif'e geçti: `naif-password`, `naif-number`, `naif-input-mask`, `naif-input-otp`, `naif-file`, `naif-range`. Girdiler, çıktılar, tuşlar ve hâller UIStruct'takidir; her biri `naif-field`'ın içinde bir input gibi oturur, etiketi, ipucu, hatası ve boyu alandandır. Aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Boy alandan gelir:** UIStruct'taki bileşen başına `size` yok; alanın `size`'ı (s · m · l) hepsine geçer (OTP hücresi, dosya bölgesi, range yüksekliği, butonların boyu).
- **Plakasını kendi çizenler:** OTP, dosya ve range alanın plakasını kullanmaz (`NaifFieldControl.ownsPlate`, alan `naif-field--bare` olur). OTP'de her hücre, dosyada bölge bir plakadır (K-8); range plakasızdır. Alana verilen `data-naif-state` ilk hücreye, bölgeye ya da tutamağa çizilir.
- **Parola:** gözün adı değişmez ("Show password"), `aria-pressed` basılı olduğunu söyler; `hideLabel` API için durur. Güç UIStruct'taki dört parçalı çubuk değil, sözle birlikte plakanın dibinde 2 px'lik bir çizgidir (`--nf-meter`), rengi durumdur. Caps Lock notu kehribar (`status-watch`) ve `role="status"`.
- **Sayı:** − ve + birimden sonra durur, sekme sırasına girmez (spinbutton'ın tuşları zaten oradadır); sınırda söner. Sayı sağa yaslı (§9).
- **OTP:** hücreler alanın etiketiyle adlanmış bir `group`; her hücre "Character 2 of 6". Sistemin doldurduğu ya da yapıştırılan kod hücrelere yayılır. Odak, metin alanı gibi plakanın tonudur, hâle değil (K-8, K-10).
- **Dosya:** kontrol `div role="button"` değil, native `input type="file"`'dır (önce native öğe). Bölge kesik çizgili değil, plakadır; sürüklerken çini mavisinin soluğu. Boyut 1024 tabanında, değer ve birim ayrı (`naifCapacity`).
- **Range:** yuvarlak tutamak değil, anahtarınki gibi 10 px'lik kare (radius 0). Dolgu gradyan olamayacağı için ayrı bir öğedir. Hatada dolgu ve tutamak `status-critical`.
- **Maske:** değer her dilde soldan sağa (`dir="ltr"`). Hazır maskeler Naif'in işine göre: telefon ve TC kimlik yanında MAC ve WWPN.
- **Alan:** kontrol kapalıyken alanın plakası `aria-disabled="true"` taşır (`NaifFieldControl.inactive`); birim ve dosya bölgesinin sözü kapalı bir kontrolün metni olarak okunur (WCAG 1.4.3 muafiyeti, axe da öyle sayar). Sayı alanının satırı (değer, birim, − +) her dilde soldan sağa dizilir (§9).
- **İkonlar:** UIStruct'ta olup Naif'te olmayan iki çizim eklendi, `droplet` ve `hexagon` (`hexagon` glif ağırlığında). UIStruct adları `NAIF_ICON_ALIASES` ile Naif adlarına çözülür (`unlink` → `link-off` dahil 63 ad); `naif-icon name="…"` UIStruct'taki adı da çizer. Önceki sayımdaki `label` bir ikon değildi.
- **Sözcükler:** `NaifText.showPassword`, `capsLock`, `strength`, `increment`, `decrement`, `character`, `dropFiles`, `browse`.
- **Vitrin:** Kontroller sayfasında metin alanının ardından altı bölüm, her biri bütün hâlleriyle (rest, hover, focus, dolu, hata, kapalı) ve künyesiyle.
- **Denendi:** 38 test ve ikon adları için bir test. Açık ve koyu ekran görüntüleri; axe, 320 px, sağdan sola ve hydration `npm run verify` ile.

**K-51 — Seçiciler ve formların kalanı: UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, ikinci parti.) UIStruct'taki `strct-datepicker`, `strct-datetime-picker`, `strct-time-range`, `strct-tree-select`, `strct-cascade-select`, `strct-chips`, `strct-searchbox`, `strct-inline-edit` ve `validation` (durum tipi ve `strct-cell-status`) Naif'e geçti: `naif-datepicker`, `naif-datetime-picker`, `naif-time-range` (`NaifTimeRangePicker`), `naif-tree-select`, `naif-cascade-select`, `naif-chips`, `naif-searchbox`, `naif-inline-edit`, `NaifValidationState` ve `naif-cell-status`. Girdiler, çıktılar, tuşlar ve hâller UIStruct'takidir; değer tutanlar `naif-field`'ın içinde bir input gibi oturur (`NaifFieldControl`, `ControlValueAccessor`), etiketi, ipucu, hatası ve boyu alandandır. Aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Boy alandan gelir:** K-50'deki gibi bileşen başına `size` yok. Zaman aralığı bir alan değil, araç çubuğunun butonudur; onun `size`'ı (s · m) kalır.
- **Paneller katmandır:** takvim, zaman aralığı, ağaç ve kademeli seçimin sütunları `naif-combobox` gibi `@akcelik/naif/overlay`'in katmanlarıdır: kenarsız sheet ve paspartu (K-9), dışarı basınca ve sayfa kayınca kapanır, Esc odağı geri verir ve olayı orada durdurur (çevredeki dialog açık kalır). `inline` paneli yerinde açık çizer; belge ve test içindir. Açık kontrolün plakası odağın tonunu alır, chevron yukarı döner.
- **Tarih:** değer ISO tarihidir (`yyyy-mm-dd`); plaka onu `Intl` ile uygulamanın dilinde yazar ("Dec 8, 2026"). Ay ve gün adlarının ve haftanın ilk gününün varsayılanı UIStruct'taki İngilizce listeler ve pazar değil, `Intl` ve yerel ayardır (`weekStart` `null`); verilen ad listesi yine geçerlidir. Takvim modal olmayan, ayıyla adlanan bir `dialog` içinde ARIA `grid`'idir; gün bir `gridcell` butonudur. Seçili gün dolu accent değil, soluk çini mavisi plaka ve accent yazıdır (K-8); bugün halka değil, 600 ağırlık ve altında 2 px'lik bir işarettir. Takvim her dilde soldan sağa dizilir (§9). Input salt okunurdur; takvim butonunun adı `openLabel` (yeni, "Open calendar").
- **Tarih ve saat:** saat ve dakika plakada iki native `select`'tir, mono ve `dir="ltr"`; saat kullanıcının saatindedir. `minuteStep`'e uymayan bir dakika listede kalır, değer sessizce değişmez.
- **Zaman aralığı:** buton `naif-button` plakasıdır; mutlak aralıkta iki zaman soldan sağa yazılır ve tooltip aralığın UTC karşılığını söyler (§9). Mutlak uçlar native `datetime-local`'dır (`dir="ltr"`); sıra hatası "To" alanının hatasıdır, Apply o zaman kapalıdır. Geçerli hızlı aralık 500 ağırlık ve `check`, `aria-pressed`.
- **Ağaçtan seçim:** panel Naif'in ağacını (`naif-tree`) taşır: sanal satırlar, `aria-activedescendant`, durum noktası ve ağacın tuşları. Grup düğümü (Nodes, Storage) ağaçta olduğu gibi seçilmez, açılıp kapanır. Tetikleyici `aria-haspopup="tree"` olan bir `combobox`'tır; değeri, seçili düğümün yolu olarak yazar.
- **Kademeli seçim:** her sütun ayrı bir katmandır, açtığı satırın yanında, bir paspartu öte. Sütun bir `menu`'dür; grup menü açan bir `menuitem`, yaprak bir `menuitemradio`. Tetikleyici `aria-haspopup="menu"` olan bir `combobox`'tır (ARIA 1.2 combobox için listbox, tree, grid ve dialog sayar; UIStruct'taki desen korundu). → ve ← sağdan sola yer değiştirir.
- **Etiket girişi:** etiketler Naif'in `naif-tag removable`'ıdır, plakada bir ton koyu (`fill-plate-pressed`); plaka etiketler sardıkça satır satır uzar.
- **Arama kutusu:** UIStruct'taki `(search)` çıktısı `(searched)` oldu: input'un native `search` olayı aynı adla kabarcıklanır ve dinleyiciye iki kez, biri `Event` olarak ulaşırdı (lint de bunu yasaklar). Tuş ipucu çerçevesiz, mono 12 ve alanın sessiz mürekkebidir; yazarken ×'e yer bırakır. Buton biçiminin adı gördüğüdür (WCAG 2.5.3).
- **Yerinde düzenleme:** okurken değer native bir `button`'dur (önce native öğe); kalem işaretçi içindir, sekme sırasına girmez, hover ve odakta görünür (geçişsiz). Düzenleme `naif-field` s boyunda bir input'tur. Kaydedilen nazikçe söylenir ("Changed to …", "Value cleared"). Özellik sayfasının `div[naif-property] editable` satırı Kaydet ve Vazgeç ile kalır; bu, sayfanın dışındaki sözler içindir.
- **Doğrulama:** UIStruct'taki ikonlar yerine hüküm bir durumdur, nokta ve söz (§9): `ok` → `ok`, `warning` → `watch`, `error` → `critical`, `accent` → `info`; `info` işaretsizdir. Sürerken spinner değil, 2 px yükleme çizgisi (§19). `naif-cell-status` hücrede bunu çizer; sayfa kendi ikonunu verebilir (`icon`), hükmün renginde. `naif-field` iki girdi aldı: `required` etiketin ardında sessiz bir `*` (`aria-hidden`; renk durumdur, yıldız değil) ve kontrolde `aria-required`; `validationState` hükmü ipucunun yerinde çizer (`aria-live` polite, hata `role="alert"`), sürerken plakanın dibinde yükleme çizgisi. `error` hâli kontrolü `aria-invalid` yapar: alanın yeni `invalid()`'i, var olan yedi kontrol de (`combobox`, `password`, `number`, `range`, `file`, `input-mask`, `input-otp`) artık onu okur. Alanın kendi `error`'ı her zaman daha güçlüdür.
- **Sözcükler:** `NaifText.selectDate`, `openCalendar`, `previousMonth`, `nextMonth`, `hour`, `minute`, `timeRange`, `selectTimeRange`, `quickRanges`, `absoluteRange`, `from`, `to`, `apply`, `rangeOrder`, `noItems`, `clearSelection`, `search`, `clearSearch`, `empty`, `changedTo`, `valueCleared`.
- **Vitrin:** Kontroller sayfasında K-50'nin bölümlerinden sonra iki dosya: seçiciler (Datepicker, Datetime picker, Time range, Tree select, Cascade select) ve formun kalanı (Chips, Searchbox, Inline edit, Validation). Her biri açık paneliyle (inline), bütün hâlleriyle (rest, hover, focus, açık, dolu, hata, kapalı) ve künyesiyle.
- **Denendi:** 59 test (API, klavye, ARIA, form bağlantısı, hâller). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri.

**K-52 — Katmanların geri kalanı: UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, üçüncü parti.) UIStruct'taki `strct-drawer`, `strct-popover`, `strct-signpost`, `strct-command-palette`, `strct-tour` ve `StrctHotkeysService` + `strct-hotkeys-help` Naif'e geçti: `naif-drawer`, `naif-popover`, `naif-signpost`, `naif-command-palette`, `naif-tour`, `NaifHotkeys` + `naif-hotkeys-help`; her biri kendi giriş noktasında (`@akcelik/naif/drawer` …). Girdiler, çıktılar, yuvalar, tuşlar ve hâller UIStruct'takidir. Hepsi katmandır (§17, K-9): kenarsız `surface-sheet`, paspartu, gölge yok, kaymaz ve solmaz; yalnız açılır ve kapanır. Aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Ortak:** pencerenin odak yardımcıları (sekmelenebilirler, odağı geri verme, Tab'ı içeride döndürme, kaydırma kilidi, perdeye basma) `core`'a `ɵ` adlarıyla taşındı; dialog, kabuk ve yeni katmanlar aynılarını kullanır, dialog'un ve kabuğun API'si değişmedi. Kabuğun dar ekrandaki gezgin çekmecesi kabuğun kendi ızgara bölgesi olarak kalır; `naif-drawer` aynı biçimde durur (pencereden bir paspartu içeride, perdenin üstünde). Konağa verilen `title` özniteliği native ipucu olmasın diye silinir (K-13).
- **Çekmece:** native `<dialog>` + `showModal()`; perde dialog'unki. Boy en yakın token'larla: `sm` 280 (`shell-nav`), `md` 440 (`dialog-w-s`), `lg` 640 (`dialog-w-m`); UIStruct'ta 300 · 420 · 600 (yanlarda) ve 220 · 340 · 480 (üst/altta). Öneri: `naif-tokens.json`'a `drawer-w-s · m · l` ve `drawer-h-s · m · l`. Kapanmayan çekmece (`dismissable` false) UIStruct'ta saydam ve arkası tıklanabilirdi; `aria-modal` ile çeliştiği için Naif'te perdesi vardır ve kipli kalır, yalnız × yok, Esc ve perde kapatmaz.
- **Açılır kâğıt:** yerleşim adları UIStruct'takidir; `right` ve `left` yönle döner (D-3). En fazla genişlik `menu-max-w` (320); `maxWidth` ve `--naif-popover-max-w` (UIStruct'ta `--strct-popover-max-w`) değiştirir. Tetiğe olan uzaklık paspartu kadardır (K-13).
- **Açıklama (signpost):** ok yok (§17, K-9); genişlik ipucununki (`tooltip-max-w`, 280). Bir `naif-popover`'dır.
- **Komut paleti:** genişlik 640 (`dialog-w-m`; UIStruct'ta 560). Yükleniyor spinner değil: sonuç varken listenin üstünde yükleme çizgisi, yokken `naif-state state="loading"`; eşleşme yok `naif-state state="no-match"` (§19). Rozet `tone`'u çizilmez (renk durumdur): `status` success / warning / critical → `naif-status` ok / watch / critical, öteki → `naif-tag`. `aria-expanded` ve `aria-controls` yalnız sonuç varken. Açıkken sayfa kaymaz. Sıralama `naifCommandMatch` olarak dışa açıldı; vitrinin araması (K-41) bağlantılardan oluşan tasarımını korur, sıralamayı bundan alır.
- **Tur:** halka ve ok yok: hedef kararan sayfadan bir katman gibi kaldırılır, çevresinde paspartu (`overlay-mat`, perde 0 bulanıklıklı yayılım); kart bir katmandır (`NaifLayer`, paspartular buluşur). Kart genişliği `menu-max-w` (320; UIStruct'ta 300; öneri `tour-w`). Sayaç "1 / 2" değil sihirbazın sözüyle "Step 1 of 2" (`stepOf`). Oklar uçta durur, yalnız Done bitirir (UIStruct'ta son adımda → turu bitiriyordu). Kart `tabindex="-1"`: içine basmak odağı karttan düşürmez.
- **Kısayollar:** servis Naif'in servis adlandırmasıyla `NaifHotkeys` (`NaifTooltips`, `NaifToasts` gibi). Başka birinin aldığı tuşa (`defaultPrevented`) dokunmaz. Yardım `naif-dialog` (`s`, `dismissable`) üzerine kuruludur; başlıktaki `?` çipi yok. Tuşlar `naif-kbd`'dir (K-54): paletin satırlarında ve yardımda bir cümlede anılan tuşla aynı çerçeveli başlık. Önceki geçici `.naif-key` plakası kaldırıldı.
- **Belge için `inline`:** Naif katmanlarındaki gibi çekmece, açılır kâğıt, açıklama, palet, tur (ilk kartı) ve yardım yerinde, kipsiz çizilebilir; yardım `inline` iken `?` tuşunu kaydetmez.
- **Sözcükler:** `NaifText.panel`, `details`, `commandSearch`, `noMatchesFor`, `searching`, `skip`, `done`, `keyboardShortcuts`, `noShortcuts`, `showShortcuts`, `generalShortcuts`; `back`, `next`, `close` ve `stepOf` olanlardır.
- **Vitrin:** Katmanlar sayfasında ipucunun ardından altı bölüm, her biri yerinde çizilmiş hâlleri ve canlı örneğiyle; palet canlıda butonla açılır (Ctrl K kitabın aramasınındır), kısayollar bölümü sayfadayken üç örnek kısayol kaydeder.
- **Denendi:** 64 test (kipli dialog ve adı, odağın girişi, dönüşü ve Tab'ı, Esc ve perde, kapanmayan çekmece, kaydırma kilidi; tetiğin ARIA'sı, Esc'in harcanması, dışarı basmak, `trap`; Ctrl K, sıralama ve anahtar kelimeler, oklar ve `aria-activedescendant`, Enter, bölümler adlı `group`, yükleniyor ve eşleşme yok; turun adımları, odağı, okları ve sağdan solası; kısayolların eşleşmesi, yazarken beklemesi, yardımın grupları). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri.
**K-53 — Veri: tablonun komşuları, UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, dördüncü parti.) UIStruct'taki `strct-table`, `strct-pagination`, `strct-filter-bar`, `strct-transfer`, `strctReorder`, `strct-status-matrix`, `strct-heatmap`, `strct-change`, `strct-diff`, `strct-timeline` ve `format` Naif'e geçti: `naif-table`, `naif-pagination`, `naif-filter-bar`, `naif-transfer`, `[naifReorder]` (`naifReorderItem`, `naifReorderHandle`, `naifReorderGroup` ile), `naif-status-matrix`, `naif-heatmap`, `naif-change`, `naif-diff`, `ol[naif-timeline]` ve `@akcelik/naif/format`. Her biri kendi giriş noktasıdır. Girdiler, çıktılar, tuşlar ve hâller UIStruct'takidir; aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Tablo, datagrid'in hücreleriyle:** basit tablo datagrid'in hücre kurallarını kopyalamaz, paylaşır: kurallar `core`'da bir kez yazılır (`ɵNAIF_TABLE_STYLES`, datagrid'in sınıf adlarıyla düz bir dizgi; bileşenin `styles`'ı giriş noktaları arasında yalnız böyle bir sabiti okuyabilir), datagrid de onu okur. Datagrid'in görünüşü değişmedi; önce ve sonra ekran görüntüleriyle denendi. Tablo bir sheet'tir: çerçeve, şerit başlık, `line-row`, yoğunluğa göre hücre.
  - `striped` API'de durur, bir şey çizmez: band tonu başlığın ve alt bilginindir, satırlar `line-row` ile ayrılır.
  - İskelet yok (sahibin kararı): yükleme başlığın altındaki 2 px çizgidir, satır yoksa yerinde `naif-state`. `emptyText` de `naif-state` ile söylenir.
  - Sayılar `Intl` ile; hizası verilmemiş bir sayı kolonu kendiliğinden sağa yaslanır (§9). İlk kolon satırın başlığıdır (`th scope="row"`), boş hücre sessiz bir "—". Taşan tablo çerçevenin içinde yana kayar; kayan bölge adlıdır ve klavyeyle odak alır. Belge için `rowState` eklendi.
- **Sayfalama:** sayfalar 28 px ghost buton, bulunulan sayfa soluk accent plakası ve accent yazı (`aria-current="page"`). UIStruct'ta uçlardaki önceki ve sonraki `disabled` idi; Naif'te gizlenmez, kapanmaz: `disabledReason` ("Already on the first page", K-13). Sağdan sola oklar döner.
- **Süzgeç çubuğu:** süzgeçler UIStruct'taki özel çipler değil, `naif-tag`'dir; kaldırma butonunun tam adı için `NaifTag`'e eklemeli `removeLabel` girdisi geldi ("Remove filter state: running"). Arama 260 px'lik `naif-field` (§12). Sayı `aria-live="polite"`. Tag gidince odak sonrakinin kaldırma butonuna, yoksa aramaya geçer.
- **Aktarma:** iki liste iki sheet'tir, başlıkları şeritte (LABEL ve mono sayı). Seçili satır `surface-selected`. Taşıma butonları seçim yokken `disabled` değil, `disabledReason` ("Select items first"). Dar kapta listeler alt alta, oklar döner. Boş liste ve eşleşme yok `naif-state` ile.
- **Sıralama:** dört yönerge kalır (bir listeye eklenir; `ul naif-list` gibi bir bileşenin üstünde de durabilmeli). Yönerge stil taşıyamadığı için stiller bir kez yaratılıp hiç gösterilmeyen bir bileşenle gelir.
  - Eldeki öğe UIStruct'ta saydamlaşıp gölge alıyordu; Naif'te gölge ve saydamlık yok: seçimin tonu, `surface-selected`, yerinde.
  - Düşeceği yer UIStruct'ta 2 px'lik bir halkaydı; Naif'te gireceği kenarda 2 px accent işaret (`box-shadow: inset`, zorunlu renklerde `outline`). Geçiş yok (üç hareketin dışında).
  - Grupta Alt+← / Alt+→ okuma yönünü izler (K-27): sağdan sola → önceki listedir.
  - Naif'te ortak bir duyurucu yok: taşıma, `body`'nin sonundaki tek ve gizli bir kibar bölgeden söylenir (boşken içeriksiz, axe `region` için). Talimat UIStruct'taki gibi `hidden` bir öğedir.
  - Tutamak, `user-select: none` taşıyabilen tek yerdir.
- **Durum matrisi:** durum adları UIStruct'takidir; renkleri durumdur: success `status-ok`, warning `status-watch`, critical `status-critical`, accent `accent` (§9'da bilgi rengi), neutral `text-tertiary`.
  - UIStruct her işareti tonlu bir plakaya koyuyordu; Naif'te yeşil ve kehribar soluk dolgu yok ve renk süs değil: işaret yalnız şekil ve renktir (12 px ikon, 22 × 18 kutu). Hükmedilemeyen `fill-plate` plakasındadır (okumada bir boşluk, görülmeli); konu dışı 1 px kesik `line-dashed` boş kutudur. Radius yok.
  - Sayfa içeriğidir: çerçevesiz, başlık altı ve toplam ayrımı `line-rule`. Köşe LABEL'dır, kolon adları (host, küme) kendi harfinde kalır. Seçili hücre `surface-selected`, odak `focus-halo-inset`; zorunlu renklerde `outline`.
  - UIStruct matris gezilmese de `role="grid"` taşıyordu; Naif'te yalnız `navigable` iken grid'dir, değilse düz tablo (önce native). Sağdan sola ← / → okuma yönünü izler.
  - Hücre cümlesi ve özet `NaifText.matrix`'ten; boş matris `naif-state`.
- **Isı haritası:** UIStruct'un tek renkli yoğunluk rampası (`color-mix` ile accent'in yüzdeleri) Naif'te yok: renk durumdur, süs rampası değil.
  - Değer dört nötr basamakla gösterilir: `fill-plate-pressed`, `line-dashed`, `line-control`, `text-tertiary`; sıfır `fill-plate`. Eşiği geçen hücre düz `status-watch` ya da `status-critical` alır (UIStruct bant içinde de yoğunluğu değiştiriyordu; Naif'te durum düzdür).
  - Eşik yokken `status` ölçeğin tepesini söyler: `critical` kritiğin tonlarıyla bir ölçek (`fill-critical-quiet`, `fill-critical-pressed`, `status-critical`, `status-critical-pressed`); `warning` ve `success` yalnız en üst basamağa renk verir; `accent` nötr kalır, çünkü accent etkileşimindir.
  - Verisi olmayan hücre boş, kesik bir kutudur; hiçbir zaman sessiz bir değer gibi görünmez.
  - SVG yerine sayfanın kendi ızgarası (CSS grid); kolonlar her dilde soldan sağa, zaman gibi (`dir="ltr"`). Hücrenin `<title>`'ı yerine Naif ipucu (K-13). Hover'da saydamlık geçişi yok; imlecin altındaki hücre 1 px'lik bir mürekkep halkası alır.
  - Klavye eklendi (UIStruct'ta yoktu): harita odak alır, oklar hücreleri gezer, değer kibarca okunur; grafiklerin yolu (bar ranking). Özet eşiği geçen hücrelerin sayısını da söyler.
  - **Öneri:** basamaklar bugün çizgi ve metin token'larını dolgu olarak okuyor; `naif-tokens.json` için `--nf-heat-1` … `--nf-heat-4` önerilir (aynı değerlerle). Basamakların zemine karşıtlığı açıkta 1.38 · 1.92 · 3.17 · 5.31, koyuda 2.12 · 2.43 · 3.83 · 6.72; değer yalnız tonda değil, ipucunda ve özette de söylenir.
- **Değişim:** ok kütüphanenin `arrow-r`'ı (12 px, `text-tertiary`), sağdan sola döner. Görünen parçalar `aria-hidden`; okuyucu cümleyi duyar ("from v10.27 to v10.28", "set to …", "… removed").
  - Eski ve yeni sayfanın yönünde sıralanır, ama her değer kendi metninden yön alır (`dir="auto"`): sağdan sola sayfada da "16 GB" ve "v10.27" soldan sağa okunur (D-3), Arapça bir değer sağdan sola kalır.
- **Fark:** kod kutusudur (K-45): zeminin tonu, çerçeve, şerit başlıkta ad, LABEL dil, +N −N ve yeni metnin kopyası (`naif-copy`).
  - UIStruct yeşil ve kırmızı satır tonları kullanıyordu; Naif'te eklenen satır `fill-accent-plate` (uygulanmamış yeni değer, §13), çıkan `fill-critical-quiet` (bir şey götüren tehlikenin tonu). Satır işaretiyle de ayrılır (+ `accent`, − `status-critical`).
  - Numara ve işaret CSS ile çizilir (`content: … / ''`): seçilmez, kopyalanmaz; okuyucu satırdan önce "added" ya da "removed" duyar. Metin her dilde soldan sağa; yan yana görünümde "before" ve "after" adları da satırlarının üstünde kalır (şerit `dir="ltr"`, her ad kendi yönünde).
  - Katlama bir `fill-plate` plakası butondur, hover koyulaşır, `aria-expanded` taşır. `maxHeight` aşılınca satırlar çerçevenin içinde adlı bir bölgede kayar.
  - `naifComputeDiff` ve `NaifDiffRow` dışa açıktır (UIStruct'taki `strctComputeDiff`).
- **Zaman çizgisi:** defterden ayrı bir bileşen (defter yapılanların kaydıdır; zaman çizgisi bir işin birkaç adımı). Native `ol` / `ul` ve `li`, `role="list"` ile. İşaret 6 px'lik durum noktası (§9): gelecek halka, şimdiki accent ve `aria-current="step"`, biten durumun rengi; uyarı ve kritikte başlık da renk alır. `title` girdisi öğeye native ipucu bırakmaz (K-13). Durum başlıktan sonra okunan bir sözdür.
- **Biçim:** `@akcelik/naif/format`: `naifRate` (bit/s, ağın saydığı gibi 1000 tabanında, üç hane), `naifSi` (k M G T P; önek birimin span'ında: "12.4" "k IOPS"), `naifSaid` (parçaları söze çevirir) ve `naifCapacity`, `naifRate`, `naifDuration`, `naifSi` pipe'ları.
  - Ondalık bayt (kB, MB) geçmedi: kapasite 1024 tabanındadır (§9, `naifCapacity`).
  - UIStruct'ta pipe'lar ve işlevler tek bir dizgi verir; Naif'te sayfada değer ve birim ayrı span olduğundan işlevler parça verir, pipe'lar yalnız sözler içindir (ipucu, cümle, erişilebilir ad).
  - `naifCapacity` (datagrid) ve `naifDuration` (defter) zaten vardı, yerlerinde kaldı; format onları kullanır, yeniden dışa açmaz.
- **Sözcükler:** `NaifText`'te dördüncü partinin bloğu: `table`, `pagination`, `previousPage`, `nextPage`, `page`, `firstPage`, `lastPage`, `search`, `results`, `clearFilters`, `removeFilter`, `available`, `assigned`, `assignSelected`, `unassignSelected`, `selectFirst`, `noItems`, `reorderHint`, `moved`, `movedTo`, `change`, `changeSet`, `changeRemoved`, `diff`, `before`, `after`, `unchanged`, `copyAfter`, `lineAdded`, `lineRemoved`, `timeline`, `matrix`, `heatmap`, `noData`, `heatmapSummary`, `atOrAbove`.
- **Kontrast (yeni çiftler, açık / koyu):** `text-primary` `fill-accent-plate` üstünde 15.27 / 12.42, `text-secondary` 7.46 / 7.59, `accent` 6.17 / 6.71; `text-primary` `fill-critical-quiet` üstünde 14.87 / 14.02, `text-secondary` 7.27 / 8.56, `status-critical` 5.43 / 5.96; `text-secondary` `fill-plate` üstünde 6.88 / 7.24; `status-ok`, `status-watch`, `status-critical` `surface-selected` üstünde 5.08 / 6.23, 5.03 / 6.61, 5.58 / 5.28. Hepsi 4.5:1'in üstünde.
- **Vitrin:** Datagrid sayfasında durum karşılaştırmasının ardından on bir bölüm (tablo, sayfalama, süzgeç çubuğu, aktarma, sıralama, zaman çizgisi, değişim, fark, durum matrisi, ısı haritası, biçim); her biri hâlleriyle ve künyesiyle.
- **Denendi:** 78 test (77'si yeni bileşenlerde, biri `removeLabel`). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri. 320 px'te, iki yönde, on bir bölümün hiçbir öğesi pencereden taşmaz; sayfa 320 px kalır.

**K-54 — İçerik: UIStruct'ın içerik parçaları, olduğu gibi.** (Kapsam `naif-kapsam.md`, beşinci parti.) UIStruct'taki `strct-avatar`, `strct-kbd`, `strct-divider`, `strct-section-header`, `strct-markdown`, `strct-qr`, `strct-media-frame`, `strct-live-indicator`, `strct-hero`, `strct-watermark`, `strct-state-ribbon`, `strct-steps` ve `strct-log-viewer` Naif'e geçti: `naif-avatar`, `naif-kbd`, `naif-divider`, `naif-section-header`, `naif-markdown`, `naif-qr`, `naif-media-frame`, `naif-live-indicator`, `naif-hero`, `naif-watermark`, `naif-state-ribbon`, `naif-steps`, `naif-log-viewer`; her biri kendi giriş noktasıdır (`@akcelik/naif/<ad>`). Girdiler, çıktılar, yuvalar, tipler, hâller ve tuşlar UIStruct'takidir; `button[naif-button]` UIStruct'taki `block`'u da aldı. Aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Avatar:** köşesi düz, çerçeveyle kapanan bir kutu, dolgusuz (radius 0, glif kutusunun dili); UIStruct'taki `shape` (daire) geçmedi. Accent tonları geçmedi (accent yalnız etkileşimdir); `tone` (neutral · success · warning · critical) bir duruma ait avatarın çerçevesi ve harfidir. Varlık noktası kutunun köşesinin içinde 6 px'lik bir durum noktasıdır; offline bir halka. `title` yerine `role="img"` ve "Ada Lovelace, busy" adı; adın tamamı Naif tooltip'inde (K-13). Adsız avatar süstür, gizlenir.
- **Kbd:** 1 px çerçeveli, mono bir kapak; UIStruct'taki kalın alt kenar yok (tek çizgi kalınlığı).
- **Divider:** çizgi durduğu yerden gelir (K-42): sayfada `line-rule`; kartta, sheet'te, pencerede, sihirbazda ve giriş formunda `line-divider`. Ortadaki söz LABEL.
- **Bölüm başlığı:** `level` → `headingLevel` (sheet'in ve durum bileşeninin adı; kapsamdaki eşleme). `title` 16/600, `overline` LABEL; `divider` altına `line-rule`.
- **Markdown:** UIStruct'ın okuyucusu sınırlarıyla geçti (`naifParseMarkdown`, `naifClassifyHref`, `NAIF_MD_LIMITS`, `NaifMd*` tipleri; `parseInlines` içte kaldı). innerHTML yok (K-40): her söz bir metin düğümü. Kod bloğu `naif-code` (sarılı). Akarken imleç yanıp sönmez, durur: Naif üç biçimde kıpırdar. Alıntının 2 px kenarı 1 px `line-rule-strong` oldu; tablo Naif'in çizgileriyle (`line-rule`, başlık altında `line-rule-strong`), hizası metnin istediği gibi. Bağlantı accent ve altı çizili: rengi olmadan da ayrılır (WCAG 1.4.1). Dış bağlantı ikonu `external`, sözü `NaifText.newTab`. Her blok (paragraf, başlık, liste, alıntı, tablo hücresi) yönünü kendi sözlerinden alır (`dir="auto"`): sağdan sola bir sayfada İngilizce bir cevap soldan sağa okunur, değer birimini ardında tutar (D-3, §9). Liste maddeleriyle değil bir bütün olarak döner: numaralar dolgunun bulunduğu yanda kalır, 320 px'te dışarı taşmaz.
- **QR kod:** kodlayıcı UIStruct'ınki (bayt kipi, sürüm 1–10, dört düzey), biçim ve sürüm bitlerinin düzeltilmiş hâliyle; vektör ve geri okuma (round trip) testleri de geçti. UIStruct'taki `scan.spec.ts` geçmedi: bağımsız bir çözücü (jsQR) ister, Naif bağımlılık almaz. Sabit `#fff`/`#000` yerine çizim kendine açık temayı alır (`color-scheme: light`): modül `text-primary`, sessiz bölge `surface-sheet`, token'dan ve her temada koyu üstüne açık değil, açık üstüne koyu; forced colors'ta dokunulmaz (`forced-color-adjust: none`). Köşe düz.
- **Görüntü çerçevesi:** spinner yerine çerçevenin üstünde 2 px yükleme çizgisi (§19). `off` sabit siyah değil, `color-scheme: dark` ile karanlık temanın zemini: kapalı ekran iki temada da karanlıktır. Hata `status-critical`. Tıklanır çerçevede hover çizgiyi koyulaştırır, odak hâledir (K-10).
- **Canlılık göstergesi:** nokta atmaz: UIStruct'taki nabız durağan bir işarettir, çünkü Naif'in üç hareketi arasında canlılık yok. Hâl `naif-status` ile: live `ok`, connecting `pending` (accent), reconnecting `watch`, paused `off` (halka), stale `unknown` (kesik halka; UIStruct'ta kehribardı: eski veri sağlıklı ya da yalnız uyarı gibi görünmez). `updatedAt` ile göreli zamanın yanına okunduğu saat ("as of"), UTC karşılığı tooltip'te (§9). Göreli zaman 30 s'de bir, yalnız tarayıcıda yenilenir.
- **Hero:** renkli ray ve ton plakası yok: bir sheet, dört yandan `line-frame`, 18 px içeriden; durum glif kutusundaki ikonun rengidir. Kritik hüküm `fill-critical-quiet` plakasına oturur (giriş sayfasının kritik şeridi gibi); öteki durumlar için soluk plaka token'ı yok. `accent` bilgi gibi çizilir.
- **Filigran:** UIStruct'taki data URL arka planı yerine satır içi bir SVG deseni: CSP'de çalışma anında stil ve data URL yok (K-40), yazı tipi ve renk sayfanınki, tema değişince döner. `fontSize` geçmedi: yazı yalnız token ile, `type-name` 15/600 (UIStruct'ın varsayılanı).
- **Durum şeridi:** renk `naif-status` işaretinden ve sözünden; kritik hâl `fill-critical-quiet`. UIStruct'taki ton boyası, renkli ray ve tonun çubuğun çizgisine taşınması yok. `pulse` nabız değil, şeridin dibinden akan 2 px yükleme çizgisidir. Kabukta yeni bir satır: `naif-shell`'in ızgarasına `ribbon` alanı eklendi, şerit alt ızgarayla (subgrid) kabuğun kolonlarını kullanır, sözleri içeriğin kolonundan başlar (`align="full"` pencerenin kenarından). Naif'te bir duyurucu servis olmadığı için hâlin değişmesi gizli bir `aria-live="polite"` satırıyla, bir kez söylenir.
- **Adımlar:** her görünüş durumu bir şekil ve bir sözle söyler, yalnız renkle değil: bitti onay, başarısız kritik işaret, engelli uyarı, atlanan eksi ve üstü çizili ad, sürmekte olan accent nokta, bekleyen ve planlı halka. Numaralı listede ve kartta biten adım numarası yerine onayını taşır. Söz nötrdür, sorun varsa durumun rengini, sürerken accent'i alır (§9). Dikey liste ve kartlar sihirbazın adım yüzünü giyer: yüz `core`'a taşındı (`ɵNAIF_STEP_STYLES`, `.naif-step`), sihirbaz aynı sınıfları taşır; sihirbazın API'si ve görünüşü değişmedi. Ray: adım başına 2 px bir kesit; bitti, başarısız ve engelli kendi renginde, sürmekte olanın kesitinde yükleme çizgisi akar (renksiz de bitmişten ayrılır), azaltılmış harekette %40 opaklıkta tam durur; atlanan kesik. Açıklama `title` değil Naif tooltip'idir, adım klavyeyle erişilir (`tabindex="0"`); kartta yazılır. Adımları birleştiren çizgi 1 px `line-rule`; odak hâlesi çizgiyi dışarıda bırakır.
- **Günlük izleyici:** `naif-code`'un `maxLines`'ı okunan bütün bir metin içindir; akan günlük kendi bileşeni oldu (pencereyle çizim, takip, ANSI, düzey). `title` → `label`: bir bileşen girdisinin adı `title` olunca native tooltip açılır (K-13). Wrap sınırının notu `title` değil Naif tooltip'i. Satır numarası `user-select: none` değil, çizilir (`::before` ve `attr()`): seçilmez, kopyalanmaz, okunmaz. ANSI renklerinden yalnız kırmızı, yeşil ve sarı kalır, durumların renkleridir; mavi, mor ve camgöbeği mürekkep olur (renk durumdur). Hata satırı `fill-critical-quiet` plakasında `status-critical`; uyarı satırı yalnız `status-watch` söz, çünkü soluk bir uyarı plakası token'ı yok (öneri: `fill-watch-quiet`). Boş hâl `naif-state`. Kuyruğa yapışma yalnız tarayıcıda, çizimden sonra (`afterRenderEffect`); kaymayan bir kaydırma bir sonraki el kaydırmasını yutmaz.
- **Buton:** `block`, tutucunun bütün genişliği (UIStruct'taki gibi).
- **Sözcükler:** `NaifText.presence`, `presenceState`, `stepState`, `live`, `systemState`, `qrCode`, `newTab`, `log`.
- **Vitrin:** Kartlar sayfasında akordeonun ardından on üç bölüm, her biri hâlleri ve künyesiyle: avatar, kbd, divider, bölüm başlığı; hero, durum şeridi, canlılık göstergesi, filigran; görüntü çerçevesi, QR kod; adımlar (satır, dikey, noktalar, ray, kart); markdown; günlük izleyici. Kontroller sayfasında butona Şekil G (tam genişlik).
- **Denendi:** 123 yeni test, on üç bileşende 122 ve butonun `block`'unda 1 (UIStruct'ın markdown, QR kodlayıcı ve geri okuma, adımlar ve günlük testleri Naif adlarıyla). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri; filigran ve QR Firefox'ta da.
**K-55 — Yerleşim ve uygulama eşyası: UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, altıncı sıranın ilk on parçası.) UIStruct'taki `strct-toolbar`, `strct-menubar`, `strct-splitter` (ve `strctResizeHandle`), `strct-stack`, `strct-section-menu`, `strct-product-switcher`, `strct-notification-center`, `strct-speed-dial`, `strct-window` (rıhtımıyla) ve `strct-chat-*` Naif'e geçti: `naif-toolbar`, `naif-menubar`, `naif-splitter` ve `[naifResizeHandle]`, `naif-stack`, `naif-section-menu`, `naif-product-switcher`, `naif-notification-center`, `naif-speed-dial`, `naif-window` ve `naif-window-dock`, `naif-chat-thread` · `naif-chat-message` · `naif-chat-composer`. Her biri kendi giriş noktasıdır (`@akcelik/naif/<aile>`). Girdiler, çıktılar, tuşlar ve hâller UIStruct'takidir; aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Adlar:** erişilebilir ad girdileri `aria-label` adıyla bağlanır (K-35), ana öğede öznitelik kalmaz. UIStruct'taki `select` çıktısı native bir olayın adı olduğu için (lint `no-output-native`) bölüm menüsünde ve ürün değiştiricide `itemSelect` oldu. Bildirim merkezinin `title` girdisi ana öğeye native `title` yazmaz.
- **Menü çubuğu:** menüleri Naif'in `naif-menu`'südür, verisi UIStruct'taki gibi (`NaifMenubarItem`, `NaifMenubarEntry`). Açık menüde → ← komşu menünün ilk öğesine geçer (APG); alt menüsü olan öğede → önce kendi menüsünü açar. Çalışamayan öğenin `hint`'i Naif menüsünün yaptığı gibi sağında nedeni olarak yazar, çalışanınki tooltip'tir.
- **Menü (eklemeler):** `a[naif-menu-item]` — bir yere giden öğe bağlantıdır, yeni sekmede açılır; `selected` öğeyi bir takımın üyesi yapar (`menuitemradio`, seçilende 500 ve bir onay işareti); `[naifMenuItemDescription]` sözlerin altına ikinci bir satır koyar. Ürün değiştiricinin satırları bunlarla kuruldu.
- **Bölücü:** tutamak `NaifResizeHandle` ve `NAIF_RESIZE_HANDLE_STYLES` olarak ayrıldı; kabuğun gezgin kenarı artık bu tutamaktır, kabuğun API'si ve davranışı aynı (Enter gezgini katlar, çift tık genişliği sıfırlar), Shift ile ok dört adım gider. Bölücünün çizgisi `line-frame`'dir, tutamağı yoktur; sürüklerken sayfaya `user-select: none` yazılmaz (yalnız tutamakta, kural). Pay UIStruct'taki gibi yüzde ya da px.
- **Yığın:** yalnız `div[naif-stack-item]`; UIStruct'taki öğe biçimi `dl`'nin içerik modelini bozar. Zebra yok (üç yüzey): satırlar `line-row` ile ayrılır, çerçeve `line-frame`. 480 px'ten dar bir pencerede ad değerin üstüne geçer (320 px'te taşmasın diye).
- **Bölüm menüsü:** şu anki satır rayın şu anki görünümüdür (accent'in soluk plakası, accent söz); sayı ve nokta nötrdür, `accent` değeri renk değil "durum yok" demektir (renk = durum); `success`, `warning`, `critical` `status-ok`, `status-watch`, `status-critical` olur. Açılamayan satır `disabled` ile kapanmaz: `aria-disabled` ve Naif tooltip'inde `disabledReason` (yeni alan). Yönlendirici bağlantısı Naif'in `naifLinkParts`'ıyla bölünür (sorgu yolun içine yazılmaz); şu anki satırı yönlendirici söylerken kullanımdan kalkan `router.isActive` yerine `containsTree` okunur. `density` verilmezse sayfanınkidir (UIStruct'ta varsayılan `comfortable` idi; Naif'te yoğunluk sayfanındır).
- **Ürün değiştirici:** çip hayalet bir butondur, menüsü `naif-menu`. Ürünün kendi renkleri (`tone`, `accent`, `headerTone`) UIStruct verisi sığsın diye türde durur, çizilmez: renk durumdur, marka değil. Sağlık satırının durumu `NaifStatusState`'tir; açılamayan ürün nedenini (`disabledReason`) sağında yazar.
- **Bildirim merkezi:** UIStruct'ta toast geçmişini okuyordu; Naif'te toast yalnız kullanıcının başlattığı işin sonucudur ve geçmiş tutmaz, kalıcı liste `NaifTasks`'tır. Merkez onun biten işlerini (tamam ya da başarısız) okur; okunmamış bilgisi `NaifTasks`'a eklendi (`unread`, `markRead`, `markAllRead`, `isRead`). Süren iş görev çubuğunundur, alarm ve sistem olayı bildirim değildir. Zil kırmızı bir rozet değil, zilin yanında mono bir sayıdır; aralarında hata varsa kritik renkte. Panel modal olmayan bir `role="dialog"` katmanıdır (sheet + paspartu), Esc zile döner. Saat kullanıcının diliminde, UTC tooltip'te.
- **Hızlı eylem:** yuvarlak gölgeli düğme değil, birincil bir simge butonu (K-7); açıkken 45° dönmez, simgesi × olur (yalnız üç hareket). Eylemler bir katmanda açılır; `left` ve `right` metnin yönüdür, sağdan sola aynalanır (D-3). Bir eylem çalışınca odak butona döner.
- **Pencere:** bir katmandır (sheet + paspartu), başlık çubuğu `surface-band`; z-sırası `--nf-z-popover`'ın hemen altında, en son basılan üstte — yeni bir z token'ı gerekmedi. Modal değildir: odak tuzağı yok, Esc küçültür (UIStruct'taki gibi). `palette` şemayı pencerenin içine uygular, çerçeve ve paspartu sayfanınkini tutar. Köşe tutamakları pusulanın köşeleridir, sağdan sola yerinde kalır; adları "Resize (south-east)". Denetimlerin ipuçları native `title` değil, Naif tooltip'idir. Dışarıya basış katmanların (menü, diyalog) içine düşerse dışarısı sayılmaz.
- **Sohbet:** zıplayan üç nokta ve yanıp sönen imleç yok (yalnız üç hareket): asistan yazarken sözü ve 2 px yükleme çizgisi, akan yanıtın altında aynı çizgi. Yazarın işareti UIStruct'taki gibi küçük avatardır (`naif-avatar` `sm`, K-54; baş harfler ya da simge); yanında adı yazdığı için ekran okuyucudan gizlidir. Kullanıcının mesajı `fill-plate`, asistanınki düz metin. Yazma kutusu alanla butonunu tek plakada taşır (K-8).
- **Belge için `inline`:** bildirim merkezi ve hızlı eylem, menü ve pencere gibi `inline` aldı: açık hâlleri sayfa içinde çizilir. UIStruct'ta yoktu; yalnız vitrin ve testler için.
- **Sözcükler:** `NaifText`'e toolbar, menubar, splitter, ürün değiştirici, bildirim merkezi, hızlı eylem, pencere ve sohbet sözleri eklendi (`toolbarLabel` … `chatStop`).
- **Vitrin:** Kabuk sayfasında giriş sayfasının ardından on bölüm, her biri hâlleriyle (rest, hover, odak, seçili, kapalı, meşgul) ve künyesiyle; açık menü ve paneller `inline` çizildi.
- **Denendi:** on ailenin 96 testi; menüye 4 (bağlantı, takım, ikinci satır, kapalı bağlantı), görevlere 1 (okunmamış) test eklendi, kabuğun gezgin kenarı testleri değişmeden geçer. Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola ekran görüntüleri; 320 px'te sayfa pencereden geniş değil.

**K-56 — Kalan kontroller ve grafikler: UIStruct'tan olduğu gibi.** (Kapsam `naif-kapsam.md`, altıncı partinin ikinci yarısı.) UIStruct'taki `strct-knob`, `strct-rating`, `strct-color-picker`, `strct-sparkline`, `strct-donut`, `strct-gauge`, `strct-legend`, `strct-flow` ve `strct-wiring` Naif'e geçti: `naif-knob`, `naif-rating`, `naif-color-picker` (her biri kendi giriş noktasında), `naif-sparkline`, `naif-donut`, `naif-legend` (`@akcelik/naif/chart`), `naif-gauge` (`@akcelik/naif/meter`, ilerleme gibi meter'ın ailesinde, K-43), `naif-flow` ve `naif-wiring` (kendi giriş noktalarında). Girdiler, çıktılar, yuvalar, tuşlar ve hâller UIStruct'takidir; değer tutan üçü `naif-field`'ın içinde bir input gibi oturur (`NaifFieldControl`, `ControlValueAccessor`). Aşağıda yalnız bir Naif kuralının zorladığı farklar var.
- **Renk durumdur (§2, §20):** UIStruct'taki `status: accent` varsayılanları, `color` ve palet (`--chart-1…`, `acc`/`success`/`warning` döngüsü) yok. Bir parça ya bir durumun rengindedir (`NaifStatusState`: ok yeşil, info ve pending accent, watch kehribar, critical kırmızı, off ve unknown `text-tertiary`) ya da dört mürekkepten biridir: yeni `NaifChartInk` 1–4 = `text-primary`, `text-secondary`, `text-tertiary`, `line-control`. Halkada durumsuz dilimler mürekkepleri sırayla alır; dörtten çok nötr parça bir halkanın işi değildir. UIStruct'ın `success` / `warning` / `accent` / `neutral` adları `ok` / `watch` / `info` / durumsuz olarak okunur.
- **Düğme:** kadranın altında native `input type="range"` durur (önce native öğe): alanın etiketi onu adlandırır, ekran okuyucu bir kaydırıcı duyar, oklar, Page Up / Down, Home ve End onundur; kadran yalnız çizer, sürükleme (150 px bütün aralık) ve tekerlek ona yazar. Yay meter'ın 2 px çizgisi: iz `line-control`, dolgu ve uçtaki çentik `accent` (etkileşim), hata `status-critical`. `thickness` ve `status` yok (tek çizgi ağırlığı; kontrolün rengi etkileşim ya da hatadır, K-43'teki gibi). `label` sayının altında değil kadranın altında yazılır; alansızken erişilebilir addır.
- **Puan:** yıldızlar UIStruct'taki gibi `radiogroup` içinde `radio` butonlar, ama tek sekme durağıyla (gezinen tabindex); oklar sağdan solda döner. Yıldız ikon setinin çizgisidir (1.3); seçili yıldız dolu sarı değil, `accent` çizgi ve `fill-accent-plate-hover` dolgu; salt okunur mürekkepte (`text-secondary`, `fill-plate-pressed`). İmleçteki büyüme yok (hareket kuralı). Yıldızın adı `NaifText.ratingStar` ("3 of 5"), `starAriaLabel` yine geçerli.
- **Renk seçici:** örnekler kullanıcının verisidir ve kendi renkleriyle satır içi `background-color` olarak çizilir; bu bir bileşen stili değildir. Seçicinin kendisi Naif'indir: düğme bir alan plakası, panel kenarlı, gölgeli ve yuvarlak bir kutu değil bir katmandır (`NaifLayer`, K-9). Açılınca odak seçili (yoksa ilk) örneğe girer; örnek seçmek kapatır ve odağı düğmeye verir; Esc de öyle. Seçili örnek 2 px `accent` halkadır (içe dönük gölge, `::after`). `size` yok (boy alandan, K-50); `inline` (belge) ve `placeholder` eklendi.
- **Kıvılcım çizgisi:** §9'daki ölçüyle 240 × 40 (UIStruct 100 × 30), çizgi her boyda 1.25 px mürekkep. Eklenenler: `unit` (özet cümlesi birimin sözüyle), `min` / `max`, `threshold` (1 px `line-dashed`, 2 3 kesik), `events` (1 px `status-critical`), `stale` (gri, kesik; özet söyler). `null` bir boşluktur, çizgi kesilir. Alan saydam bir renk değil `line-divider` tonudur. `ariaLabel` artık özetin başındaki addır; adın ardından son, en düşük ve en yüksek değer gelir.
- **Halka:** uçlar düz (yuvarlak değil), açılışta dönmez ve büyümez; imleç bir dilimde ya da anahtardaki satırında iken öteki dilimler solmaz, dilim kalınlaşmaz: dilimin 3 px dışında 2 px `text-primary` bir işaret belirir, ortada değeri ve payı okunur. Kalınlık 8 (sıralı çubuğun çubuğu; UIStruct 14). Pay `Intl` yüzdesiyle yazılır; özet ve dilim adı `NaifChartText.donut`, `share`, `slice`.
- **Kadran:** meter'ın dili bükülmüş: 2 px iz ve dolgu, eşiklerde 1 px çentik (yeni). `thresholds.warning` → `watch`, `status` yalnız `watch` / `critical`; eşiğe eşit değer onu geçmiş sayılmaz (K-20). `thickness` yok; `null` hiç okunmamış, `stale` gri ve alarmsız (meter'ınki gibi, eski bir kartın içinde kendiliğinden), `surface` izin tonunu seçer. Değer ve `%` ayrı span'lerdir (§9).
- **Anahtar:** §20 zaman serisinde anahtar istemez, o yerinde kalır; `naif-legend` kendi üstünde ad taşıyamayan çizimler içindir (halka, akış, sayaç seçici). Kare, nokta, çizgi ve kesik çizgi; kesik çizgi degrade değil iki içe dönük gölge. Kapalı satır saydamlaşmaz: üstü çizili, `text-tertiary`, karesi içi boş halka. Seçilemeyen satır `disabled` değil `aria-disabled` + gerekçesi Naif ipucunda (K-13); `description` da ipucudur, native `title` yok.
- **Akış:** kutular radius 0, 1 px `line-frame`; durum kenarı boyamaz, 6 px bir noktadır; `emphasis: 'surface'` kritikte `fill-critical-quiet`, info'da `fill-accent-plate`, ötekilerde `surface-band`. Zincirin bağlantısı degrade değil 2 px mürekkeptir (durumla renklenir), oklar CSS kenarlarından değil `chevron` kalınlığında küçük bir SVG; `live` hareket eden noktalar değil yükleme çizgisinin vuruşudur (iz `line-divider`, %30'luk vuruş, 1.2 s, `both` gidip gelir), azaltılmış harekette durur ve bağlantıyı doldurur. Yelpazenin yolları köşeleri dik (UIStruct 6 px yuvarlak), 1 px; `animated` yol yürüyen kesik değil durağan 5 4 kesik (UIStruct'ın azaltılmış hareket görünüşü), seçilen yol 2 px; ortak kenardaki işaret daire değil 4 px kare. Yol üstündeki söz hap değil `fill-plate` plakasıdır (kritikte `fill-critical-quiet`). Gezinilebilir kutular `div role="button"` değil native `button`'dur ve her iki biçimde de liste içindedir. Sütun başlığı LABEL'dır; sağdan solda yolların uçları ve sözlerin yeri aynalanır, ← → yer değiştirir. Sunucuda ölçüm yapılmaz (K-36).
- **Kablo haritası:** eğri kablolar korundu; kablo 1 px, seçili 2 px. Seçili portun rayı 3 px `::after` değil kablonun çıktığı kenarda 2 px içe dönük gölge, zemini `surface-selected`, rengi kablonun durumu ya da `accent`. Cihaz başı `surface-band`; ad ve okuma kısaltılmaz, sarar (native `title` yok, K-13). Port ve cihaz kartı sabit konumlu gölgeli bir kutu değil bir katmandır (`NaifLayer`, paspartu), kabloların gitmediği yanda açılır; 300 ms bekleme, odakta hemen, Esc ve imlecin karta geçebilmesi UIStruct'taki gibi (WCAG 1.4.13). Boş harita `naif-state state="empty"`. Port cümlesindeki durum sözü `NaifText.linkState`. Sunucuda ölçüm yapılmaz.
- **Sözcükler:** `NaifText.rating`, `ratingStar`, `pickColor`, `colors`, `hexColor`, `gauge`, `noConnection`, `flow`, `flowAlone`, `noWiring`, `notWired`, `wiring`, `linkState`; `NaifChartText.sparkline`, `donut`, `share`, `slice`.
- **Kalan:** UIStruct'ın genel amaçlı `strct-chart`'ının `bar` ve `stacked` türleri, `brush` / `zoom`, `log` ölçek, `annotations` ve dışarıdan `activeIndex` / `hoverIndex` henüz yok (kapsamda kısmen); `glow` ve degrade alan bilerek yok (§2), eğri yumuşatma §20 gereği yok.
- **Kontrast:** yeni çiftler `text-secondary` / `fill-critical-quiet` 7.27 · 8.56, `text-tertiary` / `surface-selected` 5.29 · 5.46, `text-tertiary` / `surface-band` 5.45 · 5.71, `text-primary` / `surface-selected` 15.27 · 12.42; çizgiler `line-control` / `surface-ground` 3.17 · 3.83, puanın `accent` / `fill-accent-plate-hover` 4.95 · 4.77 (açık · koyu).
- **Vitrin:** Kontroller sayfasında ilerlemenin ardından düğme, puan ve renk seçici; Grafikler sayfasında küçük çoklulardan sonra kıvılcım çizgisi, halka, kadran, anahtar, akış ve kablo haritası. Her biri bütün hâlleriyle (rest, hover, focus, hata, kapalı, salt okunur, eski, boş, seçili) ve künyesiyle; 320 px'te taşmaz.
- **Denendi:** 68 test (ARIA ve ad, klavye ve sağdan sola, sürükleme ve tekerlek, form bağlantısı ve hata, boşluk, eşik ve olay, dilim geometrisi ve okuması, anahtarın düğmeleri ve gerekçesi, zincir, yelpaze, ağaç, ölçülen dik yollar, seçme ve yalıtma, kablo cümleleri, kart). Açık ve koyu, rahat ve sık, soldan sağa ve sağdan sola, 320 px ekran görüntüleri.

## 5 Aralık 2026

**K-57 — Genel amaçlı grafik: `naif-time-series`'in içinde.** (Kapsam `naif-kapsam.md`, son "kısmen" satırı.) UIStruct'ın `strct-chart`'ı Naif'te ayrı bir bileşen olmadı: zaman ekseni, örnekleme, eşik, olay, eski veri, tablo ve okuma §20'nin zaman serisinde zaten vardı; kalan parçalar ona girdi olarak eklendi. Adlar UIStruct'takidir; x ekseni zaman olduğundan sıra numarası yerine an (ms) taşınır.
- **Eşlemeler:** `activeIndex` / `hoverIndex` → `[(scrub)]` (okunan an, iki yönlü; grafikler birbirini izler). `annotations` → `events`; UIStruct'ın `status`'u `level` oldu: `critical` (varsayılan, §20'nin olayı) kırmızı, `watch` kehribar, `note` durum değildir (yama penceresi, taşıma, sürüm): kesik 2 3 `text-secondary`. Renk durumdur; bir sürüm notu kırmızı çizilmez.
- **`type: 'line' | 'bar'`:** sütun her kovanın süresi kadar geniştir (serinin kendi aralığı daha uzunsa o kadar), aralarında 1 px kâğıt kalır. Dolgu 1 `text-secondary` (§20'deki sıralı çubuğun mürekkebi), 2 `line-control`, 3 `text-tertiary`, 4 `text-primary`; kâğıda karşı en az 3.43 · 3.52 (WCAG 1.4.11). Eşik kuralı çizgidekiyle aynı: sütunun eşik üstündeki parçası kesilir ve durum rengiyle çizilir, tepesi sayıyla yazılır. Eski sütun boş, gri ve kesiktir. Sütunlar eşik ve olay çizgilerinin altında kalır. UIStruct'ın `area` türü yok (K-56: degrade alan yok).
- **`stacked`:** her seri altındakinin üstünde durur, en üstteki toplamdır. Çizgide 1. ve 3. bant `surface-band` ile düz doldurulur (degrade değil), komşular ayrılsın diye birer atlanır; sütunda dilimler üst üste, aralarında 1 px. Yığın kovaların **ortalamasıyla** kurulur: §20'nin "aşım en yüksekle hesaplanır" kuralı burada uygulanamaz, çünkü farklı anlardaki tepelerin toplamı hiç yaşanmamış bir toplamdır. İpucu bunu söyler ("mean of 5 min"), her katmanın ortalamasını ve toplamı okur. Eşik toplama bakar: yalnız toplamın aşımı yazılır, katmanların kendi etiketleri durum rengi almaz. Altta eksik olan an üstündeki yığını keser (UIStruct'taki gibi).
- **`scale: 'linear' | 'log'`:** log ekseni yalnız `count`, `duration` ve `rate` için. §20 yüzdeyi 0–100'de, kapasiteyi 0'dan doğrusal ister; orada `log` doğrusal kalır ve geliştirme modunda uyarır. Çizgiler onluklardadır: sayı ve sürede 10'un kuvvetleri, hızda her 1024 biriminin 1 · 10 · 100'ü. Tek onluk 2 ve 5'i de alır, altıdan çok çizgi birer atlanır. Birim her çizgide yazılır (100 ms · 1 s). Taban en küçük pozitif değerin altındaki onluktur; sıfır ve eksi değerler tabana yapışır. Eşik kesişmesi logaritmik uzayda hesaplanır, kesik çizgi kırılmaz. Özet "logarithmic" der.
- **`brush`, `zoom`, `[(zoomed)]`, `(brushChange)`:** sürüklemek bir zaman dilimi seçer. Seçim soluk `fill-accent-plate` plakadır, iki ucu 1 px `accent` çizgidir: plaka tek başına bir hâli taşıyacak kadar koyu değil (1.4.11). `(brushChange)` dilimin ilk ve son anını verir; tık seçimi siler ve `null` verir. `zoom` seçime yakınlaşır. Yakınlaşan pencere ince örneklenir: 1 · 5 · 30 dk · 2 sa, en çok 360 kova; 24 h'te §20'deki 5 dk'ya denk düşer. Saat çizgileri 5 · 10 · 15 · 30 dakikaya iner. Pencere "now"da bitmiyorsa sağ uç "now" yazmaz; bant pencereyi yazar ("13:30–15:30") ve Reset zoom düğmesini taşır. Çift tık, Esc ve aralık değişimi uzaklaştırır.
  - Klavye: Shift + ← → okunan andan seçim büyütür, Enter yakınlaşır. Esc sırayla seçimi, okumayı, yakınlaşmayı bırakır. Seçim ve yakınlaşma `aria-live` ile söylenir, özet tuşları anlatır.
  - Sürükleme metni seçmesin diye `pointerdown`'da varsayılan engellenir ve odak elle verilir; `user-select: none` kullanılmaz. Dokunmada `touch-action: pan-y`: sayfa dikeyde kaymaya devam eder.
- **Sözcükler:** `NaifChartText.total`, `meanOf`, `step`, `between`, `stackedNote`, `logNote`, `brushKeys`, `selected`, `zoomedTo`, `zoomedOut`, `resetZoom`.
- **Yok:** `glow`, degrade alan ve eğri yumuşatma (K-56). `curve: 'step'` taşınmadı: eşik kesişmesi doğrusal parçalarla hesaplanır. `live` kaydırma animasyonu yok (hareket kuralı); canlı veri yeni örnekle yeniden çizilir. `dots`, `legend`, `strokeWidth` ve renk paleti (`color`, `chart-1…8`) §20 ve K-56 gereği yok.
- **Kontrast:** `line-control` / `surface-sheet` 3.43 · 3.52, `text-tertiary` / `surface-sheet` 5.75 · 6.18, `accent` / `fill-accent-plate` 6.17 · 6.71, `text-tertiary` / `fill-accent-plate` 5.29 · 5.46 (açık · koyu).
- **Vitrin:** Zaman serisi bölümünde dört yeni şekil: G sütunlar (canlı taşımalar, yama penceresi notu), H yığılı (katmanlara göre işlemci; çizgi ve sütun), I log ekseni (depolama gecikmesi, milisaniyeden saniyeye), J fırça ve yakınlaştırma (devralmanın iki saatine yakınlaşmış açılır). Künye yeni girdileri yazar.
- **Denendi:** 16 yeni test: sütun ve kesik parçası, yan yana ve üst üste, yığılı bant ve toplam, log çizgileri ve eşit aralık, yüzdede log reddi, olay düzeyleri, fırça ve tıkla silme, yakınlaşma ve üç uzaklaşma yolu, klavyeyle seçim ve Enter, aralık değişimi, log ekseni, yakınlaşma kovası, dakika çizgileri. Chrome ve Firefox'ta gerçek yerleşimde sürükleyip yakınlaşma.

**K-58 — Veri kendi yönünde okunur; arayüzün sözcükleri arayüzün dilindedir.** (D-3'ün devamı. Vitrinin sağdan sola anahtarında İngilizce "Shut down…" "…Shut down" görünüyordu.) Sağdan sola bir sayfadaki İngilizce cümlenin sonundaki noktalama (… . : ) yazarken başa geçer: Unicode'un çift yönlü algoritması böyle ister, bir hata değildir. Vitrinin bütün sayfalarında tarandı: ipucu, hata, durum cümlesi, buton ve menü öğesi hep aynı. Bunlar arayüzün sözcükleridir; sağdan sola bir uygulama onları çevirir (`provideNaifText`, kendi metinleri) ve çevrilmiş metin doğru durur. Vitrinin sağdan sola anahtarı yerleşimi dener, dili değil. Bu yüzden arayüz metnine dokunulmadı: `dir="auto"` onlara konsa Arapça bir cümlenin başındaki Latin bir ad bütün cümleyi soldan sağa çevirirdi.
- **Veri başkadır:** bir VM'nin, host'un, dosyanın adı uygulamanın dilinde değil, verildiği gibidir. Ağaç adları D-3'ten beri `dir="auto"`. Şimdi datagrid'in ve tablonun Naif'in kendi yazdığı metin hücreleri de: datagrid'de değer `dir="auto"`, birimli sayı eskisi gibi `dir="ltr"`, alt satır `<bdi>` içinde; tabloda hücre metni `<bdi>`. Satır içi yalıtım hücrenin hizasını değiştirmez: sağdan sola tabloda Latin bir ad da sağda durur, ama "web-01 (old)" ayraçlarını yerinde tutar. Şablonla çizilen hücre ve property sheet değeri uygulamanındır; orada yön de uygulamanın elindedir (`<bdi>`).
- **İki denetim artık beklemez:**
  - `verify` ve görsel karşılaştırmanın sürücüsünde her adımın süre sınırı var (`NAIF_STEP_SECONDS`, öntanımlı 120). Cevap vermeyen tarayıcıda o sayfa düşer, tarayıcı yeniden açılır, koşu sürer. Bağlantı kapanınca bekleyen çağrılar hemen düşer; açılamayan tarayıcı kapatılır, profili silinir. (Bir kez `/agac`'ta 20 dakika takılmıştı; CI'da iş 6 saat beklerdi.)
  - Testlerin süre sınırı 15 s (`vitest-base.config.mts`). Tek başına 1 s süren bir combobox testi, bütün takım paralel koşarken bir kez Vitest'in 5 s sınırını aşmıştı. Takılan test yine düşer.
- **Denendi:** datagrid ve tablo için iki test. Vitrin sağdan solda tarandı: datagrid'deki ters dönen değer düzeldi, kalanların hepsi arayüz sözcüğü. Süre sınırı 1 s'ye indirilerek denendi: Chrome'da her sayfa "no answer in 1 s" ile düştü ve koşu sonuna kadar gitti; Firefox o sürede açılamadı, kapatıldı, profili silindi. İki durumda da geride ne süreç ne profil kaldı. Testlerde 7 s bekleyen geçti, 16 s bekleyen 15 s'de düştü.

**K-59 — 1.0'dan önce 0.10'un yüzeyi tek dile getirildi.** (1.0 yolu: K-35'e göre 1.0'dan sonra public yüzeyi yalnız majör sürüm daraltır ya da değiştirir. 0.10, iki günde paralel partilerle UIStruct'tan taşınmış yaklaşık 45 giriş noktası ekledi: kaydın %40'ı. Donmadan önce bu kısım, 0.9'un kurduğu adlandırmaya karşı bağımsız bir gözle tarandı; 25 bulgu çıktı.) Ölçü K-50'den beri aynı: UIStruct'ın adları olduğu gibi kalır; değişen yalnız Naif'in bağlayıcı bir kuralının zorladığı yer, gerçek bir hata ya da bir sızıntıdır.
- **Durum Naif'in sözüyle söylenir.** Renk durumdur ve Naif'te durumun adları `NaifStatusState`'inkilerdir; üç renk token'ı `status-ok`, `status-watch`, `status-critical`'dır. K-51…K-55 partileri UIStruct'ın sözlerini almıştı, K-56 ve K-57 Naif'inkileri: aynı UIStruct eşik tipi ısı haritasında `{warning, critical}`, kadranda `{watch, critical}` olmuştu. Şimdi hepsi: `success` → `ok`, `warning` → `watch`, `accent` → `info` (`naif-status`'un `info`'su zaten accent noktasıdır). Avatar, hero, ısı haritası (ve eşiği), bölüm menüsü, durum şeridi, durum matrisi, zaman çizelgesi; `NaifText.timeline` ve `matrix.states` anahtarları. Doğrulamada `accent` (sunulan bir şey) `info`, eski `info` (işaretsiz not) `note` oldu; `error` alanın sözüdür, kaldı. Pikseller aynı: her durumun hesaplanmış renkleri eski ve yeni kaynakta ölçüldü, çıktılar bayt bayt aynı.
- **Kural ve hata:**
  - filter-bar'ın `(search)` çıktısı native bir DOM olayının adıydı (lint kuralı yerel olarak kapatılmıştı); searchbox'ın dediği gibi `(searched)`.
  - Zaman serisinin `(brushChange)`'i boolean `brush` girdisiyle Angular'a iki yönlü bir çift gibi görünüyordu; `(brushed)`.
  - Diff'in `title` girdisi kutunun tamamına native ipucu bırakıyordu (K-13); host'ta `title` artık yok.
  - Beş yeni seçici (cascade select, renk seçici, tarih, tarih-saat, ağaç seçici) tetiğe native `disabled` koyuyordu ve gerekçe alamıyordu. Combobox'ın deseniyle `disabledReason`: tetik odaklanabilir kalır, `aria-disabled`, gerekçe Naif ipucunda, açılmaz. Tarih seçicilerin iki tetiği de gerekçeyi taşır; tarih-saatin saat ve dakika listeleri native `select` olduğundan native kapalı kalır, gerekçe hemen önlerindeki tetiklerde söylenir.
  - Transfer öğesi ve menubar girdisi `disabledReason` aldı; tek başına verilen gerekçe öğeyi kullanılamaz yapar. Menubar'da UIStruct'ın `hint`'i kalır: çalışanda ipucu, gerekçe verilmemişse çalışamayanın nedeni.
  - Menü öğesinin `selected`'ı çıplak öznitelikle de çalışır (üç hâlli dönüşüm, kartın `mono`'su gibi).
- **Sızıntı:** yedi bileşende `isDisabled`, tarih-saatin `date`/`hour`/`minute`'ı ve ağaç seçicinin `expandedIds`'i dışarıdan yazılabilir ya da okunabilirdi; korunaklı oldular. Renk seçicinin, hızlı eylemin ve bildirim merkezinin `open`'ı dışarıdan `.set()` ile katmanın yerleşimini ve odağı atlayabiliyordu; salt okunur `Signal` oldu. Markdown'ın iç `inheritedTokens` girdisi kayıtta görünüyordu ve 1.0'da donacaktı; şablonlar iç içe görünüme artık enjeksiyonla iner. `NaifMarkdownToken.template` iç oldu, `ɵnaifValidationMark` datagrid'in ɵ adları gibi takma adla dışa açılır. `NAIF_MD_LIMITS` değerlerini değil sayı tipini taşır.
- **Sözcükler her derinlikte birleşir:** `provideNaifText` yalnız `kinds`'ı derin birleştiriyordu; bir grubun tek sözünü değiştirmek bütün grubu vermeyi gerektiriyordu, 1.0'dan sonra gruba eklenen her söz o uygulamaları kırardı. Şimdi `NaifTextOverrides` her derinlikte kısmi; işlev ve liste bütün verilir.
- **Bilerek bırakılan (UIStruct'ın adları ya da 0.9'un emsali):** erişilebilir adın üç yazılışı (`ariaLabel`, `aria-label` takma adı, `label`; 0.9'da hepsi var), `appearance` / `variant`, avatarın `sm`/`md`/`lg`'si (çekmecenin emsali), seçim çıktılarının adları (`itemSelect`, `picked`, `activated`, `…Activate`), kimlik taşıyan `selected`/`current`, `live`/`announce`/`pulse`, legend'in `reason`'ı ve etiketi veren `itemToggle`'ı, hızlı eylemin yönle dönen `left`/`right`'ı (açılır kâğıdın emsali), `title` girdileri, işlev alan `…Label` girdileri, zaman tiplerinin farkları, bölüm menüsünün tip adları, `emptyLabel`/`emptyText` gibi küçük yazılışlar. 0.9'da yayımlanmış `NaifCommandBadgeStatus` ve `NaifDatagridTone` da kaldı.
- **Görsel kapının açığı (yolda bulundu):** kapı bir sayfa öğesinin yalnız ilk `section.component`'ini birimlere bölüyordu; birkaç bölümü tek dosyada toplayan vitrin bileşenlerinde (giriş alanları, seçiciler, form, seçim, içerik, şerit, görüntü, medya) 102 bölümün 24'ü hiç karşılaştırılmıyordu: `/kontroller` 92 birimdi, 214 oldu. Şimdi her bölüm girer. Değişiklik yokken iki çizim aynı kaldı (642 birim); K-59 öncesine karşı koşu ancak bu düzeltmeyle doğrulamanın, ağaç seçicinin ve cascade select'in farklarını gösterdi.
- **İş:** üç parça; ikisi kendi worktree'lerinde paralel ajanlarla, küçük düzeltmeler ana dalda. API kapısının betiğine dokunulmadı: iç girdi kayıttan kapıyı gevşeterek değil, girdiyi kaldırarak düştü.
- **Denendi:** her değişiklik bir testle; durum renkleri eski ve yeni kaynakta ölçülüp karşılaştırıldı; gerekçeli seçiciler gerçek Chrome'da (ipucu görünür, odak tetikte, açılmaz).

**K-60 — Ölçü UIStruct'tır: UIStruct'la yazılmış bir uygulama Naif'e önekini değiştirerek geçebilmeli.** (kullanıcının isteğiyle: "referansımız UIStruct"; Naif "tam uyumlu" olmalı; henüz hiçbir projede kullanılmadığı için kırıcı değişiklik engel değil, "gereken tüm değişiklikleri yapabilirsin")
- **Kural sırası:** UIStruct bir şeye ad vermişse (bileşen, girdi, çıktı, değer, slot, tip, servis, işlev) Naif de o adı taşır. Naif'in kendi içindeki tutarlılık bunun önüne geçmez. Görsel kurallar (CLAUDE.md, spec) olduğu gibi bağlayıcıdır: UIStruct'ın değeri Naif'in görünüşüne eşlenir. Örneğin `warning`, `status-watch` ile çizilir; `accent` accent noktasıdır.
- **K-59'dan geri alınanlar:**
  - Durum sözlüğü. Avatar, hero, ısı haritası ve eşiği, bölüm menüsü, durum şeridi, durum matrisi, zaman çizelgesi ve doğrulama UIStruct'ın `success`, `warning`, `accent`, `info` sözlerini taşır, 0.10.0'daki gibi.
  - filter-bar'ın `(search)`'ü ve zaman serisinin `(brushChange)`'i.
  - K-51'de searchbox'ın `(search)`'ü `(searched)` olmuştu; o da UIStruct'ın adına döndü.
  - Native bir DOM olayının adını taşıyan çıktıda içteki alanın native olayı durdurulur; lint istisnasının satırında gerekçesi yazar.
- **K-59'dan kalanlar:** uyumu bozmayıp genişletenler. Bunlar `disabledReason`'lar, `NaifTextOverrides`, çıplak `selected`, iç üyelerin gizlenmesi, diff'in `title`'ı, markdown'ın iç girdisi ve görsel kapının açığı.
- **Sıradaki:** UIStruct'ın gerçek kullanımı Naif'le tek tek karşılaştırılıyor: hangi bileşen, hangi girdi, çıktı, değer ve slot. Farklar kapatılacak. Görsel ya da kullanıcı kararıyla kalan farklar (ör. spinner yok, yerine yükleme çizgisi) bir geçiş tablosunda yazılacak.

**K-61 — UIStruct uyum programı: kurallar ve sıra.** (K-60'ın uygulanışı)
UIStruct'ın gerçek kullanımı bileşen bileşen ölçüldü. Ölçülenler hangi parçanın, hangi girdi, çıktı, slot ve değerin kullanıldığı ve kaç yerde kullanıldığı. Ölçüm Naif deposunda tutulmaz. Ölçüme göre farkların bir kısmı farklı yazılmış adlar, bir kısmı eksik girdi ve değerler, bir kısmı da farklı kurulmuş parçalar. Kapatılırken uyulan kurallar:
1. **Ad:**
   - UIStruct'ın her adı Naif'e önekiyle geçer (`strct` → `naif`, `Strct` → `Naif`). Bu bileşen, seçici, sınıf, girdi, çıktı, slot, şablon yönergesi, şablon bağlamı, tip, değer, servis, işlev ve sabit için geçerlidir.
   - Naif'in farklı adı kalkar; bir şeyin tek adı olur. Takma ad tutulmaz.
   - HTML öznitelikleri (`aria-label`) Naif'in adı sayılmaz, kalır. UIStruct'ın `ariaLabel` girdisi onlara eklenir.
2. **Çakışma:** UIStruct'ın adı Naif'te başka bir şeye düşüyorsa ad UIStruct'ın şeyine geçer.
   - `NaifStatus` bir tiptir (`neutral | accent | success | warning | critical`).
   - Naif'in durum bileşeni (nokta + söz) UIStruct'ın badge'idir: `naif-badge`. UIStruct'ın badge'i de 5.24'ten beri kutusuz bir nokta ve sözdür.
   - Noktanın kendisi `naif-status-dot`'tur.
   - `NaifOption` ve `NaifMenuItem` UIStruct'taki gibi arayüzdür.
   - Tek durum bileşeni (§19) UIStruct'ın adını taşır: `naif-empty-state`.
3. **Değer:**
   - Değerler UIStruct'ın sözleridir: `neutral`, `accent`, `success`, `warning`, `critical`, boyutta `sm`, `md`, `lg`, `xl`, `mini`.
   - Çizim spec'in eşlemesiyle yapılır: success → status-ok, warning → status-watch, critical → status-critical, accent → accent, neutral → nötr.
   - UIStruct'ın dışa açık tipi birebir aynıdır, fazla değer taşımaz; uygulamadaki bir `Record<…Status, …>` derlenmeye devam eder.
   - Naif'e özgü bir değer (eski veri için kesik halka, `unknown`) Naif'e ait ayrı bir tipte durur. Yalnız onu çizen bileşenin girdisi kabul eder.
4. **Zorunlu girdi:** UIStruct'ta isteğe bağlı olan Naif'te zorunlu olamaz. Eksik bir başlık ya da etiket varsa erişilebilir ad, bileşenin elindeki en yakın metinden gelir.
5. **Görsel kuralla çatışma:**
   - UIStruct'ın girdisi kabul edilir ve Naif'in en yakın çizimiyle çizilir; fark geçiş tablosuna yazılır.
   - Örnekler: `shape="pill"` köşesiz çizilir; `pulse` hareket getirmez (§ hareket); `solid` dolgu getirmez; modalın `variant="glass"`'ı düz sheet olur; `tone` serbest renk almaz (renk durumdur).
   - Davranış (sürükleme, daraltma, dışa aktarma) görsel kural değildir; alınır.
6. **Spinner ve iskelet eklenmez** (kullanıcı kararı). `strct-spinner`'ın karşılığı `naif-loading-line` ya da `naif-empty-state variant="loading"`'dir; geçiş tablosundadır.
7. **Kapsam:** Bir parçaya dokunulduğunda UIStruct'taki bütün public API'si alınır, ölçüm yalnız önceliği belirler.
8. **Paketleme:**
   - Giriş noktası klasörleri adlarını korur, çünkü birincil giriş (`@akcelik/naif`) her adı taşır.
   - UIStruct'ın yardımcı sınıfları (`strct-text-hint` …) `naif-` önekiyle base.css'e gelir ve değerlerini token'lardan alır.
   - UIStruct'ın öneksiz tema değişkenleri (`--b1`, `--t2` …) Naif'e gelmez, geçiş tablosunda `--nf-*` karşılıklarıyla yazılır.
- **Sıra:**
  - 1. tur: ortak sözlük (badge, status-dot, empty-state, her durum tipinin sözleri), datagrid, formlar ve katmanlar (modal, toast, alert, dropdown, bağlam menüsü).
  - 2. tur: içerik ve yerleşim (kart, açıklama listesi, başlıklar, liste, akordeon, sekmeler, kod); kabuk, sihirbaz ve ağaç; grafik, metrik, ilerleme, ikon, tema ve yardımcı sınıflar.
  - Her turun parça kararları birleştirilirken K-62'den başlayarak yazılır. Program bitince sürüm `1.0.0-rc.0`'dır.

**K-62 — Uyum tabandır, tutarlılık biçimdir: Naif'in tek bir sözlüğü var.** (kullanıcının sözü: "naif kendi içinde de mümkün olduğunca tutarlı olmalı. Çünkü bir tasarım felsefesi"; K-60'taki "Naif'in kendi içindeki tutarlılık bunun önüne geçmez" cümlesini düzeltir)
- **İki amaç birlikte tutulur:**
  - *Taban:* UIStruct'la yazılmış bir uygulama önekini değiştirerek çalışır. Bu pazarlık konusu değildir.
  - *Biçim:* Naif kendi içinde tutarlıdır. Bir kavramın her parçada tek bir adı, tek bir değer sözlüğü ve tek bir davranış kalıbı vardır. Erişilebilir ad, yetkisizlik gerekçesi, boş ve yükleniyor durumları, boyut ve yoğunluk her parçada aynı yoldan çalışır.
- **Kanonik ad:** UIStruct'ta o kavram için en çok parçanın kullandığı addır; eşitlikte uygulamadaki kullanım ağırlığı karar verir. Böylece UIStruct'ın adlarının çoğu zaten kanoniktir ve iki amaç çoğu yerde çakışmaz.
- **Çatışma:** UIStruct'ın kendi sözlüğünden saptığı yerlerde çıkar.
  - Örnekler:
    - başlık 11 parçada `title`, 5 parçada `heading`;
    - etkinleştirme olayı 8 parçada `activated`, 4 parçada `select`;
    - kapanma `closed`, `close` ya da `dismissed`;
    - boş metin `emptyText` ya da `emptyLabel`;
    - kapatılabilirlik `dismissible` ya da `closable`.
  - Böyle bir parça iki adla da çalışır. Kanonik ad Naif'in adıdır: künye, vitrin ve belgeler onu gösterir.
  - UIStruct'ın sapan adı **uyum adı** olarak kabul edilir; yalnız geçiş tablosunda ve doc yorumunda anılır.
  - Bu, K-61'deki "takma ad yok" kuralının tek istisnasıdır.
- **Değerde istisna yoktur.** Değer sözlüğü UIStruct'ınkidir (`neutral` … `critical`, `sm`/`md`/`lg`) ve Naif'in her yerinde odur. Dışa açık tipler UIStruct'ınkiyle birebir aynıdır (K-61 kural 3); değer takma adı yoktur.
- **Naif'e özgü parçaların ve eklerin adları her zaman kanoniktir.** Naif'in eski lehçesi kalmaz: `ok`/`watch`, `s`/`m`/`l`, `itemSelect`, `heading` gibi.
- **Uygulama:**
  - Sözlük (`docs/naif/naif-sozluk.md`) UIStruct'ın bütün girdi, çıktı ve slot envanterinden çıkarılır. Her satırında kavram, kanonik ad, uyum adları ve parçalar yazar.
  - K-61'in 1. turu UIStruct'ın adlarını getirir, yani tabanı kurar. Birleşince bir tutarlılık geçişi kütüphaneyi sözlüğe göre düzeltir.
  - 2. tur ajanları sözlükle başlar.

**K-63 — UIStruct uyumu, 1. tur: ortak sözlük, datagrid, formlar ve katmanlar.** (K-61'in 1. turu; ajanlar ayrı çalışma ağaçlarında, birleştirme sırası D, C, B, A)
Ad değişikliklerinin listesi CHANGELOG'da, görünüşün UIStruct'tan ayrıldığı yerler `naif-gecis.md`'de. Burada yalnız ajanların verdiği ve kayda geçmesi gereken kararlar var.
- **Modalda Esc ve perde (spec §17'den sapma):**
  - Esc ve perde yalnız `dismissible` bir modalı kapatır, ya da `closeOnEscape` / `closeOnBackdrop` verildiyse. Bu UIStruct'ın davranışıdır: yarım bir iş, başıboş bir tuşla ya da tıklamayla kaybolmaz.
  - × ve Cancel klavyeyle her zaman erişilebilir.
  - Onay penceresi `closeOnEscape` taşır; Esc orada Cancel'dır.
  - `closed` her kapanışta nedenini söylemeye devam eder; UIStruct'ta void'dir.
- **Butonun gerekçesi:**
  - UIStruct'taki gibi `disabledReason` yalnız `disabled` iken işler.
  - Naif'in öteki parçalarında gerekçe tek başına parçayı kullanılamaz yapar (menubar, transfer, seçiciler).
  - Bu ikilik tutarlılık geçişinde tek kalıba indirilecek (K-62).
- **Badge ve nokta:**
  - `naif-badge`, Naif'in durum çizimidir: nokta ve söz.
  - `naif-status-dot` yalnız noktadır; iki boyutu da 6 px çizer.
- **Empty state:** `denied` nötr mürekkeple çizilir. Yetkisizlik bir arıza değildir; UIStruct'ta uyarı tonundadır.
- **Gauge:** renk yalnız eşik aşılınca gelir, eşitlik aşmak sayılmaz (K-20). UIStruct'ta `>=`'dir.
- **Datagrid:**
  - UIStruct'ın modeli üstüne yeniden kuruldu.
  - Naif'in ekleri adlarıyla kaldı: scopes, toplu eylemler, problem, satır tonu ve durumu, bölümler, sıralama işareti, sabit başlık.
  - Stil iki sheet'e bölündü, çünkü tek sheet bileşen başına 16 kB sınırına dayanıyordu. Sıra korundu.
  - UIStruct'ın `rowActions` / `(rowAction)`'ı 2. tura kaldı; bugün `naifDatagridRowAction` ve `naifDatagridRowMenu` var.
- **Formlar:**
  - Input, field'ın dışında kendi plakasını çizer.
  - Field dışındaki native select platformun okunu korur.
  - Etiketi olmayan field ve kendi kendini adlandıran input tek başına durabilir; UIStruct'ta da öyledir.
  - `@akcelik/naif/switch` girişi `@akcelik/naif/toggle` oldu. Bu, K-61'in "giriş klasörleri adlarını korur" kuralına bir istisna. Tutarlılık geçişi giriş adlarını ya hep parçanın adına çevirecek ya da hiç çevirmeyecek.
- **Toast:**
  - UIStruct'ın servisi alındı. Naif'in koşan iş, eylem ve nesne alanları ek olarak kaldı.
  - `duration: 0` toast'ı açık tutar.
  - Toast'ın ne zaman kullanılacağı değişmedi: yalnız kullanıcının başlattığı işin sonucu için.
- **Önerilen token:** `--nf-dialog-w-xl`. Gelene kadar `xl` ve `chromeless` modallar `lg` genişliğinde çizilir.
- **Birleştirme:** Ajanların çalışma ağaçları yerel `main`'den değil, daha eski commit'lerden dallanmıştı (`c52eb78`, `1ff497a`, `be74959`). Birleştirmeler üç yönlü yapıldı ve K-58–K-62'nin değişiklikleri korundu. 2. turda ajanlar işe yerel `main`'den başlar.

**K-64 — Tutarlılık geçişi: K-62'nin uygulanışı.** (1. turdan sonra, 2. turdan önce)
K-62 kuralı koydu, sözlük adları tuttu. Bu karar, 1. turdan sonra Naif'in kendi içindeki ayrılıkları nasıl kapattığını söyler.
- **Giriş klasörleri parçanın adını taşır.** UIStruct'ta her parçanın kendi klasörü vardır; Naif'in girişleri de öyle adlandırılır.
  - `advisory` → `alert`, `dialog` → `modal` ve `confirm`, `menu` → `dropdown`, `state` → `empty-state`, `status` → `badge` ve `status-dot`, `loading` → `loading-line`.
  - Birden çok eş parça tutan aile ortak adı taşır (`chart`, `chat`). Bileşen tutmayan giriş işini adlandırır (`core`, `format`, `overlay`, `text`, `theme`).
  - Ortak sözlüğün tipleri ve işaretleri bir parçanın değil sözlüğündür: `NaifStatus`, `NaifStatusExtra` ve `NAIF_STALE` `core`'dadır.
  - K-61'in 8. kuralı ("giriş klasörleri adlarını korur") böylece geri alınır. UIStruct'ın tek bir girişi vardır, uygulama her adı `@akcelik/naif`'ten alır; klasör adları uyumu etkilemez.
- **Kullanılamazlık her parçada aynı:**
  - `disabled` karar verir, `disabledReason` açıklar. Gerekçe yalnız parça kullanılamazken gösterilir.
  - Bu, UIStruct'ın butonunun ve listesinin davranışıdır. UIStruct'la yazılmış `disabledReason="…" [disabled]="!yetki"` satırı ancak böyle doğru çalışır.
  - Naif'te gerekçenin tek başına kilitlediği parçalar (toggle, radio, segmented, select, datepicker, tree-select, cascade-select, menü öğesi, tag, seçenekler) bu kalıba döner.
- **Naif'e özgü adlar kanonik ada döner:**
  - `heading` → `title`;
  - `headingLevel` → `level`;
  - `note` → `description`;
  - `tone` → `status`, `toneLabel` → `statusLabel`;
  - `busy` → `loading`;
  - bir eşiğin durum sözü olan `limitLevel`, `thresholdLevel`, `guardrailLevel` → `limitStatus`, `thresholdStatus`, `guardrailStatus`. `level` yalnız başlık düzeyidir.
  - `framed` → `flush`, varsayılanı `false`. Parçanın kendi çerçevesini çizmemesinin UIStruct'taki adı `flush`'tır (datagrid, list, wizard); ağacın `framed`'ı ters anlamlı bir uyum adıdır.
- **UIStruct'ın parçasında:** UIStruct'ın sapan adı uyum adı olarak kalır, kanonik ad yanına eklenir. İkisi birden verilirse kanonik ad geçer.
- **Bilerek ayrı tutulanlar (sözlüğe eklenir):**
  - `ariaLabelledby` bir kimliktir, `ariaLabel` bir addır. Naif'teki `labelledby` → `ariaLabelledby`.
- **Sağlayıcılar tek kalıpta:**
  - Varsayılanlar `provideNaif<Parça>Defaults(defaults: Naif<Parça>Defaults)` ile verilir, UIStruct'taki gibi.
  - Sözcükler `provideNaif<Parça>Text(text: Partial<Naif<Parça>Text>)` ile verilir.
  - `provideNaifToasts(NaifToastsConfig)` → `provideNaifToastDefaults(NaifToastDefaults)`.
  - `NaifLedgerTextOverrides` → `Partial<NaifLedgerText>`.
- **Boyut sözleri her parçada `sm` · `md` · `lg`:** glyph'in `m` ve `l`'si de bu sözlere döner.
- **Kim yapar:**
  - 1. turun parçaları ile 2. tura girmeyen parçalar tutarlılık geçişinde düzeltilir.
  - 2. turun parçaları kendi taşınmalarıyla birlikte düzeltilir. Ajanlar K-62'yi ve sözlüğü kendi parçalarına uygular.

**K-65 — UIStruct uyumu, 2. tur ve tutarlılık geçişi: içerik, kabuk, ölçüler, tema.** (K-61'in 2. turu ve K-64'ün uygulanışı; birleştirme sırası H, F, E, G)
Ad değişiklikleri CHANGELOG'da, görünüşün UIStruct'tan ayrıldığı yerler `naif-gecis.md`'de. Burada yalnız verilen kararlar var.
- **Kart:**
  - UIStruct'ın kartı `naif-card` adını alır (K-61 kural 2).
  - Naif'in başka bir nesneyi temsil eden kartı `naif-object-card` olur ve kendi girişine taşınır.
  - Property satırı açıklama listesine geçer: `naif-desc`, `@akcelik/naif/description-list`.
- **Kabuk:**
  - UIStruct'ın çerçevesi Naif'in kabuğunun yanına, aynı ızgara alanlarına girer: header, vertical nav, rail, footer ve shell service. İki model de public kalır, çünkü adları çakışmaz.
  - Kabuktaki düz bir `<main>` içerik bölgesi olur.
- **Ağaç:**
  - UIStruct'ın veri modelini alır (`NaifTreeNodeData`).
  - Durum sözleri halkaya ve noktaya çevrilir; sayı çipi yoktur.
  - Satır 30 px kalır; `density` yalnız öznitelik olarak yazılır.
- **Sihirbaz:** varsayılan yön Naif'te dikey kalır. `provideNaifWizardDefaults({ orientation: 'horizontal' })` UIStruct'ın varsayılanını verir.
- **Tema:**
  - `NaifThemeService` UIStruct'ın üyelerini alır. Varsayılan seçim sistemdir; UIStruct'ta koyudur.
  - Paletler saklanır ama çizilmez: Naif'in tek paleti vardır, `data-palette` yazılmaz.
- **Metric tile:** renkli kenar şeridi yoktur; durum, değerin rengindedir. Kartın kuralı da budur.
- **Avatar:** UIStruct'ın `accent` ve `accent-soft` tonları alınır, nötr çizilir. Accent yalnız etkileşimdir; 2. turda önerilen accent çerçeve geri alındı.
- **Eşik her parçada aynı:**
  - `NaifThresholds` `core`'dadır.
  - Aşmak, üstüne çıkmaktır; eşitlik aşmak sayılmaz (K-20). Bu kural progress, gauge ve heatmap'te birdir.
  - Heatmap `>=`'den `>`'ye döndü; özet sözü `atOrAbove` yerine `above` oldu.
- **Biçim:** Naif'in çıktısı geçerlidir (K-18): 1024 tabanında GB/TB ve üç hane. UIStruct'ın `digits`'i kabul edilir.
- **Yardımcı sınıflar ve Sass teması:**
  - `naif-text-*`, `naif-mono` ve `naif-sr-only` `base.css`'tedir ve yalnız token okur.
  - `@akcelik/naif/styles/theme` Sass'tan (`@use`, `@import`) çözülür.
  - `angular.json`'da ise yolun uzantısı gerekir (`theme.scss`), çünkü Angular'ın şeması uzantısız bir yolu reddeder.
- **İkon:**
  - UIStruct'ın adlarını, setlerini ve işaretlerini alır (durum, rozet, kip, sayı).
  - `lg` 20 px'tir; UIStruct'ta 18'dir. Ölçü token'dan gelir.
  - Beş üretici işareti eklendi.
- **Onay penceresi:**
  - UIStruct'ın servisi `NaifConfirmService` olur. Spec §17 korunur: başlık bir sorudur, odak Cancel'da açılır, geri dönüşsüz silmede nesnenin adı yazdırılır.
  - `confirmLabel` verilmezse outlet'in sözü kullanılır. O da yoksa buton "Confirm" der ve geliştirme kipinde uyarı yazılır.
- **Bilerek ayrı tutulanlar (sözlüğe eklendi):**
  - Context menu tetikleyicisinin `(menuSelect)`'i `(select)` olmaz. Bir yönergedeki `(select)` çıktısı, içindeki input'lardan kabaran native `select` olayını da yakalardı.
  - Datagrid toplu eyleminin `tone`'u (`default | critical`) onayın tonudur, durum sözü değildir.
  - Akışın `direction`'ı yönelim değil, akışın yönüdür.
  - Chart'ın `type`'ı grafiğin türüdür.
  - Tema seçicinin `tone`'u durduğu yeri söyler.
- **Sözcük sağlayıcıları:**
  - Ledger ve state-compare `Partial<…Text>` alır.
  - Tip düzeyinde verilen bir grup bütün olmalıdır; çalışırken anahtar anahtar birleşir.
  - K-59'un derin kısmi kalıbıyla birleştirilmeleri açık iştir.
- **Birleşim sırası:**
  - API raporu, değişmezlerden oluşan birleşimleri sıralı yazar.
  - Derleyicinin çıkarılmış birleşimi her derlemede başka sırayla yazması `check:package`'ı rastgele düşürüyordu.
- **Birincil giriş:**
  - Birincil giriş her girişi `export *` ile yeniden dışa açar; yalnız tip listesi (`export type { … }`) olabilir.
  - Core'un değerleri orada adıyla sayılınca paketleyici fıçıyı ayıklayamadı: `@akcelik/naif`'ten tek ad alan bir uygulama ilk sayfasında bütün kütüphaneyi yükledi (vitrinde 533 kB → 1.7 MB).
  - `check:package` bu kuralı sınar.
- **Alınmayanlar (açık):**
  - Ağacın içerik kipli düğümü (`strct-tree-node`).
  - `StrctNav` / `StrctNavItem`.
  - İç panellerin `(close)`'u (`strct-cascade-column`, `strct-menu-panel`).

  K-60 hepsini ister; bunlar 3. turdadır.
- **Bakılacak:** kabuğun çekmecesinin çevresinde 900 px'te ince bir zemin payı kalıyor (vitrinde Şekil G).

**K-66 — UIStruct uyumu, 3. tur: yüzeyin geri kalanı.** (K-61'in 3. turu; birleştirme sırası J, K, L, I)
Kapsam, UIStruct 7.27.1'in bütün public yüzeyinin Naif'in API kaydıyla ad ad karşılaştırılmasından çıktı: her bileşen, girdi, çıktı, yuva, üye, tip, değer, fonksiyon ve sabit. 7.28.0 API eklemedi. Ad değişiklikleri CHANGELOG'da, görünüşün UIStruct'tan ayrıldığı yerler `naif-gecis.md`'de.
- **Ağaç içerikle yazılır** (`naif-tree-node`):
  - Ağaç, yazılan düğümleri veri olarak okur ve `nodes` ile aynı kodla çizer: tek `role="tree"`, düz satırlar, `aria-activedescendant`. `nodes` verilirse o kazanır.
  - Yazılan düğümün `id`'si yoktur (UIStruct'ta da yok); anahtarı üretilir, seçimi `active` söyler.
  - Başka bir bileşenin görünümünde tanımlanıp ağaca konan düğümler bulunmaz (içerik sorgusu görünüm sınırını geçmez).
- **Kabuk:** yuvalar UIStruct'ın sırasıyladır: atlama bağlantısı, header, state ribbon (tam genişlikte bir satır), içerik, footer. Bölgeler yazıldıkları sırada değil, bu sırada çizilir.
- **Kabuğun çekmecesi (K-52'yi değiştirir):**
  - Çekmece çubuklara, raya, şeride ve pencerenin kenarına yaslanır; paspartusu yalnız içeriğe bakan yanındadır.
  - Paspartu katmanı altındaki içerikten ayırır, kabuğun kendi yüzeylerinden değil. Dört yandaki zemin şeridi kazara kalmış bir pay gibi okunuyordu (K-65'in bakılacağı).
  - `naif-drawer` değişmez: pencereden bir paspartu içeride durur.
- **Sihirbaz:** varsayılan yuvası vardır. Adım ya da özet olmayan içerik, yazıldığı yerde, her adımda bölmede görünür.
- **Alert bar:**
  - Bir banttır; toast ya da katman değildir. Tek bir `naif-alert` çizer.
  - Rengi ve işareti listedeki en kötü uyarınındır. Sonda türlerin defteri (en kötüsü önce) ve sayfa düğmeleri durur. Okunan tür accent'in soluk plakasındadır, çünkü etkileşimin yeridir (K-8).
  - İlk açılışta en kötü uyarı gösterilir. Yeni bir kritik hemen ve bir kez söylenir.
- **Servisler:** UIStruct'ın adları: `NaifHotkeysService`, `NaifWindowService` (K-61 kural 1; eski adlar kalmaz). Pencere `title` alır, `heading` uyum adıdır.
- **Duyurucu (`NaifAnnouncer`):**
  - Bağlamı olmayan duyurular (reorder) duyurucudan geçer.
  - Parçanın bağlamındaki canlı satırlar (grid, grafik, toast) yerinde kalır: bağlamlarındadırlar ve sunucuda çizilirler.
  - Açık bir modal varken duyuru bölgeleri modalın içine taşınır, çünkü sayfanın geri kalanı etkisizdir.
- **Knob:** `status` yayı ve çentiği durum token'larıyla çizer; `accent` varsayılan kalır, çünkü knob bir kontroldür. `thickness` alınır, çizilmez.
- **Boyut:**
  - cascade-select, input-mask, datepicker, datetime-picker, color-picker ve tree-select `size` alır.
  - Tek başına plaka çizen kontroller K-63'teki gibidir; cascade-select onlara katılır. Seçiciler alanın içinde boyutlanır.
- **Watermark `fontSize`:** en yakın yazı rolüne çevrilir; yeni bir boyut uydurulmaz.
- **Bölünmüş düğme:**
  - Spec §7'nin bölünmüşüdür: iki primary plaka, 1 px aralıklı. `solid` dolgu getirmez (K-7).
  - Menüden seçilen öğe kendi `action`'ını çalıştırmaz; UIStruct'ta da öyledir.
- **Overlay:** `right` ve `left` sağdan sola aynalanır; UIStruct'ta fizikseldi (D-3, K-27). Varsayılan aralık paspartudur.
- **Menü:**
  - Dropdown'ın paneli public `naif-menu-panel` olur; ikinci bir panel yazılmaz. Bir öğe, çizildiği menünündür.
  - Sayfadaki (inline) bir menü, üstünden geçen işaretçiye odağı vermez; okur bir alana yazıyor olabilir. Okur menüye girince odak ve alt menü işaretçiyi izler.
- **Kademeli seçim:** panel `naif-cascade-column` ile çizilir; sütunun CSS sınıfları onun adını taşır.
- **Sözcük sağlayıcıları:**
  - Her `provideNaif…Text` derin kısmi alır (`NaifTextPart<T>`, core) ve anahtar anahtar birleşir.
  - K-65'in açık işi böylece kapandı.
- **Geliştirme denetimleri:**
  - UIStruct'ın `strctCheckHostInputs`'u alert, badge, status-dot ve tag'de çalışır. Kardeşinin girdisiyle yazılmış bir parça (`<naif-badge variant="warning">`) geliştirme kipinde söylenir.
  - Görüntü denetimi yardımcı olarak vardır ama bağlanmadı, çünkü Naif'in konak görüntüleri UIStruct'ınkinden farklıdır.
- **Alınmayanlar:**
  - Spinner ve skeleton (K-61 kural 6).
  - UIStruct'ın öneksiz sızmış adları (`parseAnsi`, `lockBodyScroll`, `DgItem`, `__qrInternals` …): tasarlanmış API değildir.
  - `STRCT_ICON_DEFS` ve `STRCT_ICON_DERIVED_DEFS`: UIStruct dışa açmaz, yalnız ikon adının tipinde vardır.
  - Yalnız şablonun ya da üst parçanın kullandığı üyeler:
    - `onKeydown`, `isDisabled`, `template`, `setActive`;
    - ağacın düğümleri sürmek için açtığı üyeler;
    - datagrid'in yapılandırma nesnelerinin hesaplanmış yansımaları.
  - Yaşam döngüsü kancaları: Naif `DestroyRef` kullanır.

  Yüzey karşılaştırmasında UIStruct'tan geriye yalnız bunlar kalır.

**K-67 — UIStruct'ın spinner'ı ve öneksiz tema değişkenleri.** (K-61 kural 6'yı spinner için değiştirir)
Bir göç provası yapıldı: UIStruct üzerine yazılmış bir uygulama yalnız önek değişimiyle Naif'e taşındı ve derlendi. Prova iki boşluk buldu. `strct-spinner`'ın karşılığı yoktu, çünkü kural 6 onu almamıştı. Uygulamanın kendi stilleri de UIStruct'ın öneksiz tema değişkenlerini (`--b1`, `--t2`, `--space-2`, `--text-xl` …) okuyordu; Naif bunları tanımlamadığından o stiller boş kalıyordu.
- **Spinner (`naif-spinner`):**
  - Bir uyum adıdır. UIStruct'ın girdilerini (`size`, `label`, `caption`) ve `NaifSpinnerSize`'ı alır.
  - Dönen çark çizilmez (§19). Gövde Naif'in yükleme çizgisidir, kendi küçük kutusunda: sm 28 × 14, md 48 × 24, lg 64 × 36. Ölçüler aralık ve ikon token'larındandır.
  - Her yükleme işareti gibi `--nf-delay-loading` (400 ms) bekler, bu sürede yerini korur: görünmez, söylenmez, satır kımıldamaz. `delayed`, loading-line'daki gibidir.
  - Bir söz (`caption`) verilirse çizginin üstünde durur, çizgi sözün genişliğince uzanır. Söz adı da olur.
  - İçeriğin yeri konuşabiliyorsa durum bileşeni tercih edilir; spinner küçük bekleyişler içindir.
  - Skeleton yine alınmaz.
- **Tema değişkenleri:**
  - UIStruct 7.27.1'in bütün öneksiz tema değişkenleri Sass temasında tanımlanır (`@akcelik/naif/styles/theme`, UIStruct'ın kendi yolu; dosyası `styles/uistruct.css`). Her biri aynı işi gören Naif token'ını gösterir. naif.css onları yüklemez; Naif'in kendi bileşenleri okumaz.
  - Yeni değer yoktur:
    - Renkler token'dır, temayı kendiliğinden izler.
    - Köşe 0'dır.
    - Gölge yoktur; katman gölgeleri paspartudur (K-9).
    - Durumun dolgusu yoktur, yalnız hatanın plakası vardır (K-8).
    - Pasiflik renktir (`--disabled-opacity: 1`).
    - Yazı boyları Naif rollerinin boylarıdır ve 12 px'in altına inmez.
    - Aralıklar aynı adımlardır; kontrol ve ikon ölçüleri Naif'inkidir.
  - z merdiveni UIStruct'ınki gibi kalır: uygulamanın kendi katmanları verdiği sırayı korur.
  - Paletler (`data-palette`) ve 6.x görünüşü (`data-visual`) alınmaz: tek bir Naif vardır.
  - `npm run check:package`, theme.scss'in kullandığı dosyaların pakette olduğunu ve naif.css'in bu değişkenleri yüklemediğini denetler.
- **Prova:** önek değişimi, derleme ve okunan değişkenlerin sayımı uyumun ölçüsü olarak kalır. Sonuçları depoya girmez.

**K-68 — UIStruct uyumunun dört küçük açığı.** (K-66'nın açık bıraktıkları; K-66'yı iki yerde değiştirir)
- **Alert'in düzeni bir satırdadır, konak bir bloktur:**
  - UIStruct'ta düzen iç bir satırdadır ve konak `block`'tur. UIStruct, sayfanın aralık için uyarıya `display: block` vermesine bilerek izin verir. Naif'te düzen konaktaydı; böyle yazılmış bir sayfa satırı bozardı. Düzen `naif-alert__row`'a taşındı.
  - Geniş yerde satır tektir: cümle kalanı alır ve içinde sarar, eylemler ve × sonda durur.
  - 560 px'ten dar bir yerde (alert-bar'ın eşiği) işaret, etiket ve × ilk satırda kalır. Cümle altında sarar, eylemler onun altına, sona iner. İşaret ve ×, cümlenin ortasında değil, ilk satırının hizasında durur. Önceden × tek başına bir satıra düşüyordu.
  - Uyarı verildiği genişliği alır (`container: naif-alert / inline-size`). İçeriğine göre daralan bir kabın içinde kendi genişliği verilmelidir.
- **Görüntü denetimi bağlandı (K-66'yı değiştirir):** UIStruct'ın bağladığı üç yerde, Naif'in kendi konak düzenleriyle çalışır.
  - alert `block`, alert-bar `block`;
  - state-ribbon `flex`, kabuğun ızgarasında `grid`.
  - `display: none` ile bilerek gizlenmiş konak için bir şey söylenmez.
- **Yazılan ağaç düğümünün `id`'si (K-66'yı değiştirir):**
  - `naif-tree-node` artık bir veri düğümünün alanıyla aynı adı taşıyan `id` alır. UIStruct'ta yoktur; bir eklemedir.
  - Her güncellemede düğümlerini yeni nesnelerle yeniden çizen bir sayfada satır açık, seçili ve odakta kalır (§14).
  - `id` öğeye konmaz: sayfanın kimlikleri kendisinindir. Verilmezse anahtar bileşenle yaşar.
- **`anchorRect` ile açılan menü:**
  - Öğesi olmayan bir menüde, bağlandığı kutuya yapılan basış açan düğmenindir; dışarısı sayılmaz.
  - Açan düğmeye yeniden basınca karar düğmenin tıklamasınındır. Önceden basış menüyü kapatıyor, tıklama yeniden açıyordu.
  - Kural katmandadır: basış almayan (`pointer-events: none`) bir bağ öğesi kutusuyla sayılır.

**K-69 — Çalışma zamanında göç provası: UIStruct uygulamasının kendi testleri.** (K-61'in sınaması; geçiş belgesindeki iç sınıf satırını tersine çevirir)
Prova bir adım ileri götürüldü. UIStruct üzerine yazılmış bir uygulama yalnız önek değişimiyle Naif'e taşındı ve kendi birim testleri Naif'le çalıştırıldı. UIStruct'la hepsi geçen testlerin bir kısmı Naif'le düştü. Düşenlerin çoğu iki yerden geliyordu: testler (ve uygulamanın birkaç stili) UIStruct'ın iç sınıflarına uzanıyordu, bir kısmı da gerçek davranış farkıydı. Her biri UIStruct'ın kaynağıyla okundu. UIStruct'ın davranışı makulse ve bağlayıcı bir kural yasaklamıyorsa alındı. Yasaklıyorsa Naif'inki kaldı ve uygulamanın uyarlayacağı yer olarak geçiş belgesine yazıldı.
- **Uyum sınıfları (geçiş belgesinin iç sınıf satırını tersine çevirir):**
  - Uygulamanın uzandığı bir UIStruct iç sınıfı (`strct-dg__sortbtn`, `strct-tnode__label`, `strct-wiz__foot` …) önek değişimiyle, aynı işi gören Naif öğesine ikinci sınıf olarak eklenir. Naif'in kendi sınıfları yerinde kalır. Bir değiştirici (`--critical`) UIStruct'taki koşulla bağlanır.
  - Uyum sınıfı yalnız bir kancadır: hiçbir Naif stili onu okumaz, görünüşü değiştirmez.
  - Bir sınıf için öğe uydurulmaz. Naif'te o işi gören öğe yoksa sınıf da yoktur. Tek istisna modalın çerçevesidir: sayfaların kuralları `__overlay > __dialog` diye yazıldığı için `naif-modal__overlay` eklendi. Hiçbir şey çizmez (`display: contents`).
  - Uyum sınıfları bir ana sürüm boyunca kalır; README bunu yazar. Bileşenin öteki `naif-*` sınıfları public değildir.
  - Aileler: datagrid (`naif-dg`, `naif-dg__*`), ağaç (`naif-tnode__*`, `naif-icon__badge`, `naif-icon__mode`), kabuk (`naif-vnav__*`, `naif-header__drawer-toggle`, `naif-header--accent`), section-menu, pencere yuvası, ürün değiştirici (`naif-ps`), durum şeridi (`naif-ribbon`), komut paleti (`naif-cmdp`), sohbet, buton (`naif-btn--primary`, `--flat`, `--link`), wizard (`naif-wiz__*`), select (`naif-sel__*`), input-otp, kart, liste (`naif-li__*`), boş durum, metric-tile, ikon, dropdown öğesi (`naif-dd__*`), akordeon, durum noktası (`naif-dot--*`, `naif-dot__sr`), hero, login, flow, badge, alert, input (`naif-control--mono`), progress (`data-marker`).
  - Her sınıfın doğru öğede durduğunu `src/uistruct-classes.spec.ts` ile ailelerin kendi spec'leri denetler.
- **Modal yalnız açıkken çizilir:**
  - UIStruct'taki gibi kapalı modal sayfada iz bırakmaz. Dialog, başlığı ve gövdesi açılınca çizilir, kapanınca kalkar.
  - `<dialog>` `role="dialog"` taşır.
  - Hiçbir yüzeyin içinde olmayan bir Esc en üstteki modalı kapatır; UIStruct'ın Esc'i de belge düzeyindeydi. Bir dialog, menü, liste kutusu, ağaç ya da popover içindeki Esc o yüzeyindir.
- **Alan, tuttuğu kontrolü adlandırır:**
  - Segmented, radio grubu, switch, checkbox ve grid bir alanda yazıldığında alanın etiketi onları `aria-labelledby` ile adlandırır. İpucu ve hata `aria-describedby` ile tanımlar. Switch ve checkbox kendi sözünü adda tutar.
  - Naif'in alan kontrolü olmayan bir şeyi tutan alan plaka çizmez.
  - Geliştirme uyarısı yalnız `naif-input` olmadan yazılmış native bir `input`, `select` ya da `textarea` için konuşur.
  - Native `input` ya da `textarea`'nın `placeholder`'ı ya da `title`'ı son çare ad sayılır (HTML-AAM).
- **UIStruct'tan alınan davranışlar:**
  - Select bir seçeneği işaretçinin basışıyla (`mousedown`) seçer; ardından gelen tıklama bir şey yapmaz.
  - Tooltip, öncesinde pointer olayı gelmemişse `mouseenter` ve `mouseleave`'i de sayar.
  - Datagrid:
    - `editor: 'select'`, kütüphanenin select'ini açar.
    - Sıralanmış başlık yalnız kendi adını okur. Ok stille çizilir.
    - Hızlı filtreler `role="searchbox"` taşır; searchbox ve filter-bar da öyle.
    - Tek sayfaya sığan sayfalı grid'in alt bilgisi sayıyı adıyla söyler ("2 rows"), aralığı değil: "1–2 of 2" aynı şeyi iki kez söyler. Birden çok sayfada aralık kalır (§12); sayfa düğmeleri yerinde durur.
  - Ağaç:
    - Öğesine `[attr.aria-label]` ile bağlanan ad `role="tree"`'ye taşınır.
    - `hasChildren: true` iken `children: []` dal kalır.
    - Bir satırdan gönderilen tuş o satırındır.
  - Kabuk:
    - Genişliği henüz ölçülmemiş kabuk, katmanını pencerenin medya sorgularından alır.
    - Bir gezinme bittiğinde açık çekmece her genişlikte kapanır.
    - Yalnız ikonlarla çizilen ray, satırlarını etiketleriyle adlandırır (`aria-label` ve tooltip). Bu, ray daraltıldığında da, 720'nin altında kabuğun kolonunda da geçerlidir. UIStruct bunu `title` ile yapıyordu (K-13).
  - Ürün değiştiricide satırın durumu bir durum noktası ve sözdür.
  - File, alan dışında kendi istemiyle adlandırılır.
  - Metric-tile'ın sözleri arasında, description-list'te de terimle değeri arasında görünmez bir boşluk vardır; metin bütün okunur ("Etiket 1", "Where Gold-01"). Flex ve grid düzeni bu boşluğu çizmez.
  - Form kontrolleri yok olduktan sonra formun yazdığı değeri bırakır (Angular'ın NG0953'ü).
- **Naif'inki kaldı, uygulama uyarlar:** bağlayıcı kurallardan gelenler. Geçiş belgesinin 6. bölümünde tek tek yazılı.
  - Datagrid:
    - İlk kolon satır başlığıdır (`th scope="row"`, K-18). Ekran okuyucu her hücrede satırın adını da duyar; yalnız uyum için geri alınmaz.
    - Birden çok sayfalı grid'in alt bilgisi aralığı söyler; sayfasız grid'in alt bilgisi yoktur (§12).
    - Seçim kutusu satırın adını söyler (§12).
  - Gerekçeli pasiflik `aria-disabled` ve Naif tooltip'iyle verilir, `disabled` ve `title` ile değil (K-13).
  - Ağaç:
    - Sanallaştırılmış ağaçta odak kapta kalır (§14).
    - Düğümün durumu adın içinde okunur.
    - Ağaç düzdür; düğüm sarmalayıcısı yoktur.
  - Wizard'ın adımları bir kez kurulur ve gizlenir, yazılan kaybolmasın diye.
  - Segmented'ın seçenekleri native radio'dur (K-8, K-33). Tag ve liste öğesinin basışı native butondur.
  - Yükleme sözü 400 ms sonra görünür (§19).
  - Renk durumdur: ürünün tonu, badge'in tonu ve metric-tile'ın rayı çizilmez (K-55).
  - UIStruct'ın kaynak dosyalarını ya da iç değişkenlerini (`--b1`, `--acc-m`) okuyan testler taşınmaz.
  - Datagrid'in `editorOptions`'ı `readonly` dizi döner.
- **Teşhisler:**
  - Uygulama, geliştirme uyarısı veren testi düşürür. Doğru UIStruct kullanımında konuşan bir uyarı Naif'in hatasıdır ve düzeltildi (alan, buton, kabuk).
  - Gerçek bir kusur bulan uyarı kaldı: hiç adı olmayan select, number ya da tablo hücresindeki input; `finishLabel`'ı olmayan wizard. Uyarı, sayfadaki ilk adsız kontrolü öğesi ve onu bulduran öznitelikleriyle söyler (`<naif-select formcontrolname="action">`).
  - Bileşik bir kontrolün öğesine yazılan ad (`aria-label="…"` ya da `[attr.aria-label]`) orada hiçbir şeyi adlandırmaz. Uygulamalar onu UIStruct'ta böyle yazmıştı ve tetikleyici adsız kalıyordu. Naif adı kontrolün odak alan parçasına taşır; kontrolün kendi adı (`ariaLabel`) varsa ona dokunmaz. Kural `NaifFieldControl`'dadır ve select, combobox, number, datepicker gibi native kontrolünü içinde tutan her kontrole uyar. Ağacın kuralıyla aynıdır.
  - Select'in `listLabel`'ı alan dışında, `ariaLabel` yoksa tetikleyiciyi de adlandırır; `ariaLabel` de listeyi adlandırır.
  - Bir uyarı, iletisine göre bir kez söylenir. Test kurulumu `beforeEach` içinde `ɵnaifForgetWarnings()` çağırırsa her dosya kendi uyarısını görür.

**K-70 — Tarayıcıda göç provası: UIStruct uygulaması Naif'le açıldı.** (K-61'in sınaması; K-42'nin "Dar" maddesini değiştirir)
Prova bir adım daha ileri götürüldü. UIStruct üzerine yazılmış bir uygulama yalnız önek değişimiyle Naif'e taşındı, geliştirme derlemesiyle tarayıcıda açıldı ve her sayfası UIStruct'lı derlemesiyle yan yana karşılaştırıldı: ekran görüntüsü, konsol, axe, 320 px. Arka ucun yerinde her isteğe boş bir yanıt veren küçük bir sunucu vardı. Birim testlerinin göremediği altı kırık çıktı; altısı da Naif'teydi ve düzeltildi.
- **Kabuğun gövdesi:**
  - UIStruct'ın kabuğu başlık, şerit ve alt bilgi dışındaki her şeyi bir flex satırına (`strct-shell__main`) koyar. Uygulamalar yan çubuğunu ve içerik kolonunu bu satıra kendi sarmalayıcılarıyla yazar. Naif yalnız doğrudan çocuk olan bölgeleri ızgaraya yerleştiriyordu; sarmalayıcılar ray ve navigator kolonlarına düşüyor, içerik kolonu boş kalıyordu.
  - Kabuğun varsayılan içeriği artık bir gövde öğesindedir (`naif-shell__body`). Gövdede doğrudan bir içerik bölgesi (`[naifShellMain]` ya da düz `<main>`) duruyorsa gövde kutusuzdur (`display: contents`) ve bölgeler ızgaranındır; Naif'in kendi kabuğunda hiçbir şey değişmez. Durmuyorsa gövde UIStruct'ın satırıdır: barın altında, bütün kolonlar boyunca, çocukları uygulamanın verdiği ölçülerle yan yana.
  - Ayrım CSS'tedir (`:has()`), sunucu çiziminde de geçerlidir. Kabuğa konan bir modal ya da palet gövdeyi satıra çevirmez; ölçüt içerik bölgesinin yokluğudur.
  - Bu satırda navigator nerede yazılmışsa 1080 px altında çekmecedir: satırın üstüne serilir, örtü kabuğundur, odak içinde kalır.
  - Ad: `strct-shell__main` önek değişimiyle `naif-shell__main` olur; bu ad Naif'te içerik bölgesinindi. K-60 gereği ad UIStruct'ındır: gövde öğesi onu kanca olarak taşır, Naif'in içerik bölgesi `naif-shell__content` olur. Sınıflar public değildir (README); değişiklik CHANGELOG'dadır.
- **Sayfanın yüksekliği:** UIStruct'ın temel stili `html, body { height: 100% }` verirdi; kabuk ve giriş sayfası pencereyi bununla doldururdu. Naif'in kabuğu kapsayıcısını doldurur. UIStruct'ın yolu olan Sass teması (`styles/theme`) bu kuralı `uistruct.css`'te verir. `naif.css` vermez: belge olarak kayan bir Naif sayfasında yapışkan öğeleri ilk ekranın sonunda bırakırdı.
- **Tema:** saklanmış bir seçim yoksa `NaifThemeService` sistemi izler, UIStruct'ınki gibi. Sayfanın yazıldığı `data-theme` (açılıştaki parlamaya karşı) yalnız sorulacak bir sistem olmayan yerde, sunucuda karar verir. Önce öznitelik bir seçim sayılıyordu ve uygulama koyuya kilitleniyordu.
- **İkon butonu:** UIStruct'ta `iconOnly` yalnız kare dolgudur; ikon butonun içine yazılır (`<naif-icon>`). Naif içeriği butonun adı sayıp gözden gizliyordu; bu biçimde yazılmış her ikon butonu boştu. Buton kendi ikonunu çiziyorsa (`icon`) içerik kulak içindir; `icon` yoksa içerik ikonun kendisidir ve çizilir.
- **Dar liste (K-42'nin "Dar" maddesi):** UIStruct'ın listesi dar kapta yalnız meta'yı alta indirir, sondaki öğe başlığın satırında kalır. Naif ikisini de indiriyordu; 400 px'ten dar bir yan kartta her satır iki satır oluyordu. Eşik Naif'inki kalır (400 px); davranış UIStruct'ınkidir: bilgi alta iner, eylem başlığın satırının sonunda kalır.
- **Datagrid'in katmanları:** yapışkan başlık ve tutulan kolonlar datagrid'in içinde katmanlanır (`isolation: isolate`); önce açık bir çekmecenin örtüsünün üstüne çıkıyordu. Menüleri ve seçicileri üst katmandadır, etkilenmez.
- **Radio grubunun tanısı:** `2` ile `"2"` uyarısı çizimden sonra bakar (`afterRenderEffect`). Sonradan çizilen bir katmanda `@for` ile yazılmış radio'lar girdileri atanmadan listede olabiliyordu; okuma Angular'ın NG0950 hatasını veriyordu.
- **Korunanlar (uygulama uyarlar, geçiş belgesi §6):**
  - Yerleşik bir ikon adına yapılan kayıt yok sayılır ve geliştirmede uyarılır. UIStruct onu eziyordu; provadaki kayıt 24'lük ızgarada çizilmişti ve 16'lık kutuda taşıyordu.
  - Başlığın ve ürünün tonu alınır, çizilmez (K-55, renk durumdur).
  - Datagrid'de aynı kimliği taşıyan iki satır geliştirmede uyarılır.
  - Adsız kontroller ve `finishLabel`'ı olmayan sihirbaz uyarılmaya devam eder (K-69).
- **Sonuç:** uygulamanın bütün sayfalarında kabuk pencereye oturur; 1440 ve 320 px'te yatay taşma yoktur; axe'te Naif'e ait ihlal kalmadı (UIStruct'lı derlemenin iki kontrast ihlali Naif'te yoktur); konsolda Naif'ten gelen hata yoktur, uyarılar yukarıdaki korunanlardır.
- **Denendi:** kabuk, buton, tema ve radio için birim testleri; Chrome'da iki derlemenin yan yana ekran görüntüleri, axe ve 320 px; vitrin `npm run verify` ve görsel karşılaştırmayla.

**K-71 — 1.2.0'ın uyum incelemesi: dokuz açık.** (K-61'in sınaması; spec §14'ün ve D-1'in ekran okuyucu örneklerini değiştirir)
UIStruct üzerine yazılmış uygulama 1.2.0'la yeniden ölçüldü. Ölçülenler yüzey, üretim derlemesi, tarayıcı ve uygulamanın kendi testleriydi.
- **Ölçüm:**
  - Yüzeyde kullanımların %99,8'i yalnız önek değişimiyle çalışır; kalanlar aracın yanlış raporlarıdır.
  - Üretim derlemesi uyarısızdır ve ilk yükü UIStruct'lı derlemeden küçüktür.
  - Sayfalar K-70'teki gibi oturur.
  - Testlerde düşenlerin çoğu testin DOM varsayımıdır ya da Naif'in bilinçli bir kuralıdır (geçiş belgesi §6).
  - Testlerin ve kaynağın arkasında Naif'in dokuz açığı çıktı; dokuzu da burada kapanır.
- **Biçim pipe'ları:** UIStruct'ın pipe'ları `new` ile kurulabilir; Naif'inkiler `LOCALE_ID`'yi alanda `inject()` ile istediği için enjektör dışında NG0203 veriyordu. Pipe sayfanın dilini enjektör varsa alır; yoksa `Intl` çalışma ortamınınkini kullanır.
- **`selectRowFor`'un argümanı:**
  - UIStruct satırın kimliğini verir; Naif satırın adını veriyordu. Aynı ad başka bir anlam taşıyordu: kimlikle satır arayan bir uygulama fonksiyonu ancak tesadüfen doğru söylüyordu.
  - Artık iki argümanı vardır: `(id, name)`. Önce kimlik gelir: `rowId` değeri, o yoksa ya da başka bir satır almışsa satırın sıradaki yeri (1'den). Sonra ad gelir.
  - Naif'in varsayılan sözü adı söyler ("Select web-01"). Tek argümanlı eski bir fonksiyon derlenir ve kimliği alır.
- **Aynı adlı satırlar:**
  - İlk kolonu aynı olan satırların kutuları aynı adı alıyordu; aynı sunucunun iki portu ekran okuyucuda ayırt edilemiyordu.
  - Varsayılan ad artık tutulan satırlar arasında tektir. Adı paylaşan satırlar, onları birbirinden ayıran sonraki kolonların sözünü ", " ile alır. Sıra kullanıcının kolon sırasıdır; gizlenen kolon okunmaz.
  - Hepsinin paylaştığı bir kolon atlanır: uzunluk katar, fark katmaz.
  - Hiçbir kolon ayırmıyorsa satırın görünen sıradaki yeri eklenir ("web-01, row 3").
  - Adlar veri ya da kolon değişince bir kez hesaplanır. Canlı güncelleme seçimi ve odağı bozmaz.
  - Uygulamanın verdiği `rowName` olduğu gibi kalır.
- **Başlığın araçları:** başlığın düz butonlarının sessiz mürekkebi, başlıktan açılan katmanlara (menü, popover, dialog) sızıyordu. Bu katmanlar üst katmanda çizilir ama öğeleri başlığın içinde durur. Kural artık bir katmanın (`.naif-layer`) içinde işlemez.
- **Toast'lar okunur:**
  - Her toast içeriğiyle birlikte `role="status"` olarak ekleniyordu. Sözleriyle birlikte gelen bir canlı bölge her ekran okuyucuda okunmaz. Köşedeki yığın da boşken gizlidir.
  - UIStruct'ın yığını `aria-live` taşır, ama Naif'te yığın ilk toast'la aynı anda kurulabildiği için bu yetmezdi.
  - Toast'ları artık `NaifAnnouncer` okur. Onun satırı sayfada her zaman durur; açık bir modal varsa onun içine geçer. Okuma kibardır, kritik toast araya girer.
  - Toast'un kendi rolü yoktur; böylece hiçbiri iki kez okunmaz.
  - Süren iş söylenmez; `update()` onu bitirdiğinde sonucu söylenir (§18).
- **Ağacın sözleri (§14'ün ve D-1'in örneklerini değiştirir):**
  - Satırın meta'sı, tag'i ve sayısı görünür ama sinyalin `aria-hidden`'ı altında kalıyordu. Artık durumdan sonra, çizildikleri sırayla söylenir. Durumun söylediği bir söz yinelenmez.
  - Kapalı dal içindekileri sayıyla söyler: ", 1 issue inside", ", 2 unknown inside". Sayı, alttaki watch ve critical nesnelerin her derinlikteki toplamıdır. Bir düğümün `rollup`'ı ile çocukları aynı nesneleri anlattığı için toplanmaz; büyük olanı alınır. Sayı `naifTreeIndex`'te, veri değişince bir kez hesaplanır.
  - Yeni sözler `issueInsideCount` ve `unknownInsideCount`'tur (isteğe bağlı). Kendi `issueInside`'ını vermiş bir uygulama kendi sözünü duymaya devam eder.
  - Durumların sırası UIStruct'ınkidir: erişim, mod, güç, sağlık. Ulaşılamayan bir makinenin gücü bilinemez; önce o söylenir.
  - Örnek: ", Memory 74%, 1 issue inside, Gen 2, Reboot required".
  - Halka sayı çizmez; renk durumdur.
- **Yalnız tooltip'te duran açıklamalar:**
  - Pencerenin denetimlerinin ipuçları (`minimizeHint`, `maximizeHint`, `restoreHint`, `closeHint`) artık denetimin `aria-description`'ında da durur.
  - Lejantta açıklamalı bir satır da açıklamasını taşır: buton olan satırda `aria-description` olarak, düz lejantta değerden sonra gizli bir söz olarak. Pasif satırın gerekçesi de aynı yolla taşınır.
  - Native `title` yine yoktur (K-13).
- **Kapasitenin adı değişmez:**
  - UIStruct'ın `strctBytes` pipe'ı 1024 tabanını IEC adlarıyla yazar ("1.5 GiB"). Naif aynı sayıyı Windows'un yazımıyla yazar ("1.50 GB", §9, K-18).
  - İsteğe bağlı bir IEC seçeneği düşünüldü ve eklenmedi. Provadaki uygulamanın kendi birim kuralı da 1024 tabanını "GB" diye yazar; GiB isteyen tek şey eski bir testiydi. Seçenek, bir değerin iki yazımını açardı.
  - Geçiş belgesi §2'de yazılıdır.
- **Geçiş belgesi:** eksik iki satır eklendi: datagrid'in seçili sayısının yeri (seçim bandı) ve `naif-table`'ın ilk kolonunun `th` olması. Toast, pencere ipucu ve kapasite satırları güncellendi.
- **Görünüş:** yalnız bir yerde değişir: başlıktan açılan katmandaki düz butonlar kendi mürekkeplerine döner.
- **Denendi:** biçim, kabuk, toast, pencere, lejant, datagrid ve ağaç için birim testleri (başlık testi düzeltme olmadan düşer); kütüphanenin bütün testleri; vitrin `npm run verify`.

**K-72 — Geçişin altı isteği.** (K-61'in sürmesi; spec §17'nin pencere genişliklerine `xl`'i ekler, K-38'in ve K-71'in birer satırını değiştirir)
UIStruct üzerine yazılmış uygulama, geçişe başlamadan önce önek değişimiyle 1.3.1'e taşındı ve kendi testleri koşuldu. Geriye Naif'in altı açığı kaldı; altısı da burada kapanır.
- **Saklanan seçimler taşınır:**
  - UIStruct tablonun kolonlarını `strct-dg:<key>` altında, temayı `strct-theme`, paleti `strct-palette` altında saklar. Naif kendi anahtarlarını okuduğu için önek değişimiyle geçen bir uygulamada her kullanıcının kurduğu düzen ilk açılışta sessizce sıfırlanıyordu.
  - Naif'in anahtarı yoksa UIStruct'ınki okunur, Naif'inkine yazılır ve silinir; bir kez, kendiliğinden. Uygulama bir şey çağırmaz.
  - Biçim aynıdır (`widths`, `hidden`, `order`, `sortKey`, `sortDir`). Okunamayan bir kayıt yerinde kalır ve hiçbir şey geri yüklenmez; düzen bozulmaz. Naif'in kendi kaydı varsa o kazanır, eskisine dokunulmaz.
  - UIStruct yoğunluğu ve kabuğu saklamıyordu; onlarda taşınacak bir şey yok.
  - Açılış betiği değişmedi: betik ve saklanan anahtarlar yalnız ana sürümde değişir (README, K-35). Geçişten sonraki ilk açılışta tema Angular başlayınca uygulanır; sonrakilerde betik önceden uygular.
  - Ortak okuma `core`'da `ɵnaifStored`.
- **Pencere genişliği (§17'ye ekler):**
  - `size="xl"` 1080 px'tir (`--nf-dialog-w-xl`, UIStruct'ın `xl`'i). Önceden token yoktu ve `lg` çiziliyordu.
  - Chromeless pencere sihirbazın genişliğidir: 200 px'lik adım listesi ve `lg` genişliğinde (880 px) bir form; toplamı `xl` eder. Özet formdan almaz, bütüne kendi 220 px'ini ekler (1300 px). Pencere yine ekranla sınırlıdır; dar ekranda sihirbazın kendi kapsayıcı sorguları özeti formun altına indirir.
  - UIStruct aynı kuralı kendi ölçüleriyle yazar: 232 + 864, özetle +280. Naif kendi sihirbazının ölçülerini kullanır; yeni değer yalnız `xl`'dir.
  - K-38'in "pencerenin 880 px'i" sayfa içindeki ve `size="lg"` pencereli sihirbaz için geçerli kalır. 880 px'te özetli bir sihirbazın formu 460 px'e iniyor, tablolu adımlar yana kayıyordu.
- **Açılış betiği dosya olarak:**
  - Betik paketin içinde `boot/naif-boot.js` olarak da durur. Satır içi betiğe izin vermeyen bir politika (`script-src 'self'`) onu uygulamanın varlıklarıyla kopyalar ve `<head>`'de yükler; her sürümde politikaya bir hash taşımak gerekmez.
  - Dosya `NAIF_BOOT_SCRIPT`'in kendisidir. `boot-check` kaynak dosyayı, `check:package` paketteki dosyayı ona bağlar. README iki biçimi de yazar; dosya da public yüzeydedir.
- **`singleLine` tabloda uzun değer kesilir:**
  - UIStruct'ta `singleLine` her gövde hücresini tek satırda tutar, sığmayanı üç noktayla keser. Naif'te yalnız sarılan kolonları tek satıra çekiyordu. Uzun bir yol, bir görev hatası ya da bir ileti kolonu genişletiyor, yan bölmeli tablo yana kayıyordu.
  - Artık değer hücresi kolonun verilmiş genişliğinde (px, em, rem, ch), verilmemişse 360 px'te kesilir. 360 UIStruct'ın ölçüsüdür; R-39'un 24ch'si gibi bir yerleşim tabanıdır, token değil. Yüzde bir üst sınır değildir. Kâğıtta yer varsa kolon yine genişler; sürüklenmiş kolon sürüklendiği yerden kesilir.
  - Kesilmez: seçim, detay ve açma okları, satırın eylemleri; grup, bölüm ve detay satırları; düzenlenen hücre (genişliğini korur). Hücredeki bağlantı butonu satırı uzatmaz, kendi üç noktasıyla biter. Alt satır da aynı biçimde kesilir.
  - Kesilen hücre tam metnini Naif tooltip'inde söyler (native `title` yok, K-13). Tooltip hücreye yalnız imleç ya da klavye üstündeyken bağlanır. Kaydırma alanında tek bir dinleyici vardır, Angular'ın dışında; büyük ya da sanallaştırılmış tablo bakılmayan hücre için bir şey ödemez. Klavye odağı bir satıra gelince satırın kesilmiş adı açılır, ağacın etkin satırı gibi.
  - Metin sayfada bütün durur: ekran okuyucu hücreyi tam okur, metin seçilir ve kopyalanır.
  - Sağdan sola tabloda üç nokta satırın sonundadır; soldan sağa yazılmış bir yol ya da cümle başından kesilir. Her değere kendi yönünü vermek kolonun hizasını bozardı.
  - K-42'nin "hiçbir şey üç noktayla bitmez" kuralı listenindir. Tablo varsayılanda yine sarar; kesme `singleLine`'ı seçen tablonundur.
  - Kurallar datagrid'in ilk stil sayfasındadır; ikincisi derlemenin 8 kB uyarı sınırını aşıyordu.
- **Arama kutusunun `clear()`'ı:** input'un değerini de aynı anda boşaltır. Pencere, sözü olan arama kutusunun Esc'ini kutuya bırakır; iki Esc arasında değişiklik algılaması koşmazsa ikinci Esc pencereye ulaşmıyordu.
- **Ağaçta kapalı dalın sorun sayısı görünür (K-71'in "halka sayı çizmez" satırını değiştirir):**
  - Kapalı bir cluster'ın altında kaç host'un sorunlu olduğu bir bakışta okunmalıdır. Sayı yalnız ekran okuyucuya söyleniyordu.
  - Halkanın 4 px yanında renksiz, mono bir sayı durur (12 px, `text-secondary`). Renk yine yalnız halkadadır; sayı mürekkeptir, yanındaki meta'dan bir ton güçlü. İkonun sayısı da glifin yanında mono bir sayıdır.
  - Sayı söylenen sayının aynısıdır (`NaifTreeEntry.issues`). Sinyal `aria-hidden` kaldığı için söz yinelenmez. Bilinmeyenler sayı almaz: bilinmemek bir alarm değildir. Okunamayan veride halka da sayı da çizilmez.
- **Geçiş belgesi §6:** testlerin takıldığı üç fark eklendi: kapalı akordeon ve popover içeriği sayfada `hidden` durur; atlanan sihirbaz adımı gizli bir sözle okunur; `[pane]` açıkken satırın ilk hücresi detay hücresidir. §2'deki `xl` satırı kalktı, chromeless satırı yeni genişliği yazar.
- **Görünüş:** `xl` ve chromeless pencereler genişler; ağacın kapalı dalında halkanın yanına bir sayı gelir; `singleLine` tabloda uzun hücre kesilir.
- **Denendi:** tablo, tema, arama kutusu, pencere ve ağaç için birim testleri; Chrome'da `singleLine` (240 px'lik kolon 240'ta, verilmemiş kolon 360'ta kesilir, 600 px'lik kâğıtta tablo yana kaymaz; sürüklenen kolonla kesim yer değiştirir; tooltip imleçte ve klavyede; sağdan sola); kütüphanenin bütün testleri; Chrome'da pencere genişlikleri (1440 px'te 440 · 640 · 880 · 1080, chromeless 1080, özetle 1300; 1100 px'te 1060) ve ağaç sayısının yeri; vitrin `npm run verify`.

**K-73 — Tam uyumdan fazlası.** (K-61'in sürmesi; spec §17'nin kaydırma satırını dropdown için değiştirir, K-71'in bayat ağaç kuralını ve K-70'in çekmece eşiğini vertical nav'lı kabukta değiştirir)
UIStruct üzerine yazılmış uygulama 1.4.0'la yeniden ve derinlemesine denendi. Ölçüt "uygulamanın dayandığı her davranış Naif'te aynı ya da daha iyi" oldu. Testlerin göremediği bozan farklar ve eksikler kaynakta doğrulandı; hepsi burada kapanır.
- **Bir kural: sayfanın verdiği boş dize susar.**
  - UIStruct'ta `emptyText=""`, `unlinkedText=""`, `placeholder=""` "hiçbir şey söyleme" demekti. Naif boş dizeyi verilmemiş sayıp kendi sözünü yazıyordu ("No rows…", "not wired").
  - Artık verilmeyen metin Naif'in sözünü alır, boş dize susar. Tablo boş durumun yerini korur ama bir şey çizmez ve söylemez. Kolonun `emptyText: ''`'i hücreyi boş bırakır.
  - Bir öğenin adı ya da düğme etiketi olan metinler varsayılanını korur (`resetLabel`, `searchPlaceholder`, `dropLabel` …), öğe adsız kalmasın. Komut paletinde boş `loadingText` yükleme çizgisini tek başına bırakır; boş `placeholder`'lı satır içi düzenlemenin düğmesi `editLabel` adını taşır.
  - Bu metin girdilerinin türü `string | undefined` olur. Şablondan bağlayan sayfa için bir şey değişmez.
- **Retry yalnız biri dinliyorsa çizilir.**
  - UIStruct'ta Retry yoktu. Naif boş durumda, tabloda, ağaçta ve grafiklerde `retryable` varsayılanıyla bir Retry çiziyordu. Bağlanmamış bir Retry'a basınca bir şey olmuyordu.
  - Artık Retry, `retryable` ve `(retry)` dinleniyorsa çizilir. Tablo, ağaç ve grafik kendi `(retry)`'ının dinlenip dinlenmediğini içlerindeki boş duruma taşır.
  - Dinleyiciyi `core`'daki `ɵnaifHeard` sayar. Çıktı `output()` ve `OutputEmitterRef` kalır; public tür değişmez.
- **Tablo:**
  - `maxHeight: 'fill'` bölmesini izler: pencere, bölme ve üstüne giren bir bant (hata bandı) değişince tavan yeniden ölçülür. Kardeşlerin arasındaki flex/grid boşluğu düşülür. Ölçü bir karede toplanır; bir ResizeObserver kendi geri çağrısında ölçmez.
  - Yan bölme açıkken Esc tablonun her yerinde bölmeyi kapatır ve odağı satıra döndürür. UIStruct belgenin her yerinde dinliyordu; Naif yalnız tablonun içinde dinler. İç katmanın, kullanılmış tuşun ve değeri olan arama kutusunun Esc'i onlarındır.
  - Binlik ayraç yalnız `numeric` kolondadır. VLAN, PID, MTU ve sürüm "5,986" yazılmaz; UIStruct da yazmazdı.
  - Select kolonunda değeri `''` ya da `null` olan seçenek boşluktan önce aranır: "Any" ve "Not mapped" "—" olmaz.
  - Sıra tutulurken gelen yeni satır, taze sıradaki yerine girer. Olay akışında yeni olay 500 satırın sonuna düşmez; tutulan satırlar yerinde kalır.
  - Hücre önbelleği satır nesnesi başınadır: kolon işlevinde okunan bir signal yeniden sorulmaz. Ucuz ve güvenli bir düzeltme yok (hücre başına `computed` büyük tabloda pahalı). Sözleşme kolonun belgesinde ve geçiş §6'dadır: katalog kolonların `computed`'ında okunur.
- **Ağaç (K-71'in bayat kuralını değiştirir):**
  - Üç durum gözle ayrılır. Erişilemeyenin glifi 1 px eğik bir çizgiyle kesilir, öksüzünki kesik çizgiyle. Kapalı ve askıdaki düğümün glifinin köşesinde ikonun kapalı halkası durur. Bayat yalnız adını geri çeker. Renk yalnız durumdur: askıda, izleme rengindeki nokta değil kapalı halkasını taşır.
  - Bayat ağaç bilinen son alarmlarını tutar: uyarı ve kritik işaret, kapalı dalın halkası ve sayısı kalır. Yirmi dakikalık bir alarm hâlâ alarmdır; ne kadar eski olduğunu geri çekilen satır ve "as of" söyler. Sağlıklı işaret sağlık iddia etmez, bilinmeyenin kesik halkası olur. Başarısız bir yenileme ile düğümün bayat, erişilemeyen ve öksüz erimi de aynı kuralla çizilir.
  - Kimliği olmayan ve adı başka bir yerde de geçen düğüm alt ağacıyla birlikte kayboluyordu (anahtar bütün ağaçta tekti). Artık adı yinelenen kimliksiz düğümün anahtarı yoludur: üst anahtar, U+001F, ad; aynı adlı kardeşte U+001E ve sırası. Adı yinelenmeyen kimliksiz düğümün anahtarı UIStruct'taki gibi adı kalır. `NaifTreeIndex.keys` her düğümün anahtarını verir.
  - Açık bağlam menüsü kaynağını izler: menü açıkken gelen yetkiler menüyü değiştirir, boşalan menü kapanır. Menü yine yalnız istenen satır için yapılır; çizilen her satır için hesaplanmaz.
- **Menü ve dropdown (spec §17'nin kaydırma satırını değiştirir):**
  - Pasif bir eylemin adı kaybolmaz. Ad ile sondaki söz (kısayol, ipucu, gerekçe) sığdıkça aynı satırdadır; sığmayınca söz adın altına iner, satır büyür. Ad kesilmez, söz menünün dışına taşmaz. Sözler UIStruct'ın `.naif-dd__itemtext`'inin doğrudan çocukları kalır (K-69).
  - Tetikleyiciden açılan dropdown sayfa kayınca kapanmaz, tetikleyicisini izler; tetikleyici pencereden ya da onu kesen bir kutudan çıkınca kapanır. Süzgeç panelinde yarım kalan seçim kaybolmaz. Noktadan açılan menü ve menü servisinin menüsü UIStruct'ınki gibi kaydırmada kapanır; select değişmez.
- **Pencere:**
  - Sayfanın bekçisi çalışır. UIStruct'ta perdeye tıklamanın hedefi `.strct-modal__overlay`'di; uygulama yakalama aşamasında o tıklamayı durdurarak `dismissible` sihirbazın dışarı tıklamayla kapanmasını önlüyordu. Naif'te hedef `<dialog>` olduğu için bekçi ölüydü ve girilen iş kayboluyordu. Artık perdeye tıklama host'ta durur ve `.naif-modal__overlay`'e yeniden gönderilir; sayfa onu durdurursa pencere açık kalır. İç içe pencerenin yedek perdesine basmak dıştakini de kapatıyordu; düzeldi.
  - Ölçü sayfaya yol verir. Genişlik `max-width` ile verilir, Naif'in ölçü kuralları ağırlıksızdır (`:where`). Sayfanın tek sınıflı bir kuralı pencereyi genişletir ya da boyunu sabitler; K-72'nin genişlikleri ve `--naif-modal-w` aynı kalır.
  - Açık pencerenin altında toast'lar erişilmezdi: `showModal()` dışarıdaki her şeyi erişilmez kılar. Artık bir modal, onay, çekmece ya da komut paleti açıkken toast yığını onun içine, sonuna taşınır ve kapanınca yerine döner. Pencerenin üstünde durur; tıklanır ve sekmeyle ulaşılır. Bir kez okunur.
- **Kabuk (K-70'in çekmece eşiğini değiştirir):**
  - UIStruct'ın tek kırılma noktası 768 px'tir. `naif-vertical-nav`'lı kabuk navigasyonu 769 px'e dek kolon olarak tutar, 768 px ve altında çekmeceye alır. Ekranın değil kabuğun genişliğine bakılır. Naif'in kendi navigator'ı §18'in 1080'ini korur.
  - Çekmecede bir yer seçilince odak `<body>`'ye düşüyordu. Artık içerik bölgesine, yoksa sayfanın `<main>`'ine, o da yoksa ☰'ye iner.
- **Giriş sayfası** her yerleşimde en az pencere boyundadır (`100vh`, `100dvh`); UIStruct'ınki de öyleydi. Kendi pencerelerinde duran vitrin şekilleri bunu sıfırlar.
- **Grafik:**
  - Dörtten çok seri verilen grafik geliştirmede bir kez uyarır ve `naif-small-multiples`'ı gösterir (§20). Durumsuz dörtten çok dilimli donut da uyarır.
  - Uyum temasında `--chart-N`, N. serinin çizildiği mürekkeptir: 1–3 metin tonları, 4 kontrol çizgisi, 5–8 1–4'ü yineler. Sayfanın kendi lejant kutusu çizgiyle aynı olur. Lejant ve donut `chart-N` rengini o sıranın mürekkebi okur. Stil lint'i eşlemeyi grafiğin çizgileriyle karşılaştırır.
- **Formlar ve içerik:**
  - Değeri `null` olan seçenek ("None") model boşken seçilidir; yer tutucu yerine adı görünür (select, combobox, cascade-select). `null` ile `undefined` tek bir "hiç"tir; `compareWith` yalnız gerçek değerleri görür.
  - Segmented ve radio grubunun native adı örneğe özgüdür (`<name>-<n>`); aynı adlı iki grup birbirini etkilemez. Sayfanın host'a yazdığı `aria-label` ve `aria-labelledby` kalır ve grubu adlandırır; `aria-describedby` sayfanınkiyle birleşir. Ortak okuma `core`'da `ɵnaifHostAria`.
  - Başlıksız durum kartı durumunu kaybetmez: baştaki boşlukta bir durum noktası ve sözü.
  - Okunmamış meter ve progress %0 gibi görünmez: dolgusuz, 1 px kesik bir iz ve "Not read". Kesik çizgi bilinmeyenin halkasının dilidir.
  - Timeline her öğenin durumunu kendi başlığıyla söyler ("Root CA, done").
  - Alert, UIStruct'ınki gibi, etiketi yalnız `label` verilince çizer. "ADVISORY" her uyarının ve kritik bildirimin önüne yazılıyordu ("Advisory: This object could not be read."). Uyarı ve kritik alert durum sözünü ekran okuyucuya söylemeyi sürdürür. Nesne sayfasının advisory'si `label="Advisory"` alır; Naif'in sayfaları değişmez.
- **Kararlar:**
  - Kritik toast kapatılana dek kalır: kullanıcının işinin başarısızlığı onaylanmadan silinmez (zaman sınırı). Süre isteyen uygulama `provideNaifToastDefaults` verir.
  - Login'in 44 px kontrolleri, 440 px formu ve yalnız critical'da plakalı bandı ile `'system'` temada silinen `data-theme` Naif'in kuralıdır; geçiş §2'de yazılıdır.
- **Geçiş belgesi:** §2'ye ve §6'ya birer satır grubu eklendi; alert, çekmece, menü, grafik ve ağaç satırları güncellendi.
- **Görünüş:** ağaçta erişilemeyen, öksüz ve kapalı düğümün glifi; bayat ağaçta alarmlar; menüde iki satıra inen gerekçe; okunmamış çubuğun kesik izi; başlıksız durum kartının noktası; etiketsiz alert; dinlenmeyen Retry'ın yokluğu; sayı kolonu olmayan sayılar; giriş sayfasının boyu; vertical nav'lı kabukta 769–1079 px.
- **Denendi:** her değişiklik için birim testleri, düzeltme olmadan düşenler; kütüphanenin bütün testleri; vitrin `npm run verify`.

**K-74 — K-73'ün iki artığı: giriş sayfasının satırı ve üç ikon adı.** (K-61'in sürmesi; K-73'ün login kararını geçiş belgesine yazar)
UIStruct uygulamasının üçüncü incelemesinde iki şey kalmıştı. İkisi de bir FR değildi, ama bir sonraki provada takılırdı.
- **Giriş sayfası geçiş §2'de:** K-73 login'in 44 px kontrollerini, 440 px formunu ve yalnız critical'da plakalı şeridini "Naif'in kuralı, geçiş §2'de yazılı" diye kapatmıştı; satır yazılmamıştı. Şimdi yazılı:
  - kontroller büyümez (K-48); uygulama `size="lg"` (40 px) verir;
  - form en çok 440 px ve sütunda ortalanır; `mainWidth` yalnız sütunu genişletir;
  - şeridin `warning`, `success` ve `accent`'i nötr şeritte bir durum noktasıdır.
- **Üç ikon adı:** UIStruct uygulaması `activity`, `move` ve `play` yazıyordu. UIStruct bunları hiç çizmiyordu, eylemin ikonu boş kalıyordu; önek değişimiyle Naif'te de boş kalırdı. Uyumdan fazlası budur: Naif üçünü de çizer.
  - `play` → `start`. Çoğu ikon setinin üçgene verdiği ad; çizim aynıdır, `NAIF_ICON_ALIASES`'a girer (oradaki öteki adlar UIStruct'ındır).
  - `activity`: yeni bir çizim, nabız çizgisi. `metrics` eksenli bir grafiktir; bu, bir sürecin ya da işin canlı olduğunu söyler. "Infrastructure" grubunda, `metrics`'in yanında.
  - `move`: yeni bir çizim, dört yana ok ("Move To…"). `migrate` iki yönlü bir taşımadır, `drag-handle` sürükleme tutamağıdır; bu, nesneyi başka bir yere koymaktır. "Actions" grubunda, `migrate`'in yanında.
  - İkisi de arayüz ağırlığındadır (1.3), 16 ızgarada, yalnız çizgi; `icons-lint` geçer. `naif-icon-map.csv`'de birer satır.
- **Görünüş:** iki yeni glif; vitrinin ikon sayfası onları gruplarında çizer.
- **Denendi:** ikon birim testleri (üç ad çizilir, `play` `start`'ın çizimidir, ağırlık ve grup); `icons-lint`; kütüphanenin bütün testleri; vitrin `npm run verify`.

**K-75 — Geri dönüş yolu: UIStruct'ın saklı seçimleri kalır.** (K-61'in sürmesi; K-72'nin "Saklanan seçimler taşınır" maddesini değiştirir)
Önek değişimiyle Naif'e geçen bir uygulama, geçişten sonra UIStruct'a dönmek isteyebilir. Bunun yolu bir güncellemenin geri alınması ya da arayüzü UIStruct'a çeviren yeni bir sürüm olabilir. K-72'de Naif, UIStruct'ın saklı değerini ilk okumada kendi anahtarına yazıp UIStruct'ın anahtarını siliyordu. Bu yüzden Naif'li sürümü bir kez açmış her kullanıcı, geri dönüşte tablo düzenini (kolon sırası, gizlenen kolonlar, sıralama) ve tema seçimini kaybediyordu.
- **Kopyalanır, silinmez:**
  - UIStruct'ın anahtarı (`strct-dg:<key>`, `strct-theme`, `strct-palette`) Naif'in anahtarına ilk okumada kopyalanır ve kopyalandığı andaki haliyle yerinde kalır.
  - Naif bundan sonra yalnız kendi anahtarını okur ve yazar. Naif'in anahtarı varsa o kazanır (K-72'deki gibi).
  - Geri dönen kullanıcı geçişten önceki düzenini bulur.
- **Geri yazma, uygulama isterse:**
  - `provideNaifUiStructWriteBack()` (`@akcelik/naif/core`) açıkken Naif kendi anahtarına yazdığı her değeri UIStruct'ın anahtarına da UIStruct'ın biçimiyle yazar. Geri dönen kullanıcı Naif'te en son kurduğu düzeni bulur.
  - Ayar bir işlev de alır (`() => Date.now() < until`, ya da bir signal) ve her yazışta sorulur. Geri dönüş penceresi geçince kendiliğinden kapanır; kapanınca UIStruct'ın anahtarları son yazıldıkları gibi kalır.
- **Biçim UIStruct'ınkidir:**
  - Tablo düzeni aynı JSON'dur (`widths`, `hidden`, `order`, `sortKey`, `sortDir`; UIStruct 7.27.1 aynı alanları yazar ve okur).
  - Tema yalnız `light` ya da `dark` yazılır. Naif'in `system` seçimi `strct-theme`'yi siler; UIStruct saklı seçim yokken sistemi izler, aynı anlam budur.
  - Palet yalnız UIStruct'ta olan üçünden biriyse yazılır (`arctic`, `ember`, `sage`). Naif'in kendi paleti UIStruct'ta yok; `strct-palette` olduğu gibi kalır, UIStruct bilmediği bir paleti çizmeye kalkmaz.
  - Yoğunluk ve kabuk UIStruct'ta saklanmıyordu; onlarda yazılacak bir şey yok.
- **Bilinen sınır:** uygulama UIStruct'a dönüp yeniden Naif'e geçerse, Naif kendi anahtarını okur. Kullanıcının o arada UIStruct'ta değiştirdiği düzen, Naif'in anahtarı sürdükçe alınmaz. Naif'in anahtarı daha yeni söz sayılır; K-72'nin kuralı budur.
- **Ortak okuma ve yazma:** `core`'da `ɵnaifStored` ve `ɵnaifWriteUiStruct`.
- **Görünüş:** yok.
- **Denendi:** tablo ve tema birim testleri:
  - kopyalanan anahtar yerinde kalır, Naif yalnız kendininkini yazar, ikinci açılış Naif'in anahtarını okur;
  - geri yazma açıkken tablo düzeni aynı biçimle, tema UIStruct'ın sözleriyle yazılır; `system` anahtarı siler, `naif` paleti yazılmaz;
  - ayar kapanınca yazılmaz.

**K-76 — Menü gölgeyle kalkar; alt menü basışla açılır.** (Kullanıcının kararı. K-9'un menü için paspartusunu, spec §17'nin "gölge yok" satırını menü için ve K-10'un "tek yumuşak gölge" ilkesini değiştirir)
Bağlam menüsünün etrafındaki 6 px'lik paspartu kalın bir çerçeve gibi okunuyordu. Alt menünün işaretçi üstüne gelince açılması da istenmedi: alt menüye giden yol başka öğelerin üstünden geçince açık menü kapanıyor ya da yenisi açılıyordu.
- **Gölge:**
  - Açık menü — açılır menü, sağ tık menüsü, alt menü, menü servisinin, ağacın ve tablonun menüleri — paspartusuzdur. Sayfadan yumuşak bir gölgeyle kalkar: `--nf-overlay-shadow`.
  - Gölge yalnız token olarak yazılır, bileşende değer yoktur. Değeri `naif-tokens.json`'dadır: üç halka, hepsi `--nf-overlay-shadow-color` renginde.
    - `0 0 0 1px`: bulanıksız tek piksel. Menü kendi tonundaki bir sheet'in (koyu temada bir tablonun) üstüne açılınca kenarı kaybolmasın diye. Bir çizgi ya da çerçeve değil, gölgenin ilk halkasıdır.
    - `0 1px 3px`: yakın gölge.
    - `0 8px 24px`: uzak gölge.
  - Renk perdenin tonlarından türetildi: açıkta `rgb(17 19 22 / 0.14)`, koyuda `rgb(0 0 0 / 0.5)`. Koyu zeminde gölgenin seçilmesi için daha fazlası gerekir.
  - Alt menü öğesinin yanında kenar kenara durur; iki kâğıdı aradaki boşluk değil, gölge ayırır. Tetikleyiciyle arası 6 px kalır.
  - Zorlanmış renklerde gölge kalkar, katmanın 1 px kenarı yerini alır (önceden olduğu gibi).
  - Popover, select paneli, dialog, toast ve öteki katmanlar paspartuyu korur. Popover kipindeki dropdown da bir popover'dır; o da paspartuyu korur.
  - Stil denetimi bu gölgeyi yalnız `var(--nf-overlay-shadow)` olarak kabul eder.
- **Alt menü basışla açılır:**
  - İşaretçi öğenin üstüne gelince odak onu izler, ama alt menü açılmaz.
  - Basış açar, ikinci basış kapatır. Enter, Space ve → açar, odak ilk öğesine geçer; ← ve Esc kapatır.
  - İşaretçi başka bir öğenin üstüne geçince açık alt menü kapanmaz; alt menüye giden yol başka öğeleri kesebilir.
  - Başka bir alt menünün öğesine basmak öncekini kapatıp onu açar. Sıradan bir öğeye basmak eylemi çalıştırır ve bütün menüleri kapatır.
  - Kural `naif-dropdown`'ın her alt menüsü içindir: `naif-submenu`, `[naifSubmenu]`, menü servisinin `children`'ı, menü çubuğunun alt menüleri.
- **UIStruct'tan:** UIStruct'ın menü paneli de gölgeliydi (`--shh`); Naif'in menüsü görünüşte ona yaklaşır. UIStruct'ın alt menüsü işaretçiyle de açılıyordu; Naif'te açılmaz. Geçiş §2'de yazılı.
- **Görünüş:** her açık menünün kenarı; alt menünün yeri.
- **Denendi:**
  - dropdown testi: üstünden geçmek açmaz, basış açar, başka öğeye geçmek kapatmaz, ikinci basış kapatır;
  - menü, menü çubuğu, katman ve ağaç testleri; kütüphanenin bütün testleri;
  - açık ve koyu temada ekran görüntüleri; vitrin `npm run verify`.
- **Ek — simge adın satırında durur:**
  - Uç sözler (gerekçe, ipucu, kısayol) adın altına sarınca öğe uzar. Simge ve ikinci eylem eskiden bu uzun bloğun ortasına iniyordu; şimdi adın satırında kalır.
  - Sözlerin kutusu üstten, ilk satırı tek satırlık bir öğenin ortasına oturacak kadar itilir; simge aynı satırın ortasına konur. Altta eskisi gibi 4 px kalır. Tek satırda hiçbir şey yerinden oynamaz: öğe yine 32 px (sık yoğunlukta 28 px).
  - İkinci satırı (açıklaması, K-55) olan öğede simge iki satırın arasında kalır.
  - Ana makine adı gibi tireli bir ad dar menüde tireden bölünür. Bu bilerek böyle kalır: Naif'te adlar `. - _ / \ :` işaretlerinden sonra bölünür (`naifBreakable`), kesilmez (K-73).
  - Denendi: Chrome ve Firefox'ta iki yoğunlukta her öğenin simgesi adın ilk satırının ortasında (sapma 0); tek satırlık öğeler 32 / 28 px. Dropdown testi satırın ve simgenin hizasını denetler.

**K-77 — Son kontrolün üç açığı: chromeless sihirbazın altbilgisi, bantsız giriş sayfası, kapalı dalın sorununun ağırlığı.** (Bir UIStruct uygulamasının Naif 1.6.0 ile son kontrolünden ve geçişinden)
- **Chromeless penceredeki altbilgi pencerenin içinde biter:**
  - Gövdeye yazılan altbilginin kuralı (R-31) gövdenin 18 px alt ve 20 px yan dolgusunu aşmak için yazılmıştı: `bottom: -18px; margin: 18px -20px -18px`. Chromeless gövdenin dolgusu yok; kural `flush` sihirbazın kendi altbilgisine de uyuyor ve onu pencerenin 18 px dışına itiyordu. Back, Cancel ve Next'in altı kesik kalıyordu.
  - Chromeless gövdede altbilginin aşacağı dolgu yoktur: `bottom: 0; margin: 0`. Dolgulu pencerede R-31 değişmez.
  - Denendi: Chrome ve Firefox'ta chromeless benzetilmiş pencerede altbilginin alt kenarı pencerenin iç alt kenarıyla aynı (fark 0), gövde kaydırılınca da; modal testi iki kuralı denetler.
- **Giriş sayfasının çerçevesi şerit yokken de pencereyi doldurur:**
  - `naif-login`'in satırları `auto minmax(0, 1fr)`: şerit ve çerçeve. Şerit çizilmeyince (`display: none`) çerçeve ilk satıra (`auto`) düşüyordu; pencere boyunda değil, içeriği boyundaydı. K-73'ün "pencere boyunda" düzeltmesi şeritsiz sayfada tutmuyordu.
  - Şerit birinci, çerçeve (ve `center` sütunu) ikinci satıra yazılır. Şerit yokken ilk satır boş kalır, çerçeve kalanın tümünü alır.
  - Denendi: Chrome ve Firefox'ta şeritsiz giriş sayfasında çerçevenin alt kenarı pencerenin alt kenarı (1440×900 ve 390×844).
- **Kapalı dal sorunlarının ağırlığını söyler:**
  - Kapalı dalın halkası içindeki en ağır sorunun rengindedir; ekran okuyucu yalnız ", 2 issues inside" duyuyordu. 2 kritik ile 2 uyarı kulağa aynı geliyordu: bilgi yalnız renkle veriliyordu (WCAG 1.4.1). UIStruct "2 critical" diyordu.
  - Söz artık halkanın ağırlığını taşır: ", 2 issues inside, the worst critical"; tek sorunda ", 1 issue inside, critical". Ağırlığın sözü ağacın kendi durum sözüdür (`stateWords`): Naif'in varsayılanında uyarı "watch", uyarısına "Warning" diyen uygulamada "warning". Böylece kapalı dalın sözü açık düğümün sözüyle aynı adı kullanır.
  - `issueInsideCount` iki isteğe bağlı argüman daha alır: `worst` (`'critical' | 'warning'`) ve `worstText` (ağacın o durum için sözü). Kendi işlevini veren uygulama bu argümanları kullanmadıkça bugünkü sözünü duyar; kendi `issueInside`'ını vermiş, sayılı sözü vermemiş uygulama da eskisi gibi kendi sözünü duyar.
  - Denendi: ağaç testleri. Kritik halkalı dal "the worst critical", uyarı halkalı dal uygulamanın sözüyle "warning" der; kendi durumu olan dal önce kendi durumunu, sonra içindeki daha ağırı söyler; iki argümanlı eski çeviri değişmez.
- **Görünüş:** chromeless sihirbazın altbilgisi; şeritsiz giriş sayfasının yüksekliği. Ağacın görünüşü değişmez.

**K-78 — Tablo kâğıda sığabilir, değerleri sarılabilir: uygulama düzeyinde iki varsayılan.** (Bir UIStruct uygulamasının Naif'li ve UIStruct'lı sürümlerinin karşılaştırılmasından)
- **Bağlam:**
  - Naif'in tablosu en az tek satırlık genişliğindedir (`minWidth` = `max-content`). Verilen her genişlik tutulur, hücre sarılmaz (yalnız `wrap` kolonu sarılır), kâğıt dar gelince tablo yana kayar. Hiçbir değer kesilmez.
  - UIStruct verilen px genişlikleri tablonun genişliğine oranlayıp paya çeviriyordu: sığmayan tablo orantılı daralır, yana kaymaz (BUG-65-03). `singleLine` olmayan tabloda hücre sarılıyordu. Ama sığdırmak için sığmayan hücreyi kesiyordu.
  - UIStruct'a göre yazılmış bir uygulamada Naif'li sayfaların tabloları yana kayabiliyor: genişlik vermeyen son kolon ekranın dışında kalıyor, sarılmayan uzun bir açıklama tabloyu uzatıyor. Her tabloya ve her kolona tek tek girdi vermek çok iş.
- **Karar:** `provideNaifDatagridDefaults` iki varsayılan daha alır. Verilmezlerse bugünkü davranış aynen kalır; tablonun kendi `[minWidth]`'i her zaman kazanır.
  - **`fit`:** `'content'` (varsayılan) bugünkü düzendir. `'sheet'`te tablonun tek satırlık tabanı kalkar, tablo kâğıdın genişliğindedir.
    - Verilen genişlikler satır sığınca olduğu gibi kalır. Sığmayınca kolonların içeriğine doğru iner; aradaki pay orantılıdır.
    - Genişlik vermeyen kolon kalanı alır, ama başlığından dar olmaz: başlık tek satırdır.
    - Bunu tarayıcının kendi tablo düzeni yapar (`table-layout: auto`, `width: 100%`, min-width yok). Ölçüm, hesap ya da ilk çizimden sonra yeniden yerleşme yoktur; sunucuda çizilen sayfa da aynı düzendedir.
    - Hiçbir değer kesilmez. Sarılamayan bir değer satırını tutar; tablo yalnız o zaman yana kayar ya da kişi bir kolonu sürükleyince: sürüklenen kolon tam kalır, tablo o zaman yana kayabilir (bugünkü sabit düzen).
  - **`wrap`:** `'columns'` (varsayılan) bugünkü kuraldır: yalnız `wrap` diyen kolon sarılır. `'unless-single-line'`de `singleLine` olmayan tablonun değerleri sarılır, UIStruct'taki gibi.
    - Tek satırda kalanlar: birimiyle bir sayı (64 GB bölünmez), makine adı (`mono` kolon), denetim taşıyan hücreler (seçim, ok, satır eylemi) ve `wrap: false` diyen kolon. Başlıklar sarılmaz.
    - Değerleri sarılan tablo tek satırlık genişliğine de tutulmaz. Öyle tutulsa sarılacak yer kalmazdı. Bu yüzden `wrap` tek başına da `fit`'in tabanını kaldırır.
    - `singleLine` tablo bugünkü gibi üç nokta ve tooltip'le kalır.
  - Kolonun `wrap` alanı artık üç değerlidir: `true` sarar (24ch'lik kutusuyla, R-39), `false` uygulamanın sarmasından çıkar, verilmezse uygulamanın kuralı geçerlidir.
  - `minWidth` girdisinin varsayılanı `undefined`'dır: verilmezse yukarıdaki kural, `''` hiç min-width yok, bir değer o değer. Verilmeyen bir `minWidth` eskiden de `max-content` demekti; varsayılanlar verilmedikçe çizim aynıdır.
- **UIStruct'tan farkı:** UIStruct paylarla sabit düzen (`table-layout: fixed`) kuruyordu; sığmayan değer kesilirdi. Naif tarayıcının kendi düzenine bırakır: kolon içeriğinden dar olmaz, metin bütün ve seçilebilir kalır. Geçiş §2'de yazılı.
- **Görünüş:** varsayılanları veren uygulamada tabloların genişliği ve sarması; vitrinde Datagrid Şekil Q.
- **Denendi:**
  - tablo testleri: varsayılanlar verilmeden tablo `max-content`, sarma yok; `fit: 'sheet'`te min-width yok, tablonun kendi `minWidth`'i kazanır; `wrap`'te değerler sarılır, mono, `wrap: false` ve birimli sayı tek satırda kalır, başlık sarılmaz, `singleLine` tablo değişmez.
  - Chrome ve Firefox'ta Şekil Q (beş kolon 730 px ister, altıncı genişlik vermez): 700 px'lik kâğıtta yana kayma yok, altıncı kolonun başlığı kesilmiyor; 600 px'te başlıklar ve makine adı tek satırda 634 px tuttuğu için tablo yana kayar, hiçbir şey kesilmez; geniş kâğıtta beş kolon istedikleri px'te (200, 120, 140, 130, 140), altıncı kalanı alıyor.

**K-79 — Bütün katmanlar gölgeyle kalkar; paspartu ve çerçeve yok.** (Kullanıcının kararı. K-76'yı menüden bütün katmanlara genişletir; K-9'un paspartusunu ve spec §17'nin "gölge yok" satırını katmanlar için değiştirir)
Kullanıcı modal, sihirbaz ve katman olarak açılan öbür bileşenlerin kalın çerçeveli (paspartulu) değil, bağlam menüsü gibi gölgeli olmasını istedi: "bunlara çerçeve çizme".
- **Gölge:**
  - Ortak katman stili (`NAIF_LAYER_STYLES`, `.naif-layer`) paspartu yerine `var(--nf-overlay-shadow)` taşır. Bu stil bütün katmanlarda ortaktır: dialog ve içindeki sihirbaz, popover, select, combobox, cascade ve tree-select panelleri, tarih ve saat seçicileri, renk seçici, komut paleti, bildirim merkezi, çekmece, pencere, toast, turun kartı, hızlı eylem, kablolama kartı, overlay ve menüler. Bir katmana ne çerçeve ne paspartu çizilir.
  - Gölge K-76'nın tokenıdır: ilk halkası bulanıksız 1 px'tir. Koyu temada kâğıt kendi tonundaki bir yüzeyin ya da perdenin üstünde kenarını bu halkayla tutar; bir çizgi değil, gölgenin parçasıdır.
  - Menünün K-76'da kendine yazdığı kural kalktı; menü artık ortak stilden gelen gölgeyi taşır. Popover kipindeki dropdown da aynı gölgededir.
  - Kabuğun açılan çekmeceleri (gezgin, dikey menü, 720 px altında ray) paspartu yerine aynı gölgeyi taşır. Gölge yalnız içeriğe bakan yana düşer: öteki üç yan çubuklara ve kabuğun kenarına yaslıdır (K-65, K-66).
  - Ağacın bırakma uyarısı (sürüklenen nesnenin oraya gidemeyeceğini söyleyen küçük kutu) da aynı gölgededir.
  - Turun ışığı: hedefin çevresindeki zemin renkli 6 px'lik halka kalktı. Perde hedefin 6 px dışından başlar; aradaki şerit sayfanın kendisidir, boyanmaz.
  - UIStruct'ın gölge değişkenleri (`--shh`, `--shadow-elevated`, `--shadow-floating`) artık bu gölgedir; UIStruct'ın kendi panellerine bunlarla gölge veren uygulama Naif'in gölgesini alır.
- **Yerleşim:**
  - Katmanın çapadan uzaklığı 6 px kalır (`--nf-overlay-offset`, K-13). Toast'lar arası, pencerenin büyütüldüğünde ekran kenarından ve çekmecenin pencere kenarından uzaklığı da aynıdır. Bu aralıklar artık paspartunun değil, aralığın kendisidir.
  - Cascade-select'in alt sütunu, K-76'daki alt menü gibi sütununun yanında kenar kenara durur. Eskiden iki paspartu sığsın diye arada boşluk vardı.
- **Tokenlar:** `--nf-overlay-mat` ve `--nf-overlay-mat-color` yerinde kalır. Kütüphane mat'ı artık çizmez, yalnız 6 px'lik aralıkları ondan okur. Kendi panellerinde bu tokenları kullanan uygulama bozulmaz.
- **Zorlanmış renkler:** gölge kalkar, katmanın 1 px kenarı yerini alır (önceden olduğu gibi). Turun ışığı Highlight renginde 1 px çizgiyle çizilir.
- **Stil denetimi:** değişmedi. Katmanın gölgesi `var(--nf-overlay-shadow)` olarak yazılır; turun perdesi bulanıksız bir yayılımdır.
- **Görünüş:** sayfanın üstünde açılan her katmanın kenarı; kabuk çekmecesinin içeriğe bakan yanı; turun ışığı; cascade-select'in alt sütununun yeri.
- **Denendi:**
  - katman stilinin testi: gölge `var(--nf-overlay-shadow)`, mat yok, zorlanmış renklerde 1 px kenar;
  - kütüphanenin bütün testleri;
  - açık ve koyu temada dialog içindeki sihirbaz ve katmanlar sayfası; vitrin `npm run verify`.

**K-80 — Sınır yok, gölge var: nesneler sayfadan gölgeyle kalkar.** (Kullanıcının kararı. K-79'u katmanlardan sayfadaki nesnelere genişletir; spec §6'nın "dört yanda line-frame" kuralını ve CLAUDE.md'deki çizgi görevlerinden `line-frame`'in nesne kapatma görevini değiştirir)
Kullanıcı modal, sihirbaz ve kart nesnelerinde kenar istemedi, yerine gölge istedi; genel ilkeyi de şöyle koydu: "sınırlarımız olmasın, herkese açık olalım, ama gölgemiz olsun."
- **Gölge:**
  - Sayfanın üstünde duran ve önceden dört yandan `line-frame` ile kapanan her nesne artık kenarsızdır ve yeni `--nf-sheet-shadow` tokenıyla kalkar. Bunlar: sheet, datagrid, tablo, ağaç paneli, çerçeveli ağaç (`framed`), kart, nesne kartı, ölçü kutusu (metric-tile), sayfa kipindeki sihirbaz, hero, yığın (stack), kutulu akordeon paneli, kart dizilişli adımlar, transfer'in iki yanı, kod kutusu, diff, günlük görüntüleyici, grafik çerçevesi, görüntü çerçevesi, giriş sayfasının `split` çerçevesi, akış ve kablolama düğümleri, durum bileşeninin hata kodu kutusu.
  - Gölge katmanınkinden yumuşaktır: `0 1px 2px` ve `0 2px 8px`, rengi katmanın gölge rengi (`--nf-overlay-shadow-color`). Katmanın 1 px'lik bulanıksız halkası yoktur; nesne sayfada durur, üstte açılmaz. Böylece katman ile nesne yine ayrılır: katman daha yüksektedir.
  - Tıklanan nesnelerde (kart, nesne kartı, ölçü kutusu, tıklanan görüntü çerçevesi, akışın vurgulu kutusu) hover çizgiyi koyulaştırmaz, gölgeyi büyütür: `--nf-sheet-shadow-hover` (`0 1px 3px`, `0 8px 24px`). Geçişi yoktur; hareket kuralı değişmedi.
  - Odak hâlesi gölgenin üstüne eklenir: `var(--nf-focus-halo), var(--nf-sheet-shadow)`. Nesne odaktayken gölgesini kaybetmez.
  - `frameless` / `flush` kipleri (başka bir nesnenin içine yerleşen datagrid ve grafik) ve dar ekranda kenara yayılan giriş sayfası gölgesizdir.
  - UIStruct'ın dinlenme gölgesi (`--sh`, `--shadow-rest`) artık bu gölgedir; kendi kartlarına bununla gölge veren uygulama Naif'in gölgesini alır.
- **Kenar:** 1 px'lik kenar yerinde kalır ama saydamdır. Ölçüler değişmez ve zorlanmış renklerde kenar `CanvasText` olarak geri gelir.
- **Çizgili kalanlar** (bunlar nesneyi kapatan sınır değildir):
  - bir sheet'in içindeki band ve alt band çizgileri, satır çizgileri (`line-row`), bölücüler (`line-divider`);
  - kabuğun bölge dikişleri (çubuk, ray, gezgin, görev çubuğu, ayırıcı çizgisi) ve durum şeridinin üst/alt çizgileri;
  - seçimin mürekkep çizgisi (bir durum işaretidir);
  - klavye tuşu (kbd), renk seçicinin örnek kareleri, glif kareleri (glif, hero'nun ikon karesi, avatar kutusu): bunlar bir nesne değil, işarettir;
  - grafiklerin taban çizgisi.
- **Tokenlar:** `--nf-sheet-shadow` ve `--nf-sheet-shadow-hover` eklendi (`semantic.overlay`). `--nf-line-frame` silinmedi: band çizgileri, dikişler ve işaretler onu okumaya devam eder. Kendi stillerinde onunla kenar çizen uygulama bozulmaz.
- **Stil denetimi:** `box-shadow` için izinli tokenlara `sheet-shadow` ve `sheet-shadow-hover` eklendi. Bir token artık virgüllü bir listenin bir katmanı olarak da yazılabilir (odak hâlesi + gölge için).
- **Görünüş:** sayfadaki her nesnenin kenarı; tıklanan nesnelerin hover'ı; odaktaki kartın hâlesi.
- **Denendi:**
  - kart, ölçü kutusu, sheet ve datagrid stillerinin testi: kenar saydam, gölge `var(--nf-sheet-shadow)`, `frameless` gölgesiz;
  - kütüphanenin bütün testleri;
  - açık ve koyu temada kartlar, datagrid ve kabuk sayfaları; vitrin `npm run verify`.

**K-81 — Vitrinde Örnekler: bileşenler bir ekranda birlikte.** (Kullanıcının kararı. K-12'nin kitabına levha ekler; `naif-uistruct-map.md`'nin "Naif örnekleri buraya eklenir" satırını karşılar)
Kullanıcı vitrinde UIStruct'taki gibi örnek ekranların (pano vb.) olmamasını sordu. Bu bilerek dışarıda bırakılmış değildi: faz planı bileşen bileşen ilerliyordu ve hiçbir faz örnek ekranları üstlenmemişti. Kullanıcı önerilen planı onayladı.
- **Yer:** üst çubukta Grafikler'den sonra yeni bölüm **Örnekler** (`/ornekler`). `verify` bu sayfayı da tarar.
- **Biçim:** kitap dilinde her ekran bir bâbdır: solda kısa metin, kenarda kullanılan bileşenler ve ölçüler, altında tam genişlikte bir **levha**. Levha, kitaptaki tam sayfa resimdir; altyazısı "Şekil" değil "Levha I, II …" olur. Levha bir uygulamanın içerik alanıdır; kabuk (çubuk, ray) Kabuk bölümünde gösterilir, burada tekrarlanmaz.
- **Kurallar:** yalnız Naif'in public bileşenleri; kütüphaneye levha için bir şey eklenmez (eksik çıkarsa ayrıca önerilir). Veri örnektir ve sabittir: saatler sabit, rastgele sayı yok; sunucuda çizilen ile tarayıcıdaki aynı kalır. Arayüz metni İngilizce (`lang="en"`), kitap metni Türkçe. 320 px'te taşmaz.
- **Birinci dalga:** I Pano (veri merkezine genel bakış), II Envanter (datagrid'in bütün araçlarıyla makine listesi), III Ana makine (envanterden açılan ayrıntı sayfası), IV Uyarı konsolu (önem süzgeçleri ve uyarı listesi). İkinci dalga sonra: VM ayarları, yeni küme sihirbazı, durumlar, fabric. UIStruct'ın giriş ve kalan yüksekliği dolduran grid senaryoları Naif'te zaten bileşen bölümlerinde şekildir.
- **UIStruct:** senaryoların ne gösterdiği deneyim olarak okunur; yerleşim ve görünüş Naif'indir (K-1).

**K-82 — Datagrid'de seçim hiçbir şeyi kaydırmaz: eylemler araç çubuğunda hep durur, footer yalnız sayar.** (Kullanıcının kararı. Spec §12'deki "2. Seçim bandı" katmanını kaldırır)
Kullanıcı, satır seçilince araç çubuğunun altında açılan "n selected … Clear selection" bandının tabloyu aşağı itmesini kesinlikle istemedi: kullanıcı bir satırı bir tıkla seçip bir tıkla bırakabilmeli, ama band araya girince seçtiği satır aşağı kayıyordu. Yönü kendisi verdi: araç çubuğu (action bar) olsun, seçimle gelen düğmeler orada hep görünsün ve seçime göre aktif ya da pasif olsun; düğmeleri footer'a taşımak yanlış; footer'da yalnız basit istatistik olsun (kaç öğe var, bu sayfada kaçı var, kaçı seçili). UIStruct da böyleydi: kalıcı action bar, sayı footer'da.
- **Araç çubuğu:** seçimin eylemleri araç çubuğunda, sayfanın kendi yuvalarından sonra, araçlardan önce bir gruptur (`role="group"`): `bulkActions`, sayfa birden fazlaysa "Select all 214", sonda quiet "Clear selection". Hepsi hep oradadır; hiçbiri gelip gitmez.
  - Hiçbir şey seçili değilken eylemler ve Clear selection pasiftir (`aria-disabled`), gerekçe Naif tooltip'indedir: "No rows are selected." (`nothingSelected`, yeni ve isteğe bağlı bir söz).
  - Seçim olunca eylemler açılır. Seçime uymayan eylem pasif kalır ve nedenini söyler: toplu eylemin yeni `when(rows)` alanı `true` ya da bir cümle döndürür ("Only machines that are off can be started."). Sayfanın kendi `disabled` + `disabledReason`'ı yine önce gelir.
  - "Select all 214" baştan açıktır; hepsi seçilince pasif olur, gerekçesi "All 214 rows are selected.". Eski "bu sayfadakilerin hepsi seçili" önerisi bandla birlikte kalktı.
  - Toplu eylemi olan ve birden çok satır seçebilen grid'in araç çubuğu hep vardır.
- **Footer:** yalnız sayılar: "1–8 of 214" (bu sayfadakiler ve toplam), sayfa yuvası, not ve seçim varsa sözcüklerin ardında "**2** selected". Düğme yalnız sayfa düğmeleridir. Birden çok satır seçebilen her grid'in footer'ı vardır; sayının yeri baştan bellidir.
- **Hiçbir şey kıpırdamaz:** seçmek ve bırakmak yalnız düğmelerin tonunu ve footer'daki sayıyı değiştirir; satırlar, araç çubuğu, footer'ın yüksekliği, sayfa bilgisi ve sayfa düğmeleri yerinde kalır.
- **UIStruct sınıfları:** sayının `naif-dg__count-sel` kancası footer'dadır; seçim yokken yine yoktur.
- **Görünüş:** seçim bandı kalktı; toplu eylemler araç çubuğunda hep görünür; çoklu seçimli ama sayfasız grid'lerde footer var.
- **Denendi:** datagrid testleri (eylemler araç çubuğunda, seçim yokken pasif, seçimle açık; `when` uymayanı gerekçesiyle kapatır; footer'da yalnız sayı; seçimde araç çubuğunun ve grid'in yapısı aynı; Select all 214); tarayıcıda 1280 ve 320 px'te satırların, araç çubuğunun, footer'ın, sayfa bilgisinin ve sayfa düğmelerinin konumu seçimden önce, sırasında ve sonra aynı.

**K-83 — Datagrid'in hızlı süzgeci sessizdir ve araç çubuğunun sonundadır; yazmak hiçbir şeyi oynatmaz.** (Kullanıcının sorusu üzerine benim kararım. Spec §12'nin toolbar satırını değiştirir; K-82'nin "hiçbir şey gelip gitmez" kuralını "Select all"a da uygular)
Kullanıcı hızlı süzgeç alanının datagrid'i çok kötü gösterdiğini söyledi ve başka bir çözüm sordu. Sorun: 260 px'lik gri plaka, nesnenin ilk görülen köşesini bir form alanı gibi kaplıyordu. Kapsam segmented'ının plakalarıyla yan yana iki ayrı plaka dili kalabalık duruyordu; çubuğu da iki satıra itiyordu. Bakılırken bir sorun daha çıktı: yazdıkça "Select all 214" önerisi gelip gidiyordu, çubuk yeniden diziliyordu ve yazılan alan yerinden kaçıyordu.
- **Sessiz alan:** dururken plaka yoktur; büyüteç ve soluk "Quick filter" sözü sheet'in üstünde durur, flat buton gibi. İşaretçinin altında `fill-plate` belirir (ton geçişi, `--nf-motion-hover`). Odakta alanın kendi soluk accent plakası gelir. İçinde sözcük varken plaka kalır, çünkü bir süzgeç açıktır ve durum çerçevede taşınır. Yeni token yok.
- **Yer:** araç çubuğunun sonunda, kolon ve yoğunluk araçlarının yanında. Süzgeç satırlara bakmanın bir yoludur; eylemler başta kalır. `filtering.align` varsayılanı `end` oldu (UIStruct'ın varsayılanı da buydu); `start` eski yeri korur. Alan DOM'da da göründüğü yerdedir: klavye onu gözün bulduğu sırada bulur (CSS `order` ile taşınmaz).
- **Sayı alanın içinde:** "1 / 214" alanın sonunda, alanın sessiz mürekkebiyle durur (`naifFieldSuffix`, alanın açıklamasına bağlanır). Alan genişliğini korur; yanındaki hiçbir şey kaymaz.
- **"Select all 214" yazarken gelip gitmez:** satırlar (süzülmeden) bir sayfayı aşıyorsa öneri hep durur. Süzgeç yalnız sayısını değiştirir. Sayfaya sığan bir sonucu seçmek de doğru bir eylemdir. Hiçbir şey eşleşmezse öneri pasiftir ve gerekçesi "No rows match the filter" olur. Düğme en geniş sayısı kadar geniştir (görünmez ikinci kat, `data-widest`); sayı küçülünce daralmaz. Adı `aria-label` ile tek kez söylenir. Gruplu grid'de öneri eskisi gibi açık grupların göstermediğine bakar.
- **Düşünülüp bırakılanlar:**
  - Büyüteç düğmesiyle yerinde açılan alan: dururken en temiz seçenek, ama aramayı bir tık arkasına saklıyor, açılınca çubuğu yeniden dizip satırları itebiliyor.
  - Başlığın altında ayrı bir süzgeç satırı: bir satır daha ekliyor; kolon süzgeçleri zaten başlıkta.
- **Görünüş:** her hızlı süzgeçli datagrid'in araç çubuğu (yer ve plaka), süzerken sayının yeri.
- **Denendi:**
  - datagrid testleri: varsayılan yer seçim grubundan sonra, araçlardan hemen önce; dururken plakasız, sözcükle plakalı; sayı alanın içinde; `align: 'start'` başta; süzgeç sayfanın altına indirince "Select all 1" durur, en geniş etiketi 5'tir, eşleşme yokken pasiftir;
  - tarayıcıda açık ve koyu temada, 1280 ve 320 px'te: dururken, hover'da, yazarken ve yazdıktan sonra araç çubuğunun yüksekliği, alanın, araçların ve tablonun başının konumu aynı.

**K-84 — Busy buton, yandan bakılan bir bardak gibi dolar.** (Kullanıcının kararı. Spec §7'nin busy satırını ve hareket listesindeki buton payını değiştirir; CLAUDE.md'nin hareket kuralı buna göre yazıldı)
Kullanıcı butonlardaki yükleme efektinin yerine, bir bardağa yandan bakınca görülen su dolma efektini istedi. Önceki biçim, plakanın %40'ı genişliğinde bir tonun soldan sağa kaymasıydı (spec §7 hâlâ 2 px çizgi yazıyordu; o satır da düzeltildi).
- **Su:** butonun hover tonu (`--naif-button-wash`: neutral'da `fill-plate-hover`, primary'de soluk accent'in hover'ı, critical'da `fill-critical-quiet`) plakanın tabanından yükselir. Suyun yüzeyi, basış tonunda (`--naif-button-press`) 2 px'lik `inset` bir çizgidir. Yeni renk, token ya da gölge yok. Etiket ve ikon suyun üstünde durur, yerinden oynamaz. Su yazının arkasından geçerken hover ve basış zeminleri kullanılır; bu çiftlerin kontrastı zaten §15'te ölçülü.
- **Yüzde biliniyorsa:** `loading` bir sayıysa suyun yüksekliği o yüzdedir (önceden genişliğiydi). Su kenardan kenaradır; sağdan sola yazıda değişen bir şey yoktur.
- **Bilinmiyorsa:** su yükleme çizgisinin ritminde (`--nf-motion-loading`, 1.2 s) doldurulur:
  - döngünün %75'inde doğrusal olarak ağzına kadar dolar (sabit akışla dolan bir bardak);
  - %75–85 arası dolu durur;
  - son %15'te söner ve boş bardak yeniden dolar.
  - Hareket `transform` ile yapılır: düzene dokunmaz, buton büyümez. Hareket türlerinin sayısı değişmedi: buton busy'si yükleme hareketinin bir biçimi olarak kalır, aynı token'ı okur.
- **Azaltılmış hareket:** bardak dolu ve kıpırtısız durur. Ağzındaki yüzey çizgisi onu hover'dan ayırır, imleç `progress`'tir.
- **Zorlanmış renkler:** yalnız suyun yüzeyi `Highlight` çizgi olarak çizilir, gövde saydamdır. Önceki biçimde kayan ton `Highlight` bir blok olarak yazının altına giriyordu.
- **Düşünülüp bırakılan:** dalgalı yüzey. Eğri bir çizgi `border-radius` ya da SVG maskesi ister; Naif'in köşesiz ve düz çizgili dilinde yüzey düz kalır.
- **Görünüş:** her busy buton (primary, neutral, critical, flat, link; belirli ve belirsiz).
- **Denendi:**
  - buton testleri (yüzdede yükseklik, tabandan, yüzey çizgisi; belirsizde döngü sınıfı);
  - tarayıcıda açık ve koyu temada döngünün 0, ¼, ½, ¾, dolu ve sönen anları; azaltılmış harekette dolu bardak; kapılar, lint, testler ve `npm run verify`.
