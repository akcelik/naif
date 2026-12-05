import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Demo } from '../ui/demo';

/** The thirteen type roles (spec §5): Inter for the interface, Plex Mono for identity. */
@Component({
  selector: 'app-type-sections',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Demo],
  template: `
    <app-demo [level]="2" heading="Roller">
      <ng-template>
        <div class="roles">
          @for (r of roles; track r.id) {
            <div class="role">
              <code>--nf-type-{{ r.id }}</code>
              <span
                class="sample"
                [style.font]="'var(--nf-type-' + r.id + ')'"
                [style.letter-spacing]="'var(--nf-type-' + r.id + '-tracking)'"
                [style.text-transform]="r.id === 'label' ? 'uppercase' : null"
                >{{ r.sample }}</span
              >
              <span class="spec">{{ r.spec }}</span>
            </div>
          }
        </div>
      </ng-template>
    </app-demo>

    <app-demo
      [level]="2"
      heading="Ayrıştırma ve hizalama"
      description="ss02, HV-DC1-N01 ile HV-DCl-NO1'i ayırır; tnum sayı kolonlarını hizalar. Birim ayrı span'dir, text-tertiary ve 400 ağırlıkta."
    >
      <ng-template>
        <div class="ids">
          <span class="mono">HV-DC1-N01</span>
          <span class="mono">HV-DCl-NO1</span>
          <span>Il1 O0</span>
        </div>
        <div class="nums">
          <span>1 111.0<span class="unit"> GB</span></span>
          <span> 888.8<span class="unit"> GB</span></span>
          <span> 147<span class="unit"> GB</span></span>
        </div>
      </ng-template>
    </app-demo>

    <app-demo
      [level]="2"
      heading="Yazı sınıfları"
      description="Uygulamanın kendi metni için global sınıflar (UIStruct'ın strct-text-… sınıfları): sayfa boyut ya da renk yazmaz. Yalnız --nf-type-* ve anlamsal renk token'ları; durum renkleri §15'teki ölçülerle her yüzeyde AA'yı geçer."
    >
      <ng-template>
        <div class="roles" lang="en">
          @for (c of classes; track c.name) {
            <div class="role">
              <code>.{{ c.name }}</code>
              <span class="sample" [class]="c.name">{{ c.sample }}</span>
              <span class="spec">{{ c.spec }}</span>
            </div>
          }
          <div class="role">
            <code>.naif-sr-only</code>
            <span class="sample"
              >Read by a screen reader<span class="naif-sr-only">, never seen</span></span
            >
            <span class="spec">görünmez, akışta yer tutmaz</span>
          </div>
        </div>
      </ng-template>
    </app-demo>
  `,
  styles: `
    code {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
    .roles {
      display: grid;
    }
    .role {
      display: grid;
      grid-template-columns: 190px 1fr 150px;
      align-items: baseline;
      gap: 16px;
      padding: 10px 0;
      border-bottom: 1px solid var(--nf-line-row);
    }
    .role:last-child {
      border-bottom: 0;
    }
    /* Narrow: the token and its measure on one line, the sample under them. */
    @media (max-width: 600px) {
      .role {
        grid-template-columns: 1fr auto;
        row-gap: 6px;
      }
      .sample {
        grid-column: 1 / -1;
        grid-row: 2;
        overflow-wrap: anywhere;
      }
    }
    .spec {
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
      text-align: right;
    }
    .ids {
      display: flex;
      gap: 28px;
      font: var(--nf-type-value);
    }
    .mono {
      font-family: var(--nf-font-mono);
    }
    .nums {
      display: grid;
      justify-items: end;
      width: 160px;
      margin-top: 18px;
      white-space: pre;
    }
    .unit {
      color: var(--nf-text-tertiary);
      font-weight: 400;
    }
  `,
})
export class TypePage {
  protected readonly roles = [
    { id: 'title', spec: '26 / 600', sample: 'DC2.TnD.VG.01' },
    { id: 'kpi', spec: '40 / 500', sample: new Intl.NumberFormat('en').format(1284) },
    { id: 'value', spec: '22 / 600', sample: '18.9 TB' },
    { id: 'section', spec: '20 / 600', sample: 'Cluster shared volumes' },
    { id: 'value-s', spec: '18 / 600', sample: '71%' },
    { id: 'heading', spec: '16 / 600', sample: 'Storage' },
    { id: 'name', spec: '15 / 600', sample: 'DC2.CSV.Prd.Int.T01.L001' },
    { id: 'body', spec: '14 / 400', sample: 'Redirected I/O since 14:20' },
    { id: 'control', spec: '13 / 500', sample: 'Live migrate' },
    { id: 'meta', spec: '12.5 / 400', sample: 'Updated 11:46 · 4 of 4 ready' },
    { id: 'small', spec: '12 / 400', sample: 'Requires Compute Operator role' },
    { id: 'label', spec: '10.5 / 600', sample: 'Volume group · DC2' },
    { id: 'mono', spec: '12.5 / 400', sample: '01JDZ8K4T6R2M9V3QX5HB7C1NE' },
  ];
  /** The text classes (K-61), each with what it reads. */
  protected readonly classes = [
    {
      name: 'naif-text-lede',
      spec: 'body · text-secondary · 72ch',
      sample: 'Three hosts carry the cluster while N05 is drained.',
    },
    { name: 'naif-text-secondary', spec: 'text-secondary', sample: 'Last migration 11:46' },
    { name: 'naif-text-muted', spec: 'text-tertiary', sample: 'No policy assigned' },
    { name: 'naif-text-hint', spec: 'meta · text-tertiary', sample: 'Applies to new volumes only' },
    { name: 'naif-text-overline', spec: 'label · text-secondary', sample: 'Volume group' },
    { name: 'naif-mono', spec: 'font-mono', sample: 'DC2.CSV.Prd.Int.T01.L001' },
    { name: 'naif-text-success', spec: 'status-ok', sample: '4 of 4 ready' },
    { name: 'naif-text-warning', spec: 'status-watch', sample: 'Above the 70% guardrail' },
    { name: 'naif-text-critical', spec: 'status-critical', sample: 'Witness unreachable' },
    { name: 'naif-text-accent', spec: 'accent', sample: 'Changes pending' },
  ];
}
