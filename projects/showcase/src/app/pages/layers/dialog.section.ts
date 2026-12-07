import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  NaifButton,
  NaifConfirmDialog,
  NaifConfirmObject,
  NaifConfirmOptions,
  NaifConfirmService,
  NaifModal,
  NaifModalContent,
  NaifModalCloseReason,
  NaifModalFooter,
  NaifField,
  NaifInput,
  NaifToastService,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

const VMS: NaifConfirmObject[] = [
  { glyph: 'vm', name: 'JUMP-ADM-02', context: 'HV-DC2-N01' },
  { glyph: 'vm', name: 'MQ-PRD-01', context: 'HV-DC2-N04' },
  { glyph: 'vm', name: 'CBS-APP-01', context: 'HV-DC2-N01' },
  { glyph: 'vm', name: 'RPT-PRD-02', context: 'HV-DC2-N02' },
  { glyph: 'vm', name: 'WEB-DMZ-03', context: 'HV-DC2-N02' },
  { glyph: 'vm', name: 'BATCH-NGT-07', context: 'HV-DC2-N03' },
  { glyph: 'vm', name: 'SQL-TST-04', context: 'HV-DC2-N04' },
];

const shutDown = (count: number): NaifConfirmOptions => ({
  title: `Shut down ${count} virtual machines?`,
  message:
    'The guest OS receives a shutdown request. Services on these VMs stay down until they are started again.',
  confirmLabel: `Shut down ${count} VMs`,
  tone: 'critical',
  objects: VMS.slice(0, count),
  description: 'Recorded in the audit log',
});

/** §17: the modal, and the confirmation built on it. */
@Component({
  selector: 'app-dialog-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Demo,
    ApiTable,
    NaifButton,
    NaifConfirmDialog,
    NaifModal,
    NaifModalContent,
    NaifModalFooter,
    NaifField,
    NaifInput,
  ],
  template: `
    <section class="component" id="modal" aria-labelledby="modal-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Modal</div>
      <h2 id="modal-h" class="component__title">Modal ve onay</h2>
      <p class="component__lead">
        Pencere sayfanın üstüne konmuş daha büyük bir kâğıttır; arkasında sayfa bir perdeyle kararır
        ama bulanıklaşmaz. Onay penceresi bir soru sorar ve cevabı eylemin adıyla verdirir: “OK”
        değil, “Shut down 2 VMs”. Açılışta el Cancel’dadır. Geri dönüşü olmayan bir silmede
        kullanıcı nesnenin adını yazar; ad tutana kadar buton pasif kalır ve nedenini söyler.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Genişlik</b><code>size</code> sm 440 onay · md 640 form · lg 880 sihirbaz · xl 1080;
          <code>dialog-w-s · m · l · xl</code>; chromeless sihirbazın genişliğidir: 200 liste + 880
          form = xl, özet +220; en fazla <code>100vh − 96</code>, yalnız gövde kayar. Ölçü
          ağırlıksızdır (<code>:where</code>): sayfanın tek sınıflı bir kuralı pencereyi genişletir
          ya da ona yükseklik verir, UIStruct'ta olduğu gibi (K-73)
        </p>
        <p class="nf-note"><b>Başlık</b>16/600, iç boşluk 18 20; sağda 28 px ×</p>
        <p class="nf-note">
          <b>Footer</b><code>surface-band</code>, üstte <code>line-row</code>; solda not, sağda önce
          Cancel sonra eylem
        </p>
        <p class="nf-note">
          <b>Kapanış</b>× her zaman; Esc ve perde yalnız <code>dismissible</code> pencerede, ya da
          <code>closeOnEscape</code> · <code>closeOnBackdrop</code> ile tek tek. Onay Esc ile
          kapanır. Perdeye basış sayfaya <code>.naif-modal__overlay</code>'e bir tık olarak
          söylenir; sayfa onu durdurursa pencere açık kalır (K-73)
        </p>
        <p class="nf-note">
          <b>Odak</b>onayda Cancel, formda ilk alan; içeride döner, kapanınca açana döner
        </p>
        <p class="nf-note">
          <b>Perde</b><code>overlay-scrim</code>, bulanıklık yok; <code>variant="glass"</code> düz
          kâğıt çizilir (K-9)
        </p>
        <p class="nf-note"><b>Kaynak</b>spec §17; UIStruct <code>strct-modal</code></p>
      </div>

      <app-demo
        letter="A"
        heading="Onay"
        description="Bir tablonun üstünde onay penceresi, yerinde ve hareketsiz çizildi. Başlık bir soru, buton eylemin adı ve sayısı; etkilenen nesneler glif, ad ve bağlamla satır satır."
      >
        <ng-template>
          <div class="stage">
            <div class="rows" aria-hidden="true">
              <div class="row row--head">
                <span class="nf-label">Name</span><span class="nf-label">Host</span
                ><span class="nf-label num">CPU</span>
              </div>
              @for (r of rows; track r[0]) {
                <div class="row">
                  <span>{{ r[0] }}</span><span class="mono">{{ r[1] }}</span
                  ><span class="num">{{ r[2] }}</span>
                </div>
              }
            </div>
            <div class="scrim"></div>
            <div class="stage__dialog">
              <naif-confirm inline [options]="inlineConfirm" />
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Canlı onay"
        description="Gerçek pencereler: tarayıcının üst katmanında açılır, arkadaki sayfa kilitlenir. Esc ve × kapatır; perdeye basmak kapatmaz. Beşten fazla nesnede ilk beşi ve “+2 more”."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button variant="critical" (click)="askShutDown(2)">
              Shut down 2 VMs…
            </button>
            <button naif-button variant="critical" (click)="askShutDown(7)">
              Shut down 7 VMs…
            </button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ said() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Adını yazarak silme"
        description="Veriyi geri dönüşsüz silen eylemde kullanıcı nesnenin adını yazar. Ad tutana kadar buton aria-disabled kalır ve nedenini söyler; odak yine Cancel’da açılır."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button variant="critical" icon="trash" (click)="askDelete()">
              Delete SQL-PRD-01…
            </button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ saidDelete() }}</p>
        </ng-template>
      </app-demo>

      <app-demo
        letter="D"
        heading="Form ve bilgi"
        description="Form penceresi md, 640 px; odak ilk alana gider. Esc ve perdeye basmak yarım girdiyi kaybettirmez, × ve Cancel kapatır. Bilgi penceresi salt anlatır, dismissible’dır: Esc ve perdeye basmak onu kapatır."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="snapshot" (click)="formOpen.set(true)">
              Create checkpoint…
            </button>
            <button naif-button variant="flat" (click)="infoOpen.set(true)">
              About live migration
            </button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ saidForm() }}</p>

          <naif-modal
            #form
            title="Create checkpoint"
            size="md"
            [(open)]="formOpen"
            (closed)="formClosed($event)"
          >
            <p>A checkpoint saves the state, data and configuration of SQL-PRD-01 as it is now.</p>
            <div class="form">
              <naif-field label="Name" hint="Shown in the checkpoint tree.">
                <input naif-input [value]="checkpointName" (input)="setName($event)" />
              </naif-field>
              <naif-field label="Type">
                <select naif-input>
                  <option>Production</option>
                  <option>Standard</option>
                </select>
              </naif-field>
            </div>
            <naif-modal-footer description="Recorded in the audit log">
              <button naif-button variant="flat" (click)="form.close('cancel')">Cancel</button>
              <button naif-button variant="primary" (click)="form.close('action')">
                Create checkpoint
              </button>
            </naif-modal-footer>
          </naif-modal>

          <naif-modal title="About live migration" size="sm" dismissible [(open)]="infoOpen">
            <p>
              Live migration moves a running VM to another node without downtime. Memory is copied
              while the guest runs; the last pages move in a pause of a few milliseconds.
            </p>
            <p>The VM keeps its address, its disks on the CSV and its open connections.</p>
          </naif-modal>
        </ng-template>
      </app-demo>

      <app-demo
        letter="E"
        heading="Yalnız açıkken kurulan gövde"
        description="Gövde naifModalContent şablonudur: pencere kapalıyken hiçbir şey kurulmaz, her açılışta form boş başlar. Footer formun içinde yazıldı ki Add host formu göndersin; uzun formda gövde kayarken footer gövdenin dibinde durur."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="host" (click)="hostOpen.set(true)">Add host…</button>
          </div>
          <p class="said" lang="tr" aria-live="polite">{{ saidHost() }}</p>

          <naif-modal
            #hostDialog
            title="Add host to HV-DC2"
            size="md"
            [(open)]="hostOpen"
            (closed)="hostClosed($event)"
          >
            <ng-template naifModalContent>
              <p>The host joins the cluster at once and takes workloads after validation.</p>
              <form class="form" (submit)="addHost($event, hostDialog)">
                <naif-field label="Host name" hint="As in DNS: HV-DC2-N05.">
                  <input naif-input name="host" autocomplete="off" />
                </naif-field>
                <naif-field label="Management address">
                  <input naif-input name="address" autocomplete="off" />
                </naif-field>
                <naif-field label="Cluster">
                  <select naif-input name="cluster">
                    <option>HV-DC2</option>
                    <option>HV-DC1</option>
                  </select>
                </naif-field>
                <naif-field label="Run as account">
                  <input naif-input name="account" autocomplete="off" />
                </naif-field>
                <naif-field label="Live migration network">
                  <select naif-input name="network">
                    <option>LM-10G</option>
                    <option>Management</option>
                  </select>
                </naif-field>
                <naif-field label="Note" hint="Recorded with the change.">
                  <textarea naif-input name="note" rows="3"></textarea>
                </naif-field>
                <naif-modal-footer description="Recorded in the audit log">
                  <button
                    naif-button
                    type="button"
                    variant="flat"
                    (click)="hostDialog.close('cancel')"
                  >
                    Cancel
                  </button>
                  <button naif-button type="submit" variant="primary">Add host</button>
                </naif-modal-footer>
              </form>
            </ng-template>
          </naif-modal>
        </ng-template>
      </app-demo>

      <app-demo
        letter="F"
        heading="Sürüklenen pencere, footer yuvası"
        description="draggable pencere başlığından tutulup kenara çekilir, pencerenin 8 px içinde kalır; × sürüklemeyi başlatmaz, her açılış ortadan başlar. Butonlar naifModalFooter işaretli bir ng-container’da yazıldı; footer bandında durur. Bu pencere yalnız Esc ile kapanır, perdeye basmak kapatmaz."
      >
        <ng-template>
          <div class="triggers">
            <button naif-button icon="info" (click)="dragOpen.set(true)">
              Migration settings…
            </button>
          </div>
          <naif-modal
            title="Live migration settings"
            size="md"
            draggable
            closeOnEscape
            [(open)]="dragOpen"
          >
            <p>
              Move the window aside to read the cluster behind it. Simultaneous migrations: 2 per
              node; network LM-10G; performance option SMB.
            </p>
            <ng-container naifModalFooter>
              <button naif-button variant="primary" (click)="dragOpen.set(false)">Done</button>
            </ng-container>
          </naif-modal>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifModal"
        [rows]="[
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; [(open)]'],
          [
            'title',
            'string',
            '—',
            'Soru ya da eylem; yoksa gövdenin ilk başlığı ya da paragrafı adlandırır',
          ],
          ['size', 'sm | md | lg | xl', 'sm', '440 · 640 · 880 · 1080 px'],
          ['dismissible', 'boolean', 'false', 'Esc ve perde kapatır; yalnız bilgi penceresi'],
          ['closeOnEscape · closeOnBackdrop', 'boolean | null', 'null', 'null: dismissible’a uyar'],
          ['hideFooter', 'boolean', 'false', 'Footer’ı gizler'],
          [
            'chromeless',
            'boolean',
            'false',
            'Başlık, iç boşluk, footer yok; sihirbazın genişliği: xl, özetle +220 px',
          ],
          ['draggable', 'boolean', 'false', 'Başlıktan sürüklenir; her açılış ortadan'],
          ['panelClass · backdropClass', 'string', '—', 'Uygulamanın kendi sınıfları'],
          ['variant', 'solid | glass', 'solid', 'glass düz kâğıt çizilir (K-9)'],
          [
            'initialFocus',
            'string (selector)',
            '—',
            'Yoksa ilk alan, footer’ın ilk butonu (Cancel), ×',
          ],
          ['returnFocus', 'HTMLElement', 'açan öğe', 'Kapanınca odağın döneceği yer'],
          ['closeLabel', 'string', 'Close', '× butonunun adı'],
          ['inline', 'boolean', 'false', 'Yerinde, kipsiz çizim; yalnız belge ve test için'],
          [
            '(closed)',
            'NaifModalCloseReason',
            '—',
            'escape · close-button · scrim · cancel · action · api',
          ],
          ['close(reason?)', 'method', 'api', 'Footer butonları nedenini vererek kapatır'],
          [
            '[naifModalFooter]',
            'yuva',
            '—',
            'Footer bandına yazılan butonlar; ng-container olabilir',
          ],
          [
            'naif-modal-footer',
            'description: string',
            '—',
            'Band; solda açıklama, sağda butonlar. Gövdede (formda) yazılırsa gövdenin dibinde durur',
          ],
          [
            'ng-template naifModalContent · *naifModalContent',
            'şablon',
            '—',
            'Yalnız açıkken kurulan gövde; her açılışta yeniden',
          ],
        ]"
      />
      <app-api-table
        of="NaifConfirmService"
        [rows]="[
          ['confirm(options)', 'Promise<boolean>', '—', 'Eylem seçilirse true; gerisi false'],
          ['open(options)', 'NaifConfirmRef', '—', 'result, update(changes), close()'],
          [
            'active · settle(result)',
            'Signal<NaifConfirmRequest | null> · void',
            'null',
            'Ekrandaki soru, seçenekleri ve resolve(ok) ile; dışarıdan yanıtlar',
          ],
          ['title', 'string', '—', 'Soru ya da eylem'],
          ['message', 'string', '—', 'Ne olacağı; pencereyi tanımlayan paragraf'],
          [
            'confirmLabel',
            'string',
            'Confirm',
            'Eylemin adı ve sayısı; OK / Yes değil. Verilmezse geliştirmede uyarı',
          ],
          ['tone', 'default | critical', 'default', 'critical: geri alınamaz, critical buton'],
          ['objects', '{ glyph, name, context? }[]', '—', 'Beşten fazlası “+N more”'],
          ['description', 'string', '—', 'Footer’da solda'],
          ['typeToConfirm', 'string', '—', 'Nesnenin adı; tutana kadar aria-disabled + neden'],
          ['notice', 'string', '—', 'Açıkken gelen değişiklik, status-watch mürekkebiyle'],
          ['opener · colorScheme', 'HTMLElement · light | dark', 'açan öğe', 'Odak ve tema'],
          ['<naif-confirm>', '[options] [(open)] (answered)', '—', 'Şablonda bildirimsel kullanım'],
          [
            '<naif-confirm-outlet>',
            'confirmLabel · cancelLabel · closeLabel',
            '—',
            'Uygulamada bir kez: sorular orada, onun sözleriyle; yoksa body’de',
          ],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stage {
        position: relative;
        max-width: 720px;
        overflow: hidden;
      }
      .rows {
        background: var(--nf-surface-sheet);
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr 64px;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .row--head {
        height: 34px;
        background: var(--nf-surface-band);
      }
      .mono {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .num {
        text-align: right;
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: var(--nf-overlay-scrim);
      }
      .stage__dialog {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
      }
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
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class DialogSection {
  private readonly confirm = inject(NaifConfirmService);
  private readonly toasts = inject(NaifToastService);

  protected readonly rows = [
    ['CBS-APP-01', 'HV-DC2-N01', '34%'],
    ['JUMP-ADM-02', 'HV-DC2-N01', '6%'],
    ['MQ-PRD-01', 'HV-DC2-N04', '12%'],
    ['RPT-PRD-02', 'HV-DC2-N02', '22%'],
    ['SQL-PRD-01', 'HV-DC2-N03', '71%'],
    ['WEB-DMZ-03', 'HV-DC2-N02', '9%'],
    ['BATCH-NGT-07', 'HV-DC2-N03', '—'],
    ['SQL-TST-04', 'HV-DC2-N04', '3%'],
    ['RPT-PRD-03', 'HV-DC2-N02', '17%'],
  ];
  protected readonly inlineConfirm = shutDown(2);
  protected readonly said = signal('');
  protected readonly saidDelete = signal('');
  protected readonly saidForm = signal('');
  protected readonly formOpen = signal(false);
  protected readonly infoOpen = signal(false);
  protected readonly hostOpen = signal(false);
  protected readonly dragOpen = signal(false);
  protected readonly saidHost = signal('');
  protected checkpointName = 'Before patch 2026-12';

  protected async askShutDown(count: number): Promise<void> {
    const options = shutDown(count);
    const ok = await this.confirm.confirm(options);
    this.said.set(ok ? `Yanıt: “${options.confirmLabel}” seçildi.` : 'Yanıt: vazgeçildi.');
  }

  protected async askDelete(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Delete SQL-PRD-01 and its disks?',
      message:
        'The virtual machine and its 3 virtual disks are deleted from CSV-02. This cannot be undone.',
      confirmLabel: 'Delete VM and 3 disks',
      tone: 'critical',
      objects: [
        { glyph: 'vm', name: 'SQL-PRD-01', context: 'HV-DC2-N03' },
        { glyph: 'vhdx', name: 'SQL-PRD-01-os.vhdx', context: 'CSV-02' },
        { glyph: 'vhdx', name: 'SQL-PRD-01-data.vhdx', context: 'CSV-02' },
        { glyph: 'vhdx', name: 'SQL-PRD-01-log.vhdx', context: 'CSV-02' },
      ],
      description: 'Recorded in the audit log',
      typeToConfirm: 'SQL-PRD-01',
    });
    this.saidDelete.set(ok ? 'Yanıt: silme seçildi.' : 'Yanıt: vazgeçildi.');
  }

  protected setName(event: Event): void {
    this.checkpointName = (event.target as HTMLInputElement).value;
  }

  protected addHost(event: Event, dialog: NaifModal): void {
    event.preventDefault();
    const name = new FormData(event.target as HTMLFormElement).get('host');
    this.saidHost.set(`Gönderildi: ${String(name || 'adsız host')}.`);
    dialog.close('action');
  }

  protected hostClosed(reason: NaifModalCloseReason): void {
    if (reason !== 'action') this.saidHost.set(`Kapandı: ${reason}.`);
  }

  protected formClosed(reason: NaifModalCloseReason): void {
    if (reason !== 'action') {
      this.saidForm.set(`Kapandı: ${reason}.`);
      return;
    }
    this.saidForm.set('Kapandı: action. Sonuç bir toast olarak sağ altta.');
    this.toasts.show('Checkpoint created', {
      type: 'success',
      object: 'SQL-PRD-01',
      description: this.checkpointName,
    });
  }
}
