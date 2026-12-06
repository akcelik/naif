import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { type NaifControlSize } from '@akcelik/naif/core';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';

/**
 * UIStruct's twelve swatches. They are data — the colours a user may give a
 * tag, a series, a rack — not the library's own colours, which come only
 * from its tokens.
 */
export const NAIF_COLOR_SWATCHES: readonly string[] = [
  '#7b9ec8',
  '#5a7ea3',
  '#7da87e',
  '#5e8a60',
  '#bfae6a',
  '#9a8a3e',
  '#b87872',
  '#a0635c',
  '#96724e',
  '#c49a6c',
  '#8d7bc8',
  '#5a5a64',
];

const HEX = /^#([0-9a-f]{6})$/i;

let nextPicker = 0;

/**
 * A colour from swatches, or written as hex (UIStruct `strct-color-picker`,
 * decision K-56). The value is a `#rrggbb` string; empty for none.
 *
 *   <naif-field label="Rack colour">
 *     <naif-color-picker [formControl]="colour" />
 *   </naif-field>
 *
 * The trigger is the field's control: the chosen colour's square and its
 * hex, on the field's plate. It opens a layer (a sheet with its mat) with
 * the swatches and a hex field; a swatch chooses and closes, a hex that is
 * whole chooses as it is typed. Esc and a press outside close it; the focus
 * goes back to the trigger.
 *
 * The swatches show the user's colours as they are: inline values, data
 * and not the library's chrome. Each is framed by a line so a colour close
 * to the sheet still has an edge; the chosen one carries a 2 px accent
 * ring, `aria-pressed` and its hex as its name.
 *
 * `disabled` with a `disabledReason` keeps the trigger focusable and
 * `aria-disabled`, says why in the Naif tooltip and does not open; `disabled`
 * alone, and a form's, use the native attribute (review R-37). A reason without
 * `disabled` says nothing (K-64).
 */
@Component({
  selector: 'naif-color-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifColorPicker) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifColorPicker), multi: true },
  ],
  template: `<button
      #trigger
      type="button"
      class="naif-color-picker__trigger"
      aria-haspopup="dialog"
      [attr.id]="id() || null"
      [attr.aria-describedby]="triggerDescribedBy()"
      [attr.aria-disabled]="reason() ? 'true' : null"
      [attr.aria-invalid]="field?.error() ? 'true' : null"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      [disabled]="nativeOff()"
      (click)="toggle()"
    >
      <span
        class="naif-color-picker__swatch"
        [class.naif-color-picker__swatch--none]="!value()"
        [style.background-color]="value() || null"
        aria-hidden="true"
      ></span>
      <span
        class="naif-color-picker__value"
        [class.naif-color-picker__value--placeholder]="!value()"
        dir="ltr"
        >{{ value() || placeholder() || words.pickColor }}</span
      >
      <naif-icon class="naif-color-picker__chevron" name="chev-d" [size]="12" />
    </button>
    <div
      #panel
      class="naif-layer naif-color-picker__panel"
      role="dialog"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
      [id]="panelId"
      [attr.aria-label]="field?.label() || words.colors"
      (keydown.escape)="onEscape($event)"
    >
      <div class="naif-color-picker__grid">
        @for (color of swatches(); track color) {
          <button
            #chip
            type="button"
            class="naif-color-picker__chip"
            [class.naif-color-picker__chip--on]="eq(color)"
            [style.background-color]="color"
            [attr.aria-label]="color"
            [attr.aria-pressed]="eq(color)"
            (click)="pick(color)"
          ></button>
        }
      </div>
      <input
        class="naif-color-picker__hex"
        dir="ltr"
        spellcheck="false"
        autocomplete="off"
        placeholder="#000000"
        [attr.aria-label]="words.hexColor"
        [attr.aria-invalid]="badHex() ? 'true' : null"
        [value]="draft()"
        (input)="onHex($event)"
      />
    </div>`,
  host: {
    class: 'naif-color-picker',
    '[class.naif-color-picker--open]': 'expanded()',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      /* The trigger is the field's control: edgeless, the whole plate. */
      .naif-color-picker {
        position: relative;
        display: flex;
        flex: 1;
        align-self: stretch;
        min-width: 0;
        margin: 0 -10px;
      }
      .naif-color-picker__trigger {
        display: flex;
        flex: 1;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      /* Focus is the field plate's tone (K-8), not the halo. */
      .naif-color-picker__trigger:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-color-picker__trigger:is(:disabled, [aria-disabled='true']) {
        cursor: default;
      }
      /* The chosen colour: a square framed by a line, so a pale one still has an edge. */
      .naif-color-picker__swatch {
        flex: none;
        box-sizing: border-box;
        width: 16px;
        height: 16px;
        border: 1px solid var(--nf-line-frame);
      }
      .naif-color-picker__swatch--none {
        border-style: dashed;
        border-color: var(--nf-line-dashed);
      }
      .naif-color-picker__value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        text-align: start;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-color-picker__value--placeholder {
        font: inherit;
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      .naif-color-picker__chevron {
        flex: none;
        color: var(--naif-field-quiet, var(--nf-text-tertiary));
      }
      .naif-field > .naif-field__plate:has(> .naif-color-picker--open),
      .naif-field[data-naif-state~='open'] > .naif-field__plate {
        background: var(--nf-fill-accent-plate-hover);
        --naif-field-quiet: var(--nf-text-secondary);
      }
      .naif-color-picker--open .naif-color-picker__chevron,
      [data-naif-state~='open'] .naif-color-picker__chevron {
        transform: rotate(180deg);
      }

      /* The panel: six swatches a row, the hex field under them. */
      .naif-color-picker__panel {
        box-sizing: border-box;
        width: 216px;
        padding: 12px;
      }
      .naif-color-picker__panel.naif-layer--inline {
        position: absolute;
        top: calc(100% + var(--nf-overlay-offset));
        inset-inline-start: 0;
      }
      .naif-color-picker__grid {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }
      .naif-color-picker__chip {
        position: relative;
        aspect-ratio: 1;
        margin: 0;
        padding: 0;
        border: 1px solid var(--nf-line-frame);
        border-radius: 0;
        cursor: pointer;
      }
      .naif-color-picker__chip:hover {
        border-color: var(--nf-line-frame-hover);
      }
      /* Chosen: a 2 px accent ring outside a gap of the sheet. */
      .naif-color-picker__chip--on::after {
        content: '';
        position: absolute;
        inset: -5px;
        box-shadow: inset 0 0 0 2px var(--nf-accent);
        pointer-events: none;
      }
      /* The hex: a small field plate. */
      .naif-color-picker__hex {
        box-sizing: border-box;
        width: 100%;
        height: var(--nf-control-s);
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-primary);
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        text-transform: lowercase;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-color-picker__hex::placeholder {
        color: var(--nf-text-tertiary);
        opacity: 1;
      }
      .naif-color-picker__hex:hover {
        background: var(--nf-fill-plate-hover);
      }
      .naif-color-picker__hex[aria-invalid='true'] {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-color-picker__hex:focus {
        outline: none;
        box-shadow: none;
        background: var(--nf-fill-accent-plate-hover);
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-color-picker__hex {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .naif-color-picker__swatch,
        .naif-color-picker__chip {
          forced-color-adjust: none;
          border-color: CanvasText;
        }
        .naif-color-picker__chip--on::after {
          box-shadow: none;
          border: 1px solid Highlight;
        }
        .naif-color-picker__hex {
          border: 1px solid CanvasText;
        }
      }
    `,
  ],
})
export class NaifColorPicker extends NaifFieldControl implements ControlValueAccessor {
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly chips = viewChildren<ElementRef<HTMLButtonElement>>('chip');
  /** @internal */
  readonly panelId = `naif-color-picker-${nextPicker++}`;

  /** @internal */
  readonly kind = 'combobox' as const;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /**
   * The plate's height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px).
   * Left unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /** The colours offered, as `#rrggbb`. */
  readonly swatches = input<readonly string[]>(NAIF_COLOR_SWATCHES);
  /** The trigger's words while no colour is chosen; empty: the words' ("Pick a color"). */
  readonly placeholder = input('');
  /** Unavailable: the trigger is natively disabled. Forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Why it is unavailable ("Requires Facilities Admin role"), said while
   * `disabled`: the trigger stays focusable and `aria-disabled`, the Naif
   * tooltip says why, it does not open (review R-37). A reason alone never
   * disables (K-64).
   */
  readonly disabledReason = input('');
  /** Draw the panel open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });

  /** The colour, `#rrggbb`; empty for none. */
  readonly value = signal('');
  /** What the hex field holds, perhaps not yet a colour. */
  protected readonly draft = signal('');
  private readonly opened = signal(false);
  /** The panel is open. */
  readonly open = this.opened.asReadonly();
  private readonly formsDisabled = signal(false);
  /** The panel is showing: open, or drawn inline. */
  protected readonly expanded = computed(() => this.inline() || this.opened());
  protected readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  /** The reason, while it is unavailable: a reason alone never disables (K-64). */
  protected readonly reason = computed(() => (this.isDisabled() ? this.disabledReason() : ''));
  /** Plain `disabled`, or a form's: the native attribute. A reason keeps the focus. */
  protected readonly nativeOff = computed(() => this.isDisabled() && !this.reason());
  /** The reason is said in the Naif tooltip of the trigger. */
  private readonly tipId = injectNaifTooltip(
    () => this.trigger().nativeElement,
    () => this.reason(),
    1,
  );
  protected readonly triggerDescribedBy = computed(
    () => [this.describedBy(), this.reason() ? this.tipId : ''].filter(Boolean).join(' ') || null,
  );
  /** A hex typed whole but not a colour. */
  protected readonly badHex = computed(() => {
    const d = this.draft().trim();
    return d.length >= 7 && !HEX.test(d);
  });

  private layer: NaifLayer | null = null;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /**
   * The trigger: the field's label is for it and its plate focuses it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.trigger().nativeElement;
  }

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  protected eq(color: string): boolean {
    return color.toLowerCase() === this.value().toLowerCase();
  }

  /** Open the panel, or close it. */
  toggle(): void {
    if (this.inline()) return;
    if (this.opened()) this.close(true);
    else this.show();
  }

  private show(): void {
    if (this.isDisabled()) return;
    this.draft.set(this.value());
    const panel = this.panel().nativeElement;
    this.layer ??= new NaifLayer(panel, {
      anchor: () => this.trigger().nativeElement,
      placement: { side: 'below', align: 'start' },
      // A press outside leaves the focus where it lands.
      dismiss: (reason) =>
        this.close(reason === 'scroll' && panel.contains(panel.ownerDocument.activeElement)),
    });
    this.opened.set(true);
    this.layer.open();
    // Into the panel: the chosen swatch, else the first.
    afterNextRender(
      () => {
        const chips = this.chips().map((c) => c.nativeElement);
        const on = chips.find((c) => c.getAttribute('aria-pressed') === 'true') ?? chips[0];
        on?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  /** Close the panel; `returnFocus` gives the focus back to the trigger. */
  close(returnFocus = false): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.layer?.close();
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.onTouched();
  }

  /** Choose a colour, as a swatch does: the value, and the panel closes. */
  pick(color: string): void {
    this.commit(color);
    this.close(true);
  }

  /** Esc in the panel: it closes and the focus goes back to the trigger. */
  protected onEscape(event: Event): void {
    if (!this.opened()) return;
    event.stopPropagation();
    this.close(true);
  }

  protected onHex(event: Event): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    this.draft.set(raw);
    if (HEX.test(raw)) this.commit(raw.toLowerCase());
  }

  /** The focus left the trigger and the panel: the panel closes. */
  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && !this.host.contains(to)) this.close();
  }

  private commit(color: string): void {
    this.value.set(color);
    this.draft.set(color);
    this.onChange(color);
    this.onTouched();
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: string | null): void {
    if (this.lifetime.destroyed) return;
    this.value.set(value || '');
    this.draft.set(value || '');
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
    if (disabled) this.close();
  }
}
