import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  NaifButton,
  NaifSheet,
  NaifSheetActions,
  NaifSheetFooter,
  NaifSheetRow,
  NaifBadge,
  NaifStatus,
  NaifStatusExtra,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

interface Operation {
  at: string;
  verb: string;
  object: string;
  state: NaifStatus | NaifStatusExtra;
  said: string;
}

/** §6's sheet: the data surface the datagrid, the property sheet and the tree are laid on. */
@Component({
  selector: 'app-sheet-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifSheet,
    NaifSheetActions,
    NaifSheetFooter,
    NaifSheetRow,
    NaifBadge,
  ],
  template: `
    <section class="component" id="sheet" aria-labelledby="sheet-h">
      <div class="component__label nf-cetvel" lang="en">§6 · Sheet</div>
      <h2 id="sheet-h" class="component__title">Sheet ve band</h2>
      <p class="component__lead">
        Sayfanın kendi bilgisi zeminde açık durur; başka bir nesne ya da bir veri listesi ise
        zeminden bir ton açık bir kâğıda, sheet'e çıkar; etrafına çizgi çekilmez, kâğıt zeminden
        gölgesiyle kalkar. Başında grubun adını taşıyan bir band, sonunda isteğe bağlı bir alt band
        vardır; aradaki satırlar kenardan kenara en silik çizgiyle ayrılır. Datagrid, property sheet
        ve ağaç paneli bu kâğıda yazılır. Sayfanın üstünde açılan katmanlar da çerçevesiz kâğıttır,
        yalnız daha derin bir gölgeyle kalkar; sheet sayfanın içindeki veri yüzeyidir.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Yüzey</b><code>surface-sheet</code>; çevresinde çizgi yok, zeminden
          <code>sheet-shadow</code> ile kalkar (K-80)
        </p>
        <p class="nf-note">
          <b>Band</b><code>surface-band</code>, en az 40 px, iç boşluk 0 12 0 16; altında
          <code>line-frame</code>. Grup adı LABEL, <code>text-primary</code>, gerçek bir başlık
          (h3); açıklama 12 <code>text-tertiary</code>, eylemler sağda
        </p>
        <p class="nf-note">
          <b>Satır</b>en az 44 px, iç boşluk 6 16; altında <code>line-row</code>, sonuncuda yok
        </p>
        <p class="nf-note">
          <b>Alt band</b>iç boşluk 8 12 8 16; üstünde <code>line-frame</code>; 12.5
          <code>text-tertiary</code>
        </p>
        <p class="nf-note">
          <b>Görünürlük</b>frame → row: içteki çizgi bandın çizgisinden hiç belirgin olmaz
        </p>
        <p class="nf-note">
          <b>Yoğunluk</b>bu ölçüler yoğunlukla değişmez; datagrid'in sık satırı Faz 4'te
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §2, §6, §12; K-9</p>
      </div>

      <app-demo
        letter="A"
        heading="Band, satırlar, alt band"
        description="Son işlemler bir veri listesidir: sheet'e çıkar. Band grubun adını ve sağda bir eylemi taşır; satırlar kenardan kenara line-row ile ayrılır, sonuncunun altını çerçeve kapatır; alt band kaçta kaç olduğunu söyler."
      >
        <ng-template>
          <naif-sheet class="activity" title="Recent operations">
            <a naif-button variant="flat" size="sm" naifSheetActions href="#sheet">View all</a>
            <ol class="list">
              @for (op of operations; track op.at) {
                <li naifSheetRow class="op">
                  <time class="op__at">{{ op.at }}</time>
                  <span class="op__what"
                    >{{ op.verb }} <span class="op__object">{{ op.object }}</span></span
                  >
                  <naif-badge class="op__state" [status]="op.state">{{ op.said }}</naif-badge>
                </li>
              }
            </ol>
            <naif-sheet-footer>
              <span><span class="strong">1–4</span> of 128 operations</span>
              <span class="mono">today · 11:40</span>
            </naif-sheet-footer>
          </naif-sheet>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Band notu ve bandsız sheet"
        description="Bandın notu, eylemlerin solunda sessiz bir sözdür: Refreshing…, 1 field editing; değiştiğinde ekran okuyucuya kibarca söylenir. Adı ve eylemi olmayan sheet band taşımaz; satırlar doğrudan kâğıdın kenarından başlar."
      >
        <ng-template>
          <div class="pair">
            <naif-sheet title="Cluster shared volumes" description="Refreshing…">
              <button
                naif-button
                variant="flat"
                size="sm"
                icon="refresh"
                iconOnly
                aria-label="Refresh volumes"
                naifSheetActions
              ></button>
              <ul class="list">
                @for (v of volumes; track v[0]) {
                  <li naifSheetRow class="vol">
                    <span class="mono">{{ v[0] }}</span>
                    <span class="num"
                      >{{ v[1] }} <span class="unit">{{ v[2] }}</span></span
                    >
                  </li>
                }
              </ul>
            </naif-sheet>
            <naif-sheet>
              <ul class="list" aria-label="Owner nodes">
                @for (v of owners; track v[0]) {
                  <li naifSheetRow class="vol">
                    <span class="mono">{{ v[0] }}</span>
                    <naif-badge [status]="v[1] === 'Up' ? 'success' : 'accent'">{{
                      v[1]
                    }}</naif-badge>
                  </li>
                }
              </ul>
            </naif-sheet>
          </div>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSheet"
        [rows]="[
          ['naif-sheet', 'component', '—', 'Veri yüzeyi: surface-sheet + sheet-shadow, çizgisiz'],
          ['title', 'string', '—', 'Band başlığı, LABEL text-primary; boşsa başlık yok'],
          ['level', '2 | 3 | 4 | 5 | 6', '3', 'Başlığın düzeyi'],
          ['description', 'string', '—', 'Bandda sessiz söz; aria-live polite'],
          ['[naifSheetActions]', 'directive', '—', 'Bandın sağ ucu; band onunla da görünür'],
          ['[naifSheetRow]', 'directive', '—', 'Kenardan kenara satır, line-row; sonuncuda yok'],
          ['naif-sheet-footer', 'component', '—', 'Alt band: surface-band, üstte line-frame'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .activity {
        max-width: 760px;
      }
      .list {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .op {
        display: grid;
        grid-template-columns: 56px minmax(0, 1fr) auto;
        gap: 16px;
      }
      .op__at,
      .mono {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .op__at {
        color: var(--nf-text-tertiary);
      }
      .op__what {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .op__object {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .op__state {
        font: var(--nf-type-meta);
      }
      .strong {
        color: var(--nf-text-primary);
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        align-items: start;
      }
      .vol {
        justify-content: space-between;
      }
      .num {
        font-weight: 600;
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
      @media (max-width: 720px) {
        .pair {
          grid-template-columns: minmax(0, 1fr);
        }
        .op {
          grid-template-columns: 56px minmax(0, 1fr);
          row-gap: 4px;
        }
        .op__state {
          grid-column: 2;
        }
      }
    `,
  ],
})
export class SheetSection {
  protected readonly operations: Operation[] = [
    {
      at: '11:40',
      verb: 'Reconcile',
      object: 'DC2.TnD.VG.01',
      state: 'success',
      said: 'Completed',
    },
    {
      at: '11:32',
      verb: 'Rescan CSVs on',
      object: 'DC2.TnD.CL.01',
      state: 'accent',
      said: 'Running · 64%',
    },
    {
      at: '11:05',
      verb: 'Live migrate',
      object: 'SQL-PRD-01 → HV-DC2-N04',
      state: 'critical',
      said: 'Failed',
    },
    {
      at: '10:48',
      verb: 'Create checkpoint of',
      object: 'MQ-PRD-01',
      state: 'success',
      said: 'Completed',
    },
  ];
  protected readonly volumes = [
    ['Volume1', '5.86', 'TB'],
    ['Volume2', '2.41', 'TB'],
    ['Volume3', '147', 'GB'],
  ];
  protected readonly owners = [
    ['HV-DC2-N01', 'Up'],
    ['HV-DC2-N02', 'Paused · drained'],
    ['HV-DC2-N03', 'Up'],
  ];
}
