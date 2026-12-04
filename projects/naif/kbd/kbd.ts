import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * A key of the keyboard, written in the text (UIStruct `strct-kbd`, decision
 * K-54): a shortcut hint in a sentence, a tooltip, a menu's note.
 *
 *   Press <naif-kbd>Ctrl</naif-kbd> <naif-kbd>K</naif-kbd> to search.
 *
 * A native `<kbd>`, so a screen reader and a copy read it as a key. Drawn as
 * a key cap: mono 12 in the secondary ink, closed on four sides by the
 * frame's line — no plate, since a key named in a sentence is not a control.
 */
@Component({
  selector: 'naif-kbd',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<kbd class="naif-kbd__key"><ng-content /></kbd>`,
  host: { class: 'naif-kbd' },
  styles: [
    `
      .naif-kbd {
        display: inline-flex;
        vertical-align: baseline;
      }
      .naif-kbd__key {
        display: inline-block;
        min-width: 1.5em;
        padding: 0 5px;
        border: 1px solid var(--nf-line-frame);
        border-radius: 0;
        color: var(--nf-text-secondary);
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        letter-spacing: var(--nf-type-small-tracking);
        text-align: center;
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .naif-kbd__key {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifKbd {}
