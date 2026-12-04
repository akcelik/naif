# Naif — Faz 6 doğrulama raporu

2 Aralık 2026. Spec §16'nın son fazı: açık ve koyu temada referansla karşılaştırma, erişilebilirlik taraması, yüksek kontrast (forced colors) öykünmesi ve klavye testleri. Kabul ölçütü: fark listesi kapatılmış. Kararlar `naif-kararlar.md` K-21'de.

## Kapsam ve yöntem

- **Showcase'in 12 sayfası**, açık ve koyu temada, rahat ve sık yoğunlukta: `/`, `/durum`, `/temel`, `/ikonlar`, `/kontroller`, `/katmanlar`, `/kabuk`, `/kartlar`, `/datagrid`, `/agac`, `/durumlar`, `/grafikler`.
- **Görsel referans** `naif-reference.html`'in 11 sekmesi (overview, kabuk, agac, datagrid, kartlar, konfigurasyon, katman, durum, grafik, ikon, temel), iki temada.
- **Araç:** başsız Chrome, CDP üzerinden (Playwright yok; bağımlılık kuralı K-1). Ölçüler `getComputedStyle` / `getBoundingClientRect` ile alındı, her ekran görüntüsüne bakıldı. axe-core, depo dışından (UIStruct'ın kopyası) sayfaya enjekte edildi; Naif'e bağımlılık olarak girmedi.
- **Yüksek kontrast:** CDP `forced-colors: active` + `prefers-color-scheme` (açık ve koyu sistem paletleri). Chrome bu kipte yazının arkasına Windows gibi bir zemin plakası çizer.
- **Klavye:** her sayfada gerçek Tab / Shift+Tab basışlarıyla (`Input.dispatchKeyEvent`) uçtan uca yürüyüş; bileşik bileşenler spec'teki tuş tablolarıyla tek tek sürüldü.
- **Yeniden akış:** 320 CSS px genişlik ve %200 yakınlaştırma (640 CSS px).
- Her bulgu üçe ayrıldı: **bilerek farklı** (bir karar ya da spec satırı karşılıyor), **düzeltilecek**, **soru** (kararla kapatıldı).

## Sonuç

| | Bulgu | Düzeltildi | Kararla kapandı | Bilerek farklı |
| --- | --- | --- | --- | --- |
| Görsel karşılaştırma | 33 | 11 | 5 (3'ü düzeltmeyle) | 17 |
| Erişilebilirlik kipleri ve klavye | 26 | 15 | 7 (6'sı düzeltmeyle) | 4 |

Açık kalan düzeltilecek bulgu yok. Bilinen açıklar aşağıda ayrıca yazılı.

## Görsel karşılaştırma

### Düzeltilenler (commit `fac7e01`)

| No | Ne vardı | Ne oldu |
| --- | --- | --- |
| F1 | Ağaç glifleri ve arama ikonu, sayfa hangi sırayla yüklendiyse ona göre birincil mürekkeple çıkıyordu: ikonun temel kuralı (`color: inherit`) aynı ağırlıktaki kurallarla yarışıyordu. | `naif-icon` renk yazmıyor; renk zaten miras alınıyor. |
| F2 | Grafik yüklenirken çizim 2 px aşağı kayıyordu (yükleme çizgisinin `position: relative`'i kazanıyordu). | Grafiğin yükleme çizgisi iki sınıfla konumlanıyor; yer ayırmıyor. |
| F3 | Aynı türde, bugün yalnız yükleme sırasıyla doğru duran kurallar (dialog ×, advisory, chevron ve onay glifi renkleri). | Dialog × iki sınıfla; renkler F1 ile çözüldü. |
| F4 | Menü bağlamı kimlikleri büyük harfe çeviriyordu ("DC2.TND.VG.01"). | Türden sonraki ad kendi harfiyle (K-16). |
| F5 | Türkçe başlıkta İngilizce ton sözü "CRİTİCAL" çıkıyordu. | Ton sözü `lang="en"`. |
| F6 | Künye başlıklarında API adları büyük harfe dönüyordu (NAIFPAGEHEADER). | API adları kendi harfiyle, mono. |
| F7 | Görev çubuğunun LABEL'ları `text-tertiary`'ydi. | `text-secondary`, kabuğun öbür LABEL'ları gibi. |
| F8 | Aramanın "Ctrl K" ipucu sans yazıyla. | Mono 12, menü kısayolu gibi; çerçevesiz. |
| F9 | Eski veri örneğinde son değerler yerine "—" vardı. | Son değerler gri çiziliyor. |
| F10 | Yazı tablosunda elle yazılmış "1 284" ve sans bir host adı. | `Intl.NumberFormat` ile "1,284"; host olmayan bir ad. |
| F11 | Bir sheet satırında VM adı fiilin içinde, sans. | Nesne mono kendi yerinde. |
| S1 | Kolon grubu adı ilk kolonun hizasını alıyordu. | Grubun başından başlıyor (referans). |
| S2 | Yüzde biçimi bileşenden bileşene değişiyordu (48.0% / 74%). | Her yerde en fazla bir ondalık. |
| S3 | Eski satırın meter dolgusu canlı görünüyordu. | `naif-meter` `stale`: dolgu gri, eşikte de renk yok. |

### Bilerek farklı olanlar

| Fark | Karşılayan |
| --- | --- |
| Butonlar kenarsız plaka; primary soluk accent plaka; hover yayılan ton; busy de bir ton. | K-7, K-7 eki |
| Alan, arama, select, checkbox, radio, switch, segmented, tag kenarsız plaka; hata kırmızı plaka, etiket nötr kalır. | K-8, K-10 |
| Menü, select paneli, dialog ve toast çizgisiz; 6 px paspartu. | K-9, K-13 |
| Odak her yerde hâle; sheet içinde içe döner. | K-10, K-14, K-19 |
| Kabuk: raydaki etkin görünüm accent plaka; bölgeler sheet + çerçeve çizgisi; içerik iç boşluğu 28. | K-16, §18 |
| Nesne başlığı durum taşır; stat strip birimleri ayrı span; uzun mono kimlikler `.`'da kırılır. | K-16 |
| Sekme işareti ayrı bir öğe; watch/critical sayaç 500. | K-16, §9 |
| Stat strip'in mono alt satırı 12.5 (referans 12). | §5; K-20 açık konusu |
| Kart ve sheet LABEL'larında kimlik kendi harfiyle. | K-16, K-20 |
| Kart odağı hâle; property sheet kalemleri ve satır boşluğu. | K-14, K-16 |
| Kapasite "41.0 GB"; VM adı sans; sağa yaslı kolonda sıralama oku önde. | K-18, §12, §14 |
| Toast başlığı 13/500; nokta 8 px. | §17, K-13 |
| Eski veri kesik halka; boş durum kutusu `line-dashed`; hata kod kutusu. | K-20 |
| Grafik aralık seçimi plaka; eski kuyruk gri ve kesik. | K-20, K-8 |
| İkon sayfası örnekleri 24/16 px, glif kutusuz ve birincil mürekkeple. | K-4, K-21 |
| Açık select tetikleyicisi ton alır; panel 6 px altta. | K-9, K-13 |
| Band yüksekliği kenarıyla 40 px (referansta 41; `box-sizing`). | K-21 |

### Temiz çıkanlar

Sayfa başı (breadcrumb, glif kutusu, başlık, sekmeler, stat strip, advisory ve aralarındaki 18 / 22 / 24 / 20 px), kabuk ızgarası (48 / 280 / 1fr × 48 / 1fr / 36; arama içerik kolonuyla hizalı), ağaç satırı (30 px, 0 12 0 10, 13 px; ok 16/12/1.5; glif 4/8; sinyal 10), datagrid (12 16; th 9 14; td 11 14, sıkta 8 14 ve 13 px), defter, nesne kartı (bütün bölgeler ve hâller), property sheet, durum karşılaştırması, katmanlar (menü ve seçenek 32, sıkta 28), durum bileşeni, grafikler (sıralı çubuk 190 / 1fr / 48, satır 32, çubuk 8), 198 ikonun kalemleri (glif 1.1, arayüz 1.3, chevron 1.5), temel kontrollerin bütün ölçüleri. İngilizce LABEL'ların hepsi `lang="en"`; noktalı İ hatası yalnız F5'teydi. Koyu temada her metin, durum rengi, hâle, perde ve tooltip okunaklı.

## Erişilebilirlik kipleri ve klavye

### Düzeltilenler (commit `3c1a755`, A11Y-26 `ef08973`)

Her biri düzeltmeden önce yeniden üretildi; yüksek kontrast bulguları gerçek imleçle hover, gerçek basış ve klavye odağıyla, açık ve koyu sistem paletlerinde denendi.

| No | Önem | Ne vardı | Ne oldu |
| --- | --- | --- | --- |
| A11Y-01 | yüksek | Yüksek kontrastta gerçek imleçle hover, her butonun yazısını görünmez yapıyordu; pasif butonu tamamen boşaltıyordu. | Hover ve basışta bütün buton bir anda Highlight olur, yazı ve ikon üstünde HighlightText (kendi zemin plakaları olmadan). Yarım yayılmış ton yazının yarısını saklayacağı için bu kipte yayılma yok. Aynı hata busy butonda ve ghost butonun ikonunda da vardı; onlar da kapandı. |
| A11Y-02 | yüksek | Yüksek kontrastta seçili segmented bölümünde klavye odağı görünmüyordu. | Seçili bölümün içinde HighlightText odak çizgisi; hover Highlight kenar. Pasif seçili bölüm GrayText plaka. |
| A11Y-03 | yüksek | Yüksek kontrastta raydaki etkin görünümde odak görünmüyor, hover'da ikon kayboluyordu. | Etkin görünüm hover'da ve basılıyken Highlight kalır; odağı CanvasText çizgi. |
| A11Y-04 | orta | Yüksek kontrastta yetkisiz (`aria-disabled`) butonlar ve tag "+ Add" etkin görünüyordu. | İkisi de GrayText, native pasif gibi; hover almazlar. |
| A11Y-05 | orta | Metin alanı, select ve combobox tetikleyicisinde odak hâlesi plaka tonunun üstüne de düşüyordu (fareyle de). | İç input, native select, combobox tetikleyicisi, filtre alanı ve liste `box-shadow: none`; odak plaka tonudur (K-8). Yüksek kontrast odak çizgisi yerinde. |
| A11Y-06 | orta | Buton hâl tablosu %200 yakınlaştırmada taşıyor, butonlar üst üste biniyordu. | Tablo adlandırılmış bir kaydırma bölgesinde ("Buton durumları"); kolonlar `minmax(max-content, 1fr)`, butonlar binmez. 1440 px'te görünüş aynı. |
| A11Y-07 | düşük | Ağaçta seçili ve etkin satırın yüksek kontrast odağı Highlight üstünde CanvasText'ti. | Seçili satırın odak ve hover çizgisi HighlightText. Seçili satıra hover'da temanın soluk tonuna dönüp yazıyı kaybettiren ikinci bir hata da kapandı. |
| A11Y-08 | düşük | Tag ×'in yüksek kontrast odağı tag'in kendi kenarına düşüyordu. | Odak çizgisi ×'in içinde (−3 px). |
| A11Y-09 | düşük | Basılı buton yüksek kontrastta temanın tonlarını koruyordu. | A11Y-01 ile: basılıyken de Highlight. |
| A11Y-10 | düşük | 320 px'te datagrid araç çubuğundaki segmented filtre sarılmıyordu. | `.naif-segmented` sarılır (`flex-wrap`, `max-width: 100%`). |
| A11Y-11 | düşük | 320 px'te kabuğun görev çubuğu ucu kabuğun dışına itiliyordu. | 720 px altında alarm özeti gizlenir; sayaç ve aç/kapa kalır (§18). Tek başına görev çubuğu örneği de kabuk kapsayıcısıyla aynı kurala uyar. |
| A11Y-12 | düşük | 320 px'te status tablosu sayfayı genişletiyordu. | Tablo adlandırılmış bir kaydırma bölgesinde ("Nesne durumları"); Şekil A ve D'de 480 px altında ad durumun üstünde. |
| A11Y-13 | düşük | `/kontroller`'in dokuz künye bölgesinin adı aynıydı. | Her künyeye sınıf adı veriliyor (`NaifButton` …); "Yetkisiz" başlığı da `lang="tr"`. Yeni bir showcase testi bölge adlarının dolu ve tekil olduğunu denetler. |
| A11Y-14 | düşük | Cetvel işareti yüksek kontrastta kayboluyordu. | CanvasText ile çizilir. |
| A11Y-26 | düşük | (Düzeltme sırasında bulundu.) 320 px'te `/temel`'in yazı rolleri, `/agac`'ın Şekil B–D'si ve `/grafikler`'in çubuk sıralama çifti ile tarama ipucu sayfayı genişletiyordu; dar grafikte olay sözü çerçevenin solundan taşıyordu. | Roller ve ağaç hâlleri dar ekranda alt alta; ağaçlar kolona sığar; çubuk çifti `minmax(min(320px, 100%), 1fr)`. Tarama ipucu kendi yanında grafiğin kenarına kadar genişler, gerekirse satır kırar (tam genişlikte değişmez). İki yana da sığmayan olay sözü, öncekinin üstüne binen söz gibi tabloya, ipucuna ve özete bırakılır; çizgi kalır. |

### Kararla kapananlar

| No | Karar |
| --- | --- |
| A11Y-15 | Yüksek kontrast kuralları kitaptaki sabit hâlleri (`data-naif-state`) de kapsar: menü öğesi, segmented, alan odağı, grid'in klavye satırı, ray, tag ×, kart odağı, navigator tutamağı. Alt menüsü açık öğe de vurgulanır; vurgulu menü öğesinin bütün sözleri HighlightText, pasif öğenin hepsi GrayText; imlecin altındaki select seçeneği de vurgulanır. |
| A11Y-16 | Hedef WCAG 2.1 AA. WCAG 2.2'nin hedef boyutu (2.5.8) önce bilinen açık olarak bırakılmıştı; Faz 6 sonrasında o da karşılandı (aşağıda, K-22). |
| A11Y-17 | Select panelindeki pasif seçenek ↑ ↓ Home End ve harfle ulaşılır, seçilmez (Enter ve Space listeyi açık bırakır); gerekçesi okunur. |
| A11Y-18 | Eylem taşıyan toast kendiliğinden kapanmaz (WCAG 2.2.1). Kabuğun içine konmuş `naif-toast-outlet` doluyken görev çubuğundan sonra F6 bölgesidir (`'toasts'`). Toast kullanan ama kabuk kullanmayan bir uygulama kabuğu taşımasın diye bağ bir iç token'la (`NAIF_SHELL_REGIONS`) kurulur. |
| A11Y-19 | Grafiğin klavye okuması pencere kullanıcının saat diliminde iki takvim gününe yayılınca günü de söyler ("Dec 2, 16:40: Memory 75% …"); 24 saatlik pencere hep iki güne yayıldığı için pratikte hep söyler. Ekrandaki ipucu değişmedi. |
| A11Y-20 | Yüksek kontrastta anlam için soluk yazılan metin `GrayText` olur: ağaçta kapalı VM, grid'in eski satırları (birim, alt satır, boş tire), stat strip'in eski değeri, status off ve unknown, meter'in eski değeri. Eski satırdaki kontroller kendi renklerini korur. |
| A11Y-21 | Grid'in kaydırma alanı yana taştığında, içinde odaklanabilir öğe olsa da, adlandırılmış ve odaklanabilir bir bölge (`role="region"`, `tabindex="0"`; ad yoksa `labelledby`). |

### Bilerek farklı olanlar

- **Hareket:** kontrol plakalarındaki hover ton geçişi (K-8) ve yükleme çizgisi ailesi (buton busy, toast, görev çubuğu) izinli harekettir; CLAUDE.md'deki kural buna göre yazıldı. Azaltılmış harekette hepsi duruyor.
- **Soluk hâle:** dinlenme kontrastı düşük (en fazla ~21/255 parlaklık farkı); K-10 bunu kabul eder, "daha fazla kontrast" ayarında accent'e döner.
- **Kitabın tekrarları:** aynı kabuk örneği birden çok kez çizildiği için axe'ın en iyi uygulama kuralı `landmark-unique` uyarır; WCAG kuralı değil (K-12).
- **Bilinçli sekme durakları:** API ve defter kaydırma bölgeleri, grafik çizimleri, ağaç kabı, ayırıcı, sekme paneli, satır odağı açık grid satırları, tek başına duran saatler.

### Temiz çıkanlar

- **Tab yürüyüşü:** 12 sayfa × 2 tema; hiçbir öğe ulaşılmaz kalmadı, tuzak yok, her durakta odak görünür; "İçeriğe geç" bağlantısı her sayfada ilk durak.
- **Bileşik bileşenler spec'teki tuşlarla:** menü (oklar, Home/End, harfle atlama, alt menü, Esc, Tab), select paneli (combobox deseni, `aria-activedescendant`, filtre), dialoglar (açılışta odak, tuzak, geri dönüş, Esc, ad yazdırmalı silme), toast rolleri, tooltip (400 ms, Esc, `aria-describedby`), sekmeler (tablist), datagrid (sıralama, seçim, sayfalama, satır menüsü, satır odağı), ağaç (§14 tuş tablosu, filtreden ↓), grafikler (← → okuma, "View as table"), kabuk (F6 / Shift+F6, Ctrl K, ayırıcı, görev paneli, çekmece).
- **Azaltılmış hareket:** 11 sayfada bütün geçiş ve animasyonlar 0 ya da yok; yükleme çizgisi tam genişlikte %40'ta duruyor.
- **Daha fazla kontrast:** hâle accent'e, içe dönük hâle 1 px accent çizgiye dönüyor; üçüncül yazı koyulaşıyor (iki temada).
- **axe:** WCAG 2.1 A/AA kuralları; 12 sayfa × 2 tema dinlenmede ve sık yoğunlukta, ayrıca menü, select (kısa, uzun, eşleşme yok), dört dialog, toast, tooltip, görev paneli, çekmece, seçimli grid ve satır menüsü, filtreli ve sonuçsuz ağaç, grafik okuma ve tablo hâlinde: 0 ihlal.
- **Yüksek kontrast:** plakalar ve kenarlar, seçim işaretleri, meter, yükleme çizgileri, durum noktaları, ağaç çizgileri ve eşleşme, durum bileşeni, grafik işaretleri, kabuk ayırıcısı sistem renkleriyle görünüyor.
- **Yeniden akış (düzeltmelerden sonra):** 320 CSS px'te 12 sayfanın hiçbiri yana kaymıyor (belge genişliği = pencere); 640 CSS px'te de. Tablolar, API tabloları, gridler ve sekme çubukları kendi adlandırılmış bölgelerinde kayıyor.
- **Düzeltmelerden sonra yeniden:** axe 12 sayfa × 2 temada 0 ihlal; normal görünüşte 12 sayfanın tam ekran görüntüsü önce ve sonra piksel piksel karşılaştırıldı, yalnız istenen farklar var (yeniden yazılan notlar, "YETKİSİZ", künye başlıklarındaki sınıf adı); yüksek kontrastta buton hover'ı ve seçili segmented odağı iki sistem paletinde göz ile.

## Faz 6 sonrası (K-22)

Raporun ilk hâlinde bilinen açık olarak yazılanlardan kapatılabilenler:

| Ne vardı | Ne oldu |
| --- | --- |
| WCAG 2.2 hedef boyutu (2.5.8): axe grid başlığındaki "tümünü seç" kutusunda takılıyordu (16 px, ardındaki sıralama butonuna bitişik). | Sıralama butonunun tıklama alanı 4 px geriden başlar; boşluk istisnası sağlanır, görünüş değişmez. 12 sayfa × 2 tema × 2 yoğunlukta, 1280, 640 ve 320 px'te 0 bulgu. |
| Toast'un F6 bölgesi olması vitrinde gösterilmiyordu. | `/kabuk` Şekil F'nin kabuğu sayfanın toast yığınını taşır: içerik → görev çubuğu → toast ("Open task") → içerik. |
| (Bunu gösterirken bulundu.) Kabuktaki yığından önce bir toast gösterilmişse `<body>`'deki yığın kalıyor, toast'lar iki kez görünüyordu; yerleştirilen yığın gidince ekrandaki toast'lar kayboluyordu. | Toast'ları bir anda tek yığın gösterir (son yerleştirilen); `<body>`'deki yığın yerleştirilen gelince kalkar, yerleştirilen gidince toast'lar bir öncekine ya da `<body>`'ye geçer. Birim testiyle ve tarayıcıda (`/kabuk`'tan çıkınca üç toast `<body>`'de, birer kez). |
| Denetim betikleri depoda değildi. | `npm run verify` (`scripts/verify.mjs`): 12 sayfa iki temada axe (WCAG 2.0/2.1 A, AA ve 2.5.8) ve 320 px yeniden akış. Bağımlılık eklemez; axe-core `AXE_CORE` ile verilir. Hatayı yakaladığı da denendi: kutu düzeltmesi geri alınınca `/datagrid`'de iki temada target-size bulgusu verdi. |

## Bilinen açıklar

- Metin yakınlaştırması (yalnız yazının büyütülmesi) başsız Chrome'da öykünülemediği için denenmedi; sayfa yakınlaştırması denendi. Yazı boyutları px token'larıdır; WCAG 1.4.4'ü sayfa yakınlaştırması karşılar.
- Gerçek Windows Yüksek Karşıtlık ve ekran okuyucularla (NVDA, JAWS, VoiceOver) el ile deneme yapılmadı; denetim öykünme ve ARIA ağacı üzerindendir.
- Yüksek kontrast ve klavye yürüyüşü `npm run verify`'a girmez; göz işidir.

## 1.0 yolu (K-36, K-37)

3 Aralık 2026. `npm run verify` artık iki tarayıcıda ve sunucudan çizilmiş sayfalarda koşar.

| Denetim | Chrome | Firefox 161 |
| --- | --- | --- |
| axe, 12 sayfa × 2 tema | 0 ihlal | 0 ihlal |
| Hydration (dev derlemesi, her sayfa) | atlanan bileşen yok, NG0 uyarısı yok | atlanan bileşen yok, NG0 uyarısı yok |
| 320 px yeniden akış | 12 / 12 | 11 / 12, düzeltildi: `/kabuk` 327 px, stat'ın "as of" etiketi |
| Sağdan sola: axe ve 320 px | 12 / 12 | 12 / 12 |

- Üretim derlemesi (Pages) Pages gibi davranan statik bir sunucuda da denendi: konsolda hata yok, bilinmeyen adres boş kabuktan ana sayfaya düşüyor, sonda eğik çizgili adres açılıyor.
- Safari, gerçek ekran okuyucular ve Windows Yüksek Karşıtlık hâlâ göz işidir (yukarıdaki "Bilinen açıklar").

## Görsel karşılaştırma ve CI (K-39)

4 Aralık 2026. `npm run visual` vitrini başka bir commit'in vitriniyle şekil şekil, piksel piksel karşılaştırır. CI her push'ta bunu ve `verify`'ı koşar.

| Koşu | Birim | Sonuç |
| --- | --- | --- |
| Chrome, sihirbaz (081f014) tabanına (c4a48fe) karşı | 975 | 9 fark, hepsi istenen: Katmanlar fihristi, Durum'un bileşen sayacı ve katalog tablosu (üç değişkede); 24 yeni birim (sihirbaz) |
| Firefox, aynı kod iki ayrı derlemede | 975 | 975 aynı, gürültü yok |

- Kararlılık dört koşuda kuruldu. Her biri ilk koşuda bir yanlış fark veriyordu: datagrid'in yükleme örneği, sihirbazın altında kalan bölümlerin alt piksel kayması, toast butonlarında LCD ile gri antialiasing arasında geçiş, × ikonunda iki pikselde 2–3 düzeylik rasterleştirme farkı. Çözümleri K-39'da.
- Sonradan (K-41): içerik tam pikselle kaydığında SVG yollarının yumuşatması değişiyordu. Her blok iki çizimde aynı yüksekliğe indirilir; çubuk 2 px uzunken 975 birimden yalnız 36 çubuk farklı kaldı.
- CI'daki axe adımı denendi: sabitlenen bütünlük özeti doğru tarball'ı geçirir, yanlış özet işi durdurur.
- Görsel karşılaştırma yüksek kontrastı, hover'ı ve klavye yürüyüşünü kapsamaz; bunlar vitrinde iğnelenmiş durumlar (`data-naif-state`) olarak çizildiği kadarıyla girer.

## Katı CSP (K-40)

4 Aralık 2026. Politika: `script-src` ve `style-src` nonce ile, Trusted Types zorunlu. Üretim derlemesi, 12 sayfa.

| Çizim | Chrome | Firefox |
| --- | --- | --- |
| Tarayıcıda (CSR) | 0 ihlal | 0 ihlal |
| Sunucuda (önceden çizilmiş) | 1 379 ihlal, hepsi `style-src-attr`; hydration'dan sonra hepsi CSSOM ile uygulanmış | — |
| Sunucuda, `style-src-attr 'unsafe-inline'` ile | 0 ihlal | — |

- Denemenin duyarlığı: stil nonce'u kaldırılınca iki tarayıcı da `style-src-elem` ihlallerini saydı.
- Katmanlar (menü, select, dialog, tooltip, toast) açılarak denenmedi. Kaynakta stil yazan her yol CSSOM'dur; CSP onları yönetmez.
- Tema tarifi: kökte verilen mor bir ölçek birincil butonu iki temada beklenen renge getirdi; bir bölgede verilen ölçek etkisiz kaldı.
