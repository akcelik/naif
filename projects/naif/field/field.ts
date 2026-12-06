import { NgTemplateOutlet } from '@angular/common';
import {
  type AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  InjectionToken,
  Injectable,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  createComponent,
  forwardRef,
  inject,
  input,
  signal,
  type InputSignal,
  type Provider,
  type Signal,
} from '@angular/core';
import {
  NaifControlSizeDirective,
  ɵNAIF_PLATE_STYLES as NAIF_PLATE_STYLES,
  type NaifControlSize,
  ɵnaifWarn as naifWarn,
} from '@akcelik/naif/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NaifBadge } from '@akcelik/naif/badge';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifValidationState, ɵnaifValidationMark } from '@akcelik/naif/validation';

/** `null` and `undefined` read as "none", so `[error]="errors?.message"` just works. */
const text = (value: string | null | undefined): string => value ?? '';

/** An error is a sentence, or the first of a list of them; nothing reads as none. */
const firstError = (value: string | readonly string[] | null | undefined): string =>
  (Array.isArray(value) ? value[0] : (value as string | null | undefined)) ?? '';

/** The native element a field wires: its label is for it, a press on the plate focuses it. */
export type NaifFieldElement =
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement;

const NEVER_OFF: Signal<boolean> = signal(false).asReadonly();
const NO_SIZE: Signal<NaifControlSize | undefined> = signal(undefined).asReadonly();

/**
 * Field defaults an app states once (UIStruct `StrctFieldDefaults`, K-61):
 *
 *   providers: [provideNaifFieldDefaults({ density: 'compact' })]
 *
 * A settings window is sixteen rows of one form; a `density` on each of them
 * is how the sixteenth comes out wrong. A row's own `density` still wins.
 */
export interface NaifFieldDefaults {
  /** For `layout="inline"` rows; `'comfortable'` by default. */
  density?: 'comfortable' | 'compact';
}

/** Where `provideNaifFieldDefaults` puts the defaults. */
export const NAIF_FIELD_DEFAULTS = new InjectionToken<NaifFieldDefaults>('NAIF_FIELD_DEFAULTS');

/** The field defaults for everything under this injector. */
export function provideNaifFieldDefaults(defaults: NaifFieldDefaults): Provider {
  return { provide: NAIF_FIELD_DEFAULTS, useValue: defaults };
}

/**
 * Words or a control on the plate, before the value (UIStruct
 * `[strctFieldPrefix]`): a path's root, a scheme.
 *
 *   <naif-field label="Path"><span naifFieldPrefix>/var</span><input naif-input /></naif-field>
 *
 * Words describe the control (`aria-describedby`); a control of its own
 * — a button — is a tab stop of its own and describes nothing.
 */
@Directive({ selector: '[naifFieldPrefix]' })
export class NaifFieldPrefix {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /**
   * Words, not a control: then it is said with the control.
   * @internal
   */
  describes(): boolean {
    return naifAddonDescribes(this.host);
  }
}

/**
 * Words or a control on the plate, after the value (UIStruct
 * `[strctFieldSuffix]`): a unit with markup, a send button.
 *
 *   <naif-field label="Minimum memory"><input naif-input /><span naifFieldSuffix>MB</span></naif-field>
 */
@Directive({ selector: '[naifFieldSuffix]' })
export class NaifFieldSuffix {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /**
   * Words, not a control: then it is said with the control.
   * @internal
   */
  describes(): boolean {
    return naifAddonDescribes(this.host);
  }
}

const CONTROLS = 'button, a, input, select, textarea';
function naifAddonDescribes(host: HTMLElement): boolean {
  if (!host.textContent?.trim()) return false;
  return !host.matches(CONTROLS) && !host.querySelector(CONTROLS);
}

/**
 * A hint with markup in it (UIStruct `ng-template[strctFieldHint]`), drawn
 * where the string `hint` is, with its id — so it still describes the
 * control. It wins over the string.
 *
 *   <ng-template naifFieldHint>Hosts with a switch named <strong>{{ name }}</strong> join it.</ng-template>
 */
@Directive({ selector: 'ng-template[naifFieldHint]' })
export class NaifFieldHint {}

/**
 * A value that is read here, not edited (UIStruct `[strctFieldValue]`): a
 * name, a status, a switch that only shows its state, in the field's place
 * for a control. It stands on no plate (K-8, a read-only value), on the
 * control's line, so it lines up with the label in an inline row and with
 * the fields beside it.
 *
 *   <naif-field layout="inline" label="Owner node"><span naifFieldValue>TND-HV-04</span></naif-field>
 *   <naif-field layout="inline" label="Scope">
 *     <naif-segmented naifFieldValue="control" [options]="scopes" />
 *   </naif-field>
 */
@Directive({
  selector: '[naifFieldValue]',
  host: {
    class: 'naif-field__value',
    '[class.naif-field__value--control]': "naifFieldValue() === 'control'",
  },
})
export class NaifFieldValue {
  /**
   * What the slot holds: words (the default) or a control — a segmented, a
   * small button. Both are centred on the control's line.
   */
  readonly naifFieldValue = input<'' | 'text' | 'control'>('');
}

/**
 * A run of `layout="inline"` fields that belong together, without the hair
 * between them (UIStruct `[strctFieldGroup]`).
 */
@Directive({ selector: '[naifFieldGroup]', host: { class: 'naif-field-group' } })
export class NaifFieldGroup {}

/** A control's opening tag with the attributes that find it: `<naif-select formcontrolname="action">`. */
function naifTagOf(element: Element): string {
  const words = ['id', 'name', 'formcontrolname', 'placeholder']
    .map((name) => [name, element.getAttribute(name)] as const)
    .filter(([, value]) => value)
    .map(([name, value]) => ` ${name}="${value}"`);
  const own = [...element.classList].filter((c) => !c.startsWith('naif-') && !c.startsWith('ng-'));
  if (own.length) words.push(` class="${own.join(' ')}"`);
  return `<${element.localName}${words.join('')}>`;
}

/**
 * What a field holds: the native control a `naif-input` sits on, or the
 * trigger button of a `naif-select`. The field finds it through this token,
 * gives it an id, and wires its `aria-describedby` and `aria-invalid`. A
 * native control stays the native element — Angular forms bind to it
 * directly, with no value accessor between.
 *
 * Where the host is the native control (`naif-input`) the wiring is bound on
 * the host. A component whose host only holds the control names it as
 * `element`, sets `wiresHost` to false and binds `id`, `describedBy()` and
 * `aria-invalid` on that element itself; the host then keeps none of them
 * (an id written on the host moves to the element).
 *
 * Outside a field a control may stand alone (UIStruct's controls carry their
 * own box, K-61): one that opts in draws the plate on its host (`naif-alone`).
 */
@Directive({
  host: {
    '[attr.id]': 'wiresHost ? id() || null : null',
    '[attr.aria-describedby]': 'wiresHost ? describedBy() : null',
    '[attr.aria-invalid]': 'wiresHost && field?.invalid() ? "true" : null',
    '[attr.aria-required]': 'wiresHost && field?.required() ? "true" : null',
  },
})
export abstract class NaifFieldControl implements AfterViewChecked {
  protected readonly field = inject(NaifField, { optional: true });
  private readonly around = inject(NaifControlSizeDirective, { optional: true });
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
  /**
   * The size the control states itself (its `size`), which wins over its
   * field's.
   * @internal
   */
  readonly ownSize: Signal<NaifControlSize | undefined> = NO_SIZE;
  /**
   * Its size standing alone: its own, else the nearest `[naifControlSize]`.
   * @internal
   */
  protected readonly aloneSize = computed(
    () => this.ownSize() || this.around?.naifControlSize() || undefined,
  );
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
   * A control outside a field stands alone when it has a name of its own —
   * an `aria-label`, an `aria-labelledby`, a `<label for>` — as a knob's
   * label or a rating's `ariaLabel` gives one; asked once its inputs are read.
   * A text input or a textarea is also named, as a last resort, by its
   * `title` or its `placeholder` (HTML-AAM's name computation).
   * @internal
   */
  protected standsAlone(): boolean {
    const element = this.element;
    const lastResort =
      (element.localName === 'input' || element.localName === 'textarea') &&
      (!!element.getAttribute('title')?.trim() || !!element.getAttribute('placeholder')?.trim());
    return (
      !!element.getAttribute('aria-label') ||
      !!element.getAttribute('aria-labelledby') ||
      !!(element as HTMLInputElement).labels?.length ||
      lastResort
    );
  }

  /** The name moved from the component's element, and the one last written on the control. */
  private hostName: string | null = null;
  private wroteName: string | null = null;

  /**
   * A name written on a component that holds its native control —
   * `aria-label="…"` or `[attr.aria-label]` on `naif-select`, as UIStruct's
   * applications write it — names nothing there: it moves to the control,
   * unless the control is named already (`ariaLabel`), as the tree's does
   * (K-69). After the view, so the control's own binding is written first;
   * on the server too.
   * @internal
   */
  ngAfterViewChecked(): void {
    const element = this.element;
    if (element === this.host) return;
    const name = this.host.getAttribute('aria-label');
    if (name !== null) {
      this.host.removeAttribute('aria-label');
      this.hostName = name.trim() || null;
    }
    if (this.hostName === null) return;
    const own = element.getAttribute('aria-label');
    if (own !== null && own !== this.wroteName) return;
    if (own !== this.hostName) element.setAttribute('aria-label', this.hostName);
    this.wroteName = this.hostName;
  }

  constructor() {
    if (typeof ngDevMode !== 'undefined' && ngDevMode && !this.field)
      afterNextRender(() => {
        if (!this.standsAlone()) {
          const said =
            'A naif-input, naif-select or naif-combobox outside <naif-field> has no label. ' +
            'Put it in a <naif-field label="…">, or give it an aria-label.';
          // Said once a page; the first such control is named, so it can be found.
          naifWarn('naif-field', `${said} The first: ${naifTagOf(this.host)}.`, said);
        }
      });
  }
}

/**
 * The control's own: edgeless and square; on a field's plate transparent,
 * filling it; alone, a plate of its own (NAIF_PLATE_STYLES). The field and
 * the input both carry it, so a control that only wears the class — a
 * number's, a password's — is drawn without either directive near it.
 */
const NAIF_INPUT_STYLES = `
      /* The control: edgeless, square. On a field's plate it is
         transparent and fills the plate — the plate is the box. */
      .naif-input {
        min-width: 0;
        margin: 0;
        border: 0;
        border-radius: 0;
        appearance: none;
      }
      .naif-input:not(.naif-alone) {
        flex: 1;
        align-self: stretch;
        width: 100%;
        padding: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
      }
      /* A text field's focus is the plate's tone (K-8), never the halo
         base.css gives every :focus-visible: the control fills the plate,
         and a halo would draw two bands inside it. */
      .naif-input:focus {
        outline: none;
        box-shadow: none;
      }
      .naif-input::placeholder {
        color: var(--naif-field-quiet);
        opacity: 1;
      }
      .naif-input:disabled {
        opacity: 1;
        -webkit-text-fill-color: currentColor;
      }
      .naif-input::-webkit-search-decoration,
      .naif-input::-webkit-search-cancel-button {
        appearance: none;
      }
      textarea.naif-input {
        resize: vertical;
      }
      textarea.naif-input:not(.naif-alone) {
        padding: 6px 0;
      }
      textarea.naif-input.naif-alone {
        height: auto;
        min-height: var(--naif-field-h, var(--naif-control-h, var(--nf-control-m)));
        padding: 6px 10px;
      }
      /* The select spans the whole plate, so all of it opens the list; the
         field's chevron is drawn over it and lets the pointer through.
         Alone, it keeps the platform's arrow: a native select holds no
         drawing of Naif's. */
      select.naif-input:not(.naif-alone) {
        margin: 0 -10px;
        padding-block: 0;
        padding-inline: 10px 30px;
      }
      select.naif-input.naif-alone {
        appearance: auto;
        padding-inline-end: 6px;
      }
      select.naif-input option {
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
      }
      /* An identifier, a key, a certificate: mono, tabular. */
      .naif-input.naif-input--mono {
        font: var(--nf-type-mono-m);
        letter-spacing: var(--nf-type-mono-m-tracking);
      }
`;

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
 *     <select naif-input> <option>Least-loaded node</option> </select>
 *   </naif-field>
 *
 * The plate is the field's box, not the input's: hover deepens its tone,
 * focus (mouse or keyboard) turns it the accent's tint, an error the
 * critical one. Disabled is the native attribute on the control.
 *
 * `layout="inline"` (UIStruct's, K-61) sets the label and its hint in a
 * column of their own and the control beside them — how a long settings form
 * reads; below 480 px of field it stacks again. Words and controls may sit on
 * the plate before and after the value (`[naifFieldPrefix]`,
 * `[naifFieldSuffix]`), a hint may carry markup (`ng-template[naifFieldHint]`),
 * and a value read here takes the control's place (`[naifFieldValue]`).
 *
 * `data-naif-state="hover|focus"` on the field shows a state without the
 * pointer or the keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'naif-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifIcon, NaifLoadingLine, NaifBadge],
  template: `<!-- prettier-ignore -->
    @if (label()) {
      <label
        class="naif-field__label"
        [class.naif-field__label--hidden]="labelHidden()"
        [id]="labelId"
        [attr.for]="value() || !control() ? null : control()?.id() || controlId"
      >{{ label() }}@if (required()) {<span class="naif-field__required" aria-hidden="true">*</span>}</label>
    }
    <div
      class="naif-field__plate"
      [attr.aria-disabled]="control()?.inactive() ? 'true' : null"
      (mousedown)="focusControl($event)"
    >
      @if (shownIcon(); as name) {
        <naif-icon class="naif-field__icon" [name]="name" [size]="14" />
      }
      <span class="naif-field__addon naif-field__addon--prefix" [id]="prefixId"
        ><ng-content select="[naifFieldPrefix]"
      /></span>
      <ng-content />
      @if (unit()) {
        <span class="naif-field__unit" [id]="unitId">{{ unit() }}</span>
      }
      <span class="naif-field__addon naif-field__addon--suffix" [id]="suffixId"
        ><ng-content select="[naifFieldSuffix]"
      /></span>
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
          <naif-badge [status]="mark">{{ message }}</naif-badge>
        } @else {
          {{ message }}
        }
      </div>
    } @else if (hintTemplate(); as template) {
      <div class="naif-field__hint" [id]="hintId">
        <ng-container [ngTemplateOutlet]="template" />
      </div>
    } @else if (hint()) {
      <div class="naif-field__hint" [id]="hintId">{{ hint() }}</div>
    }
    @if (error()) {
      <div class="naif-field__error" role="alert" [id]="errorId">{{ error() }}</div>
    }`,
  host: {
    class: 'naif-field',
    '[attr.data-naif-size]': 'shownSize()',
    '[class.naif-field--error]': 'invalid()',
    '[class.naif-field--checking]': "stateStatus() === 'checking'",
    '[class.naif-field--select]': "kind() === 'select'",
    '[class.naif-field--multiline]': "kind() === 'textarea'",
    '[class.naif-field--bare]': '!!control()?.ownsPlate',
    '[class.naif-field--value]': '!control()',
    '[class.naif-field--inline]': "layout() === 'inline'",
    '[class.naif-field--compact]': "density() === 'compact'",
    '[class.naif-field--prefix]': '!!prefix()',
    '[class.naif-field--suffix]': '!!suffix()',
  },
  styles: [
    NAIF_PLATE_STYLES,
    NAIF_INPUT_STYLES,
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
      /* The size: the field's, its control's, or a [naifControlSize]
         round it; no size, the 32 px. */
      .naif-field[data-naif-size='sm'] {
        --naif-field-h: var(--nf-control-s);
      }
      .naif-field[data-naif-size='md'] {
        --naif-field-h: var(--nf-control-m);
      }
      .naif-field[data-naif-size='lg'] {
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
         component that is (a select's trigger) — never an option deeper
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
      /* A control with plates of its own, or no field control at all — a
         value read here, a segmented, a switch, a grid: the field draws no
         plate round it and leaves its tones to what it holds, which stands
         on the control's line (K-69). */
      .naif-field:is(.naif-field--bare, .naif-field--value) > .naif-field__plate,
      .naif-field:is(.naif-field--bare, .naif-field--value)
        > .naif-field__plate:is(:hover, :focus-within, [data-naif-state] > *) {
        height: auto;
        padding: 0;
        background: none;
      }
      .naif-field--value > .naif-field__plate {
        min-height: var(--naif-field-h, var(--nf-control-m));
      }
      .naif-field--multiline > .naif-field__plate {
        height: auto;
        min-height: var(--naif-field-h, var(--nf-control-m));
      }

      /* A value read here: words on the surface, as a read-only value's. */
      .naif-field__value {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        min-width: 0;
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }

      /* The words and controls before and after the value: words in the
         quiet ink, as the unit; a control as it is. */
      .naif-field__addon {
        display: none;
        flex: none;
        align-items: center;
        color: var(--naif-field-quiet);
        white-space: nowrap;
      }
      .naif-field--prefix .naif-field__addon--prefix,
      .naif-field--suffix .naif-field__addon--suffix {
        display: inline-flex;
      }
      .naif-field__addon:has(.naif-button) {
        color: inherit;
      }
      .naif-field__addon--suffix:has(.naif-button) {
        margin-inline-end: -6px;
      }
      .naif-field__addon--prefix:has(.naif-button) {
        margin-inline-start: -6px;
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
      .naif-field__state .naif-badge {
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

      /* Inline (UIStruct layout="inline"): the label and its hint in a
         column of their own, as a property sheet's names, the control
         beside them; the label sits on the control's line, a check's words
         and an error under the control. Consecutive rows part on the page's
         hair; [naifFieldGroup] keeps a run of them together. Below 480 px
         of field it stacks again. */
      .naif-field--inline {
        container-type: inline-size;
        display: grid;
        grid-template-columns: var(--naif-field-label-w, 190px) minmax(0, 1fr);
        align-items: start;
        gap: 6px 16px;
      }
      .naif-field--inline > .naif-field__label {
        display: flex;
        grid-row: 1;
        grid-column: 1;
        align-items: center;
        min-height: var(--naif-field-h, var(--nf-control-m));
        margin: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        text-transform: none;
        color: var(--nf-text-secondary);
      }
      .naif-field--inline > .naif-field__plate {
        grid-row: 1;
        grid-column: 2;
      }
      .naif-field--inline > :is(.naif-field__hint, .naif-field__error) {
        grid-row: 2;
        grid-column: 2;
        margin: 0;
      }
      .naif-field--inline > .naif-field__hint:not(.naif-field__state) {
        grid-column: 1;
      }
      .naif-field--inline + .naif-field--inline {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--nf-line-rule);
      }
      .naif-field-group .naif-field--inline + .naif-field--inline {
        padding-top: 0;
        border-top: 0;
      }
      /* Compact (density, provideNaifFieldDefaults): a settings window's
         rows, 6 px apart, and a hint under its control, where there is room
         for it, not lines deep under the label. */
      .naif-field--compact.naif-field--inline {
        row-gap: 2px;
      }
      .naif-field--compact.naif-field--inline > .naif-field__hint:not(.naif-field__state) {
        grid-column: 2;
      }
      .naif-field--compact.naif-field--inline + .naif-field--compact.naif-field--inline {
        margin-top: 6px;
        padding-top: 6px;
      }
      @container (max-width: 480px) {
        .naif-field--inline > * {
          grid-column: 1 / -1;
          grid-row: auto;
        }
        .naif-field--inline > .naif-field__hint:not(.naif-field__state) {
          grid-column: 1 / -1;
        }
        .naif-field--inline > .naif-field__label {
          min-height: 0;
        }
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
        .naif-field:is(.naif-field--bare, .naif-field--value) > .naif-field__plate,
        .naif-field:is(.naif-field--bare, .naif-field--value)
          > .naif-field__plate:is(:focus-within, [data-naif-state] > *) {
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
  /**
   * The label's id: a control that is not a field control of its own — a
   * segmented, a radio group, a switch, a checkbox, a grid — is named by it
   * through `aria-labelledby` (K-69).
   * @internal
   */
  readonly labelId = `${this.uid}-label`;
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly unitId = `${this.uid}-unit`;
  protected readonly prefixId = `${this.uid}-prefix`;
  protected readonly suffixId = `${this.uid}-suffix`;
  protected readonly hintId = `${this.uid}-hint`;
  protected readonly errorId = `${this.uid}-error`;
  private readonly defaults = inject(NAIF_FIELD_DEFAULTS, { optional: true });
  private readonly around = inject(NaifControlSizeDirective, { optional: true });

  /**
   * What the field is: a real `<label for>`, there for assistive technology
   * even when hidden. Optional, as UIStruct's: a field without one draws no
   * label, and its control is named by its own `aria-label`.
   */
  readonly label = input('');
  /** Keep the label for assistive technology only (a search in a toolbar). */
  readonly labelHidden = input(false, { transform: booleanAttribute });
  /** A line of help below the plate. `ng-template[naifFieldHint]` gives one with markup. */
  readonly hint = input('', { transform: text });
  /**
   * What is wrong, below the plate: tints the plate and sets `aria-invalid`.
   * A list says its first.
   */
  readonly error = input<string, string | readonly string[] | null | undefined>('', {
    transform: firstError,
  });
  /** The unit after the value, inside the plate ("GB", "%"). */
  readonly unit = input('');
  /** A Naif icon before the value, at 14px. A search gets `search` unless told otherwise. */
  readonly icon: InputSignal<NaifIconKey | undefined> = input<NaifIconKey | undefined>(undefined);
  /**
   * The plate's height, the buttons' three (spec §6 `control-s / m / l`,
   * review R-43): `sm` 28 px beside a small button in a toolbar, `md` 32 px,
   * `lg` 40 px where the pointer is a finger. The words keep their size. Left
   * unset: the control's own `size`, else a `[naifControlSize]` round it,
   * else `md`.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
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
  /**
   * `stacked` (the label above) or `inline`: the label and its hint in a
   * column (`--naif-field-label-w`, 190 px), the control beside them; below
   * 480 px of field it stacks.
   */
  readonly layout = input<'stacked' | 'inline'>('stacked');
  /**
   * How close `layout="inline"` rows stand: `compact` for a settings
   * window. Unset, it follows `provideNaifFieldDefaults`, else
   * `comfortable`; a row's own `comfortable` opts out of a compact policy.
   */
  readonly densityInput = input<'comfortable' | 'compact' | undefined>(undefined, {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- UIStruct's own shape: the input and the density in force are two members
    alias: 'density',
  });
  /** The density in force: this row's, else the app's policy, else comfortable. */
  readonly density = computed(() => this.densityInput() ?? this.defaults?.density ?? 'comfortable');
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
  protected readonly value = contentChild(NaifFieldValue);
  protected readonly prefix = contentChild(NaifFieldPrefix);
  protected readonly suffix = contentChild(NaifFieldSuffix);
  protected readonly hintTemplate = contentChild(NaifFieldHint, { read: TemplateRef });
  protected readonly kind = computed(() => this.control()?.kind ?? 'input');
  /**
   * The plate's size: the control's own, the field's, a `[naifControlSize]`
   * round it — else none, and the plate is 32 px.
   * @internal
   */
  readonly shownSize = computed(
    () => this.control()?.ownSize() || this.size() || this.around?.naifControlSize() || undefined,
  );
  protected readonly shownIcon = computed(() => {
    const control = this.control();
    const search =
      control?.kind === 'input' && (control.element as HTMLInputElement).type === 'search';
    return this.icon() || (search ? 'search' : undefined);
  });
  /**
   * The ids the control is described by: words before, unit, words after,
   * hint, error — those shown.
   * @internal
   */
  readonly describedBy = computed(() =>
    [
      this.prefix()?.describes() ? this.prefixId : '',
      this.unit() ? this.unitId : '',
      this.suffix()?.describes() ? this.suffixId : '',
      this.hint() || this.hintTemplate() || this.stateMessage() ? this.hintId : '',
      this.error() ? this.errorId : '',
    ].filter(Boolean),
  );

  constructor() {
    // A plain <input>, or <select> without naif-input, wires nothing: the
    // label is for an id no control has (review R-44). Only that is said:
    // a field may hold any other thing — a segmented, a switch, a grid, a
    // value — or its control may come later (K-69).
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        if (this.control() || this.value() || !this.looseControl()) return;
        const name = this.label();
        naifWarn(
          'naif-field',
          `The field "${name}" holds a native control without naif-input, so its label ` +
            'names nothing. Write input naif-input, textarea naif-input or select naif-input, ' +
            'or use naif-select or naif-combobox.',
          `unwired\u0000${name}`,
        );
      });
  }

  /**
   * A native control written in the field itself, not inside another
   * component: one that `naif-input` would have wired.
   */
  private looseControl(): boolean {
    return [
      ...this.element.querySelectorAll<HTMLElement>('input:not([type=hidden]), select, textarea'),
    ].some((control) => {
      let parent = control.parentElement;
      while (parent && parent !== this.element && !parent.localName.includes('-'))
        parent = parent.parentElement;
      return parent === this.element;
    });
  }

  /** A press on the plate around the control — its padding, icon or unit — focuses it. */
  protected focusControl(event: MouseEvent): void {
    const control = this.control();
    const element = control?.element;
    if (!control || !element || element.disabled || control.host.contains(event.target as Node))
      return;
    // A control of its own on the plate (a suffix's button) takes its own press.
    if ((event.target as Element).closest?.(CONTROLS)) return;
    event.preventDefault();
    element.focus();
  }
}

/**
 * The input's styles: a directive holds none, so this empty component is
 * made once, for them alone (as the reorder's are).
 */
@Component({
  selector: 'naif-input-styles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  styles: [NAIF_PLATE_STYLES, NAIF_INPUT_STYLES],
})
class NaifInputStyles {}

/** Makes the input's styles once per application. */
@Injectable({ providedIn: 'root' })
class NaifInputStyleLoader {
  private readonly injector = inject(EnvironmentInjector);
  private styles: ComponentRef<NaifInputStyles> | null = null;

  load(): void {
    this.styles ??= createComponent(NaifInputStyles, { environmentInjector: this.injector });
  }
}

/**
 * A text input, textarea or native select (UIStruct `strctInput`, both
 * spellings): on a field's plate, transparent — the plate is its box; on
 * its own, the plate itself.
 *
 *   <input naif-input />   <input naif-input type="search" />   <textarea naif-input></textarea>
 *   <select naif-input [formControl]="policy"> <option>…</option> </select>
 *   <input naifInput aria-label="Filter" size="sm" />
 *
 * In a field the select's 12px chevron is the field's; standing alone it
 * keeps the platform's own arrow. The list itself is the platform's; for
 * Naif's own panel (spec §17) use `naif-select`.
 *
 * In a search, `Esc` clears the value and dispatches `input`, so a form sees
 * it; with nothing to clear, `Esc` goes on to whatever listens above.
 */
@Directive({
  selector:
    'input[naifInput], textarea[naifInput], select[naifInput], ' +
    'input[naif-input], textarea[naif-input], select[naif-input]',
  host: {
    class: 'naif-input',
    '[class.naif-input--mono]': 'mono()',
    // UIStruct's class, a hook for UIStruct applications (K-69).
    '[class.naif-control--mono]': 'mono()',
    '[class.naif-alone]': '!field',
    '[attr.data-naif-size]': '!field ? aloneSize() || null : null',
    '(keydown.escape)': 'clearSearch($event)',
  },
  providers: [{ provide: NaifFieldControl, useExisting: forwardRef(() => NaifInput) }],
})
export class NaifInput extends NaifFieldControl {
  // Written out: an inferred type is widened to string in the emitted
  // declarations, which a strict consumer then rejects (a fresh app found it).
  /** @internal */
  readonly kind: 'input' | 'textarea' | 'select' =
    this.element.tagName === 'TEXTAREA'
      ? 'textarea'
      : this.element.tagName === 'SELECT'
        ? 'select'
        : 'input';

  /**
   * The height, the buttons' three (`sm` 28, `md` 32, `lg` 40 px). Left
   * unset it follows its field, or a `[naifControlSize]` round it.
   */
  readonly size = input<NaifControlSize | undefined>(undefined);
  /** @internal */
  override readonly ownSize = this.size;
  /** The mono face with tabular figures: an identifier, a key, a certificate. */
  readonly mono = input(false, { transform: booleanAttribute });

  constructor() {
    super();
    inject(NaifInputStyleLoader).load();
  }

  protected clearSearch(event: Event): void {
    const input = this.element as HTMLInputElement;
    if (input.type !== 'search' || !input.value || input.readOnly || input.disabled) return;
    event.preventDefault();
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
