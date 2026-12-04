import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifLogLine, NaifLogViewer } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const ESC = '\u001b[';

/** A node agent's log: plain lines, a level of its own on some, ANSI colours on others. */
function tail(): (string | NaifLogLine)[] {
  const lines: (string | NaifLogLine)[] = [];
  const at = (s: number) =>
    `2026-12-04T11:${String(40 + Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}Z`;
  for (let s = 0; s < 1200; s += 3) {
    const n = s / 3;
    if (n % 97 === 41 || n === 393)
      lines.push({
        text: `${at(s)} heartbeat from HV-DC2-N06 missed (${(n % 5) + 1} of 3)`,
        level: 'error',
      });
    else if (n % 53 === 17)
      lines.push(`${at(s)} WARN  CSV DC2.CSV.Prd.Int.T01.L001 latency 41 ms above 30 ms`);
    else if (n % 11 === 3) lines.push(`${at(s)} DEBUG queue depth ${(n * 7) % 13}`);
    else if (n % 29 === 8 || n === 396)
      lines.push(
        `${at(s)} ${ESC}32mOK${ESC}0m    health probe ${ESC}1mHV-DC2-N04${ESC}0m answered in ${(n % 9) + 2} ms`,
      );
    else
      lines.push(
        `${at(s)} INFO  sync ${n}: ${(n * 37) % 240} objects read, ${(n * 13) % 7} changed`,
      );
  }
  return lines;
}

/** Decision K-54: a log's tail as it is written. */
@Component({
  selector: 'app-log-viewer-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifLogViewer],
  template: `
    <section class="component" id="log-viewer" aria-labelledby="log-viewer-h">
      <div class="component__label nf-cetvel" lang="en">§19 · Log viewer</div>
      <h2 id="log-viewer-h" class="component__title">Günlük izleyici</h2>
      <p class="component__lead">
        Bir günlüğün yazıldığı gibi akan kuyruğu: <code>kubectl logs -f</code> bir bileşen olarak.
        Kod kutusu bütün okunan bir metni gösterir; bu, okunurken büyüyen bir akıştır. Yalnızca
        görünen satırlar ve iki yanında onar satır çizilir, yüz bin satır düz kayar. Takip açıkken
        kuyruğa yapışır; yukarı kaydırmak onu duraklatır, sona dönmek ya da buton sürdürür. ANSI
        renkleri işaretleme olmadan okunur; renk durumdur: kırmızı, yeşil ve sarı durumların
        renkleridir, ötekiler mürekkep olur. Satırın düzeyi kendi sözünden ya da verilen
        <code>level</code>'dan gelir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b>kod kutusu: <code>surface-ground</code>, 1 px <code>line-frame</code>, band
          şerit; Wrap ve Follow basılı butonlar (<code>aria-pressed</code>)
        </p>
        <p class="nf-note">
          <b>Satır</b>mono 12.5, 20 px; numara çizilir, seçilmez, okunmaz;
          <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Düzey</b>error <code>status-critical</code> ve <code>fill-critical-quiet</code>; warn
          <code>status-watch</code>; debug <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Wrap</b>pencere çizimi kapanır, her satır çizilir; 10 000 satırın üstünde kapanır ve
          nedeni tooltip'tedir
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>role="log"</code>, adlı, klavyeyle kaydırılır; odak içe dönük hâle;
          <code>live</code> false akışı susturur
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §4, §19; K-45, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir düğüm ajanının günlüğü"
        description="Dört yüz satır, pencereyle çizilir. Hata satırı soluk kırmızı plakada, uyarı kehribar sözle, debug soluk; yeşil OK ANSI'den gelir. Kutu burada odakta, data-naif-state ile sabitlendi."
      >
        <ng-template>
          <div class="wide" [appForceState]="{ '.naif-log-viewer__scroll': 'focus' }">
            <naif-log-viewer
              [lines]="lines()"
              label="naif-agent · HV-DC2-N04"
              [height]="280"
              [(follow)]="follow"
              [live]="false"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Boş"
        description="Henüz satır yoksa günlüğün yerinde durum bileşeni söyler."
      >
        <ng-template>
          <div class="wide">
            <naif-log-viewer [lines]="[]" label="naif-agent · HV-DC2-N07" [height]="160" />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifLogViewer"
        [rows]="[
          ['naif-log-viewer', 'component', '—', 'Akan günlük; pencereyle çizilir'],
          ['lines', '(string | NaifLogLine)[]', '[]', 'Satırlar: düz söz ya da { text, level }'],
          ['height', 'number', '320', 'Satırların kutusu, px'],
          ['follow', 'model<boolean>', 'true', 'Kuyruğa yapış; yukarı kaydırınca durur'],
          ['wrapMode', 'model<boolean>', 'false', 'Satırları kır; pencere çizimi kapanır'],
          ['live', 'boolean', 'true', 'Akan satırları sesli okut'],
          ['autoLevel', 'boolean', 'true', 'Düz satırda ERROR, WARN, INFO, DEBUG oku'],
          ['label', 'string', 'Logs', 'Günlüğün adı (UIStruct title)'],
          [
            'followLabel, wrapLabel, wrapLimitNote, linesLabel, emptyLabel',
            'string',
            'NaifText.log',
            'Sözler',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .wide {
        max-width: 760px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class LogViewerSection {
  protected readonly lines = signal(tail());
  protected readonly follow = signal(true);
}
