import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterEveryRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';

/**
 * A tag (spec §8, as revised in docs/naif/naif-kararlar.md, K-8): a word in
 * mono on a plate one tone off the surface — no edge, no line.
 *
 *   <naif-tag>env:prod</naif-tag>
 *   <naif-tag removable (removed)="drop('env:prod')">env:prod</naif-tag>
 *
 * `removable` adds a 16px ghost remove button inside the plate, a native
 * `<button>` named "Remove <text>"; it emits `removed` and leaves the removing
 * to the page. The name is read from the projected words; give `label` when
 * they are not the words a listener should hear.
 *
 * `data-naif-state="hover|focus"` on the tag shows the remove button in that
 * state — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'naif-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<span #text class="naif-tag__text"><ng-content /></span>
    @if (removable()) {
      <button #remove type="button" class="naif-tag__remove" (click)="removed.emit()">
        <naif-icon name="close" [size]="12" />
      </button>
    }`,
  host: {
    class: 'naif-tag',
    '[class.naif-tag--removable]': 'removable()',
  },
  styles: [
    `
      /* Felt, not outlined (K-8): the plate is the tag. */
      .naif-tag {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        max-width: 100%;
        padding: 2px 8px;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
        font: var(--nf-type-small);
        font-family: var(--nf-font-mono);
        white-space: nowrap;
        vertical-align: middle;
      }
      .naif-tag__text {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* The remove button sits 2px from the plate's end, as from its top, and
         far enough from the words that its focus ring clears them. */
      .naif-tag--removable {
        gap: 6px;
        padding-inline-end: 2px;
      }
      .naif-tag__remove {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-icon);
        height: var(--nf-icon);
        padding: 0;
        margin: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-secondary);
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-tag__remove:hover,
      .naif-tag[data-naif-state~='hover'] .naif-tag__remove {
        background: var(--nf-fill-plate-hover);
        color: var(--nf-text-primary);
      }
      .naif-tag__remove:active {
        background: var(--nf-fill-plate-pressed);
        transition: none;
      }
      /* A button: keyboard focus is the accent's soft shadow (K-10). */
      .naif-tag__remove:focus-visible,
      .naif-tag[data-naif-state~='focus'] .naif-tag__remove {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }

      /* Forced colours paint the canvas over every plate: there a tag keeps
         an edge of its own. The pointer's × is outlined on its edge, the
         keyboard's inside it, clear of the tag's edge 2 px away. */
      @media (forced-colors: active) {
        .naif-tag {
          border: 1px solid CanvasText;
        }
        .naif-tag__remove:hover,
        .naif-tag[data-naif-state~='hover'] .naif-tag__remove {
          outline: 1px solid Highlight;
        }
        .naif-tag__remove:focus-visible,
        .naif-tag[data-naif-state~='focus'] .naif-tag__remove {
          outline: 1px solid Highlight;
          outline-offset: -3px;
        }
      }
    `,
  ],
})
export class NaifTag {
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  private readonly remove = viewChild<ElementRef<HTMLButtonElement>>('remove');

  /** Draws the remove button; the page removes the tag on `removed`. */
  readonly removable = input(false, { transform: booleanAttribute });
  /** The tag's words for the remove button's name; unset, the projected text. */
  readonly label = input('');
  /** The remove button's whole name ("Remove filter state: running"); unset, "Remove <words>". */
  readonly removeLabel = input('');
  /** The remove button was pressed. */
  readonly removed = output<void>();
  private readonly words = inject(NAIF_TEXT);

  constructor() {
    // The remove button is named after the words in the plate, which are
    // projected content: read once they are rendered, and again whenever
    // they may have changed.
    afterEveryRender({
      write: () => {
        const button = this.remove()?.nativeElement;
        if (!button) return;
        const words = this.label() || (this.text().nativeElement.textContent ?? '').trim();
        const name = this.removeLabel() || this.words.remove(words);
        if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label', name);
      },
    });
  }
}

/**
 * The add-a-tag button that ends a row of tags (spec §8, K-8): a quiet word
 * with no plate, "+ Add"; the plate comes with the pointer.
 *
 *   <button naif-tag-add (click)="openPicker()">Add</button>
 *   <button naif-tag-add>Add label</button>
 *
 * Unavailable actions stay on screen (spec §9): `disabledReason` sets
 * `aria-disabled`, says why in the Naif tooltip and swallows the click, as on
 * a button.
 *
 * `data-naif-state="hover|focus"` shows a state without the pointer or the
 * keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'button[naif-tag-add]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<naif-icon name="plus" [size]="12" />
    <span class="naif-tag-add__label"><ng-content /></span>`,
  host: {
    class: 'naif-tag-add',
    type: 'button',
    '[class.naif-tag-add--off]': 'off()',
    '[attr.aria-disabled]': 'off() ? "true" : null',
  },
  styles: [
    `
      /* Add: a word with no plate; the plate comes with the pointer. */
      .naif-tag-add {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        margin: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-tertiary);
        font: var(--nf-type-small);
        white-space: nowrap;
        vertical-align: middle;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-tag-add:not(.naif-tag-add--off):is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate);
      }
      .naif-tag-add:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }
      /* unavailable: the disabled ink, still on screen (spec §9) */
      .naif-tag-add--off {
        color: var(--nf-text-disabled);
        cursor: default;
      }

      /* Forced colours paint the canvas over every plate: there the add
         button keeps a button's edge, the pointer brings the highlight as on
         a button, and the unavailable one is in the system's grey. */
      @media (forced-colors: active) {
        .naif-tag-add {
          border: 1px solid ButtonText;
        }
        .naif-tag-add:not(.naif-tag-add--off):is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-tag-add:is(:focus-visible, [data-naif-state~='focus']) {
          outline-color: Highlight;
          box-shadow: none;
        }
        .naif-tag-add--off {
          border-color: GrayText;
          color: GrayText;
        }
      }
    `,
  ],
})
export class NaifTagAdd {
  private readonly host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  /** Unavailable and why ("Requires Tag Editor role"): stays focusable, says so. */
  readonly disabledReason = input('');

  protected readonly off = computed(() => !!this.disabledReason());

  constructor() {
    // A click on a button that says it cannot act does nothing, caught at the
    // button itself before any (click) the page bound.
    this.host.addEventListener(
      'click',
      (event) => {
        if (this.off()) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true,
    );
    const tip = inject(NaifTooltips).attach(this.host, () => this.disabledReason(), 1);
    effect(() => {
      this.disabledReason();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());
  }
}
