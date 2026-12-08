import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifDiff } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const RUNNING = `apiVersion: v2
kind: VirtualMachineTemplate
metadata:
  name: sql-standard
  cluster: DC2.TnD.CL.01
spec:
  generation: 2
  processors: 8
  memory:
    startup: 16GB
    dynamic: false
  network:
    - switch: DC2.mVS.Prd.Int.Gen.1
      vlan: 711
  storage:
    - path: DC2.CSV.Prd.Int.T01.L003
      size: 200GB
      qos: none
  integration:
    version: 10.27
    timeSync: true
  backup:
    policy: daily-23
    retention: 14`;

const DRAFT = `apiVersion: v2
kind: VirtualMachineTemplate
metadata:
  name: sql-standard
  cluster: DC2.TnD.CL.01
spec:
  generation: 2
  processors: 8
  memory:
    startup: 24GB
    dynamic: false
  network:
    - switch: DC2.mVS.Prd.Int.Gen.1
      vlan: 711
  storage:
    - path: DC2.CSV.Prd.Int.T01.L003
      size: 200GB
      qos: QoS-TnD-Standard
  integration:
    version: 10.28
  backup:
    policy: daily-23
    retention: 14`;

/** Two versions of a text, line against line. */
@Component({
  selector: 'app-diff-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifDiff],
  template: `
    <section class="component" id="diff" aria-labelledby="diff-h">
      <div class="component__label nf-cetvel" lang="en">§13 · Diff</div>
      <h2 id="diff-h" class="component__title">Fark</h2>
      <p class="component__lead">
        Bir metnin iki sürümü, satır satır: onay bekleyen bir değişiklik, çalışana karşı bir
        yapılandırma. Kod kutusudur, iki metinle: gölgesiyle kalkan zeminin tonu, şeritte ad, dil,
        sayılar ve yeni metnin kopyası. Eklenen satır accent'in soluk plakasında durur, uygulanmamış
        yeni değer gibi; çıkan satır, bir şey götüren tehlikenin soluk tonunda. Satır işaretiyle de
        ayrılır, renksiz okunur. Uzun bir değişmeyen bölüm katlanır ve açılır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Kutu</b><code>surface-ground</code> + <code>sheet-shadow</code>, çizgisiz (K-80);
          başlık
          <code>surface-band</code>
        </p>
        <p class="nf-note"><b>Eklenen</b><code>fill-accent-plate</code>, “+” <code>accent</code></p>
        <p class="nf-note">
          <b>Çıkan</b><code>fill-critical-quiet</code>, “−” <code>status-critical</code>
        </p>
        <p class="nf-note">
          <b>Numara, işaret</b>CSS çizer: seçilmez, kopyalanmaz; okuyucu “added”, “removed” duyar
        </p>
        <p class="nf-note"><b>Katlama</b><code>fill-plate</code> plakası, hover koyulaşır</p>
        <p class="nf-note"><b>Kaynak</b>spec §9, §13; K-45, K-53</p>
      </div>

      <app-demo
        letter="A"
        heading="Birleşik"
        description="Bir şablonun taslağı çalışana karşı: bellek, QoS ilkesi ve sürüm değişiyor, bir satır çıkıyor. Değişikliğin üç satır çevresi gösterilir, gerisi katlanır; katlamaya basınca açılır."
      >
        <ng-template>
          <naif-diff [before]="running" [after]="draft" title="sql-standard.yaml" language="yaml" />
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Yan yana"
        description="mode=split: solda çalışan, sağda taslak; çıkan ve eklenen satırlar karşılıklı. Eşi olmayan satırın karşısı şeridin tonundadır. maxHeight: satırlar kutunun içinde kayar."
      >
        <ng-template>
          <naif-diff
            [before]="running"
            [after]="draft"
            mode="split"
            title="sql-standard.yaml"
            beforeLabel="Running"
            afterLabel="Draft"
            [context]="1"
            [maxHeight]="260"
          />
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDiff"
        [rows]="[
          ['naif-diff', 'component', '—', 'İki metin, satır satır'],
          ['before / after', 'string', '—', 'Eski ve yeni metin'],
          ['mode', 'unified | split', 'unified', 'Tek kolon ya da yan yana'],
          ['context', 'number', '3', 'Değişikliğin çevresi; 0 katlamaz'],
          ['title / language', 'string', 'Diff / “”', 'Başlıkta ad; dil LABEL'],
          ['beforeLabel / afterLabel', 'string', 'Before / After', 'Yan yana başlıkları'],
          [
            'copyable / copyAfterLabel',
            'boolean / string',
            'true / Copy new version',
            'Yeni metni kopyalar',
          ],
          ['unchangedLabel', 'string', 'unchanged lines', 'Katlamanın sözü'],
          ['maxHeight', 'number | null', 'null', 'px; ötesi kayar'],
          [
            'naifComputeDiff(before, after)',
            'function',
            '—',
            'NaifDiffRow[]: { type, oldNo, newNo, text }',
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
export class DiffSection {
  protected readonly running = RUNNING;
  protected readonly draft = DRAFT;
}
