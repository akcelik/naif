import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { COMPONENTS, PHASES, TABS } from '../catalog';
import { Page } from '../ui/page';

/**
 * A tab whose phase has not come: it says what will be here, from which part
 * of the spec, in which phase — and points to the reference page, where the
 * finished look already is. In the place of the content, as §19 asks.
 */
@Component({
  selector: 'app-pending-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Page, RouterLink],
  template: `
    <app-page
      [label]="tab().label + ' · ' + tab().sections + ' · Faz ' + tab().phase"
      [heading]="tab().label"
    >
      <div class="state" role="status">
        <span class="ring" aria-hidden="true"></span>
        <div>
          <div class="state__title">Bu bölüm Faz {{ tab().phase }}’de gelecek</div>
          <p class="state__text">
            {{ phase()?.title }}: {{ phase()?.scope }}. Bitmiş görünümü referans sayfada,
            <code>docs/naif/naif-reference.html</code> içinde görebilirsiniz.
          </p>
          @if (parts().length) {
            <ul class="parts">
              @for (p of parts(); track p.name) {
                <li>
                  {{ p.name }} <span class="sec">{{ p.section }}</span>
                </li>
              }
            </ul>
          }
          <a class="more" routerLink="/durum">Yolun neresindeyiz →</a>
        </div>
      </div>
    </app-page>
  `,
  styles: `
    .state {
      display: flex;
      gap: 18px;
      margin-top: 28px;
      padding: 28px;
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
    }
    .ring {
      flex: none;
      width: 48px;
      height: 48px;
      border: 1px dashed var(--nf-line-dashed);
      border-radius: 50%;
    }
    .state__title {
      font: var(--nf-type-heading);
    }
    .state__text {
      max-width: 70ch;
      margin: 6px 0 0;
      color: var(--nf-text-secondary);
    }
    code {
      font: var(--nf-type-mono);
    }
    .parts {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    .parts li {
      padding: 2px 8px;
      border: 1px solid var(--nf-line-frame);
      font: var(--nf-type-small);
      font-family: var(--nf-font-mono);
    }
    .sec {
      color: var(--nf-text-tertiary);
    }
    .more {
      display: inline-block;
      margin-top: 16px;
      color: var(--nf-accent);
      text-decoration: none;
    }
    .more:hover {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  `,
})
export class PendingPage {
  /** The tab id, from the route's data. */
  readonly tabId = input.required<string>();
  protected readonly tab = computed(() => TABS.find((t) => t.id === this.tabId()) ?? TABS[0]);
  protected readonly phase = computed(() => PHASES.find((p) => p.id === this.tab().phase));
  protected readonly parts = computed(() => COMPONENTS.filter((c) => c.phase === this.tab().phase));
}
