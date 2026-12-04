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
| change | — | yapılacak | eski → yeni değer |
| charts / chart | `naif-time-series`, `naif-bar-ranking`, `naif-small-multiples` | kısmen | |
| charts / donut | — | yapılacak | |
| charts / gauge | `naif-meter` | kısmen | |
| charts / sparkline | — | yapılacak | |
| chat | `naif-chat-thread`, `naif-chat-message`, `naif-chat-composer` | var | K-55 |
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
| diff | — | yapılacak | |
| divider | — | yapılacak | |
| drawer | — | yapılacak | kabuğun çekmecesi içte var |
| dropdown | `naif-menu`, `[naifMenuTrigger]` | var | |
| empty-state | `naif-state` | var | |
| filter-bar | — | yapılacak | |
| flow | — | yapılacak | |
| format | `core` biçimleyicileri | kısmen | |
| forms / field, input | `naif-field`, `input[naif-input]` | var | |
| forms / checkbox | `naif-checkbox` | var | |
| forms / radio | `naif-radio-group`, `naif-radio` | var | |
| forms / toggle | `naif-switch` | var | |
| forms / password | `naif-password` | var | K-50 |
| forms / file | `naif-file` | var | K-50 |
| forms / range | `naif-range` | var | K-50 |
| heatmap | — | yapılacak | |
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
| menubar | `naif-menubar` | var | menüleri `naif-menu`; K-55 |
| metric-tile | `naif-stat-strip`, `div[naif-stat]` | eşleme | tek başına kutu yok; şeritte bir stat |
| modal | `naif-dialog` | var | |
| notification-center | `naif-notification-center` | var | toast geçmişi yerine `NaifTasks`'ın biten işleri; alarmlar bildirim değil; K-55 |
| number | `naif-number` | var | K-50 |
| overlay | `@akcelik/naif/overlay` | var | |
| pagination | — | yapılacak | |
| popover | — | yapılacak | |
| product-switcher | `naif-product-switcher` | var | ürünün rengi çizilmez; K-55 |
| progress | `naif-progress` | var | K-43 |
| qr | — | yapılacak | |
| rating | — | yapılacak | |
| reorder | — | yapılacak | |
| searchbox | `naif-field` + `input type="search"` | kısmen | |
| section-header | `naif-sheet` başlığı, `naif-property-sheet` | eşleme | `appearance="overline"` → sheet'in band başlığı (LABEL); `level` → `headingLevel`; eylemler → `[naifSheetActions]`. Çerçevesiz bir bölüm başlığı yapılacak |
| section-menu | `naif-section-menu` | var | `select` → `itemSelect`; K-55 |
| segmented | `naif-segmented` | var | |
| select | `select[naif-select]`, `naif-combobox` | var | |
| signpost | — | yapılacak | |
| skeleton | — | bilerek yok | spec §19: içeriğin yerinde durum bileşeni; kullanıcı kararı 2026-12-04: eklenmez |
| speed-dial | `naif-speed-dial` | var | K-55 |
| spinner | `naif-loading-line`, butonun `busy`'si, `naif-state state="loading"` | bilerek yok | spec §19; `caption` → durumun cümlesi; kullanıcı kararı 2026-12-04: eklenmez |
| splitter | `naif-splitter`, `[naifResizeHandle]` | var | kabuğun gezgin kenarı aynı tutamak; K-55 |
| stack | `naif-stack`, `div[naif-stack-item]` | var | K-55 |
| state-ribbon | — | yapılacak | |
| status-dot | `naif-status` | var | |
| status-matrix | — | yapılacak | |
| steps | `naif-wizard` adımları | kısmen | tek başına adım listesi yapılacak |
| table | — | yapılacak | basit, sanallaştırmasız tablo |
| tabs | `naif-tabs` | var | |
| tag | `naif-tag` | var | |
| theme | `NaifTheme`, `NaifDensity` | var | |
| time-range | — | yapılacak | |
| timeline | `naif-ledger` | kısmen | |
| toast | `naif-toast` | var | |
| toolbar | `naif-toolbar` | var | K-55 |
| tooltip | `[naifTooltip]` | var | |
| tour | — | yapılacak | |
| transfer | — | yapılacak | |
| tree | `naif-tree` | var | |
| tree-select | — | yapılacak | |
| validation | alanın `error`'ı | kısmen | |
| watermark | — | yapılacak | |
| window | `naif-window`, `naif-window-dock` | var | K-55 |
| wiring | — | yapılacak | |
| wizard | `naif-wizard` | var | K-38 |

## İkonlar

UIStruct'ın 161 ikonunun hepsi Naif'te var (Naif'te 202). `droplet` ve `hexagon` eklendi; `unlink` Naif'teki `link-off`'tur; önceki sayımdaki `label` bir ikon değildi. Adı farklı olan 63 ikon `NAIF_ICON_ALIASES` ile UIStruct adıyla da çizilir (K-50).

## Sıra

1. ~~Formlar: password, input-otp, number, file, range, input-mask; ikonlar.~~ Bitti (K-50).
2. Seçiciler: datepicker, datetime-picker, time-range, tree-select, cascade-select.
3. Katmanlar: drawer, popover, signpost, command-palette, tour, hotkeys.
4. Veri: table, pagination, filter-bar, transfer, reorder, status-matrix, heatmap, timeline, change, diff.
5. İçerik: avatar, kbd, divider, section-header (çerçevesiz), markdown, qr, log-viewer, media-frame, live-indicator, hero, watermark, state-ribbon, steps (tek başına).
6. Yerleşim ve kalanlar: ~~toolbar, menubar, splitter, stack, section-menu, product-switcher, notification-center, speed-dial, window, chat~~ (K-55), flow, wiring, knob, rating, color-picker, sparkline, donut.
