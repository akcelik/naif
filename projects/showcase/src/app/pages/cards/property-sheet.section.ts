import { ChangeDetectionStrategy, Component, LOCALE_ID, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifProperty,
  NaifPropertyAction,
  NaifPropertyGrid,
  NaifPropertySheet,
  NaifTag,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §13's property sheet: an object's configuration, one sheet per group. */
@Component({
  selector: 'app-property-sheet-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifPropertySheet,
    NaifProperty,
    NaifPropertyAction,
    NaifPropertyGrid,
    NaifTag,
  ],
  template: `
    <section class="component" id="property-sheet" aria-labelledby="property-sheet-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Property sheet</div>
      <h2 id="property-sheet-h" class="component__title">Property sheet</h2>
      <p class="component__lead">
        Bir nesnenin yapılandırması gruplar hâlinde, satır satır okunur: her grup bir sheet, başında
        adını taşıyan bir band, altında ad ve değer. Ad soluk, değer koyudur; kimlikler mono yazılır
        ve tek dokunuşla kopyalanır, bağlı bir nesnenin adı bağlantıdır. Sorunlu değer rengini ve
        onu düzeltecek eylemi yanında taşır. Bir değer yerinde düzenlenir: satır seçim tonuna döner,
        alan odakta açılır; Enter kaydeder, Esc vazgeçer ve odak satırın kalemine döner. Aynı anda
        yalnız bir satır düzenlenir; band bunu söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Band</b>grup adı LABEL <code>text-primary</code>, h3; sağda quiet Edit, 28 px
        </p>
        <p class="nf-note">
          <b>Satır</b>190 px + 1fr, aralık 16; en az 44 px, iç boşluk 0 16 (sarılan değere 6 px
          dikey); altında <code>line-row</code>, sonuncuda yok. Izgara 900 px'e inince ad kolonu 130
          px
        </p>
        <p class="nf-note">
          <b>Ad · değer</b><code>dl</code>: <code>dt</code> <code>text-tertiary</code>,
          <code>dd</code> <code>text-primary</code>, 14
        </p>
        <p class="nf-note">
          <b>Kimlik · bağlantı</b>mono 13 + 28 px ghost kopyala; bağlı nesne <code>accent</code>
          500, alt çizgisiz
        </p>
        <p class="nf-note">
          <b>Sorunlu</b><code>status-watch</code> 600 + sağda 28 px secondary eylem
        </p>
        <p class="nf-note">
          <b>Düzenleme</b>zemin <code>surface-selected</code>, altında <code>line-selected</code>;
          alan 96 px, birim soneki; primary Save, quiet Cancel, yardımcı 12
          <code>text-tertiary</code>; bandda “1 field editing”
        </p>
        <p class="nf-note">
          <b>Klavye</b>kalem → alan odakta, metni seçili · Enter kaydeder · Esc vazgeçer · odak
          kaleme döner
        </p>
        <p class="nf-note">
          <b>Izgara</b>iki kolon, aralık 24, üstten hizalı; 900 px ve altında tek kolon (kapsayıcı
          sorgusu)
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §13, §6, §8, §9</p>
      </div>

      <app-demo
        letter="A"
        heading="Gruplar"
        description="Bir volume group'un yapılandırması üç sheet'te: kimlik mono ve kopyalanabilir, cluster bir bağlantı, etiketler plakalar. Kapasite politikasında bir satır düzenleniyor — alan odakta (burada data-naif-state ile sabit), band “1 field editing” diyor ve öbür kalemler bekliyor; atanmamış QoS izle renginde, yanında Assign."
      >
        <ng-template>
          <naif-property-grid>
            <naif-property-sheet heading="General" editable>
              <div naif-property label="Name"><span class="strong">DC2.TnD.VG.01</span></div>
              <div naif-property label="Object ID" mono copy copyLabel="Copy object ID">
                01JDZ8K4T6R2M9V3QX5HB7C1NE
              </div>
              <div naif-property label="Datacenter">DC2</div>
              <div naif-property label="Cluster">
                <a href="#property-sheet">DC2.TnD.CL.01</a>
              </div>
              <div naif-property label="Created">
                14 Mar 2026, 09:22 <span class="quiet">· by </span>
                <span class="mono">svc-orchestrator</span>
              </div>
              <div naif-property label="Tags">
                <span class="tags">
                  <naif-tag>tnd</naif-tag><naif-tag>internal</naif-tag><naif-tag>refs</naif-tag>
                </span>
              </div>
            </naif-property-sheet>

            <div class="stack">
              <naif-property-sheet heading="Capacity policy" editable>
                <div naif-property label="Utilization limit" editable [value]="80" unit="%">
                  <span class="strong">80%</span>
                  <span class="quiet"> of volume size · guardrail</span>
                </div>
                <div
                  naif-property
                  label="Rebalance above"
                  inputLabel="Spread threshold in points"
                  editable
                  [value]="15"
                  unit="pts"
                  helper="spread now 2.0"
                  inputmode="decimal"
                  data-naif-state="focus"
                  [(editing)]="shownEditing"
                >
                  15 pts
                </div>
                <div naif-property label="Storage QoS" tone="watch">
                  None
                  <button naif-button size="s" naifPropertyAction>Assign</button>
                </div>
                <div naif-property label="Alert on redirected I/O" editable value="On">On</div>
              </naif-property-sheet>

              <naif-property-sheet heading="Placement" editable>
                <div naif-property label="Preferred owners" mono>HV-DC2-N01 … N04</div>
                <div naif-property label="On owner failure">Move to the least-loaded node</div>
              </naif-property-sheet>
            </div>
          </naif-property-grid>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="Kalemle ya da Tab ile gelip Enter'la açın: alan odakta, metni seçili açılır. Enter kaydeder, Esc vazgeçer; ikisinde de odak kaleme döner. Bir satır açıkken öbür kalemler bekler ve nedenini ipucunda söyler; band ne olduğunu yazar."
      >
        <ng-template>
          <div class="live">
            <naif-property-sheet heading="Capacity policy">
              <div
                naif-property
                label="Utilization limit"
                editable
                [value]="limit()"
                unit="%"
                inputmode="decimal"
                (saved)="setLimit($event)"
                (canceled)="said('Utilization limit · canceled')"
              >
                <span class="strong">{{ number.format(limit()) }}%</span>
                <span class="quiet"> of volume size · guardrail</span>
              </div>
              <div
                naif-property
                label="Rebalance above"
                editable
                [value]="spread()"
                unit="pts"
                helper="spread now 2.0"
                inputmode="decimal"
                (saved)="setSpread($event)"
                (canceled)="said('Rebalance above · canceled')"
              >
                {{ number.format(spread()) }} pts
              </div>
              <div
                naif-property
                label="Owner on failure"
                editable
                [value]="owner()"
                (saved)="setOwner($event)"
                (canceled)="said('Owner on failure · canceled')"
              >
                {{ owner() }}
              </div>
            </naif-property-sheet>
            <p class="live__last" aria-live="polite">
              <span class="live__key" lang="tr">Son kayıt</span>
              <span class="mono">{{ last() }}</span>
            </p>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Dar ızgara"
        description="Izgara 900 px'e ya da altına indiğinde sheet'ler alt alta dizilir ve adın kolonu 190 px'ten 130 px'e daralır. Ölçü pencerenin değil ızgaranın kendisidir: geniş bir sayfadaki dar bir panelde de aynı olur."
      >
        <ng-template>
          <div class="narrow">
            <naif-property-grid>
              <naif-property-sheet heading="Placement">
                <div naif-property label="Preferred owners" mono>HV-DC2-N01 … N04</div>
                <div naif-property label="On owner failure">Move to the least-loaded node</div>
              </naif-property-sheet>
              <naif-property-sheet heading="General">
                <div naif-property label="Object ID" mono copy copyLabel="Copy object ID">
                  01JDZ8K4T6R2M9V3QX5HB7C1NE
                </div>
                <div naif-property label="Cluster">
                  <a href="#property-sheet">DC2.TnD.CL.01</a>
                </div>
              </naif-property-sheet>
            </naif-property-grid>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifPropertySheet"
        [rows]="[
          ['naif-property-sheet', 'component', '—', 'Sheet + band; satırlar bir dl'],
          ['heading', 'string', '—', 'Grup adı, LABEL text-primary; zorunlu'],
          ['headingLevel', '2 | 3 | 4 | 5 | 6', '3', 'Başlığın düzeyi'],
          ['editable', 'boolean', 'false', 'Bandda quiet Edit (28 px), adı Edit General'],
          ['(editRequested)', 'void', '—', 'Bandın Edit’i: grubu sayfa düzenler'],
          ['editLabel / editingNote', 'string', 'Edit / 1 field editing', 'Bandın sözleri'],
          [
            'naif-property-grid',
            'component',
            '—',
            '2 kolon, aralık 24; ≤900 px tek kolon, ad 130 px',
          ],
          ['naif-copy', 'component', '—', 'text, label, copiedLabel; readonly ile ortak'],
        ]"
      />
      <app-api-table
        of="NaifProperty"
        [rows]="[
          ['div[naif-property]', 'component', '—', 'dt + dd; içerik değerin kendisi'],
          ['label', 'string', '—', 'dt, text-tertiary; zorunlu'],
          [
            'mono / copy / copyLabel',
            'boolean / boolean / string',
            'false',
            'Mono 13; 28 px ghost kopyala',
          ],
          [
            'tone / toneLabel',
            'neutral | watch | critical / string',
            'neutral',
            'Durum rengi 600 + görünmez söz',
          ],
          ['[naifPropertyAction]', 'directive', '—', 'Sağda eylem: 28 px secondary Assign'],
          ['editable', 'boolean', 'false', 'Sağda 28 px ghost kalem; yerinde düzenleme'],
          [
            'value / unit / helper',
            'string | number / string / string',
            '—',
            'Alanın değeri, soneki, yanındaki söz',
          ],
          ['inputLabel / inputmode', 'string', 'label / —', 'Alanın adı; decimal gibi'],
          ['[(editing)]', 'boolean', 'false', 'Açık mı; sayfa da açabilir'],
          ['(saved) / (canceled)', 'string / void', '—', 'Enter, Save / Esc, Cancel; odak kaleme'],
          ['editLabel / saveLabel / cancelLabel', 'string', 'Edit / Save / Cancel', 'Sözler'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: flex;
        flex-direction: column;
        gap: 24px;
        min-width: 0;
      }
      .strong {
        font-weight: 600;
      }
      .quiet {
        color: var(--nf-text-tertiary);
      }
      .mono {
        font: var(--nf-type-control);
        font-family: var(--nf-font-mono);
        font-weight: 400;
      }
      .tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .live {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 24px 40px;
      }
      .live naif-property-sheet {
        flex: 1 1 520px;
        max-width: 640px;
      }
      .live__last {
        display: flex;
        align-items: baseline;
        gap: 10px;
        margin: 12px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-secondary);
      }
      .live__key {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .narrow {
        max-width: 560px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class PropertySheetSection {
  protected readonly number = new Intl.NumberFormat(inject(LOCALE_ID), {
    maximumFractionDigits: 1,
  });
  protected readonly shownEditing = signal(true);
  protected readonly limit = signal(80);
  protected readonly spread = signal(15);
  protected readonly owner = signal('Move to the least-loaded node');
  protected readonly last = signal('—');

  protected setLimit(text: string): void {
    const value = Number(text.replace(',', '.'));
    if (Number.isFinite(value)) this.limit.set(Math.max(0, Math.min(100, value)));
    this.said(`Utilization limit · ${this.number.format(this.limit())}%`);
  }

  protected setSpread(text: string): void {
    const value = Number(text.replace(',', '.'));
    if (Number.isFinite(value)) this.spread.set(value);
    this.said(`Rebalance above · ${this.number.format(this.spread())} pts`);
  }

  protected setOwner(text: string): void {
    if (text.trim()) this.owner.set(text.trim());
    this.said(`Owner on failure · ${this.owner()}`);
  }

  protected said(what: string): void {
    this.last.set(what);
  }
}
