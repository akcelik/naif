import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  inject,
  input,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';

/**
 * A short list of names and values — a host's few facts in a card, a
 * certificate's dates — a sheet of its own (UIStruct `strct-stack`, decision
 * K-55). A real description list; its rows are `div[naif-stack-item]`:
 *
 *   <naif-stack>
 *     <div naif-stack-item label="Cluster">DC2.TnD.CL.01</div>
 *     <div naif-stack-item label="Uptime">201 days</div>
 *   </naif-stack>
 *
 * It is the sheet's data surface, lifted by its shadow (K-80), its rows edge to edge
 * on the faintest line; the name is `text-tertiary`, the value
 * `text-primary`. A long list with copy, edit and states is a property
 * sheet (`naif-property-sheet`).
 */
@Component({
  selector: 'naif-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<dl class="naif-stack__list"><ng-content /></dl>`,
  host: { class: 'naif-stack' },
  styles: [
    `
      .naif-stack {
        display: block;
        background: var(--nf-surface-sheet);
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
      }
      .naif-stack__list {
        margin: 0;
      }
      @media (forced-colors: active) {
        .naif-stack {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifStack {}

/**
 * One row of a stack: its name (`label`) and the value, which is the
 * content. It sits on a `div` — a `<dl>` holds `dt` / `dd` pairs or the
 * `div`s that wrap them, nothing else. UIStruct's spellings are taken:
 * `div[naifStackItem]`, and the element `naif-stack-item`, which draws the
 * same but breaks the list for a screen reader (axe `definition-list`), so
 * it is told in development.
 */
@Component({
  selector: 'div[naif-stack-item], div[naifStackItem], naif-stack-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<dt class="naif-stack__label">{{ label() }}</dt>
    <dd class="naif-stack__value"><ng-content /></dd>`,
  host: { class: 'naif-stack__item' },
  styles: [
    `
      .naif-stack__item {
        display: grid;
        grid-template-columns: minmax(120px, 34%) minmax(0, 1fr);
        gap: 12px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--nf-line-row);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
      }
      .naif-stack__item:last-child {
        border-bottom: 0;
      }
      .naif-stack__label {
        min-width: 0;
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
      }
      .naif-stack__value {
        min-width: 0;
        margin: 0;
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      /* A narrow window: the name over its value. */
      @media (max-width: 480px) {
        .naif-stack__item {
          grid-template-columns: minmax(0, 1fr);
          gap: 2px;
        }
      }
    `,
  ],
})
export class NaifStackItem {
  /** The row's name. */
  readonly label = input.required<string>();

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    if (typeof ngDevMode !== 'undefined' && ngDevMode && host.localName !== 'div')
      naifWarn(
        'naif-stack',
        'A <naif-stack-item> element inside the stack’s <dl> breaks the list for a screen ' +
          'reader: a <dl> holds div wrappers only. Write <div naif-stack-item label="…">.',
      );
  }
}
