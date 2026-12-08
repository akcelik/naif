import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  LOCALE_ID,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
} from '@angular/core';
import { ɵNAIF_STEP_STYLES as NAIF_STEP_STYLES } from '@akcelik/naif/core';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT, NaifText } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** Where one step of a watched process has got to. */
export type NaifStepPhase =
  'planned' | 'pending' | 'active' | 'done' | 'failed' | 'skipped' | 'blocked';

/** One step of a process the user watches rather than drives. */
export interface NaifStepState {
  id: string;
  label: string;
  state: NaifStepPhase;
  /** Shown on a card; a tooltip on the other looks. */
  description?: string;
}

/** The words a step's state is read with; `NaifText.stepState` gives them by default. */
export type NaifStepsLabels = NaifText['stepState'];

/**
 * A step's own action, for `variant="cards"`. The template's context is
 * the step:
 *
 *   <ng-template naifStepAction let-step>
 *     <button naif-button size="sm" (click)="run(step)">Run</button>
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[naifStepAction]' })
export class NaifStepAction {}

/**
 * A process the user watches rather than drives (UIStruct `strct-steps`,
 * decision K-54): an update run on a host (Check → Download → Install →
 * Verify), a numbered method. A wizard's list is the wrong control — the
 * user did not start each step and cannot go back to one — and a ledger is
 * history. Neither says "skipped" or "blocked".
 *
 *   <naif-steps [steps]="run" label="Update HV-DC2-N04" />
 *   <naif-steps [steps]="method" variant="cards" />
 *
 * - **Every look says the state by a shape and a word**, never by colour
 *   alone: done a check, failed the critical mark, blocked the warning,
 *   skipped a dash and its name struck through, under way the accent's dot,
 *   not yet a ring; the state's word follows each name for a screen reader.
 *   Colour is the state's (spec §9): the words stay neutral while all is
 *   well, take the state's colour past it, the accent while under way.
 * - `pills` (the default): a line of marks and names joined by 1 px rules,
 *   wrapping where it must. No plate: a step is not a control.
 * - `vertical`, and `cards`: the wizard's face, drawn once for both
 *   (K-38) — the mark's column, the name, a line; the step under way
 *   carries the accent's 2 px mark at its start. A card is a sheet closed by
 *   the frame, with its description and its action (`naifStepAction`).
 * - `dots`: status dots for a long run; the names are read, not shown.
 * - `rail`: one 2 px segment a step, equal widths, the names under — a
 *   meter's line. Done, failed and blocked fill it in their state's colour;
 *   the step under way runs the loading line in it, so it is told from
 *   done without its colour; skipped is dashed. `names="none"` keeps the
 *   names for a reader only, under a shared row of names drawn with
 *   `names="only"` (the same grid, no segments, no state).
 * - The `ol` is named by `label`; the step under way is `aria-current="step"`.
 */
@Component({
  selector: 'naif-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifIcon, NaifTooltip],
  template: `
    <ol class="naif-steps__list" [attr.aria-label]="label() || null">
      @for (step of steps(); track step.id; let i = $index) {
        <li
          class="naif-steps__step"
          [class.naif-step]="faced()"
          [class.naif-step--current]="faced() && step.state === 'active'"
          [class.naif-step--done]="faced() && step.state === 'done'"
          [attr.data-state]="step.state"
          [attr.aria-current]="step.state === 'active' && !namesOnly() ? 'step' : null"
          [attr.tabindex]="tipOf(step) ? 0 : null"
          [naifTooltip]="tipOf(step)"
        >
          @if (look() === 'rail' && !namesOnly()) {
            <span class="naif-steps__bar" aria-hidden="true"></span>
          }
          @if (look() !== 'rail') {
            <span class="naif-steps__marker naif-step__mark" aria-hidden="true">
              @if (look() !== 'dots') {
                @switch (step.state) {
                  @case ('done') {
                    <naif-icon name="check" [size]="14" />
                  }
                  @case ('failed') {
                    <naif-icon name="critical" [size]="14" />
                  }
                  @case ('blocked') {
                    <naif-icon name="warning" [size]="14" />
                  }
                  @case ('skipped') {
                    <naif-icon name="minus" [size]="14" />
                  }
                  @default {
                    @if (numbered() || look() === 'cards') {
                      <span class="naif-step__num">{{ number(i + 1) }}</span>
                    } @else {
                      <span class="naif-steps__dot"></span>
                    }
                  }
                }
              }
            </span>
          }
          <span class="naif-steps__text">
            <span class="naif-steps__label naif-step__name">{{ step.label }}</span>
            @if (look() === 'cards' && step.description) {
              <span class="naif-steps__desc naif-step__line">{{ step.description }}</span>
            }
          </span>
          @if (actionTpl(); as tpl) {
            <span class="naif-steps__action">
              <ng-container
                [ngTemplateOutlet]="tpl"
                [ngTemplateOutletContext]="{ $implicit: step, step }"
              />
            </span>
          }
          @if (!namesOnly()) {
            <span class="naif-steps__sr">{{ stateWord(step.state) }}</span>
          }
        </li>
      }
    </ol>
  `,
  host: {
    class: 'naif-steps',
    '[class.naif-steps--pills]': "look() === 'pills'",
    '[class.naif-steps--joined]':
      "(look() === 'pills' && orientation() !== 'vertical') || look() === 'dots'",
    '[class.naif-steps--dots]': "look() === 'dots'",
    '[class.naif-steps--rail]': "look() === 'rail'",
    '[class.naif-steps--rail-quiet]': "look() === 'rail' && names() === 'none'",
    '[class.naif-steps--rail-names]': 'namesOnly()',
    '[class.naif-steps--cards]': "look() === 'cards'",
    '[class.naif-steps--vertical]': "orientation() === 'vertical'",
    '[class.naif-steps--numbered]': 'numbered()',
    '[class.naif-steps--dense]': 'dense()',
    '[class.naif-steps--wrap]': 'wrap()',
  },
  styles: [
    NAIF_STEP_STYLES,
    `
      .naif-steps {
        display: block;
        min-width: 0;
        --naif-steps-ink: var(--nf-text-primary);
        --naif-steps-mark: var(--nf-text-tertiary);
      }
      .naif-steps__list {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .naif-steps--vertical .naif-steps__list {
        flex-direction: column;
        flex-wrap: nowrap;
        align-items: stretch;
        gap: 0;
      }

      /* What each state says: the mark's colour and the words' (spec §9). */
      .naif-steps__step[data-state='done'] {
        --naif-steps-mark: var(--nf-status-ok);
      }
      .naif-steps__step[data-state='active'] {
        --naif-steps-ink: var(--nf-accent);
        --naif-steps-mark: var(--nf-accent);
      }
      .naif-steps__step[data-state='failed'] {
        --naif-steps-ink: var(--nf-status-critical);
        --naif-steps-mark: var(--nf-status-critical);
      }
      .naif-steps__step[data-state='blocked'] {
        --naif-steps-ink: var(--nf-status-watch);
        --naif-steps-mark: var(--nf-status-watch);
      }
      .naif-steps__step[data-state='skipped'],
      .naif-steps__step[data-state='pending'] {
        --naif-steps-ink: var(--nf-text-tertiary);
      }
      .naif-steps__step[data-state='planned'] {
        --naif-steps-mark: var(--nf-text-secondary);
      }
      .naif-steps__step:is([data-state='active'], [data-state='failed'], [data-state='blocked'])
        .naif-steps__label {
        font-weight: 500;
      }
      .naif-steps__step[data-state='skipped'] .naif-steps__label {
        text-decoration: line-through;
      }

      /* pills: marks and names on a line, joined by a rule. */
      .naif-steps__step {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        color: var(--naif-steps-ink);
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
      }
      .naif-steps--dense .naif-steps__step {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-steps--joined {
        --naif-steps-rule: 16px;
        --naif-steps-join: calc(var(--naif-steps-rule) + 2px);
      }
      .naif-steps--joined.naif-steps--dense {
        --naif-steps-rule: 10px;
      }
      .naif-steps--joined .naif-steps__step + .naif-steps__step::before {
        content: '';
        flex: none;
        width: var(--naif-steps-rule);
        margin-inline-end: 2px;
        border-top: 1px solid var(--nf-line-rule);
      }
      .naif-steps__marker {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        min-width: 14px;
        color: var(--naif-steps-mark);
      }
      .naif-steps__marker .naif-step__num {
        color: var(--naif-steps-mark);
      }
      .naif-steps__step[data-state='done'] .naif-step__num {
        color: var(--nf-text-secondary);
      }
      /* Under way: the accent's dot; not yet: a ring (spec §9). */
      .naif-steps__dot {
        display: inline-block;
        box-sizing: border-box;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-steps-mark);
      }
      .naif-steps__step[data-state='active'] .naif-steps__dot {
        background: var(--naif-steps-mark);
      }
      .naif-steps__text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .naif-steps__label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-steps--wrap .naif-steps__label {
        overflow: visible;
        text-overflow: clip;
        white-space: normal;
      }
      .naif-steps__action {
        flex: none;
        margin-inline-start: auto;
        padding-inline-start: 8px;
      }
      .naif-steps__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-steps__step:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
      }
      /* A card keeps its shadow under the halo. */
      .naif-steps--cards
        .naif-steps__step.naif-step:is(:focus-visible, [data-naif-state~='focus']) {
        box-shadow: var(--nf-focus-halo), var(--nf-sheet-shadow);
      }
      /* A joined step's halo leaves the rule before it out: it rounds the
         step, not the way to it. */
      .naif-steps--joined
        .naif-steps__step
        + .naif-steps__step:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 0;
        box-shadow: none;
      }
      .naif-steps--joined
        .naif-steps__step
        + .naif-steps__step:is(:focus-visible, [data-naif-state~='focus'])::after {
        content: '';
        position: absolute;
        inset-block: 0;
        inset-inline: var(--naif-steps-join) 0;
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo);
        pointer-events: none;
      }

      /* vertical: the wizard's face, one step a row. */
      .naif-steps--vertical .naif-steps__step.naif-step {
        display: grid;
        color: var(--naif-steps-ink);
      }
      .naif-step .naif-steps__text {
        display: contents;
      }
      .naif-steps__step.naif-step--current {
        --naif-steps-ink: var(--nf-text-primary);
      }

      /* dots: status dots for a long run; the names are read, not shown. */
      .naif-steps--dots .naif-steps__list {
        gap: 4px;
      }
      .naif-steps--dots .naif-steps__step {
        gap: 4px;
      }
      .naif-steps--dots .naif-steps__text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-steps--dots .naif-steps__marker {
        box-sizing: border-box;
        width: var(--nf-dot);
        min-width: 0;
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-steps-mark);
      }
      .naif-steps--dots
        .naif-steps__step:is([data-state='pending'], [data-state='planned'])
        .naif-steps__marker {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--naif-steps-mark);
      }
      .naif-steps--dots .naif-steps__step[data-state='skipped'] .naif-steps__marker {
        height: 0;
        border-radius: 0;
        border-top: 1px solid var(--naif-steps-mark);
        background: transparent;
      }

      /* rail: a meter's 2 px line, one segment a step, the names under. */
      .naif-steps--rail .naif-steps__list {
        display: grid;
        grid-auto-columns: minmax(0, 1fr);
        grid-auto-flow: column;
        align-items: start;
        gap: 0 3px;
      }
      .naif-steps--rail .naif-steps__step {
        display: grid;
        gap: 6px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      .naif-steps__bar {
        position: relative;
        height: var(--nf-meter);
        overflow: hidden;
        background: var(--nf-line-rule);
      }
      .naif-steps__step:is([data-state='done'], [data-state='failed'], [data-state='blocked'])
        .naif-steps__bar {
        background: var(--naif-steps-mark);
      }
      .naif-steps__step[data-state='skipped'] .naif-steps__bar {
        height: 0;
        margin-block: 0.5px;
        background: transparent;
        border-top: 1px dashed var(--nf-line-dashed);
      }
      /* Under way: the loading line runs in its segment. */
      .naif-steps__step[data-state='active'] .naif-steps__bar::after {
        content: '';
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        width: 30%;
        background: var(--nf-accent);
        animation: naif-steps-run var(--nf-motion-loading) infinite;
      }
      .naif-steps__bar:dir(rtl) {
        --naif-ltr: -1;
      }
      @keyframes naif-steps-run {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(334% * var(--naif-ltr, 1)));
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-steps__step[data-state='active'] .naif-steps__bar::after {
          width: 100%;
          opacity: 0.4;
          animation: none;
        }
      }
      .naif-steps--rail .naif-steps__step[data-state='done'] {
        --naif-steps-ink: var(--nf-text-secondary);
      }
      .naif-steps--rail-quiet .naif-steps__text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-steps--rail-names .naif-steps__step {
        --naif-steps-ink: var(--nf-text-secondary);
      }
      .naif-steps--rail-names .naif-steps__label {
        font-weight: 600;
      }

      /* cards: the face on a sheet closed by the frame; the action at its end. */
      .naif-steps--cards .naif-steps__list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
        align-items: stretch;
        gap: var(--nf-object-gap);
      }
      .naif-steps--cards .naif-steps__step.naif-step {
        display: grid;
        grid-template-columns: 20px minmax(0, 1fr) auto;
        align-content: start;
        row-gap: 4px;
        padding: 16px var(--nf-card-pad-x);
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
      }
      .naif-steps--cards .naif-steps__label {
        font-weight: 600;
        white-space: normal;
      }
      .naif-steps--cards .naif-steps__action {
        grid-column: 3;
        grid-row: 1 / span 2;
        align-self: start;
      }

      @media (forced-colors: active) {
        .naif-steps__dot,
        .naif-steps--dots .naif-steps__marker {
          forced-color-adjust: none;
          border: 1px solid CanvasText;
          box-shadow: none;
        }
        .naif-steps__step[data-state='active'] .naif-steps__dot,
        .naif-steps--dots
          .naif-steps__step:not([data-state='pending'], [data-state='planned'])
          .naif-steps__marker {
          background: CanvasText;
        }
        .naif-steps__bar {
          forced-color-adjust: none;
          background: GrayText;
        }
        .naif-steps__step:is([data-state='done'], [data-state='failed'], [data-state='blocked'])
          .naif-steps__bar,
        .naif-steps__step[data-state='active'] .naif-steps__bar::after {
          background: CanvasText;
        }
        .naif-steps--cards .naif-steps__step.naif-step {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifSteps {
  private readonly words = inject(NAIF_TEXT);

  /** The steps, in order. */
  readonly steps = input.required<NaifStepState[]>();
  /**
   * `pills` (the default), `dots` for a long run, `cards` for a numbered
   * method, or `rail` — a segment a step, equal widths, so a run of hosts
   * reads down a column with the names once above it.
   */
  readonly variant = input<'pills' | 'dots' | 'cards' | 'rail' | undefined>(undefined);
  /** UIStruct's name for {@link variant}. */
  readonly appearance = input<'pills' | 'dots' | 'cards' | 'rail' | undefined>(undefined);
  /** The look drawn: `variant`, else `appearance`, else `pills`. */
  protected readonly look = computed(() => this.variant() ?? this.appearance() ?? 'pills');
  /**
   * Where a rail's names go: `under` it, `none` for a rail under a shared
   * row of names, or `only` for that row — the same grid with no segments.
   */
  readonly names = input<'under' | 'none' | 'only'>('under');
  /** `vertical` stacks the steps, a row each, with the wizard's face. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Numbers the steps not yet done (cards always are). */
  readonly numbered = input(false, { transform: booleanAttribute });
  /** Tighter, for a row a host in a long list. */
  readonly dense = input(false, { transform: booleanAttribute });
  /** The list's name: "Update HV-DC2-N04". */
  readonly label = input('');
  /** A long name wraps instead of ending in an ellipsis. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** The state words for this list, over `NaifText.stepState`. */
  readonly labels = input<Partial<NaifStepsLabels>>({});

  /** The shared row of names: no segments, no state to hear. */
  protected readonly namesOnly = computed(() => this.look() === 'rail' && this.names() === 'only');
  /** The looks drawn with the wizard's face. */
  protected readonly faced = computed(
    () => this.look() === 'cards' || (this.look() === 'pills' && this.orientation() === 'vertical'),
  );

  protected readonly actionTpl = contentChild(NaifStepAction, { read: TemplateRef });
  private readonly L = computed<NaifStepsLabels>(() => ({
    ...this.words.stepState,
    ...this.labels(),
  }));

  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  protected number(n: number): string {
    return this.numbers.format(n);
  }

  protected stateWord(state: NaifStepPhase): string {
    return this.L()[state];
  }

  /** A step's description goes in a tooltip, except on a card, where it is written. */
  protected tipOf(step: NaifStepState): string {
    return this.look() === 'cards' ? '' : (step.description ?? '');
  }
}
