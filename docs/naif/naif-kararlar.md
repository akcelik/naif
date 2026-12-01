# Naif — karar kaydı

Spec'i (`naif-spec.md`) değiştiren ya da tamamlayan kararlar, tarihleriyle. Bir karar spec'le çelişirse buradaki daha yeni karar geçerlidir; spec metni de karara göre güncellenir.

## 1 Aralık 2026

**K-1 — Naif bağımsız bir projedir.** Kütüphane kendi deposunda (`naif`, herkese açık) ve kendi npm paketinde (`naif`) yaşar. UIStruct yalnızca deneyim ve bilgi referansıdır; görsel tasarım, şema ve yerleşimler Naif'e özgüdür.
- UIStruct içinde palet olarak yapılan Faz 1 ve 1b, UIStruct'ın `naif/faz-1-tema` dalında referans olarak kalır (8791f08, bd582f7). Token, font, ikon çizimi ve kapı betikleri buraya taşındı.
- `naif-uistruct-map.md` artık bir eşleme değil, UIStruct'tan öğrenilenlerin notudur.
- **Açık konu:** npm'de `naif` adı 2022'den beri başka bir pakete ait (0.0.7). Yayından önce ya ad devri ya kapsamlı bir ad (`@akcelik/naif` gibi) gerekir.

**K-2 — Adlar.** Token öneki `--nf-` (spec'teki adlar aynen). Bileşen öneki `naif`: `naif-icon`, `button[naif-button]`, sınıflar `NaifIcon`, CSS sınıfları `.naif-…`, sağlayıcılar `provideNaif…`.

**K-3 — Token'lar JSON'dan üretilir.** `scripts/tokens-build.mjs`, `naif-tokens.json`'dan hem `naif-tokens.css`'i hem kütüphanenin `tokens.css`'ini yazar; `--check` üçünün bayt bayt aynı olduğunu doğrular.

**K-4 — İkon adları anlamdır.** Spec'in 46 referans adı aynen (`dc`, `cl`, `vg`, `csv`, `chev-r`, `more` …); kalan 152 ikon kebab-case anlam adıyla. 198 ikon; ayrıntı `naif-icon-map.csv`'de.

**K-5 — Showcase Naif'in kendi biçimindedir.** Referans sayfanın mimarisi: tek bir üst çubuk (işaret, spec alanları sekme olarak, açık/koyu/sistem seçimi), altında tek sütun plakalar. Ray ve yan liste yoktur. Her örnek açık ve koyu temada yan yana çizilir.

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
