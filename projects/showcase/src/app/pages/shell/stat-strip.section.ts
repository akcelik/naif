import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NaifStat, NaifStatStrip } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** One decimal, always: "2.0 pts". */
export const ONE_DECIMAL: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};

/** §10's stat strip: the page's own summary, cells parted by one shared line. */
@Component({
  selector: 'app-stat-strip-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Demo, ApiTable, NaifStatStrip, NaifStat],
  template: `
    <section class="component" id="stat-strip" aria-labelledby="stat-strip-h">
      <div class="component__label nf-cetvel" lang="en">§10 · Stat strip</div>
      <h2 id="stat-strip-h" class="component__title">Stat strip</h2>
      <p class="component__lead">
        Sayfanın kendi özeti: altı ölçü, zeminin üstünde, aralarında yalnız bir çizgi. Hücreler o
        çizgiyi paylaşır; şerit başka bir nesne değil sayfanın kendi bilgisidir, bu yüzden kâğıda
        çıkmaz. Değer bir sayı ya da kısa bir durumdur ("4 of 4 ready"); alt satır ona bağlam verir
        ("18.9 TB until the 80% limit"). Değer yalnız normalin dışındaysa ya da özellikle iyiyse
        renk alır. Eski bir değer hiçbir zaman sağlıklı görünmez: griye döner, yanına kesik halka ve
        son bakılan saat konur.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Hücre</b>iç boşluk 16 22 18, her satırın ilk hücresinde sol 0; LABEL / değer 22/600
          (<code>type-value</code>) / alt satır 12.5 <code>text-tertiary</code>, aralık 3
        </p>
        <p class="nf-note">
          <b>Çizgi</b>ortak çizgi: <code>gap: 1px</code> altında <code>line-rule</code>; üstte ve
          altta <code>line-rule</code>; sheet yok
        </p>
        <p class="nf-note">
          <b>Kolon</b>6; şeridin kendisi 1080 px ve altındaysa 3, 620 px ve altındaysa 2 (container
          query). Sayı bölünmüyorsa son hücre satırı doldurur, gri leke kalmaz
        </p>
        <p class="nf-note">
          <b>Renk</b>değer <code>status-ok</code>, <code>status-watch</code>,
          <code>status-critical</code>; eski veri <code>text-tertiary</code>, kesik halka, "as of"
        </p>
        <p class="nf-note">
          <b>Sayı</b><code>Intl.NumberFormat</code>; birim ayrı span, 400,
          <code>text-tertiary</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §10, §6, §9, §19</p>
      </div>

      <app-demo
        letter="A"
        heading="Özet"
        description="Bir birim grubunun altı ölçüsü. Volumes özellikle iyi olduğu için yeşil, Storage QoS bir bakış istediği için kehribar; geri kalanı sessiz. Fullest'in alt satırı bir CSV'nin adıdır, mono."
      >
        <ng-template>
          <naif-stat-strip aria-label="Volume group summary">
            <div
              naif-stat
              label="Volumes"
              value="4 of 4 ready"
              status="success"
              description="all online"
            ></div>
            <div
              naif-stat
              label="Used"
              [value]="1.1"
              unit="%"
              description="276 GB of 24.0 TB"
            ></div>
            <div
              naif-stat
              label="Free"
              [value]="23.7"
              unit="TB"
              description="18.9 TB until the 80% limit"
            ></div>
            <div
              naif-stat
              label="Fullest"
              [value]="2.4"
              unit="%"
              description="DC2.CSV.Prd.Int.T01.L001"
              descriptionMono
            ></div>
            <div
              naif-stat
              label="Spread"
              [value]="2"
              unit="pts"
              [format]="oneDecimal"
              description="fullest − emptiest"
            ></div>
            <div
              naif-stat
              label="Storage QoS"
              value="None"
              status="warning"
              description="no policy assigned"
            ></div>
          </naif-stat-strip>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Renk ve eski veri"
        description="Özellikle iyi, eşiği aşan, kritik ve eski. Rengi olmayan bir sayı durumunu ekran okuyucuya sözle de söyler. Son değer üç yoklamadır gelmedi: tonu ne olursa olsun griye döner, yanında kesik halka ve saat durur; saatin UTC karşılığı ipucundadır."
      >
        <ng-template>
          <naif-stat-strip aria-label="Tones and stale data">
            <div
              naif-stat
              label="Nodes"
              value="4 of 4 up"
              status="success"
              description="N+1 holds"
            ></div>
            <div
              naif-stat
              label="CPU"
              [value]="71.4"
              unit="%"
              status="warning"
              statusLabel="Watch"
              description="guardrail 70%"
            ></div>
            <div
              naif-stat
              label="Quorum"
              value="Degraded"
              status="critical"
              description="witness unreachable · 14:20"
            ></div>
            <div
              naif-stat
              label="IOPS"
              [value]="18400"
              status="success"
              stale
              [asOf]="lastPoll"
              description="read + write"
            ></div>
          </naif-stat-strip>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dar sütunlarda"
        description="Aynı altı ölçü 900 px'lik bir sütunda üç, 480 px'lik bir sütunda iki kolon olur; şerit ekranı değil kendi genişliğini ölçer. En altta beş ölçü: üçe bölünmediği için son hücre satırını doldurur, gri leke kalmaz."
      >
        <ng-template>
          <div class="widths">
            <div class="width width--900">
              <p class="nf-label width__name">900 px</p>
              <ng-container *ngTemplateOutlet="six; context: { name: 'Summary at 900 px' }" />
            </div>
            <div class="width width--480">
              <p class="nf-label width__name">480 px</p>
              <ng-container *ngTemplateOutlet="six; context: { name: 'Summary at 480 px' }" />
            </div>
            <div class="width width--900">
              <p class="nf-label width__name" lang="tr">900 px · beş ölçü</p>
              <naif-stat-strip aria-label="Five measures at 900 px">
                <div
                  naif-stat
                  label="Volumes"
                  value="4 of 4 ready"
                  status="success"
                  description="all online"
                ></div>
                <div
                  naif-stat
                  label="Used"
                  [value]="1.1"
                  unit="%"
                  description="276 GB of 24.0 TB"
                ></div>
                <div naif-stat label="Free" [value]="23.7" unit="TB" description="of 24.0 TB"></div>
                <div naif-stat label="Fullest" [value]="2.4" unit="%" description="Volume3"></div>
                <div
                  naif-stat
                  label="Storage QoS"
                  value="None"
                  status="warning"
                  description="no policy"
                ></div>
              </naif-stat-strip>
            </div>
          </div>
          <ng-template #six let-name="name">
            <naif-stat-strip [aria-label]="name">
              <div
                naif-stat
                label="Volumes"
                value="4 of 4 ready"
                status="success"
                description="all online"
              ></div>
              <div
                naif-stat
                label="Used"
                [value]="1.1"
                unit="%"
                description="276 GB of 24.0 TB"
              ></div>
              <div
                naif-stat
                label="Free"
                [value]="23.7"
                unit="TB"
                description="18.9 TB to the limit"
              ></div>
              <div naif-stat label="Fullest" [value]="2.4" unit="%" description="Volume3"></div>
              <div
                naif-stat
                label="Spread"
                [value]="2"
                unit="pts"
                [format]="oneDecimal"
                description="fullest − emptiest"
              ></div>
              <div
                naif-stat
                label="Storage QoS"
                value="None"
                status="warning"
                description="no policy"
              ></div>
            </naif-stat-strip>
          </ng-template>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStatStrip"
        [rows]="[
          ['aria-label', 'string', 'Summary', 'Grubun adı'],
          ['<div naif-stat>', 'içerik', '—', 'Hücreler; dl içinde dt + dd'],
        ]"
      />
      <app-api-table
        of="NaifStat"
        [rows]="[
          ['label', 'string', '—', 'LABEL (zorunlu)'],
          ['value', 'number | string', '—', 'Sayı Intl ile; kısa durum olduğu gibi; yoksa içerik'],
          ['unit', 'string', '—', 'Ayrı span, 400 text-tertiary; yalın % boşluksuz'],
          ['format', 'Intl.NumberFormatOptions', '{ maximumFractionDigits: 1 }', 'Sayının biçimi'],
          ['status', 'neutral | accent | success | warning | critical', 'neutral', 'Değerin rengi'],
          ['statusLabel', 'string', '—', 'Rengin söylediği, ekran okuyucuya sözle'],
          [
            'description · descriptionMono',
            'string · boolean',
            '— · false',
            'Alt satır; ad ise mono',
          ],
          ['stale', 'boolean', 'false', 'Eski veri: gri, kesik halka, as of'],
          ['asOf', 'Date | string', '—', 'Son gözlem; kullanıcının saatinde, UTC ipucunda'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .widths {
        display: flex;
        flex-direction: column;
        gap: 40px;
      }
      .width--900 {
        max-width: 900px;
      }
      .width--480 {
        max-width: 480px;
      }
      .width__name {
        margin-bottom: 10px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class StatStripSection {
  protected readonly oneDecimal = ONE_DECIMAL;
  protected readonly lastPoll = new Date(Date.UTC(2026, 11, 2, 8, 46, 0));
}
