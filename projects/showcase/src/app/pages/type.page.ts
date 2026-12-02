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
}
