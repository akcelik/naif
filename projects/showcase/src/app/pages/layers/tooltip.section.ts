import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NAIF_TOOLTIP_STYLES, NaifButton, NaifTooltip } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const pad = (n: number) => String(n).padStart(2, '0');

/** A moment in the user's time zone, HH:mm:ss, and its full form with the UTC beside it (§9). */
function moment(at: Date): { short: string; full: string } {
  const short = `${pad(at.getHours())}:${pad(at.getMinutes())}:${pad(at.getSeconds())}`;
  const offset = -at.getTimezoneOffset();
  const zone = `${offset < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
  const day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  const utc = `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}:${pad(at.getUTCSeconds())}`;
  return { short, full: `${day} ${short} ${zone} · ${utc} UTC` };
}

/** §17's tooltip: a word more, in inverse ink. */
@Component({
  selector: 'app-tooltip-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifTooltip],
  template: `
    <section class="component" id="tooltip" aria-labelledby="tooltip-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Tooltip</div>
      <h2 id="tooltip-h" class="component__title">İpucu</h2>
      <p class="component__lead">
        Bir değerin tamamı, bir saatin UTC karşılığı, bir eylemin neden yapılamadığı: sayfada yer
        tutmayan, sorulunca söylenen bir kelime daha. Ters mürekkeple yazılır; tek başına ayrıldığı
        için paspartuya ve oka ihtiyacı yoktur. Bekletir, sonra açılır; hemen kapanır. Klavyeyle de
        gelir, Esc ile gider, üzerine gelinince kaçmaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Mürekkep</b>zemin <code>text-primary</code>, yazı <code>text-inverse</code>, 12/400
        </p>
        <p class="nf-note">
          <b>Ölçü</b>iç boşluk 4 8; en fazla 280 px; 6 px uzakta, üstte ya da
          <code>placement</code>'ın yanında; ok ve paspartu yok
        </p>
        <p class="nf-note">
          <b>Zaman</b><code>delay-tooltip</code> 400 ms sonra açılır, anında kapanır
        </p>
        <p class="nf-note">
          <b>Erişim</b>odakta açılır · Esc kapatır · imleç üzerine geçebilir ·
          <code>aria-describedby</code>
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17, §9; WCAG 1.4.13</p>
      </div>

      <app-demo
        letter="A"
        heading="Ters mürekkep"
        description="Yetkisiz bir eylemin nedeni, kapasitenin bayt cinsinden tamamı, saatin UTC karşılığı. Yalnız ek bilgi taşır; kopyalanması gereken bir şey ipucuna konmaz."
      >
        <ng-template>
          <div class="pairs" inert aria-hidden="true">
            <span class="pair">
              <span class="naif-tooltip naif-tooltip--inline">Requires Compute Operator role</span>
              <button naif-button disabled disabledReason="Requires Compute Operator role">
                Turn off
              </button>
            </span>
            <span class="pair">
              <span class="naif-tooltip naif-tooltip--inline mono">{{ bytes }}</span>
              <span class="value">{{ gb }} <span class="unit">GB</span></span>
            </span>
            <span class="pair">
              <span class="naif-tooltip naif-tooltip--inline mono">{{ time.full }}</span>
              <span class="value mono">{{ time.short }}</span>
            </span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="İmleci bekletin ya da Tab ile gelin: 400 ms sonra açılır. İmleç ipucunun üstüne geçebilir; Esc imleci ya da odağı oynatmadan kapatır. Yetkisiz butonun nedeni de bu ipucudur. Saat ipucunu altta, uzun ad yazı yönünde sonra açar."
      >
        <ng-template>
          <div class="live">
            <button
              naif-button
              variant="flat"
              icon="refresh"
              iconOnly
              aria-label="Rescan"
              naifTooltip="Rescan all CSVs"
            ></button>
            <button
              naif-button
              icon="stop"
              disabled
              disabledReason="Requires Compute Operator role"
            >
              Turn off
            </button>
            <span class="value value--more" tabindex="0" [naifTooltip]="bytes"
              >{{ gb }} <span class="unit">GB</span></span
            >
            <span
              class="value value--more mono"
              tabindex="0"
              [naifTooltip]="time.full"
              placement="bottom"
              >{{ time.short }}</span
            >
            <span
              class="value value--more name"
              tabindex="0"
              [naifTooltip]="longName"
              placement="right"
              >{{ longName }}</span
            >
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifTooltip"
        [rows]="[
          ['[naifTooltip]', 'string', '—', 'Ek bilgi; boşsa ipucu yok'],
          [
            'placement',
            'top | bottom | left | right',
            'top',
            'Açıldığı yan; left/right yazı yönünde önce/sonra, kenarda karşı yana döner',
          ],
          ['disabledReason', 'string', '—', 'Button ve tag-add nedeni ipucunda söyler'],
          [
            'NaifTooltips.attach(el, text, order, position)',
            'NaifTooltipHandle',
            '—',
            'Bileşenler için; update() ve detach()',
          ],
          [
            'naifShowTooltip(host, text, position?, doc?)',
            '{ id, dispose } | null',
            '—',
            'UIStruct adı; ipucunu gecikmesiz gösterir, dispose() kaldırır',
          ],
          ['NAIF_TOOLTIP_STYLES', 'string', '—', 'Görünüş; naif-tooltip--inline belge için'],
          ['--nf-delay-tooltip', 'token', '400ms', 'Açılma gecikmesi'],
          ['--nf-tooltip-max-w', 'token', '280px', 'En fazla genişlik'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    NAIF_TOOLTIP_STYLES,
    `
      .pairs {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 40px 56px;
      }
      .pair {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .live {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 16px 28px;
      }
      .value {
        font: var(--nf-type-body);
        color: var(--nf-text-primary);
      }
      .value--more {
        border-bottom: 1px dashed var(--nf-line-dashed);
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .mono {
        font-family: var(--nf-font-mono);
      }
      .name {
        display: inline-block;
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        vertical-align: bottom;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class TooltipSection {
  private readonly size = 157840048128;
  protected readonly bytes = `${new Intl.NumberFormat('en').format(this.size)} bytes`;
  protected readonly gb = new Intl.NumberFormat('en', { maximumFractionDigits: 0 }).format(
    this.size / 1024 ** 3,
  );
  protected readonly time = moment(new Date(Date.UTC(2026, 11, 1, 8, 46, 2)));
  protected readonly longName = 'CBS-APP-01-REPLICA-DC3-WEEKLY';
}
