import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Entry } from '../catalog';

/** A bâb's anchor on its page: "Object card" → "object-card". */
export function anchorOf(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-');
}

/**
 * The fihrist: a chapter's table of contents, one entry per bâb with its spec
 * section — a list on the paper, no frame. Shared by every chapter page.
 *
 *   <app-fihrist route="kabuk" [entries]="entries" />
 */
@Component({
  selector: 'app-fihrist',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="fihrist" aria-labelledby="fihrist-h">
      <h2 id="fihrist-h" class="nf-label nf-cetvel">Fihrist</h2>
      <ol class="fihrist__list" lang="en">
        @for (c of entries(); track c.name) {
          <li>
            <a class="fihrist__item" [href]="route() + '#' + anchor()(c.name)">
              <span class="fihrist__name">{{ c.name }}</span>
              <span class="fihrist__sec">{{ c.section }}</span>
            </a>
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 72px;
    }
    .fihrist__list {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 4px 32px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
    }
    .fihrist__item {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      color: var(--nf-text-primary);
      text-decoration: none;
    }
    .fihrist__item:hover .fihrist__name {
      color: var(--nf-accent);
    }
    .fihrist__sec {
      font: var(--nf-type-mono);
      color: var(--nf-text-tertiary);
    }
    @media (max-width: 1080px) {
      .fihrist__list {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class Fihrist {
  /** The chapter's route, without the slash: `kabuk`. */
  readonly route = input.required<string>();
  readonly entries = input.required<Entry[]>();
  /** Where an entry's bâb is; by default its name in kebab case. */
  readonly anchor = input<(name: string) => string>(anchorOf);
}
