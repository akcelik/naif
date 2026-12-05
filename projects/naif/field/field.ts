import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  signal,
  type InputSignal,
  type Signal,
} from '@angular/core';
import { ɵnaifWarn as naifWarn } from '@akcelik/naif/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading';
import { NaifStatus } from '@akcelik/naif/status';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifValidationState, ɵnaifValidationMark } from '@akcelik/naif/validation';

/** `null` and `undefined` read as "none", so `[error]="errors?.message"` just works. */
const text = (value: string | null | undefined): string => value ?? '';

/** The native element a field wires: its label is for it, a press on the plate focuses it. */
export type NaifFieldElement =
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement;

const NEVER_OFF: Signal<boolean> = signal(false).asReadonly();

/**
 * What a field holds: the native control a `naif-input` or `naif-select`
 * sits on, or the trigger button of a `naif-combobox`. The field finds it
 * through this token, gives it an id, and wires its `aria-describedby` and
 * `aria-invalid`. A native control stays the native element — Angular forms
 * bind to it directly, with no value accessor between.
 *
 * Where the host is the native control (`naif-input`, `naif-select`) the
 * wiring is bound on the host. A component whose host only holds the control
 * names it as `element`, sets `wiresHost` to false and binds `id`,
 * `describedBy()` and `aria-invalid` on that element itself; the host then
 * keeps none of them (an id written on the host moves to the element).
 */
@Directive({
  host: {
    '[attr.id]': 'wiresHost ? id() || null : null',
    '[attr.aria-describedby]': 'wiresHost ? describedBy() : null',
    '[attr.aria-invalid]': 'wiresHost && field?.invalid() ? "true" : null',
    '[attr.aria-required]': 'wiresHost && field?.required() ? "true" : null',
  },
})
export abstract class NaifFieldControl {
  protected readonly field = inject(NaifField, { optional: true });
  /**
   * The control's own element: the native control, or the component that holds one.
   * @internal
   */
  readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /**
   * The native element the field wires: the host itself, unless the control names another.
   * @internal
   */
  get element(): NaifFieldElement {
    return this.host as NaifFieldElement;
  }
  /** False where the control binds the wiring on its `element` itself. */
  protected readonly wiresHost: boolean = true;
  /**
   * True where the control draws its own plates — a code's cells, a file's
   * zone, a range's track: the field then draws none round it, and keeps
   * its label, hint and error.
   * @internal
   */
  readonly ownsPlate: boolean = false;
  /**
   * Whether the control is off, where the control knows it. The plate then
   * says so (`aria-disabled`), so its unit and words are read as part of an
   * inactive control, as a disabled input's own text is.
   * @internal
   */
  readonly inactive: Signal<boolean> = NEVER_OFF;
  /** @internal */
  abstract readonly kind: 'input' | 'textarea' | 'select' | 'combobox';
  /**
   * The control's own id, written or bound (`id`, `[id]`). The field's
   * label points at it, so it is an input, never read once and overwritten
   * (UIStruct password-caps-lock: a field wrote over the page's own wiring).
   */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
  readonly ownId = input<string | null | undefined>(undefined, { alias: 'id' });
  /**
   * Descriptions of the control's own, written or bound (`aria-describedby`,
   * `[aria-describedby]` — not `[attr.aria-describedby]`, which the field's
   * wiring would write over); said before the field's hint and error.
   */
  /* eslint-disable @angular-eslint/no-input-rename -- the native attribute's own name */
  readonly ownDescribedBy = input<string | null | undefined>(undefined, {
    alias: 'aria-describedby',
  });
  /* eslint-enable @angular-eslint/no-input-rename */
  /** The control's own id when it has one, else the one its field gives it. */
  readonly id = computed(() => this.ownId() || this.field?.controlId || '');
  protected readonly describedBy = computed(
    () =>
      [this.ownDescribedBy(), ...(this.field?.describedBy() ?? [])].filter(Boolean).join(' ') ||
      null,
  );

  /**
   * A control that names itself (a knob's label, a rating's `ariaLabel`)
   * may stand outside a field; asked once its inputs are read.
   * @internal
   */
  protected standsAlone(): boolean {
    return false;
  }

  constructor() {
    if (typeof ngDevMode !== 'undefined' && ngDevMode && !this.field)
      afterNextRender(() => {
        if (!this.standsAlone())
          naifWarn(
            'naif-field',
            'A naif-input, naif-select or naif-combobox outside <naif-field> has no plate ' +
              'and no label. Put it in a <naif-field label="…">.',
          );
      });
  }
}

/**
 * A text field, a search, a select — the plate and the words around it
 * (spec §8, as revised in docs/naif/naif-kararlar.md, K-8). Felt, not
 * outlined: the control sits on a plate one tone off the surface, with no
 * edge and no line. The label is a real `<label for>` above; the hint and
 * the error sit below.
 *
 *   <naif-field label="Name" hint="Letters, digits and dots.">
 *     <input naif-input [formControl]="name" />
 *   </naif-field>
 *   <naif-field label="Size" unit="GB" [error]="sizeError()">
 *     <input naif-input inputmode="decimal" [(ngModel)]="size" />
 *   </naif-field>
 *   <naif-field label="Filter" labelHidden>
 *     <input naif-input type="search" placeholder="Filter by name" />
 *   </naif-field>
 *   <naif-field label="On owner failure">
 *     <select naif-select> <option>Least-loaded node</option> </select>
 *   </naif-field>
 *
 * The plate is the field's box, not the input's: hover deepens its tone,
 * focus (mouse or keyboard) turns it the accent's tint, an error the
 * critical one. Disabled is the native attribute on the control.
 *
 * `data-naif-state="hover|focus"` on the field shows a state without the
 * pointer or the keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'naif-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifLoadingLine, NaifStatus],
  template: `<!-- prettier-ignore -->
    <label
      class="naif-field__label"
      [class.naif-field__label--hidden]="labelHidden()"
      [attr.for]="control()?.id() || controlId"
    >{{ label() }}@if (required()) {<span class="naif-field__required" aria-hidden="true">*</span>}</label>
    <div
      class="naif-field__plate"
      [attr.aria-disabled]="control()?.inactive() ? 'true' : null"
      (mousedown)="focusControl($event)"
    >
      @if (shownIcon(); as name) {
        <naif-icon class="naif-field__icon" [name]="name" [size]="14" />
      }
      <ng-content />
      @if (unit()) {
        <span class="naif-field__unit" [id]="unitId">{{ unit() }}</span>
      }
      @if (kind() === 'select') {
        <naif-icon class="naif-field__chevron" name="chev-d" [size]="12" />
      }
      @if (stateStatus() === 'checking') {
        <naif-loading-line
          class="naif-field__checking"
          active
          [delayed]="false"
          [label]="words.loading"
          aria-hidden="true"
        />
      }
    </div>
    @if (stateMessage(); as message) {
      <div
        class="naif-field__hint naif-field__state naif-field__state--{{ stateStatus() }}"
        aria-live="polite"
        [attr.role]="stateStatus() === 'error' ? 'alert' : null"
        [id]="hintId"
      >
        @if (stateMark(); as mark) {
          <naif-status [state]="mark">{{ message }}</naif-status>
        } @else {
          {{ message }}
        }
      </div>
    } @else if (hint()) {
      <div class="naif-field__hint" [id]="hintId">{{ hint() }}</div>
    }
    @if (error()) {
      <div class="naif-field__error" role="alert" [id]="errorId">{{ error() }}</div>
    }`,
  host: {
    class: 'naif-field',
    '[attr.data-naif-size]': 'size()',
    '[class.naif-field--error]': 'invalid()',
    '[class.naif-field--checking]': "stateStatus() === 'checking'",
    '[class.naif-field--select]': "kind() === 'select'",
    '[class.naif-field--multiline]': "kind() === 'textarea'",
    '[class.naif-field--bare]': '!!control()?.ownsPlate',
  },
  styles: [
    `
      /* Felt, not outlined (decision K-8). The plate is one tone off the
         surface, with no edge; its tone carries the state: a deeper tone
         under the pointer, the accent's tint where the hand is (focus, by
         mouse or keyboard alike), the critical tint on an error. The words
         on it never move. Unit, icon, chevron and placeholder share one
         quiet ink, a step darker on the deeper tones so they hold 4.5:1. */
      .naif-field {
        display: block;
        min-width: 0;
      }
      .naif-field__label {
        display: block;
        margin-bottom: 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      /* Required: a mark after the label, in its own ink — colour is a
         state (K-51), the asterisk is not one. For the eye; the control
         says it to a screen reader (aria-required). */
      .naif-field__required {
        margin-inline-start: 3px;
      }
      .naif-field__label--hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-field__plate {
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        height: var(--naif-field-h, var(--nf-control-m));
        padding: 0 10px;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        transition: background-color var(--nf-motion-hover);
        --naif-field-quiet: var(--nf-text-tertiary);
      }
      .naif-field[data-naif-size='s'] {
        --naif-field-h: var(--nf-control-s);
      }
      .naif-field[data-naif-size='l'] {
        --naif-field-h: var(--nf-control-l);
      }
      .naif-field__plate:is(:hover, [data-naif-state~='hover'] > *) {
        background: var(--nf-fill-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-field--error > .naif-field__plate {
        background: var(--nf-fill-critical-quiet);
        --naif-field-quiet: var(--nf-text-tertiary);
      }
      .naif-field__plate:is(:focus-within, [data-naif-state~='focus'] > *) {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      /* The control is the plate's child, or the native element of a
         component that is (a combobox's trigger) — never an option deeper
         in a panel, which may be aria-disabled while the control is not. */
      .naif-field__plate:has(
        > :disabled,
        > [aria-disabled='true'],
        > * > :disabled,
        > * > [aria-disabled='true']
      ) {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        --naif-field-quiet: var(--nf-text-disabled);
      }
      /* A control with plates of its own: the field draws no plate round
         it and leaves its tones to the control. */
      .naif-field--bare > .naif-field__plate,
      .naif-field--bare > .naif-field__plate:is(:hover, :focus-within, [data-naif-state] > *) {
        height: auto;
        padding: 0;
        background: none;
      }
      .naif-field--multiline > .naif-field__plate {
        height: auto;
        min-height: var(--naif-field-h, var(--nf-control-m));
      }

      /* The control: transparent and edgeless — the plate is the box. */
      .naif-input,
      .naif-select {
        flex: 1;
        align-self: stretch;
        width: 100%;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        appearance: none;
      }
      /* A text field's focus is the plate's tone (K-8), never the halo
         base.css gives every :focus-visible: the control fills the plate,
         and a halo would draw two bands inside it. */
      .naif-input:focus,
      .naif-select:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-input::placeholder {
        color: var(--naif-field-quiet);
        opacity: 1;
      }
      .naif-input:disabled,
      .naif-select:disabled {
        opacity: 1;
        -webkit-text-fill-color: currentColor;
      }
      .naif-input::-webkit-search-decoration,
      .naif-input::-webkit-search-cancel-button {
        appearance: none;
      }
      textarea.naif-input {
        padding: 6px 0;
        resize: vertical;
      }
      /* The select spans the whole plate, so all of it opens the list; the
         chevron is drawn over it and lets the pointer through. */
      .naif-select {
        margin: 0 -10px;
        padding-block: 0;
        padding-inline: 10px 30px;
      }
      .naif-select option {
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      .naif-field__icon,
      .naif-field__unit {
        flex: none;
        color: var(--naif-field-quiet);
      }
      .naif-field__unit {
        font: var(--nf-type-meta);
        white-space: nowrap;
      }
      .naif-field__chevron {
        position: absolute;
        top: 0;
        inset-inline-end: 10px;
        bottom: 0;
        margin: auto 0;
        color: var(--naif-field-quiet);
        pointer-events: none;
      }

      .naif-field__hint,
      .naif-field__error {
        font: var(--nf-type-small);
      }
      .naif-field__plate + .naif-field__hint,
      .naif-field__plate + .naif-field__error {
        margin-top: 6px;
      }
      .naif-field__hint {
        color: var(--nf-text-tertiary);
      }
      /* A check's verdict where the hint is (K-51): a status — mark and
         words — wrapping as a hint does; under way, quiet words and the
         2 px loading line along the plate's foot. */
      .naif-field__state .naif-status {
        white-space: normal;
      }
      .naif-field__state--ok,
      .naif-field__state--accent,
      .naif-field__state--info {
        color: var(--nf-text-secondary);
      }
      .naif-field__checking.naif-loading-line {
        position: absolute;
        inset-inline: 0;
        bottom: 0;
      }
      .naif-field__error {
        color: var(--nf-status-critical);
      }

      /* Forced colours paint every plate the canvas: there, and only there,
         the field keeps an edge, and focus takes the highlight. */
      @media (forced-colors: active) {
        .naif-field__plate {
          border: 1px solid CanvasText;
        }
        .naif-field__plate:is(:focus-within, [data-naif-state~='focus'] > *) {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
        .naif-field--bare > .naif-field__plate,
        .naif-field--bare > .naif-field__plate:is(:focus-within, [data-naif-state] > *) {
          border: 0;
          outline: 0;
        }
        .naif-field__plate:has(
          > :disabled,
          > [aria-disabled='true'],
          > * > :disabled,
          > * > [aria-disabled='true']
        ) {
          border-color: GrayText;
        }
      }
    `,
  ],
})
export class NaifField {
  private static next = 0;
  private readonly uid = `naif-field-${NaifField.next++}`;
  /**
   * The id a control without one of its own is given.
   * @internal
   */
  readonly controlId = `${this.uid}-control`;
  protected readonly unitId = `${this.uid}-unit`;
  protected readonly hintId = `${this.uid}-hint`;
  protected readonly errorId = `${this.uid}-error`;

  /** What the field is. Always there for assistive technology, even when hidden. */
  readonly label = input.required<string>();
  /** Keep the label for assistive technology only (a search in a toolbar). */
  readonly labelHidden = input(false, { transform: booleanAttribute });
  /** A line of help below the plate. */
  readonly hint = input('', { transform: text });
  /** What is wrong, below the plate: tints the plate and sets `aria-invalid`. */
  readonly error = input('', { transform: text });
  /** The unit after the value, inside the plate ("GB", "%"). */
  readonly unit = input('');
  /** A Naif icon before the value, at 14px. A search gets `search` unless told otherwise. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /**
   * The plate's height, the buttons' three (spec §6 `control-s / m / l`,
   * review R-43): `s` 28 px beside a small button in a toolbar, `m` 32 px,
   * `l` 40 px where the pointer is a finger (§15). The words keep their size.
   */
  readonly size = input<'s' | 'm' | 'l'>('m');
  /**
   * Required (UIStruct `strct-field`, K-51): a mark after the label, for the
   * eye. A native control is told too (`aria-required`); give a component
   * its own `required` where it has one.
   */
  readonly required = input(false, { transform: booleanAttribute });
  /**
   * A check and what it found (UIStruct `validationState`, K-51): while it
   * runs, the 2 px loading line along the plate's foot; then its words in
   * the hint's place, with the verdict's mark. `error` tints the plate as an
   * error does; an `error` input of the field's own wins over it.
   */
  readonly validationState = input<NaifValidationState | null>(null);
  protected readonly words = inject(NAIF_TEXT);

  /** The check's status; `idle` with no state or while the field has an error of its own. */
  protected readonly stateStatus = computed(() =>
    this.error() ? 'idle' : (this.validationState()?.status ?? 'idle'),
  );
  protected readonly stateMessage = computed(() =>
    this.stateStatus() === 'idle' ? '' : (this.validationState()?.message ?? ''),
  );
  protected readonly stateMark = computed(() => ɵnaifValidationMark(this.stateStatus()));
  /**
   * What is wrong is said: an error, or a check that found one.
   * @internal
   */
  readonly invalid = computed(() => !!this.error() || this.stateStatus() === 'error');

  protected readonly control = contentChild(NaifFieldControl);
  protected readonly kind = computed(() => this.control()?.kind ?? 'input');
  protected readonly shownIcon = computed(() => {
    const control = this.control();
    const search =
      control?.kind === 'input' && (control.element as HTMLInputElement).type === 'search';
    return this.icon() || (search ? 'search' : undefined);
  });
  /**
   * The ids the control is described by: unit, hint, error — those shown.
   * @internal
   */
  readonly describedBy = computed(() =>
    [
      this.unit() ? this.unitId : '',
      this.hint() || this.stateMessage() ? this.hintId : '',
      this.error() ? this.errorId : '',
    ].filter(Boolean),
  );

  constructor() {
    // A plain <input>, or <select naif-input>, looks right and wires
    // nothing: the label is for an id no control has (review R-44).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        if (this.control()) return;
        naifWarn(
          'naif-field',
          `The field "${this.label()}" holds no Naif control, so its label names nothing. ` +
            'Write input naif-input, textarea naif-input, select naif-select or naif-combobox ' +
            'inside it.',
          `unwired\u0000${this.label()}`,
        );
      });
  }

  /** A press on the plate around the control — its padding, icon or unit — focuses it. */
  protected focusControl(event: MouseEvent): void {
    const control = this.control();
    const element = control?.element;
    if (!control || !element || element.disabled || control.host.contains(event.target as Node))
      return;
    event.preventDefault();
    element.focus();
  }
}

/**
 * A text input or textarea on a field's plate:
 *
 *   <input naif-input />   <input naif-input type="search" />   <textarea naif-input></textarea>
 *
 * In a search, `Esc` clears the value and dispatches `input`, so a form sees
 * it; with nothing to clear, `Esc` goes on to whatever listens above.
 */
@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector -- the attribute is the component's name, as button[naif-button] (K-2)
  selector: 'input[naif-input], textarea[naif-input]',
  host: {
    class: 'naif-input',
    '(keydown.escape)': 'clearSearch($event)',
  },
  providers: [{ provide: NaifFieldControl, useExisting: forwardRef(() => NaifInput) }],
})
export class NaifInput extends NaifFieldControl {
  // Written out: an inferred type is widened to string in the emitted
  // declarations, which a strict consumer then rejects (a fresh app found it).
  /** @internal */
  readonly kind: 'input' | 'textarea' = this.element.tagName === 'TEXTAREA' ? 'textarea' : 'input';

  protected clearSearch(event: Event): void {
    const input = this.element as HTMLInputElement;
    if (input.type !== 'search' || !input.value || input.readOnly || input.disabled) return;
    event.preventDefault();
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/**
 * A native select on a field's plate, the field's size; the field draws the
 * 12px chevron. The list itself is the platform's; for Naif's own panel
 * (spec §17) use `naif-combobox`.
 *
 *   <select naif-select [formControl]="policy"> <option>…</option> </select>
 */
@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector -- the attribute is the component's name, as button[naif-button] (K-2)
  selector: 'select[naif-select]',
  host: { class: 'naif-select' },
  providers: [{ provide: NaifFieldControl, useExisting: forwardRef(() => NaifSelect) }],
})
export class NaifSelect extends NaifFieldControl {
  /** @internal */
  readonly kind = 'select' as const;
}
