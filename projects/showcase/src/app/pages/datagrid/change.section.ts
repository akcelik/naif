import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifChange } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A value that changed, as one phrase. */
@Component({
  selector: 'app-change-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifChange],
  template: `
    <section class="component" id="change" aria-labelledby="change-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Change</div>
      <h2 id="change-h" class="component__title">Değişim</h2>
      <p class="component__lead">
        Değişen bir değer tek bir söz öbeğidir: eskisi sessiz, ok kütüphanenin, yenisi 500 ağırlıkta
        öne çıkar. Ekran okuyucu oku değil cümleyi duyar: “from v10.27 to v10.28”. Önce bir şey
        yoksa “set to”, sonra bir şey kalmadıysa sessiz bir çizgi ve “removed”. Sağdan sola
        okunurken ok da döner, eskiden yeniye.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Eski</b><code>text-tertiary</code>; ok 12 px <code>arrow-r</code>,
          <code>text-tertiary</code>
        </p>
        <p class="nf-note"><b>Yeni</b><code>text-primary</code> 500</p>
        <p class="nf-note"><b>Mono</b>sürüm ve kimlik için <code>type-mono</code></p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §13; K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir değişikliğin satırları"
        description="Bir onay bekleyen değişikliğin özeti: sürüm (mono), boyut, bir ilke ilk kez atanıyor, bir ayar kaldırılıyor."
      >
        <ng-template>
          <dl class="changes">
            <dt>Integration services</dt>
            <dd><naif-change from="v10.27" to="v10.28" mono /></dd>
            <dt>Memory</dt>
            <dd><naif-change from="16 GB" to="24 GB" /></dd>
            <dt>Storage QoS policy</dt>
            <dd><naif-change to="QoS-TnD-Standard" mono /></dd>
            <dt>NIC teaming</dt>
            <dd><naif-change from="LACP" /></dd>
          </dl>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifChange"
        [rows]="[
          ['naif-change', 'component', '—', 'Eski → yeni, tek söz öbeği'],
          ['from / to', 'string', '“”', 'Boş from: set to; boş to: removed'],
          ['mono', 'boolean', 'false', 'Sürüm ve kimlik'],
          ['label', '(from, to) => string', 'from … to …', 'Ekran okuyucunun cümlesi'],
          [
            'addedLabel / removedLabel',
            '(v) => string',
            'set to … / … removed',
            'Tek yanlı cümleler',
          ],
          ['removedMark', 'string', '—', 'Yeni değerin yerinde'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      code {
        font: var(--nf-type-mono);
      }
      .changes {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: 10px 32px;
        margin: 0;
      }
      .changes dt {
        color: var(--nf-text-secondary);
      }
      .changes dd {
        margin: 0;
      }
    `,
  ],
})
export class ChangeSection {}
