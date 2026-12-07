import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { NaifThresholds } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import type { NaifMeterSurface } from './meter';

let nextNote = 0;

/**
 * A progress bar's colour (UIStruct's `StrctProgressStatus`): `accent` the
 * colour of work in hand (the default), `neutral` the quiet one — queued,
 * idle — and the three states in their status colours.
 */
export type NaifProgressStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/**
 * A line across the track at a value that means something (UIStruct's
 * `StrctProgressMarker`): the threshold a balancer acts at, a reservation, a
 * quota. The fill says how much; the marker how much is allowed.
 */
export interface NaifProgressMarker {
  /** Where on the track, 0–100. Clamped. */
  value: number;
  /** What the line is — said after the value, never drawn as text. */
  label: string;
  /** What the marker is said as, in place of `${value}%`: "5 minutes". */
  valueText?: string;
  /** Its colour; without one, the tertiary ink. */
  status?: NaifProgressStatus;
}

/** One stacked fill of a bar (UIStruct's `StrctProgressSegment`): used now, then what would arrive. */
export interface NaifProgressSegment {
  value: number;
  status?: NaifProgressStatus;
  /** Names the part in the bar's text: "Used 61%, arriving 22%". */
  label?: string;
}

/**
 * A bar for how much (UIStruct's `strct-progress`, K-43): work under way —
 * an upload, a copy, a restore — or a share of a whole — a volume's fill,
 * a quota. Plain by default, a 2 px line; it says what and how much when
 * asked:
 *
 *   <naif-progress label="Uploading" [value]="30" visibleLabel showValue
 *                  valueText="1.2 GB of 4.0 GB" description="About 2 minutes left" />
 *   <naif-progress label="Collecting the bundle" indeterminate />   the share not known
 *   <naif-progress label="Memory" [value]="null" showValue />         never read: "Not read"
 *   <naif-progress label="Restore of SQL-PRD-01" [value]="64" inline />   in a row
 *
 * The meter's line: a 2 px fill on the divider's tone, in the accent (the
 * colour of work in hand: the toast's, the taskbar's, the loading
 * button's), or in its `status`. `thresholds` colour it by its value —
 * past `warning` the warning colour, past `critical` the critical one, and
 * quiet below: the normal state has no colour (spec §9). `segments` stack
 * fills, `markers` stand across the track as the meter's notch.
 *
 * `visibleLabel` puts the name above the line on the left, `showValue` the
 * value on the right (or after the line: `valuePosition="end"`), and the
 * description goes under it. `indeterminate` is the loading line's stroke,
 * drifting — still, across the track, under reduced motion. A `null` value
 * was never read: no fill, the unknown ring's 1px dashed line for a track —
 * it never looks like 0%, words or none — and "Not read" where the value
 * would be (`unreadText`; empty, nothing).
 * `inline` is a 56 px line and the share after it, for a row of a table or
 * a list; the share keeps the room of "100%", so the lines of a column stand
 * in one place.
 *
 * `role="progressbar"`, named by `ariaLabel`, else `label`; the share is
 * `aria-valuenow`, said with `valueText`, its segments and its markers; the
 * description describes it. Nothing is announced as it moves (spec §18).
 */
@Component({
  selector: 'naif-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (!inline() && (visibleLabel() || (showValue() && valuePosition() === 'top'))) {
      <div class="naif-progress__head">
        @if (visibleLabel()) {
          <span class="naif-progress__label">{{ label() }}</span>
        }
        @if (showValue() && valuePosition() === 'top') {
          <ng-container *ngTemplateOutlet="share" />
        }
      </div>
    }
    <div
      class="naif-progress__track"
      [class.naif-progress__track--unread]="unread() && !indeterminate()"
    >
      @if (indeterminate()) {
        <div class="naif-progress__fill naif-progress__fill--drift"></div>
      } @else if (stacked(); as parts) {
        @for (part of parts; track $index) {
          <div
            class="naif-progress__fill naif-progress__fill--{{ part.status }}"
            [class.naif-progress__fill--some]="part.width > 0"
            [style.width.%]="part.width"
          ></div>
        }
      } @else if (!unread()) {
        <div
          class="naif-progress__fill"
          [class.naif-progress__fill--some]="percent() > 0"
          [style.width.%]="percent()"
        ></div>
      }
      @for (m of markerList(); track $index) {
        <span
          class="naif-progress__marker naif-progress__marker--{{ m.status ?? 'none' }}"
          [style.inset-inline-start.%]="m.value"
          [attr.data-marker]="m.label || null"
          aria-hidden="true"
        ></span>
      }
    </div>
    @if (inline() || (showValue() && valuePosition() === 'end')) {
      <ng-container *ngTemplateOutlet="share" />
    }
    @if (!inline() && descriptionText()) {
      <div
        class="naif-progress__note naif-progress__note--{{ descriptionTone() ?? 'none' }}"
        [id]="noteId"
      >
        {{ descriptionText() }}
      </div>
    }
    <ng-template #share>
      <span class="naif-progress__share">
        @if (inline()) {
          <span class="naif-progress__room">
            <span class="naif-progress__value naif-progress__ghost" dir="ltr" aria-hidden="true"
              >{{ whole() }}<span class="naif-progress__unit">%</span></span
            >
            @if (!indeterminate()) {
              <ng-container *ngTemplateOutlet="value" />
            }
          </span>
        } @else {
          <ng-container *ngTemplateOutlet="value" />
        }
      </span>
    </ng-template>
    <ng-template #value>
      @if (valueText()) {
        <span class="naif-progress__text" dir="auto">{{ valueText() }}</span>
      } @else if (unread()) {
        <span class="naif-progress__text">{{ unreadWords() }}</span>
      } @else if (!indeterminate()) {
        <span class="naif-progress__value" dir="ltr"
          >{{ formatted() }}<span class="naif-progress__unit">%</span></span
        >
      }
    </ng-template>`,
  imports: [NgTemplateOutlet],
  host: {
    class: 'naif-progress',
    role: 'progressbar',
    '[attr.aria-label]': 'name()',
    '[attr.aria-valuemin]': "known() ? '0' : null",
    '[attr.aria-valuemax]': "known() ? '100' : null",
    '[attr.aria-valuenow]': 'known() ? percent() : null',
    '[attr.aria-valuetext]': 'spoken()',
    '[attr.aria-describedby]': '!inline() && descriptionText() ? noteId : null',
    '[class.naif-progress--inline]': 'inline()',
    '[class.naif-progress--end]': "!inline() && showValue() && valuePosition() === 'end'",
    '[class.naif-progress--ground]': "surface() === 'ground'",
    '[class.naif-progress--unread]': 'unread()',
    '[class.naif-progress--neutral]': "resolvedStatus() === 'neutral'",
    '[class.naif-progress--success]': "resolvedStatus() === 'success'",
    '[class.naif-progress--warning]': "resolvedStatus() === 'warning'",
    '[class.naif-progress--critical]': "resolvedStatus() === 'critical'",
  },
  styles: [
    `
      .naif-progress {
        display: block;
        min-width: 0;
      }
      /* The name on the left, the value on the right, 7px above the line —
         the meter's head. */
      .naif-progress__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 7px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-progress__label {
        min-width: 0;
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
      }
      .naif-progress__share {
        display: inline-flex;
        flex: none;
        align-items: baseline;
        gap: 8px;
        margin-inline-start: auto;
        white-space: nowrap;
      }
      .naif-progress__text {
        color: var(--nf-text-secondary);
      }
      .naif-progress--unread .naif-progress__text {
        color: var(--nf-text-tertiary);
      }
      .naif-progress__value {
        color: var(--nf-text-primary);
        font-weight: 600;
      }
      .naif-progress__unit {
        color: var(--nf-text-tertiary);
        font-weight: 400;
      }

      /* The line: the meter's 2px track — the divider's tone on a sheet,
         the rule's on the ground — and the fill, in the accent unless a
         status says otherwise. Stacked fills stand 1px apart. */
      .naif-progress__track {
        position: relative;
        display: flex;
        gap: var(--nf-line);
        height: var(--nf-meter);
        background: var(--nf-line-divider);
      }
      .naif-progress--ground .naif-progress__track {
        background: var(--nf-line-rule);
      }
      /* Never read: the unknown ring's dashed line in place of the track —
         unread data never looks empty, let alone healthy. */
      .naif-progress .naif-progress__track--unread {
        box-sizing: border-box;
        border-top: 1px dashed var(--nf-text-tertiary);
        background: none;
      }
      .naif-progress__fill {
        flex: none;
        max-width: 100%;
        height: 100%;
        background: var(--naif-progress-fill, var(--nf-accent));
      }
      .naif-progress__fill--some {
        min-width: var(--nf-meter);
      }
      .naif-progress--neutral {
        --naif-progress-fill: var(--nf-text-secondary);
      }
      .naif-progress--success {
        --naif-progress-fill: var(--nf-status-ok);
      }
      .naif-progress--warning {
        --naif-progress-fill: var(--nf-status-watch);
      }
      .naif-progress--critical {
        --naif-progress-fill: var(--nf-status-critical);
      }
      /* A segment's own colour wins over the bar's. */
      .naif-progress .naif-progress__fill--accent {
        background: var(--nf-accent);
      }
      .naif-progress .naif-progress__fill--neutral {
        background: var(--nf-text-secondary);
      }
      .naif-progress .naif-progress__fill--success {
        background: var(--nf-status-ok);
      }
      .naif-progress .naif-progress__fill--warning {
        background: var(--nf-status-watch);
      }
      .naif-progress .naif-progress__fill--critical {
        background: var(--nf-status-critical);
      }
      /* A share not known: the loading line's stroke, a third of the
         width, drifting across (spec §19). */
      .naif-progress .naif-progress__fill--drift {
        width: 30%;
        background: var(--nf-accent);
        animation: naif-progress-drift var(--nf-motion-loading) infinite;
      }
      .naif-progress__fill--drift:dir(rtl) {
        --naif-ltr: -1;
      }
      @keyframes naif-progress-drift {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(334% * var(--naif-ltr, 1)));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-progress .naif-progress__fill--drift {
          width: 100%;
          opacity: 0.4;
          animation: none;
        }
      }
      .naif-progress__track:has(.naif-progress__fill--drift) {
        overflow: hidden;
      }

      /* A marker: the meter's notch, 1 × 10px across the line. */
      .naif-progress__marker {
        position: absolute;
        top: -4px;
        width: var(--nf-line);
        height: 10px;
        margin-inline-start: -0.5px;
        background: var(--nf-text-tertiary);
      }
      .naif-progress__marker--accent {
        background: var(--nf-accent);
      }
      .naif-progress__marker--neutral {
        background: var(--nf-text-secondary);
      }
      .naif-progress__marker--success {
        background: var(--nf-status-ok);
      }
      .naif-progress__marker--warning {
        background: var(--nf-status-watch);
      }
      .naif-progress__marker--critical {
        background: var(--nf-status-critical);
      }

      /* Under it, quiet — or in its status colour, when the line is the news. */
      .naif-progress__note {
        margin-top: 7px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
      }
      .naif-progress__note--accent {
        color: var(--nf-accent);
      }
      .naif-progress__note--neutral {
        color: var(--nf-text-secondary);
      }
      .naif-progress__note--success {
        color: var(--nf-status-ok);
      }
      .naif-progress__note--warning {
        color: var(--nf-status-watch);
      }
      .naif-progress__note--critical {
        color: var(--nf-status-critical);
      }

      /* The value after the line (UIStruct's valuePosition="end"): a fixed
         room, so a column of bars does not end ragged. */
      .naif-progress--end {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 10px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-progress--end .naif-progress__track {
        flex: 1;
        min-width: 0;
      }
      .naif-progress--end .naif-progress__share {
        justify-content: flex-end;
        width: var(--naif-progress-value-w, 4ch);
      }
      .naif-progress--end .naif-progress__head,
      .naif-progress--end .naif-progress__note {
        flex-basis: 100%;
      }

      /* In a row: a 56px line and the share 10px after it — the ledger's
         running cell. */
      .naif-progress--inline {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        vertical-align: middle;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-progress--inline .naif-progress__track {
        flex: none;
        width: 56px;
      }
      /* The share keeps the room of "100%" in the app's language, so the
         lines of a column stand in one place, whatever their shares. */
      .naif-progress__room {
        display: inline-grid;
        justify-items: end;
      }
      .naif-progress__room > * {
        grid-area: 1 / 1;
      }
      .naif-progress__ghost {
        visibility: hidden;
      }

      /* Forced colours: the track, the fill and the markers keep their
         shape, in the system's colours. */
      @media (forced-colors: active) {
        .naif-progress__track,
        .naif-progress__fill,
        .naif-progress__marker {
          forced-color-adjust: none;
        }
        .naif-progress__track {
          background: GrayText;
        }
        .naif-progress .naif-progress__track--unread {
          border-color: GrayText;
          background: none;
        }
        .naif-progress .naif-progress__fill {
          background: Highlight;
        }
        .naif-progress .naif-progress__marker {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifProgress {
  private readonly locale = inject(LOCALE_ID);
  private readonly words = inject(NAIF_TEXT);

  /** The share done, 0–100; `null` when it was never read — not zero. */
  readonly value = input<number | null | undefined>(0);
  /**
   * What a bar never read shows and says; unset, NaifText's "Not read";
   * empty, nothing (UIStruct's empty string). The dashed track stays.
   */
  readonly unreadText = input<string>();
  /** What it measures or what is being done: the bar's name, shown with `visibleLabel`. */
  readonly label = input('');
  /** Its colour: the accent (default), `neutral`, or a status. */
  readonly status = input<NaifProgressStatus>('accent');
  /** Show `label` above the line as well as saying it. */
  readonly visibleLabel = input(false, { transform: booleanAttribute });
  /** Show the value: above the line on the right, or after it (`valuePosition`). */
  readonly showValue = input(false, { transform: booleanAttribute });
  /** The value in other words, shown and said in place of the share: "1.2 GB of 4.0 GB". */
  readonly valueText = input('');
  /** A quiet line under it: the step under way, the time left. */
  readonly description = input('');
  /** UIStruct's name for {@link description}. */
  readonly caption = input('');
  /** The description's colour, when the line is the news; unset, quiet. */
  readonly descriptionStatus = input<NaifProgressStatus | null | undefined>(undefined);
  /** UIStruct's name for {@link descriptionStatus}. */
  readonly captionStatus = input<NaifProgressStatus | null>(null);
  /** The name a screen reader hears, when the label is not it. */
  readonly ariaLabel = input('');
  /** Where `showValue` puts the value: on the head row above the line, or after it. */
  readonly valuePosition = input<'top' | 'end'>('top');
  /** Running, with no share to report: the loading line's stroke drifts. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Fills stacked in one line (used now, then what would arrive); 100 in all at most. */
  readonly segments = input<NaifProgressSegment[] | null>(null);
  /** Notches across the line at values that mean something. */
  readonly markers = input<NaifProgressMarker[] | null>(null);
  /** Colour by value: past `warning` the warning colour, past `critical` the critical one. */
  readonly thresholds = input<NaifThresholds | null>(null);
  /** A 56px line and the share after it, for a row; the name is said, not shown. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** The surface it sits on: `sheet` (default) or `ground`. */
  readonly surface = input<NaifMeterSurface>('sheet');

  protected readonly noteId = `naif-progress-${nextNote++}-note`;

  protected readonly descriptionText = computed(() => this.description() || this.caption());
  protected readonly descriptionTone = computed(
    () => this.descriptionStatus() ?? this.captionStatus() ?? null,
  );
  protected readonly unreadWords = computed(() => this.unreadText() ?? this.words.notRead);
  protected readonly name = computed(() => this.ariaLabel() || this.label() || this.words.progress);

  /** Never read — as opposed to zero. */
  protected readonly unread = computed(() => {
    const value = this.value();
    return !(typeof value === 'number' && Number.isFinite(value)) && !this.segments()?.length;
  });
  protected readonly known = computed(() => !this.indeterminate() && !this.unread());
  protected readonly percent = computed(() => {
    const segments = this.segments();
    if (segments?.length) return clamp(segments.reduce((sum, s) => sum + (s.value || 0), 0));
    return this.unread() ? 0 : clamp(this.value() as number);
  });
  private readonly number = computed(
    () => new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }),
  );
  protected readonly formatted = computed(() => this.number().format(this.percent()));
  /** The widest share, whose room a row keeps. */
  protected readonly whole = computed(() => this.number().format(100));

  protected readonly markerList = computed<NaifProgressMarker[]>(() =>
    (this.markers() ?? []).map((m) => ({ ...m, value: clamp(m.value) })),
  );

  /** The colour in force: the status, or the thresholds' word for the value; none unread. */
  protected readonly resolvedStatus = computed<NaifProgressStatus>(() => {
    if (this.unread()) return 'neutral';
    const t = this.thresholds();
    if (!t) return this.status();
    const v = this.percent();
    if (t.critical != null && v > t.critical) return 'critical';
    if (t.warning != null && v > t.warning) return 'warning';
    const base = this.status();
    return base === 'accent' ? 'neutral' : base;
  });

  /** The segments as widths that together never pass the track. */
  protected readonly stacked = computed(() => {
    const segments = this.segments();
    if (!segments?.length) return null;
    let left = 100;
    return segments.map((s) => {
      const width = Math.max(0, Math.min(s.value || 0, left));
      left -= width;
      return { width, status: s.status ?? this.resolvedStatus() };
    });
  });

  /** What a screen reader reads with the share: the text, the segments, the markers. */
  protected readonly spoken = computed(() => {
    if (this.indeterminate()) return this.valueText() || this.words.inProgress;
    if (this.unread()) return this.valueText() || this.unreadWords() || null;
    const pct = (v: number) => `${this.number().format(v)}%`;
    const segments = this.segments();
    let head = segments?.length
      ? segments.map((s) => `${s.label ? s.label + ' ' : ''}${pct(clamp(s.value || 0))}`).join(', ')
      : this.valueText()
        ? `${this.formatted()}%, ${this.valueText()}`
        : '';
    const marks = this.markerList();
    if (!marks.length) return head || null;
    head ||= `${this.formatted()}%`;
    const said = marks
      .map((m) => [m.label, m.valueText || pct(m.value)].filter(Boolean).join(' '))
      .join(', ');
    return `${head}, ${said}`;
  });
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
}
