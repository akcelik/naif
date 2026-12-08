# Naif — tasarım dili ve kütüphane kuralları

Naif bağımsız bir Angular bileşen kütüphanesidir (depo `naif`, npm paketi `@akcelik/naif`). UIStruct (`../UIStruct`) yalnızca deneyim ve bilgi referansıdır; görsel tasarım, şema ve yerleşimler Naif'e özgüdür (karar K-1).

**Yapı:** `projects/naif` kütüphane, `projects/showcase` örnek sitesi, `scripts/` bağımlılıksız kapılar. Bileşen öneki `naif` (`naif-icon`, `button[naif-button]`, `NaifIcon`), token öneki `--nf-`.

**Giriş noktaları (K-29):**
- `projects/naif/<aile>/` klasörlerinin her biri bir ikincil giriş noktasıdır: `ng-package.json` + `public-api.ts`, adı `@akcelik/naif/<aile>`. `projects/naif/src/` birincil girişi (hepsini yeniden dışa açar) ve stilleri tutar.
- Klasörler arası içe aktarma paket adıyla yapılır (`@akcelik/naif/tooltip`), göreli yolla değil. Giriş noktaları arasında döngü olmaz.
- Birden çok girişin paylaştığı iç yardımcılar `core`'da `ɵ` adıyla dışa açılır. Yeni bir aile yeni bir klasör, `ng-package.json` ve birincil `public-api.ts`'te bir satırdır.
- Public yüzey `api/naif.api.md`'de yazılıdır (K-35). Model dosyası açan girişler açık liste kullanır; public'e bir ad eklemek bilinçli bir satırdır. Yalnız başka bir bileşen için public kalan üye doc yorumunda `@internal` taşır. `npm run check:package` farkı yakalar; değişiklik bilerek yapıldıysa `npm run api:update`, CHANGELOG'a da yazılır.
- Paketleyici dosya düzeyinde böler: kök bileşenlerin (kabuk) ağır bir aileyi yalnızca değer olarak tuttuğu yerde onu `@defer` ile ertele. `npm run check:package` kabuğun datagrid'i baştan yüklemediğini denetler.

## Kaynaklar

Bir işe başlamadan önce ilgili bölümleri oku. Öncelik sırası:

1. `docs/naif/naif-spec.md` — bağlayıcı spesifikasyon. "Zorunlu" yazan kural esnemez.
2. `docs/naif/naif-kararlar.md` — spec'i değiştiren kararlar (K-1 …). Spec'le çelişirse daha yeni olan karar geçerlidir.
3. `docs/naif/naif-tokens.json` — değerlerin tek kaynağı. `naif-tokens.css` yalnızca referans çıktıdır.
4. `docs/naif/naif-reference.html` — görsel referans (açık/koyu anahtarı var). Sınıf adları ve CSS'i kaynak kod değildir; kopyalama.
5. `docs/naif/naif-icon-map.csv` — ikon adları ve çizim notları.
6. `docs/naif/naif-uistruct-map.md` — UIStruct'tan öğrenilenler (referans, bağlayıcı değil).

Çatışma kuralı: karar spec'ten ve karar kaydından; spec bir teknik konuda sessizse UIStruct'taki çözüm örnek alınabilir. Gerçekten belirsizse uydurma, önerini yaz ve kaydet.

## Çalışma biçimi

- Fazlar sırayla: 0 → 1 → 1b → 2 → 2b → 3 → 4 → 5 → 5b → 6 (spec §16). Her fazın sonunda dur; yapılanı, referansla farkları ve açık soruları listele, onay bekle.
- Faz 0 kod değiştirmez.
- Public API spec'teki prop tablolarından kurulur (`input()` / `output()`, signals, OnPush, standalone). Yayınlanmış bir API'yi değiştirmek gerekirse önce öner.
- Faz sonunda commit at; onay bekleme. Push, yayın ve depo açma kullanıcıya aittir.
- Her bileşen için showcase'te bir bölüm: örnekler üst çubukta seçilen temada (açık, koyu ya da sistem) çizilir (K-11), comfortable + compact, tüm durumlar (rest, hover, selected, focus, disabled, busy, error). Showcase bir kitaptır (K-12): serlevha, metin + hâşiye (ölçüler kenarda), lügat, çerçevesiz şekiller ("Şekil A" altyazısı), künye (API), ketebe. Tek üst çubuk; bulunulan yer nokta ile gösterilir, ayarlar (tema Şems · Kamer · Sistem, yoğunluk Rahat · Sık) glif dairelerinden bir segmented'dır, yer ile ayar aynı biçimi taşımaz (K-32, K-33); ray, yan liste ve çerçeveli panel yok.

## Görsel kurallar (lint ile denetlenir)

- Bileşen stilleri yalnızca semantic ve component token okur. Hex, `rgb()`, isimli renk ve primitive token yasak.
- Tek çizgi kalınlığı: `border-width: 1px`. 2 px işaretler (aktif sekme, segmented seçimi, meter dolgusu, yükleme çizgisi) `box-shadow: inset` ya da 2 px yükseklikli öğeyle çizilir.
- `border-radius: 0`. Tek istisna: durum noktası ve radio (`50%`); yuvarlak segmented'ın glif daireleri de birer radiodur (K-33).
- Sınır yok, gölge var (K-80): sayfadaki nesne (sheet, datagrid, kart, sayfa kipinde sihirbaz …) dört yandan çizgiyle kapanmaz; kenarı saydam 1 px kalır, sayfadan `var(--nf-sheet-shadow)` ile kalkar, tıklanan nesnenin hover'ı `var(--nf-sheet-shadow-hover)`, odakta hâle gölgenin üstüne eklenir. `frameless`/`flush` gölgesizdir. Çizgili kalan: band ve satır çizgileri, bölücüler, kabuk dikişleri, seçim çizgisi, kbd, renk örnekleri, glif kareleri.
- Gradyan ve blur yok. `box-shadow` yalnızca `inset` ya da bulanıklığı 0 olan yayılım. İstisnalar: nesnelerin gölgesi `var(--nf-sheet-shadow)` / `var(--nf-sheet-shadow-hover)` (K-80), katmanların gölgesi `var(--nf-overlay-shadow)` (K-76, K-79), klavye odağı `var(--nf-focus-halo)` / `var(--nf-focus-halo-inset)` (K-10, K-14) ve turun perdesi (bulanıksız yayılım). Gölge yalnız token olarak yazılır.
- Katmanlar (menü, sağ tık menüsü, alt menü, select paneli, popover, dialog, sihirbaz penceresi, çekmece, toast) kenarsız, çerçevesiz ve paspartusuzdur: `surface-sheet`, sayfadan `var(--nf-overlay-shadow)` ile kalkar (K-76, K-79). Katmana çerçeve ya da paspartu çizme. Alt menü üstünden geçen işaretçiyle değil, basışla açılır (K-76).
- Dört çizgi görevi, dört token: sayfa içeriği → `line-rule`; sheet'in band dikişi ve kabuğun bölge dikişi → `line-frame` (nesneyi dört yandan kapatmaz, K-80); nesnenin içini bölen, çerçeveye değmeyen (18 px içeride) → `line-divider`; sheet içinde kenardan kenara satır → `line-row`.
- Üç yüzey: `surface-ground` (sayfa), `surface-sheet` (veri yüzeyi, kabuk, katman), `surface-band` (sheet içindeki başlık/alt bilgi şeridi).
- Renk = durum. Normal durum nötrdür; `accent` yalnızca etkileşim, `status-*` yalnızca durum için.
- Durum çerçevede taşınır: hover, seçim ve odak çerçeve/çizgi/zemin tonunu ya da nesnenin gölgesini değiştirir, içerik yerinden oynamaz.
- Kontroller hissedilir, çizilmez (K-8): field, select, checkbox, radio, switch, segmented ve tag kenarsız plakalardır; hover tonu koyulaştırır, etkileşimin yeri soluk accent plakadır, hata soluk critical plakadır. Ölçüler `naif-kararlar.md` K-8'de.
- Butonlar hissedilir, çizilmez (K-7): kenarsız, çizgisiz `fill-plate` plakası; primary ağırlıkla değil tonla ayrılır (soluk accent plakası, accent yazı). Hiçbir öğe ekranın geri kalanını bastırmaz. Hover'da daha koyu bir ton plakanın bütününde belirir, imleç gidince söner (fade, K-30); basış anidir. Butona çizgi ya da çerçeve koyma; istisna yalnız klavye odağı ve forced colors kenarı.
- Odak hiçbir yerde çizgi değildir, gölgedir (K-10, K-14). Tek başına duran her şeyde (buton, seçim kontrolleri, tag, bağlantı, sekme, kart) `:focus-visible { box-shadow: var(--nf-focus-halo); outline: 1px solid transparent; }`: soluk accent hâlesi; base.css'te varsayılan budur. Sheet içindeki öğede (menü öğesi, seçenek, satır, ağaç satırı) aynı hâle içe döner: `var(--nf-focus-halo-inset)`. Yüksek kontrastta hâle accent'e, içe dönük hâle 1 px accent çizgiye döner. Metin alanında plaka tonu.
- Yön mantıksaldır (D-3, K-27): kütüphanede fiziksel kenar yok (`margin/padding/border-left|right`, tek başına `left`/`right`, `text-align: left|right`); simetrik inset ve `:dir()` altındaki hizalama hariç. Hareket `var(--naif-ltr)` ile yönle döner. Sayı ve birimi, zaman ekseni her dilde soldan sağa. Lint ile denetlenir.
- Yazı yalnızca `--nf-type-*` token'larıyla. En küçük boyut 12 px; 10.5 px yalnızca LABEL. Kökte `font-feature-settings: "tnum" 1, "ss02" 1`. Inter ve IBM Plex Mono woff2 olarak gömülür; Google Fonts ya da CDN çağrısı yok.
- İkonlar 16 ızgarada, yalnız çizgi, `currentColor`, `vector-effect: non-scaling-stroke`; kalınlık bileşenden gelir (glyph 1.1, ui 1.3, chevron 1.5). Dolu ikon yok.
- Hareket üç türdür: ağaç çevirme oku (140 ms), belirsiz yükleme (grid, toast ve görev çubuğundaki aynı 2 px çizgi; buton busy'de aynı ritimle alttan dolan su, K-84) ve hover tonu (butonda belirip sönen ton, kontrol plakalarında ton geçişi; `--nf-motion-hover`, K-7, K-8, K-30). `prefers-reduced-motion` altında hepsi durur. Başka geçiş ya da animasyon ekleme.

## Veri ve davranış

- Sayılar `Intl.NumberFormat` ile; kapasite 1024 tabanında; saat kullanıcının saat diliminde, tooltip'te UTC karşılığı (§9).
- Değer ve birim ayrı `span`; birim `text-tertiary`, 400 ağırlık. Sayı kolonları sağa yaslı.
- Eski veri asla sağlıklı görünmez: `unknown` (kesik halka), gri değer ve "as of" saati.
- Canlı güncelleme seçimi, sıralamayı, kaydırma konumunu ve açık ağaç düğümlerini bozmaz.
- Yetkisiz eylem gizlenmez: `aria-disabled="true"` + gerekçe, gerekçe Naif tooltip'inde (`disabledReason`; native `title` yok, K-13). `disabled` özniteliği tooltip'i öldürür, kullanma.
- Onay penceresi: başlık soru, onay butonu eylemin adı ve sayısı, açılışta odak Cancel'da; veri silen geri dönüşsüz eylemde nesne adı yazdırılır (§17).
- Toast yalnızca kullanıcının başlattığı işin sonucu içindir; alarm ve sistem olayı toast olmaz.
- Boş, eşleşme yok, yükleniyor, yenileniyor, kısmi, hata, eski veri, yetkisiz, bulunamadı durumları tek durum bileşeniyle ve içeriğin yerinde gösterilir; spinner ve skeleton yok (§19).
- Metin seçilebilir kalır; `user-select: none` yalnızca sürükleme tutamağında.

## Erişilebilirlik

- Önce native öğe: `button`, `a`, `input`, `table`, `dialog`. `div` + `role` ile buton yazma.
- Kontrast değerleri spec §15'te. Yeni bir metin/zemin çifti kullanıyorsan oranı hesapla ve PR'a yaz.
- `box-shadow` ile çizilen her işaretin `@media (forced-colors: active)` altında `border` ya da `outline` karşılığı olur.
- Büyük harf LABEL için kapsayıcıda doğru `lang` (İngilizce arayüz metni `lang="en"`, Türkçe metin `lang="tr"`); yoksa "VİEW" gibi hatalı büyük harf çıkar.
- Ağaç: `role="tree"` / `treeitem`, `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded`, `aria-selected`; sanallaştırılmış ağaçta `aria-activedescendant`.
- Select combobox desenidir (`combobox` + `listbox` + `option`); satır eylemleri `menu` + `menuitem`; dialog `aria-modal` + odak tuzağı.

## Her değişiklikten sonra

- `npm run gates` (token, stil, kontrast, ikon, açılış betiği), `npm run lint`, `npm test`, `npm run check:package` (yayınlanacak paket), açık/koyu ekran görüntüsü, axe-core taraması, 320 px yeniden akış, sağdan sola geçiş ve sunucudan hydration (`AXE_CORE=… npm run verify`, vitrin açıkken; vitrin sunucuda çizilir, K-36).
- `naif-reference.html` ilgili sekmesiyle karşılaştır; farkları "bilerek farklı" ve "düzeltilecek" diye ayır.

## Yapma

- Token değerini bileşende ezme. Yeni bir değer gerekiyorsa `naif-tokens.json` için öneri yaz.
- Yeni renk, gölge, radius, yazı boyutu ya da aralık değeri uydurma.
- Referans sayfadaki CSS'i ya da sınıf adlarını kopyalama.
- Font, ikon ya da betik için dış ağ çağrısı ekleme.
