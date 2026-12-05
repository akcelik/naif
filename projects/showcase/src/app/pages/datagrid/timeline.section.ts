import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifTimeline, NaifTimelineItem } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** A few steps of one thing, and where it stands. */
@Component({
  selector: 'app-timeline-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifTimeline, NaifTimelineItem],
  template: `
    <section class="component" id="timeline" aria-labelledby="timeline-h">
      <div class="component__label nf-cetvel" lang="en">§12 · Timeline</div>
      <h2 id="timeline-h" class="component__title">Zaman çizgisi</h2>
      <p class="component__lead">
        Bir şeyin birkaç adımı ve nerede durduğu: bir yayılım, bir olay, bir değişiklik penceresi.
        Defter değildir; defter yapılanların kaydıdır, zaman çizgisi tek bir işin yoludur. Bir ray,
        her adımda bir işaret: olan dolu, gelecek halka, şimdiki accent. Bir eşik geçildiyse başlık
        da durumun rengini alır. Ekran okuyucu durumu başlıktan sonra bir söz olarak duyar.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>İşaret</b><code>dot</code> 6 px, 50%; halka 1.25 px <code>text-tertiary</code>
        </p>
        <p class="nf-note"><b>Ray</b>1 px <code>line-rule</code>, bir sonraki işarete</p>
        <p class="nf-note">
          <b>Başlık</b>14 px 500; altında 12.5 px <code>text-tertiary</code>; adımlar arası 18 px
        </p>
        <p class="nf-note"><b>Şimdiki</b><code>aria-current="step"</code></p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §12; K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir yama yayılımı"
        description="Beş adım: ikisi bitti, biri uyarıyla bitti, biri sürüyor, biri bekliyor."
      >
        <ng-template>
          <ol naif-timeline>
            <li naif-timeline-item title="Change approved" state="success">09:12 · change-board</li>
            <li naif-timeline-item title="HV-DC2-N01 patched" state="success">
              10:40 · <span dir="ltr">26 min</span>
            </li>
            <li naif-timeline-item title="HV-DC2-N02 patched with warnings" state="warning">
              11:31 · one NIC kept the old driver
            </li>
            <li naif-timeline-item title="Patching HV-DC2-N03" state="current">
              Started 11:46 · draining
            </li>
            <li naif-timeline-item title="Patch HV-DC2-N04">Waiting</li>
          </ol>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Düşen adım"
        description="Bir adım düştüğünde başlığı kritik rengini alır, nedeni altında yazar; sonrası halka olarak bekler. Bu çizelge öğe biçimiyle yazıldı (naif-timeline, naif-timeline-item); native listeyle aynı çizilir."
      >
        <ng-template>
          <naif-timeline>
            <naif-timeline-item title="Checkpoint taken" state="success">14:02</naif-timeline-item>
            <naif-timeline-item title="Live migration failed" state="critical">
              14:05 · destination ran out of memory
            </naif-timeline-item>
            <naif-timeline-item title="Retry on HV-DC2-N03"></naif-timeline-item>
          </naif-timeline>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTimeline"
        [rows]="[
          ['naif-timeline · ol|ul[naif-timeline]', 'component', '—', 'Liste, role=list'],
          [
            'naif-timeline-item · li[naif-timeline-item]',
            'component',
            '—',
            'Bir adım; içerik başlığın altında',
          ],
          ['title', 'string', '—', 'Adımın başlığı (native title değil)'],
          [
            'state',
            'default | current | success | warning | critical',
            'default',
            'İşaretin rengi; eşikte başlık da',
          ],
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
    `,
  ],
})
export class TimelineSection {}
