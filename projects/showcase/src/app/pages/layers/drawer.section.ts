import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  NaifButton,
  NaifDrawer,
  NaifDrawerFooter,
  NaifDrawerSide,
  NaifDrawerSize,
} from '@akcelik/naif';
import { Demo } from '../../ui/demo';
import { ApiTable } from '../../ui/api-table';
import { SECTION_STYLES } from '../../ui/section.css';

/** §17: the drawer, a sheet at an edge of the window (K-52). */
@Component({
  selector: 'app-drawer-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo, ApiTable, NaifButton, NaifDrawer, NaifDrawerFooter],
  template: `
    <section class="component" id="drawer" aria-labelledby="drawer-h">
      <div class="component__label nf-cetvel" lang="en">§17 · Drawer</div>
      <h2 id="drawer-h" class="component__title">Çekmece</h2>
      <p class="component__lead">
        Bir kaydı tablodan ayrılmadan görmek ya da değiştirmek için pencerenin bir kenarında duran
        kâğıt. Tablonun kaydırma konumu ve seçimi yerinde kalır; çekmece kapanınca okur kaldığı
        satırdadır. Kaymaz, açılır ve kapanır. Kabuğun dar ekrandaki gezgini de aynı biçimde durur:
        pencereden bir paspartu içeride, perdenin üstünde.
      </p>
      <div class="component__notes">
        <p class="nf-note">
          <b>Boy</b>sm 280 · md 440 · lg 640; <code>shell-nav</code>, <code>dialog-w-s · m</code>;
          pencereye sığar
        </p>
        <p class="nf-note">
          <b>Kenar</b>pencereden 6 px içeride; dördüncü yanda paspartu perdeyi ayırır
        </p>
        <p class="nf-note"><b>Başlık</b>16/600, iç boşluk 18 20; köşede 28 px ×</p>
        <p class="nf-note">
          <b>Footer</b><code>surface-band</code>, üstte <code>line-row</code>; butonlar sonda
        </p>
        <p class="nf-note"><b>Odak</b>ilk öğeye (×) gider, içeride döner, kapanınca açana döner</p>
        <p class="nf-note"><b>Kapanmayan</b>× yok; Esc ve perde kapatmaz, yalnız sayfa kapatır</p>
      </div>

      <app-demo
        letter="A"
        heading="Kaydın yanında"
        description="Bir VM listesinin üstünde, sonda duran çekmece; yerinde ve hareketsiz çizildi. Başlık kaydın adı, gövde kayar, footer bandında önce Cancel sonra eylem."
      >
        <ng-template>
          <div class="stage">
            <div class="rows" aria-hidden="true">
              @for (r of rows; track r[0]) {
                <div class="row" [class.row--on]="r[0] === 'SQL-PRD-01'">
                  <span>{{ r[0] }}</span><span class="mono">{{ r[1] }}</span>
                </div>
              }
            </div>
            <div class="scrim"></div>
            <div class="stage__layer">
              <naif-drawer inline title="SQL-PRD-01">
                <dl class="facts">
                  <dt>Host</dt>
                  <dd class="mono">HV-DC2-N03</dd>
                  <dt>Memory</dt>
                  <dd>
                    <span dir="ltr"><span>32</span>&nbsp;<span class="unit">GB</span></span>
                  </dd>
                  <dt>Network</dt>
                  <dd>LM-10G</dd>
                  <dt>Checkpoint</dt>
                  <dd>Before patch 2026-12</dd>
                </dl>
                <ng-container naifDrawerFooter>
                  <button naif-button variant="quiet">Cancel</button>
                  <button naif-button variant="primary">Save settings</button>
                </ng-container>
              </naif-drawer>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="B"
        heading="Altta, kapanmayan"
        description="Başlıksız, kapanmayan bir çekmece altta: × yok, Esc ve perde onu kapatmaz; iş bitince kendi footer’ından kapanır."
      >
        <ng-template>
          <div class="stage stage--short">
            <div class="rows" aria-hidden="true">
              @for (r of rows.slice(0, 4); track r[0]) {
                <div class="row">
                  <span>{{ r[0] }}</span><span class="mono">{{ r[1] }}</span>
                </div>
              }
            </div>
            <div class="scrim"></div>
            <div class="stage__layer stage__layer--bottom">
              <naif-drawer inline side="bottom" size="sm" [dismissable]="false" ariaLabel="Policy">
                <p>Applying the patch policy to 12 hosts in HV-DC2. Hosts restart one at a time.</p>
                <ng-container naifDrawerFooter>
                  <button naif-button variant="primary">Done</button>
                </ng-container>
              </naif-drawer>
            </div>
          </div>
        </ng-template>
      </app-demo>

      <app-demo
        letter="C"
        heading="Canlı"
        description="Gerçek çekmece: tarayıcının üst katmanında açılır, arkadaki sayfa kilitlenir. Dört kenar, üç boy; kapanmayanı yalnız kendi butonu kapatır."
      >
        <ng-template>
          <div class="triggers">
            @for (s of sides; track s) {
              <button naif-button (click)="show(s, 'md', true)">{{ s }}</button>
            }
          </div>
          <div class="triggers">
            @for (z of sizes; track z) {
              <button naif-button variant="quiet" (click)="show('end', z, true)">
                end · {{ z }}
              </button>
            }
            <button naif-button variant="quiet" (click)="show('end', 'md', false)">
              Not dismissable
            </button>
          </div>
          <naif-drawer
            [(open)]="open"
            [side]="side()"
            [size]="size()"
            [dismissable]="dismissable()"
            title="HV-DC2-N03"
          >
            <p>
              A Hyper-V host in cluster HV-DC2. It runs 14 virtual machines and takes part in live
              migration over LM-10G.
            </p>
            <dl class="facts">
              <dt>Model</dt>
              <dd>PowerEdge R760</dd>
              <dt>Memory</dt>
              <dd>
                <span dir="ltr"><span>768</span>&nbsp;<span class="unit">GB</span></span>
              </dd>
              <dt>Uptime</dt>
              <dd>
                <span dir="ltr"><span>41</span>&nbsp;<span class="unit">days</span></span>
              </dd>
            </dl>
            <ng-container naifDrawerFooter>
              @if (dismissable()) {
                <button naif-button variant="quiet" (click)="open.set(false)">Cancel</button>
              }
              <button naif-button variant="primary" (click)="open.set(false)">
                {{ dismissable() ? 'Enter maintenance' : 'Done' }}
              </button>
            </ng-container>
          </naif-drawer>
        </ng-template>
      </app-demo>

      <app-api-table
        of="NaifDrawer"
        [rows]="[
          ['open', 'model<boolean>', 'false', 'Açık ya da kapalı; [(open)]'],
          ['side', 'start | end | top | bottom', 'end', 'Durduğu kenar; start ve end yönle döner'],
          ['size', 'sm | md | lg', 'md', '280 · 440 · 640 px; pencereye sığar'],
          ['title', 'string', '—', 'Başlık ve çekmecenin adı'],
          ['dismissable', 'boolean', 'true', '× , Esc ve perde kapatır; değilse yalnız sayfa'],
          ['ariaLabel', 'string', 'Panel', 'Başlık yoksa adı'],
          ['closeLabel', 'string', 'Close', '× butonunun adı'],
          ['inline', 'boolean', 'false', 'Yerinde, kipsiz çizim; yalnız belge ve test için'],
          ['close()', 'method', '—', 'Kapatır; odak açana döner'],
          ['[naifDrawerFooter]', 'içerik', '—', 'Footer bandı; butonlar sonda'],
        ]"
      />
    </section>
  `,
  styles: [
    SECTION_STYLES,
    `
      .stage {
        position: relative;
        max-width: 760px;
        height: 380px;
        overflow: hidden;
      }
      .stage--short {
        height: 250px;
      }
      .rows {
        background: var(--nf-surface-sheet);
      }
      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-bottom: 1px solid var(--nf-line-row);
      }
      .row--on {
        background: var(--nf-surface-selected);
      }
      .mono {
        font: var(--nf-type-mono);
        color: var(--nf-text-secondary);
      }
      .scrim {
        position: absolute;
        inset: 0;
        background: var(--nf-overlay-scrim);
      }
      .stage__layer {
        position: absolute;
        inset: var(--nf-overlay-mat);
        display: flex;
      }
      .stage__layer--bottom {
        flex-direction: column;
        justify-content: flex-end;
      }
      .facts {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 8px 18px;
        margin: 0;
      }
      .facts dt {
        color: var(--nf-text-tertiary);
      }
      .facts dd {
        margin: 0;
        color: var(--nf-text-primary);
      }
      .unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      .triggers {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .triggers + .triggers {
        margin-top: 12px;
      }
      code {
        font: var(--nf-type-mono);
      }
    `,
  ],
})
export class DrawerSection {
  protected readonly rows = [
    ['CBS-APP-01', 'HV-DC2-N01'],
    ['JUMP-ADM-02', 'HV-DC2-N01'],
    ['MQ-PRD-01', 'HV-DC2-N04'],
    ['RPT-PRD-02', 'HV-DC2-N02'],
    ['SQL-PRD-01', 'HV-DC2-N03'],
    ['WEB-DMZ-03', 'HV-DC2-N02'],
    ['BATCH-NGT-07', 'HV-DC2-N03'],
    ['SQL-TST-04', 'HV-DC2-N04'],
    ['RPT-PRD-03', 'HV-DC2-N02'],
  ];
  protected readonly sides: NaifDrawerSide[] = ['start', 'end', 'top', 'bottom'];
  protected readonly sizes: NaifDrawerSize[] = ['sm', 'md', 'lg'];
  protected readonly open = signal(false);
  protected readonly side = signal<NaifDrawerSide>('end');
  protected readonly size = signal<NaifDrawerSize>('md');
  protected readonly dismissable = signal(true);

  protected show(side: NaifDrawerSide, size: NaifDrawerSize, dismissable: boolean): void {
    this.side.set(side);
    this.size.set(size);
    this.dismissable.set(dismissable);
    this.open.set(true);
  }
}
