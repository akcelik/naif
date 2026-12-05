import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NaifButton, NaifStepAction, NaifStepState, NaifSteps } from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const RUN: NaifStepState[] = [
  { id: 'check', label: 'Check', state: 'done' },
  { id: 'download', label: 'Download', state: 'done' },
  { id: 'drain', label: 'Drain', state: 'skipped', description: 'The host was already drained' },
  { id: 'install', label: 'Install', state: 'active', description: 'Applying 6 updates' },
  { id: 'restart', label: 'Restart', state: 'pending' },
  { id: 'verify', label: 'Verify', state: 'pending' },
];

const TROUBLE: NaifStepState[] = [
  { id: 'check', label: 'Check', state: 'done' },
  { id: 'download', label: 'Download', state: 'done' },
  {
    id: 'install',
    label: 'Install',
    state: 'failed',
    description: 'KB5044284 returned 0x800f0922',
  },
  { id: 'restart', label: 'Restart', state: 'blocked', description: 'Waits for Install' },
  { id: 'verify', label: 'Verify', state: 'planned' },
];

const PLAN: NaifStepState[] = [
  { id: 'maint', label: 'Enter maintenance', state: 'planned' },
  { id: 'migrate', label: 'Migrate 12 VMs', state: 'planned' },
  { id: 'update', label: 'Install updates', state: 'planned' },
  { id: 'back', label: 'Back in service', state: 'planned' },
];

const METHOD: NaifStepState[] = [
  {
    id: 'baseline',
    label: 'Baseline',
    state: 'done',
    description: 'Capture what each host has installed.',
  },
  {
    id: 'compare',
    label: 'Compare',
    state: 'active',
    description: 'Hold it against the approved catalogue.',
  },
  {
    id: 'stage',
    label: 'Stage',
    state: 'planned',
    description: 'Download what is missing, host by host.',
  },
];

const HOSTS: { name: string; steps: NaifStepState[] }[] = [
  {
    name: 'HV-DC2-N04',
    steps: [
      { id: 'c', label: 'Check', state: 'done' },
      { id: 'd', label: 'Download', state: 'done' },
      { id: 'i', label: 'Install', state: 'active', description: 'Applying 6 updates' },
      { id: 'r', label: 'Restart', state: 'pending' },
      { id: 'v', label: 'Verify', state: 'pending' },
    ],
  },
  {
    name: 'HV-DC2-N05',
    steps: [
      { id: 'c', label: 'Check', state: 'done' },
      { id: 'd', label: 'Download', state: 'done' },
      { id: 'i', label: 'Install', state: 'done' },
      { id: 'r', label: 'Restart', state: 'done' },
      { id: 'v', label: 'Verify', state: 'done' },
    ],
  },
  {
    name: 'HV-DC2-N06',
    steps: [
      { id: 'c', label: 'Check', state: 'done' },
      { id: 'd', label: 'Download', state: 'failed', description: 'The repository did not answer' },
      { id: 'i', label: 'Install', state: 'blocked' },
      { id: 'r', label: 'Restart', state: 'blocked' },
      { id: 'v', label: 'Verify', state: 'blocked' },
    ],
  },
  {
    name: 'HV-DC2-N07',
    steps: [
      { id: 'c', label: 'Check', state: 'done' },
      { id: 'd', label: 'Download', state: 'skipped', description: 'Already up to date' },
      { id: 'i', label: 'Install', state: 'skipped' },
      { id: 'r', label: 'Restart', state: 'skipped' },
      { id: 'v', label: 'Verify', state: 'done' },
    ],
  },
];

/** Decision K-54: a process the user watches rather than drives. */
@Component({
  selector: 'app-steps-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, ForceState, NaifButton, NaifStepAction, NaifSteps],
  template: `
    <section class="component" id="steps" aria-labelledby="steps-h">
      <div class="component__label nf-cetvel" lang="en">§9 · Steps</div>
      <h2 id="steps-h" class="component__title">Adımlar</h2>
      <p class="component__lead">
        Kullanıcının sürmediği, izlediği bir süreç: bir sunucunun güncellemesi (Check → Download →
        Install → Verify), numaralı bir yöntem. Sihirbazın listesi yanlış denetimdir, çünkü adımları
        kullanıcı başlatmadı ve birine geri dönemez; günlük ise geçmiştir. İkisi de "atlandı" ya da
        "engellendi" demez. Her görünüş durumu bir şekil ve bir sözle söyler, yalnız renkle asla:
        bitti bir onay, başarısız kritik işaret, engelli uyarı, atlanan bir çizgi ve üstü çizili ad,
        sürmekte olan accent nokta, henüz değil bir halka. Dikey liste ve kartlar sihirbazın adım
        yüzünü kullanır; ikisi aynı çizimi paylaşır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Satır</b><code>pills</code>: işaret ve ad, aralarında 16 px <code>line-rule</code>;
          plaka yok, adım bir denetim değildir
        </p>
        <p class="nf-note">
          <b>Renk</b>iyi giderken söz nötr; ötesinde durumun rengi; sürerken accent (§9)
        </p>
        <p class="nf-note">
          <b>Dikey, kart</b>sihirbazın yüzü (K-38): 20 px işaret kolonu, ad, satır; sürmekte olanın
          başında 2 px accent işaret
        </p>
        <p class="nf-note">
          <b>Ray</b><code>rail</code>: adım başına 2 px bir kesit; bitti, başarısız, engelli kendi
          renginde; sürmekte olanda yükleme çizgisi akar; atlanan kesik
        </p>
        <p class="nf-note">
          <b>Açıklama</b>kartta yazılır; ötekilerde Naif tooltip'inde, adım klavyeyle erişilir
        </p>
        <p class="nf-note">
          <b>Erişim</b><code>ol</code>, adı <code>label</code>; sürmekte olan
          <code>aria-current="step"</code>; her adın ardından durumun sözü
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §9; K-38, K-54</p>
      </div>

      <app-demo
        letter="A"
        heading="Bir güncelleme, satırda"
        description="Bitenler onayla, atlanan çizgiyle ve üstü çizili, sürmekte olan accent noktayla, bekleyenler halkayla. İkinci satırda işler ters gitti: başarısız kırmızı, engelli kehribar. Açıklamalı adım odakta, data-naif-state ile sabitlendi; açıklama tooltip'tedir."
      >
        <ng-template>
          <div class="stack" [appForceState]="{ '.first li:nth-child(3)': 'focus' }">
            <naif-steps class="first" [steps]="run" label="Update HV-DC2-N04" />
            <naif-steps [steps]="trouble" label="Update HV-DC2-N06" />
            <naif-steps [steps]="plan" label="Migration plan" numbered />
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Dikey ve noktalar"
        description="Dikey liste sihirbazın adım yüzüdür: sürmekte olanın başında 2 px accent işaret. Uzun bir koşu noktalara iner; adlar gözle değil, ekran okuyucuyla okunur."
      >
        <ng-template>
          <div class="pair">
            <naif-steps class="vertical" [steps]="run" orientation="vertical" label="Update" />
            <div class="stack">
              <naif-steps [steps]="run" appearance="dots" label="Update HV-DC2-N04" />
              <naif-steps [steps]="trouble" appearance="dots" label="Update HV-DC2-N06" />
              <naif-steps [steps]="run" dense label="Update HV-DC2-N04" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Raylar: bir sütun sunucu"
        description="Adım başına eşit bir kesit; adlar bir kez, üstte. Bitti yeşil, başarısız kırmızı, engelli kehribar; sürmekte olanın kesitinde yükleme çizgisi akar, böylece renksiz de bitmişten ayrılır; atlanan kesik."
      >
        <ng-template>
          <div class="rails">
            <span></span>
            <naif-steps [steps]="hosts[0].steps" appearance="rail" names="only" />
            @for (host of hosts; track host.name) {
              <span class="rails__name">{{ host.name }}</span>
              <naif-steps
                [steps]="host.steps"
                appearance="rail"
                names="none"
                [label]="'Update ' + host.name"
              />
            }
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Kartlar: numaralı bir yöntem"
        description="Her adım kendi açıklaması ve eylemiyle bir sheet. Numara henüz bitmemiş adımlarda durur; biten onayını taşır."
      >
        <ng-template>
          <naif-steps class="cards" [steps]="method" appearance="cards" label="Patch method">
            <ng-template naifStepAction let-step>
              @if (step.state === 'active') {
                <button naif-button size="sm" variant="primary">Run</button>
              }
            </ng-template>
          </naif-steps>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifSteps"
        [rows]="[
          ['naif-steps', 'component', '—', 'İzlenen bir süreç; ol'],
          ['steps', 'NaifStepState[]', 'zorunlu', 'id, label, state, description'],
          ['appearance', 'pills | dots | cards | rail', 'pills', 'Görünüş'],
          [
            'names',
            'under | none | only',
            'under',
            'Rayın adları: altta, yalnız okunur, yalnız adlar',
          ],
          ['orientation', 'horizontal | vertical', 'horizontal', 'Dikeyde sihirbazın yüzü'],
          ['numbered', 'boolean', 'false', 'Henüz bitmemiş adımlara numara'],
          ['dense', 'boolean', 'false', 'Uzun bir listenin satırı için sık'],
          ['label', 'string', '—', 'Listenin adı'],
          ['wrap', 'boolean', 'false', 'Uzun ad kırılır, üç nokta yok'],
          ['labels', 'Partial<NaifStepsLabels>', '{}', 'NaifText.stepState üstüne sözler'],
          ['ng-template[naifStepAction]', 'slot', '—', 'Kartta adımın eylemi; bağlam adım'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stack {
        display: grid;
        gap: 20px;
        align-content: start;
      }
      .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
        gap: 32px;
        max-width: 760px;
      }
      .vertical {
        max-width: 260px;
      }
      .rails {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        align-items: center;
        gap: 12px 16px;
        max-width: 640px;
      }
      .rails__name {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .cards {
        max-width: 760px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class StepsSection {
  protected readonly run = RUN;
  protected readonly trouble = TROUBLE;
  protected readonly plan = PLAN;
  protected readonly method = METHOD;
  protected readonly hosts = HOSTS;
}
