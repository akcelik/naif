import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NaifButton, NaifSpeedDial, NaifTooltip } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-55: a page's main actions kept at hand in a corner. */
@Component({
  selector: 'app-speed-dial-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifSpeedDial, NaifTooltip],
  template: `
    <section class="component" id="speed-dial" aria-labelledby="speed-dial-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Speed dial</div>
      <h2 id="speed-dial-h" class="component__title">Hızlı eylem</h2>
      <p class="component__lead">
        Bir köşede duran bir buton ve yanında açtığı birkaç eylem: sayfanın ana eylemleri elin
        altında. Buton birincil bir simge butonudur — accent’in soluk plakası, accent simge; açıkken
        simgesi ×’tir, dönmez. Eylemler bir katmanda açılır: sheet ve paspartusu, istenen yanda; sağ
        ve sol metnin yönüdür, sağdan sola aynalanır. Bir eylem çalışınca, Esc’te ya da dışarıya
        basınca kapanır, odak butona döner.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Ölçü</b>buton 40 px, birincil; eylemler katmanda 4 iç boşluk, aralarında 4
        </p>
        <p class="nf-note">
          <b>Erişim</b>buton <code>aria-expanded</code>, <code>aria-controls</code>; eylemler adlı
          bir <code>group</code>; menü değildir
        </p>
        <p class="nf-note">
          <b>Kaynak</b>UIStruct <code>strct-speed-dial</code>; dönme ve yuvarlak gölgeli butonlar
          yok; K-55
        </p>
      </div>

      <app-demo
        letter="A"
        heading="Kapalı, canlı"
        description="Yukarı açılan bir oluşturma butonu: basın, eylemler üstünde açılır. Yanında sola açılan bir eylem butonu. Çalışan son eylem altında yazar."
      >
        <ng-template>
          <div class="row">
            <naif-speed-dial icon="plus" ariaLabel="Create" direction="up">
              <button
                naif-button
                variant="flat"
                icon="vm"
                iconOnly
                aria-label="Virtual machine"
                naifTooltip="Virtual machine"
                (click)="ran.set('Virtual machine')"
              ></button>
              <button
                naif-button
                variant="flat"
                icon="volume"
                iconOnly
                aria-label="Volume"
                naifTooltip="Volume"
                (click)="ran.set('Volume')"
              ></button>
              <button
                naif-button
                variant="flat"
                icon="net"
                iconOnly
                aria-label="Virtual network"
                naifTooltip="Virtual network"
                (click)="ran.set('Virtual network')"
              ></button>
            </naif-speed-dial>
            <naif-speed-dial direction="left">
              <button
                naif-button
                variant="flat"
                icon="snapshot"
                iconOnly
                aria-label="Checkpoint"
                naifTooltip="Checkpoint"
                (click)="ran.set('Checkpoint')"
              ></button>
              <button
                naif-button
                variant="flat"
                icon="refresh"
                iconOnly
                aria-label="Restart"
                naifTooltip="Restart"
                (click)="ran.set('Restart')"
              ></button>
            </naif-speed-dial>
            <span class="said">{{ ran() }}</span>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Açık, dört yanda"
        description="Eylemler açıkken: yukarı, aşağı, sola ve sağa. Silme eyleminin yetkisi yok, nedeni tooltip’te. Sayfa içinde çizildi (inline)."
      >
        <ng-template>
          <div class="row row--open">
            @for (d of directions; track d) {
              <naif-speed-dial inline icon="plus" [ariaLabel]="'Create, ' + d" [direction]="d">
                <button
                  naif-button
                  variant="flat"
                  icon="vm"
                  iconOnly
                  aria-label="Virtual machine"
                ></button>
                <button
                  naif-button
                  variant="flat"
                  icon="volume"
                  iconOnly
                  aria-label="Volume"
                ></button>
                <button
                  naif-button
                  variant="flat"
                  icon="trash"
                  iconOnly
                  aria-label="Delete"
                  disabled
                  disabledReason="Requires Compute Operator role"
                ></button>
              </naif-speed-dial>
            }
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSpeedDial"
        [rows]="[
          [
            'naif-speed-dial',
            'component',
            '—',
            'Buton ve eylemleri; içerik sayfanın adlı butonları',
          ],
          ['icon', 'NaifIconKey', 'ellipsis', 'Kapalıyken butonun simgesi'],
          ['ariaLabel', 'string', 'Actions', 'Butonun adı; aria-label da olur'],
          [
            'direction',
            'up · down · left · right',
            'up',
            'Eylemlerin açıldığı yan; sol/sağ metnin yönü',
          ],
          ['inline', 'boolean', 'false', 'Eylemler sayfa içinde açık; belge ve test için'],
          ['open', 'Signal<boolean>', 'false', 'Açık mı'],
          ['toggle() · close(returnFocus)', 'method', '—', 'Aç, kapat'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 48px;
        min-height: 200px;
      }
      .row--open {
        align-items: center;
        min-height: 0;
      }
      .said {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class SpeedDialSection {
  protected readonly ran = signal('');
  protected readonly directions = ['up', 'down', 'left', 'right'] as const;
}
