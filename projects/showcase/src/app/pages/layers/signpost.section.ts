import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifButton, NaifSignpost, NaifSignpostPosition, NaifSignpostTrigger } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17: the signpost, a few words of help behind a button (K-52). */
@Component({
  selector: 'app-signpost-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifSignpost, NaifSignpostTrigger],
  template: `
    <section class="component" id="signpost" aria-labelledby="signpost-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Signpost</div>
      <h2 id="signpost-h" class="component__title">Açıklama</h2>
      <p class="component__lead">
        Bir kavramın ya da ayarın ne olduğunu söyleyen, bir butonun ardında bekleyen birkaç cümle.
        İpucundan farkı basılınca açılması ve açık kalmasıdır: okunur, içinde bir bağlantı olabilir,
        sonra kapatılır. Bir açılır kâğıttır; ipucunun genişliğinde, bir başlık ve bir paragrafla.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>en fazla 280 px (<code>tooltip-max-w</code>); başlık 14/600, paragraf ikinci
          mürekkep
        </p>
        <p class="nf-note"><b>Yer</b>üst · alt · sağ · sol; tetikle arasında paspartu; ok yok</p>
        <p class="nf-note">
          <b>Odak</b>almaz; Esc kapatır ve odağı tetiğe geri verir; dışarı basmak kapatır
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Bir alanın yanında"
        description="Bir ayarın adının yanındaki bilgi butonu ve açtığı açıklama; yerinde çizildi. Başlık kavramın adı, paragraf ne yaptığı."
      >
        <ng-template>
          <div class="setting">
            <span class="setting__name">Live migration</span>
            <naif-signpost inline placement="bottom" ariaLabel="About live migration">
              <button
                naif-button
                variant="flat"
                size="sm"
                icon="info"
                iconOnly
                aria-label="About live migration"
                naifSignpostTrigger
              ></button>
              <h4>Live migration</h4>
              <p>
                Moves a running VM to another host without downtime. Memory is copied while the
                guest runs.
              </p>
            </naif-signpost>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı: dört yer"
        description="Her bilgi butonu kendi açıklamasını açar; ikinci basış, dışarı basmak ya da Esc kapatır. Sağ ve sol sağdan sola sayfada yer değiştirir."
      >
        <ng-template>
          <div class="positions">
            @for (p of positions; track p) {
              <span class="setting">
                <span class="setting__name">{{ p }}</span>
                <naif-signpost [placement]="p" [ariaLabel]="'About ' + p">
                  <button
                    naif-button
                    variant="flat"
                    size="sm"
                    icon="info"
                    iconOnly
                    [attr.aria-label]="'About position ' + p"
                    naifSignpostTrigger
                  ></button>
                  <h4>Dynamic memory</h4>
                  <p>
                    The host gives the VM memory as it needs it, between its startup and its maximum
                    memory.
                  </p>
                </naif-signpost>
              </span>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSignpost"
        [rows]="[
          [
            'placement',
            'top | bottom | left | right',
            'bottom',
            'Tetiğin hangi yanında; kenarda döner',
          ],
          ['ariaLabel', 'string', 'Details', 'Açıklamanın adı'],
          ['inline', 'boolean', 'false', 'Yerinde, katmansız çizim; yalnız belge ve test için'],
          ['toggle() · close(restore?)', 'method', '—', 'restore odağı tetiğe verir'],
          ['[naifSignpostTrigger]', 'yönerge', '—', 'Tetik butonu; aria-haspopup, aria-expanded'],
          ['h4 · p', 'içerik', '—', 'Başlık 14/600 ve paragraf'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .setting {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 6px;
        max-width: 100%;
      }
      .setting naif-signpost {
        min-width: 0;
      }
      .setting__name {
        padding-top: 4px;
        font: var(--nf-type-control);
        color: var(--nf-text-primary);
      }
      .positions {
        display: flex;
        flex-wrap: wrap;
        gap: 24px 56px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SignpostSection {
  protected readonly positions: NaifSignpostPosition[] = ['top', 'bottom', 'right', 'left'];
}
