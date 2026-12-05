import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { naifCheckHostInputs, type NaifStatus } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';

/** What stands before a tag's words — a status dot, an icon (UIStruct's `[strctTagLeading]`). */
@Directive({ selector: '[naifTagLeading]' })
export class NaifTagLeading {}

/** A tag's status (UIStruct's `StrctTagStatus`): the five status words. */
export type NaifTagStatus = NaifStatus;

/**
 * A tag (spec §8, as revised in docs/naif/naif-kararlar.md, K-8): a word in
 * mono on a plate one tone off the surface — no edge, no line.
 *
 *   <naif-tag>env:prod</naif-tag>
 *   <naif-tag removable (removed)="drop('env:prod')">env:prod</naif-tag>
 *   <naif-tag status="critical"><naif-status-dot naifTagLeading status="critical" />APP02</naif-tag>
 *   <naif-tag interactive (activated)="open('APP02')" activateLabel="Open APP02">APP02</naif-tag>
 *   <naif-tag [href]="'/vms/app02'">APP02</naif-tag>
 *
 * `status` colours the word, on its plate: `accent` the accent's soft plate,
 * `critical` the critical's, `success` and `warning` their ink on the tag's
 * own plate. `[naifTagLeading]` content stands before the words.
 *
 * `interactive` makes the body a native button that emits `activated`;
 * `href` makes it a link (Ctrl-click, copy address). The pointer darkens the
 * plate; the keyboard's focus is the accent's halo round it (K-10).
 * `activateLabel` names what pressing it does. The × is a second target.
 *
 * `removable` adds a 16px flat remove button inside the plate, a native
 * `<button>` named "Remove <text>"; it emits `removed` and leaves the removing
 * to the page. The name is read from the projected words; give `label` when
 * they are not the words a listener should hear. `disabled` takes the ×
 * away and the body's action with it, and writes the words in the disabled
 * ink.
 *
 * UIStruct's `shape="pill"` is drawn square and `mono` changes nothing: a
 * tag is always a word in mono (K-8).
 *
 * `data-naif-state="hover|focus"` on the tag shows the remove button in that
 * state — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'naif-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NgTemplateOutlet],
  template: `<ng-template #body>
      <ng-content select="[naifTagLeading]" />
      <span #text class="naif-tag__text"><ng-content /></span>
    </ng-template>
    @if (href() && !disabled()) {
      <a
        class="naif-tag__body naif-tag__body--control"
        [attr.href]="href()"
        [attr.target]="target() || null"
        [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null"
        [attr.aria-label]="activateLabel() || null"
        (click)="activate()"
        ><ng-container *ngTemplateOutlet="body"
      /></a>
    } @else if (interactive()) {
      <button
        type="button"
        class="naif-tag__body naif-tag__body--control"
        [attr.aria-label]="activateLabel() || null"
        [attr.aria-disabled]="disabled() ? 'true' : null"
        (click)="activate()"
      >
        <ng-container *ngTemplateOutlet="body" />
      </button>
    } @else {
      <span class="naif-tag__body"><ng-container *ngTemplateOutlet="body" /></span>
    }
    @if (removable() && !disabled()) {
      <button #remove type="button" class="naif-tag__remove" (click)="removed.emit()">
        <naif-icon name="close" [size]="12" />
      </button>
    }`,
  host: {
    class: 'naif-tag',
    '[class.naif-tag--removable]': 'removable() && !disabled()',
    '[class.naif-tag--interactive]': 'control() && !disabled()',
    '[class.naif-tag--accent]': "status() === 'accent'",
    '[class.naif-tag--success]': "status() === 'success'",
    '[class.naif-tag--warning]': "status() === 'warning'",
    '[class.naif-tag--critical]': "status() === 'critical'",
    '[class.naif-tag--disabled]': 'disabled()',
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
        transition: background-color var(--nf-motion-hover);
      }
      /* A status says itself in the word's colour, on its plate. */
      .naif-tag--accent {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
      }
      .naif-tag--success {
        color: var(--nf-status-ok);
      }
      .naif-tag--warning {
        color: var(--nf-status-watch);
      }
      .naif-tag--critical {
        background: var(--nf-fill-critical-quiet);
        color: var(--nf-status-critical);
      }
      .naif-tag__body {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      .naif-tag__text {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* The body as a control: a native button or link with no look of its
         own — the plate is the target, and it answers. */
      .naif-tag__body--control {
        padding: 0;
        margin: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-decoration: none;
        cursor: pointer;
      }
      .naif-tag__body--control:focus-visible {
        outline: 1px solid transparent;
      }
      .naif-tag--interactive:has(.naif-tag__body--control:hover) {
        background: var(--nf-fill-plate-hover);
      }
      /* On the hover plate a status ink steps back (K-8); the accent and the
         critical keep their own plates. */
      .naif-tag--interactive:is(.naif-tag--success, .naif-tag--warning):has(
          .naif-tag__body--control:hover
        ) {
        color: var(--nf-text-secondary);
      }
      .naif-tag--interactive.naif-tag--accent:has(.naif-tag__body--control:hover) {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-tag--interactive.naif-tag--critical:has(.naif-tag__body--control:hover) {
        background: var(--nf-fill-critical-pressed);
        color: var(--nf-status-critical-pressed);
      }
      .naif-tag--interactive:has(.naif-tag__body--control:active) {
        transition: none;
      }
      /* The keyboard's focus is round the whole plate (K-10). */
      .naif-tag:has(.naif-tag__body--control:focus-visible) {
        box-shadow: var(--nf-focus-halo);
      }
      .naif-tag__body[aria-disabled='true'] {
        cursor: default;
      }
      /* Unavailable: the disabled ink, still on screen (spec §9). */
      .naif-tag.naif-tag--disabled {
        color: var(--nf-text-disabled);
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
        .naif-tag.naif-tag--disabled {
          border-color: GrayText;
          color: GrayText;
        }
        .naif-tag:has(.naif-tag__body--control:focus-visible) {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
        .naif-tag--interactive:has(.naif-tag__body--control:hover) {
          outline: 1px solid Highlight;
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
  private readonly text = viewChild<ElementRef<HTMLElement>>('text');
  private readonly remove = viewChild<ElementRef<HTMLButtonElement>>('remove');

  /** Its status: the word's colour, on its plate. */
  readonly status = input<NaifTagStatus>('neutral');
  /** Draws the remove button; the page removes the tag on `removed`. */
  readonly removable = input(false, { transform: booleanAttribute });
  /** Takes the remove button away, and the body's action (the control around it is off). */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The tag's words for the remove button's name; unset, the projected text. */
  readonly label = input('');
  /** The remove button's whole name ("Remove filter state: running"); unset, "Remove <words>". */
  readonly removeLabel = input('');
  /** What pressing the body does, for assistive technology: "Open the console of APP02". */
  readonly activateLabel = input('');
  /** The body is a link to this address. */
  readonly href = input<string | null>(null);
  /** The link's target; `_blank` adds the `rel` a new tab needs. */
  readonly target = input('');
  /** The body is a button: the pointer darkens the plate, and it emits `activated`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** UIStruct's `pill`. Taken, drawn square: no rounded corner (spec §2). */
  readonly shape = input<'default' | 'pill'>('default');
  /** UIStruct's monospace switch. Taken; a tag's word is always mono (K-8). */
  readonly mono = input(false, { transform: booleanAttribute });
  /** The remove button was pressed. */
  readonly removed = output<void>();
  /** The body was activated: clicked, or Enter or Space on it. */
  readonly activated = output<void>();
  private readonly words = inject(NAIF_TEXT);

  /** The body is a control: a link or a button. */
  protected readonly control = computed(() => !!this.href() || this.interactive());

  constructor() {
    // Dev only: a tag written the way a sibling is written compiles and
    // draws the default; say so (UIStruct's check). Guarded inline, so a
    // production build drops the call.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostInputs(host, 'naif-tag', {
          status: 'neutral, accent, success, warning, critical',
          label: 'accessible text',
        });
    });

    // The remove button is named after the words in the plate, which are
    // projected content: read once they are rendered, and again whenever
    // they may have changed.
    afterEveryRender({
      write: () => {
        const button = this.remove()?.nativeElement;
        if (!button) return;
        const words = this.label() || (this.text()?.nativeElement.textContent ?? '').trim();
        const name = this.removeLabel() || this.words.remove(words);
        if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label', name);
      },
    });
  }

  protected activate(): void {
    if (this.control() && !this.disabled()) this.activated.emit();
  }
}

/**
 * The add-a-tag button that ends a row of tags (spec §8, K-8): a quiet word
 * with no plate, "+ Add"; the plate comes with the pointer.
 *
 *   <button naif-tag-add (click)="openPicker()">Add</button>
 *   <button naif-tag-add [disabled]="!canTag" disabledReason="Requires Tag Editor role">Add</button>
 *
 * Unavailable actions stay on screen (spec §9, K-64), as on a button:
 * `disabled` decides, `disabledReason` says why. With a reason it stays
 * focusable, sets `aria-disabled`, says the reason in the Naif tooltip and
 * swallows the click; alone, `disabled` is the native attribute.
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
    '[class.naif-tag-add--off]': 'disabled()',
    '[attr.disabled]': 'disabled() && !disabledReason() ? "" : null',
    '[attr.aria-disabled]': 'disabled() && disabledReason() ? "true" : null',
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

  /** Unavailable. Alone it is the native attribute; with a `disabledReason` it stays focusable. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Why it is unavailable ("Requires Tag Editor role"), said while it is. */
  readonly disabledReason = input('');

  constructor() {
    // A click on a button that says it cannot act does nothing, caught at the
    // button itself before any (click) the page bound.
    this.host.addEventListener(
      'click',
      (event) => {
        if (this.disabled()) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      true,
    );
    const tip = inject(NaifTooltips).attach(
      this.host,
      () => (this.disabled() ? this.disabledReason() : ''),
      1,
    );
    effect(() => {
      this.disabled();
      this.disabledReason();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());
  }
}
