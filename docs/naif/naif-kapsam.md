# Naif kapsamı: UIStruct'ın her bileşeni, her ikonu, her durumu

Naif, UIStruct'ın bütün bileşenlerini kapsar. UIStruct'taki her bileşen Naif'te ya aynı işi gören bir bileşendir ya da aşağıda "yapılacak" olarak durur. Bu liste o işin sırasıdır.

**Kural (taşı, yeniden keşfetme):** eksik bir bileşen yazılırken UIStruct'taki API (girdi ve çıktı adları, yuvalar), durumlar ve klavye davranışı olduğu gibi alınır. Değişen yalnız görünüştür: Naif'in token'ları, plakaları ve çizgileri. UIStruct'tan bir sapma yalnız Naif'in bağlayıcı bir kuralı (spec, CLAUDE.md) gerektirdiğinde yapılır ve karar kaydına yalnız o sapma yazılır. Vitrin, UIStruct'taki her durumu çizer.

**Not (K-61–K-67):** bu tablo K-60'tan önceki kapsam çalışmasının kaydıdır. UIStruct'ın her parçası artık önek değişimiyle Naif'tedir; güncel eşleme `naif-gecis.md`'de, adlar `api/naif.api.md`'dedir.

Durum: **var** aynı iş, aynı ad ya da yakın ad · **eşleme** iş Naif'te başka bir biçimde görülür (sağdaki sütun nasıl) · **kısmen** bir kısmı var · **yapılacak** yok · **bilerek yok** spec yasaklar.

## Bileşenler

| UIStruct | Naif | Durum | Not |
| --- | --- | --- | --- |
| accordion | `naif-accordion`, `naif-accordion-panel` | var | K-47 |
| alert | `naif-advisory`, `naif-state`, alan hatası, `naif-toast` | eşleme | `warning` → advisory `watch`; `critical` bir koşulsa advisory `critical`, bir isteğin hatası içeriğin yerindeyse `naif-state state="error"`, formdaysa alanın `error`'ı; `success` bir işin sonucuysa toast; `info` bir paragraf ya da alanın `hint`'i. Bilgi ve başarı tonu yok: renk durumdur |
| avatar | `naif-avatar` | var | K-54 |
| badge | `naif-tag`, `naif-status` | eşleme | `neutral` ve `accent` → tag; `success` / `warning` / `critical` → status `ok` / `watch` / `critical`; `solid` yok |
| breadcrumb | `naif-breadcrumb` | var | |
| button | `button[naif-button]`, `naif-button-group` | var | |
| card | `naif-card`, `naif-card-grid` | var | |
| cascade-select | `naif-cascade-select` | var | K-51 |
| change | `naif-change` | var | K-53; ekran okuyucu cümleyi duyar |
| charts / chart | `naif-time-series`, `naif-bar-ranking`, `naif-small-multiples`, `naif-sparkline` | var | K-57: `type` line · bar, `stacked`, `scale` log, `brush`, `zoom` ve `[(zoomed)]` zaman serisinin girdileri; `annotations` → `events` (`level`), `activeIndex` / `hoverIndex` → `[(scrub)]`. `glow`, degrade alan, eğri yumuşatma ve `step` bilerek yok (§2, §20) |
| charts / donut | `naif-donut` | var | K-56 |
| charts / gauge | `naif-gauge` (`@akcelik/naif/meter`) | var | K-56; `thresholds.warning` → `watch` |
| charts / sparkline | `naif-sparkline` | var | K-56; 240 × 40 (§9) |
| chat | `naif-chat-thread`, `naif-chat-message`, `naif-chat-composer` | var | K-55 |
| chips | `naif-chips` (alanda yazılan etiketler); `naif-tag`, `button[naif-tag-add]` | var | K-51 |
| code | `naif-code` | var | K-45 |
| color-picker | `naif-color-picker` | var | K-56 |
| combobox | `naif-combobox` | var | |
| command-palette | `naif-command-palette`, `naifCommandMatch` | var | K-52; vitrinin araması aynı sıralamayla bulur |
| confirm | `naif-confirm` | var | |
| context-menu | `[naifContextMenu]` | var | K-46 |
| copy | `naif-copy` | var | |
| datagrid | `naif-datagrid` | var | |
| datepicker | `naif-datepicker` | var | K-51 |
| datetime-picker | `naif-datetime-picker` | var | K-51 |
| description-list | `naif-description-list`, `naif-desc` / `div[naifDesc]` | var | K-65 |
| diff | `naif-diff`, `naifComputeDiff` | var | K-53; kod kutusu (K-45), eklenen `fill-accent-plate`, çıkan `fill-critical-quiet` |
| divider | `naif-divider` | var | K-54 |
| drawer | `naif-drawer` | var | K-52; kabuğun gezgin çekmecesi kabuğun kendi bölgesi olarak kalır |
| dropdown | `naif-menu`, `[naifMenuTrigger]` | var | |
| empty-state | `naif-state` | var | |
| filter-bar | `naif-filter-bar` | var | K-53; süzgeçler `naif-tag` (`removeLabel`) |
| flow | `naif-flow` | var | K-56 |
| format | `@akcelik/naif/format`: `naifRate`, `naifSi`, `naifSaid`, pipe'lar; `naifCapacity`, `naifDuration` | var | K-53; ondalık bayt yok (kapasite 1024, §9); pipe'lar sözler için |
| forms / field, input | `naif-field`, `input[naif-input]` | var | |
| forms / checkbox | `naif-checkbox` | var | |
| forms / radio | `naif-radio-group`, `naif-radio` | var | |
| forms / toggle | `naif-switch` | var | |
| forms / password | `naif-password` | var | K-50 |
| forms / file | `naif-file` | var | K-50 |
| forms / range | `naif-range` | var | K-50 |
| heatmap | `naif-heatmap` | var | K-53; renk rampası yok: dört nötr basamak, eşikte durum rengi |
| hero | `naif-hero` | var | K-54 |
| hotkeys | `NaifHotkeys`, `naif-hotkeys-help` | var | K-52; tuşlar `naif-kbd` (K-54) |
| icon | `naif-icon` | var | UIStruct adları `NAIF_ICON_ALIASES` ile çözülür (K-50) |
| inline-edit | `naif-inline-edit`; özellik sayfasında `div[naifDesc] editable` | var | K-51 |
| input-mask | `naif-input-mask` | var | K-50 |
| input-otp | `naif-input-otp` | var | K-50 |
| kbd | `naif-kbd` | var | K-54 |
| knob | `naif-knob` | var | K-56 |
| layout / shell, header, footer, rail, nav | `naif-shell`, `header[naif-shell-bar]`, `footer[naif-taskbar]`, `nav[naif-shell-rail]`, `nav[naif-shell-nav]` | var | |
| layout / page-header | `naif-page-header` | var | |
| layout / login | `naif-login` | var | K-48, K-65 |
| legend | `naif-legend`; zaman serisinde çizginin ucundaki ad (§20) | var | K-56; `color` yerine `ink` |
| list | `ul[naif-list]` | var | K-42 |
| live-indicator | `naif-live-indicator` | var | K-54 |
| log-viewer | `naif-log-viewer` | var | K-54; `title` → `label`. Okunan bütün bir metin için `naif-code` (`maxLines`) |
| markdown | `naif-markdown` | var | K-54 |
| media-frame | `naif-media-frame` | var | K-54 |
| menubar | `naif-menubar` | var | menüleri `naif-menu`; K-55 |
| metric-tile | `naif-stat-strip`, `div[naif-stat]` | eşleme | tek başına kutu yok; şeritte bir stat |
| modal | `naif-dialog` | var | |
| notification-center | `naif-notification-center` | var | toast geçmişi yerine `NaifTasks`'ın biten işleri; alarmlar bildirim değil; K-55 |
| number | `naif-number` | var | K-50 |
| overlay | `@akcelik/naif/overlay` | var | |
| pagination | `naif-pagination` | var | K-53; uçlarda `disabledReason` |
| popover | `naif-popover`, `[naifPopoverTrigger]` | var | K-52 |
| product-switcher | `naif-product-switcher` | var | ürünün rengi çizilmez; K-55 |
| progress | `naif-progress` | var | K-43 |
| qr | `naif-qr` | var | K-54 |
| rating | `naif-rating` | var | K-56 |
| reorder | `[naifReorder]`, `naifReorderItem`, `naifReorderHandle`, `naifReorderGroup` | var | K-53 |
| searchbox | `naif-searchbox` | var | K-51; `(search)` → `(searched)` |
| section-header | `naif-section-header` | var | K-54; `level` → `headingLevel`. Bir sheet'in başlığı sheet'in band şerididir |
| section-menu | `naif-section-menu` | var | `select` → `itemSelect`; K-55 |
| segmented | `naif-segmented` | var | |
| select | `select[naif-select]`, `naif-combobox` | var | |
| signpost | `naif-signpost`, `[naifSignpostTrigger]` | var | K-52 |
| skeleton | — | bilerek yok | spec §19: içeriğin yerinde durum bileşeni; kullanıcı kararı 2026-12-04: eklenmez |
| speed-dial | `naif-speed-dial` | var | K-55 |
| spinner | `naif-spinner`: kendi kutusunda yükleme çizgisi, dönen çark yok | var | spec §19; kullanıcı kararı 2026-12-04'te eklenmezdi, 2026-12-05'te uyum adı olarak eklendi (K-67) |
| splitter | `naif-splitter`, `[naifResizeHandle]` | var | kabuğun gezgin kenarı aynı tutamak; K-55 |
| stack | `naif-stack`, `div[naif-stack-item]` | var | K-55 |
| state-ribbon | `naif-state-ribbon` | var | K-54 |
| status-dot | `naif-status` | var | |
| status-matrix | `naif-status-matrix` | var | K-53; tonlu plaka yok, şekil + durum rengi |
| steps | `naif-steps` | var | K-54; yüzü `naif-wizard` adımlarıyla ortak |
| table | `naif-table` | var | K-53; datagrid'in hücre kuralları (`ɵNAIF_TABLE_STYLES`); `striped` çizmez |
| tabs | `naif-tabs` | var | |
| tag | `naif-tag` | var | |
| theme | `NaifThemeService`, `naif-theme-switcher`, `NaifDensity` | var | K-65 |
| time-range | `naif-time-range` (`NaifTimeRangePicker`) | var | K-51 |
| timeline | `ol[naif-timeline]`, `li[naif-timeline-item]` | var | K-53; defter ayrı kalır |
| toast | `naif-toast` | var | |
| toolbar | `naif-toolbar` | var | K-55 |
| tooltip | `[naifTooltip]` | var | |
| tour | `naif-tour` | var | K-52 |
| transfer | `naif-transfer` | var | K-53; taşıma `disabledReason` |
| tree | `naif-tree` | var | |
| tree-select | `naif-tree-select` | var | K-51 |
| validation | `naif-field` `validationState` ve `required`, `naif-cell-status` | var | K-51 |
| watermark | `naif-watermark` | var | K-54 |
| window | `naif-window`, `naif-window-dock` | var | K-55 |
| wiring | `naif-wiring` | var | K-56 |
| wizard | `naif-wizard` | var | K-38 |

## İkonlar

UIStruct'ın 161 ikonunun hepsi Naif'te var (Naif'te 202). `droplet` ve `hexagon` eklendi; `unlink` Naif'teki `link-off`'tur; önceki sayımdaki `label` bir ikon değildi. Adı farklı olan 63 ikon `NAIF_ICON_ALIASES` ile UIStruct adıyla da çizilir (K-50).

## Sıra

1. ~~Formlar: password, input-otp, number, file, range, input-mask; ikonlar.~~ Bitti (K-50).
2. ~~Seçiciler: datepicker, datetime-picker, time-range, tree-select, cascade-select; formların kısmen kalanları: chips, searchbox, inline-edit, validation.~~ Bitti (K-51).
3. ~~Katmanlar: drawer, popover, signpost, command-palette, tour, hotkeys.~~ Bitti (K-52).
4. ~~Veri: table, pagination, filter-bar, transfer, reorder, status-matrix, heatmap, timeline, change, diff; format.~~ Bitti (K-53).
5. ~~İçerik: avatar, kbd, divider, section-header (çerçevesiz), markdown, qr, log-viewer, media-frame, live-indicator, hero, watermark, state-ribbon, steps (tek başına).~~ Bitti (K-54).
6. Yerleşim ve kalanlar: ~~toolbar, menubar, splitter, stack, section-menu, product-switcher, notification-center, speed-dial, window, chat~~ (K-55), ~~flow, wiring, knob, rating, color-picker, sparkline, donut~~ (K-56). Bitti.
