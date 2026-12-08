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

/** The button's variants (UIStruct's `StrctButtonVariant`). */
export type NaifButtonVariant = 'primary' | 'critical' | 'outline' | 'flat' | 'neutral' | 'link';
/**
 * The shared control sizes, plus the button's own `mini` — a chip for a
 * toolbar's corner, below the scale on purpose (UIStruct's `StrctButtonSize`).
 */
export type NaifButtonSize = 'sm' | 'md' | 'lg' | 'mini';
/** Where the reason of an unavailable button is wished to appear. */
export type NaifButtonReasonPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * A button (spec §7, as revised in docs/naif/naif-kararlar.md, K-7; UIStruct's
 * `strct-button`): felt, not outlined — a plate one tone off the surface, no
 * edge, no line; the primary is the same plate in a quiet tint of the accent.
 * On hover a deeper tone soaks across the plate, as ink into prepared paper:
 * the button's "I am a button". Native first — put it on a `<button>`, or on
 * an `<a>` when it goes somewhere:
 *
 *   <button naif-button variant="primary">Add CSV</button>
 *   <button naif-button icon="refresh">Rescan</button>
 *   <button naif-button variant="flat" icon="more" iconOnly aria-label="More actions"></button>
 *   <a naif-button href="/clusters/c2" icon="arrow-r" iconPosition="end">Open cluster</a>
 *   <p>See <button naif-button variant="link">all hosts</button> for the rest.</p>
 *
 * Variants: `neutral` (the default) is the plate; `primary` its accent tint;
 * `critical` the critical word, its tone soaking in; `flat` a word in the
 * accent with no plate until the pointer comes (icon only, it is the quiet
 * ink of a toolbar); `link` an action in running text, the accent word and
 * nothing else. `outline` draws as `neutral`: a button is felt, never drawn
 * (K-7). `solid` is accepted and adds no fill — every plate is solid already.
 * Sizes: `sm`, `md`, `lg` share the fields' heights; `mini` is the tag's
 * measure.
 *
 * Unavailable actions stay on screen (spec §9). `disabled` with a
 * `disabledReason` keeps the button focusable and hoverable, sets
 * `aria-disabled` and says why in the Naif tooltip (spec §17), linked with
 * `aria-describedby`; `disabled` alone uses the native attribute. A reason
 * without `disabled` says nothing, as UIStruct's. `loading` fills the plate
 * as water fills a glass seen from the side (K-84): to its share when a
 * number, again and again when `true` (the caller turns the label into its
 * verb); clicks are ignored while it runs.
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
    <span class="naif-button__label" [class.naif-button__label--hidden]="wordsHidden()"
      ><ng-content
    /></span>
    @if (icon() && iconPosition() === 'end') {
      <naif-icon [name]="icon()!" />
    }
    @if (loading() !== false) {
      <span
        class="naif-button__loading"
        [class.naif-button__loading--indeterminate]="loading() === true"
        [style.height.%]="loadingPercent()"
        aria-hidden="true"
      ></span>
    }`,
  host: {
    class: 'naif-button',
    '[class.naif-button--primary]': "variant() === 'primary'",
    '[class.naif-button--critical]': "variant() === 'critical'",
    '[class.naif-button--flat]': "variant() === 'flat'",
    '[class.naif-button--link]': "variant() === 'link'",
    '[class.naif-button--sm]': "size() === 'sm'",
    '[class.naif-button--lg]': "size() === 'lg'",
    '[class.naif-button--mini]': "size() === 'mini'",
    '[class.naif-button--icon]': 'iconOnly()',
    '[class.naif-button--off]': 'disabled()',
    '[class.naif-button--block]': 'block()',
    // UIStruct's classes, as hooks for UIStruct applications (K-69): no
    // Naif style reads them.
    '[class.naif-btn--primary]': "variant() === 'primary'",
    '[class.naif-btn--flat]': "variant() === 'flat'",
    '[class.naif-btn--link]': "variant() === 'link'",
    '[attr.disabled]': 'nativeDisabled() ? "" : null',
    '[attr.aria-disabled]': 'ariaDisabled() ? "true" : null',
    '[attr.aria-busy]': 'loading() !== false ? "true" : null',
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
        --naif-icon-size: var(--nf-icon-m);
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

      .naif-button--sm {
        height: var(--nf-control-s);
        padding: 0 10px;
        font: var(--nf-type-meta);
        font-weight: 500;
      }
      .naif-button--lg {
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
      .naif-button--icon.naif-button--sm {
        width: var(--nf-control-s);
      }
      .naif-button--icon.naif-button--lg {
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

      /* critical: the critical word on the plate; as the hand comes near,
         the critical tone soaks in; pressed, it deepens one step — a tone, as
         every press is, never a flood of red (K-7, 2 Dec 2026) */
      .naif-button--critical {
        color: var(--nf-status-critical);
        --naif-button-wash: var(--nf-fill-critical-quiet);
        --naif-button-press: var(--nf-fill-critical-pressed);
      }
      .naif-button--critical:not(.naif-button--off):is(:active, [data-naif-state~='active']) {
        color: var(--nf-status-critical-pressed);
      }

      /* flat: a word in the accent with no plate; the plate soaks in */
      .naif-button--flat {
        background: transparent;
        color: var(--nf-accent);
        --naif-button-wash: var(--nf-fill-plate);
        --naif-button-press: var(--nf-fill-plate-hover);
      }
      .naif-button--flat:not(.naif-button--icon) {
        padding: 0 6px;
      }
      .naif-button--flat:not(.naif-button--off):is(:active, [data-naif-state~='active']) {
        color: var(--nf-accent-hover);
      }
      /* An icon alone is a toolbar's quiet ink, not the accent: a row of
         icons in blue would outshout the page. The plate and the darker
         ink come with the pointer. */
      .naif-button--flat.naif-button--icon {
        color: var(--nf-text-secondary);
      }
      .naif-button--flat.naif-button--icon:not(.naif-button--off):is(
          :hover,
          :active,
          [data-naif-state~='hover'],
          [data-naif-state~='active']
        ) {
        color: var(--nf-text-primary);
      }

      /* mini: the tag's measure, a chip for a toolbar's corner — below the
         fields' scale on purpose, the one size that does not line up with
         them. */
      .naif-button.naif-button--mini {
        gap: var(--nf-space-4);
        height: auto;
        padding: var(--nf-space-2) var(--nf-space-8);
        font: var(--nf-type-small);
        font-weight: 500;
        --naif-icon-size: var(--nf-icon-s);
      }
      .naif-button.naif-button--mini.naif-button--icon {
        width: auto;
        padding: var(--nf-space-4);
      }

      /* link: an action inside running text — the accent word and nothing
         else; it takes the text's own size. No plate soaks in: the pointer
         darkens the word, as on every Naif link (no underline, K-7); focus
         is the halo round it. */
      .naif-button.naif-button--link {
        display: inline;
        height: auto;
        padding: 0;
        background: transparent;
        color: var(--nf-accent);
        font: inherit;
        letter-spacing: inherit;
        white-space: normal;
        text-align: start;
        vertical-align: baseline;
        overflow: visible;
      }
      .naif-button--link::before {
        display: none;
      }
      .naif-button--link:not(.naif-button--off):is(
          :hover,
          :active,
          [data-naif-state~='hover'],
          [data-naif-state~='active']
        ) {
        color: var(--nf-accent-hover);
      }

      /* unavailable: a quiet plate and the disabled ink — still on screen,
         still saying what it is (spec §9); nothing soaks in */
      .naif-button--off {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-button.naif-button--flat.naif-button--off,
      .naif-button.naif-button--link.naif-button--off {
        background: transparent;
        color: var(--nf-text-disabled);
      }

      /* loading: water in a glass, seen from the side (K-84). The hover's
         tone rises from the plate's foot, its surface a 2 px line in the
         pressed tone; it stands at its share when the share is known, and
         when not it is poured at the loading line's pace to the brim, full
         a moment, gone, and poured again. The words stay where they are;
         no hover over it. */
      .naif-button[aria-busy='true'] {
        cursor: progress;
      }
      .naif-button[aria-busy='true']::before {
        display: none;
      }
      .naif-button__loading {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
        z-index: -1;
        background: var(--naif-button-wash);
        box-shadow: inset 0 2px 0 var(--naif-button-press);
        pointer-events: none;
      }
      .naif-button__loading--indeterminate {
        top: 0;
        animation: naif-button-fill var(--nf-motion-loading) infinite;
      }
      @keyframes naif-button-fill {
        0% {
          transform: translateY(100%);
          opacity: 1;
        }
        75% {
          transform: translateY(0);
          opacity: 1;
        }
        85% {
          transform: translateY(0);
          opacity: 1;
        }
        100% {
          transform: translateY(0);
          opacity: 0;
        }
      }
      /* Without motion the glass stands full and still: the brim's line
         tells it from a hover. */
      @media (prefers-reduced-motion: reduce) {
        .naif-button__loading--indeterminate {
          animation: none;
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
         system button. An unavailable or loading button takes no wash; the
         unavailable one is in the system's grey, as native disabled is. */
      @media (forced-colors: active) {
        .naif-button {
          border: 1px solid ButtonText;
        }
        .naif-button--off {
          border-color: GrayText;
          color: GrayText;
        }
        .naif-button--flat {
          border-color: transparent;
        }
        /* The link stays a word in the line: no edge; the pointer
           underlines it, as a link under forced colours. */
        .naif-button.naif-button--link {
          border: 0;
          color: LinkText;
        }
        .naif-button.naif-button--link.naif-button--off {
          color: GrayText;
        }
        .naif-button--link:not(.naif-button--off):is(:hover, [data-naif-state~='hover']) {
          text-decoration: underline;
        }
        .naif-button::before {
          forced-color-adjust: none;
          background: Highlight;
          transition: none;
        }
        /* The water's surface alone, in the highlight: the words over it
           keep the button's ink and stay legible. */
        .naif-button__loading {
          forced-color-adjust: none;
          background: transparent;
          box-shadow: inset 0 2px 0 Highlight;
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

  /** `neutral` is the default; at most one primary on a screen. */
  readonly variant = input<NaifButtonVariant>('neutral');
  /** `md` is the default; `sm` and `lg` line up with the fields, `mini` is a chip. */
  readonly size = input<NaifButtonSize>('md');
  /**
   * UIStruct's filled neutral. Every Naif plate is solid already, so it adds
   * no fill (K-7); accepted, and drawn as the variant is.
   */
  readonly solid = input(false, { transform: booleanAttribute });
  /** A Naif icon name drawn at 14px beside the label. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  readonly iconPosition = input<'start' | 'end'>('start');
  /**
   * Square, icon only. With `icon`, the words written in it stay its name for
   * a screen reader; with none, give it an `aria-label`. Without `icon`, what
   * is written in it is its icon (UIStruct's `<naif-icon>` inside), drawn as
   * it is (K-70).
   */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** The words are heard, not seen: the button draws its own icon. */
  protected readonly wordsHidden = computed(() => this.iconOnly() && !!this.icon());
  /** `true` runs the indeterminate line; a number 0–100 is the progress itself. */
  readonly loading = input<boolean | number>(false);
  /**
   * Unavailable. Alone it is the native attribute; with a `disabledReason`
   * the button stays focusable and says why.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why the action cannot be taken ("Requires Compute Operator role"), said
   * while `disabled`: the button keeps its tab stop, says no through
   * `aria-disabled`, and the reason appears in the Naif tooltip on hover and
   * on focus, in `aria-describedby` too. Without `disabled` it says nothing.
   */
  readonly disabledReason = input('');
  /**
   * Where the reason is wished to appear. Naif's tooltip places itself —
   * above, or below at the top of the screen — so this is accepted and not
   * yet taken.
   */
  readonly disabledReasonPosition = input<NaifButtonReasonPosition>('top');
  /** The button's `type`; `button` unless it submits a form. */
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  /** The holder's whole width: a narrow form's one button. */
  readonly block = input(false, { transform: booleanAttribute });

  /** The reason, while there is one to give. */
  private readonly reason = computed(() => (this.disabled() ? this.disabledReason() : ''));
  protected readonly nativeDisabled = computed(
    () => this.isButton && this.disabled() && !this.reason(),
  );
  protected readonly ariaDisabled = computed(
    () => this.disabled() && (!!this.reason() || !this.isButton),
  );
  protected readonly loadingPercent = computed(() => {
    const loading = this.loading();
    return typeof loading === 'number' ? Math.max(0, Math.min(100, loading)) : null;
  });

  constructor() {
    // A click on a button that says it cannot act does nothing: captured at
    // the button itself, before any (click) the page bound, so the page never
    // has to check.
    // A middle click too: a link that cannot act does not open in a new tab (§6).
    const stop = (event: Event) => {
      if (this.ariaDisabled() || this.loading() !== false) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.host.addEventListener('click', stop, true);
    this.host.addEventListener('auxclick', stop, true);
    // Why it cannot act is said in the tooltip, after any words of its own
    // (`naifTooltip` on the same button).
    const tip = inject(NaifTooltips).attach(this.host, () => this.reason(), 1);
    effect(() => {
      this.reason();
      untracked(() => tip.update());
    });
    inject(DestroyRef).onDestroy(() => tip.detach());

    // An icon-only button with no words and no label has no name: say so
    // rather than ship a silent button (UIStruct silent-misuse). A named
    // icon inside it — `<naif-icon ariaLabel="…">` — names it (K-69).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        const el = this.host;
        const named = [
          ...el.querySelectorAll('[aria-label]:not([aria-label=""]), [aria-labelledby], img[alt]'),
        ].some(
          (child) => !child.closest('[aria-hidden="true"]') && child.getAttribute('alt') !== '',
        );
        if (
          this.iconOnly() &&
          !el.textContent?.trim() &&
          !el.getAttribute('aria-label') &&
          !el.getAttribute('aria-labelledby') &&
          !named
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
