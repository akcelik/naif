# Naif — UIStruct dersleriyle inceleme

3 Aralık 2026 · Faz 6 sonrası.

## Kaynak ve yöntem

**Kaynak:** UIStruct'ın tüketici uygulamalardan gelen hata ve istek kayıtları:
- `docs/feature-requests/archive`, 80 belge;
- 172 düzeltme commit'i;
- `docs/performance.md`, `rtl-audit.md` ve `api-review.md`.

**Yöntem:**
- Her ders Naif'in koduna karşı sınandı.
- Bulguların çoğu depo dışında çalıştırılan geçici testlerle görüldü: vitest, jsdom ve CDP üzerinden başsız Chrome. Hiçbiri depoya eklenmedi.
- Naif'in bilerek farklı olduğu görsel kararlar (K-1…K-22) bulgu sayılmadı.
- Yollar `projects/naif/src/lib/` altına göredir. K-29'dan beri aynı klasörler `projects/naif/` altında, her biri bir giriş noktası.

**Okuma:**
- **Tür:**
  - **hata:** ekran ya da veri yanlış sonuç veriyor;
  - **boşluk:** iş yapılamıyor ya da sessizce bozuluyor;
  - **ufak:** küçük kusur.
- **Kanıt:**
  - **sınandı:** geçici testte görüldü;
  - **okundu:** koddan çıkarıldı.

## Özet

- **Sayı:** 5 alanda 66 bulgu: 25 hata, 20 boşluk, 21 ufak. Bunların 52'si numaralı (R-1…R-52); 14 ufak bulgu §6'da toplu duruyor. Beş konu karar ister (§5); biri (D-1) spec'le çatışıyor.
- **En ağır sınıf:** ekranın yanlış söylediği yerler (§1). Kütüphanenin kendi kuralı "eski veri asla sağlıklı görünmez" diyor. Bu kural grafik, meter, status ve ağaçta en az birer yerde deliniyor.
- **Testin yanıldığı yer:** menü öğesinin `disabled` hâli. jsdom devre dışı butona odak verdiği için test "ulaşılabilir" diyor; gerçek tarayıcıda klavye orada takılıyor. Bu, UIStruct'ın QR olayının aynısı: test hatayla aynı fikirdeydi.
- **UIStruct'ın en pahalı dersi:** "doğal yazım sessizce bozulmamalı" (`silent-misuse.md`, `uistruct-silent-failures-2026-09.md`). Naif'te bunun en az yedi örneği var: R-1, R-2, R-17, R-28, R-30, R-31 ve R-44.

## 1. Ekran yanlış söylüyor

> **Durum (3 Aralık 2026):** R-1…R-13 kapandı, D-2 ile birlikte (K-23). Ağacın bütün için stale / "as of" hâli (R-7'nin ikinci yarısı) 4. grupta kapandı (K-26).

**R-1 · Datagrid: kimliği olmayan ya da tekrarlanan satırlar birleşiyor.** hata · sınandı
- Yer: `datagrid/datagrid.ts:1068` (varsayılan `trackBy`, `row.id`), `:1486-1491`, `:1475`.
- Ders: UIStruct 93ed0cc, `datagrid-rowid-undefined-merges-rows.md`.
- Senaryo:
  - `id`'si olmayan satırlarda bir kutu işaretlenince üç satır birden işaretli görünüyor ve bant "1 selected" diyor.
  - Tekrarlanan bir id'de tek tık iki satırı işaretliyor.
  - `activatable` iken hiç sekme durağı kalmıyor.
  - Yalnız Angular'ın genel NG0955 uyarısı çıkıyor. Ağacın kendi uyarısı var (`tree/tree.ts:716`), grid'in yok.

**R-2 · Datagrid `mode="auto"`: sunucudaki grid istemci kipinde kalıyor.** hata · sınandı
- Yer: `datagrid/datagrid.ts:1189-1196`, `:1422-1426`.
- Ders: e2ea5b5 (bir girdinin kipi sessizce değiştirmesi).
- Senaryo:
  - Sunucu, süzgeçten sonra `total` 9 döndürüyor. `serverSide` her değişimde yeniden hesaplandığı için grid istemci kipine düşüyor ve sorgu efekti erken dönüyor.
  - "All"a geri dönülünce `(query)` hiç gitmiyor; grid 8 satırda "1–8 of 8" diye kalıyor.
  - Vitrinin kendi işleyicisi de süzülmüş sayıyı `total` olarak veriyor (`datagrid.section.ts:879`).

**R-3 · Datagrid ve ledger: yerinde değişen satır eski değerini gösteriyor.** hata · sınandı
- Yer: `datagrid/datagrid.ts:1415-1417`, `:1550-1566` (satır nesnesine bağlı önbellek), `ledger/ledger.ts:371`, `:402`.
- Ders: CLAUDE.md "canlı güncelleme".
- Senaryo:
  - `rows[0].cpu = 99; rows.set([...rows])` yapılınca sıralama yeni değeri okuyor, hücre eskisini ("10") gösteriyor.
  - "failed" araması 0 satır buluyor.
  - Hiçbir yer satırların değişmez olması gerektiğini söylemiyor; `datagrid-model.ts:204` tersine "in place" diyor.

**R-4 · Tek bir geçersiz tarih bütün sıralamayı karıştırıyor.** hata · sınandı
- Yer: `datagrid/datagrid-model.ts:151-158`, `:165-173`; ledger de kullanıyor (`ledger.ts:339`).
- Ders: 5982555 (okunmamış değer sona gider).
- Senaryo:
  - `Invalid Date` boş sayılmıyor; `getTime()` NaN veriyor ve karşılaştırıcı tutarsızlaşıyor.
  - Altı satır, biri `'garbage'`: sonuç 10:00, garbage, 12:00, 08:00, '', 11:00.
  - Hücre o değeri zaten "—" olarak çiziyor; yani grid onun boş olduğunu biliyor.

**R-5 · Sunucu kipinde son sayfa boşalınca "henüz yok" yazıyor.** hata · sınandı
- Yer: `datagrid/datagrid.ts:1305-1307` (`currentPage` kırpılıyor), `:1431` (sorgu ham `page`'i taşıyor).
- Ders: FR-84, BUG-50-02.
- Senaryo: 5. sayfadaki tek satır silinince "No things yet" ve "0 of 32 · 4 / 4" görünüyor. `page` 5'te kalıyor, yeni sorgu gitmiyor.

**R-6 · Zaman serisi ve küçük çoklular: eski veri sağ uçta canlı, hatta alarm renginde.** hata · sınandı
- Yer: `chart/time-series.ts:847`; `chart/small-multiples.ts:505`, `:538`, `:583`.
- Ders: `tree-unknown-and-stale.md`, spec §9 (zorunlu).
- Senaryo:
  - Bir değer ancak `last.t > stale` ise eski sayılıyor. Belgelenen kullanım `[staleFrom]="lastGoodPoll"`, yani son örnek tam `staleFrom`'da duruyor.
  - Bant "Stale · as of 18:00" diyor, ama doğrudan etiket "CPU 91%" ve watch renginde.

**R-7 · Ağaç: kapalı dalda `unknown` düğümler sağlıklı görünüyor.** hata · sınandı
- Yer: `tree/tree-model.ts:37-39`, `:86`; `tree/tree.ts:649-656`.
- Ders: FR-83 (`tree-unknown-and-stale.md`).
- Senaryo:
  - `naifTreeSeverity('unknown')` 0 dönüyor. Bütün host'ları `unknown` olan kapalı bir küme ne halka çiziyor ne bir şey söylüyor; ekran okuyucu da hiçbir şey duymuyor.
  - Ağacın bütün için bir stale / "as of" hâli yok.

**R-8 · Çubuk sıralaması: `undefined` ya da NaN sıralamayı bozuyor.** hata · sınandı
- Yer: `chart/bar-ranking.ts:342`.
- Ders: FR-84 (JSON'dan okunmamış değer `undefined` gelir).
- Senaryo:
  - Karşılaştırıcı yalnız `null`'a bakıyor. NaN sıralamadan sonra null'a çevriliyor.
  - `[A 10, B undefined, C 50, D 30, E 90]` → A, B, E, C, D. Özet "Highest A at 10%" diyor.

**R-9 · Meter: 100'ün üstü "100%" okunuyor, okunmamış değer 0%.** hata · sınandı
- Yer: `meter/meter.ts:205-225`.
- Ders: FR-84 (`[value]="null"` sıfıra benzememeli).
- Senaryo:
  - 130 hem ekranda hem `aria-valuetext`'te "100%". Eşik 100 iken 130 "over" sayılmıyor ve renk almıyor. Çubuk sıralaması aynı değere "130%" diyor; kütüphane kendiyle çelişiyor.
  - `value` düz `number`; null ya da NaN "0%" ve `aria-valuenow="0"` veriyor.

**R-10 · Eski meter alarm gibi okunuyor.** hata · sınandı
- Yer: `meter/meter.ts:215-221`.
- Ders: `progress-marker-spoken-value.md`, K-21 (stale asla alarm değildir).
- Senaryo: eski bir meter 84'te "84%, above the 70% threshold" diye okunuyor. Ekranda tek işaret gri renk; ne halka ne "as of" var.

**R-11 · Status: `asOf` olmadan stale, sağlıklı okunuyor.** hata · sınandı
- Yer: `status/status.ts:44-53`.
- Senaryo:
  - Eski bir status yalnız "Running" diyor; işaret `aria-hidden`.
  - Stat'ın kesik halkası yalnız `asOf` varken çiziliyor.
  - Çubuk sıralamasının bandı `asOf` yoksa "Stale" demiyor.

**R-12 · Küçük çoklular hücreleri seri adıyla tanıyor.** hata · sınandı
- Yer: `chart/small-multiples.ts:146`, `:508`, `:606`.
- Ders: heatmap FR-43-01 (tekrarlanan etiket gerçek veridir).
- Senaryo:
  - `[N01, N01, N03]` NG0955 veriyor ve iki N01 birden etkin çiziliyor.
  - Klavye "2 of 3"te takılıyor; N03'e hiç ulaşılamıyor.
  - `NaifChartSeries`'in `id`'si yok; `NaifBarItem`'ın var.

**R-13 · Farklı sıklıktaki serilerde yavaş olan kesik kesik çiziliyor.** hata · sınandı
- Yer: `chart/chart-model.ts:98`, `chart/time-series.ts:661`, `chart/small-multiples.ts:403`.
- Ders: FR-CHART-08 (boşluk boşluk demektir).
- Senaryo: toplama aralığı bütün serilerin ortancası. 1 dakikalık bir serinin yanında 15 dakikalık seri 96 ayrık ±1 px parçaya bölünüyor.

## 2. Klavye ve erişilebilirlik

> **Durum (3 Aralık 2026):** R-14…R-27 kapandı (K-24). Açık kalanlar: zorunlu alan işareti (spec söylemiyor) ve combobox panelinin açıkken büyüyünce yeniden yerleşmesi (görülmedi).

**R-14 · Menü öğesi `disabled` diye yazılınca native disabled oluyor, klavye takılıyor.** hata · sınandı (Chrome)
- Yer: `menu/menu.ts:527-540`, `:558-559`.
- Ders: 4262053 (devre dışı öğe klavyeyi mahsur bırakıyordu).
- Senaryo:
  - Durağan `disabled` özniteliği DOM'a da yazılıyor. Odak alamayan öğede ok tuşları ne ileri ne geri geçebiliyor.
  - `menu.spec.ts:23`, `:235` tam bu yazımı "reachable" diye sınıyor ve geçiyor, çünkü jsdom devre dışı butona odak veriyor.
- Düzeltme: host'ta `'[attr.disabled]': 'null'`, ve testi gerçek davranışa göre düzeltmek.

**R-15 · Modal dialog açıkken `<body>`'deki katmanlar ölü.** hata · sınandı (Chrome)
- Yer: `tooltip/tooltip.ts:425-432`; menü ya da combobox dialog dışında tanımlanmış olabilir; toast.
- Ders: BUG-50-04, e940463 / b9512b7.
- Senaryo:
  - **Tooltip:** imleç tooltip'in üstünde duramıyor, yani WCAG 1.4.13 "hoverable" her dialogda düşüyor. `NaifConfirm`'ün "Type X to confirm" gerekçesi de bunlardan biri.
  - **Menü ya da combobox:** dialog dışında tanımlanıp içeriden açılan panel görünüyor ama tıklanamıyor.
  - **Toast:** tıklama arka plana geçiyor ve `dismissable` dialogu kapatıyor (`dialog.ts:438-466`).
- Düzeltme: tooltip öğesi açılmadan önce bağlayıcının `closest('dialog[open]')`'ine taşınır.

**R-16 · Dialogda Esc, alanın kullandığı tuşu da alıyor.** hata · sınandı (Chrome)
- Yer: `dialog/dialog.ts:393-399`.
- Ders: BUG-58-05.
- Senaryo:
  - Dolu bir `<input type="search">`'te Esc dialoga `defaultPrevented=false` ile geliyor. Metin silinmiyor, dialog kapanıyor. Koddaki yorum tam bu durumun karşılandığını söylüyor.
  - IME bileşimini bitiren Esc de dialogu kapatıyor (`isComposing`'e bakılmıyor).

**R-17 · Sadece ikonlu buton içindeki sözcükleri atıyor ve adsız kalıyor.** hata · sınandı
- Yer: `button/button.ts:50-52`.
- Ders: `silent-misuse.md`.
- Senaryo: `<button naif-button icon="more" iconOnly>More actions</button>` boş metin ve `aria-label` null veriyor; uyarı yok.
- Düzeltme: içerik görünmez etiket olarak kalır; ad yoksa dev uyarısı verilir.

**R-18 · Field, tüketicinin bağladığı `[id]` ve `[attr.aria-describedby]`'ı eziyor.** hata · sınandı
- Yer: `field/field.ts:39-41`, `:56-57` (yalnız kurulumdaki durağan öznitelik okunuyor).
- Ders: `password-caps-lock.md` ("strct-field aria-describedby'ı bütün olarak yazıyor").

**R-19 · Field hatası duyurulmuyor; zorunlu alan işareti yok.** boşluk · sınandı
- Yer: `field/field.ts:126-128`.
- Ders: UIStruct'ın kendi field'ı `role="alert"` ve `required` taşıyor.

**R-20 · Router geçişi reddederse tıklanan sekme `aria-current` kalıyor.** hata · sınandı
- Yer: `tabs/tabs.ts:444-452` (`pick()` tıklamada `activeId` yazıyor).
- Ders: BUG-58-06 / 59-02.
- Senaryo: guard reddediyor; URL `/a`, ama B sekmesi `aria-current="page"`. `[activeId]="fromRoute()"` bağı da düzeltmiyor, çünkü bağlı değer değişmiyor.

**R-21 · Ağaç: canlı güncellemede etkin satır silinince klavye en üste gidiyor.** hata · sınandı
- Yer: `tree/tree.ts:588-594`, `:825`.
- Ders: 4a3c442.
- Senaryo: etkin satır `vm-20` siliniyor; `active` null oluyor. Sonraki ↓ kökü seçip ağacı en üste kaydırıyor.

**R-22 · Datagrid: odaktaki etkinleştirilebilir satır silinince odak `body`'ye düşüyor.** boşluk · sınandı
- Yer: `datagrid/datagrid.ts:1471-1476`. state-compare aynı durumu karşılıyor.

**R-23 · Dialogun açılış odağı ve Tab tuzağı gizli öğeleri sayıyor.** hata · sınandı
- Yer: `dialog/dialog.ts:47`, `:49-53`, `:380-391`.
- Senaryo:
  - İlk alan `naif-combobox` ise atlanıyor.
  - Bir kez açılmış combobox'ın kapalı panelindeki süzgeç `input`'u "ilk alan" sayılıyor. Odak gitmiyor ve × üzerinde kalıyor.
  - İlk ya da son durak gizliyse Tab hiç ilerlemiyor.
- Ders: UIStruct `focusable()` `offsetParent !== null` ile süzüyor.

**R-24 · Menünün en büyük yüksekliği yok; iki yana da sığmayınca tetikleyicinin üstüne biniyor.** boşluk · sınandı
- Yer: `menu/menu.ts:92-96`, `overlay/position.ts:294-301`.
- Ders: FR-48-10 ("menü kendi kontrolünü örtmez").
- Senaryo:
  - 320×256 pencerede 8 öğelik menü alttan taşıyor ve son öğelere ulaşılamıyor.
  - Combobox'ın paneli açıkken gelen seçenekler onu büyütüyor ama panel yukarı dönmüyor (okundu).

**R-25 · F6 yalnız odak kabuğun içindeyken çalışıyor.** boşluk · sınandı
- Yer: `shell/shell.ts:142`, `:616-620`.
- Senaryo:
  - Sayfa açılışında ve odak `body`'ye düştüğünde F6 bir şey yapmıyor.
  - Odak ağaçtayken veri boşalırsa (sınandı) ya da 1080 px altına inilirken navigator gizlenirse (okundu) odak `body`'ye düşüyor.

**R-26 · Datagrid: sonuç sayısı, sıralama ve sayfa duyurulmuyor (WCAG 4.1.3).** boşluk · okundu
- Yer: `datagrid/datagrid.ts:189`, `:492`, `:536`. Canlı bölgede yalnız "Refreshing…" ve sıfır eşleşme sözü var.
- Ders: cac79b6.

**R-27 · Toast: tutulurken ekrandan çıkan toast'ın süresi bir daha işlemiyor.** ufak · sınandı
- Yer: `toast/toast.ts:447-466`, `:585-588`.
- Senaryo:
  - Üzerinde imleç ya da odak varken yenileri tarafından "+N more"a itilen toast DOM'dan çıkıyor; `mouseleave` gelmiyor. 67 saniye sonra hâlâ duruyor; K-13 "süreleri işler" diyor.
  - Odak o toast'taysa `body`'ye düşüyor.

## 3. Sessizce bozulan kullanım ve API boşlukları

> **Durum (3 Aralık 2026):** sessiz yanlış kullanım grubu (R-28, R-30, R-31, R-44, R-45; R-50 §4'te) kapandı (K-25). API boşlukları (R-29, R-32…R-43) 4. grupta kapandı (K-26).

**R-28 · `auto` kipte 500'den fazla istemci satırı: sıralama, sayfa ve arama sessizce duruyor.** boşluk · sınandı
- Yer: `datagrid/datagrid.ts:1309-1320`.
- Ders: `uistruct-silent-failures-2026-09.md`.
- Senaryo:
  - 600 satır, `(query)` işleyicisi yok: 600 `<tr>` çiziliyor ve sıralama tutmuyor.
  - Alt bilgi "1–600 of 600 · 1 / 75" diyor; ileri basınca "9–608 of 600".
  - Uyarı yok.

**R-29 · Başarısız okumanın kendi hâli yok; grid ve grafikler "henüz yok" çiziyor.** boşluk · okundu
- Yer: `datagrid/datagrid.ts:1363-1369`, `datagrid-slots.ts:48`; üç grafiğin `instead()`'i.
- Ders: FR-84. Tüketici uygulamada grid'lerin kayda değer bir kısmı `emptyText`'i elle değiştiriyordu.
- Ne eksik:
  - Hata sonrası `rows=[]` boş durumu çiziyor.
  - Satırlar ekrandayken başarısız yenilemenin bandı yok.
  - §19'un "kısmi" uyarı satırının yeri yok.
- Öneri: `[error]` girdisi; içeriğin yerinde durum bileşeni ya da satırların üstünde tek satır bant.

**R-30 · Dialogun tembel gövdesi yok; doğal geçici çözüm `closed`'ı kaybettiriyor.** hata · sınandı
- Yer: `dialog/dialog.ts:311-338`.
- Ders: a639f7c (`strctModalContent`).
- Senaryo: `@if (x) { <naif-dialog [(open)]="x" (closed)="…"> }` yazılırsa Esc dialogu `afterRenderEffect`'ten önce kaldırıyor. `closed` hiç gelmiyor; `naif-confirm`'ün `answered`'ı da öyle.

**R-31 · Dialog footer'ı yalnız üst düzeyde eşleşiyor.** boşluk · sınandı
- Yer: `dialog/dialog.ts:160-161`.
- Ders: 1df933a; `ng-content select` yalnız üst düzey düğümleri eşler.
- Senaryo: `<naif-dialog><form>…<naif-dialog-footer>` yazılınca footer kayan gövdeye düşüyor. Uzun bir formda Cancel ve eylem görünmez oluyor; uyarı yok.

**R-32 · Navigator ile içindeki ağacın bağı yarım.** boşluk · sınandı
- Yer: `shell/navigator.ts:282`, `:291`, `:315-341`; `shell/shell.ts:108`.
- Ders: FR-53-04.
- Ne eksik:
  - Süzgeç alanı ağaca ulaşmıyor.
  - "Reveal selected" yalnız çıktı veriyor, "collapse all" ise ağaca kendisi dokunuyor.
  - Çekmece yalnız `a[href]` tıklamasında kapanıyor; ağaçta Enter kapatmıyor.
  - Süzgeçte Esc temizlemiyor (spec §14) ve çekmeceyi kapatıyor.
  - `naif-tree-panel` bunların hepsini kendisi yapıyor; iki bileşim farklı davranıyor.

**R-33 · Kabuk: geç gelen `storageKey` o kullanıcının kayıtlı genişliğini eziyor.** hata · sınandı
- Yer: `shell/shell.ts:412-423`, `:450-464`.
- Ders: FR-48-35.
- Senaryo: kullanıcı oturumdan sonra geliyor. `shell-u42`'deki 400 px, anahtar değişince `{"width":null}` ile eziliyor.

**R-34 · Sekme ve breadcrumb linkleri sorgu dizesi taşıyamıyor.** boşluk · sınandı
- Yer: `tabs/tabs.ts:43`, `breadcrumb/breadcrumb.ts:24`, `:220`.
- Ders: FR-80-07, FR-60-01.
- Senaryo: `'/objects/host-3?tab=configure'` → `href="/objects/host-3%3Ftab%3Dconfigure"`. `UrlTree`, `queryParams` ya da `fragment` yok.

**R-35 · Ağaç: tembel dal, satır menüsü ve tür-yaz (type-ahead) yok.** boşluk · okundu
- Yer: `tree/tree-model.ts:188`, `tree/tree.ts:814-860`.
- Ders: FR-58-06, tüketici tarafta zorunlu kalan bir düzeltme, WAI-ARIA tree deseni.
- Bağlam: datagrid'in `naifDatagridRowMenu`'su var; ağacın yok. 1.284 düğümde PageUp/PageDown da yok.

**R-36 · Ağaç: süzgeç temizlenince bulunan düğüm yine kayboluyor.** boşluk · sınandı
- Yer: `tree/tree.ts:890-897`.
- Senaryo: "sql" ile bulunup Enter'la seçilen düğüm, süzgeç temizlenince kapalı bir dalın içinde kalıyor. Sonraki odak 0. satıra gidiyor.

**R-37 · Yetki gerekçesi her kontrolde yok.** boşluk · okundu
- Yer: `combobox/combobox.ts:177`, `:481`; `segmented/segmented.ts`; `checkbox/checkbox.ts:55`.
- Ders: 4262053, CLAUDE.md "yetkisiz eylem gizlenmez".
- Ne eksik:
  - Combobox ve segmented'da `disabledReason` yok; tek seçenek native `disabled`.
  - Checkbox, switch ve radio'da açıklama satırı yok. Host'a yazılan `aria-describedby` iç input'a geçmiyor.

**R-38 · Radio grubu ve segmented değeri dizeye çeviriyor.** ufak · sınandı
- Yer: `radio/radio.ts:90`, `segmented/segmented.ts:305`.
- Senaryo: `new FormControl(2)` doğru seçeneği gösteriyor; seçim yapılınca forma `"1"` dizesi yazılıyor.

**R-39 · `wrap` kolonu genişlik verilmeden sarmıyor.** hata · sınandı (Chrome)
- Yer: `datagrid/datagrid.ts:1129` (`min-width: max-content`), `:887`.
- Ders: 29c1dba, fba140f.
- Senaryo: sarılacak hücre tek satırda kalıyor ve tablo 600 px'lik sheet'te 1240 px oluyor. Grafiğin "View as table"ı etkileniyor (`chart-format.ts:265`).

**R-40 · "as of" günü söylemiyor; grafik eskiliği kendisi hesaplamıyor.** boşluk · sınandı
- Yer: `status/status.ts:193-211`, `state/state.ts:603-620`, `stat-strip/stat-strip.ts:381-397`; `chart/time-series.ts:840-855`, `chart/small-multiples.ts:471-479`.
- Ne eksik:
  - Üç gün önceki veri "as of 01:23" diye bugünmüş gibi okunuyor. `ChartFormat.spansDays` var ama burada kullanılmıyor.
  - Grafik `rawInterval`'ı ve `now`'u bildiği hâlde §19'un "3 × aralık" kuralını uygulamıyor.
  - Küçük çoklularda tek bir `staleFrom` var; tek host'u eski işaretlemenin yolu yok.

**R-41 · Eski kart bağlam bölgesini grileştirmiyor.** boşluk · okundu
- Yer: `card/card.ts:390`. Yalnız `.naif-card-measure__value` griye dönüyor; `[naifCardContext]`'teki meter ve sparkline mürekkebini, hatta amber rengini koruyor.

**R-42 · "Her sözcük çevrilebilir" sözü tutmuyor.** hata (belge) · sınandı
- Yer: `tag/tag.ts:152` ("Remove"); `property-sheet/property-sheet.ts:370` ("Finish editing X first"), `:88` ("Copy "); `field/copy.ts:62-64` (örnek başına girdi). README'nin "Words" maddesi.

**R-43 · Field tek boy, buton üç boy.** boşluk · okundu
- Ders: tüketici uygulamanın kontrol yüksekliği notu.
- Senaryo: `size="s"` buton (28 px) 32 px'lik field'la hizalanmıyor. §15'in "dokunmatikte L (40 px)" kuralı field'a uygulanamıyor.

**R-44 · Field: Naif yönergesi olmayan kontrolde label boşluğu gösteriyor, uyarı yok.** boşluk · sınandı
- Yer: `field/field.ts:108`, `:329`.
- Ders: FR-48-42.
- Senaryo: düz `<input>`, `<select naif-input>` ya da `naifInput` yazımlarında `for="naif-field-N-control"` var ama kontrolün `id`'si boş. Kontrolün adı yok; 0 uyarı.

**R-45 · İkon kaydı üç yerde sessiz kalıyor.** ufak · sınandı
- Yer: `icon/icon.ts:21`, `:124`.
- Senaryo:
  - Çizildikten sonra kaydedilen ikon boş kalıyor; kayıt sinyal değil.
  - Yerleşik bir adın üzerine kayıt yok sayılıyor.
  - `name="constructor"` "function Object() { [native code] }" yazıyor.

## 4. Tema, paket, platform

> **Durum (3 Aralık 2026):** R-46…R-52 ve RTL (R-48, D-3) kapandı (K-27; R-50 K-25'te). §6'daki ufak bulgular K-28'de kapandı: incelemenin tamamı kapandı.

**R-46 · Tema ve yoğunluk ilk boyamadan önce uygulanmıyor; README nasıl yapılacağını söylemiyor.** boşluk · sınandı
- Yer: `theme/theme.ts:6`, `:86` (depolama anahtarları dışa açılmamış).
- Ne oluyor:
  - Koyu tercih açık temalı bir işletim sisteminde önce açık boyanıp sonra dönüyor.
  - Vitrin bunu `index.html`'deki satır içi betikle önlüyor, ama tüketiciye söylenmiyor.
  - O betik yoğunluğu da kapsamıyor; sık sayfalar açılışta zıplıyor.

**R-47 · İkonlar `bypassSecurityTrustHtml`'e dayanıyor.** boşluk · sınandı
- Yer: `icon/icon.ts:69`, `:132`.
- Senaryo: `require-trusted-types-for 'script'` uygulayan bir uygulama Angular'ın `angular#unsafe-bypass` politikasına izin vermezse bütün ikonlar kırılıyor. Checkbox katı CSP için `data:` URI'den kaçınıyor; ikonlar bunu geri alıyor. Hiçbir yerde yazmıyor.
- Öneri: SVG'yi `innerHTML` yerine DOM ile kurmak; böylece güven atlatması gerekmez.

**R-48 · Sağdan sola (RTL) yarım.** boşluk · okundu
- Durum: ağaç, menü ve navigator RTL'yi biliyor.
- Fiziksel özellik kullanan yerler:
  - kabuk: çekmece soldan açılıyor, arka plan rayı örtüyor, tutamak ray tarafında kalıyor (`shell/shell.ts:241`, `:286`, `:302`, `:320`, `:332`; `rail.ts:51`; `navigator.ts:145`, `:224`, `:236`);
  - görev paneli (`taskbar.ts:342-344`);
  - sekme sayacı (`tabs.ts:281`), segmented sayacı (`segmented.ts:146`), tag'in × boşluğu (`tag.ts:77`);
  - butonun hover tonu ve busy dolgusu (`button.ts:118`, `:237`);
  - select oku (`field.ts:268`).
- Spec RTL'den söz etmiyor; karar ister (§5).

**R-49 · Eski tarayıcıda `prefers-contrast: more` açık temada çizgileri siliyor.** ufak · okundu
- Yer: `styles/base.css:30-46` (`:root`'ta `light-dark()` ile yeniden tanım, `tokens.css:216`'daki geri dönüşten sonra).
- Etki: Chrome < 123, Safari < 17.5, Firefox < 120. Angular 22'nin desteklediği tarayıcılarda sorun yok.
- Öneri: geri dönüş bloğunu kaldırmak ya da bu bloğu da `@supports` içine almak.

**R-50 · Dev uyarıları üretim paketinde.** ufak · sınandı
- Yer: `field/field.ts:64`, `icon/icon.ts:125` (`isDevMode()` çalışma anında çağrılıyor).
- Ders: a639f7c (`ngDevMode` ile satır içinde korunur, dizeler atılır).
- Not: önekler de farklı (`[naif]` ve `[naif-icon]`).

**R-51 · Paket hijyeni.** ufak · okundu
- CI kütüphaneyi (ng-packagr, assets, exports haritası) hiç derlemiyor; yalnız vitrini kaynaktan derliyor.
- `styles/naif.css:2` yolu `node_modules/naif/…` diyor; doğrusu `@akcelik/naif`.
- `SECURITY.md` yok (a07522c).

**R-52 · Kontrast kapısı bazı mürekkep-plaka çiftlerini ölçmüyor.** ufak · okundu
- Yer: `scripts/contrast.mjs:131-153`.
- Ders: f32ac07.
- Eksik çiftler:
  - `status-watch` / `fill-plate`: açıkta 4.64:1, sınırın hemen üstünde;
  - durum mürekkebi / `fill-accent-plate`: 5.03:1.

## 5. Karar isteyenler

> **Durum (3 Aralık 2026):** D-1, D-4 ve D-5 kararlaştırıldı ve uygulandı (K-26); D-2 K-23'te; D-3 (RTL) K-27'de.

- **D-1 · Kapalı dalda kendi durumu, daha kötü rollup'ı gizliyor.**
  - Kural: spec §14 "kendi durumu varsa dolu nokta. Yoksa… halka" diyor.
  - Etki: kapalı bir host kendi `watch`'ıyla altındaki `critical` VM'i saklıyor.
  - UIStruct'ta: aynı kural FR-82-01'de hata sayıldı (d2f0515, "a closed node keeps its own state and still says what is under it").
  - Öneri: nokta kendi durumunu çizer. Rollup kendi durumundan kötüyse ekran okuyucu metnine ", issue inside" eklenir ve kapalı dalın sayacı rollup rengini alır. Görsel karar ister.
- **D-2 · `unknown` rollup'ta nereye girer** (R-7 ile birlikte).
  - Öneri: critical > watch > unknown > ok.
  - Kapalı dalda yalnız unknown varsa kesik halka çizilir ve "health unknown inside" denir.
- **D-3 · RTL** (R-48).
  - Öneri: tamamlamak. İş mantıksal CSS özelliklerine geçmekten ibaret.
  - Ağaç, menü ve navigator zaten RTL'yi biliyor; yarım bırakmak hiç olmamasından kötü.
- **D-4 · Zaman serisinin birimleri** (spec §20 yalnız `percent | bytes`).
  - Durum: tüketici uygulamanın ilk istediği grafik ağ giriş/çıkış idi. Throughput, IOPS ve gecikme bugün çizilemiyor.
  - Öneri: `rate` (bayt/s, 1024 tabanı), `count` ve `duration` eklenir. Spec'e ekleyici bir karar.
- **D-5 · Ağaç için tembel dal ve satır menüsü** (R-35).
  - Spec istemiyor, ama envanter ağacının iki gerçek ihtiyacı.
  - Öneri: ikisi de ekleyici API olarak; tür-yaz ise spec'in klavye tablosuna.

## 6. Ufak bulgular

> **Durum (3 Aralık 2026):** hepsi kapandı ya da karara bağlandı (K-28); meter izi bilerek değişmedi.

- **Datagrid:**
  - Süzgeç hiç eşleşmezken yenileme "Loading things…" diyor (`datagrid.ts:1365`).
  - İlk kolonu boş satırların kutusu "Select " adını alıyor; UIStruct sıra numarasına düşüyordu.
  - Ledger'ın Time başlığında `aria-sort` yok (K-18).
  - 20 satır ve altında, `fixedHeader` yoksa `maxHeight` yok sayılıyor.
- **Stat strip:** NaN "NaN%" yazıyor. Birimli `null` öksüz bir "%" bırakıyor (`stat-strip.ts:368`).
- **Kart ölçüsü:** 3 ondalığa kadar yazıyor; 74.256 → "74.256%". K-21 en çok bir ondalık diyor (`card.ts:79`).
- **Kapasite ekseni:**
  - Hep sıfır bir seri "0 0.25 0.5 0.75 1 B" çiziyor.
  - En büyük değer 1.020 GB iken eksen TB'ye geçmiyor (`chart-model.ts:354`).
- **Meter izi:** seçili satırda 1.13:1, hover'da 1.16:1. Değer yanında yazdığı için okuma kaybı yok; token sorusu.
- **Saat kayması:** tarayıcı saati sunucudan gerideyse en yeni örnekler düşüyor (`chart-model.ts:147`). Okundu.
- **Combobox:** `trigger.focus()` `preventScroll` olmadan çağrılıyor (`combobox.ts:580`).
- **Onay penceresi:** menü öğesinden açılınca dönülecek odak kapalı popover'ın içinde kalıyor (`confirm.ts:334-336`). Chrome kendi geri dönüşüyle örtüyor.
- **Buton:** `<a naif-button disabled href>` orta tıkla yeni sekmede açılıyor; yalnız `click` engelli (`button.ts:361`).
- **Kabuk:** `naifShellMain` yoksa skip link `href="#"` ile hiçbir şey yapmıyor ve uyarı vermiyor (`shell.ts:124-125`).
- **Ağaç:** `keyOf` hiç küçülmüyor; envanter değiştikçe büyüyor (`tree.ts:685`).

## 7. Zaten karşılanan dersler

Naif'in UIStruct'ın hatasını baştan yapmadığı yerler. Her alandan önemli olanlar:

- **Datagrid:**
  - Sıralama değeri ile gösterim ayrı; boş değerler iki yönde de sonda; sıralama kararlı.
  - Bağlı sıralama ilk sorguda gidiyor; seçim tohum/model sapması yok.
  - İmleç ya da odak satırlardayken canlı güncelleme sırayı tutuyor.
  - `border-collapse: separate`; boş grid `<p>` çiziyor, `<h3>` değil.
  - Sıralanabilir başlıklar native buton.
- **Ağaç:**
  - Kimlik zorunlu ve tekrarlı kimlik uyarılıyor.
  - Açık düğümler, seçim ve etkin satır kimlikle tutuluyor, yani yeni nesnelerle gelen veri bozmuyor.
  - Sanallaştırmada etkin satır hep çiziliyor.
  - `aria-setsize` / `aria-posinset` süzülmüş kardeşlerden hesaplanıyor.
- **Kabuk:**
  - Skip link `preventDefault` ile base href'e gitmiyor.
  - Arka plan kabuğa ait.
  - Çekmecede odak içeri girip dönüyor; `main` inert.
  - Tutamak `aria-valuenow/min/max` ve klavyeyle çalışıyor.
- **Katmanlar:**
  - Top layer + yerinde DOM: kırpılma ve dönüşüm sorunu yok.
  - Kaydırma kilidi sayılıyor ve geri veriliyor.
  - Kenarda dönme, RTL dahil.
  - Esc iç içe katmanda yalnız üsttekini kapatıyor; arka plan kapanışı basma ve bırakmanın ikisini istiyor.
  - Onay penceresi odakla Cancel'da açılıyor ve ad yazdırıyor.
  - Eylemli toast hiç süre dolmuyor.
- **Grafikler:**
  - Tooltip kenarda kırpılmıyor; boşluklar köprülenmiyor; sıfır aralık korunuyor.
  - Kısa tepeler kaybolmuyor; yaz saati geçişi doğru.
  - Gezinme zamanla tutuluyor; eski kesimler hiçbir zaman alarm rengi almıyor.
- **Kontroller:**
  - Buton varsayılan `type="button"`.
  - `disabledReason` sayfanın kendi `(click)`'ini de durduruyor.
  - Variant rengi `--off` kuralıyla ezilmiyor.
  - Tema başına `color-scheme` var; font token'ları `:root`'ta.
  - Formlarla çalışma (`ControlValueAccessor`, zoneless) var.

## 8. Önerilen düzeltme sırası

1. **Ekran yanlış söylüyor:** R-1…R-13, D-2 ile birlikte. Her biri için önce başarısız olan bir test yazılır; R-14'ün dersi bu.
2. **Klavye ve erişilebilirlik:** R-14…R-27. R-14 ve R-15 gerçek tarayıcıda (`verify` betiğine eklenecek bir adımla) sınanır, çünkü jsdom ikisini de göremiyor.
3. **Sessiz yanlış kullanım:** R-17, R-28, R-30, R-31, R-44, R-45, R-50. Dev uyarıları `ngDevMode` ile.
4. **API boşlukları:** R-29, R-32…R-37, R-40…R-43. D-1, D-4 ve D-5 kararlarıyla birlikte.
5. **Tema, paket, platform:** R-46…R-52; RTL (D-3) ayrı bir iş olarak.
