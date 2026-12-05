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
import type { NaifMeterSurface } from './meter';

let nextNote = 0;

/**
 * Work under way (K-43): an upload, a copy, a restore — how much of it is
 * done. A meter measures where something stands; this one is moving, and
 * when the work ends it goes, and a word says how it ended (a status, a
 * toast): it never turns green.
 *
 *   <naif-progress label="Uploading" [value]="30" valueText="1.2 GB of 4.0 GB"
 *                  note="About 2 minutes left" />
 *   <naif-progress label="Collecting the bundle" />            the share not known
 *   <naif-progress label="Restore of SQL-PRD-01" [value]="64" inline />   in a row
 *
 * The meter's line in the accent, the colour of work in hand (the toast's,
 * the taskbar's, the loading button's): a 2px fill on the divider's tone, the
 * name above on the left, the share on the right, a quiet note under it. A
 * share not known (`null`) is the loading line's stroke, drifting — still,
 * across the track, under reduced motion. `inline` is a 56px line and the
 * share after it, for a row of a table or a list — the share keeps the room
 * of "100%", so the lines of a column stand in one place; its name is said,
 * not shown.
 *
 * `role="progressbar"`, named by `label`; the share is `aria-valuenow`,
 * `valueText` is said with it, and the note describes it. Nothing is
 * announced as it moves (spec §18): a screen reader hears the share when it
 * comes to it.
 */
@Component({
  selector: 'naif-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (!inline()) {
      <div class="naif-progress__head">
        <span class="naif-progress__label">{{ label() }}</span>
        <ng-container *ngTemplateOutlet="share" />
      </div>
    }
    <div class="naif-progress__track">
      <div
        class="naif-progress__fill"
        [class.naif-progress__fill--some]="percent() > 0"
        [class.naif-progress__fill--drift]="!known()"
        [style.width.%]="known() ? percent() : null"
      ></div>
    </div>
    @if (inline()) {
      <ng-container *ngTemplateOutlet="share" />
    } @else if (note()) {
      <div class="naif-progress__note" [id]="noteId">{{ note() }}</div>
    }
    <ng-template #share>
      @if (valueText() || known() || inline()) {
        <span class="naif-progress__share">
          @if (valueText()) {
            <span class="naif-progress__text" dir="auto">{{ valueText() }}</span>
          }
          @if (inline()) {
            <span class="naif-progress__room">
              <span class="naif-progress__value naif-progress__ghost" dir="ltr" aria-hidden="true"
                >{{ whole() }}<span class="naif-progress__unit">%</span></span
              >
              @if (known()) {
                <ng-container *ngTemplateOutlet="pct" />
              }
            </span>
          } @else if (known()) {
            <ng-container *ngTemplateOutlet="pct" />
          }
        </span>
      }
    </ng-template>
    <ng-template #pct>
      <span class="naif-progress__value" dir="ltr"
        >{{ formatted() }}<span class="naif-progress__unit">%</span></span
      >
    </ng-template>`,
  imports: [NgTemplateOutlet],
  host: {
    class: 'naif-progress',
    role: 'progressbar',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuemin]': "known() ? '0' : null",
    '[attr.aria-valuemax]': "known() ? '100' : null",
    '[attr.aria-valuenow]': 'known() ? percent() : null',
    '[attr.aria-valuetext]': 'spoken()',
    '[attr.aria-describedby]': '!inline() && note() ? noteId : null',
    '[class.naif-progress--inline]': 'inline()',
    '[class.naif-progress--ground]': "surface() === 'ground'",
  },
  styles: [
    `
      .naif-progress {
        display: block;
        min-width: 0;
      }
      /* The name on the left, the share on the right, 7px above the line —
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
        white-space: nowrap;
      }
      .naif-progress__text {
        color: var(--nf-text-secondary);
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
         the rule's on the ground — and the accent's fill. */
      .naif-progress__track {
        position: relative;
        height: var(--nf-meter);
        overflow: hidden;
        background: var(--nf-line-divider);
      }
      .naif-progress--ground .naif-progress__track {
        background: var(--nf-line-rule);
      }
      .naif-progress__fill {
        max-width: 100%;
        height: 100%;
        background: var(--nf-accent);
      }
      .naif-progress__fill--some {
        min-width: var(--nf-meter);
      }
      /* A share not known: the loading line's stroke, a third of the
         width, drifting across (spec §19). */
      .naif-progress__fill--drift {
        width: 30%;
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
        .naif-progress__fill--drift {
          width: 100%;
          opacity: 0.4;
          animation: none;
        }
      }

      /* Under it, quiet: what is being done now, how long is left. */
      .naif-progress__note {
        margin-top: 7px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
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

      /* Forced colours: the track and the fill keep their shape, in the
         system's colours. */
      @media (forced-colors: active) {
        .naif-progress__track,
        .naif-progress__fill {
          forced-color-adjust: none;
        }
        .naif-progress__track {
          background: GrayText;
        }
        .naif-progress__fill {
          background: Highlight;
        }
      }
    `,
  ],
})
export class NaifProgress {
  private readonly locale = inject(LOCALE_ID);

  /** What is being done: the progress bar's name, shown above it. */
  readonly label = input.required<string>();
  /** The share done, 0–100; `null` when it is not known (the line drifts). */
  readonly value = input<number | null | undefined>(null);
  /** The share in other words, shown and said with it: "1.2 GB of 4.0 GB". */
  readonly valueText = input('');
  /** A quiet line under it: the step under way, the time left. */
  readonly note = input('');
  /** A 56px line and the share after it, for a row; the name is said, not shown. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** The surface it sits on: `sheet` (default) or `ground`. */
  readonly surface = input<NaifMeterSurface>('sheet');

  protected readonly noteId = `naif-progress-${nextNote++}-note`;

  protected readonly known = computed(() => {
    const value = this.value();
    return typeof value === 'number' && Number.isFinite(value);
  });
  protected readonly percent = computed(() =>
    this.known() ? Math.max(0, Math.min(100, this.value() as number)) : 0,
  );
  private readonly number = computed(
    () => new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }),
  );
  protected readonly formatted = computed(() => this.number().format(this.percent()));
  /** The widest share, whose room a row keeps. */
  protected readonly whole = computed(() => this.number().format(100));
  protected readonly spoken = computed(() => {
    const text = this.valueText();
    if (!text) return null;
    return this.known() ? `${this.formatted()}%, ${text}` : text;
  });
}
