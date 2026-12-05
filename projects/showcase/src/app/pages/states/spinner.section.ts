import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NaifButton, NaifSpinner } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** UIStruct's spinner under its own name, drawn as Naif's loading line (K-67). */
@Component({
  selector: 'app-spinner-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifSpinner],
  template: `
    <section class="component" id="spinner" aria-labelledby="spinner-h">
      <div class="component__label nf-cetvel" lang="en">§19 · Spinner</div>
      <h2 id="spinner-h" class="component__title">Bekleme çizgisi</h2>
      <p class="component__lead">
        Naif'te dönen çark yoktur. UIStruct'tan gelen bir ekranın <code>strct-spinner</code>'ı önek
        değişimiyle <code>naif-spinner</code> olur ve Naif'in yükleme çizgisini çizer: ızgaranın
        şeridinin altındaki 2 px'lik accent çizgi, bu kez kendi küçük kutusunda. Bir söz verilirse
        söz çizginin üstünde durur, çizgi sözün genişliğince uzanır: bir şerit ve alt kenarı.
        İçeriğin yeri konuşabiliyorsa durum bileşeni daha iyi söyler; bu çizgi, bir sözün yanında ya
        da boş bir panelin ortasında beklenen küçük işler içindir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b>sm 28 × 14 · md 48 × 24 · lg 64 × 36; çizgi ortada, <code>mark</code> 2 px,
          <code>accent</code>
        </p>
        <p class="nf-note">
          <b>Söz</b><code>type-small</code> 12 px, <code>text-secondary</code>; çizgiyle arası 4 px
        </p>
        <p class="nf-note">
          <b>Bekleme</b><code>delay-loading</code> 400 ms; bu sürede yerini korur, görünmez ve
          söylenmez
        </p>
        <p class="nf-note">
          <b>Hareket</b><code>motion-loading</code> 1.2 s; azaltılmış harekette durur, %40
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §19; UIStruct spinner; K-67</p>
      </div>

      <app-demo
        letter="A"
        heading="Üç boy"
        description="Bir sözün yanında küçük, bir satırın sonunda orta, boş bir panelin ortasında büyük. Kutu baştan yerindedir; çizgi 400 ms sonra belirir, satır kımıldamaz."
      >
        <ng-template>
          <div class="rows" lang="en">
            <p class="row">Checking hosts <naif-spinner size="sm" label="Checking hosts" /></p>
            <p class="row">Reading the inventory <naif-spinner label="Reading the inventory" /></p>
            <div class="panel"><naif-spinner size="lg" label="Loading the cluster" /></div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Sözle"
        description="Söz çizginin üstünde durur ve adı da olur: ekran okuyucu “Loading” değil, ekranda yazanı söyler."
      >
        <ng-template>
          <div lang="en"><naif-spinner caption="Reading the inventory…" /></div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="400 ms kuralı"
        description='Solda varsayılan: 400 ms bekler, daha kısa bir iş hiçbir şey göstermez. Sağda [delayed]="false": hemen. Düğme ikisini yeniden başlatır.'
      >
        <ng-template>
          <div class="pair" lang="en">
            @for (k of runs(); track k) {
              <div class="cell">
                <naif-spinner caption="Reading the inventory…" />
                <span class="said">delayed (default)</span>
              </div>
              <div class="cell">
                <naif-spinner caption="Reading the inventory…" [delayed]="false" />
                <span class="said">[delayed]="false"</span>
              </div>
            }
            <button naif-button size="sm" (click)="replay()">Load again</button>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSpinner"
        [rows]="[
          ['naif-spinner', 'component', '—', 'progressbar, değersiz; UIStruct’ın strct-spinner’ı'],
          [
            'size',
            'NaifSpinnerSize',
            'md',
            'sm · md · lg: kutunun ölçüsü; söz varken sözün genişliği',
          ],
          ['label', 'string', '—', 'Söz yokken adı; boşsa sözcüklerin “Loading”i'],
          ['caption', 'string', '—', 'Çizginin üstündeki söz; adı da olur'],
          ['delayed', 'boolean', 'true', 'delay-loading kadar bekler; false hemen gösterir'],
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
      .rows {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
        justify-items: start;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
      }
      .panel {
        display: grid;
        place-items: center;
        inline-size: 320px;
        max-inline-size: 100%;
        block-size: 120px;
        background: var(--nf-surface-sheet);
      }
      .pair {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 32px;
      }
      .cell {
        display: grid;
        gap: 8px;
        justify-items: start;
      }
      .said {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class SpinnerSection {
  private readonly run = signal(0);
  protected readonly runs = computed(() => [this.run()]);

  protected replay(): void {
    this.run.update((n) => n + 1);
  }
}
