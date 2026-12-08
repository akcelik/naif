import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifBadge,
  NaifIcon,
  NaifMeter,
  NaifStatus,
  NaifStatusDot,
  NaifStatusExtra,
  NaifTag,
  NaifTagAdd,
  NaifTagLeading,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** The last observation of the examples: 11:46 today, in the viewer's time zone. */
function elevenFortySix(): Date {
  const d = new Date();
  d.setHours(11, 46, 0, 0);
  return d;
}

/**
 * Tag (§8), badge, status dot and meter (§9): the small marks that say what
 * a thing is and how it stands. One section component, four components.
 */
@Component({
  selector: 'app-display-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifTag,
    NaifTagAdd,
    NaifTagLeading,
    NaifTagLeading,
    NaifBadge,
    NaifStatusDot,
    NaifIcon,
    NaifMeter,
  ],
  template: `
    <section class="component" id="tag" aria-labelledby="tag-h">
      <div class="component__label nf-cetvel">§8 · Tag</div>
      <h2 id="tag-h" class="component__title">Tag</h2>
      <p class="component__lead">
        Etiket bir kelimedir, bir plaka üzerinde: kenarsız, çizgisiz, zeminden bir ton ayrı. Değer
        mono yazılır, çünkü çoğu zaman bir kimliktir (env:prod). Kaldırılabilir etiketin içinde 16
        px'lik flat bir × butonu vardır; adı etiketin kendisidir ("Remove env:prod"). Ekle butonunun
        plakası yoktur; plaka işaretçiyle gelir.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>mono 12; iç boşluk 2 8</p>
        <p class="nf-note"><b>Kaldır</b>16 px flat ×; ekle plakasız, hover’da plaka</p>
      </div>

      <app-demo
        letter="A"
        heading="Düz, kaldırılabilir, ekle"
        description="Düz etiket yalnızca okunur. Kaldırılabilir etiketin × butonu native bir <button>'dır ve removed olayını yayar; etiketi kaldırmak sayfanın işidir. Bu örnek canlı: × ile kaldırın, Add ile geri ekleyin."
      >
        <ng-template>
          <div class="row">
            <naif-tag>owner:ops</naif-tag>
            <naif-tag>tier:gold</naif-tag>
          </div>
          <div class="row">
            @for (t of tags(); track t) {
              <naif-tag removable (removed)="removeTag(t)">{{ t }}</naif-tag>
            }
            <button naif-tag-add (click)="addTag()">Add</button>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Durumlar"
        description="Hover ve odak burada data-naif-state ile sabitlendi. × butonu hover'da plakanın bir ton koyusunu alır; Add hover'da plakayı alır. Yetkisiz ekleme gizlenmez: pasif mürekkeple durur ve nedenini söyler."
      >
        <ng-template>
          <div class="states">
            <span class="col">Rest</span>
            <span class="cell"><naif-tag removable>env:prod</naif-tag></span>
            <span class="cell"><button naif-tag-add tabindex="-1">Add</button></span>
            <span class="col">Hover</span>
            <span class="cell"
              ><naif-tag removable data-naif-state="hover">env:prod</naif-tag></span
            >
            <span class="cell"
              ><button naif-tag-add data-naif-state="hover" tabindex="-1">Add</button></span
            >
            <span class="col">Focus</span>
            <span class="cell"
              ><naif-tag removable data-naif-state="focus">env:prod</naif-tag></span
            >
            <span class="cell"
              ><button naif-tag-add data-naif-state="focus" tabindex="-1">Add</button></span
            >
            <span class="col" lang="tr">Yetkisiz</span>
            <span class="cell"><naif-tag>env:prod</naif-tag></span>
            <span class="cell"
              ><button naif-tag-add [disabled]="true" disabledReason="Requires Tag Editor role">
                Add
              </button></span
            >
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Bir satırda çok etiket"
        description="Bir VM'in etiketleri: satıra sığmayan alt satıra geçer, aralık 6 px. Ekle butonu satırın sonundadır."
      >
        <ng-template>
          <div class="object">
            <div class="object__label">Virtual machine · DC2</div>
            <div class="object__name">VM-SQL-PRD-04</div>
            <div class="row row--tight">
              @for (t of manyTags; track t) {
                <naif-tag removable>{{ t }}</naif-tag>
              }
              <button naif-tag-add>Add</button>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Durum, öndeki işaret, eylem ve bağlantı"
        description="Durum plakada taşınır: accent ve critical soluk plakalarında, success ve warning yalnız mürekkepte. Öndeki yuva (naifTagLeading) bir nokta ya da ikon alır. interactive etiket native bir butondur ve activated yayar, × ondan ayrı ikinci hedeftir; href ile etiket bağlantıdır. disabled ×'i ve eylemi alır. UIStruct'ın pill biçimi ve mono'su alınır, çizilmez: köşe kare, yazı zaten mono."
      >
        <ng-template>
          <div class="row">
            <naif-tag status="accent">pending:resize</naif-tag>
            <naif-tag status="success">replica:in-sync</naif-tag>
            <naif-tag status="warning">backup:late</naif-tag>
            <naif-tag status="critical">quorum:lost</naif-tag>
          </div>
          <div class="row">
            <naif-tag><naif-status-dot naifTagLeading status="success" />HV-DC2-N03</naif-tag>
            <naif-tag><naif-icon naifTagLeading name="vm" [size]="12" />VM-SQL-PRD-04</naif-tag>
            <naif-tag
              interactive
              removable
              activateLabel="Filter by site:dc2"
              (activated)="picks.set(picks() + 1)"
              >site:dc2</naif-tag
            >
            <naif-tag href="#tag">runbook:failover</naif-tag>
            <naif-tag interactive removable disabled>env:prod</naif-tag>
            <naif-tag shape="pill" mono>vlan:120</naif-tag>
          </div>
          <p class="picks" aria-live="polite">site:dc2 · {{ picks() }}</p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTag"
        [rows]="[
          ['naif-tag', 'içerik: etiketin kelimeleri', '—', 'Mono, type-small, plaka fill-plate'],
          ['status', 'NaifStatus', 'neutral', 'Plakanın ya da mürekkebin durumu'],
          ['removable', 'boolean', 'false', '16 px × butonu; adı “Remove <metin>”'],
          [
            'label · removeLabel',
            'string',
            'içerik',
            '× butonunun adı için metin; ya da bütün adı',
          ],
          [
            'interactive · activateLabel',
            'boolean · string',
            'false · —',
            'Gövde native buton; adı',
          ],
          ['href · target', 'string', '—', 'Gövde bağlantı; _blank rel alır'],
          ['disabled', 'boolean', 'false', '×’i ve eylemi alır; pasif mürekkep'],
          ['shape · mono', 'default | pill · boolean', 'default · false', 'Alınır, çizilmez'],
          ['(removed) · (activated)', 'void', '—', '× basıldı; gövde basıldı'],
          ['[naifTagLeading]', 'directive', '—', 'Kelimelerden önce: nokta ya da ikon'],
          ['button[naif-tag-add]', 'içerik: buton metni (Add)', '—', '12 px plus ikonu önde'],
          [
            'disabled · disabledReason',
            'boolean · string',
            'false · —',
            'disabled karar verir; gerekçe tooltip’te, aria-disabled',
          ],
        ]"
      />
    </section>

    <section class="component" id="badge" aria-labelledby="badge-h">
      <div class="component__label nf-cetvel">§9 · Badge</div>
      <h2 id="badge-h" class="component__title">Badge</h2>
      <p class="component__lead">
        Durum her zaman bir nokta ve bir sözdür; yalnız renkle anlatılmaz. UIStruct'ın badge'i de
        5.24'ten beri kutusuz bir nokta ve sözdür; Naif'in durumu odur (K-61). Durum UIStruct'ın beş
        sözüyle verilir: neutral, accent, success, warning, critical. Naif'in üç sözü (off, pending,
        unknown) yalnız bu girdide kabul edilir. Dolu nokta nesnenin kendisidir; halka kapalı olanı
        (off) ya da içinde sorun taşıyanı (rollup) gösterir; kesik halka bilinmeyeni. Normal durumda
        söz nötr kalır; eşik aşılınca söz de renklenir ve 500 ağırlığı alır. Eski veri hiçbir zaman
        yeşil görünmez.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>6 px nokta ve yanında söz</p>
        <p class="nf-note">
          <b>Eski veri</b>kesik halka, gri değer ve <code>as of</code> saati; asla yeşil değil
        </p>
        <p class="nf-note">
          <b>solid · tone</b>alınır, çizilmez: badge dolu bir blok olmaz, renk durumdur
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Sekiz durum"
        description="neutral, success ve accent'te söz nötrdür, yalnız nokta renklidir; neutral'ın noktası gridir. pending accent'le, warning ve critical kendi renkleriyle ve 500 ağırlıkla yazılır. off halka, unknown kesik halkadır; ikisinde de söz text-tertiary. Son üçü Naif'in sözleridir (NaifStatusExtra)."
      >
        <ng-template>
          <div class="pairs">
            @for (s of states; track s.state) {
              <span class="col col--row">{{ s.state }}</span>
              <span class="cell">
                <naif-badge [status]="s.state" [asOf]="s.state === 'unknown' ? asOf : null">{{
                  s.words
                }}</naif-badge>
              </span>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hyper-V ve WSFC nesne durumları"
        description="Kaynak sistemin durumu UIStruct'ın sözüne eşlenir (spec §9). Görünen söz kaynağın kendi sözüdür; Naif yalnızca işareti ve tonu verir."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Nesne durumları">
            <div class="sheet">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Object</th>
                    <th scope="col">Source state</th>
                    <th scope="col">Status</th>
                    <th scope="col">Shown</th>
                  </tr>
                </thead>
                <tbody>
                  @for (o of objects; track o.object + o.source) {
                    <tr>
                      <td>{{ o.object }}</td>
                      <td class="muted">{{ o.source }}</td>
                      <td class="mono muted">{{ o.state }}</td>
                      <td>
                        <naif-badge
                          [status]="o.state"
                          [asOf]="o.state === 'unknown' ? asOf : null"
                          >{{ o.shown }}</naif-badge
                        >
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Rollup: içeride sorun"
        description="Kapalı bir dalın içinde warning ya da critical varsa dalın kendi noktası halkaya döner, halka en kötü alt durumun rengindedir. Söz nesnenin adıdır ve nötr kalır: sorun burada değil, içeride."
      >
        <ng-template>
          <ul class="list">
            <li>
              <naif-badge status="critical" rollup label="Contains critical">CL-DC2-01</naif-badge>
            </li>
            <li>
              <naif-badge status="warning" rollup label="Contains warning">HV-DC2-N02</naif-badge>
            </li>
            <li><naif-badge status="success">HV-DC2-N03</naif-badge></li>
            <li><naif-badge status="off">HV-DC2-N04</naif-badge></li>
          </ul>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Eski veri ve gizli durum sözü"
        description="Son gözlem üç yoklama aralığından eskiyse veri eskidir: son durum ne olursa olsun nokta kesik halkaya döner, söz griye çekilir ve “as of” saati yazılır. Saat kullanıcının saat diliminde; üzerine gelince ISO 8601 UTC karşılığı çıkar. Söz durumu söylemiyorsa (CPU 71%) label durum sözünü yalnız ekran okuyucuya ekler."
      >
        <ng-template>
          <div class="pairs">
            <span class="col" lang="tr">Taze</span>
            <span class="cell"
              ><naif-badge status="success" [asOf]="asOf">Running</naif-badge></span
            >
            <span class="col" lang="tr">Eski</span>
            <span class="cell"
              ><naif-badge status="success" stale [asOf]="asOf">Running</naif-badge></span
            >
            <span class="col" lang="tr">Eski, <span lang="en">critical</span></span>
            <span class="cell"
              ><naif-badge status="critical" stale [asOf]="asOf">Degraded</naif-badge></span
            >
            <span class="col col--code">label</span>
            <span class="cell"
              ><naif-badge status="warning" label="Watch">CPU 71%</naif-badge></span
            >
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Kendi işaretini taşıyan badge"
        description="İçinde bir ikon ya da bir durum noktası olan badge kendi noktasını çizmez: aynı şey için ikinci bir işaret olurdu. UIStruct'ın solid'i ve tone'u alınır ama çizilmez; ikisi de aynı nokta ve sözdür."
      >
        <ng-template>
          <div class="pairs">
            <span class="col" lang="tr">İkonla</span>
            <span class="cell"
              ><naif-badge status="accent"
                ><naif-icon name="snapshot" [size]="14" /> 2 checkpoints</naif-badge
              ></span
            >
            <span class="col" lang="tr">Noktayla</span>
            <span class="cell"
              ><naif-badge status="warning"
                ><naif-status-dot status="warning" variant="ring" ariaLabel="Inconclusive" /> Drift
                check</naif-badge
              ></span
            >
            <span class="col col--code">solid</span>
            <span class="cell"><naif-badge status="accent" solid>v10.28</naif-badge></span>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifBadge"
        [rows]="[
          [
            'status',
            'NaifBadgeStatus | NaifStatusExtra',
            'neutral',
            'UIStruct’ın beş sözü; off, pending, unknown Naif’in. Söz içerikten gelir',
          ],
          ['solid', 'boolean', 'false', 'Alınır, çizilmez: dolu blok yok (K-7)'],
          ['tone', 'string', '—', 'Alınır, çizilmez: renk durumdur'],
          ['rollup', 'boolean', 'false', 'Halka, status’un renginde; söz nötr'],
          ['stale', 'boolean', 'false', 'Her durum unknown çizilir; asOf ile kullanılır'],
          ['asOf', 'Date | ISO string', '—', '“· as of HH:mm”, yerel saat; ipucunda ISO UTC'],
          ['label', 'string', '—', 'Görünmez durum sözü, söz durumu söylemiyorsa'],
        ]"
      />
    </section>

    <section class="component" id="status-dot" aria-labelledby="status-dot-h">
      <div class="component__label nf-cetvel">§9 · Status dot</div>
      <h2 id="status-dot-h" class="component__title">Status dot</h2>
      <p class="component__lead">
        Badge'in noktası, sözü olmadan: bir menü satırında, bir karonun başında, bir avatarın
        köşesinde. Yalnız renkle anlatmaz; durum ekran okuyucuya söylenir: label ya da durumun kendi
        sözü (Warning). variant="ring" rengi dolgudan kenara taşır: sonuç olmayan bir durum
        (Inconclusive, Not applicable) renksiz okunduğunda da ayrı durur. UIStruct'ın iki boyutu da
        Naif'in tek 6 px noktasıdır; pulse hareket getirmez.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>6 px; halka 1.25 px</p>
        <p class="nf-note"><b>pulse</b>alınır, hareket yok (§5)</p>
      </div>

      <app-demo
        letter="A"
        heading="Beş durum, dolu ve halka"
        description="Dolu nokta bir sonuçtur; halka sonuç olmayan bir durumdur. Renk iki biçimde de aynıdır, biçim farkı taşır. Sözler yalnız ekran okuyucuya gider."
      >
        <ng-template>
          <div class="pairs">
            @for (s of dotStatuses; track s) {
              <span class="col col--row">{{ s }}</span>
              <span class="cell dots">
                <naif-status-dot [status]="s" />
                <naif-status-dot [status]="s" variant="ring" />
              </span>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Satırın başında"
        description="Yoğun bir listede nokta adın önündedir; adı söz taşır, durumu label. Gizli söz satırın adıyla birlikte okunur: “Up HV-DC2-N01”."
      >
        <ng-template>
          <ul class="list">
            @for (h of dotHosts; track h.name) {
              <li class="dots">
                <naif-status-dot [status]="h.status" size="sm" [ariaLabel]="h.label" />
                <span class="mono">{{ h.name }}</span>
              </li>
            }
          </ul>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStatusDot"
        [rows]="[
          [
            'status',
            'NaifStatus | NaifStatusExtra',
            'neutral',
            'UIStruct’ın beş sözü; off, pending, unknown Naif’in',
          ],
          ['ariaLabel', 'string', '—', 'Ekran okuyucunun sözü; yoksa NaifText.statusLabel'],
          ['size', 'sm | md', 'md', 'İkisi de 6 px nokta'],
          ['pulse', 'boolean', 'false', 'Alınır; hareket eklenmez'],
          ['variant', 'solid | ring', 'solid', 'ring: sonuç olmayan bir durum'],
        ]"
      />
    </section>

    <section class="component" id="meter" aria-labelledby="meter-h">
      <div class="component__label nf-cetvel">§9 · Meter</div>
      <h2 id="meter-h" class="component__title">Meter</h2>
      <p class="component__lead">
        Meter bir değerin eşiğe uzaklığını gösterir. Çentik eşiktir; renk ancak eşik geçilince
        gelir. 2 px iz ve 2 px dolgu ölçümün kendisidir, çerçeve değildir. Eşikler politika
        verisidir: API'den gelir, sayfada sabit yazılmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>2 px iz, 2 px dolgu</p>
        <p class="nf-note">
          <b>Eşik</b><code>status-watch</code> · <code>status-critical</code>;
          <code>aria-valuetext</code> eşiği söyler
        </p>
        <p class="nf-note">
          <b>Okunmamış</b>değer <code>null</code>: iz 1 px kesik <code>text-tertiary</code>, dolgu
          yok; sıfır gibi görünmez, okunmadığı söylenir
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Eşik, aşım ve en küçük genişlik"
        description="CPU %42, eşik %70: dolgu text-primary. %71 eşiği geçer: dolgu ve değer status-watch olur. %0,4 gibi küçük bir değer en az 2 px genişlikte çizilir, görünmez olmaz. Okunmamış disk ise kesik izdir, %0 değil."
      >
        <ng-template>
          <div class="sheet sheet--pad meters">
            <naif-meter label="CPU" [value]="42" [threshold]="70" />
            <naif-meter label="Memory" [value]="71" [threshold]="70" />
            <naif-meter label="CSV used" [value]="0.4" [threshold]="80" />
            <naif-meter label="Disk" [value]="null" [threshold]="80" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Zemin ve sheet"
        description="İz tonu yüzeye göre seçilir: sheet üzerinde line-divider (varsayılan), sayfa zemininde line-rule."
      >
        <ng-template>
          <div class="surfaces">
            <div>
              <div class="col">Ground</div>
              <div class="ground">
                <naif-meter label="CPU" [value]="42" [threshold]="70" surface="ground" />
              </div>
            </div>
            <div>
              <div class="col">Sheet</div>
              <div class="sheet sheet--pad">
                <naif-meter label="CPU" [value]="42" [threshold]="70" />
              </div>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Datagrid'de sessiz dolgu"
        description="Çok satırlı bir listede dolgu text-secondary'dir; satırlar birbirini bastırmaz. Eşik aşılınca yine status-watch."
      >
        <ng-template>
          <ul class="sheet grid-list">
            @for (h of hosts; track h.name) {
              <li>
                <naif-meter [label]="h.name" [value]="h.cpu" [threshold]="70" quiet />
              </li>
            }
          </ul>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifMeter"
        [rows]="[
          [
            'value',
            'number (0–100) | null',
            '0',
            'Bir ondalıkla, Intl.NumberFormat; null: okunmadı',
          ],
          ['threshold', 'number (0–100)', '—', 'Çentik konumu ve renk eşiği'],
          ['label', 'string', '—', 'Solda ad; meter’ın aria-label’ı'],
          ['showValue', 'boolean', 'true', 'Sağda değer, 600; birim ayrı span'],
          ['surface', 'sheet | ground', 'sheet', 'İz tonunu seçer'],
          ['quiet', 'boolean', 'false', 'Dolgu text-secondary; datagrid için'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .picks {
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .row + .row {
        margin-top: 14px;
      }
      .row--tight {
        gap: 6px;
        margin-top: 14px;
      }
      .col {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      /* An input's name is code: its own case. */
      .col--code {
        font-family: var(--nf-font-mono);
        text-transform: none;
        letter-spacing: 0;
      }
      .col--row {
        text-transform: none;
        letter-spacing: 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .cell {
        min-width: 0;
      }
      .dots {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .states {
        display: grid;
        grid-template-columns: 84px auto auto;
        justify-content: start;
        align-items: center;
        gap: 14px 24px;
      }
      .pairs {
        display: grid;
        grid-template-columns: 120px auto;
        justify-content: start;
        align-items: center;
        gap: 12px 24px;
      }
      /* On a phone the name goes above its status: side by side a status
         with its time would run past the page (WCAG 1.4.10). */
      @media (max-width: 480px) {
        .pairs {
          grid-template-columns: minmax(0, 1fr);
          row-gap: 4px;
        }
        .pairs > .cell + .col {
          margin-top: 10px;
        }
      }
      .object__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .object__name {
        margin-top: 4px;
        font: var(--nf-type-name);
      }
      .sheet {
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      /* In its scroll region the sheet keeps the table's narrowest width,
         so its edge and shadow go with the table. */
      .figure-scroll > .sheet {
        min-width: min-content;
      }
      .sheet--pad {
        padding: 16px 18px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th {
        height: 34px;
        padding: 0 11px;
        background: var(--nf-surface-band);
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        text-align: left;
        color: var(--nf-text-tertiary);
      }
      td {
        height: 38px;
        padding: 0 11px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      tbody tr:last-child td {
        border-bottom: 0;
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .muted {
        color: var(--nf-text-secondary);
      }
      .list {
        display: grid;
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
        font: var(--nf-type-control);
        font-weight: 400;
      }
      .meters {
        display: grid;
        gap: 20px;
      }
      .surfaces {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
      .surfaces .col {
        margin-bottom: 8px;
      }
      .ground {
        padding: 16px 0;
      }
      .grid-list {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .grid-list li {
        padding: 10px 11px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .grid-list li:last-child {
        border-bottom: 0;
      }
    `,
  ],
})
export class DisplaySection {
  protected readonly asOf = elevenFortySix();

  private readonly pool = ['env:prod', 'site:dc2', 'backup:daily', 'owner:ops', 'tier:gold'];
  protected readonly tags = signal(['env:prod', 'site:dc2', 'backup:daily']);
  protected readonly picks = signal(0);
  protected removeTag(tag: string): void {
    this.tags.update((list) => list.filter((t) => t !== tag));
  }
  protected addTag(): void {
    const next = this.pool.find((t) => !this.tags().includes(t));
    if (next) this.tags.update((list) => [...list, next]);
  }

  protected readonly manyTags = [
    'env:prod',
    'site:dc2',
    'app:billing',
    'owner:dba',
    'backup:daily',
    'patch:ring-2',
    'tier:gold',
    'cost-center:4410',
    'os:windows-2025',
    'sql:2022',
    'ha:always-on',
    'dr:dc3',
  ];

  protected readonly states: { state: NaifStatus | NaifStatusExtra; words: string }[] = [
    { state: 'neutral', words: 'Template' },
    { state: 'success', words: 'Running' },
    { state: 'accent', words: 'Saved' },
    { state: 'pending', words: 'Pending apply' },
    { state: 'off', words: 'Off' },
    { state: 'warning', words: 'Watch' },
    { state: 'critical', words: 'Degraded' },
    { state: 'unknown', words: 'Unknown' },
  ];

  protected readonly objects: {
    object: string;
    source: string;
    state: NaifStatus | NaifStatusExtra;
    shown: string;
  }[] = [
    { object: 'VM', source: 'Running', state: 'success', shown: 'Running' },
    { object: 'VM', source: 'Paused', state: 'warning', shown: 'Paused' },
    { object: 'VM', source: 'Off', state: 'off', shown: 'Off' },
    { object: 'VM', source: 'Saved', state: 'accent', shown: 'Saved' },
    { object: 'Host', source: 'Paused (drain)', state: 'accent', shown: 'Paused · drained' },
    {
      object: 'CSV',
      source: 'Online, redirected access',
      state: 'warning',
      shown: 'Redirected I/O',
    },
    { object: 'Cluster', source: 'Node lost, no N+1', state: 'critical', shown: 'Degraded' },
    { object: 'Any', source: 'Last seen > 3 × poll', state: 'unknown', shown: 'Unknown' },
  ];

  protected readonly dotStatuses: NaifStatus[] = [
    'neutral',
    'accent',
    'success',
    'warning',
    'critical',
  ];

  protected readonly dotHosts: { name: string; status: NaifStatus; label: string }[] = [
    { name: 'HV-DC2-N01', status: 'success', label: 'Up' },
    { name: 'HV-DC2-N02', status: 'accent', label: 'Paused, drained' },
    { name: 'HV-DC2-N03', status: 'warning', label: 'Memory 81%' },
    { name: 'HV-DC2-N04', status: 'critical', label: 'Unreachable' },
  ];

  protected readonly hosts = [
    { name: 'HV-DC2-N01', cpu: 34 },
    { name: 'HV-DC2-N02', cpu: 61 },
    { name: 'HV-DC2-N03', cpu: 78 },
    { name: 'HV-DC2-N04', cpu: 0.4 },
  ];
}
