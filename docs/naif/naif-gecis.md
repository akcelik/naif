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
| empty-state `variant="loading"`, spinner | 400 ms sonra 2 px yükleme çizgisi | §19: spinner yok |
| button `outline` | `neutral` gibi, çizgisiz | K-7 |
| button `solid` | dolgu yok | K-7 |
| button `link` | accent söz, alt çizgi yok, odakta hâle | K-7, K-10 |
| button `mini` | tag ölçüsü (2 × 8 iç boşluk, 12/500 yazı, 12 px ikon) | ölçü uydurulmaz |
| button `disabledReasonPosition` | kabul edilir; Naif tooltip'i yerini kendi seçer | K-13 |
| gauge, durumsuz | mürekkep; renk yalnız eşik aşılınca, eşit aşmak değildir | K-20 |
| modal `size="xl"` | `lg` genişliği | token yok (öneri: `--nf-dialog-w-xl`) |
| modal `chromeless` | `lg` genişliğinde | aynı |
| modal `variant="glass"` | düz sheet, bulanıklık yok | K-9 |
| alert | renkli kutu değil: zeminde cümle ve `line-rule`; renk yalnız işarette ve etikette | §17, renk durumdur |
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
| card, metric tile, list, accordion: durum rayı | rayı yok: başta nokta ve söz; kritik kartın başlığı soluk plakada, metric tile'da değer durumun renginde | renk durumdur, çerçeve tek çizgi |
| card, metric tile `interactive` yükselmesi | çerçeve koyulaşır; seçili ya da basılı olan çift mürekkep çizgi | gölge yok |
| card, metric tile `loading`, iskelet | üst kenarda yükleme çizgisi, `aria-busy`; değerin yerinde sessiz tire | §19: iskelet yok |
| list `div role=button`, breadcrumb `role=button` span | native buton | önce native öğe |
| list'te pasif öğenin opaklığı ve `not-allowed` imleci | `text-disabled` mürekkep, gerekçe Naif tooltip'inde | K-13 |
| list'in varsayılan kesmesi (ellipsis) | Naif hep sarar | metin seçilebilir kalır |
| tabs native `disabled` | `aria-disabled`: oklar sekmeye uğrar, açmaz | K-13 |
| code'un katlama oku | ağacın 140 ms dönüşü; satır içi kod kutusuz mono | §hareket |
| tree `rollup` sayıları, `badge` running/success/info | halkaya katlanır, sayı çipi yok; söylenir, çizilmez | renk durumdur |
| tree `density` | yalnız öznitelik; satır 30 px | |
| header `accent`, shell service `railTone` | çizilmez | renk durumdur |
| header'ın çekmece düğmesi 768 px ekran altında | kabuğun 1080 px genişliği altında (container query) | |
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
| chart `chart-1` … `chart-8` renkleri, legend ve donut `color` | dört mürekkep, düz ya da kesik | §20 |
| chart eşik çizgisi, canlı kaydırma, nabız, hover noktaları | üçüncül kesik çizgi, aşılan kısım durum renginde; hareket yok | §hareket |
| ▲ ▼ değişim okları | `+` `−` `±` | |
| gauge `thickness`, heatmap eşiği `>=` | çizilmez; `>` | K-20 |
| bytes, duration, `digits` | 1024 tabanında GB/TB, üç hane; "2 m 14 s" | K-18 |
| confirm `confirmLabel` verilmezse | outlet'in sözü, o da yoksa "Confirm" ve geliştirme uyarısı | §17 |

## 3. Naif'e gelmeyenler

| UIStruct'ta | Naif'te |
| --- | --- |
| `strct-spinner` | `naif-loading-line`, butonda `loading`, ya da `naif-empty-state variant="loading"`; metin varsa `description` |
| `strct-skeleton` | yok; içerik yerinde `naif-empty-state variant="loading"` (§19) |
| modal ve katmanlarda bulanıklık (glass) | yok (K-9) |
| dropdown: `strct-submenu` ve `strct-menu-panel`'i doğrudan gömmek | alt menü `NaifMenuItem.children` ile |
| dropdown `openMenu()`'nün seçili öğeye odaklanması | ilk öğeye odaklanır |
| tooltip'in imperatif `strctShowTooltip` / `placeTooltip` | `NaifTooltips.attach` ve `injectNaifTooltip` |
| ağacın içerik kipli düğümü `strct-tree-node` | henüz yok (3. tur) |
| `strct-nav`, `strct-nav-item` | henüz yok (3. tur) |
| iç panellerin `(close)`'u (`strct-cascade-column`, `strct-menu-panel`) | public karşılığı yok |
| markdown `inheritedTokens` | yok; iç içe görünüm şablonlarını injector'dan bulur (K-59) |

## 4. Tema değişkenleri

UIStruct'ın öneksiz tema değişkenleri (`--b1`, `--t2` …) önek değişimiyle taşınmaz. Naif onları tanımlamaz; uygulamanın kendi stilleri `--nf-*` karşılıklarını okur. Ayrıntı ve değerler `naif-uistruct-map.md` §3'tedir.

| UIStruct | Naif |
| --- | --- |
| `--bg-0`, `--bg-2` | `--nf-surface-ground` |
| `--bg-1` | `--nf-surface-sheet` |
| `--bg-3`, `--bg-band` | `--nf-surface-band` |
| `--bg-h` | `--nf-surface-hover` |
| `--bg-sel`, `--acc-m` | `--nf-surface-selected` |
| `--b1` | `--nf-line-row` |
| `--b2` | `--nf-line-frame` |
| `--b3` | `--nf-line-control` |
| `--b-rule`, `--b-div` | `--nf-line-rule`, `--nf-line-divider` |
| `--t1` … `--t4` | `--nf-text-primary`, `-secondary`, `-tertiary`, `-disabled` |
| `--acc` | `--nf-accent` |
| `--success`, `--warning`, `--critical` | `--nf-status-ok`, `--nf-status-watch`, `--nf-status-critical` |
| `--backdrop` | `--nf-overlay-scrim` |
| `--text-xs` … `--text-3xl`, `--leading-*` | `--nf-type-*` rolleri (boyut, ağırlık, satır yüksekliği birlikte) |
| `--space-1` … `--space-6` | `--nf-space-*` (değerle adlandırılmış) |
| `--radius-*` | yok; köşe hep 0 |
| `--shadow-*` | yok; katman paspartuyla ayrılır (K-9) |
| `--chart-1` … `--chart-8` | seriler mürekkep tonuyla çizilir (§20) |
| `--mono` | `--nf-font-mono` |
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
| `.strct-modal__dialog` gibi iç sınıflara yazılmış seçiciler | taşınmaz: bileşenin iç yapısı ve sınıfları public değildir (README) |
