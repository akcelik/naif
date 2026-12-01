import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAIF_ICON_NAMES } from 'naif';
import { COMPONENTS, PHASES, PROGRESS_WORD, Progress } from '../catalog';
import { Page } from '../ui/page';

/**
 * Where Naif stands, on one page: a stat strip, then every phase and every
 * component of the spec with its state — a dot and a word (§9), never colour
 * alone.
 */
@Component({
  selector: 'app-status-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, RouterLink],
  template: `
    <app-page
      label="Durum · Seyr-i süluk"
      heading="Yol, makam makam"
      lead="Yolcu bir makamı geçmeden ötekine varmaz. Naif de faz faz kurulur; her faz bitince durulur, bakılır, sonra yürünür. Bu sayfa spec'in fazlarını ve bileşenlerini şu anki hâlleriyle gösterir: durum, nokta ve sözle."
    >
      <dl class="strip">
        <div class="cell">
          <dt class="label">Fazlar</dt>
          <dd class="value">
            {{ done(phases) }}<span class="unit"> / {{ phases.length }}</span>
          </dd>
          <dd class="sub">tamamlandı; Faz {{ active?.id }} sürüyor</dd>
        </div>
        <div class="cell">
          <dt class="label">Bileşenler</dt>
          <dd class="value">
            {{ done(components) }}<span class="unit"> / {{ components.length }}</span>
          </dd>
          <dd class="sub">sayfası hazır</dd>
        </div>
        <div class="cell">
          <dt class="label">İkonlar</dt>
          <dd class="value">{{ icons }}</dd>
          <dd class="sub">16 ızgarada, spec'in 46 adı dahil</dd>
        </div>
        <div class="cell">
          <dt class="label">Kapılar</dt>
          <dd class="value">4</dd>
          <dd class="sub">token, stil, kontrast, ikon</dd>
        </div>
      </dl>

      <h2>Fazlar</h2>
      <div class="sheet">
        <table>
          <thead>
            <tr>
              <th scope="col" class="num">Faz</th>
              <th scope="col">Konu</th>
              <th scope="col">Kapsam</th>
              <th scope="col">Spec</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            @for (phase of phases; track phase.id) {
              <tr>
                <td class="num mono">{{ phase.id }}</td>
                <td class="strong">{{ phase.title }}</td>
                <td class="muted">{{ phase.scope }}</td>
                <td class="mono muted">{{ phase.sections }}</td>
                <td>
                  <span class="state" [class]="'state state--' + phase.progress">
                    <span class="dot" aria-hidden="true"></span>{{ word[phase.progress] }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Bileşenler</h2>
      <div class="sheet">
        <table>
          <thead>
            <tr>
              <th scope="col">Bileşen</th>
              <th scope="col">Spec</th>
              <th scope="col" class="num">Faz</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            @for (c of components; track c.name) {
              <tr>
                <td class="strong">
                  @if (c.path) {
                    <a [routerLink]="c.path">{{ c.name }}</a>
                  } @else {
                    {{ c.name }}
                  }
                </td>
                <td class="mono muted">{{ c.section }}</td>
                <td class="num mono">{{ c.phase }}</td>
                <td>
                  <span class="state" [class]="'state state--' + c.progress">
                    <span class="dot" aria-hidden="true"></span>{{ word[c.progress] }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-page>
  `,
  styles: `
    h2 {
      margin: 56px 0 14px;
      font: var(--nf-type-section);
      letter-spacing: var(--nf-type-section-tracking);
    }
    .label {
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }

    /* Stat strip (spec §10): page-level, shared lines on the ground. */
    .strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1px;
      margin: 28px 0 0;
      background: var(--nf-line-rule);
      border-top: 1px solid var(--nf-line-rule);
      border-bottom: 1px solid var(--nf-line-rule);
    }
    .cell {
      padding: 16px 22px 18px;
      background: var(--nf-surface-ground);
    }
    .cell:first-child {
      padding-left: 0;
    }
    .cell dd {
      margin: 0;
    }
    .value {
      margin-top: 3px;
      font: var(--nf-type-value);
      letter-spacing: var(--nf-type-value-tracking);
    }
    .unit {
      font-weight: 400;
      color: var(--nf-text-tertiary);
    }
    .sub {
      margin-top: 3px;
      font: var(--nf-type-meta);
      color: var(--nf-text-tertiary);
    }

    /* A data list (spec §6): sheet, frame, band header, rows edge to edge. */
    .sheet {
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      height: 34px;
      padding: 0 11px;
      background: var(--nf-surface-band);
      border-bottom: 1px solid var(--nf-line-row);
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      text-align: left;
      color: var(--nf-text-tertiary);
    }
    td {
      height: 40px;
      padding: 0 11px;
      border-bottom: 1px solid var(--nf-line-row);
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    tbody tr:hover td {
      background: var(--nf-surface-hover);
    }
    .num {
      width: 56px;
      text-align: right;
    }
    .mono {
      font: var(--nf-type-mono);
    }
    .muted {
      color: var(--nf-text-secondary);
    }
    .strong {
      font-weight: 500;
    }
    a {
      color: var(--nf-accent);
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    /* State: a dot and a word (spec §9). */
    .state {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      white-space: nowrap;
    }
    .dot {
      width: var(--nf-dot);
      height: var(--nf-dot);
      border-radius: 50%;
    }
    .state--done .dot {
      background: var(--nf-status-ok);
    }
    .state--active {
      color: var(--nf-accent);
      font-weight: 500;
    }
    .state--active .dot {
      background: var(--nf-accent);
    }
    .state--pending {
      color: var(--nf-text-tertiary);
    }
    .state--pending .dot {
      box-shadow: inset 0 0 0 1px var(--nf-text-tertiary);
    }
    @media (max-width: 1080px) {
      .strip {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (forced-colors: active) {
      .dot {
        border: 1px solid CanvasText;
      }
    }
  `,
})
export class StatusPage {
  protected readonly phases = PHASES;
  protected readonly components = COMPONENTS;
  protected readonly word = PROGRESS_WORD;
  protected readonly active = PHASES.find((p) => p.progress === 'active');
  protected readonly icons = NAIF_ICON_NAMES.length;
  protected done(list: { progress: Progress }[]): number {
    return list.filter((x) => x.progress === 'done').length;
  }
}
