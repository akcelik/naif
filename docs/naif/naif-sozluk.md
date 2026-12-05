# Naif sözlüğü

Karar K-62. Naif'te bir kavramın her parçada tek bir adı, tek bir değer sözlüğü ve tek bir davranış kalıbı vardır. Bu belge o adları tutar.

- **Kanonik ad:** UIStruct'ta o kavramı en çok parçanın taşıdığı addır. Eşitlikte UIStruct uygulamalarındaki kullanım ağırlığı karar verir. Böylece UIStruct'ın adlarının çoğu zaten kanoniktir.
- **Uyum adı:** UIStruct'ın bir parçası kendi kütüphanesinin sözünden sapıyorsa, Naif'teki karşılığı iki adla da çalışır.
  - Kanonik ad Naif'in adıdır. Künye, vitrin ve belgeler yalnız onu gösterir.
  - Sapan ad uyum adıdır. Yalnız o parçada kabul edilir ve doc yorumunda "UIStruct'ın adı" diye anılır. Böylece UIStruct'la yazılmış bir uygulama önekini değiştirerek çalışmaya devam eder (K-60, K-61).
- **Naif'e özgü parçalar ve ekler** yalnız kanonik adı taşır.
- **Değerin takma adı yoktur.** Dışa açık tipler UIStruct'ınkiyle birebir aynıdır (K-61 kural 3).

Sayılar UIStruct 7.27'nin kaynağından alınmıştır: o adı taşıyan parça sayısı.

## 1. Değerler

| Kavram | Sözler | Çizim ve not |
| --- | --- | --- |
| Durum (`NaifStatus`) | `neutral` · `accent` · `success` · `warning` · `critical` | Sırasıyla nötr, accent, `status-ok`, `status-watch`, `status-critical`. Renk durumdur (§9). |
| Eski veri | `unknown` | UIStruct'ta yok. Yalnız onu çizen parçanın Naif'e özgü tipinde bulunur: kesik halka, gri değer, "as of" saati. |
| Boyut | `sm` · `md` · `lg` | Kontrol yükseklikleri K-8'deki gibidir. Modalda `xl`, butonda `mini` de vardır. |
| Biçim (`variant`) | parçaya özgü | Butonda `primary` · `neutral` · `critical` · `outline` · `flat` · `link`. K-7 bağlayıcıdır: `outline` butona çizgi getirmez. |

## 2. Adlar

| Kavram | Kanonik ad | UIStruct'ta | Uyum adları (parça) |
| --- | --- | --- | --- |
| Görünen başlık metni | `title` | 11 | `heading` (accordion, card, hero, section-header, window) |
| Başlık düzeyi | `level` | 3 | `titleLevel` (empty-state) |
| Görünen etiket | `label` | 28 | — |
| Parçanın erişilebilir adı | `ariaLabel` | 19 | `regionLabel` (breadcrumb, code, pagination, toast), `label` (status-dot, list) |
| Başlığın ya da değerin altındaki cümle | `description` | 4 | `caption` (metric-tile, progress), `subtitle` (page-header), `note` (description-list) |
| Gösterecek bir şey yokken çıkan cümle | `emptyText` | 13 | `emptyLabel` (log-viewer, transfer) |
| Görünüş biçimi | `variant` | 5 | `appearance` (accordion, card, legend, section-header, steps) |
| Durum sözü taşıyan girdi | `status` | 16 | `type` (alert), `tone` (state-ribbon, empty-state), `health` (tree düğümü), `bandTone` (login, `bandStatus`) |
| Kapatılabilirlik | `dismissible` | 1 | `dismissable` (drawer), `closable` (alert, alert-bar) |
| Kapatma düğmesinin adı | `closeLabel` | 6 | `dismissLabel` (alert, toast) |
| Parça kapandı | `(closed)` | 3 | `(close)` (cascade-column, menu-panel), `(dismissed)` (tour) |
| Parçanın kendisi etkinleşti | `(activated)` | 8 | — |
| Parçanın taşıdığı kümeden bir öğe seçildi | `(select)` | 4 | `(picked)` (split button, command-palette, menubar) |
| Bir alt öğe etkinleşti | `(<öğe>Activate)` | 5 | `(nodeActivated)` (tree, tree-node) |
| Sık yerleşim | `dense` | 4 | `compact` (datagrid) |
| Yön | `orientation` | 4 | `vertical` (divider, splitter, wizard) |
| Açılan katmanın yeri | `placement` | 3 | `position` (signpost) |
| Süren iş | `loading` | 6 | `busy` (chat) |
| Parça kendi çerçevesini çizmez | `flush` | 3 | `framed` (tree, ters anlamda) |
| Neden kullanılamadığı | `disabledReason` | 2 | — |

**Bilerek ayrı tutulanlar.** Bunlar eşanlamlı değildir, ayrı kavramlardır:
- **Avatar:** `tone` ile `status`. Avatarın `status`'u varlık durumudur; durum rengi bu yüzden `tone`'dadır.
- **Alert-bar:** `(dismissed)` listeden bir öğenin atılmasıdır, `(closed)`'a denk değildir.
- **Datagrid:** `caption` tablonun adıdır (`<caption>`), değerin altındaki cümle değildir.
- **Drawer ve splitter:** `side` hangi kenara bağlandıklarını söyler, katmanın yeri değildir.
- **`density`:** section-menu ve tree'de sık ve rahat arasında bir kip seçer; `dense` ise açık/kapalı bir anahtardır.
- **`ariaLabelledby`:** başka bir öğenin kimliğidir; `ariaLabel` ise bir addır (K-64).
- **Context menu `(menuSelect)`:** `(select)` olmaz; bir yönergedeki `(select)` çıktısı içindeki input'lardan kabaran native `select` olayını da yakalardı (K-65).
- **`tone`, durum sözü olmadığı yerde:** datagrid toplu eyleminin `tone`'u (`default | critical`) onayın tonudur; tema seçicinin `tone`'u durduğu yerdir (K-65).
- **Flow `direction`, chart `type`:** akışın yönü ve grafiğin türüdür; `orientation` ve `status` değildir (K-65).

**Eşsesliler.** Aynı ad farklı kavramları taşır. Uyumu bozmamak için adlar kalır; ama Naif'e özgü yeni bir parça bu adları yalnız ilk anlamıyla kullanır:
- **`hint`:** field'da kontrolün altındaki yardım satırıdır, ilk anlam budur. Searchbox'ta kısayol çipidir. Dropdown öğesinde satır içi bir nottur; aynı not, öğe pasifken gerekçeyi de taşır.
- **`state`:** parçaya özgü durum kümeleridir (live-indicator, timeline, validation …). `status`'un sözlüğü dışındadır.

## 3. Kalıplar

- **Tek bir iç sözcük:** `<şey>Label`, örneğin `closeLabel`, `clearLabel`, `nextLabel`. Birden çok sözcük bir arada verilecekse nesne olarak `labels` girdisiyle verilir, varsayılanlar `NaifText`'ten gelir.
- **Görünen bir cümle:** `<durum>Text`, örneğin `emptyText`, `gapText`. UIStruct'ta yükleniyor sözü için iki ad da var: `loadingLabel` (tree, validation) ve `loadingText` (command-palette). Erişilebilir adsa `Label`, görünen cümleyse `Text` kullanılır.
- **İki yönlü bağ:** `x` ile `xChange` (`model()`).
- **Biçimlendirici işlev:** `<şey>Format`, örneğin `valueFormat`, `axisFormat`, `timeFormat`.
- **Kimlik:** `<şey>Id`; kümesi `<şey>Ids`.
- **Sayaç:** `count`, `countLabel`, `countStatus`.
- **Sağlayıcı:** varsayılanlar `provideNaif<Parça>Defaults(defaults: Naif<Parça>Defaults)` ile, sözcükler `provideNaif<Parça>Text(text: Partial<Naif<Parça>Text>)` ile verilir (K-64).
- **Slot:** `[naif<Parça><Bölge>]`. Bölgeler: `Actions`, `Meta`, `Leading`, `Trailing`, `Description`, `Footer`, `Note`. Uyum adı: `[naifRibbonActions]`; kanonik ad `[naifStateRibbonActions]`.

## 4. Her parçada aynı yoldan

- **Erişilebilir ad:**
  - Önce `ariaLabel` girdisine bakılır.
  - Yoksa HTML'in `aria-label` özniteliğine.
  - O da yoksa parçanın görünen metnine (`title`, `label`).
  - Hiçbiri yoksa sözcük `NaifText`'ten gelir.
- **Kullanılamazlık:**
  - `disabled` ile `disabledReason` birlikte gelir: `aria-disabled="true"` ve gerekçe Naif tooltip'inde (K-13).
  - `disabled` karar verir, `disabledReason` açıklar. Gerekçe tek başına parçayı kilitlemez (K-64).
  - `disabled` özniteliği tooltip'i öldürür; kullanılmaz.
- **Boş, yükleniyor, hata, eski veri:** `naif-empty-state` (§19) parçanın yerinde çizilir. Parçanın `emptyText`'i onun cümlesidir. Spinner ve iskelet yoktur.
- **Boyut ve yoğunluk:** her parçada `size` (`sm`/`md`/`lg`) ve `dense`. Sayfanın genel yoğunluğu `NaifDensity`'dedir.
- **Durum:** her parça `status` girdisiyle ve `NaifStatus` sözleriyle konuşur. Naif'e özgü `unknown` yalnız onu çizen parçadadır.
