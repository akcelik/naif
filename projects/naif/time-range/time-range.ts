import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A window of time. `presetId` is set when it came from a quick range. */
export interface NaifTimeRange {
  from: Date;
  to: Date;
  presetId?: string;
}

/** A "last X" quick range: `ms` is the window's length, ending now. */
export interface NaifTimeRangePreset {
  id: string;
  label: string;
  ms: number;
}

/** The quick ranges a monitoring console is expected to have. */
export const NAIF_TIME_RANGE_PRESETS: readonly NaifTimeRangePreset[] = [
  { id: '15m', label: 'Last 15 minutes', ms: 15 * 60_000 },
  { id: '1h', label: 'Last 1 hour', ms: 3_600_000 },
  { id: '6h', label: 'Last 6 hours', ms: 6 * 3_600_000 },
  { id: '24h', label: 'Last 24 hours', ms: 24 * 3_600_000 },
  { id: '7d', label: 'Last 7 days', ms: 7 * 86_400_000 },
  { id: '30d', label: 'Last 30 days', ms: 30 * 86_400_000 },
];

let next = 0;

const pad = (n: number): string => String(n).padStart(2, '0');

/** A date as a `datetime-local` input holds it: the user's clock, to the minute. */
function local(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO 8601 in UTC, without the milliseconds. */
function utc(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * The time range a chart hangs from (UIStruct `strct-time-range`, decision
 * K-51): a button that says the window — "Last 1 hour" — and a layer with
 * the quick ranges and an absolute from and to.
 *
 *   <naif-time-range [(range)]="window" (applied)="reload($event)" />
 *
 * A quick range is resolved against now at once and keeps its `presetId`,
 * so the page can resolve it again on its own refresh (`refresh()`). An
 * absolute range is applied once both ends are times and from comes first.
 * Times are the user's clock; the button's tooltip says the window in UTC.
 *
 * The panel is a non-modal `dialog` below the button: focus goes to the
 * chosen quick range (else the first); Esc puts it away and gives the focus
 * back, as a choice does; a press outside or a scroll of the page puts it
 * away. `inline` draws it open in place — documentation and tests.
 */
@Component({
  selector: 'naif-time-range',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifField, NaifInput, NaifIcon, NaifTooltip],
  template: `<button
      #trigger
      naif-button
      class="naif-time-range__trigger"
      icon="clock"
      aria-haspopup="dialog"
      [size]="size() === 'sm' ? 's' : 'm'"
      [attr.aria-expanded]="expanded() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      [naifTooltip]="utcText()"
      (click)="toggle()"
    >
      <span class="naif-time-range__label" [attr.dir]="absolute() ? 'ltr' : null">{{
        triggerLabel()
      }}</span>
      <naif-icon class="naif-time-range__chevron" name="chev-d" [size]="12" />
    </button>
    <div
      #panel
      class="naif-layer naif-time-range__panel"
      role="dialog"
      [id]="panelId"
      [attr.aria-label]="dialogLabel() || words.timeRange"
      [class.naif-layer--inline]="inline()"
      [attr.hidden]="inline() ? null : ''"
      (keydown)="onPanelKeydown($event)"
    >
      <div class="naif-time-range__group" role="group" [attr.aria-labelledby]="quickId">
        <div
          class="naif-time-range__head"
          [id]="quickId"
          [attr.lang]="quickLabel() ? null : words.lang"
        >
          {{ quickLabel() || words.quickRanges }}
        </div>
        @for (p of presets(); track p.id) {
          <button
            type="button"
            class="naif-time-range__preset"
            [class.naif-time-range__preset--on]="range()?.presetId === p.id"
            [attr.aria-pressed]="range()?.presetId === p.id ? 'true' : 'false'"
            (click)="choosePreset(p)"
          >
            <span class="naif-time-range__preset-label">{{ p.label }}</span>
            @if (range()?.presetId === p.id) {
              <naif-icon class="naif-time-range__check" name="check" [size]="14" />
            }
          </button>
        }
      </div>
      <div
        class="naif-time-range__group naif-time-range__group--absolute"
        role="group"
        [attr.aria-labelledby]="absoluteId"
      >
        <div
          class="naif-time-range__head"
          [id]="absoluteId"
          [attr.lang]="absoluteLabel() ? null : words.lang"
        >
          {{ absoluteLabel() || words.absoluteRange }}
        </div>
        <naif-field [label]="fromLabel() || words.from" size="sm">
          <input
            naif-input
            type="datetime-local"
            dir="ltr"
            [value]="draftFrom()"
            (input)="draftFrom.set($any($event.target).value)"
          />
        </naif-field>
        <naif-field
          [label]="toLabel() || words.to"
          size="sm"
          [error]="draftError() ? invalidLabel() || words.rangeOrder : ''"
        >
          <input
            naif-input
            type="datetime-local"
            dir="ltr"
            [value]="draftTo()"
            (input)="draftTo.set($any($event.target).value)"
          />
        </naif-field>
        <button
          naif-button
          class="naif-time-range__apply"
          variant="primary"
          size="s"
          [disabled]="applyDisabled()"
          (click)="applyAbsolute() && close()"
        >
          {{ applyLabel() || words.apply }}
        </button>
      </div>
    </div>`,
  host: {
    class: 'naif-time-range',
    '[class.naif-time-range--open]': 'expanded()',
    '(focusout)': 'onFocusOut($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-time-range {
        position: relative;
        display: inline-block;
        max-width: 100%;
      }
      .naif-time-range__trigger.naif-button {
        max-width: 100%;
      }
      .naif-time-range__trigger .naif-button__label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .naif-time-range__label {
        min-width: 0;
        max-width: 260px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-time-range__chevron {
        flex: none;
        color: var(--nf-text-tertiary);
      }
      .naif-time-range--open .naif-time-range__chevron {
        transform: rotate(180deg);
      }

      /* The panel: the quick ranges as a sheet's items, the absolute range
         beside them. */
      .naif-time-range__panel.naif-layer {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        /* On a narrow screen the absolute range goes under the quick ones:
           a layer's box is the window, an inline one's its own place. */
        max-width: calc(100% - 4 * var(--nf-overlay-mat));
      }
      .naif-time-range__panel.naif-layer[hidden] {
        display: none;
      }
      /* Drawn in place, the panel stays in the flow under the button. */
      .naif-time-range__panel.naif-layer--inline {
        max-width: 100%;
        margin-top: var(--nf-overlay-offset);
      }
      .naif-time-range__group {
        display: flex;
        flex-direction: column;
        min-width: 180px;
        padding: 4px 0;
      }
      .naif-time-range__group--absolute {
        gap: 12px;
        width: 240px;
        padding: 4px 12px 12px;
      }
      .naif-time-range__head {
        padding: 8px 12px 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-time-range__group--absolute .naif-time-range__head {
        margin-bottom: -6px;
        padding-inline: 0;
      }
      /* A quick range: a 32 px item. The pointer tints it, the keyboard turns
         the halo inward (K-14); the one in force is 500 with a check, as a
         chosen option is. */
      .naif-time-range__preset {
        display: flex;
        align-items: center;
        gap: 10px;
        height: var(--nf-menu-item-h);
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--nf-text-primary);
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        text-align: start;
        white-space: nowrap;
        cursor: pointer;
      }
      .naif-time-range__preset:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-time-range__preset:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-time-range__preset--on {
        font-weight: 500;
      }
      .naif-time-range__preset-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .naif-time-range__apply.naif-button {
        align-self: flex-start;
      }

      @media (forced-colors: active) {
        .naif-time-range__preset:is(:hover, [data-naif-state~='hover']) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
        .naif-time-range__preset:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifTimeRangePicker {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);
  private readonly uid = `naif-time-range-${next++}`;
  protected readonly panelId = `${this.uid}-panel`;
  protected readonly quickId = `${this.uid}-quick`;
  protected readonly absoluteId = `${this.uid}-absolute`;

  /** The window, two-way; null until one is chosen. */
  readonly range = model<NaifTimeRange | null>(null);
  /** The quick ranges, in the first column. */
  readonly presets = input<readonly NaifTimeRangePreset[]>(NAIF_TIME_RANGE_PRESETS);
  /** Where the panel lines up with the button: its start or its end. */
  readonly align = input<'start' | 'end'>('start');
  /** The button's size — the toolbar's: `sm` (28 px) beside small buttons, else `md` (32 px). */
  readonly size = input<'sm' | 'md'>('md');
  /** The words; empty: Naif's. */
  readonly dialogLabel = input('');
  readonly quickLabel = input('');
  readonly absoluteLabel = input('');
  readonly fromLabel = input('');
  readonly toLabel = input('');
  readonly applyLabel = input('');
  readonly invalidLabel = input('');
  readonly placeholderLabel = input('');
  /** Draw the panel open in place, with no layer — documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** A window was chosen: a quick range, or Apply. */
  readonly applied = output<NaifTimeRange>();

  /** The absolute range as typed, the user's clock. */
  protected readonly draftFrom = signal('');
  protected readonly draftTo = signal('');
  private readonly opened = signal(false);
  /** The panel is open. */
  readonly open = this.opened.asReadonly();
  protected readonly expanded = computed(() => this.inline() || this.opened());

  private readonly time = (value: string): number => (value ? new Date(value).getTime() : NaN);
  protected readonly draftError = computed(() => {
    const from = this.time(this.draftFrom());
    const to = this.time(this.draftTo());
    return Number.isFinite(from) && Number.isFinite(to) && from >= to;
  });
  /** Apply waits for two times, the first before the second. */
  protected readonly applyDisabled = computed(
    () =>
      !Number.isFinite(this.time(this.draftFrom())) ||
      !Number.isFinite(this.time(this.draftTo())) ||
      this.draftError(),
  );

  private readonly preset = computed(() => {
    const r = this.range();
    return r?.presetId ? (this.presets().find((p) => p.id === r.presetId) ?? null) : null;
  });
  /** An absolute window: its two times read left to right (§9). */
  protected readonly absolute = computed(() => !!this.range() && !this.preset());
  private readonly stamp = computed(
    () =>
      new Intl.DateTimeFormat(this.locale, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
  );
  protected readonly triggerLabel = computed(() => {
    const r = this.range();
    if (!r) return this.placeholderLabel() || this.words.selectTimeRange;
    const preset = this.preset();
    if (preset) return preset.label;
    return `${this.stamp().format(r.from)} → ${this.stamp().format(r.to)}`;
  });
  /** The window in UTC, for the tooltip. */
  protected readonly utcText = computed(() => {
    const r = this.range();
    return r ? `${utc(r.from)} → ${utc(r.to)}` : '';
  });

  private readonly trigger = viewChild.required<string, ElementRef<HTMLButtonElement>>('trigger', {
    read: ElementRef,
  });
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private layer: NaifLayer | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
    // Drawn open in place: the absolute range shows the window too.
    afterNextRender(() => {
      if (this.inline()) this.seed();
    });
  }

  /** Open the panel, or put it away. */
  toggle(): void {
    if (this.opened()) this.close();
    else this.show();
  }

  /** Put the panel away; `returnFocus` gives the focus back to the button. */
  close(returnFocus = true): void {
    if (!this.opened()) return;
    if (returnFocus) this.trigger().nativeElement.focus({ preventScroll: true });
    this.layer?.close();
    this.opened.set(false);
  }

  /** Resolve a quick range against now again — call it on the page's refresh. */
  refresh(): void {
    const preset = this.preset();
    if (preset) this.pickPreset(preset);
  }

  protected choosePreset(preset: NaifTimeRangePreset): void {
    this.pickPreset(preset);
    this.close();
  }

  private pickPreset(preset: NaifTimeRangePreset): void {
    const to = new Date();
    const range: NaifTimeRange = {
      from: new Date(to.getTime() - preset.ms),
      to,
      presetId: preset.id,
    };
    this.range.set(range);
    this.applied.emit(range);
    this.seed();
  }

  protected applyAbsolute(): boolean {
    if (this.applyDisabled()) return false;
    const range: NaifTimeRange = { from: new Date(this.draftFrom()), to: new Date(this.draftTo()) };
    this.range.set(range);
    this.applied.emit(range);
    return true;
  }

  private show(): void {
    if (this.inline()) return;
    // Every opening starts from the window in force, so one set from outside
    // fills the absolute range too.
    this.seed();
    const panel = this.panel().nativeElement;
    this.layer ??= new NaifLayer(panel, {
      anchor: () => this.trigger().nativeElement,
      placement: { side: 'below', align: this.align() },
      dismiss: (reason) =>
        this.close(reason === 'scroll' && panel.contains(panel.ownerDocument.activeElement)),
    });
    this.opened.set(true);
    this.layer.open();
    afterNextRender(
      () => {
        const first =
          panel.querySelector<HTMLElement>('.naif-time-range__preset--on') ??
          panel.querySelector<HTMLElement>('.naif-time-range__preset, input');
        first?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private seed(): void {
    const r = this.range();
    this.draftFrom.set(r ? local(r.from) : '');
    this.draftTo.set(r ? local(r.to) : '');
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.opened()) return;
    event.preventDefault();
    // Consumed: a dialog round the toolbar stays open.
    event.stopPropagation();
    this.close();
  }

  protected onFocusOut(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && this.host.contains(to)) return;
    if (to) this.close(false);
  }
}
