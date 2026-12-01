# Naif → UIStruct eşleme (Faz 0)

1 Aralık 2026 · Faz 0 çıktısı (spec §16)

Kaynak: UIStruct `@akcelik/strct` 7.28.0, commit `850a401`. UIStruct yalnızca okundu; hiçbir dosyası değişmedi.

## 0. Okuma notu ve verilen kararlar

**Kararlar (1 Aralık 2026)**

- **Bağımlılık yok.** Naif, UIStruct'a hiçbir npm paketi eklemez: ne runtime ne dev. Bu, UIStruct'ın "zero runtime dependencies" ilkesiyle de örtüşür. Spec'te paket öneren her madde §2'de UIStruct'ın kendi karşılığına eşlendi.
- **S1 — Naif bir palettir:** `data-palette="naif"`. Ayrıntı §8.1'de.
- **S2 — Davranış farkları:** görünüm farkları component token'larıyla (A), şablon farkları DI varsayılanlarıyla (C). Ayrıntı §8.2'de.
- **S3–S11 ve T1–T5:** kullanıcı bu kararları bana bıraktı; hepsi önerilen yönde verildi. Ayrıntı §6 ve §7'de.

**Okuma notu**

- **"var"**: UIStruct'ta aynı görevi gören bir token ya da bileşen var. Naif temasında yalnızca değeri ya da görünümü verilir; yeniden tanımlanmaz (spec §3).
- **"yeni"**: eklenmesi gerekir. Önerilen adlar UIStruct'ın adlandırma kuralını izler.
- **Faz 1'de uygulananlar:** §3'teki token'lar, S1, S3, S4, S7 ve S11. Bileşenlere ait öneriler (§4 "+ API") hâlâ ilgili fazda onaya sunulacak.
- **Faz 1b'de uygulananlar:** ikon seti, `weight` ve ikon üzerindeki durum işaretleri. Kararlar B1–B9, §8.3'te. Ad eşlemesi `naif-icon-map.csv`'de.
- **Bu dosyanın spec'le ilişkisi:** spec metni değiştirilmedi. Burada verilen kararlar, ilgili yerde spec'in önüne geçer.

## 1. UIStruct envanteri (Naif'i ilgilendiren kısım)

| Konu | UIStruct'taki durum | Naif'e etkisi |
| --- | --- | --- |
| Token kaynağı | Tek dosya: `projects/strct/src/styles/_tokens.scss`. SCSS içinde CSS custom property'leri var; JSON ya da build ile üretim yok | `naif-tokens.json`, bu dosyanın biçimine aktarılır (elle ya da bağımlılıksız bir Node betiğiyle) |
| Katmanlar | Fiilen iki katman var: (a) `:root` üzerinde palete bağlı olmayan ölçek: yazı, radius, aralık, kontrol yüksekliği, ikon boyutu, z, font; (b) her palet × mod bloğunda doğrudan hex/rgba yazılmış semantic renkler. Primitive katmanı yok. Component token'ı yalnızca birkaç tane: `--strct-card-px/py/pb`, `--strct-badge-dot`, `--strct-otp-*` | K1 |
| Önek | Token'larda önek yok; adlar kısa (`--bg-0`, `--b2`, `--t1`, `--acc`). Component token'ı `--strct-<bileşen>-*` biçiminde. Sınıf ve selector öneki `strct` | `--nf-*` → önceksiz kısa ad (§3) |
| Tema | `<html data-palette="arctic\|ember\|sage" data-theme="dark\|light">`. `StrctThemeService` OS tercihini izliyor, kullanıcı seçimini localStorage'a yazıyor. `light-dark()` kullanılmıyor. Ek eksenler: `[data-accent]`, `[data-visual='6']` (8.0'da kalkacak), `prefers-contrast: more` | K2, S1 |
| Density | Tek bir mekanizma yok; her bileşenin kendi girdisi var: `strct-datagrid [compact]` (boolean), `strct-tree [density]` (`compact` varsayılan, `comfortable`), `strct-field [density]` + `provideStrctFieldDefaults()`, `strct-section-menu [density]`, `strct-card [dense]`, `strct-list [dense]`. Kontrol yüksekliği `--control-h-sm/md/lg` (26/32/38) token'larından geliyor; boyut `size` girdisi ya da `[strctControlSize]` direktifiyle seçiliyor | K7 |
| Fontlar | DM Sans (400–700) ve JetBrains Mono (400/500), `styles/fonts/` altında woff2, `_fonts.scss` içinde `@font-face`. Inter ve IBM Plex Mono yok | K3, S7 |
| Stil yazımı | Stiller bileşen `.ts` dosyalarının içinde inline. 127 bileşen `ViewEncapsulation.None` kullanıyor. 5 dosyada hex var: `chart`, `qr`, `media-frame`, `theme.service`, `color-picker` | Naif lint'i bu kalıba göre yazılır |
| Kapı betikleri | `scripts/*.mjs` altında bağımlılıksız Node betikleri. Örnek: `token-scale.mjs`, literal `font-size`/`border-radius` değerlerini yasaklıyor ve ölçeğin yalnızca `:root`'ta bir kez tanımlandığını doğruluyor. stylelint yok | Naif lint'i de aynı türde bir betik olur (§2) |
| Görsel test | `scripts/visual-regression.mjs` (headless Chrome + pixelmatch, 98 baseline PNG) ve `scripts/a11y-smoke.mjs` (axe-core). Playwright yok | Faz 6 bu betiklerle yapılır |
| İkonlar | `lib/icon/icon.ts` içinde satır içi SVG dizeleri (`STRCT_ICONS`; README'ye göre 196 ikon) ve `registerStrctIcon()`. Tek kalınlık `strokeWidth` girdisinden geliyor (varsayılan 1.4). Çizimlerde `rx` yuvarlatma, dolu daireler ve `stroke-dasharray` var. Rozet özellikleri: `badge`, `mode`, `lifecycle`, `count` | Faz 1b, K11 |
| Overlay | Kendi `[strctOverlay]` direktifi (anchor, placement, matchWidth, gap). CDK yok | §2 |
| Sanallaştırma | `strct-datagrid [virtual]` kendi sanallaştırmasını yapıyor (20k satır). `strct-tree` sanallaştırılmamış ve roving tabindex kullanıyor | §2, §4 Tree |
| Grafik | Bağımlılıksız SVG: `strct-chart`, `strct-sparkline`, `strct-donut`, `strct-gauge`, `strct-heatmap`. d3 yok | §2 |
| Biçimleme | `strctFormatBytes` 1024 tabanında hesaplıyor ama `KiB/MiB/GiB` etiketi basıyor. `toFixed` kullanıyor; değeri ve birimi tek dizede döndürüyor. `Intl.NumberFormat` yok | §4 §9 |
| Örnek sayfalar | `projects/showcase`: bileşen sayfaları ve senaryolar | Naif örnekleri buraya eklenir |

## 2. Bağımlılık gerektiren spec maddeleri → UIStruct karşılığı

| Spec | Spec'in önerdiği | Bağımlılıksız karşılık |
| --- | --- | --- |
| §14 ağaç sanallaştırma | CDK `cdk-virtual-scroll-viewport` | `strct-tree` içine kendi sanal pencerelemesi (datagrid `[virtual]` deseni). Yeni iş |
| §17 konumlandırma | CDK Overlay | `[strctOverlay]`; 4 px uzaklık `gap` girdisiyle verilir |
| §17 dialog | CDK Dialog ya da native `<dialog>` | `strct-modal` ve `StrctConfirmService`; mevcut API korunur |
| §20 ölçek ve eğri | `d3-scale`, `d3-shape` | `strct-chart` / `strct-sparkline`'ın kendi hesabı |
| §21 ikon küçültme | SVGO | Gerek yok: ikonlar elle yazılmış dizeler. Boyut ve öğe kontrolünü lint betiği yapar |
| §21 `icons:lint` | npm betiği | `scripts/icons-lint.mjs`, yalnızca `node:` modülleri |
| §16 stil lint'i | (araç belirtilmemiş) | `scripts/naif-style.mjs`, `token-scale.mjs` deseninde |
| §16 Faz 6 | Playwright | `visual-regression.mjs` + `a11y-smoke.mjs`. Forced-colors, aynı headless Chrome'da media emülasyonuyla |
| §5 fontlar | (paket belirtilmemiş) | Woff2 dosyaları OFL lisansıyla doğrudan `styles/fonts/` altına konur; npm paketi kullanılmaz |

## 3. Token eşlemesi

### 3.1 27 semantic renk token'ı

Yeni adlar UIStruct'ın kısa ad düzenini ve sonek alışkanlığını izler: `-h` hover, `-a` active (`--bg-h`, `--bg-a` gibi).

| # | Naif | UIStruct | Durum | Önerilen ad | Not |
| --- | --- | --- | --- | --- | --- |
| 1 | `surface-ground` | `--bg-0` | var | | UIStruct'ta `body` zemini `--bg-2`; bu yüzden Naif'te `--bg-2` de ground değerini alır (3.2) |
| 2 | `surface-sheet` | `--bg-1` | var | | UIStruct'taki tanımı "raised surface: card, menu, window"; birebir |
| 3 | `surface-band` | — | yeni | `--bg-band` | |
| 4 | `surface-hover` | `--bg-h` | var | | UIStruct hover'da çoğunlukla `--bg-3` okuyor (78 kullanım). Yeniden stillenen bileşenler `--bg-h` okur |
| 5 | `surface-selected` | (`--acc-m`) | yeni | `--bg-sel` | `--acc-m` accent'ten `color-mix` ile türetiliyor; açık temada ≈ `#E2E6EB` çıkıyor, Naif ise `#E8EDF4` istiyor. Naif bloğunda `--acc-m: var(--bg-sel)` yazılırsa seçim zemini olarak `--acc-m` okuyan 30 kullanım da hizalanır |
| 6 | `line-rule` | — | yeni | `--b-rule` | |
| 7 | `line-rule-strong` | — | yeni | `--b-rule-strong` | |
| 8 | `line-frame` | `--b2` | var | | En çok kullanılan kenar (114 kullanım) |
| 9 | `line-frame-hover` | — | yeni | `--b2-h` | |
| 10 | `line-divider` | — | yeni | `--b-div` | |
| 11 | `line-row` | `--b1` | var | | UIStruct'ta "hairline"; Naif'in en silik çizgisi |
| 12 | `line-selected` | — | yeni | `--b-sel` | |
| 13 | `line-control` | `--b3` | var | | `strct-btn` kenarı zaten `--b3` |
| 14 | `line-dashed` | — | yeni | `--b-dash` | |
| 15 | `text-primary` | `--t1` | var | | |
| 16 | `text-secondary` | `--t2` | var | | |
| 17 | `text-tertiary` | `--t3` | var | | |
| 18 | `text-disabled` | `--t4` | var | | UIStruct'ta "faint" (alfa .14–.15). 14 kullanımın bir kısmı metin değil, zemin ya da kenar (`wiring`, `steps`). Naif değeri opak; bu 14 kullanım Faz 1'de tek tek kontrol edilir |
| 19 | `text-inverse` | `--inv` | var | | |
| 20 | `accent` | `--acc` | var | | `--acc-m/-s/50/30/18` türevleri onu otomatik izler |
| 21 | `accent-hover` | — | yeni | `--acc-h` | UIStruct hover'ı `filter: brightness()` ile yapıyor |
| 22 | `status-ok` | `--success` | var | | |
| 23 | `status-watch` | `--warning` | var | | |
| 24 | `status-critical` | `--critical` | var | | |
| 25 | `status-critical-pressed` | — | yeni | `--critical-a` | |
| 26 | `fill-pressed` | — | yeni | `--fill-a` | |
| 27 | `fill-pressed-quiet` | `--bg-a` | var | | UIStruct'ta da "active fill" |

Toplam: **16 var, 11 yeni.**

Ek olarak `overlay-scrim` → `--backdrop` (var). UIStruct'ta bu token `:root`'ta tek değer taşıyor (`rgba(0,0,0,.5)`). Naif açık ve koyu için ayrı değer istediğinden değer Naif bloklarının içinde verilir.

### 3.2 Naif'te karşılığı olmayan UIStruct token'ları

Bileşenler bu token'ları okumaya devam ettiği için Naif bloğunda her birine bir değer verilmesi gerekir.

| UIStruct | Görevi | Naif'te önerilen değer | Not |
| --- | --- | --- | --- |
| `--bg-2` | çukur dolgu ve `body` zemini | `surface-ground` | Naif'te çukur yüzey kavramı yok |
| `--bg-3` | dinlenme dolgusu (input, solid buton, hover) | `surface-band` | Yeniden stillenen bileşenler bunu okumaz |
| `--hdr` / `--hdr-fg` | üst çubuk (her modda koyu) | `surface-sheet` / `text-primary` | §18: üst çubuk sheet yüzeyidir |
| `--success-bg`, `--warning-bg`, `--critical-bg` | durum dolgu tonu | `transparent` | Naif durumu nokta ve metinle söyler; dolgu kullanmaz |
| `--sh`, `--shadow-rest` | dinlenme gölgesi | `none` | |
| `--shadow-floating`, `--shadow-elevated`, `--shh` | açılan katman | `0 0 0 1px var(--b3), 0 0 0 calc(1px + var(--overlay-mat)) var(--bg-0)` | Sonuç 1 px çizgi + 6 px paspartu, bulanıklık yok. `--shh`'yi çoğunlukla açılan katmanlar kullanıyor (select, menu, dropdown, tooltip, datepicker…). Kart da kullanıyor; kart Faz 3'te kendi token'ıyla düzelir |
| `--sb` | kaydırma çubuğu | `line-frame` | |
| `--dn` | yalnızca `strct-tag` zemini | `surface-sheet` | |
| `--chart-1…8` | kategorik veri paleti | 1–3: `t1`, `t2`, `t3`; 4: `b-dash`; 5–8: `t3` | §20: seriler mürekkep tonuyla çizilir, en fazla 4 seri; fazlası küçük çoklulara bölünür |
| `--radius-xs…xl` | köşe | `0` | |
| `--radius-pill` | şekil (999px) | `0` | 9 bileşen kullanıyor. `strct-status-dot` literal `50%` kullandığı için etkilenmez; radio Faz 2'de kontrol edilir |
| `--disabled-opacity` | 0.5 | `1` | Naif pasifliği renkle söyler (`text-disabled`, `line-dashed`) |
| `--data-stroke` / `-sm` | 1.75 / 1.5 | 1.5 / 1.25 | §20 seri 1.5, §9 sparkline 1.25 |
| `--font` / `--mono` | DM Sans / JetBrains Mono | Inter / IBM Plex Mono yığını | |
| odak halkası | `_base.scss` içinde literal `outline: 2px solid var(--acc50)` | Naif: `1px solid var(--acc)` | Yeni token önerisi: `--focus-w` ve `--focus-c`; UIStruct varsayılanı 2px / `--acc50` kalır |
| — | — | `--font-features: "tnum" 1, "ss02" 1` | yeni |

### 3.3 Ölçek token'ları

| Naif | UIStruct | Durum | Not |
| --- | --- | --- | --- |
| `type-*`: 12 rol, kompozit (boyut, ağırlık, satır yüksekliği, harf aralığı) | `--text-xs…3xl` (11/12/13/15/18/22/28), `--leading-*` | yapılar farklı | S4 |
| `space-*`: 18 adım (2…64), değerle adlandırılmış | `--space-1…6` (4/8/12/16/24/32), sırayla adlandırılmış | yapılar farklı | S5 |
| `control-s/m/l`: 28/32/40 | `--control-h-sm/md/lg`: 26/32/38 | var, değerler farklı | K5 |
| `icon-s/m`, `icon`: 12/14/16 | `--icon-size-sm/md/lg`: 14/16/18 | var, değerler farklı | Naif butonunda ikon her boyutta 14 |
| `glyph-tile` 28/48, `dot` 6, `meter` 2, `tree-row` 30, `tree-indent` 16, `object-gap` 16 | — | yeni | Component token olarak, UIStruct kalıbıyla: `--strct-card-glyph`, `--strct-tree-row` vb. |
| `radius` 0 | `--radius-*` | var | 0 |
| `line` 1px / `mark` 2px | — | eklenmesi gerekmiyor | 1 px'i lint denetler; 2 px işaretler component token'ı olur |
| `icon-stroke-glyph/ui/chevron` | `strct-icon` `strokeWidth` girdisi (1.4) | yeni | `weight` girdisi ve üç stroke token'ı (§21) |
| `overlay-mat` 6px / `overlay-offset` 4px | — / `[strctOverlay] gap` | mat yeni (3.2'deki `--shadow-floating`), offset var | |
| `z-popover` 1000, `z-dialog` 1100, `z-toast` 1200, `z-tooltip` 1300 | `--z-dropdown` 200, `--z-popover` 250, `--z-modal` 1000, `--z-overlay` 1100, `--z-toast` 1200; tooltip `tooltip.ts` içinde sabit 1300 | var | UIStruct merdiveni korunur (teknik yapı); Naif z token'ları eklenmez |
| `motion-twist` 140ms, `motion-loading` 1.2s | yok; bileşenlerde 0.14s geçişler var | yeni | K6 |
| `delay-tooltip` 400ms | `tooltip.ts` | Faz 2b'de doğrulanacak | |
| `toast-success` 6s / `toast-warning` 10s | `StrctToastOptions.duration` | var | Servis varsayılanı olarak verilir |
| `card-pad-x`, `divider-inset` | `--strct-card-px` | var / yeni | |
| `dialog-w-s/m/l`: 440/640/880 | `strct-modal` `size`: sm 480 · md 640 · lg 860 · xl 1080 (sabit) | var, değerler farklı | Naif'te sm/md/lg 440/640/880 olur; sabitler token'a çekilir |
| `tooltip-max-w` 280 | `tooltip.ts` içinde JS ile inline yazılmış 240px | var, değer farklı | K12 |
| `menu-*`, `listbox-max-h`, `toast-w` | bileşen içinde | Faz 2b'de eşlenecek | |

## 4. Bileşen eşlemesi (§7–§21)

Karar sütunu: **yeniden stillenir** (bileşen var, görünümü Naif olur) · **+ API** (ayrıca API önerisi gerekiyor) · **yeni**.

| § | Naif | UIStruct karşılığı | Karar | Not |
| --- | --- | --- | --- | --- |
| 7 | Button | `button[strct-button]`, `a[strct-button]` | yeniden stillenir + API | Varyant eşlemesi: primary → `primary`; secondary → `neutral` (varsayılan); quiet → `flat`; danger → `critical`; ghost → `flat` + `iconOnly`. `outline`, `link`, `solid` ve `mini` için Naif görünümü tanımsız (S9). `busy` girdisi yok → öneri: `busy: boolean \| number`. İkon girdi olarak değil içerik olarak veriliyor; bu korunur. Yetkisiz eylem için `disabled` + `disabledReason` zaten `aria-disabled` ve tooltip üretiyor (T1) |
| 7 | Split | `strct-split-button` | yeniden stillenir | |
| 7 | Joined group | `strct-button-group` | yeniden stillenir | |
| 8 | Text field | `[strctInput]` (`.strct-control`) + `strct-field` (label, hint, error, prefix/suffix) | yeniden stillenir | UIStruct'ta field bir çukur (dolgu + inset gölge); Naif'te sheet üzerinde `line-control` kenarlı |
| 8 | Search field | `strct-searchbox` | yeniden stillenir | |
| 8 | Read-only değer | `strct-field` `[strctFieldValue]` + `strct-copy` | yeniden stillenir | |
| 8 | Select tetikleyici | `strct-select` | yeniden stillenir | Combobox + listbox + `aria-activedescendant` zaten var |
| 8 | Checkbox | `strct-checkbox` | yeniden stillenir | |
| 8 | Radio | `strct-radio-group`, `strct-radio` | yeniden stillenir | `variant="card"` için Naif görünümü tanımsız |
| 8 | Switch | `strct-toggle` | yeniden stillenir | |
| 8 | Segmented | `strct-segmented` | yeniden stillenir | Seçenekte `count` ve `countStatus` zaten var |
| 8 | Tag | `strct-tag` | yeniden stillenir | `shape="pill"` Naif'te kare olur. "Ekle" için kesik kenarlı tag yok → yeni durum |
| 9 | Durum (nokta + metin) | `strct-status-dot` (`variant`: solid/ring; `pulse`) | yeniden stillenir + API | Durum eşlemesi: ok → `success`; info → `accent`; off → `neutral` + ring; watch → `warning`; critical → `critical`. unknown (kesik halka) için öneri: `variant: 'dashed'`. `pulse` animasyon yasağına takılır |
| 9 | Meter | `strct-progress` (value, thresholds, markers, status) | yeniden stillenir | Eşik çentiği `markers`/`thresholds` ile çizilir |
| 9 | Sparkline | `strct-sparkline` | yeniden stillenir | |
| 9 | Sayı ve kapasite biçimi | `lib/format` (`strctFormatBytes` vb.) | yeni | Gereken: GB/TB etiketi, `Intl.NumberFormat`, değer ve birimin ayrı span'de dönmesi. Öneri: yeni fonksiyon ya da pipe; mevcut fonksiyon olduğu gibi kalır |
| 10 | Breadcrumb | `strct-breadcrumb`, `strct-breadcrumb-item` | yeniden stillenir | |
| 10 | Nesne başlığı | `strct-page-header` (title, subtitle, icon, crumbs/actions yuvaları) | yeniden stillenir + API | "TÜR · BAĞLAM" LABEL'ı ve 48 px glif kutusu için girdi yok |
| 10 | Sekmeler | `strct-tabs`, `strct-tab` (`role="tablist"`, `selectedIndex`) | yeniden stillenir + API | Sayaç (`count`, `countTone`) yok. Naif sayfa sekmeleri link + `aria-current`; UIStruct sekmeleri tablist + panel. İki desen ayrı tutulur |
| 10 | Stat strip | `strct-metric-tile` | hücre yeniden stillenir; şerit yeni | Ortak çizgili şerit yok |
| 10 | Advisory | `strct-alert`, `strct-alert-bar` | yeniden stillenir | `role="note"` |
| 11 | Object card | `strct-card` + header/block/footer (status, interactive, selected, dense, icon, heading) | yeniden stillenir + API | `kind` (glif + LABEL) girdisi yok. Kompakt varyant `dense` ile karşılanabilir mi, Faz 3'te bakılır |
| 12 | Datagrid | `strct-datagrid` | yeniden stillenir + API | Kolon grubu (`group`) yok → öneri. Yoğunluk mevcut `compact` boolean'ıyla verilir (spec'teki `density` adı yerine). Seçim bandı: `[strctDatagridActionBar]`. Filtre modeli: `filters`, `quickFilter`. Sunucu tarafı: `lazyLoad`, `pagingInput`; spec'teki tek `(query)` çıktısıyla karşılaştırılacak. Sanallaştırma var. `loading` iskelet satır çiziyor; Naif'te 2 px çizgi olmalı (K6) |
| 12 | Toolbar | `strct-toolbar`, `strct-filter-bar` | yeniden stillenir | |
| 12 | Footer sayfalama | `strct-pagination` | yeniden stillenir | |
| 12 | Ledger | `strct-datagrid` gruplama (`groupingCfg`, `strctGroupHeader`) | yeniden stillenir | |
| 13 | Property sheet | `strct-description-list`, `strct-desc` (mono, status, note, href) | yeniden stillenir | |
| 13 | Yerinde düzenleme | `strct-inline-edit` + `strct-field` | yeniden stillenir | |
| 13 | State karşılaştırma | `strct-datagrid` | yeni varyant | Kolon grubunu gerektirir |
| 14 | Tree / navigator | `strct-tree`, `strct-tree-node` | yeniden stillenir + API | En büyük iş kalemi. Sanallaştırma yok → kendi sanallaştırması ve onunla birlikte `aria-activedescendant`. `filter` girdisi yok. Bağlantı çizgisi algoritması yeni. Seçim UIStruct'ta `active` / `nodeActivated` ile, spec'te `selectedId` / `selectionChange` ile. Açık düğümler: `expandedIds` (model), var. `monoKinds` yok. UIStruct'ın durum modeli (reach/power/health/rollup/stale) Naif'inkinden zengin; Naif durumuna eşlenir. Density varsayılanı `compact` |
| 14 | Ağaç paneli (band + filtre + footer) | — | yeni | §18 navigator'la ortak bileşim |
| 17 | Overlay temeli | `[strctOverlay]` | yeniden stillenir | Paspartu ve scrim |
| 17 | Menu | `strct-menu-panel`, `[strctContextMenu]`, `strct-dropdown`, `strct-submenu` | yeniden stillenir + API | `StrctMenuItem` alanları: critical, disabled, hint (gerekçe), divider, children — var. Bağlam başlığı ve kısayol yok |
| 17 | Select paneli | `strct-select` | yeniden stillenir | 8+ seçenekte filtre var mı, Faz 2b'de bakılacak |
| 17 | Dialog | `strct-modal` (sm/md/lg/xl; `variant`: solid/glass) | yeniden stillenir | `glass` bulanıklık kullanıyor; Naif'te yasak |
| 17 | Onay penceresi | `StrctConfirmService.confirm({title, message, confirmLabel, cancelLabel, tone})` + `strct-confirm-outlet` | yeniden stillenir + API | Nesne listesi ve ad yazdırma yok. Açılışta odağın Cancel'a gidip gitmediği Faz 2b'de doğrulanacak |
| 17 | Toast | `StrctToastService` + `strct-toast-outlet` (type, duration, title) | yeniden stillenir + API | Eylem, ilerleme çizgisi ve nesne meta'sı yok |
| 17 | Tooltip | `[strctTooltip]` | yeniden stillenir | Stil JS'te inline: z 1300, max 240px, 500 ağırlık. Naif: 280px, 12/400 (K12) |
| 18 | Kabuk | `strct-shell`, `strct-header`, `strct-footer`, `strct-vertical-nav` | yeniden stillenir | Izgara düzeni spec'teki beş bölgeyle karşılaştırılacak |
| 18 | Görünüm rayı | `strct-rail` | yeniden stillenir | |
| 18 | Navigator | `strct-splitter` / `.strct-resize` + `strct-tree` | yeni bileşim | |
| 18 | Görev çubuğu | `strct-footer` (+ `strct-notification-center`) | yeni | |
| 18 | F6 bölge gezintisi | `lib/hotkeys` (F6 yok) | yeni | |
| 19 | Durum bileşeni | `strct-empty-state` (`variant`: empty, denied, error, notfound, loading) | yeniden stillenir + API | Naif'in 9 durumu: empty → empty; forbidden → denied; error → error; not-found → notfound; loading → loading. Yeni değerler: no-match, refreshing, partial, stale. `strct-live-indicator`'da `stale` durumu var |
| 19 | Yükleme çizgisi | `strct-progress [indeterminate]` | yeniden stillenir | |
| 19 | Spinner, skeleton | `strct-spinner`, `strct-skeleton` | Naif'te kullanılmaz | Datagrid, tree, table, combobox, field, metric-tile, empty-state, media-frame ve validation bunları içeriden kullanıyor (K6) |
| 20 | Zaman serisi | `strct-chart` (thresholds, annotations, dash kanalı, glow) | yeniden stillenir | `glow` yasak; lejant yerine doğrudan etiket |
| 20 | Sıralı çubuk | — | yeni | HTML satırları |
| 20 | Küçük çoklular | `strct-sparkline` bileşimi | yeni | |
| 21 | İkon | `strct-icon` | yeniden çizilir + API | ✅ Faz 1b (§8.3). `weight` girdisi ve `provideStrctIconDefaults` eklendi; rozetler Naif setinde durum noktası olarak çiziliyor (B4) |

## 5. Çatışmalar (spec ↔ UIStruct)

- **K1 — Token mimarisi.** Spec §1 UIStruct'ta üç katman (primitive → semantic → component) olduğunu varsayıyor. UIStruct'ta primitive katmanı yok, component token'ları da birkaç taneden ibaret.
  - Öneri: Naif primitive'leri tema dosyasında yalnızca SCSS değişkeni olarak dursun ve CSS'e çıkmasın. Bileşenler primitive okuyamaz; kural yapı gereği sağlanır.
- **K2 — Tema mekanizması.** Spec §3 `light-dark()` kullanımını "zorunlu" yazıyor. UIStruct öznitelik bloklarıyla çalışıyor (`[data-palette][data-theme]`) ve OS tercihini `StrctThemeService` uyguluyor.
  - Bu teknik bir karar; çatışma kuralına göre UIStruct geçerli. Naif blokları öznitelikle seçilir. "Öznitelik yoksa OS tercihi" davranışını servis zaten karşılıyor.
- **K3 — Fontlar.** Spec §5 "Plex Mono UIStruct'ta zaten vardır" diyor; bu doğru değil, UIStruct JetBrains Mono kullanıyor. Inter ve IBM Plex Mono'nun ikisi de eklenecek.
- **K4 — Terimler.** UIStruct'ta "theme" dark/light demek, "palette" arctic/ember/sage demek. Naif'in kendi açık/koyu değerleri olduğu için UIStruct diliyle Naif bir **palet**tir.
  - `StrctPalette` tipine ve `STRCT_PALETTES` listesine `'naif'` eklenmesi gerekir. Ekleyici bir değişiklik ama public API'yi değiştiriyor. **Karara bağlandı: S1, §8.1.**
- **K5 — Ölçek palete göre değişiyor.** Naif kontrol yüksekliğini, radius'u, yazı ölçeğini ve ikon boyutunu değiştiriyor. UIStruct bunları bilinçli olarak `:root`'ta bir kez tanımlıyor ve `token-scale.mjs` bunu denetliyor (S3).
- **K6 — Token'la ifade edilemeyen farklar.**
  - Butonlar: Naif'te dinlenirken çizili, hover'da dolu. UIStruct 7.0'da (FR-67-04) primary'yi bilerek dolu yapmıştı.
  - Field: UIStruct'ta çukur, Naif'te kenarlı.
  - Odak halkası: UIStruct'ta 2px `--acc50`, Naif'te 1px accent.
  - Geçişler: UIStruct'ta her yerde 0.14s, Naif'te yok.
  - Yükleme: UIStruct'ta iskelet ve spinner, Naif'te 2 px çizgi.
  - Ayrıca UIStruct'ta cam modal (blur), chart `glow`'u, nokta `pulse`'u ve gölgeler var; Naif'te üçü de yasak.

  Bunların bir kısmı CSS'tir, bir kısmı şablon farkıdır. **Karara bağlandı: S2, §8.2.**
- **K7 — Density.** Spec "UIStruct'ın mevcut density mekanizmasına bağlanır" diyor, ama tek bir mekanizma yok; her bileşen kendi girdisini taşıyor.
  - Öneri: bileşen girdileri olduğu gibi kalsın ve yeni bir global mekanizma yazılmasın. Spec'teki "dokunmatikte L" kuralı `[strctControlSize]="lg"` ile karşılanır.
- **K8 — Durum sözlüğü.** Naif: `ok | info | off | watch | critical | unknown`. UIStruct: `neutral | accent | success | warning | critical`.
  - Öneri: UIStruct adları korunur, eşleme §4 §9'daki gibi yapılır, yalnızca `unknown` için yeni bir görünüm eklenir.
- **K9 — z-index.** UIStruct'ın merdiveni korunur. Toast (1200) ve tooltip (1300) zaten Naif değerleriyle aynı.
- **K10 — Bağımlılıklar.** CDK, d3, SVGO ve Playwright'ın yerini §2'deki bağımlılıksız karşılıklar alır.
- **K11 — İkon biçimi.** UIStruct ikonları dosya değil, `icon.ts` içinde dize. Bu yüzden spec §21'deki "dosya 1 KB altında" kuralı tanım başına uygulanır. (Faz 1b: `icons-lint.mjs` böyle uyguluyor.)
  - Mevcut çizimlerin büyük kısmı Naif kurallarına aykırı: `rx` yuvarlatma, dolu daireler, `stroke-dasharray`, kök öğede `stroke-width`. Faz 1b'de neredeyse hepsi yeniden çizilir.
- **K12 — Tooltip stili JS'te.** Görünüm `tooltip.ts` içinde `style` ile yazılmış. Naif değerleri ancak bu sabitler token'a çekilirse uygulanabilir.
- **K13 — UIStruct semver sözü.** "Görsel değişiklik isteğe bağlıdır" deniyor. Naif bir palet olarak isteğe bağlı, bu yüzden sorun yok.
  - Ama ortak dosyalarda yapılan her değişiklik Arctic, Ember ve Sage'de piksel olarak aynı sonucu vermeli: odak halkasının token'a çekilmesi, component token'larının eklenmesi, tooltip sabitlerinin taşınması.
  - Kanıt: `visual-regression.mjs`'in 98 baseline'ı farksız geçmeli.

## 6. Spec içi tutarsızlıklar (`naif-tokens.json` önerisi için)

- **T1 — `disabled`.** Spec §7'deki tablo "Native `disabled`" diyor; §17 ve `CLAUDE.md` `aria-disabled` istiyor.
  - UIStruct bunu zaten çözmüş: `disabledReason` verilince `aria-disabled` + tooltip, verilmeyince native `disabled`. Spec §7 tablosu bu desene göre güncellenmeli.
- **T2 — Token'ı olmayan yazı boyutları.** 12 px yazı için token yok; ama spec bu boyutu hata mesajı, tag, sayaç, tooltip, toast meta, birim, grafik ekseni ve menü kısayolunda kullanıyor. Aynı durumdakiler: mono 13 (ID), mono 15/500 (karttaki host adı), 14/600 (kompakt kart değeri), 13/400 (ağaç ve menü satırı).
- **T3 — Ölçek dışı aralıklar.** Spec 3, 7, 9, 11 ve 22 px aralık kullanıyor. Segmented'ın yüksekliği 30 px; bu değer 28/32/40 kontrol boyutlarının hiçbiri değil.
- **T4 — Ad kaymaları.**
  - Spec §17 `--nf-scrim` diyor; JSON ve CSS'te ad `overlay-scrim`.
  - Spec §5 `--nf-size-*` diyor; CSS'te adlar `--nf-control-s`, `--nf-tree-row` vb.
  - `overlay-mat-color` CSS'te ve `CLAUDE.md`'de var, JSON'da yok.
  - Spec §17'deki tablo `overlay-mat`'ı renk olarak tanımlıyor; CSS'te 6px.
- **T5 — Reduced motion'da yükleme çizgisi.** §7 "sabit %40" diyor (genişlik gibi okunuyor), §19 "tam genişlik, %40 opaklık" diyor.

**Kararlar (S10).** Spec metni değiştirilmedi; aşağıdakiler bağlayıcıdır.

- **T1:** `disabled` + `disabledReason` deseni geçerli. Gerekçe verilmişse `aria-disabled` ve tooltip, verilmemişse native `disabled`.
- **T2:** tek yeni rol eklendi: `type-small` (12/400/1.4). `naif-tokens.json` ve `naif-tokens.css`'e işlendi.
  - Kural: boyut yalnızca bir rolden gelir; aile ve ağırlık kullanım yerinde değişebilir.
  - Böylece eksik olan boyutların hepsi karşılanır: mono 12 = `small` + mono; mono 13 = `control` + mono, 400; mono 15/500 = `name` + mono, 500; 14/600 = `body` + 600; 13/400 = `control` + 400.
- **T3:** spec'in kendi ölçüleri (3, 7, 9, 11, 22, 30) component token'ı olarak kullanılabilir. `naif-style.mjs` bunları açık bir listeyle kabul ediyor; başka ölçek dışı aralık kabul edilmiyor.
- **T4:** `overlay-mat-color` `naif-tokens.json`'a eklendi. Diğer ad kaymaları önemsiz, çünkü UIStruct adları §3'teki eşlemeyle veriliyor.
- **T5:** §19 geçerli: reduced motion altında çizgi tam genişlikte, %40 opaklıkta durur. Buton busy çizgisi için de aynısı.

## 7. Kararlar

1. **S1 — Giriş noktası.** ✅ Karar: `data-palette="naif"` (§8.1).
2. **S2 — Davranış farklarının taşınması.** ✅ Karar: (A) component token'ları + (C) DI varsayılanları (§8.2).
3. **S3 — Ölçeğin palete göre değişmesi.** ✅ Uygulandı (Faz 1).
   - Ölçek yalnızca `_naif.scss` içindeki palete bağlı olmayan `[data-palette='naif']` bloğunda yeniden tanımlanabilir.
   - `token-scale.mjs` başka her yeri reddeder; bu sınandı.
4. **S4 — Tipografi.** ✅ Uygulandı (Faz 1). 13 rol token'ı `:root`'a eklendi: `--type-<rol>` (kompozit `font`) ve `--type-<rol>-tracking`.
   - Diğer paletlerde varsayılanlar `--text-*` merdiveninden türer; bugün hiçbir bileşen okumadığı için o paletlerde hiçbir şey değişmedi.
   - Naif rolleri spec değerleriyle ezer.
   - Naif'te `--text-*` merdiveni de Naif ölçeğine oturtuldu (12/12/13/14/18/22/26). Böylece henüz yeniden çizilmemiş bileşenler de Naif boyutlarıyla yazar.
5. **S5 — Aralık.** ✅ Yeni aralık token'ı eklenmedi. Naif component token'larındaki aralık değerlerini `naif-style.mjs` denetliyor (Naif ölçeği + T3 listesi).
6. **S6 — Kapsam.** ✅ §7–§21 dışındaki bileşenler yalnızca token düzeyinde uyar: renk, radius 0, gölge yerine paspartu, Naif yazı merdiveni.
   - Showcase'te "Naif'te önerilmez" işareti, ilgili bileşen sayfaları elden geçerken (Faz 2–5) eklenecek.
7. **S7 — Fontlar.** ✅ Uygulandı (Faz 1).
   - Inter 4.1 (400/500/600) ve IBM Plex Mono 2.5.0 (400/500), resmi GitHub sürümlerinden değiştirilmeden alındı.
   - OFL lisans metinleri `styles/fonts/` altında; pakete de giriyor.
8. **S8 — `unknown` durumu.** ✅ Karar: `strct-status-dot`'a `variant: 'dashed'` eklenecek (Faz 2, ekleyici).
9. **S9 — Naif'te karşılığı olmayan buton varyantları.** ✅ Karar: `outline` → secondary görünümü; `link` → quiet görünümü; `solid` Naif'te etkisiz; `mini` 22 px kalır ve Naif çizgileriyle çizilir (Faz 2).
10. **S10 — Spec düzeltmeleri.** ✅ Karar: spec metni değiştirilmedi; kararlar §6'da. Token eklemeleri `naif-tokens.json`/`.css`'e işlendi.
11. **S11 — Yüksek kontrast (`prefers-contrast: more`).** ✅ Uygulandı (Faz 1).
    - UIStruct'ın bloğu Naif'i `:not(:where(…))` ile dışarıda bırakıyor; özgüllük değişmedi.
    - Naif'in kendi bloğu var: çizgiler rampada bir kademe koyu, kontrol kenarı iki kademe, `t3` → `t2` tonu. Yalnızca mevcut primitive'ler kullanıldı.
    - `naif-contrast.mjs`, bu bloğun hiçbir okumayı düşürmediğini denetliyor.

## 8. Karar ayrıntıları

### 8.1 S1: `data-palette="naif"`

**API değişikliği (ekleyici, minor sürüm):**

```ts
export type StrctPalette = 'arctic' | 'ember' | 'sage' | 'naif';

export const STRCT_PALETTES: readonly StrctPaletteInfo[] = [
  // …mevcut üç palet
  { id: 'naif', label: 'Naif', swatch: '#36597F' }, // accent, açık tema
];
```

- **Servis değişmiyor.** `StrctThemeService.setPalette('naif')` ile seçim, localStorage'a yazma ve OS modunu izleme olduğu gibi çalışır. `strct-theme-switcher` yeni paleti listeden kendiliğinden alır.
- **Token blokları.** `_tokens.scss` içine, diğer paletlerin yanına iki blok eklenir: `[data-palette='naif'][data-theme='light']` ve `[data-palette='naif'][data-theme='dark']`. İçerikleri:
  - §3.1'deki 27 renk;
  - §3.2'deki karşılık değerleri;
  - `--font` ve `--mono`;
  - ölçek değerleri (S3'e bağlı).
- **Sıra.** Bu bloklar dosyada `--acc-m` türetme bloğundan **sonra** gelmeli. İki seçicinin özgüllüğü aynı (0,2,0); `--acc-m: var(--bg-sel)` ancak sonra gelirse geçerli olur.
- **11 yeni semantic token altı bloğun hepsine eklenir.** Mevcut altı blokta değerleri mevcut token'lardan türetilir (ör. `--b-rule: var(--b2)`, `--bg-band: var(--bg-2)`).
  - Yeni bileşenler (stat strip, navigator…) böylece Arctic, Ember ve Sage'de de çalışır.
  - Mevcut bileşenler bu token'ları okumadığı için o paletlerde piksel değişmez.
- **Swatch hex'i.** `theme.service.ts` zaten hex içeren beş dosyadan biri; mevcut desen bu.

### 8.2 S2: (A) component token'ları + (C) DI varsayılanları

**(A) Görünüm farkları: component token'ları**

- **Ad.** `--strct-<blok>-<özellik>[-<durum>]`. `<blok>` bileşenin BEM sınıf bloğudur (`btn`, `card`, `dg`, `tree`…). Durum sonekleri UIStruct'ınki: `-h` hover, `-a` active/pressed. Örnek: `--strct-btn-primary-bg`, `--strct-btn-primary-bg-h`.
- **Okuma.** Bileşen token'ı, bugünkü değeri yedek olarak vererek okur. Bu, `strct-card`'daki `var(--strct-card-px, var(--space-4))` kalıbının aynısı:

  ```css
  .strct-btn--primary { background: var(--strct-btn-primary-bg, var(--acc)); }
  ```

  Token yalnızca Naif bloğunda tanımlanır. Diğer paletlerde tanımsız kaldığı için yedek değer, yani bugünkü değer geçerli olur. Arctic, Ember ve Sage'in değişmemesi böylece yapı gereği sağlanır.
- **Naif değerlerinin yeri.** Naif bloklarında, bileşen dosyalarında değil. Hiçbir bileşen dosyası `naif` adını bilmez.
- **Kapsam.** Yalnızca Naif'in farklı olduğu özellikler token'a çekilir. Token sayısı ihtiyaç kadar kalır.
- **Ortak yeni token'lar:**
  - `--focus-w`, `--focus-c`: odak halkası.
  - `--motion-ui`: bileşen geçişleri. Yedek değer 0.14s, Naif'te `0s`. Yeniden stillenen her bileşenin geçiş süresi buna bağlanır.
  - `--motion-twist`, `--motion-loading`: Naif'in iki izinli hareketi.
- **Token'la çözülen, şablon gibi görünen farklar:**
  - nokta `pulse`'u: animasyon token'ı;
  - cam modal: `backdrop-filter` token'ı;
  - chart `glow`'u: `filter` token'ı;
  - tooltip: JS'teki inline stiller bir sınıfa ve token'lara taşınır (K12).
- **Doğrulama.** Her bileşen değişikliğinde `visual-regression.mjs` Arctic, Ember ve Sage baseline'larını farksız geçer. Naif için yeni baseline'lar eklenir.

**(C) Şablon farkları: DI varsayılanları**

- **Tek gerçek şablon farkı: yükleme göstergesi.** Bugün iskelet ve spinner çiziliyor; Naif'te 2 px çizgi olmalı. Etkilenen bileşenler: datagrid, tree, table, combobox, field, metric-tile, empty-state, media-frame, validation.
- **API (ekleyici).** `provideStrctFieldDefaults` deseniyle bir `InjectionToken` ve bir sağlayıcı fonksiyonu:

  ```ts
  provideStrctLoadingDefaults({ indicator: 'line' | 'default' | (() => 'line' | 'default') })
  ```

  - Varsayılan `'default'`, yani bugünkü davranış.
  - Fonksiyon biçimi, paleti çalışırken değiştiren uygulamalar içindir. Örneğin showcase şunu verebilir: `() => theme.palette() === 'naif' ? 'line' : 'default'`.
  - Kütüphanenin kendisi palet adını bilmez.
- **Ad.** Kesin ad Faz 2'de, ilk kullanıldığı bileşenle birlikte onayınıza sunulacak.

**Bu iki kararın getirdiği public API (hepsi ekleyici):** `StrctPalette` + `STRCT_PALETTES` (S1 ile onaylandı) ve `provideStrctLoadingDefaults` (ilke olarak onaylandı, ad Faz 2'de). Component token'ları TypeScript API'si değil, CSS API'sidir; showcase'te belgelenir.

### 8.3 Faz 1b: ikon seti

Bu bölümdeki kararlar Faz 1b'de uygulandı. B6 dışında hepsi ekleyici; Arctic, Ember ve Sage'in pikselleri değişmedi (`visual-regression.mjs`: 98/98 farksız).

- **B1 — Set, DI ile seçilir.** Naif çizimleri ayrı bir modülde: `icon-naif.ts`, `STRCT_NAIF_ICON_SET`. Uygulama `provideStrctIconDefaults({ set: STRCT_NAIF_ICON_SET })` ile verir.
  - `set` bir fonksiyon da olabilir; içindeki sinyal değişince bütün ikonlar yeniden çizilir. Sağlayıcının fonksiyon biçimi injection context'te çalışır. Showcase bunu palet seçiciye bağlıyor: `theme.palette() === 'naif' ? STRCT_NAIF_ICON_SET : null`.
  - Bileşen palet adını bilmez (S2 ilkesi). Modülün runtime import'u yok, bu yüzden ağaçtan atılabilir. Ölçüldü: kullanılmayan set pakete 0 bayt ekliyor, kullanılan set yaklaşık 19 KB (minified).
  - Setin çizmediği bir ad (ör. uygulamanın `registerStrctIcon` ile eklediği ikon) yerleşik çizimini ve round uçlarını korur.
- **B2 — Kalınlık.** Yeni girdi: `weight: 'glyph' | 'ui' | 'chevron'`. Verilmezse addan çıkar (`strctIconWeight`): envanter nesneleri `glyph`, chevron'lar `chevron`, kalanlar `ui`. Sınıflandırma CSV'nin `agirlik` sütununda.
  - Değerler token'dan gelir: `--icon-stroke-glyph/ui/chevron` (1.1/1.3/1.5). Bunlar yalnızca Naif bloğunda tanımlı; `:root`'ta tanımlanırsa yedek değer devre dışı kalır.
  - Bileşen token'ı, yedek olarak `strokeWidth`'i okur (`--strct-icon-stroke`). Token tanımlı değilse bugünkü 1.4 geçerli.
  - Naif'te kalınlığı `weight` belirler; çağrı yerindeki `strokeWidth` orada etkisizdir. `naif-style.mjs` üç değeri tam olarak denetliyor.
- **B3 — Uç ve birleşim setin özelliğidir.** Naif seti `butt` ve `miter` kullanır. Yerleşik çizimler `round` kalır, çünkü onlar yuvarlak uç için çizildi.
- **B4 — İkon üzerindeki işaretler.** Set `marks: 'dot'` der; Naif'te rozetler §9'un durum dilini konuşur:
  - sağlık rozeti dolu 6 px nokta;
  - `off` halka (inset 1.25 px);
  - `unknown` kesik halka;
  - rozeti yüzeyden ayıran 2 px boşluk.
  - Üçgen ve baklava siluetleri ile disk içindeki oynat/duraklat/durdur işaretleri Naif'te yok. Durumu yanındaki metin söyler (§9: "nokta + metin").
  - Forced colors altında her işaretin kendi 1 px kenarı var.
  - Palete bağlı değerler token'la gelir: `--strct-icon-dot` 6px, sayaç yazısı tabanı `--strct-icon-count-min` 12px, bakım karosu `--strct-icon-mode-radius` 0 ve `--strct-icon-mode-edge` 1px.
- **B5 — Yeni adlar (ekleyici).** Spec'in arayüz setindeki yedi kavramın UIStruct'ta karşılığı yoktu: `columns`, `density`, `tune`, `target`, `collapse`, `migrate` ve `volume` (spec `csv`). Her ikisi de iki elde çizildi; yerleşik sette de boş kalmıyor. İkon sayısı 196'dan 203'e çıktı.
- **B6 — Ad değişiklikleri: öneri, uygulanmadı.** Spec "şekil adı → anlam adı, eski ad bir sürüm boyunca uyarı veren takma ad" diyor. Bu public API değişikliği olduğu için yalnızca öneriliyor (CSV `not` sütunu):
  - `ellipsis` → `more`;
  - `dots` → `moreVertical`;
  - `sidebar` → `panel`;
  - `terminal` → `console`;
  - `layers` → `application`;
  - `hexagon`, `heart`, `star`, `bolt`, `sparkles`, `droplet`: anlam adı, kullanım yerlerine bakılarak seçilmeli.
  - Onaylanırsa takma adlar `registerStrctIcon` yerine `STRCT_ICON_DERIVED_DEFS` içinde ve dev modunda tek seferlik uyarıyla eklenir.
- **B7 — Spec §21'den ve referanstan bilinçli sapmalar.**
  - **`ellipse`:** referans sayfa kullanıyor; §21 izinli öğeler arasında saymıyor. Silindirler iki yayla çizildi.
  - **Şablonun kesik çerçevesi:** `stroke-dasharray` yerine ayrı segmentler. Kesikler her boyutta ızgarada kalıyor.
  - **`info` ve `warning` noktası:** referanstaki 0.4 birimlik çizgi, kare uçla 0.4 px'lik bir şerit olarak görünüyordu. Yerine r 0.75 dolu nokta kondu.
  - **`warning` üçgeni:** referansta x 1.4–14.6 arasında; kenar payının içine alındı.
  - **SVGO kullanılmadı (bağımlılık yok):** çizimler son boyutlarında elle yazıldı, yol birleştirme yapılmadı.
- **B8 — Doğrulama.**
  - **`icons-lint.mjs` (yeni kapı, `npm run icons:lint`):** yalnız izinli öğe ve öznitelikler; nokta dışında dolgu yok; `rx` yok; 1 KB sınırı; `butt`/`miter`.
    - Yollar ayrıştırılıyor, eğri ve yaylar örnekleniyor. Böylece yalnızca uç noktalar değil, kenar payını aşan her yay da yakalanıyor. İlk çalıştırmada bulutu yakaladı.
    - Kapı her çalıştırmada kendi kurallarının ihlallerini de sınıyor; kendini sınayan bir kapı.
  - **`glyph-distinct.mjs --naif`:** aynı çiftleri Naif setinde ölçüyor. Taban artık her iki kipte de yerleşik setten okunuyor (%4.56). Setin kendisinden okunsaydı, en zayıf çiftini iyileştiren her çizim tabanı yükseltirdi: açık kilit düzeltilince taban %2.69'dan %10.63'e çıktı.
  - **Görsel regresyon:** rotaya şema ve ölçek seçeneği eklendi. Kontrol sayfası (`/foundations/icons#sheet`) Arctic ve Naif'in açık ve koyu şemalarında, 1 kat ölçekle çekiliyor (4 yeni baseline).
- **B9 — Tamamlanma ölçüsü.** Setin her adın çizimini içermesini TypeScript zorluyor (`Record<StrctIconName, string>`); eksik ad derleme hatası verir. Bu sınandı.
