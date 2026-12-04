import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  untracked,
  type InputSignal,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifTooltips } from '@akcelik/naif/tooltip';

export type NaifButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'ghost';
export type NaifButtonSize = 's' | 'm' | 'l';

/**
 * A button (spec §7, as revised in docs/naif/naif-kararlar.md, K-7): felt,
 * not outlined — a plate one tone off the surface, no edge, no line; the
 * primary is the same plate in a quiet tint of the accent. On hover a deeper tone soaks across the
 * plate, as ink into prepared paper: the button's "I am a button". Native
 * first — put it on a `<button>`, or on an `<a>` when it goes somewhere:
 *
 *   <button naif-button variant="primary">Add CSV</button>
 *   <button naif-button icon="refresh">Rescan</button>
 *   <button naif-button variant="ghost" icon="more" iconOnly aria-label="More actions"></button>
 *   <a naif-button href="/clusters/c2" icon="arrow-r" iconPosition="end">Open cluster</a>
 *
 * Unavailable actions stay on screen (spec §9). `disabledReason` keeps the
 * button focusable and hoverable, sets `aria-disabled` and says why in the
 * Naif tooltip (spec §17), linked with `aria-describedby`; plain `disabled`
 * uses the native attribute. `busy` turns the label into the
 * caller's verb and draws the 2px progress line; clicks are ignored while it
 * runs.
 *
 * `data-naif-state="hover|active|focus"` shows a state without the pointer or
 * the keyboard — for documentation and visual tests, never for real UI.
 */
@Component({
  selector: 'button[naif-button], a[naif-button]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `@if (icon() && iconPosition() === 'start') {
      <naif-icon [name]="icon()!" />
    }
    <span class="naif-button__label" [class.naif-button__label--hidden]="iconOnly()"
      ><ng-content
    /></span>
    @if (icon() && iconPosition() === 'end') {
      <naif-icon [name]="icon()!" />
    }
    @if (busy() !== false) {
      <span
        class="naif-button__busy"
        [class.naif-button__busy--indeterminate]="busy() === true"
        [style.width.%]="busyPercent()"
        aria-hidden="true"
      ></span>
    }`,
  host: {
    class: 'naif-button',
    '[class.naif-button--primary]': "variant() === 'primary'",
    '[class.naif-button--quiet]': "variant() === 'quiet'",
    '[class.naif-button--danger]': "variant() === 'danger'",
    '[class.naif-button--ghost]': "variant() === 'ghost'",
    '[class.naif-button--s]': "size() === 's'",
    '[class.naif-button--l]': "size() === 'l'",
    '[class.naif-button--icon]': 'iconOnly()',
    '[class.naif-button--off]': 'off()',
    '[class.naif-button--block]': 'block()',
    '[attr.disabled]': 'nativeDisabled() ? "" : null',
    '[attr.aria-disabled]': 'ariaDisabled() ? "true" : null',
    '[attr.aria-busy]': 'busy() !== false ? "true" : null',
    '[attr.type]': 'isButton ? type() : null',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-7). At rest a button is a plate one
         tone off the surface — no edge, no line. Hovered, a deeper tone
         fades in over the whole plate, in the time of --nf-motion-hover, and
         fades out as the pointer leaves (K-30). Pressed, the tone deepens
         once more, at once. The label never moves. */
      .naif-button {
        position: relative;
        isolation: isolate;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: var(--nf-control-m);
        padding: 0 14px;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
        font: var(--nf-type-control);
        letter-spacing: var(--nf-type-control-tracking);
        white-space: nowrap;
        text-decoration: none;
        vertical-align: middle;
        overflow: hidden;
        cursor: pointer;
        --naif-icon-size: 14px;
        --naif-button-wash: var(--nf-fill-plate-hover);
        --naif-button-press: var(--nf-fill-plate-pressed);
      }
      /* The wash: under the label, over the plate. */
      .naif-button::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        background: var(--naif-button-wash);
        opacity: 0;
        transition: opacity var(--nf-motion-hover);
        pointer-events: none;
      }
      .naif-button:not(.naif-button--off):is(:hover, [data-naif-state~='hover'])::before {
        opacity: 1;
      }
      .naif-button:not(.naif-button--off):is(:active, [data-naif-state~='active'])::before {
        opacity: 1;
        background: var(--naif-button-press);
        transition: none;
      }
      /* Keyboard focus is a shadow, not a line (decision K-10): a soft
         accent halo round the plate, lifted over its neighbours in a group.
         The transparent outline is drawn only under forced colours, where
         shadows are not. Pointer focus shows nothing. */
      .naif-button:is(:focus-visible, [data-naif-state~='focus']) {
        z-index: 1;
        outline: 1px solid transparent;
        outline-offset: 2px;
        box-shadow: var(--nf-focus-halo);
      }

      .naif-button--s {
        height: var(--nf-control-s);
        padding: 0 10px;
        font: var(--nf-type-meta);
        font-weight: 500;
      }
      .naif-button--l {
        height: var(--nf-control-l);
        padding: 0 18px;
        font: var(--nf-type-body);
        font-weight: 500;
      }
      /* block: the holder's whole width — a sign-in form's one button, a
         narrow dialog's foot (K-54). */
      .naif-button--block {
        display: flex;
        width: 100%;
      }
      /* Icon only: the words stay the button's name, for the ear alone. */
      .naif-button__label--hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-button--icon {
        width: var(--nf-control-m);
        padding: 0;
      }
      .naif-button--icon.naif-button--s {
        width: var(--nf-control-s);
      }
      .naif-button--icon.naif-button--l {
        width: var(--nf-control-l);
      }

      /* primary: told apart by hue, not by weight — a quiet tint of the
         accent and the accent's word, a step bolder so it reads without
         colour too. Among many it is a hint, never a shout. */
      .naif-button--primary {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 600;
        --naif-button-wash: var(--nf-fill-accent-plate-hover);
        --naif-button-press: var(--nf-fill-accent-plate-pressed);
      }
      .naif-button--primary:not(.naif-button--off):is(:active, [data-naif-state~='active']) {
        color: var(--nf-accent-hover);
      }

      /* danger: the critical word on the plate; as the hand comes near, the
         critical tone soaks in; pressed, it deepens one step — a tone, as
         every press is, never a flood of red (K-7, 2 Dec 2026) */
      .naif-button--danger {
        color: var(--nf-status-critical);
        --naif-button-wash: var(--nf-fill-critical-quiet);
        --naif-button-press: var(--nf-fill-critical-pressed);
      }
      .naif-button--danger:not(.naif-button--off):is(:active, [data-naif-state~='active']) {
        color: var(--nf-status-critical-pressed);
      }

      /* quiet: a word in the accent with no plate; the plate soaks in */
      .naif-button--quiet {
        padding: 0 6px;
        background: transparent;
        color: var(--nf-accent);
        --naif-button-wash: var(--nf-fill-plate);
        --naif-button-press: var(--nf-fill-plate-hover);
      }
      .naif-button--quiet:not(.naif-button--off):is(:active, [data-naif-state~='active']) {
        color: var(--nf-accent-hover);
      }

      /* ghost: an icon alone; the plate comes with the pointer */
      .naif-button--ghost {
        background: transparent;
        color: var(--nf-text-secondary);
        --naif-button-wash: var(--nf-fill-plate);
        --naif-button-press: var(--nf-fill-plate-hover);
      }
      .naif-button--ghost:not(.naif-button--off):is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }

      /* unavailable: a quiet plate and the disabled ink — still on screen,
         still saying what it is (spec §9); nothing soaks in */
      .naif-button--off {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-button--quiet.naif-button--off,
      .naif-button--ghost.naif-button--off {
        background: transparent;
      }

      /* busy: progress soaks into the plate — to its share when known, as a
         drifting tone when not; no hover over it */
      .naif-button[aria-busy='true'] {
        cursor: progress;
      }
      .naif-button[aria-busy='true']::before {
        display: none;
      }
      .naif-button__busy {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        z-index: -1;
        background: var(--naif-button-wash);
      }
      /* Right to left, the busy tone drifts that way. */
      .naif-button__busy:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-button__busy--indeterminate {
        width: 40%;
        animation: naif-button-busy var(--nf-motion-loading) infinite;
      }
      @keyframes naif-button-busy {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(250% * var(--naif-ltr, 1)));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-button__busy--indeterminate {
          animation: none;
          width: 100%;
          opacity: 0.4;
        }
      }

      /* Joined group and split (spec §7): plates side by side, a hair of
         surface between them. */
      .naif-button-group {
        display: inline-flex;
        gap: 1px;
        vertical-align: middle;
      }

      /* Forced colours paint every plate the canvas: there, and only there,
         a button keeps an edge of its own, and the wash takes the highlight.
         Hovered or pressed, the wash is the highlight at once (no spread:
         a half-washed plate would hide half the word) and the words on it
         are the highlight's text, with no backplate of their own, as on a
         system button. An unavailable or busy button takes no wash; the
         unavailable one is in the system's grey, as native disabled is. */
      @media (forced-colors: active) {
        .naif-button {
          border: 1px solid ButtonText;
        }
        .naif-button--off {
          border-color: GrayText;
          color: GrayText;
        }
        .naif-button--quiet,
        .naif-button--ghost {
          border-color: transparent;
        }
        .naif-button::before,
        .naif-button__busy {
          forced-color-adjust: none;
          background: Highlight;
          transition: none;
        }
        .naif-button:not(.naif-button--off):is(
            :hover,
            :active,
            [data-naif-state~='hover'],
            [data-naif-state~='active']
          )::before {
          background: Highlight;
        }
        .naif-button:not(.naif-button--off, [aria-busy='true']):is(
            :hover,
            :active,
            [data-naif-state~='hover'],
            [data-naif-state~='active']
          ) {
          color: HighlightText;
        }
        .naif-button:not(.naif-button--off, [aria-busy='true']):is(
            :hover,
            :active,
            [data-naif-state~='hover'],
            [data-naif-state~='active']
          )
          > * {
          forced-color-adjust: none;
          color: HighlightText;
        }
      }
    `,
  ],
})
export class NaifButton {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isButton = this.host.tagName === 'BUTTON';

  /** `secondary` is the default; at most one primary on a screen. */
  readonly variant = input<NaifButtonVariant>('secondary');
  readonly size = input<NaifButtonSize>('m');
  /** A Naif icon name drawn at 14px beside the label. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  readonly iconPosition = input<'start' | 'end'>('start');
  /**
   * Square, icon only. Its words, if written, stay its name for a screen
   * reader; with none, give it an `aria-label`.
   */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** `true` runs the indeterminate line; a number 0–100 is the progress itself. */
  readonly busy = input<boolean | number>(false);
  /** Unavailable, with the native attribute. Prefer `disabledReason` for permissions. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unavailable and why ("Requires Compute Operator role"): stays focusable, says so. */
  readonly disabledReason = input('');
  /** The button's `type`; `button` unless it submits a form. */
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  /** The holder's whole width: a narrow form's one button. */
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly off = computed(() => this.disabled() || !!this.disabledReason());
  protected readonly nativeDisabled = computed(
    () => this.isButton && this.disabled() && !this.disabledReason(),
  );
  protected readonly ariaDisabled = computed(
    () => !!this.disabledReason() || (!this.isButton && this.disabled()),
  );
  protected readonly busyPercent = computed(() => {
    const busy = this.busy();
    return typeof busy === 'number' ? Math.max(0, Math.min(100, busy)) : null;
  });

  constructor() {
    // A click on a button that says it cannot act does nothing: captured at
    // the button itself, before any (click) the page bound, so the page never
    // has to check.
    // A middle click too: a link that cannot act does not open in a new tab (§6).
    const stop = (event: Event) => {
      if (this.ariaDisabled() || this.busy() !== false) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.host.addEventListener('click', stop, true);
    this.host.addEventListener('auxclick', stop, true);
    // Why it cannot act is said in the tooltip, after any words of its own
    // (`naifTooltip` on the same button).
    const tip = inject(NaifTooltips).attach(this.host, () => this.disabledReason(), 1);
    effect(() => {
      this.disabledReason();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());

    // An icon-only button with no words and no label has no name: say so
    // rather than ship a silent button (UIStruct silent-misuse).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        const el = this.host;
        if (
          this.iconOnly() &&
          !el.textContent?.trim() &&
          !el.getAttribute('aria-label') &&
          !el.getAttribute('aria-labelledby')
        )
          naifWarn(
            'naif-button',
            `An icon-only button (icon "${this.icon() ?? ''}") has no name: ` +
              'write its words inside it, or give it an aria-label.',
          );
      });
  }
}

/**
 * Buttons that share their lines (spec §7):
 *
 *   <naif-button-group> … </naif-button-group>        joined
 *   <naif-button-group split> primary + chevron </…>  split
 */
@Component({
  selector: 'naif-button-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-button-group',
    role: 'group',
    '[class.naif-button-group--split]': 'split()',
  },
})
export class NaifButtonGroup {
  readonly split = input(false, { transform: booleanAttribute });
}
