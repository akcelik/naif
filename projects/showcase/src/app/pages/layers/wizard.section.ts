import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifModal,
  NaifModalContent,
  NaifModalCloseReason,
  NaifField,
  NaifInput,
  NaifToastService,
  NaifWizard,
  NaifStep,
  NaifWizardAside,
  NaifAlert,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';
import { ForceState } from '../shell/tabs.section';

const HOSTS = ['HV-DC2-N01', 'HV-DC2-N02', 'HV-DC2-N03', 'HV-DC2-N04'];
const STORES = ['CSV-01', 'CSV-02'];
const SWITCHES = ['LAN-Uplink', 'Storage-Net'];

/** §17, decision K-38: a task done in steps, most often as a wide dialog. */
@Component({
  selector: 'app-wizard-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    ForceState,
    NaifButton,
    NaifModal,
    NaifModalContent,
    NaifField,
    NaifInput,
    NaifWizard,
    NaifStep,
    NaifWizardAside,
    NaifAlert,
  ],
  template: `
    <section class="component" id="wizard" aria-labelledby="wizard-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Wizard</div>
      <h2 id="wizard-h" class="component__title">Sihirbaz</h2>
      <p class="component__lead">
        Birkaç adımda yapılan bir iş: yeni bir sanal makine, bir host'un kümeye katılması, bir ağın
        kurulması. Çoğu zaman geniş pencerenin kendisidir. Adımlar başta bir liste olarak durur;
        açık adım çini mavisinin 2 px'lik işaretini, geçilen adım bir onay işaretini taşır.
        Ulaşılmış adım bir basışla yeniden açılır, ilerideki açılmaz. Next, adım hazır olmadan pasif
        kalır ve nedenini söyler; son adımda eylemin adını alır: “Finish” değil, “Create VM”. Geri
        dönmek yazılanı kaybettirmez; her adımın içeriği bir kez kurulur ve saklanır.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Pencere</b><code>size="lg"</code>, 880 px; footer gövdenin dibinde durur
        </p>
        <p class="nf-note">
          <b>Chromeless</b>pencere sihirbazın kendisidir: 200 liste + 880 form = 1080
          (<code>dialog-w-xl</code>); özet formu daraltmaz, bütüne 220 ekler
        </p>
        <p class="nf-note">
          <b>Liste</b>200 px; adım 14/400, satırı 12.5 <code>text-tertiary</code>; numara mono; açık
          adım 500 ve 2 px <code>accent</code>; ayırıcı <code>line-divider</code>
        </p>
        <p class="nf-note">
          <b>Bölme</b>sayaç LABEL, adın 16/600 başlığı, satırı 14 <code>text-secondary</code>; adım
          18 px aşağıda
        </p>
        <p class="nf-note"><b>Özet</b>220 px, bölmenin yanında; 780 px'ten darda altında</p>
        <p class="nf-note">
          <b>Dar</b>560 px'ten darda liste çekilir, yerini “Step 2 of 4” sayacı tutar
        </p>
        <p class="nf-note">
          <b>Odak</b>Next, Back ve liste odağı yeni adımın başlığına taşır; sayfanın verdiği
          <code>current</code> taşımaz
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17; karar K-38</p>
      </div>

      <app-demo
        letter="A"
        heading="Pencerenin içinde"
        description="Geniş pencere, ikinci adımda, yerinde ve hareketsiz çizildi. Identity geçildi, Placement açık, sonrası ilerde. Yanda özet o ana kadar seçileni gösterir. Footer'da önce Cancel, sonra Back ve Next."
      >
        <ng-template>
          <div class="figure-scroll" role="region" tabindex="0" aria-label="Pencerede sihirbaz">
            <naif-modal inline title="New virtual machine" size="lg">
              <naif-wizard
                finishLabel="Create VM"
                [current]="1"
                description="Recorded in the audit log"
              >
                <naif-step label="Identity" description="Name and generation">
                  <div class="form">
                    <naif-field label="Name">
                      <input naif-input value="SQL-PRD-02" autocomplete="off" />
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Placement" description="Host and storage">
                  <div class="form">
                    <naif-field label="Host">
                      <select naif-input>
                        @for (h of hosts; track h) {
                          <option [selected]="h === 'HV-DC2-N03'">{{ h }}</option>
                        }
                      </select>
                    </naif-field>
                    <naif-field label="Storage" hint="Cluster shared volume for the disks.">
                      <select naif-input>
                        @for (s of stores; track s) {
                          <option>{{ s }}</option>
                        }
                      </select>
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Network" description="Switch and VLAN"> network </naif-step>
                <naif-step label="Review">review</naif-step>
                <dl naifWizardAside class="summary">
                  <div>
                    <dt>Name</dt>
                    <dd class="mono">SQL-PRD-02</dd>
                  </div>
                  <div>
                    <dt>Generation</dt>
                    <dd>2</dd>
                  </div>
                  <div>
                    <dt>Host</dt>
                    <dd class="mono">HV-DC2-N03</dd>
                  </div>
                  <div>
                    <dt>Storage</dt>
                    <dd class="mono">CSV-01</dd>
                  </div>
                </dl>
              </naif-wizard>
            </naif-modal>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı"
        description="Gerçek pencere: adı yazılmadan Next pasif kalır ve nedenini söyler. Son adımda Create VM gönderir; beklerken eylem çizgisini yürütür, Back ve liste bekler. Bitince pencere kapanır, sonuç bir toast olarak gelir."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="vm" (click)="openVm()">New virtual machine…</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>

          <naif-modal
            #vmDialog
            title="New virtual machine"
            size="lg"
            [(open)]="vmOpen"
            (closed)="vmClosed($event)"
          >
            <ng-template naifModalContent>
              <naif-wizard
                finishLabel="Create VM"
                description="Recorded in the audit log"
                [submitting]="creating()"
                (finished)="createVm(vmDialog)"
              >
                <naif-step
                  label="Identity"
                  description="Name and generation"
                  [canAdvance]="vmName().trim().length > 0"
                  blockedReason="Give the virtual machine a name"
                >
                  <div class="form">
                    <naif-field label="Name" hint="As it will appear in the inventory.">
                      <input
                        naif-input
                        autocomplete="off"
                        [value]="vmName()"
                        (input)="vmName.set(value($event))"
                      />
                    </naif-field>
                    <naif-field label="Generation">
                      <select naif-input (change)="vmGeneration.set(value($event))">
                        <option>2</option>
                        <option>1</option>
                      </select>
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Placement" description="Host and storage">
                  <div class="form">
                    <naif-field label="Host">
                      <select naif-input (change)="vmHost.set(value($event))">
                        @for (h of hosts; track h) {
                          <option>{{ h }}</option>
                        }
                      </select>
                    </naif-field>
                    <naif-field label="Storage">
                      <select naif-input (change)="vmStore.set(value($event))">
                        @for (s of stores; track s) {
                          <option>{{ s }}</option>
                        }
                      </select>
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Network" description="Switch and VLAN">
                  <div class="form">
                    <naif-field label="Virtual switch">
                      <select naif-input (change)="vmSwitch.set(value($event))">
                        @for (s of switches; track s) {
                          <option>{{ s }}</option>
                        }
                      </select>
                    </naif-field>
                    <naif-field label="VLAN ID" hint="Leave empty for untagged traffic.">
                      <input
                        naif-input
                        inputmode="numeric"
                        autocomplete="off"
                        [value]="vmVlan()"
                        (input)="vmVlan.set(value($event))"
                      />
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Review" description="Check before creating">
                  <dl class="summary summary--review">
                    <div>
                      <dt>Name</dt>
                      <dd class="mono">{{ vmName() }}</dd>
                    </div>
                    <div>
                      <dt>Generation</dt>
                      <dd>{{ vmGeneration() }}</dd>
                    </div>
                    <div>
                      <dt>Host</dt>
                      <dd class="mono">{{ vmHost() }}</dd>
                    </div>
                    <div>
                      <dt>Storage</dt>
                      <dd class="mono">{{ vmStore() }}</dd>
                    </div>
                    <div>
                      <dt>Network</dt>
                      <dd class="mono">
                        {{ vmSwitch() }}{{ vmVlan() ? ' · VLAN ' + vmVlan() : '' }}
                      </dd>
                    </div>
                  </dl>
                </naif-step>
              </naif-wizard>
            </ng-template>
          </naif-modal>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Durumlar ve sayfada"
        description="Pencerenin dışında sihirbaz zeminden gölgesiyle kalkan kendi kâğıdıdır, çevresine çizgi çekilmez (K-80); Cancel taşımaz. Üstte hover ve odak data-naif-state ile sabitlendi. Altta bekleyen Next ile gönderilen son adım; ikisi de 560 px'ten dar, liste çekilmiş, yerini sayaç tutuyor."
      >
        <ng-template>
          <div class="states">
            <div class="cell cell--wide">
              <div class="nf-label" lang="en">Hover · focus</div>
              <naif-wizard
                finishLabel="Create VM"
                [current]="2"
                [appForceState]="{
                  '.naif-wizard__item:nth-child(1) > .naif-wizard__step': 'hover',
                  '.naif-wizard__item:nth-child(2) > .naif-wizard__step': 'focus',
                }"
              >
                <naif-step label="Identity" description="Name and generation"> identity </naif-step>
                <naif-step label="Placement" description="Host and storage"> placement </naif-step>
                <naif-step label="Network" description="Switch and VLAN">
                  <div class="form">
                    <naif-field label="Virtual switch">
                      <select naif-input>
                        @for (s of switches; track s) {
                          <option>{{ s }}</option>
                        }
                      </select>
                    </naif-field>
                  </div>
                </naif-step>
                <naif-step label="Review">review</naif-step>
              </naif-wizard>
            </div>
            <div class="cell">
              <div class="nf-label" lang="en">Next held</div>
              <naif-wizard finishLabel="Join host">
                <naif-step
                  label="Address"
                  description="Where the host answers"
                  [canAdvance]="false"
                  blockedReason="Give the host's address"
                >
                  <naif-field label="Address">
                    <input naif-input autocomplete="off" />
                  </naif-field>
                </naif-step>
                <naif-step label="Credentials">credentials</naif-step>
                <naif-step label="Review">review</naif-step>
              </naif-wizard>
            </div>
            <div class="cell">
              <div class="nf-label" lang="en">Submitting</div>
              <naif-wizard finishLabel="Join host" [current]="2" submitting>
                <naif-step label="Address">address</naif-step>
                <naif-step label="Credentials">credentials</naif-step>
                <naif-step label="Review" description="Check before joining">
                  <dl class="summary summary--review">
                    <div>
                      <dt>Host</dt>
                      <dd class="mono">HV-DC2-N05</dd>
                    </div>
                    <div>
                      <dt>Cluster</dt>
                      <dd class="mono">HV-DC2</dd>
                    </div>
                  </dl>
                </naif-step>
              </naif-wizard>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Başlıklı liste, atlanan adım ve sıra"
        description="Solda başlıklı dikey liste: başlığın altında ilerlemenin 2 px'lik çizgisi ve sözü; Storage adımı izlenen yolun dışında kaldı, adı çizili, açılmaz. Sağda aynı iş bir sıra olarak: liste bölmenin üstünde, açık adımın işareti altında."
      >
        <ng-template>
          <div class="states">
            <div class="cell cell--wide">
              <div class="nf-label" lang="en">Vertical · title</div>
              <naif-wizard finishLabel="Create VM" title="New virtual machine" [current]="2">
                <naif-step label="Identity" description="Name and generation">identity</naif-step>
                <naif-step label="Storage" description="Disks and volumes" skipped>
                  storage
                </naif-step>
                <naif-step label="Network" description="Switch and VLAN">network</naif-step>
                <naif-step label="Review">review</naif-step>
              </naif-wizard>
            </div>
            <div class="cell cell--wide">
              <div class="nf-label" lang="en">Horizontal</div>
              <naif-wizard finishLabel="Create VM" orientation="horizontal" [current]="1">
                <naif-step label="Identity">identity</naif-step>
                <naif-step label="Placement">placement</naif-step>
                <naif-step label="Network">network</naif-step>
                <naif-step label="Review">review</naif-step>
              </naif-wizard>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Adımların dışındaki içerik"
        description="Adım ya da özet olmayan içerik bölmede, yazıldığı yerde durur ve her adımda görünür: üstte bütün iş için bir alert, altta bir dipnot. Adımı değiştirin; ikisi yerinden oynamaz, yalnız aradaki adım değişir. UIStruct’ın varsayılan yuvası budur."
      >
        <ng-template>
          <naif-wizard finishLabel="Move SQL-PRD-01" title="Live migration" [(current)]="moveStep">
            <naif-alert status="info" [live]="false">
              SQL-PRD-01 keeps running while it moves; its memory is copied twice.
            </naif-alert>
            <naif-step label="Destination" description="Host in the same cluster">
              <div class="form">
                <naif-field label="Host">
                  <select naif-input>
                    @for (h of hosts; track h) {
                      <option>{{ h }}</option>
                    }
                  </select>
                </naif-field>
              </div>
            </naif-step>
            <naif-step label="Storage" description="Where its disks stay">
              <div class="form">
                <naif-field label="Volume">
                  <select naif-input>
                    @for (s of stores; track s) {
                      <option>{{ s }}</option>
                    }
                  </select>
                </naif-field>
              </div>
            </naif-step>
            <naif-step label="Review">
              <dl class="summary summary--review">
                <div>
                  <dt>Virtual machine</dt>
                  <dd class="mono">SQL-PRD-01</dd>
                </div>
                <div>
                  <dt>Destination</dt>
                  <dd class="mono">HV-DC2-N01</dd>
                </div>
              </dl>
            </naif-step>
            <p class="footnote">Both hosts must reach the volume over the storage network.</p>
          </naif-wizard>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifWizard"
        [rows]="[
          ['current', 'model<number>', '0', 'Açık adım, 0’dan; [(current)]'],
          [
            'orientation',
            'vertical · horizontal',
            'vertical',
            'Liste başta ya da bölmenin üstünde bir sıra; provideNaifWizardDefaults ile bütün uygulamada',
          ],
          [
            'finishLabel',
            'string',
            'Finish',
            'Son adımdaki eylemin adı: “Create VM”; boşsa “Finish” ve geliştirmede bir uyarı',
          ],
          [
            'submitting',
            'boolean',
            'false',
            'Eylem gönderildi: çizgisi yürür, Back ve liste bekler',
          ],
          [
            'title',
            'string',
            '—',
            'Dikey listenin başında başlık, altında ilerleme çizgisi ve “2/4 completed”',
          ],
          [
            'flush',
            'boolean',
            'false',
            'Sihirbaz yüzeyin kendisi: çerçevesiz, kabının yüksekliğinde',
          ],
          ['cancelable', 'boolean', 'pencerede', 'Cancel’ı gösterir; pencerede kendiliğinden'],
          ['contentHeader', 'boolean', 'true', 'Bölmenin başında açık adımın adı ve satırı'],
          ['description', 'string', '—', 'Footer’da solda kısa not'],
          ['level', '2 – 6', '3', 'Açık adımın başlık düzeyi; pencerenin başlığı 2'],
          [
            'nextLabel · backLabel · cancelLabel · submittingLabel · progressLabel · stepsLabel · skippedLabel',
            'string',
            'NaifText',
            'Butonların ve listenin sözleri',
          ],
          ['(finished) · (cancelled)', 'void', '—', 'Eylem seçildi; Cancel’a basıldı'],
          ['(stepChange)', 'number', '—', 'Back, Next ya da listeyle açılan adım'],
          [
            'next() · back() · goTo() · finish() · focusCurrentTitle()',
            'yöntem',
            '—',
            'Butonların işi; odağı açık adımın başlığına taşır',
          ],
          [
            'naif-step',
            'label · description',
            '—',
            'Listede ve bölmede adın kendisi ve kısa satırı',
          ],
          [
            'canAdvance · blockedReason',
            'boolean · string',
            'true · —',
            'Hazır değilken Next pasif; neden boşsa “Complete Identity first”',
          ],
          [
            'skipped',
            'boolean',
            'false',
            'İzlenen yolun atladığı adım: çizili, açılmaz, “skipped” okunur',
          ],
          ['[naifWizardAside]', 'öğe', '—', 'Bölmenin yanında canlı özet, “Summary” altında'],
          [
            '<ng-content>',
            'içerik',
            '—',
            'Adım ve özet olmayan içerik: bölmede, yazıldığı yerde, her adımda (UIStruct’ın varsayılan yuvası)',
          ],
          [
            'NaifText',
            'steps · stepOf · stepDone · incomplete · back · next · submitting · finish · stepsCompleted',
            'İngilizce',
            'provideNaifText ile uygulamanın dilinde',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .said {
        min-height: 1.4em;
        margin: 14px 0 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .form {
        display: grid;
        gap: 18px;
      }
      .summary {
        display: grid;
        gap: 10px;
        margin: 0;
      }
      .summary dt {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .summary dd {
        margin: 0;
        color: var(--nf-text-primary);
      }
      .summary--review {
        gap: 0;
      }
      .summary--review > div {
        display: grid;
        grid-template-columns: 120px minmax(0, 1fr);
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .mono {
        font: var(--nf-type-mono);
      }
      .footnote {
        margin: 0;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .states {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
        gap: 32px 24px;
      }
      .cell {
        display: grid;
        gap: 10px;
        align-content: start;
        min-width: 0;
      }
      .cell--wide {
        grid-column: 1 / -1;
      }
      .cell > .nf-label {
        color: var(--nf-text-tertiary);
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class WizardSection {
  private readonly toasts = inject(NaifToastService);

  protected readonly hosts = HOSTS;
  protected readonly stores = STORES;
  protected readonly switches = SWITCHES;

  protected readonly moveStep = signal(0);
  protected readonly vmOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly said = signal('');
  protected readonly vmName = signal('');
  protected readonly vmGeneration = signal('2');
  protected readonly vmHost = signal(HOSTS[0]);
  protected readonly vmStore = signal(STORES[0]);
  protected readonly vmSwitch = signal(SWITCHES[0]);
  protected readonly vmVlan = signal('');

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  /** Every opening starts afresh: the body is built anew, and so are its values. */
  protected openVm(): void {
    this.vmName.set('');
    this.vmGeneration.set('2');
    this.vmHost.set(HOSTS[0]);
    this.vmStore.set(STORES[0]);
    this.vmSwitch.set(SWITCHES[0]);
    this.vmVlan.set('');
    this.vmOpen.set(true);
  }

  protected createVm(dialog: NaifModal): void {
    this.creating.set(true);
    setTimeout(() => {
      this.creating.set(false);
      dialog.close('action');
    }, 1200);
  }

  protected vmClosed(reason: NaifModalCloseReason): void {
    if (reason !== 'action') {
      this.said.set(`Kapandı: ${reason}.`);
      return;
    }
    this.said.set('Kapandı: action. Sonuç bir toast olarak sağ altta.');
    this.toasts.show('Virtual machine created', {
      type: 'success',
      object: this.vmName().trim(),
      description: `${this.vmHost()} · ${this.vmStore()}`,
    });
  }
}
