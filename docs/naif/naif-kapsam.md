# Naif kapsamı: UIStruct'ın her bileşeni, her ikonu, her durumu

Naif, UIStruct'ın bütün bileşenlerini kapsar. UIStruct'taki her bileşen Naif'te ya aynı işi gören bir bileşendir ya da aşağıda "yapılacak" olarak durur. Bu liste o işin sırasıdır.

**Kural (taşı, yeniden keşfetme):** eksik bir bileşen yazılırken UIStruct'taki API (girdi ve çıktı adları, yuvalar), durumlar ve klavye davranışı olduğu gibi alınır. Değişen yalnız görünüştür: Naif'in token'ları, plakaları ve çizgileri. UIStruct'tan bir sapma yalnız Naif'in bağlayıcı bir kuralı (spec, CLAUDE.md) gerektirdiğinde yapılır ve karar kaydına yalnız o sapma yazılır. Vitrin, UIStruct'taki her durumu çizer.

Durum: **var** aynı iş, aynı ad ya da yakın ad · **eşleme** iş Naif'te başka bir biçimde görülür (sağdaki sütun nasıl) · **kısmen** bir kısmı var · **yapılacak** yok · **bilerek yok** spec yasaklar.

## Bileşenler

| UIStruct | Naif | Durum | Not |
| --- | --- | --- | --- |
| accordion | `naif-accordion`, `naif-accordion-panel` | var | K-47 |
| alert | `naif-advisory`, `naif-state`, alan hatası, `naif-toast` | eşleme | `warning` → advisory `watch`; `critical` bir koşulsa advisory `critical`, bir isteğin hatası içeriğin yerindeyse `naif-state state="error"`, formdaysa alanın `error`'ı; `success` bir işin sonucuysa toast; `info` bir paragraf ya da alanın `hint`'i. Bilgi ve başarı tonu yok: renk durumdur |
| avatar | — | yapılacak | |
| badge | `naif-tag`, `naif-status` | eşleme | `neutral` ve `accent` → tag; `success` / `warning` / `critical` → status `ok` / `watch` / `critical`; `solid` yok |
| breadcrumb | `naif-breadcrumb` | var | |
| button | `button[naif-button]`, `naif-button-group` | var | |
| card | `naif-card`, `naif-card-grid` | var | |
| cascade-select | — | yapılacak | |
| change | `naif-change` | var | K-53; ekran okuyucu cümleyi duyar |
| charts / chart | `naif-time-series`, `naif-bar-ranking`, `naif-small-multiples` | kısmen | |
| charts / donut | — | yapılacak | |
| charts / gauge | `naif-meter` | kısmen | |
| charts / sparkline | — | yapılacak | |
| chat | — | yapılacak | |
| chips | `naif-tag`, `button[naif-tag-add]` | kısmen | |
| code | `naif-code` | var | K-45 |
| color-picker | — | yapılacak | |
| combobox | `naif-combobox` | var | |
| command-palette | — | yapılacak | vitrinin araması bir örnek |
| confirm | `naif-confirm` | var | |
| context-menu | `[naifContextMenu]` | var | K-46 |
| copy | `naif-copy` | var | |
| datagrid | `naif-datagrid` | var | |
| datepicker | — | yapılacak | |
| datetime-picker | — | yapılacak | |
| description-list | `naif-property-sheet`, `div[naif-property]`, `naif-readonly` | eşleme | satır `strctDesc` → `div[naif-property]` (`mono` aynı); `inline` → `naif-stat-strip`; `align` ve `labelWidth` yok, ad sütunu sheet'in; formda `naif-readonly` |
| diff | `naif-diff`, `naifComputeDiff` | var | K-53; kod kutusu (K-45), eklenen `fill-accent-plate`, çıkan `fill-critical-quiet` |
| divider | — | yapılacak | |
| drawer | — | yapılacak | kabuğun çekmecesi içte var |
| dropdown | `naif-menu`, `[naifMenuTrigger]` | var | |
| empty-state | `naif-state` | var | |
| filter-bar | `naif-filter-bar` | var | K-53; süzgeçler `naif-tag` (`removeLabel`) |
| flow | — | yapılacak | |
| format | `@akcelik/naif/format`: `naifRate`, `naifSi`, `naifSaid`, pipe'lar; `naifCapacity`, `naifDuration` | var | K-53; ondalık bayt yok (kapasite 1024, §9); pipe'lar sözler için |
| forms / field, input | `naif-field`, `input[naif-input]` | var | |
| forms / checkbox | `naif-checkbox` | var | |
| forms / radio | `naif-radio-group`, `naif-radio` | var | |
| forms / toggle | `naif-switch` | var | |
| forms / password | `naif-password` | var | K-50 |
| forms / file | `naif-file` | var | K-50 |
| forms / range | `naif-range` | var | K-50 |
| heatmap | `naif-heatmap` | var | K-53; renk rampası yok: dört nötr basamak, eşikte durum rengi |
| hero | — | yapılacak | |
| hotkeys | — | yapılacak | |
| icon | `naif-icon` | var | UIStruct adları `NAIF_ICON_ALIASES` ile çözülür (K-50) |
| inline-edit | `div[naif-property] editable` | kısmen | |
| input-mask | `naif-input-mask` | var | K-50 |
| input-otp | `naif-input-otp` | var | K-50 |
| kbd | — | yapılacak | |
| knob | — | yapılacak | |
| layout / shell, header, footer, rail, nav | `naif-shell`, `header[naif-shell-bar]`, `footer[naif-taskbar]`, `nav[naif-shell-rail]`, `nav[naif-shell-nav]` | var | |
| layout / page-header | `naif-page-header` | var | |
| layout / login | `naif-sign-in` | var | K-48 |
| legend | grafiklerin kendi lejantı | kısmen | |
| list | `ul[naif-list]` | var | K-42 |
| live-indicator | — | yapılacak | |
| log-viewer | `naif-code` (`maxLines`) | kısmen | |
| markdown | — | yapılacak | |
| media-frame | — | yapılacak | |
| menubar | — | yapılacak | |
| metric-tile | `naif-stat-strip`, `div[naif-stat]` | eşleme | tek başına kutu yok; şeritte bir stat |
| modal | `naif-dialog` | var | |
| notification-center | görev çubuğu (`naif-tasks`) | kısmen | |
| number | `naif-number` | var | K-50 |
| overlay | `@akcelik/naif/overlay` | var | |
| pagination | `naif-pagination` | var | K-53; uçlarda `disabledReason` |
| popover | — | yapılacak | |
| product-switcher | — | yapılacak | |
| progress | `naif-progress` | var | K-43 |
| qr | — | yapılacak | |
| rating | — | yapılacak | |
| reorder | `[naifReorder]`, `naifReorderItem`, `naifReorderHandle`, `naifReorderGroup` | var | K-53 |
| searchbox | `naif-field` + `input type="search"` | kısmen | |
| section-header | `naif-sheet` başlığı, `naif-property-sheet` | eşleme | `appearance="overline"` → sheet'in band başlığı (LABEL); `level` → `headingLevel`; eylemler → `[naifSheetActions]`. Çerçevesiz bir bölüm başlığı yapılacak |
| section-menu | — | yapılacak | |
| segmented | `naif-segmented` | var | |
| select | `select[naif-select]`, `naif-combobox` | var | |
| signpost | — | yapılacak | |
| skeleton | — | bilerek yok | spec §19: içeriğin yerinde durum bileşeni; kullanıcı kararı 2026-12-04: eklenmez |
| speed-dial | — | yapılacak | |
| spinner | `naif-loading-line`, butonun `busy`'si, `naif-state state="loading"` | bilerek yok | spec §19; `caption` → durumun cümlesi; kullanıcı kararı 2026-12-04: eklenmez |
| splitter | — | yapılacak | kabuğun gezgin kenarı içte var |
| stack | — | yapılacak | |
| state-ribbon | — | yapılacak | |
| status-dot | `naif-status` | var | |
| status-matrix | `naif-status-matrix` | var | K-53; tonlu plaka yok, şekil + durum rengi |
| steps | `naif-wizard` adımları | kısmen | tek başına adım listesi yapılacak |
| table | `naif-table` | var | K-53; datagrid'in hücre kuralları (`ɵNAIF_TABLE_STYLES`); `striped` çizmez |
| tabs | `naif-tabs` | var | |
| tag | `naif-tag` | var | |
| theme | `NaifTheme`, `NaifDensity` | var | |
| time-range | — | yapılacak | |
| timeline | `ol[naif-timeline]`, `li[naif-timeline-item]` | var | K-53; defter ayrı kalır |
| toast | `naif-toast` | var | |
| toolbar | — | yapılacak | |
| tooltip | `[naifTooltip]` | var | |
| tour | — | yapılacak | |
| transfer | `naif-transfer` | var | K-53; taşıma `disabledReason` |
| tree | `naif-tree` | var | |
| tree-select | — | yapılacak | |
| validation | alanın `error`'ı | kısmen | |
| watermark | — | yapılacak | |
| window | — | yapılacak | |
| wiring | — | yapılacak | |
| wizard | `naif-wizard` | var | K-38 |

## İkonlar

UIStruct'ın 161 ikonunun hepsi Naif'te var (Naif'te 202). `droplet` ve `hexagon` eklendi; `unlink` Naif'teki `link-off`'tur; önceki sayımdaki `label` bir ikon değildi. Adı farklı olan 63 ikon `NAIF_ICON_ALIASES` ile UIStruct adıyla da çizilir (K-50).

## Sıra

1. ~~Formlar: password, input-otp, number, file, range, input-mask; ikonlar.~~ Bitti (K-50).
2. Seçiciler: datepicker, datetime-picker, time-range, tree-select, cascade-select.
3. Katmanlar: drawer, popover, signpost, command-palette, tour, hotkeys.
4. ~~Veri: table, pagination, filter-bar, transfer, reorder, status-matrix, heatmap, timeline, change, diff; format.~~ Bitti (K-53).
5. İçerik: avatar, kbd, divider, section-header (çerçevesiz), markdown, qr, log-viewer, media-frame, live-indicator, hero, watermark, state-ribbon, steps (tek başına).
6. Yerleşim ve kalanlar: toolbar, menubar, splitter, stack, section-menu, product-switcher, notification-center, speed-dial, window, chat, flow, wiring, knob, rating, color-picker, sparkline, donut.
