# Naif — UI kütüphanesi uygulama spesifikasyonu

Dec 1, 2026 · @Serkan Akcelik

## 1. Amaç ve kullanım

Bu doküman Naif tasarım dilini kod tarafına aktarmak için tek kaynaktır: token değerleri, bileşen ölçüleri, durumlar ve klavye davranışları burada tanımlıdır. Claude Code bu dokümanı ve ekteki token dosyalarını okuyarak kütüphaneyi faz faz üretir.

**Nasıl kullanılır**

1. Dokümanı Markdown olarak dışa aktarın ve repoya `docs/naif/naif-spec.md` olarak koyun.
2. Ekteki `naif-tokens.json`, `naif-tokens.css`, `CLAUDE.md` ve `naif-reference.html` dosyalarını repoya ekleyin (yerleri §16'da).
3. Claude Code'a her fazda ilgili bölüm numarasını verin; örnek prompt'lar §16'da.
4. Görsel doğrulama için `naif-reference.html` sayfasını açık ve koyu temada referans alın.

**Kapsam:** token mimarisi, temel kontroller, sayfa kabuğu, nesne kartı, datagrid, property sheet, state karşılaştırma ve ağaç menü (§3–§16); katmanlar, uygulama kabuğu, boş / yükleniyor / hata durumları, grafikler ve ikon seti (§17–§21). Açık tasarım işi kalmamıştır; ekler ve review kaydı §22'dedir.

**Bağımsız kütüphane (1 Aralık 2026 revizyonu).** Naif kendi başına bir Angular bileşen kütüphanesidir (npm paketi `@akcelik/naif`, depo `naif`). UIStruct (`@akcelik/strct`) yalnızca deneyim ve bilgi referansıdır: mimari, test ve kapı (gate) alışkanlıkları oradan öğrenilir; görsel tasarım, şema ve yerleşimler Naif'e özgüdür. Kararların kaydı `naif-kararlar.md`'dedir.

**Çatışma kuralı:** her karar bu dokümandan ve `naif-kararlar.md`'den alınır; ikisi çelişirse daha yeni olan karar kaydı geçerlidir. Doküman bir teknik konuda sessizse UIStruct'taki çözüm örnek alınabilir. `--nf-*` adları kesindir. Prop tabloları Angular `input()` / `output()` olarak uygulanır; bileşen öneki `naif` (`naif-icon`, `button[naif-button]`).

**Bağlayıcı dil:** "zorunlu" yazan kurallar kabul kriteridir; "öneri" yazanlar uygulayana bırakılmıştır.

## 2. Tasarım ilkeleri

Naif'in özü tek cümle: her kenar 1 px'tir; bir çizginin anlamı kalınlığından değil, tonundan ve konumundan gelir. Aşağıdaki yedi kural zorunludur ve her bileşenin kabul kriterine girer.

1. **Tek çizgi kalınlığı.** Tüm kenar, ayırıcı ve çerçeveler 1 px. İstisnalar yalnızca üç işarettir: sekme alt çizgisi ve segmented seçimi (2 px), işlem sürüyor çizgisi (2 px), meter dolgusu (2 px).
2. **Dört çizgi görevi.** *Rule* sayfanın kendi içeriğini açık biçimde ayırır. *Frame* başka bir nesneyi dört taraftan kapatır. *Divider* nesnenin içini böler ve çerçeveye değmez. *Row* satır çizgisidir ve sheet içinde kenardan kenara koşar.
3. **Üç yüzey.** Ground sayfa zeminidir. Sheet, zeminden bir ton açık veri yüzeyidir (datagrid, kart, property sheet, ağaç paneli). Band, sheet içindeki başlık ve alt bilgi şerididir.
4. **Nesne kendini tanıtır.** Her kart ve her sayfa başlığı aynı kimlikle açılır: tür glifi, TÜR · BAĞLAM etiketi, nesne adı, durum. Kartlar arasında 16 px boşluk vardır; ortak kenar yasaktır.
5. **Renk = durum.** Normal durum sessizdir (nötr ton). Renk yalnızca bir eşik aşıldığında ya da etkileşim olduğunda görünür: mavi etkileşim, yeşil sağlıklı, kehribar izle, kırmızı kritik.
6. **Durum çerçevede taşınır.** Hover, seçim ve klavye odağı yalnızca çerçeve, çizgi ya da zemin tonunu değiştirir; içerik yerinden oynamaz.
7. **Gölge yok, köşe yok, süs yok.** Butonlar çizilmez, hissedilir: zeminden bir ton ayrı bir plakadır; hover'da daha koyu bir ton plakanın bütününde belirir. Butonda çizgi ve çerçeve yoktur (§7, kararlar K-7, K-30). `border-radius` 0'dır; yalnızca durum noktası ve radio daire olabilir (yuvarlak segmented'ın glif daireleri de radiodur, K-33). Gölge ve gradyan kullanılmaz; tek istisna, açılan katmanları ayıran bulanıklıksız paspartudur (§17).

**Hiyerarşi kuralı (zorunlu):** nesne içindeki boşluk, nesneler arası boşluktan her zaman küçüktür. Kart içi kenar boşluğu 16–18 px, kartlar arası 16 px boşluk + çerçeve, bölümler arası 56–64 px.

## 3. Token mimarisi

Token'lar üç katmanlıdır ve bileşen CSS'i yalnızca semantic ya da component token okur; bileşen dosyasında hex değer bulunması yasaktır.

| Katman | Ne tutar | Örnek | Kim okur |
| --- | --- | --- | --- |
| Primitive | Ham değerler: nötr rampa, renk tonları, ölçüler | `--nf-gray-150: #C8CCD2` | Yalnızca semantic katman |
| Semantic | Görev: yüzey, çizgi, metin, durum; temaya göre değişir | `--nf-line-frame` | Bileşenler ve component token'lar |
| Component | Bir bileşene özel karar | `--nf-card-pad-x: 18px` | Yalnızca o bileşen |

**İsimlendirme:** `--nf-<grup>-<rol>[-<durum>]`. Gruplar: `surface`, `line`, `text`, `accent`, `status`, `fill`, `font`, `size`, `space`, `motion`. Önek `nf` kesindir.

**Tema mekanizması (zorunlu):** her semantic renk token'ı iki temayı tek satırda taşır. Tema `<html>` üzerindeki `data-theme` özniteliğiyle seçilir; öznitelik yoksa işletim sistemi tercihi geçerlidir.

```css
:root {
  color-scheme: light dark;
  --nf-surface-ground: light-dark(var(--nf-gray-50), var(--nf-gray-975));
  --nf-line-frame:     light-dark(var(--nf-gray-150), var(--nf-gray-800));
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"]  { color-scheme: dark; }
```

`light-dark()` Chrome 123, Firefox 120 ve Safari 17.5 ile destekleniyor. Daha eski tarayıcı hedefleniyorsa aynı token'lar `:root[data-theme=dark] { … }` bloğunda ikinci kez tanımlanır; `naif-tokens.css` ikisini de üretir.

**Kaynak dosya:** `naif-tokens.json` Naif değerlerinin tek doğruluk kaynağıdır. Kütüphanenin `tokens.css`'i ve `naif-tokens.css` ondan `scripts/tokens-build.mjs` ile üretilir; kapı üçünün bayt bayt aynı olduğunu doğrular.

## 4. Renk token'ları

Kütüphanede 27 semantic renk token'ı vardır; bileşenler yalnızca bunları kullanır. Koyu temada canvas'taki değerlerden en fazla 1 birim farklı olan dört ton birleştirildi (divider, rule-strong, frame-hover, text-secondary); gözle fark edilmez.

| Semantic token | Açık | Koyu | Primitive (açık / koyu) | Kullanım |
| --- | --- | --- | --- | --- |
| `--nf-surface-ground` | `#ECEDEF` | `#111316` | gray-50 / gray-975 | Sayfa zemini, rule'lu içerik |
| `--nf-surface-sheet` | `#F5F6F7` | `#191C20` | gray-25 / gray-925 | Kart, datagrid, property sheet, ağaç paneli, field zemini |
| `--nf-surface-band` | `#EEF0F2` | `#1F2328` | gray-40 / gray-900 | Sheet başlık ve alt bilgi şeridi, tablo başlığı |
| `--nf-surface-hover` | `#EEF0F2` | `#1F2328` | gray-40 / gray-900 | Satır hover |
| `--nf-surface-selected` | `#E8EDF4` | `#1B2736` | blue-50 / blue-950 | Seçili satır, seçim bandı, düzenlenen property |
| `--nf-line-rule` | `#D3D6DA` | `#2C3137` | gray-125 / gray-850 | Sayfa içeriği ayırıcı, stat strip, sekme çubuğu |
| `--nf-line-rule-strong` | `#B4B8BF` | `#464B53` | gray-200 / gray-750 | Grubu kapatan çizgi, sayfa başlığı glif kutusu |
| `--nf-line-frame` | `#C8CCD2` | `#383D44` | gray-150 / gray-800 | Nesne ve sheet çerçevesi, band alt çizgisi, glif kutusu, tag |
| `--nf-line-frame-hover` | `#9DA2AA` | `#5C616A` | gray-300 / gray-600 | Kart hover çerçevesi, ad altı çizgisi |
| `--nf-line-divider` | `#DDE0E4` | `#2C3137` | gray-100 / gray-850 | Kart içi ayırıcı, meter izi, ağaç bağlantı çizgileri |
| `--nf-line-row` | `#E1E4E8` | `#262A30` | gray-75 / gray-875 | Datagrid satır ve kolon grubu çizgileri |
| `--nf-line-selected` | `#CDD6E2` | `#2F3F53` | blue-100 / blue-900 | Seçili satırın ve seçim bandının çizgisi |
| `--nf-line-control` | `#80858D` | `#6C727A` | gray-400 / gray-500 | Buton, field, checkbox, segmented kenarı |
| `--nf-line-dashed` | `#A9ADB4` | `#4E545C` | gray-250 / gray-700 | Pasif buton, read-only alt çizgisi, eşik çizgisi |
| `--nf-text-primary` | `#15171A` | `#E7E9EC` | gray-950 / gray-60 | Ana metin, değerler, primary buton |
| `--nf-text-secondary` | `#464B53` | `#B4B8BF` | gray-750 / gray-200 | LABEL etiketleri, sekme metni, glifler |
| `--nf-text-tertiary` | `#5C616A` | `#969CA4` | gray-600 / gray-325 | Meta, birimler, saat, sayaç, placeholder |
| `--nf-text-disabled` | `#8A8F97` | `#6C727A` | gray-350 / gray-500 | Pasif kontrol metni |
| `--nf-text-inverse` | `#F5F6F7` | `#191C20` | gray-25 / gray-925 | Dolmuş butonun üzerindeki metin |
| `--nf-accent` | `#36597F` | `#8DB0D8` | blue-700 / blue-400 | Link, aktif sekme, odak çizgisi, quiet buton, saved, pending |
| `--nf-accent-hover` | `#1F3B5C` | `#B8D0EC` | blue-800 / blue-300 | Link ve quiet buton basılı |
| `--nf-status-ok` | `#3D6E45` | `#7DB386` | green-700 / green-400 | Running, healthy, in sync |
| `--nf-status-watch` | `#8A5A12` | `#D8A24C` | amber-700 / amber-400 | Eşik aşıldı, drift |
| `--nf-status-critical` | `#A33A2E` | `#E57A6D` | red-700 / red-400 | Degraded, failed, danger buton |
| `--nf-status-critical-pressed` | `#852D23` | `#F09A8E` | red-800 / red-300 | Danger buton basılı |
| `--nf-fill-pressed` | `#000000` | `#FFFFFF` | black / white | Primary buton basılı |
| `--nf-fill-pressed-quiet` | `#E1E4E8` | `#262A30` | gray-75 / gray-875 | Secondary buton basılı |

**Primitive rampa** (tam liste `naif-tokens.json` içinde):

```text
gray   25 #F5F6F7 · 40 #EEF0F2 · 50 #ECEDEF · 60 #E7E9EC · 75 #E1E4E8 · 100 #DDE0E4 · 125 #D3D6DA
       150 #C8CCD2 · 200 #B4B8BF · 250 #A9ADB4 · 300 #9DA2AA · 325 #969CA4 · 350 #8A8F97 · 400 #80858D
       500 #6C727A · 600 #5C616A · 700 #4E545C · 750 #464B53 · 800 #383D44 · 850 #2C3137 · 875 #262A30
       900 #1F2328 · 925 #191C20 · 950 #15171A · 975 #111316
blue   50 #E8EDF4 · 100 #CDD6E2 · 300 #B8D0EC · 400 #8DB0D8 · 700 #36597F · 800 #1F3B5C · 900 #2F3F53 · 950 #1B2736
green  400 #7DB386 · 700 #3D6E45
amber  400 #D8A24C · 700 #8A5A12
red    300 #F09A8E · 400 #E57A6D · 700 #A33A2E · 800 #852D23
```

## 5. Tipografi, aralık, ölçü ve hareket

Arayüz yazısı **Inter** (4.x, değişken), kimlik yazısı **IBM Plex Mono**'dur. Inter ekranda küçük boyut için tasarlandı; yüksek x-yüksekliği 12–13 px'te bile okunur ve veri yoğun ekranlara en uygun seçimdir. Plex Mono UIStruct'ta zaten vardır ve host adı, ID ve yollarda harfleri açıkça ayırır.

Kök stilde `font-feature-settings: "tnum", "ss02"` açıktır (zorunlu). `tnum` rakamları eşit genişlikte dizer ve kolonları hizalar; `ss02` (disambiguation) büyük I'ya serif, küçük l'ye kuyruk ekler ve sıfırı O'dan ayırır. Bu, "HV-DC1-N01" ile "HV-DCl-NO1" karışıklığını ortadan kaldırır.

| Token | Boyut / ağırlık | Harf aralığı | Kullanım |
| --- | --- | --- | --- |
| `--nf-type-title` | 26 / 600, lh 1.15 | −0.015em | Sayfa başlığı (nesne adı) |
| `--nf-type-kpi` | 40 / 500, lh 1.1 | −0.03em | Filo düzeyi büyük değer |
| `--nf-type-value` | 22 / 600 | −0.01em | Stat strip değeri |
| `--nf-type-section` | 20 / 600 | −0.01em | Bölüm başlığı |
| `--nf-type-value-s` | 18 / 600 | 0 | Kart ölçüleri |
| `--nf-type-heading` | 16 / 600 | 0 | Alt bölüm başlığı |
| `--nf-type-name` | 15 / 600 | 0 | Karttaki nesne adı |
| `--nf-type-body` | 14 / 400, lh 1.45 | 0 | Gövde, hücre metni |
| `--nf-type-control` | 13 / 500 | 0 | Buton (13 / 500), ağaç satırı (13 / 400); sekme ve field metni 14 |
| `--nf-type-meta` | 12.5 / 400 | 0 | Meta, alt satır, footer |
| `--nf-type-label` | 10.5 / 600, uppercase | +0.1em | LABEL: etiket, kolon başlığı, tür etiketi |
| `--nf-type-mono` | 12.5 / 400 (IBM Plex Mono) | 0 | Host adı, ID, yol, saat, sayaç |

**Birim yazımı (zorunlu):** değer ve birim ayrı span'dir; birim `--nf-text-tertiary` ve 400 ağırlıktır (`147 GB`). Sayı kolonları sağa yaslıdır.

**Boyut alt sınırı (zorunlu):** 10.5 px yalnızca LABEL içindir; diğer her metin en az 12 px. Taslaklardaki 9.5, 11.5 ve 13.5 ara değerleri kaldırıldı (sırasıyla 10.5, 12 ve 14'e taşındı); ölçek on iki adımda kaldı.

**Yazı dosyaları (zorunlu):** Inter (resmi 4.x sürümü) ve IBM Plex Mono woff2 olarak UIStruct'ın asset'lerine gömülür (`font-display: swap`). Ürün Google Fonts'a ya da başka bir CDN'e çağrı yapmaz; kapalı ağ, CSP ve denetim gereksinimi. Referans sayfa CDN kullanır, ürün kullanmaz.

**Aralık skalası (px):** 2 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 20 · 24 · 28 · 32 · 36 · 40 · 48 · 56 · 64. Token adı değerin kendisidir: `--nf-space-16`.

| Ölçü token'ı | Değer | Not |
| --- | --- | --- |
| `--nf-size-control-s / m / l` | 28 / 32 / 40 px | Buton, field, select yüksekliği |
| `--nf-size-glyph-tile` | 28 px (sayfa başlığında 48) | Nesne türü kutusu, içinde 15 px ikon (başlıkta 24) |
| `--nf-size-icon` | 14–16 px; stroke: glif 1.1, arayüz ikonu 1.3, chevron 1.5 | Yalnızca çizgi ikon; dolu ikon yok |
| `--nf-size-dot` | 6 px | Durum noktası |
| `--nf-size-meter` | 2 px iz, 1 × 10 px eşik çentiği | Meter |
| `--nf-size-tree-row` / `--nf-size-tree-indent` | 30 px / 16 px | Ağaç satırı ve girinti |
| `--nf-size-object-gap` | 16 px | Kartlar arası boşluk |
| `--nf-radius` | 0 | Yalnızca dot ve radio daire |

**Hareket:** yalnızca üç hareket vardır: ağaç çevirme oku (`transform 140ms ease`), 2 px belirsiz yükleme çizgisi (1.2 s doğrusal, §19; butonda aynı ritimle dolan su, K-84) ve butonun hover tonu (`--nf-motion-hover`, 320 ms; §7, karar K-7). Üçü de `prefers-reduced-motion: reduce` altında durur. Diğer hover ve seçim geçişleri anlıktır; katmanlar açılırken kaymaz ve solmaz.

## 6. Yüzey ve çizgi matrisi

Bir içeriğin hangi yüzeye ve hangi çizgiye oturacağını içeriğin sahibi belirler: sayfanın kendi bilgisi açık kalır, başka bir nesne ya da veri listesi sheet üzerine çıkar.

| İçerik | Yüzey | Dış kenar | İç çizgi | Başlık |
| --- | --- | --- | --- | --- |
| Sayfanın kendi özeti: stat strip, advisory, sekme çubuğu | ground | `rule`, üst ve alt, tam genişlik | `rule`, hücreler arası | Yok |
| Başka bir nesne: kart | sheet | `frame`, dört taraf | `divider`, kenardan 18 px içeride | Kimlik satırı |
| Veri listesi: datagrid, ledger, aktivite | sheet | `frame` | `row`, kenardan kenara; kolon grubu sınırı dikey `row` | `band` başlık + `band` footer |
| Property listesi | sheet | `frame` | `row` | `band` grup adı |
| Navigasyon: ağaç paneli | sheet | `frame` | `divider` bağlantı çizgileri | `band` + filtre |
| Kontrol: buton, field, checkbox | şeffaf ya da sheet | `control` | — | — |

**Görünürlük sırası (en belirginden en siliğe):** control → frame-hover → rule-strong → frame → rule → divider → row. Bir iç çizgi hiçbir zaman içinde durduğu kabın kenarından belirgin olamaz (zorunlu).

**Uygulama kalıpları**

- *Ortak çizgili şerit* (yalnızca sayfa düzeyi): `display: grid; gap: 1px; background: var(--nf-line-rule)` ve hücre zemini `--nf-surface-ground`. Kolon sayısı öğe sayısını tam bölmelidir; boş hücre gri leke bırakır (6 öğe → 6 / 3 / 2 kolon).
- *Inset divider:* `margin: 0 18px; border-top: 1px solid var(--nf-line-divider)`.
- *İç dikey ayırıcı:* ikinci ve sonraki hücrelerde `border-left: 1px solid var(--nf-line-divider); padding-left: 14px`.
- *Sekme alt çizgisi:* çubuğun kendi çizgisi `box-shadow: inset 0 -1px 0 var(--nf-line-rule)` ile çizilir; böylece aktif sekmenin 2 px alt çizgisi onun üzerine biner ve `overflow-x: auto` ile kırpılmaz.
- *Nesneler arası:* ortak kenar yasak; `gap: var(--nf-size-object-gap)`.

## 7. Button

Butonlar çizilmez, hissedilir (karar K-7). Dinlenirken buton kenarsız bir plakadır: zeminden bir ton ayrı (`fill-plate`). Primary ağırlıkla değil tonla ayrılır: aynı plaka, accent'in soluk bir tonunda (`fill-accent-plate`), yazı `accent` ve 600 ağırlıkta; kalabalık bir ekranda öbürlerini bastırmaz, yalnızca yolu gösterir. Hover'da buton kendini bir hareketle söyler: daha koyu bir ton plakanın bütününde belirir, imleç gidince söner (`opacity`, `--nf-motion-hover`; karar K-30); basılıyken ton bir kademe daha koyulaşır, anında. Butonda çizgi, kenar ve çerçeve yoktur; etiket yerinden oynamaz. Busy'de ilerleme de bir tondur: plaka yandan bakılan bir bardak gibi alttan dolar (K-84). Dört varyant, üç boyut ve altı durum vardır.

**Ortak ölçüler:** `box-sizing: border-box`, kenar yok (forced colors altında 1 px `ButtonText`), `border-radius: 0`, `gap: 8px`, `font: 500 13px`, `white-space: nowrap`, ikon 14 px.

| Boyut | Yükseklik | Yatay iç boşluk | Yazı |
| --- | --- | --- | --- |
| S | 28 px | 10 px | 12.5 |
| M (varsayılan) | 32 px | 14 px | 13 |
| L | 40 px | 18 px | 14 |
| Icon (kare) | boyutun yüksekliği kadar geniş | 0 | — |

| Varyant | Rest | Hover | Pressed | Disabled |
| --- | --- | --- | --- | --- |
| primary | zemin `fill-accent-plate`, metin `accent` 600 | `fill-accent-plate-hover` tonu belirir | `fill-accent-plate-pressed`, metin `accent-hover` | plaka `fill-plate`, metin `text-disabled` |
| secondary | zemin `fill-plate`, metin `text-primary` | `fill-plate-hover` tonu belirir | `fill-plate-pressed` | aynı |
| quiet | plaka yok, metin `accent`, yatay iç boşluk 6 px | `fill-plate` tonu belirir | `fill-plate-hover`, metin `accent-hover` | metin `text-disabled` |
| danger | zemin `fill-plate`, metin `status-critical` | `fill-critical-quiet` tonu belirir | `fill-critical-pressed`, metin `status-critical-pressed` | aynı |
| ghost icon | plaka yok, ikon `text-secondary` | `fill-plate` tonu belirir, ikon `text-primary` | `fill-plate-hover` | — |

**Focus (tüm varyantlar, karar K-10):** çizgi değil gölge. `:focus-visible { box-shadow: var(--nf-focus-halo); outline: 1px solid transparent; }` — plakanın çevresinde soluk accent tonunda yumuşak bir hâle (`0 0 8px 2px fill-accent-plate-pressed`). `prefers-contrast: more` altında hâle accent'in kendisine döner (kenarı ≥3:1); forced colors altında şeffaf outline sistem rengiyle çizilir. Fare tıklamasında görünmez.

**Busy (K-84):** etiket fiile döner ("Adding…", "Rescanning…"), plaka yandan bakılan bir bardak gibi dolar: butonun hover tonu (`--naif-button-wash`) alttan yükselir, suyun yüzeyi basış tonunda (`--naif-button-press`) 2 px `inset` çizgidir; etiket yerinden oynamaz. Yüzde biliniyorsa suyun yüksekliği = yüzde. Bilinmiyorsa su `--nf-motion-loading` ritminde (1.2 s) ağzına kadar dolar (döngünün %75'i, doğrusal), bir an dolu durur, söner ve yeniden dolar. Reduced motion'da bardak dolu ve kıpırtısız durur; ağzındaki çizgi onu hover'dan ayırır. Zorlanmış renklerde yalnız yüzey `Highlight` çizgidir. `aria-busy="true"`, tıklama yok sayılır.

**Bileşikler**

- *Split:* primary + kare chevron, aralarında 1 px zemin. Chevron'un `aria-label`'ı zorunlu.
- *Joined group:* ardışık plakalar 1 px zemin aralığıyla yan yana durur.
- *Yön oklu:* "Open cluster →" gibi; ok 13 px, etiketten sonra.

| Prop | Tip | Varsayılan | Not |
| --- | --- | --- | --- |
| `variant` | `primary \| secondary \| quiet \| danger \| ghost` | `secondary` | Ekranda en fazla bir primary |
| `size` | `s \| m \| l` | `m` |  |
| `icon` / `iconPosition` | ikon adı / `start \| end` | — / `start` |  |
| `iconOnly` | boolean | false | `aria-label` zorunlu olur |
| `busy` | boolean \| number (0–100) | false | number = belirli ilerleme |
| `disabled` | boolean | false | Native `disabled` |
| `href` | string | — | Verilirse `<a>` olarak render edilir |

**Erişilebilirlik:** native `<button>` (ya da `href` varsa `<a>`); `role` ile div kullanılmaz. 32 px masaüstü içindir; dokunmatik yoğunlukta L (40 px) kullanılır.

**Yetki ve onay (zorunlu):** yetkisiz eylem pasif + tooltip ile gösterilir (§9). Danger varyantı ve üretimi etkileyen eylemler (Shut down, Remediate, çoklu Live migrate) onay penceresi açar. Onay butonu eylemin adını taşır ("Shut down 2 VMs"); "OK" ya da "Yes" kullanılmaz.

## 8. Form kontrolleri

Kontroller hissedilir, çizilmez (karar K-8, 1 Aralık 2026 revizyonu): kenar, çerçeve ve keskin çizgi yoktur; bir kontrol zeminden bir ton ayrı bir plakadır ya da plaka üzerinde bir işarettir. Hover tonu koyulaştırır; etkileşimin yeri (odaktaki alan, seçili parça) soluk accent plakadır; hata soluk critical plakadır. Klavye odağı checkbox, radio, switch ve segmented'da butondaki gibi soluk bir accent hâlesiyle (K-10), metin alanında plaka tonuyla gösterilir. Forced colors altında her kontrol 1 px sistem rengi kenar alır.

| Kontrol | Ölçü | Rest | Durumlar |
| --- | --- | --- | --- |
| Text field | 32 px yüksek, iç boşluk 0 10 px, yazı 14 | Plaka `fill-plate`, kenar yok; etiket üstte LABEL stilinde, 6 px aralık; birim soneki `text-tertiary` 12.5 | Hover: `fill-plate-hover`. Focus: plaka `fill-accent-plate-hover`, çizgi yok. Error: plaka `fill-critical-quiet`, altında 6 px aralıkla 12 px mesaj `status-critical`. Placeholder `text-tertiary` |
| Search field | Text field + soldan 14 px büyüteç, 8 px aralık | — | `Esc` temizler |
| Read-only değer | 6 px dikey iç boşluk | Plaka ve çizgi yok; ID'ler mono 13 | Seçilebilir metin, kopyala ikonu isteğe bağlı |
| Select | Text field ölçüsü + sağda 12 px chevron | Text field gibi | Açılır panel §17'de |
| Checkbox | 16 × 16 kutu, etiketiyle tek tıklanabilir satır | Kutu plakası `fill-plate-pressed`, kenar yok | Checked: 1.5 px onay işareti `text-primary`. Indeterminate: 8 × 1.5 px çubuk. Satır hover'da `fill-plate`. Disabled: işaret ve etiket `text-disabled`. Dolu iç kare kullanılmaz |
| Radio | 16 × 16 daire plaka | Checkbox gibi | Checked: içte 6 px `text-primary` nokta |
| Switch | 30 × 16 iz, 10 × 10 kare düğme | Off: iz `fill-plate-pressed`, düğme `text-tertiary` solda 3 px | On: iz `fill-accent-plate-hover`, düğme `accent` sağda; düğme anında yer değiştirir |
| Segmented | 30 px yüksek, iç boşluk 0 12 px, yazı 12.5; glif 14 px, sözle arası 6 px; yalnız glifte 30 × 30 (K-32); `round` ile 30 px daire, 4 px ara, dururken zeminsiz (K-33) | Bölümler 1 px zemin aralığıyla yan yana plakalar (`fill-plate`), metin `text-secondary`; sayaç mono 12; glif sözün mürekkebinde | Seçili: `fill-accent-plate` + metin `accent` 500 |
| Tag | Mono 12, iç boşluk 2 8 px | Plaka `fill-plate`, kenar yok | Kaldırılabilir: sağda 16 px × butonu. Ekle: plaka yok, metin `text-tertiary`; hover'da plaka |

**Erişilebilirlik:** her field gerçek `<label>` taşır (görünmez olabilir). Switch `role="switch"` + `aria-checked`. Segmented iki seçenekten fazlasında `role="radiogroup"`, filtre gibi davranıyorsa `aria-pressed`. Checkbox ve radio native input'tur; görsel onay işareti bileşen şablonundaki SVG ile çizilir (CSP'de data: URI gerekmez); input `appearance: none` ile çizilir, klavye davranışı korunur.

## 9. Durum, veri gösterimi ve meter

Durum her zaman nokta + metin olarak gösterilir; yalnızca renk ile anlatılmaz. Normal durumda metin nötr kalır, eşik aşılınca metin de renklenir ve 500 ağırlığı alır.

| Durum | İşaret | Metin rengi | Örnek |
| --- | --- | --- | --- |
| ok | Dolu 6 px nokta, `status-ok` | `text-primary` | Running, Online, Healthy, In sync |
| info / saved / pending | Dolu nokta, `accent` | `text-primary` (pending'de `accent` 500) | Saved, Pending apply |
| off | Halka: `box-shadow: inset 0 0 0 1.25px text-tertiary` | `text-tertiary` | Off |
| watch | Dolu nokta, `status-watch` | `status-watch` 500 | Watch, Drift, CPU 71% |
| critical | Dolu nokta, `status-critical` | `status-critical` 500 | Degraded, Failed, Unreachable |
| içeride sorun (ağaç) | Halka, en kötü alt durumun rengi | — | Kapalı dalın içinde watch/critical var |
| unknown / eski veri | Kesik halka: 1px dashed text-tertiary | text-tertiary | Unknown · as of 11:46 |

**Kural:** dolu nokta = bu nesnenin kendisi; halka = kapalı olan (off) ya da içinde sorun olan (rollup). Nokta `vertical-align: 1px`, metinden 7 px önce.

**Meter** bir değerin eşiğe uzaklığını gösterir; çentik eşiktir, renk ancak eşik geçilince gelir.

- İz: 2 px, sheet üzerinde `line-divider`, ground üzerinde `line-rule`.
- Dolgu: 2 px, normalde `text-primary` (datagrid'de `text-secondary`), eşik aşılınca `status-watch`. En az 2 px genişlik (0.4% gibi değerler görünmez olmasın).
- Eşik çentiği: 1 × 10 px, `text-tertiary`, `top: -4px`, eşik yüzdesine konumlanır. Datagrid'de 1 × 8 px, `::after` ile.
- Etiket satırı: ad `text-tertiary` solda, değer 600 sağda, 7–8 px aralık. Datagrid'de 48 px çubuk + 10 px aralık + sağa yaslı değer (`min-width: 32px`).
- Sparkline: 240 × 40 viewBox, `preserveAspectRatio="none"`, çizgi 1.25 `vector-effect: non-scaling-stroke`, eşik kesik çizgi (`2 3`) `line-dashed`, olay işareti dikey 1 px `status-critical`.

| Prop | Tip | Not |
| --- | --- | --- |
| `value` | number (0–100) |  |
| `threshold` | number | Çentik konumu ve renk eşiği |
| `label` / `showValue` | string / boolean |  |
| `surface` | `ground \| sheet` | İz tonunu seçer |

Eşikler politika verisidir: API'den gelir, arayüzde sabit yazılmaz ve token değildir: örneklerde CPU ve bellek için %70, CSV için %80 kullanıldı.

**Nesne durumlarının eşlemesi (Hyper-V / WSFC → Naif)**

| Nesne | Kaynak durum | Naif durumu | Görünen metin |
| --- | --- | --- | --- |
| VM | Running | ok | Running |
| VM | Off | off | Off |
| VM | Saved | info | Saved |
| VM | Paused | watch | Paused |
| VM | Starting, Stopping, Saving, Resuming, Migrating | info + busy çizgisi | Fiil + ilerleme: Migrating · 64% |
| VM | Running-Critical, Off-Critical (depolama erişimi yok) | critical | Running · storage lost |
| Host (node) | Up | ok | Up |
| Host | Paused (drain, bakım) | info | Paused · drained |
| Host | Joining | info + busy | Joining |
| Host | Down, erişilemiyor | critical | Down / Unreachable |
| CSV | Online | ok | Online |
| CSV | Online, redirected access (file system ya da block redirected) | watch | Redirected I/O |
| CSV | Offline, Failed | critical | Offline |
| Cluster | Tüm node'lar Up, kaynaklar online | ok | Healthy |
| Cluster | Bir guardrail aşıldı | watch | Watch |
| Cluster | Node kaybı, N+1 kapasitesi yok | critical | Degraded |
| Her nesne | Son gözlem > 3 × poll aralığı ya da veri yok | unknown | Unknown · as of 11:46 |

**Eski veri kuralı (zorunlu):** eski ya da bilinmeyen veri hiçbir zaman yeşil gösterilmez. Nokta kesik halkaya döner; stat strip, kart ve satırda değerin yanına "as of 11:46" düşülür.

**Veri gösterimi kuralları (zorunlu)**

- Kapasite 1024 tabanında hesaplanır ve Windows / Failover Cluster Manager ile aynı biçimde GB / TB etiketlenir; tooltip'te bayt cinsinden tam değer görünür.
- Sayılar `Intl.NumberFormat` ile arayüz dilinin yerel ayarına göre biçimlenir. Yüzdeler en fazla bir ondalık (74%, 2.4%; K-21); kapasite Windows gibi üç haneyle yazılır: 100 ve üzerinde tam sayı (147 GB), 10–100 arası bir ondalık (41.0 GB), 10'un altında iki ondalık (5.86 TB) (K-18).
- Zaman kullanıcının saat diliminde HH:mm, ledger'da HH:mm:ss gösterilir; hover'da ISO 8601 ve UTC karşılığı çıkar. Göreli ifade ("since 14:20") her zaman mutlak saatle birlikte yazılır.
- Canlı güncellemede değerler yerinde değişir. Kullanıcı bir satırla etkileşimdeyken sıralama yeniden uygulanmaz; seçim kimlik (id) üzerinden korunur.
- Yetkisi olmayan eylem gizlenmez: pasif gösterilir ve nedeni tooltip'te yazar ("Requires Compute Operator role"). Kullanıcı neyi neden yapamadığını görür; denetim konuşmaları kolaylaşır.
- Kimlik değerleri (host adı, ID, yol) her yerde seçilebilir metindir; ağaç satırları dahil `user-select: none` kullanılmaz.

## 10. Sayfa kabuğu

Nesne sayfası yukarıdan aşağıya beş parçadan oluşur ve hepsi ground üzerinde, açık çizgilerle durur: breadcrumb, nesne başlığı, sekmeler, stat strip, advisory. İçerik genişliği en fazla 1360 px, yan boşluk `clamp(16px, 3vw, 40px)`.

| Parça | Ölçü ve stil | Not |
| --- | --- | --- |
| Breadcrumb | 12.5 `text-tertiary`, ayırıcı `/`, aralık 8, alt boşluk 18 | `<nav aria-label="Breadcrumb">`, linkler alt çizgisiz |
| Nesne başlığı | Glif kutusu 48 × 48 (kenar `line-rule-strong`, ikon 24, stroke 1); 16 aralık; LABEL "VOLUME GROUP · DC2"; h1 26/600 | Sağda eylemler: secondary, primary, ghost "more" (8 aralık). Dar ekranda alta sarar |
| Sekmeler | 14 px, iç boşluk 11 22 10; pasif `text-secondary`, aktif `accent` 500 + 2 px alt çizgi `accent` | Çubuk çizgisi inset box-shadow (§6). Sayaç mono 12, 8 px sol boşluk; normalde `text-tertiary`, sorunluysa durum rengi. `aria-current="page"` |
| Stat strip | 6 kolon (≤ 1080 px: 3, ≤ 620 px: 2), ortak çizgi tekniği, üst-alt `line-rule` | Hücre: iç boşluk 16 22 18 (ilk hücrede sol 0), LABEL / değer 22/600 / alt satır 12.5 `text-tertiary`, aralık 3 |
| Advisory | Alt `line-rule`, dikey iç boşluk 8, ikon 16 | Üçgen uyarı ikonu + LABEL "ADVISORY" `status-watch` + cümle + sağda quiet eylem. `role="note"` |

**Stat strip hücresi metin kuralları:** değer bir sayı ya da kısa durumdur ("4 of 4 ready"); alt satır bağlamı verir ("18.9 TB until the 80% limit"). Değer yalnızca durum normal dışıysa ya da özellikle olumluysa renklenir.

**Sekme API'si:** `tabs: { id, label, count?, countTone?: 'neutral' | 'watch' | 'critical' }[]`, `activeId`. Klavye: sekme çubuğu linklerden oluşuyorsa Tab ile gezilir; `role="tablist"` kullanılırsa ← → ile.

## 11. Object card

Object card başka bir nesneyi temsil eder ve her zaman aynı dört bölgeyle, yukarıdan aşağıya okunur: kimlik, ölçüler, bağlam, eylemler. Kartların birbirine karışmaması bu sabit düzene, dört taraflı çerçeveye ve aradaki 16 px boşluğa bağlıdır.

| Bölge | İçerik | Ölçü |
| --- | --- | --- |
| Kimlik | Glif kutusu 28 × 28 (kenar `line-frame`, ikon 15); LABEL "TÜR · BAĞLAM"; ad 15/600 (host adı mono 15/500); sağda durum | iç boşluk 16 18 14, aralık 12 |
| Ayırıcı | `line-divider` | `margin: 0 18px` |
| Ölçüler | 3 kolon; LABEL `text-tertiary` + değer 18/600, birim 12 `text-tertiary`; 2. ve 3. kolonda iç dikey ayırıcı | iç boşluk 12 18, kolon sol boşluğu 14 |
| Ayırıcı | `line-divider` | `margin: 0 18px` |
| Bağlam | Türe göre: sparkline (cluster), iki meter (host), ilişki listesi (VM: host, storage, guest), meter + yol (CSV) ya da tek cümlelik uyarı | iç boşluk 14 18 0; `flex: 1` (yan yana kartlarda eylemler aynı hizada kalır) |
| Eylemler | Bir secondary + bir quiet buton | iç boşluk 16 18, aralık 8 |

**Durumlar (zorunlu: içerik oynamaz)**

| Durum | Görünüm |
| --- | --- |
| Rest | `border: 1px solid var(--nf-line-frame)` |
| Hover | kenar `line-frame-hover`; nesne adının altı çizili (`text-underline-offset: 4px`, renk `line-frame-hover`) |
| Selected | kenar `text-primary` + `outline: 1px solid text-primary; outline-offset: 3px` (çift çizgi); glif kutusu kenarı ve LABEL `text-primary` |
| Focus-visible | `box-shadow: var(--nf-focus-halo)` (K-14; ilk hâli 3 px dışarıda 1 px accent outline'dı) |
| Sorunlu nesne | Çerçeve değişmez; durum, kimlik satırındaki nokta + metin ve ilgili ölçünün rengiyle söylenir |

**Kompakt varyant:** tek satır. Glif kutusu, ad + ikinci satır (durum noktası + "8 hosts · 214 VMs"), sağda iki küçük ölçü (LABEL 10.5 + değer 14/600, arasında iç ayırıcı). İç boşluk 14 16, aralık 14. Izgarada `repeat(3, minmax(0, 1fr))`, gap 16.

**Etkileşim:** kartta iç buton yoksa tüm kart `<a>` olur. Eylem butonu varsa kart `<article>`, ad ise ayrı bir link olur (iç içe etkileşimli öğe yasak).

| Input | Tip | Not |
| --- | --- | --- |
| `kind` | `cluster \| host \| vm \| csv \| vg \| datacenter \| vswitch` | Glifi ve varsayılan LABEL'ı belirler |
| `name` / `context` | string | LABEL = `KIND · context` |
| `status` / `statusText` | `ok \| info \| off \| watch \| critical` / string |  |
| `href` | string | Verilirse ad link olur; iç eylem yoksa tüm kart |
| `selected` | boolean | Çift çizgi |
| `variant` | `default \| compact` |  |
| İçerik yuvaları | measures, context, actions | UIStruct'ın content projection kalıbıyla |

## 12. Datagrid

Datagrid zeminden bir sheet olarak ayrılır: `surface-sheet` zemin, `line-frame` çerçeve; başlık ve footer `surface-band` şeritlerinde, satır çizgileri en silik ton olan `line-row` ile kenardan kenara koşar. Yukarıdan aşağı beş katman vardır.

| Katman | Stil | İçerik |
| --- | --- | --- |
| 1. Toolbar | iç boşluk 12 16, alt `line-row`, `flex-wrap` | Filtre segmented'ı (sayaçlı: All 214 · Running 189 · Stopped 25 · Drift 9; sorunlu filtre durum renginde), seçimin eylemleri; sonda sessiz search field (260 px, K-83: plakasız, hover'da plaka, süzerken plaka ve içinde "1 / 214") ve ghost ikonlar (kolonlar, yoğunluk) |
| 2. Seçim — K-82: ayrı bir bant yok | eylemler toolbar'da bir grup, hep görünür; seçim yokken `aria-disabled` + gerekçe | Toolbar'da secondary eylemler, danger eylem, "Select all 214", quiet "Clear selection"; footer'da sayfa bilgisinin ardında "**2** selected" (sayı mono 600) |
| 3. Başlık | zemin `surface-band`, alt `line-frame`; `th` iç boşluk 9 14, LABEL stili | İsteğe bağlı kolon grubu satırı (grup adları `text-primary`, alt boşluk 0). Sıralanan kolon adı `text-primary` + ↑/↓ |
| 4. Gövde | `td` iç boşluk 11 14 (comfortable) ya da 8 14 + 13 px (compact); satır altı `line-row`; son satırda çizgi yok | İlk kolon sol 16, checkbox kolonu 14 px; iki satırlı hücre: ad 500 + alt satır 12 `text-tertiary` |
| 5. Footer | zemin `surface-band`, üst `line-frame`, iç boşluk 8 12 8 16, 12.5 `text-tertiary` | "1–8 of 214" (aralık `text-primary`), sağda 28 px ghost önceki/sonraki + "1 / 27" mono |

**Satır durumları**

- Hover: zemin `surface-hover`.
- Selected: zemin `surface-selected`, alt çizgi ve grup çizgileri `line-selected`, checkbox işaretli.
- Kapalı VM: durum halkası + metin `text-tertiary`; boş değerler `—` `text-tertiary`.
- Eşik aşımı: yalnızca ilgili hücre `status-watch` 500, meter dolgusu aynı renk.
- Satır eylemi: son kolonda 28 px ghost "⋯"; `aria-label="Actions for <ad>"`.

**Kolon kuralları:** sayılar sağa yaslı ve tabular; birim ayrı span. Kolon grubunun ilk kolonunda `border-left: 1px solid var(--nf-line-row)` (başlıkta ve gövdede). Host, ID, yol mono 12.5.

**Ledger varyantı** (Activity history): compact satırlar, `vertical-align: top`. Gün grup satırı: LABEL `text-primary` + tarih 12.5 `text-tertiary`, iç boşluk 14 16 6. Başarısız işlemde olay hücresine ikinci satır olarak 12 px `status-critical` açıklama; süren işlemde 56 px `accent` meter + "Running · 64%".

**Yoğunluk:** comfortable ve compact, UIStruct'ın mevcut density mekanizmasına bağlanır (yeni bir mekanizma yazılmaz).

**Büyük veri (zorunlu):** 500 satıra kadar sıralama, filtre ve sayfalama istemcide yapılır; üzerinde sunucu tarafına geçilir ve grid tek bir `(query)` çıktısı verir (`{ sort, filter, page, pageSize }`).

**Sabit başlık:** sarmalayıcı `overflow-x: auto` olduğu için `thead` sayfa kaydırmasında yapışkan kalamaz. Bu yüzden 20 satırı aşan grid sheet içinde sabit yükseklik (`max-height`) ve kendi kaydırmasını alır; `th` o kaydırmada `position: sticky; top: 0` olur ve zemini `surface-band`'dir.

**Yükleniyor:** bandın altında 2 px belirsiz ilerleme çizgisi kayar (buton busy'siyle aynı ritim, K-84). Satırlar son veriyi göstermeye devam eder; iskelet (skeleton) ve tam ekran spinner kullanılmaz. İlk yüklemede satır alanı boş kalır ve yalnızca çizgi görünür.

**Yapı ve erişilebilirlik (zorunlu):** gerçek `<table>`; `th scope="col"` / `"colgroup"`; sıralı kolonda `aria-sort`; her checkbox `aria-label="Select <ad>"`; tablo sheet içinde `overflow-x: auto` sarmalayıcıda, tablonun kendi `min-width` değeri var.

| Input / Output | Tip | Not |
| --- | --- | --- |
| `columns` | `{ key, label, group?, align?, mono?, width?, sortable? }[]` | `group` ardışık kolonları grup satırında birleştirir |
| `rows` / `trackBy` | `T[]` / fonksiyon |  |
| `selectable` / `selection` | boolean / `Set<id>` | `(selectionChange)` |
| `bulkActions` | `{ id, label, tone?: 'default' \| 'danger', when?(rows) }[]` | Toolbar'da hep görünür; seçimle ve `when` ile açılır (K-82) |
| `density` | `comfortable \| compact` | UIStruct density |
| `sort` / `(sortChange)` | `{ key, dir }` |  |
| `page` / `pageSize` / `total` | number | `(pageChange)` |
| `filters` | `{ id, label, count, tone? }[]` | Toolbar segmented'ı |
| Şablonlar | hücre, boş durum, satır eylemi | Angular `ng-template` |

## 13. Property sheet ve state karşılaştırma

Yapılandırma bilgisi gruplar halinde property sheet'lerde, üç katmanlı durum modeli (desired / configured / observed) ise bir datagrid varyantında gösterilir.

**Property sheet**

- Sheet + band başlık: grup adı LABEL `text-primary` (`<h3>`), sağda quiet "Edit" (28 px).
- Satır: `display: grid; grid-template-columns: 190px minmax(0, 1fr); gap: 16px; min-height: 44px; padding: 0 16px`, alt `line-row`, son satırda çizgi yok. ≤ 900 px'te ilk kolon 130 px.
- `<dl>`: `dt` `text-tertiary`, `dd` `text-primary`. ID'ler mono 13 + sağda 28 px ghost kopyala ikonu. Bağlı nesne adı link (500, alt çizgisiz).
- Sorunlu değer: `status-watch` 600 + sağda 28 px secondary eylem ("Assign").
- Yerinde düzenleme: satır zemini `surface-selected`, alt çizgi `line-selected`; field odak durumunda (96 px, birim soneki), yanında primary "Save", quiet "Cancel" ve `text-tertiary` yardımcı metin ("spread now 2.0"). Aynı anda tek satır düzenlenir; band'da "1 field editing" yazar.
- Sheet'ler iki kolonlu ızgarada, aralık 24; ≤ 900 px'te tek kolon.

**State karşılaştırma** (datagrid varyantı)

| Kolon | Kural |
| --- | --- |
| Property | 500; teknik ad varsa alt satırda mono 12 `text-tertiary` (`BlockCacheSize`) |
| Desired · Configured · Observed | Üçü bir kolon grubudur; her birinin solunda `line-row` dikey çizgi |
| Status | Nokta + metin: In sync (ok, metin `text-tertiary`), Pending apply (`accent` 500), Drift · since 09:05 (`status-watch` 500) |
| Action | 28 px secondary: Apply / Remediate; sağa yaslı |

| Karşılaştırma | Durum | Vurgulanan hücre |
| --- | --- | --- |
| desired = configured = observed | In sync | Yok |
| desired ≠ configured | Pending apply | Configured: "not applied" `accent` 500 |
| configured ≠ observed | Drift | Observed: değer `status-watch` 600 |

Toolbar özeti: "**1 drift** · **1 pending** · 4 in sync · reconciled 11:40" (sayılar durum renginde 600) + secondary "History" + primary "Reconcile now". Footer bandında üç terimin tek satırlık açıklaması durur.

## 14. Tree / navigator

Ağaç menü bir sheet panelidir; derinliği büyük girintilerle değil, `line-divider` tonunda 1 px bağlantı çizgileriyle (├ └) gösterir. Referans uygulama `naif-reference.html` içindeki "Ağaç menü" sekmesidir ve 1.284 VM ile çalışır.

**Panel:** sheet + `line-frame`; band başlık (LABEL görünüm adı + ghost ikonlar: seçiliyi göster, tümünü kapat); filtre field'ı (`margin: 10px 12px`); kayan ağaç alanı (üst `line-row`, `overscroll-behavior: contain`); footer band ("6 clusters · 46 hosts" + mono "1,284 VMs").

**Satır anatomisi** (soldan sağa): 30 px yükseklik, iç boşluk 0 12 0 10, yazı 13.

| Parça | Ölçü | Kural |
| --- | --- | --- |
| Girinti kolonları | her seviye 16 px, satır boyunca uzanır | Dikey çizgi kolonun 7. pikselinde |
| Çevirme oku | 16 px alan, 12 px chevron, stroke 1.5, `text-tertiary` | Açıkken 90°, 140 ms; yaprakta boş alan |
| Glif | 16 px, sol 4 sağ 8 boşluk, `text-secondary` | Kartlarla aynı tür glifleri |
| Ad | esnek, taşarsa üç nokta | Host adı mono 12.5; kapalı VM `text-tertiary` |
| Sinyal | sağda, sol boşluk 10, öğeler arası 8 | Durum noktası / halka / sayaç |
| Grup düğümü | glif yok, ad LABEL stili, sol 6 | Nodes / Storage / Networks: nesne değil, etiket |

**Bağlantı çizgileri (zorunlu algoritma):** derinliği `d` olan satır `d` adet kolon çizer. `guides[k]`, yol üzerindeki `k` derinlikli atanın kardeşi olup olmadığını tutar.

```ts
// d = 0 olan kök satırlarda bağlantı yok
for (let k = 0; k < d - 1; k++)
  col(k, guides[k + 1] ? 'vertical' : 'empty');   // │ ya da boş
if (d > 0)
  col(d - 1, isLast ? 'elbow' : 'tee', { leaf: !hasChildren });
// tee: üstten alta dikey + ortadan 9 px yatay   (├)
// elbow: üstten ortaya dikey + ortadan 9 px yatay (└)
// leaf: yatay çizgi 24 px, boş ok alanını geçip glife yaklaşır
```

**Sinyal kuralları:** kendi durumu varsa dolu nokta. Yoksa ve dal kapalıysa, alt ağaçtaki en kötü durum (critical > watch) halka olarak gösterilir. Sayaç (mono 12 `text-tertiary`) yalnızca dal kapalıyken görünür. Ekran okuyucu için durum görünmez metinle eklenir (", Degraded", ", issue inside").

**Satır durumları:** hover `surface-hover`; seçili `surface-selected` + 500 (datagrid seçimiyle aynı ton); klavye odağı `box-shadow: var(--nf-focus-halo-inset)` (K-14; yüksek kontrastta içte 1 px accent çizgi).

**Filtre:** büyük-küçük harf duyarsız alt dize. Eşleşen düğümler ve ataları görünür; filtre süresince atalar otomatik açıktır ve elle kapatılamaz. Eşleşen parça `<mark>`: zemin yok, 600, `box-shadow: inset 0 -1px 0 accent`. `Esc` temizler, `↓` field'dan ağaca geçer. Sonuç yoksa: "No objects match “x”." + quiet "Clear filter" (sorgu metni escape edilir).

| Tuş | Davranış |
| --- | --- |
| ↑ / ↓ | Görünür satırlar arasında gezin |
| → | Kapalıysa aç; açıksa ilk çocuğa geç |
| ← | Açıksa kapat; değilse üst düğüme çık |
| Home / End | İlk / son görünür satır |
| Enter / Space | Seç (`selectionChange` tetiklenir) |
| Çift tıklama | Aç / kapat |

**ARIA (zorunlu):** `role="tree"` kapsayıcı, düz liste halinde `role="treeitem"` satırlar; her satırda `aria-level`, `aria-setsize`, `aria-posinset`, `aria-selected`, çocuğu varsa `aria-expanded`. Sanallaştırma kapalıyken roving tabindex: odaktaki satır `tabindex="0"`, diğerleri `-1`. Çevirme oku odaklanamaz, yalnızca fareyle tıklanır.

**Performans ve odak (zorunlu):** kütüphane görünür satırları sanallaştırır (30 px sabit yükseklik; kendi sanallaştırmasıyla, CDK'sız: K-19). Sanallaştırmada odaktaki satır DOM'dan çıkabileceği için odak ağaç kapsayıcısında kalır ve etkin satır `aria-activedescendant` ile bildirilir. Filtre 120 ms debounce ile çalışır; adlar veri geldiğinde küçük harfe çevrilip saklanır; durum rollup'ı veri değiştiğinde hesaplanır, her render'da değil.

| Input / Output | Tip | Not |
| --- | --- | --- |
| `nodes` | `TreeNode[]` (`id, kind, name, status?, statusText?, count?, meta?, off?, children?`) | `kind: 'group'` etiket düğümüdür |
| `expanded` | `Set<id>` | `(expandedChange)` |
| `selectedId` | id | `(selectionChange)` |
| `filter` | string | Dışarıdan da verilebilir |
| `monoKinds` | `kind[]` | Varsayılan `['host']` |

## 15. Erişilebilirlik

Tüm metin token'ları dört yüzeyin (ground, sheet, band, selected) en zayıfı üzerinde bile WCAG AA'yı geçer; kontrol kenarı 3:1 sınırının hemen üstündedir ve daha açılmamalıdır.

| Token | Açık tema (en düşük) | Koyu tema (en düşük) | Eşik |
| --- | --- | --- | --- |
| `text-primary` | 15.3:1 | 12.4:1 | 4.5:1 |
| `text-secondary` | 7.5:1 | 7.6:1 | 4.5:1 |
| `text-tertiary` | 5.3:1 | 5.5:1 | 4.5:1 |
| `accent` | 6.2:1 | 6.7:1 | 4.5:1 |
| `status-ok` | 5.1:1 | 6.2:1 | 4.5:1 |
| `status-watch` | 5.0:1 | 6.6:1 | 4.5:1 |
| `status-critical` | 5.6:1 | 5.3:1 | 4.5:1 |
| `line-control` (kontrol kenarı) | 3.2:1 | 3.1:1 | 3:1 |
| `text-inverse` dolmuş primary / danger üzerinde | 16.6 / 6.1:1 | 14.1 / 6.0:1 | 4.5:1 |

En düşük değerlerin hepsi `surface-selected` üzerinde ölçüldü. `text-disabled` bilerek eşiğin altındadır (WCAG pasif kontrolleri muaf tutar).

**Zorunlu kurallar**

- Odak yalnızca `:focus-visible` ile görünür ve hiçbir yerde çizgi değildir (K-10, K-14): tek başına duran öğede (buton, seçim kontrolleri, bağlantı, sekme, kart) yumuşak bir accent hâlesi (`--nf-focus-halo`), sheet içindeki öğede (menü öğesi, seçenek, satır) içe dönük aynı hâle (`--nf-focus-halo-inset`), metin alanında plaka tonu. Yüksek kontrastta hâle accent'e, içe dönük hâle 1 px accent çizgiye döner.
- Durum hiçbir yerde yalnızca renkle anlatılmaz: nokta + metin, halka + görünmez metin.
- Her etkileşimli öğe native elemandır (`button`, `a`, `input`); `div` + `role` + `click` yasak. Yalnız ikonlu butonda `aria-label` zorunlu.
- Dekoratif SVG `aria-hidden="true"`; anlam taşıyan SVG `role="img"` + `aria-label`.
- Tablo ve ağaç ARIA kuralları §12 ve §14'te.
- `prefers-reduced-motion: reduce` altında animasyon yok.
- Dokunmatik kullanımda kontroller L boyutuna (40 px) çıkar; bu UIStruct'ın density ayarına bağlanır.

**Forced colors / Windows Yüksek Karşıtlık (zorunlu):** bu modda `box-shadow` çizilmez; sekme alt çizgisi, segmented seçimi, ağaç odak çizgisi, checkbox iç karesi ve halka noktalar kaybolur. `@media (forced-colors: active)` altında bunlar `border` ya da `outline` ile ve `CanvasText`, `Highlight` sistem renkleriyle yeniden çizilir.

**Büyük harf ve dil (zorunlu):** LABEL stili `text-transform: uppercase` kullanır ve tarayıcı bunu `lang` özniteliğine göre yapar. `lang="tr"` altında İngilizce "Integration" metni "İNTEGRATİON" olur. Arayüz metni İngilizce ise kapsayıcı `lang="en"` taşır; Türkçe arayüzde `lang="tr"` doğru sonuç verir.

## 16. Claude Code ile uygulama planı

İş Naif'in kendi deposunda (1 Aralık 2026 revizyonu; başlangıçta UIStruct reposunda planlanmıştı), yedi ana faz ve üç ara fazda (1b, 2b, 5b) ilerler; her fazın sonunda Claude Code durur ve inceleme bekler. Faz 0 kod yazmaz, yalnızca UIStruct'ı okuyup Naif'i ona eşler.

**Repoya eklenecek dosyalar** (UIStruct köküne göre):

```text
CLAUDE.md                              ← ekteki Naif kuralları mevcut dosyaya eklenir
docs/naif/naif-spec.md             ← bu doküman, Markdown olarak
docs/naif/naif-tokens.json         ← değerlerin kaynağı
docs/naif/naif-tokens.css          ← çalışan örnek çıktı (referans)
docs/naif/naif-reference.html      ← görsel referans, açık/koyu
docs/naif/naif-uistruct-map.md     ← Faz 0 çıktısı
docs/naif/naif-icon-map.csv        ← Faz 1b çıktısı
```

| Faz | İçerik | Çıktı | Kabul |
| --- | --- | --- | --- |
| 0. Envanter ve eşleme | UIStruct token kaynakları, katman adları, önek, tema (Arctic/Ember/Sage) ve density mekanizması, mevcut bileşenler | `naif-uistruct-map.md` | 27 semantic token'ın her biri "var / yeni" olarak eşlenmiş; §7–§21'deki her bileşen "yeniden stillenir / yeni" olarak işaretli; çatışmalar listeli; kod değişmemiş |
| 1. Naif teması | Primitive + semantic değerler UIStruct biçiminde; açık/koyu; yeni semantic token'lar; Inter ve IBM Plex Mono woff2 asset'leri | Tema dosyaları, kontrast testi | Bileşen stillerinde hex yok; §15 tablosu otomatik testle doğrulanıyor |
| 1b. İkon seti | UIStruct ikon envanteri, ad eşlemesi, 16 ızgarada yeniden çizim, ikon bileşenine weight girdisi | naif-icon-map.csv, ikonlar, icons:lint | §21; lint temiz, kontrol sayfası 16/24 px iki temada onaylı |
| 2. Temel kontroller | Button, field, select tetikleyici, checkbox, radio, switch, segmented, tag, status, meter | Bileşenler + örnek sayfalar | §7–§9 ölçüleri ve tüm durumları iki temada |
| 2b. Katmanlar | Overlay temeli (paspartu, scrim, z-index), menu, select paneli, dialog ve onay penceresi, toast, tooltip | Bileşenler + servisler | §17; odak tuzağı, Esc ve klavye testleri; §7 yetki ve §9 eylemleri buna bağlanır |
| 3. Kabuk ve kartlar | Uygulama kabuğu (üst çubuk, görünüm rayı, navigator, görev çubuğu), breadcrumb, nesne başlığı, sekmeler, stat strip, advisory, sheet/band, object card (+ kompakt), property sheet | Bileşenler | §10, §11, §13, §18 |
| 4. Datagrid | Toolbar, seçim bandı, gruplu başlık, sıralama, sayfalama, density; ledger ve state karşılaştırma varyantları | Bileşen | §12, §13 |
| 5. Tree | Veri modeli, bağlantı çizgileri, sinyal rollup'ı, filtre, klavye, sanallaştırma | Bileşen | §14; 1.284 düğümde akıcı |
| 5b. Durumlar ve grafikler | Durum bileşeni (9 durum), zaman serisi, sıralı çubuk, küçük çoklular | Bileşenler | §19, §20; datagrid, ağaç ve kartlar aynı durum bileşenini kullanıyor |
| 6. Doğrulama | Playwright ile açık/koyu ekran görüntüsü karşılaştırması, axe-core taraması, forced-colors emülasyonu, klavye testleri | Rapor | Fark listesi kapatılmış |

**Lint kuralları (Faz 1'de eklenir):** bileşen stillerinde hex ve isimli renk yasak; `border-radius` yalnızca 0 ya da `50%`; `border-width` yalnızca 1px (sekme ve segmented'daki 2 px işaretler `box-shadow: inset` ile çizilir); `box-shadow` yalnızca `inset` ve bulanıklık 0 (tek istisna: overlay sınıfındaki paspartu `0 0 0 6px`, §17); gradyan yasak (meter için de).

**Örnek prompt'lar**

Faz 0:

```text
docs/naif/naif-spec.md §1, §3 ve §4'ü oku. Sonra UIStruct'ın token kaynaklarını,
tema ve density mekanizmasını ve bileşen listesini incele. Kod değiştirme.
docs/naif/naif-uistruct-map.md dosyasını oluştur:
(1) 27 semantic Naif token'ı → UIStruct karşılığı ya da "yeni" + önerilen ad,
(2) §7–§21 bileşenleri → mevcut UIStruct bileşeni ya da "yeni",
(3) çatışmalar ve kararlarım gereken sorular. Bitince dur.
```

Faz 2 (örnek, Button):

```text
naif-spec.md §2, §7 ve §15'i ve naif-uistruct-map.md'yi oku. UIStruct'taki mevcut
button bileşenini Naif temasında §7'ye uydur: varyantlar, S/M/L, rest/hover/pressed/
focus/disabled/busy, split ve joined group. Yalnızca semantic token kullan, yeni hex ekleme.
Her durum için açık ve koyu temada örnek ekle; naif-reference.html "Temel" sekmesiyle
karşılaştır ve farkları listele.
```

**Her faz için tamamlanma listesi**

- [ ] Yalnızca semantic / component token kullanıldı; lint temiz
- [ ] Açık ve koyu temada referans sayfayla karşılaştırıldı
- [ ] Tüm durumlar (hover, selected, focus, disabled, busy, error) gösterildi
- [ ] Klavye ile tam kullanılabiliyor; ARIA kuralları uygulandı
- [ ] Density (comfortable / compact) UIStruct mekanizmasıyla çalışıyor
- [ ] Birim testleri ve örnek sayfa eklendi

## 17. Katmanlar

Sayfanın üstünde açılan her şey (menü, select paneli, dialog, toast) tek kuralla çizilir: `surface-sheet` zemin ve dışında 6 px `surface-ground` renginde **paspartu** (`box-shadow: 0 0 0 var(--nf-overlay-mat) var(--nf-overlay-mat-color)`). Kenar çizgisi yoktur (karar K-9): katman sayfaya konmuş bir âharlı kâğıttır, zeminden tonuyla, alttaki çizgilerden paspartunun boşluğuyla ayrılır. Paspartu bulanık gölge değildir; katmanın altındaki çizgileri keser, böylece açılan panel alttaki tablonun ya da kartın parçası gibi okunmaz. Tooltip tek istisnadır: ters mürekkep zemini onu zaten ayırır. Katmanlar tarayıcının üst katmanında açılır (Popover API, native `<dialog>`); destek yoksa `position: fixed` ve z-index token'ları devreye girer. Referans: `naif-reference.html` → Katmanlar (referanstaki 1 px kenar K-9 ile kalktı).

| Token | Açık | Koyu | Kullanım |
| --- | --- | --- | --- |
| `--nf-overlay-mat` | `surface-ground` | `surface-ground` | paspartu rengi, 6 px |
| `--nf-scrim` | `rgb(17 19 22 / .32)` | `rgb(0 0 0 / .6)` | modal arkası; bulanıklık yok |
| `--nf-z-popover` | 1000 | 1000 | menü, select paneli |
| `--nf-z-dialog` | 1100 | 1100 | scrim + dialog |
| `--nf-z-toast` | 1200 | 1200 | toast yığını |
| `--nf-z-tooltip` | 1300 | 1300 | tooltip |

**Konumlandırma:** kütüphanenin kendi `naifPlace` işlevi (CDK yok, K-9), tetikleyiciden paspartu kadar, 6 px uzakta (K-13; 4 px'te paspartu tetikleyicinin 2 px'ini örtüyordu); ekran kenarında karşı yöne çevrilir, sığmazsa görünür alana itilir. UIStruct'ta bir overlay servisi varsa onun API'si korunur, yalnızca görünüm Naif'e geçer. Sayfa kayarsa menü ve select kapanır (`scrollStrategy: close`); dialog sayfa kaydırmasını kilitler (`block`).

**Menu**

| Özellik | Değer |
| --- | --- |
| Genişlik | en az 200, en fazla 320 px; içerik kadar |
| Öğe | 32 px (compact 28), yatay boşluk 12, ikon 14 + 10 px aralık, metin 13/400 |
| Bağlam başlığı | isteğe bağlı LABEL satırı: tür + ad (`VM · SQL-PRD-01`); toplu işlemde `3 VMs` |
| Ayırıcı | `line-divider`, iki yandan 12 px içeride; grupları ayırır |
| Kısayol / not | sağda, 12 px `text-tertiary`; kısayol mono |
| Hover | `surface-hover` zemin |
| Klavye odağı | `box-shadow: inset 0 0 0 1px var(--nf-accent)` (ağaçla aynı) |
| Tehlikeli eylem | `status-critical` metin ve ikon; son grupta, ayırıcıdan sonra |
| Yetkisiz eylem | gizlenmez: `aria-disabled="true"`, `text-disabled`, gerekçe sağda (`operator only`) |
| Onay isteyen eylem | adı üç noktayla biter (`Shut down…`) ve dialog açar |

Klavye: ↑ ↓ döngülü gezinir, Home/End uçlara gider, Enter/Space çalıştırır, harf yazmak eşleşen ilk öğeye gider, Esc kapatır ve odağı tetikleyiciye döndürür; alt menü → ile açılır, en fazla bir seviye. ARIA: `role="menu"` / `menuitem`, tetikleyicide `aria-haspopup="menu"` + `aria-expanded`.

**Select**

Tetikleyici §8'deki field ölçülerini kullanır; açıkken plaka odak tonunu (`fill-accent-plate-hover`) alır, chevron yukarı döner (K-9; kenar yok). Panel tetikleyiciyle en az aynı genişlikte ve 6 px altta açılır (K-13). Seçenek 32 px; seçili seçenek 500 ağırlık ve sağda 14 px `check`; devre dışı seçenek gerekçesini sağda taşır. 8 seçeneği aşan listede panelin üstünde filtre alanı çıkar; panel en fazla 320 px yükselir, sonra kayar. Native `<select>` paneli bu dille çizilemediği için combobox deseni kullanılır: tetikleyici `role="combobox"` + `aria-expanded` + `aria-controls`, panel `role="listbox"`, seçenek `role="option"` + `aria-selected`; odak `aria-activedescendant` ile taşınır.

**Dialog**

| Bölge | Ölçü |
| --- | --- |
| Genişlik | 440 px onay, 640 px form, 880 px geniş (sihirbaz); `max-height: calc(100vh - 96px)`, yalnız gövde kayar |
| Başlık | 16/600, padding 18 20; sağda 28 px × ikon butonu |
| Gövde | 14/400 `text-secondary`, padding 0 20 18 |
| Nesne listesi | glif + ad + mono bağlam, `line-row` satırlar; 5'ten fazlası `+N more` |
| Footer | `surface-band` zemin, üstte `line-row`, padding 12 20; solda not (12 px `text-tertiary`), sağda önce Cancel sonra eylem |

- Başlık soru ya da eylemdir (`Shut down 2 virtual machines?`); `Warning`, `Confirm` yazılmaz.
- Onay butonu eylemin adını ve sayısını taşır (`Shut down 2 VMs`); OK / Yes kullanılmaz. Geri alınamaz eylemde buton `danger` varyantıdır.
- Açılışta odak onay pencerelerinde Cancel'a, formlarda ilk alana gider; odak pencerede tutulur, kapanınca tetikleyiciye döner.
- Esc ve × kapatır. Scrim tıklaması onay ve form pencerelerini kapatmaz (yarım girdi kaybolmasın), salt bilgi pencerelerini kapatır.
- Veri silen ve geri dönüşü olmayan eylemlerde (VM'i diskleriyle silmek, node'u cluster'dan çıkarmak, checkpoint ağacını silmek) kullanıcı nesnenin adını yazar; eşleşene kadar buton `aria-disabled` kalır.
- Hyper-V anlamı korunur: **Shut down** misafir işletim sistemine kapanma isteği gönderir; **Turn off** gücü keser ve gövde metni kaydedilmemiş verinin kaybolacağını açıkça söyler. Live migration onayı hedef host'u gösterir.
- Dialog açıkken canlı güncellemeler sürer. Listedeki bir nesne değişirse (ör. VM zaten kapandı) gövdede `status-watch` notu çıkar ve buton yeni sayıyla güncellenir.

ARIA: CDK Dialog ya da native `<dialog>` + `showModal()`; `aria-modal="true"`, `aria-labelledby` başlığa, `aria-describedby` gövde paragrafına bağlanır.

**Toast**

Yalnızca kullanıcının başlattığı bir işin sonucu için kullanılır. Alarmlar, sistem olayları ve başka kullanıcıların işleri toast olmaz; görev çubuğuna ve alarm listesine düşer, böylece bildirim yorgunluğu oluşmaz.

| Özellik | Değer |
| --- | --- |
| Konum | sağ alt; kenardan 20 px, görev çubuğunun 12 px üstünde |
| Genişlik ve yığın | 360 px; en yeni üstte; en fazla 3 görünür, fazlası `+2 more` satırıyla görev paneline bağlanır |
| Anatomi | 8 px durum noktası (`--nf-toast-dot`) · başlık 13/500 · meta 12 `text-secondary` (nesne adı mono) · eylem (quiet small) · kapat |
| Süre | başarı ve bilgi 6 s, uyarı 10 s, hata kalıcı; hover ve klavye odağı sayacı durdurur |
| Süren iş | alt kenarda 2 px `accent` ilerleme çizgisi; iş bitince aynı toast sonuca dönüşür, yenisi açılmaz |
| ARIA | `role="status"` (polite); hata `role="alert"` |

**Tooltip**

Ters mürekkep: `text-primary` zemin, `text-inverse` metin, 12/400, padding 4 8, en fazla 280 px, ok yok, 6 px uzaklık. 400 ms gecikmeyle açılır, anında kapanır; klavye odağında da açılır, Esc kapatır ve imleç tooltip'in üzerine geçebilir (WCAG 1.4.13). Yalnızca ek bilgi taşır: tam byte değeri (`157,840,048,128 bytes`), UTC karşılığı, kısaltılmış adın tamamı, devre dışı nedeni. Kopyalanması gereken bilgi tooltip'e konmaz. Devre dışı butonda tooltip çalışsın diye `disabled` yerine `aria-disabled="true"` kullanılır (§7). Bağlantı `aria-describedby` ile kurulur.

**Lint istisnası:** paspartu (`0 0 0 6px`, blur 0) yalnızca overlay sınıfında kullanılabilir. Forced colors modunda paspartu çizilmez; 1 px `CanvasText` kenar yeterlidir. Konumlandırma CDK'sız, kütüphanenin kendi `naifPlace` işleviyle yapılır (bağımlılık yok, K-9).

## 18. Uygulama kabuğu

Kabuk beş bölgeden oluşur ve tek bir CSS grid'dir: `grid-template: 48px 1fr 36px / 48px var(--nf-nav-width, 280px) 1fr`. Bölgeler birbirinden yalnızca 1 px `line-frame` ile ayrılır; gölge, renkli şerit ya da koyu kenar çubuğu yoktur. Üst çubuk, ray, navigator ve görev çubuğu `surface-sheet`, içerik alanı `surface-ground` zemindedir; böylece içerikteki sheet'ler (datagrid, kart, property sheet) kabuk parçalarıyla karışmaz. Referans: `naif-reference.html` → Kabuk.

| Bölge | Ölçü | İçerik | Kural |
| --- | --- | --- | --- |
| Üst çubuk | 48 px yükseklik, alt kenar `line-frame` | marka (28 px glif kutusu + ürün adı 14/600), global arama, çalışan iş sayısı, bildirimler, kullanıcı | arama kutusu içerik kolonunun başlangıcıyla hizalanır, en fazla 420 px; `Ctrl K` ile odaklanır |
| Görünüm rayı | 48 px genişlik, sağ kenar `line-frame` | dört görünüm, altta ayarlar | 32 × 32 ikon butonlar, ikon 16 / 1.3; aktif görünüm soluk accent plakası (`fill-accent-plate`) + `accent` ikon (K-16; ilk hâli `line-frame` kenarlı kutuydu); adı tooltip'te |
| Navigator | 280 px, sürükleyerek 220–420; sağ kenar `line-frame` | band başlık (görünüm adı + seçiliyi göster + tümünü kapat + daralt), filtre, ağaç (§14), footer özeti | genişlik kullanıcı başına saklanır; tutamağa çift tık 280'e döndürür; daraltılınca 0 olur, raydaki aktif görünüme tıklamak geri açar |
| İçerik | esnek, padding `clamp(16px, 3vw, 28px)` | breadcrumb, nesne başlığı, sekmeler, sekme içeriği | §10 sayfa kabuğu; kendi kaydırması vardır, kabuk kaymaz |
| Görev çubuğu | 36 px, üst kenar `line-frame` | son işler (en fazla 3, ilerleme çizgisiyle), sağda alarm özeti, genişlet | genişletilince 240 px yüksekliğinde görev listesi (datagrid) açılır |

**Görünümler.** Ray navigator'ın hangi ağacı gösterdiğini değiştirir; panel, ölçü ve davranış aynı kalır.

| Görünüm | Ağaç | Not |
| --- | --- | --- |
| Hosts & clusters | Datacenter → Cluster → Nodes / Storage / Networks grupları → host, VM | varsayılan; WSFC rolleri host altında |
| Workloads | Etiket ya da klasör → VM, template | uygulama sahipliği; etiketsizler `Untagged` grubunda |
| Storage | Volume group → CSV → VHDX / AVHDX | checkpoint diskleri ayrı glifle (`ckpt`) |
| Networks | Virtual switch → VM network adapter | VLAN kimliği sağda mono sinyal olarak |

Görünüm değişince seçili nesne korunur; yeni ağaçta bulunuyorsa açılıp gösterilir (reveal), bulunmuyorsa içerik alanı aynı nesnede kalır. Nesne adresi yola değil nesne kimliğine bağlıdır: VM live migration ile başka host'a geçse de açık sayfa ve URL geçerli kalır, breadcrumb yeni konuma güncellenir.

**Klavye ve yapı.** Bölgeler landmark'tır: `header`, `nav aria-label="Views"`, `nav aria-label="Navigator"`, `main`, `footer` (görev çubuğu, `aria-label="Tasks"`). Sayfanın ilk odaklanabilir öğesi "Skip to content" bağlantısıdır. F6 / Shift+F6 bölgeler arasında döngüyle gezer; `Ctrl K` aramayı açar. Görev çubuğu yalnızca tamamlanma ve hata sonuçlarını `aria-live="polite"` ile duyurur; ilerleme yüzdeleri duyurulmaz.

**Genişlik kademeleri.** Hedef ekran 1280–2560 px'tir.

- 1280 px ve üstü: tüm bölgeler görünür.
- 1080–1279 px: navigator varsayılanı 240 px.
- 1080 px altı: navigator çekmece olur (sheet + paspartu + scrim, §17), ray yerinde kalır; nesne seçilince çekmece kapanır.
- 720 px altı: ray üst çubuktaki menü butonuna taşınır; görev çubuğu yalnızca sayaç gösterir. Bu genişlik en iyi çaba düzeyindedir.

## 19. Boş, yükleniyor, hata ve eski veri

Durumlar içeriğin yerinde gösterilir: sheet'in çerçevesi, band başlığı ve tablo başlık satırı hiç kaybolmaz, kullanıcı nerede olduğunu bilir. Tam ekran spinner, iskelet (skeleton) ve boş durum illüstrasyonu kullanılmaz. Datagrid, ağaç, kart listesi ve grafik aynı durum bileşenini kullanır; bileşenin girdisi `state: 'empty' | 'no-match' | 'loading' | 'refreshing' | 'partial' | 'error' | 'stale' | 'forbidden' | 'not-found'`. Faz 0 eşlemesinde UIStruct'taki karşılığı belirlenir. Referans: `naif-reference.html` → Durumlar.

| Durum | Ne zaman | Görünüm |
| --- | --- | --- |
| Boş | koleksiyonda hiç öğe yok, filtre yok | 48 px kesik kenarlı glif kutusu (`line-control`, dashed) + başlık 15/600 + bir cümle 13 `text-secondary` + en fazla iki buton (primary + quiet); ortalı, padding 40 24 |
| Eşleşme yok | filtre ya da arama sonuç vermedi | başlık satırı yerinde; altında tek satır: `No VMs match “zzz” in Running.` + `Clear filter` (quiet); glif yok |
| İlk yükleme | veri hiç gelmedi | band alt kenarında 2 px belirsiz yükleme çizgisi (`accent`, genişliğin %30'u, 1.2 s doğrusal); gövdede `Loading virtual machines…` 13 `text-tertiary`; 400 ms'den kısa yüklemede hiçbir şey gösterilmez |
| Yenileme | veri var, yenisi isteniyor | aynı çizgi + bandda `Refreshing…`; satırlar son veriyle kalır, değişen değerler yerinde güncellenir; seçim, sıralama, kaydırma ve açık düğümler korunur |
| Kısmi | bazı kaynaklar yanıt vermedi | gelen veri gösterilir; üstte `status-watch` uyarı satırı: hangi kaynak, ne zamandan beri + `Retry now` |
| Hata | hiç veri alınamadı | kırmızı nokta + başlık 15/600 `status-critical`; açıklama: ne oldu, neyi etkiliyor; mono kod kutusu (hata türü · kaynak · istek kimliği, seçilebilir); `Retry` + `Copy details`. Yığın izi gösterilmez |
| Eski veri | kaynak, toplama aralığının üç katı süredir rapor vermedi | değerler `text-tertiary`, durum halkası kesik (§9 unknown), `as of 11:46` saati; eski veri asla yeşil görünmez |
| Yetkisiz | 403 | `You don't have access to DC2.TnD.CL.01` + gereken rol; kabuk ve breadcrumb yerinde |
| Bulunamadı | nesne silinmiş ya da kimlik geçersiz | `SQL-PRD-01 no longer exists` + son bilinen konum + üst nesneye dön bağlantısı |

**Metin kuralı:** durum metni üç soruya cevap verir: ne oldu, neyi etkiliyor, şimdi ne yapılabilir. Teknik ayrıntı (WinRM zaman aşımı, istek kimliği) kopyalanabilir kod kutusunda durur, cümlenin içinde değil. Boş durumda kullanıcının yetkisi yoksa buton yerine kimin yapabileceği yazılır.

**Hareket:** yükleme çizgisi tek kayan öğedir; `prefers-reduced-motion` altında çizgi kaymaz, tam genişlikte %40 opaklıkta durur ve metin yeterlidir. Yükleme çizgisi `role="progressbar"` + `aria-label` taşır; ilk yükleme metni `aria-live="polite"` bölgesindedir.

## 20. Grafikler

Grafikler de aynı çizgi dilini konuşur. Izgara yalnızca yataydır ve `line-divider` tonundadır; dikey ızgara ve eksen çizgisi yoktur, yalnızca sıfır tabanı `line-frame`. Seriler mürekkep tonlarıyla çizilir, renk yalnızca bir eşik aşıldığında ya da bir olay işaretlendiğinde girer. Lejant yoktur: her seri adını ve son değerini çizginin sağ ucunda taşır. Referans: `naif-reference.html` → Grafikler.

**Zaman serisi**

| Öğe | Kural |
| --- | --- |
| Seriler | en fazla 4; birincil `text-primary` 1.5 px düz, ikincil `text-secondary` 1.5 px kesik (4 3). Renk körlüğü ve gri baskı için çizgi biçimi de farklıdır |
| Eşik (guardrail) | 1 px kesik `text-tertiary` yatay çizgi, solda etiket (`Guardrail 70%`); değer politika token'ından gelir (§9) |
| Eşik aşımı | serinin eşik üstündeki parçası kesilip `status-watch` ile yeniden çizilir; kritik eşikte `status-critical` |
| Olay | 1 px `status-critical` dikey çizgi + üstte etiket (`HV-DC2-N05 lost · 14:20`) |
| Doğrudan etiket | sağ uçta 12/500, seri rengiyle; çakışırsa en az 14 px aralıkla dikey itilir |
| Y ekseni | yüzdeler için 0–100 sabit, otomatik ölçek yok; kapasite (GB/TB) için 0'dan başlar, yuvarlak değerlere 4–5 çizgi |
| X ekseni | mono 12 `text-tertiary`; sağ uç `now`; saat dilimi §9 veri kurallarındaki gibi |
| Veri boşluğu | çizgi kesilir, ara değer uydurulmaz; eski veri bölgesi `text-tertiary` kesik |
| Gezinme | 1 px `text-primary` dikey çizgi + tooltip (zaman, her serinin değeri) |
| Zaman aralığı | bandın sağında segment kontrol: 24 h · 7 d · 30 d |

**Örnekleme:** uzun aralıklarda noktalar ortalamayla seyreltilir (24 h → 5 dk, 7 d → 30 dk, 30 d → 2 sa), ama eşik aşımı ve tooltip değeri aralığın maksimumuyla hesaplanır. Ortalama tek başına kısa süreli tepeleri gizler; operatör tepeyi görmelidir.

**Çubuk (sıralı karşılaştırma).** Çubuklar SVG değil HTML satırıdır: grid `minmax(0, 190px) 1fr 48px` (ad mono · çubuk · değer), satır 32 px. Çubuk 8 px yüksekliğinde, iz `line-divider`, dolgu `text-secondary`; yalnızca sınırı aşan çubuk `status-watch` (kritik eşikte `status-critical`). Sınır çizgisi 1 px kesik `text-tertiary`, bütün satırlardan geçer. Sıralama değere göre azalan; değer sağa yaslı, `tnum`.

**Küçük çoklular.** Dörtten fazla seri tek grafiğe girmez; aynı ölçekli küçük grafiklere bölünür. Grid `repeat(auto-fill, minmax(240px, 1fr))`, hücreler `line-row` ile ayrılır. Hücre: ad mono 12 + son değer 15/600 sağda + 28 px yüksekliğinde çizgi + kesik eşik. Ölçek her hücrede aynıdır, aksi hâlde karşılaştırma yanıltır. Eşiği aşan hücrede yalnızca değer `status-watch` olur.

**Uygulama:** UIStruct'ta bir grafik altyapısı varsa o kullanılır ve bu kurallar onun teması olarak uygulanır. Yoksa çizim Angular şablonunda SVG ile, ölçek ve eğri hesabı kütüphanenin kendi saf işlevleriyle yapılır (K-20; d3 yok, bağımlılık kuralı K-1); grafik kütüphanesinin hazır görünümü kullanılmaz. Çizgiler `vector-effect: non-scaling-stroke` taşır, boyut `ResizeObserver` ile izlenir.

**Erişilebilirlik:** grafik `role="img"` ve bir özet cümle (`aria-label`: ne gösteriyor, önemli olay) taşır. Her grafiğin yanında `View as table` eylemi veriyi datagrid olarak açar. Grafik odaklanabilir (`tabindex="0"`); ← → veri noktaları arasında gezer, değer `aria-live="polite"` ile okunur. Renk tek başına anlam taşımaz: eşik aşımı hem renk hem değer etiketiyle görünür.

## 21. İkon seti

UIStruct'ın ikon setinin tamamı Naif kurallarıyla yeniden çizilir; ad ve bileşen API'si korunur, şekil değişir. Referans sayfadaki 14 nesne glifi ve 32 arayüz ikonu dönüşümün örneğidir ve kalan ikonlar için ölçüdür. Referans: `naif-reference.html` → İkonlar.

| Kural | Değer |
| --- | --- |
| Izgara | 16 × 16, her yönde 1.5 birim kenar payı; çizim alanı 13 × 13 (koordinatlar 1.5–14.5) |
| Kalınlık | nesne glifi 1.1, arayüz ikonu 1.3, chevron 1.5; `vector-effect: non-scaling-stroke` ile her boyutta aynı |
| Uç ve birleşim | `stroke-linecap: butt`, `stroke-linejoin: miter`; köşe yuvarlatma yok |
| Dolgu | yok. İstisna: 1.4 birimden küçük noktalar (`more` üç noktası, disk merkezi) |
| Daire | yalnızca gerçekten yuvarlak nesnede (disk, uç nokta) |
| Renk | `currentColor`; nesne glifi `text-secondary`, eylem ikonu bulunduğu butonun metin rengi |
| Ad | anlam, şekil değil: `migrate`, `arrows-left-right` değil |

**Boyutlar:** 12 (chevron, ağaç açma oku, toast kapat) · 14 (buton ve menü içi) · 15 (28 px glif kutusu içinde) · 16 (ikon buton, görünüm rayı) · 20 (48 px boş durum kutusu) · 24 (tek başına glif).

**Nesne glifleri**

| Anahtar | Nesne | Şekil | Durum |
| --- | --- | --- | --- |
| `dc` | Datacenter | bina | dönüştürüldü |
| `cl` | Cluster | 2 × 2 kare | dönüştürüldü |
| `host` | Host | iki katlı raf sunucusu | dönüştürüldü |
| `vm` | Virtual machine | ayaklı ekran | dönüştürüldü |
| `tpl` | VM template | kesik çizgili ekran (henüz örneklenmemiş) | yeni |
| `ckpt` | Checkpoint | bayrak (zamanda işaret) | yeni |
| `vg` | Volume group | yığılı disk | dönüştürüldü |
| `csv` | CSV | tek disk silindiri | dönüştürüldü |
| `vhdx` | Virtual disk | kare + daire + merkez nokta | yeni |
| `net` | Virtual switch | üç uçlu ağ | dönüştürüldü |
| `nic` | Network adapter | konnektörlü kart | yeni |
| `folder` | Folder | klasör | yeni |
| `tag` | Tag | etiket | yeni |
| `app` | Application | üst üste katmanlar | yeni |

**Arayüz ikonları:** `search`, `filter`, `sort`, `columns`, `density`, `refresh`, `plus`, `more`, `close`, `copy`, `chev-r`, `chev-d`, `chev-u`, `arrow-r`, `external`, `download`, `upload`, `start`, `stop`, `power`, `migrate`, `console`, `lock`, `bell`, `user`, `tune`, `info`, `warning`, `check`, `panel`, `target`, `collapse`. Chevron'lar birbirinin döndürülmüş hâli değil, ayrı çizimdir (piksel hizası).

**UIStruct dönüşüm süreci (Faz 1b)**

1. Envanter: UIStruct'taki ikon kaydından bütün adlar çıkarılır → `docs/naif/naif-icon-map.csv` (UIStruct adı · Naif adı · karar: yeniden çiz / olduğu gibi / kaldır · not).
2. Ad: şekil adları anlam adına çevrilir; eski ad bir sürüm boyunca uyarı veren takma ad olarak yaşar.
3. Çizim: 16 ızgarada, yukarıdaki kurallarla. Kaynak SVG yalnızca `path`, `line`, `polyline`, `rect`, `circle` içerir; `transform`, `clipPath`, `mask`, `stroke-width` ve renk özniteliği yoktur (kalınlığı ve rengi bileşen verir).
4. Otomatik kontrol (`npm run icons:lint`): `viewBox="0 0 16 16"`, `fill="none"`, koordinatlar 1.5–14.5 içinde, yasak öğe ve öznitelik yok, dosya 1 KB altında. SVGO ile küçültülür, yol birleştirme kapalıdır (uç biçimleri bozulmasın).
5. Görsel regresyon: bütün ikonlar 16 ve 24 px'te, açık ve koyu temada tek bir kontrol sayfasına basılır; PR'da fark görüntüsü eklenir.
6. Dağıtım: UIStruct'taki ikon bileşeni ve yükleme mekanizması (sprite ya da ağaçtan atılabilir modül) korunur; bileşene `weight: 'glyph' | 'ui' | 'chevron'` girdisi eklenir ve kalınlık oradan gelir.

**Erişilebilirlik:** süs ikonu `aria-hidden="true"` + `focusable="false"`; yalnız ikon taşıyan butonda `aria-label` zorunludur; durum anlatan ikonun yanında daima metin bulunur. Forced colors modunda `currentColor` sistem rengini izler, ek kural gerekmez.

## 22. Ekler, kararlar ve review

Bu dokümanla birlikte dört dosya verilir; tasarımın kendisi iki artifact'te durur.

| Dosya / kaynak | Ne işe yarar |
| --- | --- |
| `naif-tokens.json` | Primitive + semantic değerlerin kaynağı (açık/koyu) |
| `naif-tokens.css` | JSON'dan üretilmiş çalışan CSS: `light-dark()` + `data-theme` + eski tarayıcı yedek bloğu |
| `CLAUDE.md` | Claude Code için kısa kural seti; UIStruct'ın CLAUDE.md dosyasına eklenir |
| `naif-reference.html` | Etkileşimli referans sayfa: Overview, uygulama kabuğu, ağaç menü, datagrid, nesne kartları, konfigürasyon, katmanlar, durumlar, grafikler, ikon seti, temel; açık/koyu anahtarı |
| [Tasarım canvas'ı](https://claude.ai/artifact/GzamaDisYBy3De8cuRQnkB) | v1, v2 ve koyu tema artboard'ları |
| [Referans sayfa](https://claude.ai/artifact/HRsr2eWYBwtyAwyrz6PBpN) | `naif-reference.html` dosyasının yayındaki hali |

**Verilen kararlar**

- **Yazı ailesi:** Inter 4.x (arayüz) ve IBM Plex Mono (ad, adres, kimlik); kökte `tnum` + `ss02`; woff2 olarak gömülü (§5).
- **İkon seti:** UIStruct'ın bütün ikonları Naif kurallarıyla yeniden çizilir, ad ve API korunur; yedi yeni glif eklendi (§21).
- **Checkbox ve radio:** 16 × 16, 1 px kenar; işaretli hâlde `text-primary` kenar ve 1.5 px onay işareti, dolgu yok; indeterminate 8 × 1.5 px yatay çubuk; disabled kesik kenar; radio 6 px nokta (§8).

**Tasarlanan eksikler** (1 Aralık 2026): menu, select, dialog, toast ve tooltip §17'de; uygulama kabuğu ve alternatif ağaç görünümleri §18'de; boş, yükleniyor, hata ve eski veri §19'da; grafikler §20'de; ek glifler ve ikon dönüşümü §21'de. Tasarım tarafında açık iş kalmadı; hepsi referans sayfada da çizili.

**Review kaydı — 1 Aralık 2026**

Doküman dört rolün gözüyle gözden geçirildi; bulguların hepsi ilgili bölüme işlendi ve doküman bu haliyle Faz 0'a hazır. Referans sayfa da aynı kararlarla güncellendi.

| Bakış açısı | Bulgu | Karar | Bölüm |
| --- | --- | --- | --- |
| Kreatif direktör | Yazı ölçeğinde 15 farklı boyut vardı; 9.5 px okunmuyordu | 12 adıma indirildi; 10.5 yalnızca LABEL, diğer metin en az 12 | §5 |
| Kreatif direktör | İkon çizgi kalınlıkları 1.1–1.5 arasında serbestti | Glif 1.1, arayüz ikonu 1.3, chevron 1.5 | §5, §21 |
| Kreatif direktör | Yükleniyor durumu tanımsızdı | Buton busy diliyle aynı 2 px çizgi; iskelet yok | §12 |
| Web uygulama mühendisi | Google Fonts çağrısı kapalı ağda ve CSP altında çalışmaz | Fontlar woff2 olarak UIStruct asset'lerine gömülür | §5, §16 |
| Web uygulama mühendisi | `lang="tr"` altında büyük harf etiketler "İ" üretir | Kapsayıcı dil özniteliği kuralı | §15 |
| Web uygulama mühendisi | box-shadow ile çizilen işaretler forced-colors modunda kaybolur | `@media (forced-colors: active)` kuralı | §15 |
| Web uygulama mühendisi | Sanallaştırılmış ağaçta roving tabindex odağı kaybeder | `aria-activedescendant` | §14 |
| Web uygulama mühendisi | `overflow-x` sarmalayıcıda sticky başlık çalışmaz; büyük veri tanımsızdı | Grid içi kaydırma + sticky başlık; 500 satır üstü sunucu tarafı | §12 |
| Sistem mühendisi | Eski veri sağlıklı görünebiliyordu | unknown durumu ve "as of" kuralı | §9 |
| Sistem mühendisi | Kapasite tabanı, sayı ve saat biçimi tanımsızdı | 1024 tabanı, `Intl.NumberFormat`, saat dilimi + UTC | §9 |
| Sistem mühendisi | Eşikler arayüzde sabit yazılabilirdi; yetkisiz eylem davranışı yoktu | Eşikler API'den; yetkisiz eylem pasif + gerekçe; onay penceresi | §7, §9 |
| Sanallaştırma mühendisi | VM, host ve CSV durumlarının Hyper-V / WSFC karşılığı yoktu | Eşleme tablosu: Paused, Saved, geçiş durumları, \*-Critical, drain, redirected I/O | §9 |
| Sanallaştırma mühendisi | Template, checkpoint ve VHDX glifleri yok; ağaçta tek görünüm var | 7 yeni glif; Workloads, Storage ve Networks görünümleri tasarlandı | §18, §21 |
| Kreatif direktör | Yazı ailesi açık kalmıştı | Inter + IBM Plex Mono; ss02 ile I, l, 1 ve 0 ayrışır | §5 |
| Kreatif direktör | Açılan katmanlar gölgeyle ayrılırsa çizgi dili bozulur | Paspartu: 6 px zemin rengi kenar, bulanıklık yok | §17 |
| Web uygulama mühendisi | Native select paneli bu dille çizilemez | Combobox + listbox, aria-activedescendant | §17 |
| Sistem mühendisi | Toast alarm taşırsa bildirim yorgunluğu oluşur | Toast yalnızca kullanıcının başlattığı iş için; alarmlar görev çubuğunda | §17, §18 |
| Sistem mühendisi | Grafikte ortalama kısa tepeleri gizler | Eşik ve tooltip değeri aralığın maksimumuyla hesaplanır | §20 |
| Sanallaştırma mühendisi | Shut down / Turn off farkı ve geri dönüşsüz silme onayı tanımsızdı | Hyper-V anlamı gövde metninde; silmede nesne adı yazdırılır | §17 |
| Sanallaştırma mühendisi | Live migration sonrası açık sayfa ve adres kırılabilirdi | Adres nesne kimliğine bağlı; breadcrumb yeni konuma güncellenir | §18 |
