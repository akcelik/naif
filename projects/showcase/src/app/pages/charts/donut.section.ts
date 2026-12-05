import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifDonut, NaifDonutSegment } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** Decision K-56: parts of a whole — VMs by state, capacity by tier. */
@Component({
  selector: 'app-donut-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifDonut],
  template: `
    <section class="component" id="donut" aria-labelledby="donut-h">
      <div class="component__label nf-cetvel" lang="en">§20 · Donut</div>
      <h2 id="donut-h" class="component__title">Halka</h2>
      <p class="component__lead">
        Bir bütünün parçaları: duruma göre sanal makineler, katmana göre kapasite. Renk yine
        durumdur: durumu olan dilim o durumun renginde, olmayanlar dört mürekkep tonundan sırayla
        birini alır. Dörtten çok nötr parça bir halkaya girmez; o iş sıralı çubuğundur. Dilimlerin
        uçları düzdür, aralarında bir boşluk kalır, halka açılışta dönmez. İmleç bir dilimin ya da
        anahtardaki satırının üstüne gelince dilimin dışında 2 px bir işaret belirir, ortada değeri
        ve payı okunur; başka hiçbir şey kıpırdamaz.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Halka</b>120 px, 8 px kalınlık; iz <code>line-divider</code>; dilimler arası 3°
        </p>
        <p class="nf-note">
          <b>Mürekkep</b><code>text-primary</code> · <code>text-secondary</code> ·
          <code>text-tertiary</code> · <code>line-control</code>
        </p>
        <p class="nf-note"><b>Orta</b>değer 22/600; altında söz 12.5 <code>text-tertiary</code></p>
        <p class="nf-note">
          <b>Anahtar</b>8 px kare · ad · değer 500 · pay <code>text-tertiary</code>; boş satır
          sessiz kalır
        </p>
        <p class="nf-note"><b>İşaret</b>2 px <code>text-primary</code>, halkanın 3 px dışında</p>
        <p class="nf-note">
          <b>Erişim</b><code>role="img"</code>; her dilim değeri ve payıyla tek cümlede
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §20; UIStruct donut; K-56</p>
      </div>

      <app-demo
        letter="A"
        heading="Duruma göre makineler"
        description="Çalışan yeşil, hatalı kırmızı; durması bir arıza olmayan Stopped ve Saved mürekkepte. Hatalı makine yokken bile anahtarda kalır: “0 failed” bir bilgidir."
      >
        <ng-template>
          <naif-donut [segments]="vms" centerValue="44" centerLabel="VMs" legend />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Mürekkep tonları, anahtar altta"
        description="Durumu olmayan dört parça dört mürekkep tonunda; dar bir kartta anahtar halkanın altına iner. Anahtarsız küçük bir halka bir satırın içinde durabilir."
      >
        <ng-template>
          <div class="pair">
            <naif-donut
              [segments]="tiers"
              centerValue="38.4"
              centerLabel="TB used"
              legend
              legendPosition="below"
              [size]="140"
            />
            <div class="small">
              <naif-donut [segments]="small" [size]="48" [thickness]="6" [interactive]="false" />
              <span>Memory, 3 of 4 hosts over 70%</span>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDonut"
        [rows]="[
          [
            'segments',
            'NaifDonutSegment[]',
            'zorunlu',
            '{ value, label?, status?, ink? }, saat yönünde',
          ],
          ['size', 'number', '120', 'Halkanın eni ve boyu, px'],
          ['thickness', 'number', '8', 'Halkanın kalınlığı, px'],
          ['centerValue', 'string | number', '—', 'Ortadaki değer, imleç bir dilimde değilken'],
          ['centerLabel', 'string', '—', 'Değerin altındaki söz'],
          ['legend', 'boolean', 'false', 'Anahtar: kare · ad · değer · pay'],
          ['legendPosition', 'side | below', 'side', 'Anahtarın yeri'],
          ['keepEmpty', 'boolean', 'true', 'Sıfır dilim anahtarda sessizce kalır'],
          ['gap', 'number', '3', 'Dilimler arası boşluk, derece'],
          ['interactive', 'boolean', 'true', 'İmleç bir dilimi ortada okur'],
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
        align-items: center;
        gap: 40px;
        min-width: 0;
      }
      .small {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        color: var(--nf-text-secondary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class DonutSection {
  protected readonly vms: NaifDonutSegment[] = [
    { value: 33, label: 'Running', status: 'success' },
    { value: 8, label: 'Stopped' },
    { value: 3, label: 'Saved' },
    { value: 0, label: 'Failed', status: 'critical' },
  ];
  protected readonly tiers: NaifDonutSegment[] = [
    { value: 14.2, label: 'Performance' },
    { value: 11.8, label: 'Capacity' },
    { value: 8.1, label: 'Archive' },
    { value: 4.3, label: 'Replica' },
  ];
  protected readonly small: NaifDonutSegment[] = [
    { value: 3, label: 'Over 70%', status: 'warning' },
    { value: 1, label: 'Under 70%' },
  ];
}
