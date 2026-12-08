import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifStack, NaifStackItem, NaifBadge } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-55: a short list of names and values, framed on its own. */
@Component({
  selector: 'app-stack-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifStack, NaifStackItem, NaifBadge],
  template: `
    <section class="component" id="stack" aria-labelledby="stack-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Stack</div>
      <h2 id="stack-h" class="component__title">Yığın</h2>
      <p class="component__lead">
        Birkaç ad ve değer, kendi kâğıdında: bir konağın üç bilgisi, bir sertifikanın tarihleri.
        Gerçek bir tanım listesidir; satırları kenardan kenara en soluk çizgiyle ayrılır. Kopyalama,
        düzenleme ve durumları olan uzun bir liste özellik sayfasıdır (property sheet); yığın onun
        sade küçük kardeşidir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yüzey</b><code>surface-sheet</code>, çizgisiz, <code>sheet-shadow</code> (K-80); satır
          arası
          <code>line-row</code>
        </p>
        <p class="nf-note">
          <b>Ölçü</b>satır 10 · 16; ad sütunu en az 120 px, en çok %34; ad
          <code>text-tertiary</code>, değer <code>text-primary</code>; 480 px’ten dar pencerede ad
          değerin üstünde
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>dl</code>; satır <code>div[naif-stack-item]</code>, içinde
          <code>dt</code> / <code>dd</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>UIStruct <code>strct-stack</code>; K-55</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir sertifika"
        description="Beş satır: konu ve parmak izi mono, geçerlilik tarihleri, durumu sözüyle. Altında dar bir sütunda bir konağın üç bilgisi."
      >
        <ng-template>
          <div class="stacks">
            <naif-stack>
              <div naif-stack-item label="Subject">
                <span class="mono">CN=console.dc2.local</span>
              </div>
              <div naif-stack-item label="Issuer">DC2 Issuing CA 02</div>
              <div naif-stack-item label="Valid from">2026-03-01</div>
              <div naif-stack-item label="Expires">
                <naif-badge status="warning">2026-12-28 · in 24 days</naif-badge>
              </div>
              <div naif-stack-item label="Thumbprint">
                <span class="mono">4F:9A:1C:7E:02:B3:55:D0</span>
              </div>
            </naif-stack>
            <naif-stack class="narrow">
              <div naif-stack-item label="Cluster">DC2.TnD.CL.01</div>
              <div naif-stack-item label="Uptime">201 days</div>
              <div naif-stack-item label="Memory">512 <span class="unit">GiB</span></div>
            </naif-stack>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifStack"
        [rows]="[
          ['naif-stack', 'component', '—', 'Çerçeveli bir dl'],
          ['div[naif-stack-item]', 'component', '—', 'Bir satır: dt ad, dd içerik'],
          [
            'div[naifStackItem] · naif-stack-item',
            'component',
            '—',
            'UIStruct yazılışları; öğe biçimi çizilir ama dl’yi bozar, geliştirmede uyarı',
          ],
          ['label', 'string', 'zorunlu', 'Satırın adı'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stacks {
        display: grid;
        gap: 24px;
        max-width: 560px;
      }
      .narrow {
        max-width: 320px;
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class StackSection {}
