import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifHeatmap, NaifHeatmapCell } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const HOSTS = ['HV-DC2-N01', 'HV-DC2-N02', 'HV-DC2-N03', 'HV-DC2-N04', 'HV-DC2-N05', 'HV-DC2-N06'];
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));

/** A day of CPU by host and hour: a working day's hump, one host running hot. */
function cpu(): NaifHeatmapCell[] {
  const out: NaifHeatmapCell[] = [];
  HOSTS.forEach((row, r) => {
    HOURS.forEach((col, h) => {
      // N05 was down from 02:00 to 05:00: no samples.
      if (r === 4 && h >= 2 && h <= 5) return;
      const day = h >= 8 && h <= 19 ? Math.sin(((h - 8) / 11) * Math.PI) : 0;
      const base = 18 + r * 4 + day * (38 + r * 6);
      const hot = r === 1 && h >= 10 && h <= 16 ? 26 : 0;
      const value = Math.round(Math.min(99, base + hot + ((r * 7 + h * 13) % 9)));
      out.push({ row, col, value: r === 5 && h < 6 ? 0 : value });
    });
  });
  return out;
}

/** Failed logons by weekday and hour band: a count where any is too many. */
function failures(): NaifHeatmapCell[] {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const bands = ['00–04', '04–08', '08–12', '12–16', '16–20', '20–24'];
  const out: NaifHeatmapCell[] = [];
  days.forEach((row, r) => {
    bands.forEach((col, c) => {
      out.push({ row, col, value: (r * 5 + c * 3) % 7 === 0 ? 0 : ((r + 2) * (c + 1)) % 11 });
    });
  });
  return out;
}

/** Values by row and column: how deep a neutral, then a state's colour. */
@Component({
  selector: 'app-heatmap-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifHeatmap],
  template: `
    <section class="component" id="heatmap" aria-labelledby="heatmap-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Heatmap</div>
      <h2 id="heatmap-h" class="component__title">Isı haritası</h2>
      <p class="component__lead">
        Satır × kolon değerleri: host × saat, kuyruk × gün. Renk durumdur, süs rampası değildir.
        Değer nötr bir tonun derinliğiyle gösterilir: plakanın tonundan üçüncül mürekkebe dört
        basamak. Yalnızca bir eşiği geçen hücre izleme ya da kritik rengini alır, düz, bir durum
        gibi. Sıfır plakadır; verisi olmayan hücre boş, kesik bir kutudur, hiçbir zaman sessiz bir
        değer gibi görünmez. Kolonlar her dilde soldan sağa akar, zaman gibi.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Basamaklar</b><code>fill-plate-pressed</code> · <code>line-dashed</code> ·
          <code>line-control</code> · <code>text-tertiary</code>; sıfır <code>fill-plate</code>
        </p>
        <p class="nf-note">
          <b>Eşik</b>≥ warning <code>status-watch</code>, ≥ critical <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Kritik ölçek</b><code>fill-critical-quiet</code> → <code>status-critical-pressed</code>
        </p>
        <p class="nf-note"><b>Veri yok</b>1 px kesik <code>line-dashed</code>, içi boş</p>
        <p class="nf-note">
          <b>Okuma</b>Naif ipucu; <code>role="img"</code> + özet; odakta oklar, kibar okuma
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §20; K-53 (heat token önerisi)</p>
      </div>

      <app-demo
        letter="A"
        heading="Host × saat, eşikli"
        description="Altı host, 24 saat, CPU. 80 izleme, 90 kritik. N02 öğleden sonra ısınır; N05 02–05 arası örnek vermedi (kesik kutular); N06 gece boştu (sıfır). Kolon etiketleri üç saatte bir. Haritaya sekmeyle gelip oklarla gezin: her hücre kibarca okunur."
      >
        <ng-template>
          <naif-heatmap
            ariaLabel="CPU by host and hour"
            [data]="cpu"
            [rows]="hosts"
            [cols]="hours"
            [max]="100"
            [thresholds]="{ warning: 80, critical: 90 }"
            [colLabelEvery]="3"
            [colLabel]="hourLabel"
            [valueFormat]="cpuWords"
          />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Ölçeğin tepesi bir durum"
        description="Eşik yokken status ölçeğin tepesini söyler. Solda status=critical: başarısız oturum açmalar, her biri fazla; ölçek kritiğin tonlarıyla. Sağda status=accent: accent etkileşimindir, ölçek nötr kalır."
      >
        <ng-template>
          <div class="pair">
            <naif-heatmap
              ariaLabel="Failed sign-ins by weekday"
              status="critical"
              [data]="failures"
              [rowLabelWidth]="48"
              [cellHeight]="22"
            />
            <naif-heatmap
              ariaLabel="Sign-ins by weekday"
              [data]="failures"
              [rowLabelWidth]="48"
              [cellHeight]="22"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Veri yok"
        description="Ne satır ne kolon: naif-empty-state, haritanın yerinde."
      >
        <ng-template>
          <naif-heatmap ariaLabel="CPU by host and hour" [data]="[]" />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifHeatmap"
        [rows]="[
          ['naif-heatmap', 'component', '—', 'Satır × kolon; HTML ızgara, role=img'],
          ['data', 'NaifHeatmapCell[]', '[]', '{ row, col, value }; olmayan çift veri yok'],
          ['rows / cols', 'string[] | null', 'null', 'Sıra; yoksa veride ilk görülen'],
          ['max', 'number | null', 'veri', 'Ölçeğin tavanı'],
          ['thresholds', '{ warning?, critical? } | null', 'null', 'Geçen hücre durum rengi'],
          ['status', 'accent | success | warning | critical', 'accent', 'Eşiksiz ölçeğin tepesi'],
          ['colLabelEvery / colLabel', 'number / (col, i) => string', '1 / —', 'Kolon etiketleri'],
          ['valueFormat', '(value, row, col) => string', 'row × col: value', 'İpucu ve okuma'],
          [
            'ariaLabel / summaryFormat',
            'string / (info) => string',
            'Heatmap / —',
            'Özetin adı; özet',
          ],
          ['emptyText', 'string', 'No data', 'naif-empty-state'],
          ['cellHeight / gap / rowLabelWidth', 'number', '18 / 3 / 96', 'px'],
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
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 32px;
        align-items: start;
      }
      @media (max-width: 1080px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    `,
  ],
})
export class HeatmapSection {
  protected readonly hosts = HOSTS;
  protected readonly hours = HOURS;
  protected readonly cpu = cpu();
  protected readonly failures = failures();
  protected readonly hourLabel = (col: string) => `${col}:00`;
  protected readonly cpuWords = (value: number, row: string, col: string) =>
    `${row} · ${col}:00 — ${value}% CPU`;
}
