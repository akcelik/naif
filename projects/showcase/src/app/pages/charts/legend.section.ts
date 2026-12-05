import { ChangeDetectionStrategy, Component, WritableSignal, signal } from '@angular/core';
import { NaifLegend, NaifLegendItem } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-56: a key, for a drawing that cannot name its parts on itself. */
@Component({
  selector: 'app-legend-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifLegend],
  template: `
    <section class="component" id="legend" aria-labelledby="legend-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Legend</div>
      <h2 id="legend-h" class="component__title">Anahtar</h2>
      <p class="component__lead">
        Bir çizim parçalarını kendi üstünde adlandıramıyorsa yanında bir anahtar durur: bir halkanın
        dilimleri, bir akışın çizgi biçimleri, bir sayaç seçicisi. Çizgi grafiği buna ihtiyaç
        duymaz; serisi adını ucunda taşır. Kare bir durumun rengidir ya da dört mürekkep tonundan
        biridir, kendi rengi olmaz. Etkileşimli anahtarda her satır bir aç-kapa düğmesidir: kapanan
        seri çizilir, içi boşalır; seçicide seçilmeyen sade kalır, seçilenler işaret taşır.
        Seçilemeyen satır gizlenmez, nedenini ipucunda söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b>12.5 <code>text-secondary</code>; kare 8 px, nokta 6 px, çizgi 14 × 2 px
        </p>
        <p class="nf-note"><b>Değer</b>satırın sonunda <code>text-tertiary</code></p>
        <p class="nf-note">
          <b>Kapalı</b>üstü çizili, <code>text-tertiary</code>; kare içi boş 1 px halka
        </p>
        <p class="nf-note">
          <b>Düğme</b>dinlenirken plakasız; imleçte <code>fill-plate-hover</code>, odakta hâle
        </p>
        <p class="nf-note">
          <b>Erişim</b>liste; etkileşimde <code>aria-pressed</code>; seçilemeyen
          <code>aria-disabled</code> + ipucu
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20; UIStruct legend; K-13, K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir halkanın ve bir akışın anahtarı"
        description="Durumların renkleri ve sayıları, alt alta ve değerler hizalı; boş kategori sessiz. Yanında bir akışın çizgi biçimleri: düz, kesik, nokta."
      >
        <ng-template>
          <div class="pair">
            <naif-legend [items]="states" orientation="vertical" />
            <naif-legend [items]="edges" />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Açılıp kapanan seriler, seçilen sayaçlar"
        description="Bir grafiğin serileri aç-kapa düğmesidir; kapanan çizili ve boş. Sayaç seçicisinde seçilen işaret taşır; bu hostta toplanmayan sayaç kapalıdır ve nedenini ipucunda söyler."
      >
        <ng-template>
          <div class="pair">
            <naif-legend [items]="series()" interactive (itemToggle)="toggle(series, $event)" />
            <naif-legend
              [items]="counters()"
              interactive
              variant="picker"
              orientation="vertical"
              (itemToggle)="toggle(counters, $event)"
            />
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifLegend"
        [rows]="[
          [
            'items',
            'NaifLegendItem[]',
            'zorunlu',
            '{ label, value?, status?, ink?, shape?, muted?, off?, disabled?, disabledReason?, description? }',
          ],
          [
            'orientation',
            'horizontal | vertical',
            'horizontal',
            'vertical: alt alta, değerler sonda hizalı',
          ],
          ['interactive', 'boolean', 'false', 'Her satır aria-pressed taşıyan bir düğme'],
          [
            'variant',
            'legend | picker',
            'legend',
            'legend: kapalı seri çizili; picker: seçilen işaretli',
          ],
          ['(itemToggle)', 'string', '—', 'Değişen satırın adı'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .pair {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 32px 64px;
        min-width: 0;
      }
      .pair > naif-legend {
        min-width: 0;
        max-width: 100%;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class LegendSection {
  protected readonly states: NaifLegendItem[] = [
    { label: 'Running', value: 33, status: 'success' },
    { label: 'Stopped', value: 8 },
    { label: 'Saved', value: 3, ink: 2 },
    { label: 'Failed', value: 0, status: 'critical', muted: true },
  ];
  protected readonly edges: NaifLegendItem[] = [
    { label: 'Observed', shape: 'line' },
    { label: 'Inferred', shape: 'dash', ink: 3 },
    { label: 'Down', shape: 'line', status: 'critical' },
    { label: 'Endpoint', shape: 'dot', ink: 2 },
  ];
  protected readonly series = signal<NaifLegendItem[]>([
    { label: 'CPU', shape: 'line' },
    { label: 'Memory', shape: 'dash', ink: 2, off: true },
  ]);
  protected readonly counters = signal<NaifLegendItem[]>([
    { label: 'vm.cpu.usage', description: 'CPU use of the VM, from the host' },
    { label: 'vm.cpu.wait', off: true, description: 'CPU ready time, written by the agent' },
    {
      label: 'vm.disk.latency',
      off: true,
      disabled: true,
      disabledReason: 'Not collected on this host',
    },
  ]);

  protected toggle(list: WritableSignal<NaifLegendItem[]>, label: string): void {
    list.update((items) => items.map((i) => (i.label === label ? { ...i, off: !i.off } : i)));
  }
}
