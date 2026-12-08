# UIStruct'tan Naif'e geçiş

Kararlar K-60, K-61 ve K-62. UIStruct'la yazılmış bir uygulama Naif'e önekini değiştirerek geçer. Bu belge iki şey söyler: önek değişiminin nasıl yapılacağını ve önek değişiminin taşımadığı şeyleri.

## 1. Önek değişimi

| UIStruct | Naif |
| --- | --- |
| `@akcelik/strct` | `@akcelik/naif` (birincil giriş her adı taşır) |
| `strct-…` (öğe, sınıf, CSS sınıfı) | `naif-…` |
| `strctX` (öznitelik, yönerge, şablon) | `naifX` |
| `StrctX` (sınıf, tip, servis) | `NaifX` |
| `STRCT_X` (sabit) | `NAIF_X` |
| `provideStrctX` | `provideNaifX` |
| `--strct-…` (bileşen değişkeni) | `--naif-…` |

**Saklanan seçimler.** UIStruct'ın `localStorage`'da tuttukları — tablonun kolonları (`strct-dg:<key>`), tema (`strct-theme`), palet (`strct-palette`) — Naif ilk okuduğunda kendi anahtarına kopyalanır (K-72). UIStruct'ın anahtarı silinmez, kopyalandığı andaki haliyle kalır: uygulama UIStruct'a dönerse her kullanıcı geçişten önceki düzenini bulur (K-75). Geri dönüş yolu açıkken `provideNaifUiStructWriteBack()` Naif'te yapılan her değişikliği UIStruct'ın anahtarına da UIStruct'ın biçimiyle yazar; işlev alır (`() => Date.now() < until`), yol kapanınca kendiliğinden durur. UIStruct'ın okuyamadığı yazılmaz: `system` tema `strct-theme`'yi siler (UIStruct o zaman sistemi izler), Naif'in kendi paleti `strct-palette`'e dokunmaz.

**Adlar.** Kanonik adla UIStruct'ın sapan adı arasındaki farklar `naif-sozluk.md`'dedir. UIStruct'ın sapan adı Naif'te uyum adı olarak çalışmaya devam eder; değiştirmek gerekmez, ama yeni kod kanonik adı kullanır.

## 2. Kabul edilen, ama Naif'in diliyle çizilen

Bu girdiler kabul edilir ve uygulama derlenir; yalnız görünüş UIStruct'takinden farklıdır. Sebebi Naif'in bağlayıcı görsel kurallarıdır (CLAUDE.md, spec).

| UIStruct'ta | Naif'te | Sebep |
| --- | --- | --- |
| badge `solid` | dolgu yok; nokta ve söz | K-7, renk durumdur |
| badge, empty-state `tone` (serbest renk) | çizilmez (empty-state'te yalnız glifi durum sözünü alır) | renk durumdur |
| status-dot `pulse`, state-ribbon `pulse` | hareket yok | §hareket: yalnız üç hareket |
| status-dot `size` sm/md | ikisi de 6 px nokta | §9 |
| empty-state `variant="denied"` | nötr mürekkep (UIStruct'ta uyarı tonu) | yetkisizlik bir arıza değildir |
| empty-state `variant="loading"`, `naif-spinner` | 400 ms sonra 2 px yükleme çizgisi; spinner kendi kutusunda, söz çizginin üstünde | §19: dönen çark yok; K-67 |
| button `outline` | `neutral` gibi, çizgisiz | K-7 |
| button `solid` | dolgu yok | K-7 |
| button `link` | accent söz, alt çizgi yok, odakta hâle | K-7, K-10 |
| button `mini` | tag ölçüsü (2 × 8 iç boşluk, 12/500 yazı, 12 px ikon) | ölçü uydurulmaz |
| button `disabledReasonPosition` | kabul edilir; Naif tooltip'i yerini kendi seçer | K-13 |
| gauge, durumsuz | mürekkep; renk yalnız eşik aşılınca, eşit aşmak değildir | K-20 |
| modal `chromeless` | sihirbazın genişliği: 200 px liste + 880 px form = `xl` (1080); özet bütüne 220 px ekler (UIStruct'ta 232 + 864, özetle +280) | Naif sihirbazının ölçüleri; form daralmaz (K-72) |
| modal `variant="glass"` | düz sheet, bulanıklık yok | K-9 |
| modal, sihirbaz penceresi, popover, select paneli, çekmece, toast: gölge | hepsi Naif'in tek katman gölgesiyle kalkar (`--nf-overlay-shadow`, ilk halkası bulanıksız 1 px); kenar, çerçeve ve paspartu yok. UIStruct'ın katmanları da gölgeliydi; değeri Naif'indir | K-76, K-79 |
| kart, nesne kartı, sheet, datagrid, tablo, ağaç paneli, sayfa kipinde sihirbaz, kod kutusu …: kenar | dört yandan çizgi yok; nesne sayfadan Naif'in yumuşak nesne gölgesiyle kalkar (`--nf-sheet-shadow`), tıklanan nesnenin hover'ı gölgeyi büyütür. Band ve satır çizgileri, kabuk dikişleri, kbd ve renk örnekleri çizgili kalır | K-80 |
| alert | renkli kutu değil: zeminde cümle ve `line-rule`; renk yalnız işarette ve (verilmişse) etikette. UIStruct gibi etiket yalnız `label` verilince çizilir | §17, renk durumdur, K-73 |
| alert dar yerde (560 px'ten dar) | işaret, etiket ve × ilk satırda; eylem cümlenin altına, sona iner. UIStruct'ta tek satırdı, eylem cümlenin ilk satırının sonunda | K-68 |
| `strctBytes`, `strctFormatBytes` 1024 tabanında "1.5 GiB", "512 KiB" | aynı sayı Windows'un yazımıyla: "1.50 GB", "512 KB"; üç hane. `binary: false` 1000 tabanında "kB", "MB" | §9, K-18, K-71 |
| alert, toast türleri | success → `status-ok`, warning → `status-watch`, critical → `status-critical`, info → accent | §9 |
| dropdown öğesi ikonunun `tone`'u | çizilmez | renk durumdur |
| dropdown öğesinin `hint`'i | native `title` değil, öğenin sonunda söz | K-13 |
| menü ve tooltip `left`/`right`, `right-start`/`left-start` | mantıksal `before`/`after`; sağdan sola yazıda yer değiştirir | K-27 |
| segmented `md` | 30 px (`sm` 28, `lg` 40) | K-8 |
| input-otp `sm` | yok; `md` (32) ve `lg` (40) | K-8 |
| field dışında native `select[naif-input]` | platformun oku kalır | native select Naif'in okunu taşıyamaz |
| checkbox açıklaması | etiketin dışında, `aria-describedby` ile bağlı | erişilebilirlik |
| datagrid `error` | satır yoksa §19 hata durumu; satır varsa satırlar gri ve eski, üstte "as of" ve Retry; kırmızı bant yok | eski veri asla sağlıklı görünmez |
| datagrid `filtering.align` (varsayılan) | arama başta | |
| datagrid `columnChooser`, `state.sync` | araç çubuğunun sonunda ikon butonları; seçici bir dropdown | |
| datagrid kolon seçicisi | ilk kolon (satır başlığı) listede yok, `hideable: true` denmedikçe | |
| datagrid `selection.mode: 'single'` | yuvarlak plaka üstünde native radio | K-8 |
| datagrid `paging.loadingMore` | yükleme çizgisi ve kilitli buton | spinner yok |
| datagrid `expandable` | 140 ms çevirme oku | §hareket |
| datagrid `toolbarSize` | yalnız arama alanının boyu | |
| datagrid `compact` | `data-naif-density="compact"` | K-15 |
| datagrid'in verilen px genişlikleri ve sarması | varsayılanda tablo tek satırlık genişliğindedir: verilen genişlik tutulur, hücre sarılmaz (yalnız `wrap` kolonu), kâğıt dar gelince tablo yana kayar. UIStruct'ın düzeni uygulama düzeyinde bir varsayılandır: `provideNaifDatagridDefaults({ fit: 'sheet', wrap: 'unless-single-line' })` tabloyu kâğıda sığdırır (verilen genişlikler sığmayınca içeriklerine doğru iner, genişliksiz kolon kalanı alır, başlığından dar olmaz) ve `singleLine` olmayan tablonun değerlerini sarar. UIStruct sığdırırken hücreyi keserdi; Naif kesmez: sayı ile birimi, makine adı (`mono`) ve `wrap: false` kolon tek satırda kalır, sarılamayan bir değer tabloyu o kadar geniş tutar. Tablonun kendi `[minWidth]`'i her zaman kazanır | metin seçilebilir ve bütün kalır, K-78 |
| card, metric tile, list, accordion: durum rayı | rayı yok: başta nokta ve söz; kritik kartın başlığı soluk plakada, metric tile'da değer durumun renginde | renk durumdur, çerçeve tek çizgi |
| card, metric tile `interactive` yükselmesi | çerçeve koyulaşır; seçili ya da basılı olan çift mürekkep çizgi | gölge yok |
| card, metric tile `loading`, iskelet | üst kenarda yükleme çizgisi, `aria-busy`; değerin yerinde sessiz tire | §19: iskelet yok |
| list `div role=button`, breadcrumb `role=button` span | native buton | önce native öğe |
| list'te pasif öğenin opaklığı ve `not-allowed` imleci | `text-disabled` mürekkep, gerekçe Naif tooltip'inde | K-13 |
| list'in varsayılan kesmesi (ellipsis) | Naif hep sarar | metin seçilebilir kalır |
| tabs native `disabled` | `aria-disabled`: oklar sekmeye uğrar, açmaz | K-13 |
| code'un katlama oku | ağacın 140 ms dönüşü; satır içi kod kutusuz mono | §hareket |
| tree `rollup` sayıları, `badge` running/success/info | halkaya katlanır, sayı çipi yok; kapalı dalın sorun sayısı halkanın yanında renksiz mono bir sayıdır ve söylenir; söz halkanın ağırlığını da taşır (", 2 issues inside, the worst critical"; uyarı ağacın `stateWords`'teki sözüyle). Kendi `issueInsideCount`'unu veren uygulama üçüncü ve dördüncü argümanı (`worst`, `worstText`) kullanmadıkça kendi sözünü duyar | renk durumdur, bilgi yalnız renkle verilmez; K-71, K-72, K-77 |
| tree `density` | yalnız öznitelik; satır 30 px | |
| header `accent`, shell service `railTone` | çizilmez | renk durumdur |
| header'ın çekmece düğmesi 768 px ekran altında | `naif-vertical-nav`'lı kabukta UIStruct gibi 768 px ve altında, ama ekranın değil kabuğun genişliğiyle (container query); Naif'in kendi navigator'ında 1080 px altında | K-73 |
| rail'in etkin satırı, daraltılmış rayın `title`'ı | soluk accent plaka; Naif tooltip'i | K-8, K-13 |
| wizard'ın yatay varsayılanı | dikey; `provideNaifWizardDefaults({ orientation: 'horizontal' })` UIStruct'ınkini verir | K-65 |
| login `art` (network, grid) | çizilmez; resim `[naifLoginArt]`'a | |
| theme paletleri, varsayılan koyu | saklanır, çizilmez, `data-palette` yok; varsayılan sistem | Naif'in tek paleti |
| theme-switcher'ın palet noktaları, `tone` | çizilmez | |
| icon `strokeWidth`, `lg` 18 px | çizilmez; `lg` 20 px | ölçü token'dan |
| icon sayı hapı | glifin yanında mono sayı | |
| progress eşiğin altında yeşil, eşitlikte renk | sessiz nötr; eşitlik aşmak değildir | K-20 |
| progress işaretleri | 1 × 10 px çentik | |
| tag `shape="pill"`, `mono` | kare; tag hep mono | köşe 0 |
| avatar daire, `accent` / `accent-soft` | kare; accent tonları nötr | köşe 0, accent yalnız etkileşim |
| chart `glow`, `dots`, `strokeWidth`, yumuşak eğri, gradyan alan | kabul edilir, çizilmez; düz çizgi, düz alan | gölge ve gradyan yok |
| chart `chart-1` … `chart-8` renkleri, legend ve donut `color` | dört mürekkep, düz ya da kesik; `chart-N` N. serinin çizildiği mürekkeptir (5–8, 1–4'ü yineler). Dörtten çok seri geliştirmede uyarır; fazlası `naif-small-multiples`'a | §20, K-73 |
| chart eşik çizgisi, canlı kaydırma, nabız, hover noktaları | üçüncül kesik çizgi, aşılan kısım durum renginde; hareket yok | §hareket |
| ▲ ▼ değişim okları | `+` `−` `±` | |
| gauge `thickness`, heatmap eşiği `>=` | çizilmez; `>` | K-20 |
| bytes, duration, `digits` | 1024 tabanında GB/TB, üç hane; "2 m 14 s" | K-18 |
| confirm `confirmLabel` verilmezse | outlet'in sözü, o da yoksa "Confirm" ve geliştirme uyarısı | §17 |
| `strct-tree-node` ile yazılmış ağaç | ağaç düğümleri veri satırı olarak çizer: tek `role="tree"`, düz satırlar, `aria-activedescendant`; ağaç tek sekme durağıdır | K-66 |
| yazılmış düğümün kimliği | UIStruct'ta yok; Naif'te `id` girdisi: yeniden çizilen düğüm açık ve seçili kalır. Verilmezse anahtar bileşenle yaşar | K-68 |
| düğümün `rowEl()?.focus()`'u | `rowEl()` satırı verir, satır odak almaz; `tree.reveal(id, { focus: true })` | tek odak modeli |
| içerikle yazılmış ağaçta ağacın `nodeMenu`'sü | yazılan satırlara da uygulanır (UIStruct'ta içerik satırının menüsü yoktu) | |
| kabuğun perdesi `role=button`, adı `closeNavLabel` | perde `aria-hidden`; çekmece Esc, kapatma düğmesi ya da biten gezinmeyle kapanır; `closeNavLabel` kapatma düğmesinin adıdır | önce native öğe |
| kabuğun çekmecesi görüntü alanına sabit | kabuğun ızgarasında, çubuklara yaslı; gölgesi yalnız içeriğe bakan yanına düşer | K-66, K-79 |
| alert bar'ın tek satıra kesilen mesajı | kendi kolonunda sarar, düğmeler yerinde kalır | metin seçilebilir kalır |
| alert bar'da okunan türün renkli çerçevesi | accent'in soluk plakası | K-8 |
| alert bar'ın `StrctAnnouncer` ile duyurusu | kendi gizli `aria-live` satırları; yeni kritik hemen, sayfa çevirmek nazikçe | K-66 |
| knob `thickness` | alınır, çizilmez; yay meter'in 2 px çizgisidir | tek çizgi kalınlığı |
| watermark `fontSize` | en yakın yazı rolü | yazı yalnız token'la |
| `<strct-stack-item>` öğe biçimi | çizilir ama `dl`'yi bozar; geliştirme uyarısı | erişilebilirlik |
| `StrctWindowService.raise()` | sıradaki katmanı döndürür; pencere kendini kendi `raise()`'iyle öne alır | |
| `STRCT_DP_MONTHS`, `STRCT_DP_DOW`, `STRCT_DP_DOW_FULL` | `NAIF_DP_*` UIStruct'ın İngilizce sözleridir; datepicker'ın varsayılanı `Intl`'in adlarıdır | §9 |
| nav item | 32 px kare, rayın görünüşü; `aria-pressed`'li native buton; adı Naif tooltip'inde | K-13 |
| split button'un çizgili accent bölümleri | iki primary plaka, 1 px aralıklı; `solid` dolgu getirmez; öğenin `hint`'i satırın sonunda | K-7 |
| menu panel, alt menü | pasif öğeye oklar uğrar; `hint` ve pasifliğin gerekçesi satırın sonunda, sığmazsa adın altında (ad hiç kesilmez, söz menünün dışına taşmaz); iç içe alt menüde Esc yalnız onu kapatır; tetikleyiciye aralık 6 px. Panel kenarsız, UIStruct'taki gibi gölgeyle kalkar (`--nf-overlay-shadow`, paspartu yok); alt menü öğesinin yanında kenar kenara. Alt menü yalnız basışla, Enter, Space ve → ile açılır: UIStruct'ta işaretçi üstüne gelince de açılıyordu, Naif'te açılmaz; işaretçi başka öğeye geçince de kapanmaz, ikinci basış kapatır | K-13, K-9, K-73, K-76 |
| alt menünün CSS ile yana açılması | öğesinin yanında bir dropdown katmanı, ekranın kenarında döner | K-9 |
| sayfadaki menünün işaretçiyle odağı alması | okur menüdeyken; geçen işaretçi bir alandaki odağı almaz | K-66 |
| overlay `right` / `left`, `gap` 5 px, `matchWidth` | sağdan sola aynalanır; aralık 6 px; `matchWidth` en az genişliktir; katmanın görünüşü | D-3, K-27, K-9 |
| tablo, empty-state ve grafiklerde Retry | yalnız `retryable` ve `(retry)` dinleniyorsa çizilir; dinlenmeyen Retry çizilmez (UIStruct'ta hiç yoktu) | K-73 |
| datagrid'de sayı kolonu olmayan sayılar (VLAN, PID, MTU) | verildiği gibi yazılır; binlik ayraç yalnız `numeric` kolonda | K-73 |
| datagrid'in `[pane]`'inde Esc | odak tablodaki herhangi bir yerdeyken paneli kapatır ve odağı satıra döndürür; UIStruct belgenin her yerinde dinliyordu, Naif yalnız tablonun içinde | K-73 |
| datagrid `emptyText=""` | boş durum sessizdir, yeri korunur (UIStruct başlıksız bir ikon kutusu çiziyordu); kolonun `emptyText: ''`'i hücreyi boş bırakır | K-73 |
| boş dize verilen içerik metinleri (`emptyText`, `unlinkedText`, `placeholder` …) | "hiçbir şey söyleme" demektir; verilmeyen Naif'in sözünü alır. Bir öğenin adı ya da düğme etiketi olan metinler (`resetLabel`, `searchPlaceholder`, `dropLabel` …) varsayılanını korur, öğe adsız kalmasın | K-73 |
| select'te değeri `null` olan seçenek ("None") | model `null` ya da `undefined`'ken seçilidir ve adı görünür; UIStruct yalnız `null`'da seçerdi | K-73 |
| okunmamış meter ve progress (`[value]=null`) | taralı değil, 1 px kesik iz; ekran okuyucuya "Not read" | eski veri asla sağlıklı görünmez, K-73 |
| başlıksız durum kartı | renkli ray yok; durum baştaki boşlukta nokta ve söz olarak durur | renk durumdur, K-73 |
| ağaçta erişilemeyen, öksüz, bayat ve kapalı/askıdaki düğüm | yarı saydam değil: erişilemeyenin glifi 1 px eğik çizgiyle kesik (öksüzde kesikli), kapalı ve askıdakinin glifinin köşesinde kapalı halkası, bayat yalnız adını geri çeker. Askıda, izleme rengindeki nokta değil kapalı halkasını taşır | renk durumdur, K-73 |
| ağacın `[stale]`'i | bilinen son uyarı ve kritik işaretleri ve kapalı dalın sayısı kalır; sağlıklı işaret sağlık iddia etmez, bilinmeyenin kesik halkası olur. Başarısız bir yenileme de aynı kuralla çizilir | K-73 |
| tetikleyiciden açılan dropdown ve sayfa kaydırması | kapanmaz, tetikleyicisini izler; tetikleyici görünümden çıkınca kapanır. Noktadan açılan menü (`openAt`) ve menü servisinin menüsü kaydırmada kapanır | K-73 |
| kritik toast'ın süresi | kapatılana dek kalır, ekranda en çok üçü; süreyi `provideNaifToastDefaults` verir | erişilebilirlik (zaman sınırı) |
| modal ölçüleri | sm 440, md 640, lg 880, xl 1080 px; en çok boy ekranın 96 px eksiği. Naif'in ölçüsü ağırlıksızdır (`:where`): sayfanın tek sınıflı bir kuralı genişliği (`max-width`) ve boyu verir | §17, K-72, K-73 |
| `'system'` tema | `data-theme` silinir; sayfanın kuralı Naif token'larını ya da `prefers-color-scheme`'i okur | K-67 |
| login'in kontrolleri, formu ve ortam şeridi | kontroller büyümez: UIStruct giriş sayfasındaki her kontrolü 44 px çiziyordu, Naif'te bileşen token ezmez; uygulama alanlara, kod kutusuna ve butonlara `size="lg"` (40 px) verir. Form en çok küçük pencerenin enidir (440 px) ve sütunda ortalanır; `mainWidth` yalnız sütunu genişletir (UIStruct'ta form sütunun iç enini doldururdu: 572 − 2 × 48 = 476 px). Şeridin plakası yalnız `critical`'dadır; `warning`, `success` ve `accent` nötr şeritte sözcüklerin önünde bir durum noktasıdır | renk durumdur, K-48, K-73 |

## 3. Naif'e gelmeyenler

| UIStruct'ta | Naif'te |
| --- | --- |
| `strct-skeleton` | yok; içerik yerinde `naif-empty-state variant="loading"` (§19) |
| modal ve katmanlarda bulanıklık (glass) | yok (K-9) |
| dropdown `openMenu()`'nün seçili öğeye odaklanması | ilk öğeye odaklanır |
| tooltip'in `placeTooltip`'i | overlay'in `naifPlace`'i |
| öneksiz sızmış adlar (`parseAnsi`, `lockBodyScroll`, `DgItem`, `__qrInternals` …) | yok; tasarlanmış API değil (K-66) |
| `STRCT_ICON_DEFS`, `STRCT_ICON_DERIVED_DEFS` | UIStruct da dışa açmaz; adlar `NAIF_ICON_NAMES` ve `NAIF_ICON_ALIASES`'ta |
| ağacın düğümleri sürmek için açtığı üyeler (`registerNode` … `endDrag`) | yok; ağaç odağı, klavyeyi ve sürüklemeyi kendisi yürütür |

## 4. Tema değişkenleri

UIStruct'ın öneksiz tema değişkenlerini (`--b1`, `--t2` …) Sass teması tanımlar (`@use '@akcelik/naif/styles/theme'`, K-67; dosyası `styles/uistruct.css`). Her biri aşağıdaki Naif token'ını gösterir; uygulamanın stilleri dokunulmadan Naif görünüşüyle çizilir. `naif.css` onları yüklemez: tema CSS'ten gelen bir uygulama ya `--nf-*` karşılıklarını okur ya da o dosyayı da ekler. Yeni yazılan stil `--nf-*` okur. UIStruct'ın paletleri (`data-palette`) ve 6.x görünüşü (`data-visual`) alınmaz.

| UIStruct | Naif |
| --- | --- |
| `--bg-0`, `--bg-2` | `--nf-surface-ground` (Naif'te çukur yüzey yok) |
| `--bg-1`, `--hdr`, `--dn` | `--nf-surface-sheet` (üst çubuk bir sheet'tir, §18) |
| `--bg-3` | `--nf-surface-band` |
| `--bg-h` | `--nf-surface-hover` |
| `--bg-a` | `--nf-fill-pressed-quiet` |
| `--b1` | `--nf-line-row` |
| `--b2`, `--sb` | `--nf-line-frame` |
| `--b3` | `--nf-line-control` |
| `--t1` … `--t4`, `--hdr-fg`, `--inv` | `--nf-text-primary`, `-secondary`, `-tertiary`, `-disabled`; `--hdr-fg` birincil; `--inv` `--nf-text-inverse` |
| `--acc` | `--nf-accent` |
| `--acc-s`, `--acc-m` | `--nf-fill-accent-plate`, `--nf-surface-selected` |
| `--acc18`, `--acc30`, `--acc50` | `--nf-fill-accent-plate-hover`, `--nf-line-selected`, `--nf-fill-accent-plate-pressed` (odak hâlesinin rengi) |
| `--success`, `--warning`, `--critical` | `--nf-status-ok`, `--nf-status-watch`, `--nf-status-critical` |
| `--success-bg`, `--warning-bg`, `--critical-bg` | `transparent`, `transparent`, `--nf-fill-critical-quiet`: durum nokta ve sözle söylenir, yalnız hatanın plakası var (K-8) |
| `--backdrop` | `--nf-overlay-scrim` |
| `--sh`, `--shadow-rest` | sayfadaki nesnenin gölgesi: `var(--nf-sheet-shadow)` (K-80) |
| `--shh`, `--shadow-elevated`, `--shadow-floating` | katmanların gölgesi: `var(--nf-overlay-shadow)` (K-79) |
| `--radius-xs` … `--radius-pill` | `--nf-radius` (0) |
| `--text-xs` … `--text-3xl` | 12 · 12 · 13 · 15 · 18 · 22 · 26 px: Naif rollerinin boyları (small, small, control, name, value-s, value, title); yeni stil `--nf-type-*` rolünü okur |
| `--leading-tight`, `-normal`, `-loose` | 1.2 · 1.45 · 1.45 |
| `--font`, `--mono` | `--nf-font-sans`, `--nf-font-mono` |
| `--space-1` … `--space-6` | `--nf-space-4` … `--nf-space-32` (aynı adımlar) |
| `--control-h-sm`, `-md`, `-lg`, `--control-h` | `--nf-control-s`, `-m`, `-l` (28 · 32 · 40) |
| `--icon-size-sm`, `-md`, `-lg`, `--icon-size` | `--nf-icon-s`, `--nf-icon-m`, `--nf-icon` (12 · 14 · 16) |
| `--chart-1` … `--chart-8` | serilerin çizildiği mürekkepler: 1–3 birincil, ikincil, üçüncül metin; 4 kontrol çizgisi (`line-control`); 5–8, 1–4'ü yineler (§20, K-73) |
| `--data-stroke`, `--data-stroke-sm` | 1.5 · 1.25 (§20 seri, §9 sparkline) |
| `--disabled-opacity` | 1: pasiflik renktir |
| `--z-base` … `--z-toast` | UIStruct'ın merdiveni, aynı sayılar; Naif'in katmanları `--nf-z-*` okur |
| `--strct-font-size-md` | `font: var(--nf-type-body)`; UIStruct onu tanımlamaz, Naif'te karşılığı yok |
| `--strct-text-subtle` | `var(--nf-text-tertiary)`; aynı |

## 5. Yardımcı sınıflar ve stil yolu

| UIStruct | Naif |
| --- | --- |
| `strct-text-hint`, `-muted`, `-secondary`, `-lede`, `-overline` | `naif-text-hint`, `-muted`, `-secondary`, `-lede`, `-overline` (önek değişimiyle) |
| `strct-text-success`, `-warning`, `-critical`, `-accent` | `naif-text-success`, `-warning`, `-critical`, `-accent` |
| `strct-mono`, `strct-sr-only` | `naif-mono`, `naif-sr-only` |
| `@use '@akcelik/strct/styles/theme'` | `@use '@akcelik/naif/styles/theme'` (önek değişimiyle); `angular.json`'da `@akcelik/naif/styles/theme.scss` ya da `@akcelik/naif/styles/naif.css` |
| `--strct-progress-value-w`, `--strct-ribbon-gutter`, `--strct-field-label-w` | `--naif-progress-value-w`, `--naif-ribbon-gutter`, `--naif-field-label-w` |
| UIStruct'ın iç sınıflarına yazılmış seçiciler (`strct-dg__sortbtn`, `strct-tnode__label`, `strct-modal__overlay > strct-modal__dialog` …) | önek değişimiyle çalışır: aynı işi gören Naif öğesi UIStruct'ın sınıfını ikinci sınıf olarak taşır (K-69). Yalnız bir kancadır; hiçbir Naif stili onu okumaz. Naif'te karşılığı olmayan öğenin sınıfı da yoktur. |
| UIStruct'ın iç değişkenlerini okuyan kurallar (`--b1`, `--acc-m`, `border-collapse` …) | taşınmaz; Naif `--nf-*` token'larını okur (§4) |

## 6. Uygulamanın kendi testlerinde

UIStruct'la geçen bir test, aşağıdaki yerlerde Naif'in bağlayıcı bir kuralına çarpar. Burada uyarlanacak olan testtir; Naif'in davranışı bilerek böyledir (K-69).

| UIStruct'ta | Naif'te | Sebep |
| --- | --- | --- |
| datagrid'in ve `naif-table`'ın ilk kolonu `td` | `th scope="row"`; `td` sayan seçiciler bir eksik sayar, `tr > :nth-child(n)` kullanılır | K-18: ekran okuyucu her hücrede satırın adını duyar |
| datagrid'in hızlı süzgeci çizili bir alan; yeri varsayılan olarak araç çubuğunun sonu | yeri aynı (`align` varsayılanı `end`, `start` başa alır) ama sessiz: plakasız, hover'da plaka; süzerken plaka kalır, "1 / 214" alanın içinde. Yazmak çubukta hiçbir şeyi oynatmaz | K-83: süzgeç bir görünüm aracıdır; dururken datagrid'i bir forma çevirmesin |
| datagrid'in seçili sayısı alt bilgide, action bar kalıcı | aynı: sayı alt bilgide, sayfa bilgisinin ardında ("**2** selected"); Naif'in toplu eylemleri (`bulkActions`) ve Clear selection araç çubuğunda hep görünür, seçimle açılır. Seçim hiçbir satırı itmez | K-82 |
| datagrid alt bilgisi "N rows" | tek sayfada aynı ("2 rows"); birden çok sayfada "1–8 of 214"; sayfasız grid'in alt bilgisi yoktur, eşitleme ve kolon araçları araç çubuğundadır | §12 |
| datagrid seçim kutusu "Select row <id>" | "Select <ad>"; `selectRowFor(id, ad)` önce kimliği alır, UIStruct gibi. Adı paylaşan satırlar onları ayıran sonraki kolonun sözünü alır ("Select web-01, 8080"), ayıran yoksa yerini ("row 3") | §12, K-71 |
| datagrid "load more" yüklenirken `disabled` | `aria-busy`, odak yerinde kalır | K-13 |
| datagrid `editor: 'number'` | native `input type=number` | `naif-number` bir form bağı ister |
| datagrid `editorOptions` | `readonly` dizi döner; onu değiştirilebilir diziye zorlayan tür dönüşümü `readonly` almalıdır | değişmezlik |
| gerekçeli pasif buton, radio ve satır: `disabled`, `title` | `aria-disabled="true"`, gerekçe Naif tooltip'inde | K-13 |
| ağaç satırına odak (gezen `tabindex`), Home/End ile odak | odak ağaçta kalır, satır `aria-activedescendant` ile söylenir | §14, sanallaştırma |
| ağaç düğümünün durumu `aria-description`'da | adın içinde gizli söz (", In maintenance"), ardından meta, tag ve sayı; kapalı dalın sorun sayısı halkanın yanında renksiz çizilir ve sözde söylenir, sayı `aria-hidden`'dır | §14, K-71, K-72 |
| `strct-tree-node > [role=treeitem]`, `:scope > …` | ağaç düzdür: satır `[role=treeitem][data-node-id]`'dir, düğüm sarmalayıcısı yoktur | sanallaştırma |
| wizard'da yalnız açık adımın içeriği sayfada | her adım bir kez kurulur ve gizlenir; sorgular görünen adımla sınırlanır (`naif-step:not([hidden])`) | yazılan kaybolmaz |
| wizard'da atlanan adım `aria-label` ile adlanır | gizli bir sözle okunur (`.naif-wizard__sr`, "Scope, skipped"); adımın adı görünen metnidir | önce görünen söz |
| kapalı akordeon panelinin ve kapalı popover'ın içeriği hiç çizilmez (`@if`) | sayfada `hidden` durur (akordeonda `hidden="until-found"`: sayfa içi arama açar); `textContent` okuyan test onu da görür, görünür olanla sınırlanır | yazılan kaybolmaz, arama bulur |
| datagrid `[pane]` açıkken satırın ilk hücresi veri | ilk hücre detay hücresidir (`td.naif-datagrid__util`), sonra satır başlığı `th` gelir; `td:nth-child(n)` sayan seçiciler kayar | detayın işareti satırın başındadır; satırın adı yine `th`'dedir (K-18) |
| segmented seçenekleri buton | etiket içinde native radio | K-8, K-33 |
| tag, liste öğesinin basışı `span[role=button]`, `tabindex` özniteliği | native buton; `role` ve `tabindex` özniteliği yok, `.tabIndex === 0` | önce native öğe |
| yükleme sözü hemen | 400 ms sonra (`--nf-delay-loading`); test zamanı ilerletir | §19 |
| alert'in etiketi metin dışında | etiket yalnız `label` verilince çizilir ve metnin parçasıdır; verilmezse uyarı ve kritik alert durum sözünü gizli `.naif-alert__sr`'de taşır | §10, K-73 |
| akordeon başlığı bir buton | başlık bir heading içinde buton | APG |
| metric-tile `data-status`, durum rayı | ray yok; durum `naif-metric-tile__value--<durum>`'da | renk durumdur |
| ürün, header ve badge tonunun rengi | ton alınır, çizilmez (`naif-badge--tone`, `naif-header--accent` kanca olarak durur) | K-55 |
| header'ın "More" öğeleri `naif-dropdown-item` | `button[naifDropdownItem]` | önce native öğe |
| çekmecenin perdesi adlı ve tıklanır | perde `aria-hidden`; çıkış Esc ve kapatma butonudur | |
| durum şeridi kabuğun doğrudan çocuğu | `naif-shell > .naif-shell__grid` altında; gövde satırı `.naif-shell__main` (UIStruct'ınki gibi, K-70), Naif'in içerik bölgesi `.naif-shell__content` | |
| toast kutusunda `aria-live`, kritik toast'ta `role="alert"` | adlı bir `role=region`; toast'u `NaifAnnouncer`'ın her zaman sayfada duran satırı okur (kibar; kritik araya girer), toast'un kendi `role`'ü yoktur; süren iş söylenmez, sonucu söylenir | §17, §18, K-71 |
| select'in yalnız `placeholder`'la ya da hiç adlandırılmaması | `[ariaLabel]`, alan ya da `listLabel`; adsız kontrol geliştirmede uyarır ve ilkini öğesiyle söyler. Host'a yazılan `aria-label` ise artık tetikleyiciyi adlandırır (K-69); UIStruct'ta adsızdı | erişilebilirlik |
| pencere denetiminin ipucu native `title`'da (`minimizeHint` …) | Naif tooltip'inde ve denetimin `aria-description`'ında; native `title` yok | K-13, K-71 |
| `styles/_base.scss` gibi kaynak dosyalarını okuyan testler | taşınmaz; Naif'in stil dosyaları başkadır (`styles/base.css`, `styles/naif.css`) | |
| `registerStrctIcon` yerleşik bir adı ezer | yerleşik ad kendi çizimini korur, kayıt yok sayılır ve geliştirmede uyarılır; uygulamanın kendi çizimi kendi adıyla kaydedilir | bir adın anlamı her uygulamada aynı; çizim 16 ızgaradadır (K-70) |
| datagrid'de aynı kimliği taşıyan iki satır | geliştirmede uyarır; her satırın kimliği tektir | seçim ve odak satırı kimliğiyle tutar |
| geliştirme uyarıları her dosyada | uyarı iletisine göre bir kez söylenir; test kurulumu `beforeEach`'te `ɵnaifForgetWarnings()` (`@akcelik/naif/core`) çağırır | |
| perdeye tıklama `.naif-modal__overlay`'in tıklamasıdır | asıl tıklama `<dialog>`'a gelir ve host'ta durur; Naif aynı tıklamayı `.naif-modal__overlay`'e yeniden gönderir, sayfanın yakalama aşamasındaki bekçisi onu durdurabilir. Dialog'a tıklayan test overlay'de ikinci bir tıklama görür | K-73 |
| toast yığını sayfada durur | bir modal, onay, çekmece ya da komut paleti açıkken yığın onun `dialog`'unun sonuna taşınır, kapanınca yerine döner; yerinde `<!-- naif-toasts -->` yorumu kalır | `showModal()` dışarısını erişilmez kılar, K-73 |
| kabuğun sınıfları | `naif-vertical-nav`'lı kabukta `naif-shell--vertical-nav` kancası; 769–1079 px'te `tier()` `mid`'dir | K-73 |
| menü öğesinin sözleri | ad ve sondaki söz `.naif-dd__itemtext`'in doğrudan çocuklarıdır, sığmayınca sarar; öğenin sabit yüksekliği yok, en az yüksekliği var | K-73 |
| ağaç glifinin sınıfları | `naif-tree__glyph--cut`, `--orphaned` | K-73 |
| kimliği olmayan, adı yinelenen ağaç düğümü | anahtarı yoludur: üst anahtar, U+001F ve ad; aynı adlı kardeşte U+001E ve sırası. Adı yinelenmeyen kimliksiz düğümün anahtarı yine adıdır; `NaifTreeIndex.keys` her düğümün anahtarını verir | K-73 |
| segmented ve radio grubunun native `name`'i | `<name>-<n>`; aynı adlı iki grup birbirini etkilemez. `input[name="x"]` arayan seçici `[name^="x-"]` olur | K-73 |
| timeline öğesinin sözü | başlık kendi `span`'ındadır; durum sözü `.naif-timeline-item__sr`'de (", done") | K-73 |
| başlıksız kartın durumu | `.naif-card__status > naif-status-dot` | K-73 |
| `''` verilen boş durumlar | `naif-empty-state` çizilmez; tablonunki `.naif-datagrid__silence` olarak görünmez ve `aria-hidden` durur | K-73 |
| datagrid'in kolon işlevleri (`format`, `editorOptions` …) | her satır nesnesi için bir kez sorulur; içlerinde okunan signal değişince yeniden sorulmaz. Katalog gibi signal'leri kolonların `computed`'ında okuyun | büyük ve sanallaştırılmış tablonun hızı, K-73 |
