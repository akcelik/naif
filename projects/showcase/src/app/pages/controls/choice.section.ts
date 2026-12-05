import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  NaifCheckbox,
  NaifControlDescription,
  NaifRadio,
  NaifRadioGroup,
  NaifSegmented,
  NaifSegmentedOption,
  NaifToggle,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One cell of a state matrix: what the control is told, and what is forced for the docs. */
interface State {
  id: string;
  label: string;
  /** The caption's language, when it is not the panel's English. */
  lang?: string;
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  reason?: string;
  force?: string;
}

const REASON = 'Requires Compute Operator role';

/**
 * The choice controls of spec §8 (as revised by K-8): checkbox, radio,
 * toggle and segmented — one section each, on the controls page.
 */
@Component({
  selector: 'app-choice-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifCheckbox,
    NaifControlDescription,
    NaifRadioGroup,
    NaifRadio,
    NaifToggle,
    NaifSegmented,
  ],
  template: `
    <section class="component" id="checkbox" aria-labelledby="checkbox-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Checkbox</div>
      <h2 id="checkbox-h" class="component__title">Checkbox</h2>
      <p class="component__lead">
        Checkbox bir plaka üzerinde bir işarettir: 16 px bir kutu, butonun plakasından bir ton koyu,
        kenarsız. Seçiliyken üzerinde 1.5 kalınlıkta bir onay işareti, kısmen seçiliyken 8 × 1.5 bir
        çubuk belirir. Kutu ve etiketi tek bir satır, tek bir hedeftir; işaretçi geldiğinde satır
        plaka tonunu alır. Yetkisiz bir ayar gizlenmez: odaklanabilir kalır, nedenini söyler ve
        değişmez.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>16 × 16 kutu; etiketiyle tek tıklama satırı</p>
        <p class="nf-note">
          <b>İşaret</b>onay 1.5 px <code>text-primary</code>, plakaya karşı ≥ 3:1
        </p>
        <p class="nf-note"><b>Yapı</b>native <code>input</code>, <code>appearance: none</code></p>
      </div>
      <app-demo
        letter="A"
        heading="Durumlar"
        description="Her hücre bir durum. Hover ve odak burada data-naif-state ile sabitlendi; gerçek kullanımda işaretçi ve klavye verir. Odak halkası yalnız klavyede görünür."
      >
        <ng-template>
          <div class="states states--rows">
            @for (s of checkboxStates; track s.id) {
              <div class="state">
                <span class="state__name" [attr.lang]="s.lang ?? null">{{ s.label }}</span>
                <naif-checkbox
                  [checked]="!!s.checked"
                  [indeterminate]="!!s.indeterminate"
                  [disabled]="!!s.disabled"
                  [disabledReason]="s.reason ?? ''"
                  [attr.data-naif-state]="s.force ?? null"
                  >Live migrate on maintenance</naif-checkbox
                >
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Hepsini seç"
        description="Üstteki kutu alttakilerin toplamını söyler: hepsi seçiliyse onay, bir kısmı seçiliyse çubuk. Çubuktayken tıklamak hepsini seçer."
      >
        <ng-template>
          <div class="list">
            <naif-checkbox
              [checked]="allHosts()"
              [indeterminate]="someHosts()"
              (checkedChange)="setAllHosts($event)"
              >All hosts in CL-PRD-01</naif-checkbox
            >
            <div class="list__children">
              @for (h of hosts(); track h.name; let i = $index) {
                <naif-checkbox [checked]="h.on" (checkedChange)="setHost(i, $event)"
                  ><span class="mono">{{ h.name }}</span></naif-checkbox
                >
              }
            </div>
          </div>
          <p class="readout readout--rows">
            <span class="readout__key">selected</span> {{ selectedHosts() }} / {{ hosts().length }}
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Açıklamalı"
        description="Açıklama sözün altında sessiz bir satırdır ve adın ardından okunur. Biçimli bir açıklama naifControlDescription ile içeri konur: aynı yerde, aynı bağla. Görünür sözü olmayan kutunun adını ariaLabel verir."
      >
        <ng-template>
          <div class="list">
            <naif-checkbox [(checked)]="backupLogs" description="Kept for 30 days, then pruned."
              >Back up the logs</naif-checkbox
            >
            <naif-checkbox [(checked)]="firewall"
              >Open the cluster ports
              <span naifControlDescription
                >The cluster networks and the <strong>host firewall</strong> rules.</span
              ></naif-checkbox
            >
            <naif-checkbox ariaLabel="Select HV-DC1-N01" [(checked)]="rowPicked" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifCheckbox"
        [rows]="[
          ['checked', 'boolean (model)', 'false', '[(checked)], ngModel ya da formControl'],
          [
            'indeterminate',
            'boolean (model)',
            'false',
            'Çubuk çizer, native indeterminate’i de kurar; bir tıklama temizler',
          ],
          ['disabled', 'boolean', 'false', 'Native disabled'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odaklanabilir kalır, değişmez',
          ],
          ['ariaLabel', 'string', '—', 'Görünür etiket yokken (datagrid satırı); aria-label da'],
          ['description', 'string', '—', 'Sözün altında sessiz satır; adın ardından okunur'],
          ['[naifControlDescription]', 'öğe', '—', 'Biçimli açıklama; description’ın yerinde'],
          ['tabIndex', 'number | null', 'null', '-1: tuşları çevresi tutar (grid)'],
          ['aria-describedby', 'string', '—', 'Sayfanın kendi açıklaması; native input’a geçer'],
        ]"
      />
    </section>

    <section class="component" id="radio" aria-labelledby="radio-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Radio</div>
      <h2 id="radio-h" class="component__title">Radio</h2>
      <p class="component__lead">
        Radio checkbox’ın akrabasıdır: 16 px yuvarlak bir plaka, seçiliyken içinde 6 px bir nokta.
        Grup bir radiogroup’tur ve değeri tutar; radiolar native’dir ve aynı adı paylaşır. Böylece
        ok tuşları platformun yaptığı gibi gezer ve seçer, Tab bir kez durur.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>16 px daire plaka; içte 6 px nokta</p>
        <p class="nf-note">
          <b>Yapı</b>native radio, <code>radiogroup</code>; ok tuşları tarayıcının
        </p>
      </div>
      <app-demo
        letter="A"
        heading="Durumlar"
        description="Her hücre tek radioluk bir grup. Hover ve odak data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="states states--rows">
            @for (s of radioStates; track s.id) {
              <div class="state">
                <span class="state__name" [attr.lang]="s.lang ?? null">{{ s.label }}</span>
                <naif-radio-group
                  [ariaLabel]="'Migration, ' + s.label"
                  [value]="s.checked ? 'live' : null"
                  [disabled]="!!s.disabled"
                >
                  <naif-radio
                    value="live"
                    [disabledReason]="s.reason ?? ''"
                    [attr.data-naif-state]="s.force ?? null"
                    >Live migration</naif-radio
                  >
                </naif-radio-group>
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Bir grup"
        description="Ok tuşları seçimi taşır. Yetkisiz seçenek odak alır ve nedenini söyler, ama seçim ona geçmez."
      >
        <ng-template>
          <naif-radio-group ariaLabel="Migration" [(value)]="migration">
            <naif-radio value="live" description="The VM keeps running while it moves."
              >Live migration</naif-radio
            >
            <naif-radio value="quick" description="The VM is saved, moved and resumed."
              >Quick migration</naif-radio
            >
            <naif-radio
              value="storage"
              disabled
              disabledReason="Requires Hyper-V Administrator role"
              >Storage migration</naif-radio
            >
          </naif-radio-group>
          <p class="readout readout--rows">
            <span class="readout__key">value</span> {{ migration() }}
          </p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Kartlar"
        description="variant='card' her seçeneği bir karo yapar: kenarsız bir plaka, ikonuna ve bir cümlesine yer var. Karonun tamamı tek hedeftir; işaretçiyle koyulaşır, seçilince accent’in soluk plakasını alır. Sığdığı kadar yan yana durur, sonra alt alta geçer; yine tek bir native radio grubudur."
      >
        <ng-template>
          <naif-radio-group ariaLabel="Placement" variant="card" [(value)]="placement">
            <naif-radio value="any" icon="host" description="The least-loaded node takes it."
              >Any host</naif-radio
            >
            <naif-radio value="preferred" icon="cl"
              >Preferred owners
              <span naifControlDescription
                >The first of the <strong>owner list</strong> that is up.</span
              ></naif-radio
            >
            <naif-radio
              value="pinned"
              icon="pin"
              description="It stays where it is."
              disabled
              disabledReason="Requires Hyper-V Administrator role"
              >Pinned</naif-radio
            >
          </naif-radio-group>
          <p class="readout"><span class="readout__key">value</span> {{ placement() }}</p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifRadioGroup"
        [rows]="[
          [
            'radio-group · value',
            'T | null (model)',
            'null',
            '[(value)], ngModel ya da formControl',
          ],
          ['radio-group · ariaLabel', 'string', '—', 'Grubun adı; aria-label da olur'],
          ['radio-group · variant', 'default | card', 'default', 'card: her seçenek bir karo'],
          ['radio-group · name', 'string', 'benzersiz', 'Radioların ortak native adı'],
          ['radio-group · disabled', 'boolean', 'false', 'Bütün radiolar native disabled'],
          [
            'radio · value',
            'T',
            '— (zorunlu)',
            'Seçilince grubun değeri, türüyle: [value]=“2” sayı verir; === ile eşleşir',
          ],
          ['radio · description', 'string', '—', 'Sözün altında sessiz satır'],
          ['radio · [naifControlDescription]', 'öğe', '—', 'Biçimli açıklama'],
          ['radio · icon', 'ikon adı', '—', 'Yalnız kartta, sözün önünde'],
          ['radio · disabled', 'boolean', 'false', 'Native disabled'],
          [
            'radio · disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; seçim ona geçmez',
          ],
        ]"
      />
    </section>

    <section class="component" id="toggle" aria-labelledby="toggle-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Toggle</div>
      <h2 id="toggle-h" class="component__title">Toggle</h2>
      <p class="component__lead">
        Toggle hemen etkili olan bir ayardır: 30 × 16 bir iz ve üzerinde 10 px kare bir düğme.
        Kapalıyken düğme başta ve sessiz mürekkepte; açıkken sonda, accent’te, iz de accent’in soluk
        tonunda. Düğme anında yer değiştirir, hiçbir şey kaymaz. Native bir checkbox’tır,
        role="switch" taşır.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>30 × 16 iz; 10 × 10 düğme, 3 px içeride</p>
        <p class="nf-note">
          <b>Açık</b>iz <code>fill-accent-plate-hover</code>, düğme <code>accent</code>; anında yer
          değiştirir
        </p>
        <p class="nf-note"><b>Yapı</b>native checkbox, <code>role="switch"</code></p>
      </div>
      <app-demo
        letter="A"
        heading="Durumlar"
        description="Hover ve odak data-naif-state ile sabitlendi. Pasifken düğmenin yeri açık ile kapalıyı ayırmaya devam eder."
      >
        <ng-template>
          <div class="states states--rows">
            @for (s of toggleStates; track s.id) {
              <div class="state">
                <span class="state__name" [attr.lang]="s.lang ?? null">{{ s.label }}</span>
                <naif-toggle
                  [checked]="!!s.checked"
                  [disabled]="!!s.disabled"
                  [disabledReason]="s.reason ?? ''"
                  [attr.data-naif-state]="s.force ?? null"
                  >Live migrate on maintenance</naif-toggle
                >
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Ayarlar"
        description="Etiket de tıklanır; açıklama satırı adın ardından okunur. Yetkisiz ayar yerinde durur ve nedenini söyler."
      >
        <ng-template>
          <div class="list">
            <naif-toggle
              [(checked)]="liveMigrate"
              description="Running VMs move before the host enters maintenance."
              >Live migrate on maintenance</naif-toggle
            >
            <naif-toggle [(checked)]="autoRemediate">Auto-remediate</naif-toggle>
            <naif-toggle
              [checked]="true"
              disabled
              disabledReason="Requires Hyper-V Administrator role"
              >Maintenance window</naif-toggle
            >
          </div>
          <p class="readout readout--rows">
            <span class="readout__key">live migrate</span> {{ liveMigrate() ? 'on' : 'off' }}
            <span class="readout__key">auto-remediate</span> {{ autoRemediate() ? 'on' : 'off' }}
          </p>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifToggle"
        [rows]="[
          ['checked', 'boolean (model)', 'false', '[(checked)], ngModel ya da formControl'],
          ['disabled', 'boolean', 'false', 'Native disabled'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: aria-disabled + Naif tooltip; odaklanabilir kalır, değişmez',
          ],
          ['ariaLabel', 'string', '—', 'Görünür etiket yokken; aria-label da'],
          ['description', 'string', '—', 'Sözün altında sessiz satır; adın ardından okunur'],
          ['[naifControlDescription]', 'öğe', '—', 'Biçimli açıklama'],
          ['aria-describedby', 'string', '—', 'Sayfanın kendi açıklaması; native input’a geçer'],
        ]"
      />
    </section>

    <section class="component" id="segmented" aria-labelledby="segmented-h">
      <div class="component__label nf-cetvel" lang="en">§8 · Segmented</div>
      <h2 id="segmented-h" class="component__title">Segmented</h2>
      <p class="component__lead">
        Segmented iki ila dört seçenekten birini seçtirir: yan yana plakalar, aralarında bir kıl
        payı zemin, kenar yok. Seçili plaka accent’in soluk tonunu, yazısı accent’i alır; alt çizgi
        yok. İsteğe bağlı sayaç mono yazılır, glif sözün önüne çizilir. Arkasında native radiolar
        vardır: ok tuşları seçer, formlar değeri okur.
      </p>
      <div class="component__notes">
        <p class="nf-note"><b>Ölçü</b>30 px; parçalar arasında 1 px zemin</p>
        <p class="nf-note"><b>Seçili</b><code>fill-accent-plate</code>, <code>accent</code> 500</p>
        <p class="nf-note"><b>Yapı</b>native radio, <code>radiogroup</code></p>
        <p class="nf-note"><b>Glif</b>14 px, sözün mürekkebinde; yalnız glifte plaka 30 × 30</p>
        <p class="nf-note">
          <b>Daire</b><code>round</code>: 30 px daire, 4 px ara; plaka yalnız imleçle belirir
        </p>
      </div>
      <app-demo
        letter="A"
        heading="Durumlar"
        description="Hover seçilinin yanındaki bölümde, odak seçili bölümde data-naif-state ile sabitlendi. Odak bir çizgi değil, plakanın çevresinde soluk bir hâledir."
      >
        <ng-template>
          <div class="states">
            @for (s of segmentedStates; track s.id) {
              <div class="state">
                <span class="state__name" [attr.lang]="s.lang ?? null">{{ s.label }}</span>
                <naif-segmented
                  [ariaLabel]="'Range, ' + s.label"
                  [options]="ranges"
                  value="week"
                  [disabled]="!!s.disabled"
                  [attr.data-naif-state]="s.force ?? null"
                />
              </div>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Sayaçlarla"
        description="Bir filtre: her bölüm kaç nesne gösterdiğini söyler. Sayaç mono ve üçüncül mürekkepte; sayı yerel biçimle yazılır."
      >
        <ng-template>
          <naif-segmented ariaLabel="Filter by status" [options]="filters" [(value)]="filter" />
          <p class="readout"><span class="readout__key">value</span> {{ filter() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="İki, üç, dört seçenek"
        description="Dörtten fazlası bir select’tir."
      >
        <ng-template>
          <div class="list list--gap">
            <naif-segmented ariaLabel="View" [options]="views" [(value)]="view" />
            <naif-segmented ariaLabel="Range" [options]="ranges" [(value)]="range" />
            <naif-segmented ariaLabel="Window" [options]="windows" [(value)]="timeWindow" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Yetkisiz bölüm"
        description="Bir bölüm ya da bütün kontrol yetki dışında kalabilir: yerinde durur, odak alır, nedenini Naif tooltip’inde söyler ve seçilmez. Ok tuşu ona varınca seçim geri döner."
      >
        <ng-template>
          <div class="list list--gap">
            <naif-segmented ariaLabel="Scope" [options]="scopes" [(value)]="scope" />
            <naif-segmented
              ariaLabel="Retention"
              [options]="retentions"
              value="30"
              disabled
              disabledReason="Requires Backup Admin role"
            />
          </div>
          <p class="readout"><span class="readout__key">scope</span> {{ scope() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Gliflerle"
        description="Glif sözün önünde, sözün mürekkebinde: seçilince accent’i, yetkisizken soluk mürekkebi alır. Dar bir yerde iconOnly yalnız glifi bırakır; söz radionun adı olarak kalır, göze Naif tooltip’inde söylenir. Vitrinin üst çubuğundaki tema anahtarı da budur: 520 px altında yalnız güneş, ay ve ekran."
      >
        <ng-template>
          <div class="list list--gap">
            <naif-segmented ariaLabel="View" [options]="layouts" [(value)]="layout" />
            <naif-segmented
              ariaLabel="View, glyphs only"
              iconOnly
              [options]="layouts"
              [(value)]="layout"
            />
          </div>
          <p class="readout"><span class="readout__key">value</span> {{ layout() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Daireler"
        description="Vitrinin üst çubuğundaki ayarlar: tema ve yoğunluk. Her glif bir daire; daire radionun kendi biçimidir. Dururken yalnız glif görünür; imleç gelince plaka butondaki gibi yavaşça belirir, gidince söner. Seçili daire accent’in soluk tonunu taşır, sözler tooltip’tedir. İkinci satırda hover ve odak data-naif-state ile sabitlendi; üçüncüsü yetkisiz."
      >
        <ng-template>
          <div class="list list--gap" lang="tr">
            <div class="list list--row">
              <naif-segmented
                ariaLabel="Tema"
                iconOnly
                round
                [options]="themes"
                [(value)]="themeDemo"
              />
              <naif-segmented
                ariaLabel="Yoğunluk"
                iconOnly
                round
                [options]="densities"
                [(value)]="densityDemo"
              />
            </div>
            <div class="list list--row">
              <naif-segmented
                ariaLabel="Tema, hover"
                iconOnly
                round
                [options]="themes"
                value="light"
                data-naif-state="hover"
              />
              <naif-segmented
                ariaLabel="Tema, odak"
                iconOnly
                round
                [options]="themes"
                value="light"
                data-naif-state="focus"
              />
            </div>
            <naif-segmented
              ariaLabel="Tema, yetkisiz"
              iconOnly
              round
              [options]="themes"
              value="light"
              disabled
              disabledReason="Tema yönetici tarafından sabitlendi"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="G"
        heading="Üç boy, blok, haber olan sayaç"
        description="size kontrollerin üç boyudur: sm 28 px araç çubuğunda, md 30 px, lg 40 px dokunmatikte. block plakaları bulunduğu genişliğe eşit paylarla yayar. Sayaç kendisi haber olduğunda durumunun rengini alır (countStatus); countLabel sayının adını söyler: “Failed, 3 runs”."
      >
        <ng-template>
          <div class="list list--gap">
            <naif-segmented ariaLabel="Range, small" size="sm" [options]="ranges" value="week" />
            <naif-segmented ariaLabel="Range, medium" [options]="ranges" value="week" />
            <naif-segmented ariaLabel="Range, large" size="lg" [options]="ranges" value="week" />
            <div class="block">
              <naif-segmented ariaLabel="Runs" block [options]="runs" [(value)]="run" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSegmented"
        [rows]="[
          [
            'options',
            '{ value, label, icon?, count?, countStatus?, countLabel?, status?, disabled?, disabledReason? }[]',
            '[]',
            'İki ila dört bölüm; değer türünü korur',
          ],
          ['value', 'T | null (model)', 'null', '[(value)], ngModel ya da formControl'],
          ['ariaLabel', 'string', '—', 'Grubun adı; aria-label da olur'],
          ['size', 'sm | md | lg', 'md', 'Plaka 28 · 30 · 40 px'],
          ['block', 'boolean', 'false', 'Plakalar genişliği eşit paylaşır'],
          ['name', 'string', 'benzersiz', 'Radioların ortak native adı'],
          ['disabled', 'boolean', 'false', 'Bütün bölümler native disabled'],
          [
            'disabledReason',
            'string',
            '—',
            'disabled iken: bütün bölümler aria-disabled + Naif tooltip; değer kalır',
          ],
          [
            'iconOnly',
            'boolean',
            'false',
            'İkonlu bölümler yalnız glif; söz ad olarak kalır, tooltip’te görünür',
          ],
          [
            'round',
            'boolean',
            'false',
            'iconOnly ile: glifler daire, plaka yalnız imleçle belirir (K-33)',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .states {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 20px 16px;
      }
      .state {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        min-width: 0;
      }
      .state__name {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .list {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      .list--gap {
        gap: 14px;
      }
      .list--row {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 14px 16px;
      }
      .block {
        width: 100%;
        max-width: 420px;
      }
      .list__children {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        padding-left: 24px;
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .readout {
        margin: 14px 0 0;
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      /* checkbox, radio and toggle rows carry 8px of padding for their hover
         plate; captions and readouts line up with the box, not the plate */
      .states--rows .state__name,
      .readout--rows {
        padding-left: 8px;
      }
      .readout__key {
        color: var(--nf-text-tertiary);
      }
      .readout__key:not(:first-child) {
        margin-left: 14px;
      }
      @media (max-width: 1080px) {
        .states {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `,
  ],
})
export class ChoiceSection {
  protected readonly checkboxStates: State[] = [
    { id: 'unchecked', label: 'Unchecked' },
    { id: 'checked', label: 'Checked', checked: true },
    { id: 'indeterminate', label: 'Indeterminate', indeterminate: true },
    { id: 'hover', label: 'Hover', force: 'hover' },
    { id: 'focus', label: 'Focus', checked: true, force: 'focus' },
    { id: 'disabled', label: 'Disabled', disabled: true },
    { id: 'disabled-checked', label: 'Disabled · checked', checked: true, disabled: true },
    { id: 'reason', label: 'Yetkisiz', lang: 'tr', checked: true, disabled: true, reason: REASON },
  ];
  protected readonly radioStates: State[] = [
    { id: 'unchecked', label: 'Unchecked' },
    { id: 'checked', label: 'Checked', checked: true },
    { id: 'hover', label: 'Hover', force: 'hover' },
    { id: 'focus', label: 'Focus', checked: true, force: 'focus' },
    { id: 'disabled', label: 'Disabled', disabled: true },
    { id: 'disabled-checked', label: 'Disabled · checked', checked: true, disabled: true },
    { id: 'reason', label: 'Yetkisiz', lang: 'tr', disabled: true, reason: REASON },
  ];
  protected readonly toggleStates: State[] = [
    { id: 'off', label: 'Off' },
    { id: 'on', label: 'On', checked: true },
    { id: 'hover', label: 'Hover', force: 'hover' },
    { id: 'focus', label: 'Focus', checked: true, force: 'focus' },
    { id: 'disabled', label: 'Disabled', disabled: true },
    { id: 'disabled-on', label: 'Disabled · on', checked: true, disabled: true },
    { id: 'reason', label: 'Yetkisiz', lang: 'tr', checked: true, disabled: true, reason: REASON },
  ];
  protected readonly segmentedStates: State[] = [
    { id: 'rest', label: 'Rest' },
    { id: 'hover', label: 'Hover', force: 'hover' },
    { id: 'focus', label: 'Focus', force: 'focus' },
    { id: 'disabled', label: 'Disabled', disabled: true },
  ];

  // B · select all
  protected readonly hosts = signal([
    { name: 'HV-DC1-N01', on: true },
    { name: 'HV-DC1-N02', on: false },
    { name: 'HV-DC1-N03', on: true },
  ]);
  protected readonly selectedHosts = computed(() => this.hosts().filter((h) => h.on).length);
  protected readonly allHosts = computed(() => this.selectedHosts() === this.hosts().length);
  protected readonly someHosts = computed(() => this.selectedHosts() > 0 && !this.allHosts());
  protected setAllHosts(on: boolean): void {
    this.hosts.update((hosts) => hosts.map((h) => ({ ...h, on })));
  }
  protected setHost(index: number, on: boolean): void {
    this.hosts.update((hosts) => hosts.map((h, i) => (i === index ? { ...h, on } : h)));
  }

  protected readonly migration = signal<string | null>('live');
  protected readonly placement = signal<string | null>('any');
  protected readonly backupLogs = signal(true);
  protected readonly firewall = signal(false);
  protected readonly rowPicked = signal(false);
  protected readonly liveMigrate = signal(true);
  protected readonly autoRemediate = signal(false);

  protected readonly ranges: NaifSegmentedOption<string>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  protected readonly views: NaifSegmentedOption<string>[] = [
    { value: 'list', label: 'List' },
    { value: 'map', label: 'Map' },
  ];
  protected readonly windows: NaifSegmentedOption<string>[] = [
    { value: '1h', label: '1 h' },
    { value: '24h', label: '24 h' },
    { value: '7d', label: '7 d' },
    { value: '30d', label: '30 d' },
  ];
  protected readonly filters: NaifSegmentedOption<string>[] = [
    { value: 'all', label: 'All', count: 1284 },
    { value: 'warning', label: 'Warning', count: 3 },
    { value: 'critical', label: 'Critical', count: 1 },
  ];
  protected readonly filter = signal<string | null>('all');
  protected readonly runs: NaifSegmentedOption<string>[] = [
    { value: 'all', label: 'All', count: 214, countLabel: (n) => `${n} runs` },
    {
      value: 'running',
      label: 'Running',
      count: 2,
      countStatus: 'accent',
      countLabel: (n) => `${n} runs`,
    },
    {
      value: 'failed',
      label: 'Failed',
      count: 3,
      countStatus: 'critical',
      countLabel: (n) => `${n} runs`,
    },
  ];
  protected readonly run = signal<string | null>('all');
  protected readonly scopes: NaifSegmentedOption<string>[] = [
    { value: 'mine', label: 'My VMs' },
    { value: 'team', label: 'Team' },
    { value: 'all', label: 'All tenants', disabled: true, disabledReason: 'Requires Auditor role' },
  ];
  protected readonly scope = signal<string | null>('mine');
  protected readonly retentions: NaifSegmentedOption<string>[] = [
    { value: '7', label: '7 days' },
    { value: '30', label: '30 days' },
    { value: '90', label: '90 days' },
  ];
  protected readonly layouts: NaifSegmentedOption<string>[] = [
    { value: 'table', label: 'Table', icon: 'list-view' },
    { value: 'cards', label: 'Cards', icon: 'grid' },
    {
      value: 'map',
      label: 'Map',
      icon: 'globe',
      disabled: true,
      disabledReason: 'Requires the topology module',
    },
  ];
  protected readonly layout = signal<string | null>('table');
  protected readonly themes: NaifSegmentedOption<string>[] = [
    { value: 'light', label: 'Şems', icon: 'sun' },
    { value: 'dark', label: 'Kamer', icon: 'moon' },
    { value: 'system', label: 'Sistem', icon: 'monitor' },
  ];
  protected readonly themeDemo = signal<string | null>('light');
  protected readonly densities: NaifSegmentedOption<string>[] = [
    { value: 'comfortable', label: 'Rahat', icon: 'density-comfortable' },
    { value: 'compact', label: 'Sık', icon: 'density-compact' },
  ];
  protected readonly densityDemo = signal<string | null>('comfortable');
  protected readonly view = signal<string | null>('list');
  protected readonly range = signal<string | null>('week');
  protected readonly timeWindow = signal<string | null>('24h');
}
