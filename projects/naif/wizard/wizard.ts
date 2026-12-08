import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  Provider,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  LOCALE_ID,
  input,
  linkedSignal,
  model,
  output,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifModal, NaifModalFooter } from '@akcelik/naif/modal';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { ɵNAIF_STEP_STYLES as NAIF_STEP_STYLES, ɵnaifWarn as naifWarn } from '@akcelik/naif/core';

/** A boolean input that also says whether it was given at all. */
const optionalBoolean = (value: unknown): boolean | undefined =>
  value === undefined || value === null ? undefined : booleanAttribute(value);

/**
 * One step of a wizard (UIStruct `strct-step`): its name in the list and
 * over the pane, a short line under the name, and whether the wizard may go
 * on from it.
 *
 *   <naif-step label="General" description="Name and type"
 *              [canAdvance]="form.controls.name.valid">
 *     …fields…
 *   </naif-step>
 *
 * Its content is made once, with the wizard, and kept: a step that is not
 * open is hidden, not removed, so what was typed in it stays (UIStruct: a
 * body under `@if` came up empty when its step opened later). A step that
 * does not apply is left out with `@if` round the whole step, or marked
 * `skipped` where the list should still show it.
 */
@Component({
  selector: 'naif-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-wizard-step',
    '[attr.hidden]': 'active() ? null : ""',
  },
})
export class NaifStep {
  private readonly wizard = inject(NaifWizard, { optional: true });

  /** Its name: in the list of steps, and as the pane's heading. */
  readonly label = input.required<string>();
  /** A short line under the name: "Name and type". */
  readonly description = input('');
  /** The wizard may go on from here; while false, Next says why and does nothing. */
  readonly canAdvance = input(true, { transform: booleanAttribute });
  /** Why it cannot go on, when `canAdvance` is false. Empty: "Complete General first". */
  readonly blockedReason = input('');
  /**
   * The path taken left this step out: it is drawn neither passed nor open,
   * its name struck through, it does not open from the list, and a screen
   * reader hears "Validate, skipped". A wizard with branches does not mark
   * a validation it did not make as done.
   */
  readonly skipped = input(false, { transform: booleanAttribute });

  /** The step the wizard stands on. */
  readonly active = computed(() => this.wizard?.openStep() === this);
}

/**
 * What the wizard so far amounts to, beside its steps: a live summary
 * (UIStruct `[strctWizardAside]`).
 *
 *   <naif-property-sheet naifWizardAside … />
 */
@Directive({ selector: '[naifWizardAside]' })
export class NaifWizardAside {}

/** The two ways a wizard lays its steps out. */
export type NaifWizardOrientation = 'horizontal' | 'vertical';

/**
 * Wizard defaults an app states once (UIStruct `StrctWizardDefaults`):
 *
 *   providers: [provideNaifWizardDefaults({ orientation: 'horizontal' })]
 *
 * A wizard's own `orientation` (or `vertical`) still wins.
 */
export interface NaifWizardDefaults {
  /** How every wizard lays its steps out; `vertical` unless said. */
  orientation?: NaifWizardOrientation;
  /** UIStruct's name for {@link orientation}: `true` is `vertical`, `false` `horizontal`. */
  vertical?: boolean;
}

/** Where `provideNaifWizardDefaults` puts the defaults. */
export const NAIF_WIZARD_DEFAULTS = new InjectionToken<NaifWizardDefaults>('NAIF_WIZARD_DEFAULTS');

/** The wizard defaults for everything under this injector. */
export function provideNaifWizardDefaults(defaults: NaifWizardDefaults): Provider {
  return { provide: NAIF_WIZARD_DEFAULTS, useValue: defaults };
}

/**
 * A wizard (decision K-38; UIStruct `strct-wizard`): a task done in steps,
 * one pane at a time, most often as the whole of a wide dialog.
 *
 *   <naif-modal #dlg title="New virtual switch" size="lg" [(open)]="adding">
 *     <naif-wizard finishLabel="Create switch" [submitting]="saving()" (finished)="create(dlg)">
 *       <naif-step label="General" description="Name and type"
 *                  [canAdvance]="name().length > 0"> … </naif-step>
 *       <naif-step label="Uplinks" description="Adapters and teaming"> … </naif-step>
 *       <naif-step label="Review"> … </naif-step>
 *     </naif-wizard>
 *   </naif-modal>
 *
 * - **The list** of steps stands at the start (`orientation="vertical"`,
 *   the default): each step's number, name and line; the one open carries
 *   the accent's 2 px mark, a passed one a check, a skipped one a dash and
 *   its name struck through. A step already reached opens with a press; one
 *   ahead does not. `orientation="horizontal"` sets the list in a row over
 *   the pane, the open step's mark under it. Where the wizard is narrower
 *   than 560 px the list gives way to the count over the pane ("Step 2 of 4").
 * - **A title** (`title`) heads the vertical list, with how far the wizard
 *   has got: a 2 px line and "2/5 completed". It is for a wizard that is
 *   the surface itself (`flush` in a `chromeless` modal), whose dialog has no
 *   head; a dialog's own title is enough otherwise.
 * - **The pane** shows the open step under its name (`contentHeader`).
 *   Content of every step is kept: going back finds what was typed.
 *   Whatever else the wizard holds — not a step, not the aside — stands in
 *   the pane on every step, where it is written among the steps: a note
 *   that holds for the whole task (UIStruct's default slot).
 * - **The footer** is the dialog's band: Cancel, Back (past the first
 *   step), then Next — on the last step the action, named by `finishLabel`
 *   ("Create switch"). Next that cannot go on is unavailable with its reason
 *   (`canAdvance`, `blockedReason`); the action waits for every step. In a
 *   dialog the footer holds the foot of the body while it scrolls.
 * - **Cancel** shows in a dialog, or wherever `cancelable` says so; it
 *   emits `cancelled` and closes the dialog with `cancel`.
 * - **Finishing:** the action emits `finished`; the page sends, binds
 *   `submitting` while it waits — the action runs its line, Back and the
 *   list wait — and closes the dialog with `close('action')` when done.
 * - **Focus:** a move by Next, Back or the list takes the focus to the new
 *   step's heading, so a screen reader says where it is and Tab goes on into
 *   the step. `current` set by the page moves nothing — unless the focus was
 *   in the step it hid; then it goes to the new step's heading.
 * - A `naifWizardAside` element stands beside the pane (under it where
 *   there is no room), under the words' "Summary".
 * - **On a page**, outside a dialog, the wizard is a framed sheet of its
 *   own; `flush` takes the frame away and fills its host.
 */
@Component({
  selector: 'naif-wizard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifModalFooter, NgTemplateOutlet],
  template: `
    <div class="naif-wizard__frame" [class.naif-wizard__frame--summary]="aside()">
      <div class="naif-wizard__rail">
        @if (isVertical() && title()) {
          <div class="naif-wizard__head">
            <div class="naif-wizard__title naif-wiz__vtitle">{{ title() }}</div>
            <div class="naif-wizard__progress" aria-hidden="true">
              <span class="naif-wizard__progress-fill" [style.inline-size.%]="progress()"></span>
            </div>
            <div class="naif-wizard__completed">{{ completed() }}</div>
          </div>
        }
        <nav class="naif-wizard__nav" [attr.aria-label]="stepsLabel() || words.steps">
          <ol class="naif-wizard__steps">
            @for (step of steps(); track step; let i = $index) {
              <li class="naif-wizard__item">
                @if (i !== current() && i <= reach() && !submitting() && !step.skipped()) {
                  <button
                    type="button"
                    class="naif-wizard__step naif-step"
                    [class.naif-wizard__step--done]="i < reach()"
                    [class.naif-step--done]="i < reach()"
                    (click)="goTo(i)"
                  >
                    <ng-container
                      *ngTemplateOutlet="face; context: { $implicit: step, index: i }"
                    />
                  </button>
                } @else {
                  <span
                    class="naif-wizard__step naif-step"
                    [class.naif-wizard__step--current]="i === current()"
                    [class.naif-step--current]="i === current()"
                    [class.naif-wizard__step--done]="done(step, i)"
                    [class.naif-step--done]="done(step, i)"
                    [class.naif-wizard__step--skipped]="step.skipped() && i !== current()"
                    [attr.aria-current]="i === current() ? 'step' : null"
                  >
                    <ng-container
                      *ngTemplateOutlet="face; context: { $implicit: step, index: i }"
                    />
                  </span>
                }
              </li>
            }
          </ol>
        </nav>
      </div>
      <ng-template #face let-step let-i="index">
        @if (step.skipped() && i !== current()) {
          <naif-icon class="naif-wizard__mark naif-step__mark" name="minus" [size]="14" />
          <span
            class="naif-wizard__name naif-step__name"
            [class.naif-wiz__vlabel]="isVertical()"
            aria-hidden="true"
            >{{ step.label() }}</span
          >
          <span class="naif-wizard__sr">{{ step.label() }}, {{ skippedWord() }}</span>
        } @else if (done(step, i)) {
          <naif-icon class="naif-wizard__mark naif-step__mark" name="check" [size]="14" />
          <span
            class="naif-wizard__name naif-step__name"
            [class.naif-wiz__vlabel]="isVertical()"
            aria-hidden="true"
            >{{ step.label() }}</span
          >
          <span class="naif-wizard__sr">{{ words.stepDone(step.label()) }}</span>
        } @else {
          <span
            class="naif-wizard__mark naif-wizard__num naif-step__mark naif-step__num"
            aria-hidden="true"
            >{{ number(i + 1) }}</span
          >
          <span class="naif-wizard__name naif-step__name" [class.naif-wiz__vlabel]="isVertical()">{{
            step.label()
          }}</span>
        }
        @if (step.description()) {
          <span class="naif-wizard__line naif-step__line">{{ step.description() }}</span>
        }
      </ng-template>

      <div class="naif-wizard__pane" tabindex="-1">
        <div class="naif-wizard__count" [attr.lang]="words.lang">{{ count() }}</div>
        @if (contentHeader()) {
          @switch (level()) {
            @case (2) {
              <h2 class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h2>
            }
            @case (4) {
              <h4 class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h4>
            }
            @case (5) {
              <h5 class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h5>
            }
            @case (6) {
              <h6 class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h6>
            }
            @default {
              <h3 class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h3>
            }
          }
          @if (openStep()?.description(); as line) {
            <div class="naif-wizard__lede">{{ line }}</div>
          }
        }
        <div class="naif-wizard__content naif-wiz__content"><ng-content /></div>
      </div>

      @if (aside()) {
        <aside class="naif-wizard__summary" [attr.aria-labelledby]="summaryId">
          <div class="naif-wizard__summary-label" [id]="summaryId" [attr.lang]="words.lang">
            {{ words.summary }}
          </div>
          <ng-content select="[naifWizardAside]" />
        </aside>
      }
    </div>

    <naif-modal-footer class="naif-wiz__foot" [description]="description()">
      @if (showCancel()) {
        <button naif-button variant="flat" (click)="cancel()">
          {{ cancelLabel() || words.cancel }}
        </button>
      }
      @if (current() > 0) {
        <button
          naif-button
          [disabled]="submitting()"
          [disabledReason]="submitting() ? submittingLabel() || words.submitting : ''"
          (click)="back()"
        >
          {{ backLabel() || words.back }}
        </button>
      }
      <button
        naif-button
        variant="primary"
        [loading]="last() && submitting()"
        [disabled]="!!held()"
        [disabledReason]="held()"
        (click)="forward()"
      >
        {{ forwardLabel() }}
      </button>
    </naif-modal-footer>
  `,
  host: {
    class: 'naif-wizard',
    '[attr.title]': 'null',
    '[class.naif-wizard--page]': '!dialog && !flush()',
    '[class.naif-wizard--flush]': 'flush()',
    '[class.naif-wizard--horizontal]': '!isVertical()',
    '(focusin)': 'onFocusin($event)',
  },
  styles: [
    NAIF_STEP_STYLES,
    `
      /* The wizard is its own container: the list stands beside the pane
       only where there is room for both. */
      .naif-wizard {
        display: block;
        container: naif-wizard / inline-size;
      }
      .naif-wizard__frame {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        align-items: start;
        margin-bottom: 18px;
      }
      /* On a page the wizard is a sheet of its own, set off by its shadow
       with no frame (K-80), the footer's band at its foot; in a dialog the
       dialog is the sheet. */
      .naif-wizard--page {
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        box-shadow: var(--nf-sheet-shadow);
      }
      .naif-wizard--page > .naif-wizard__frame,
      .naif-wizard--flush > .naif-wizard__frame {
        padding: 18px 20px 0;
      }
      /* Flush: the wizard is the surface — no frame of its own, its host's
       height, the footer at the foot. */
      .naif-wizard--flush {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }
      .naif-wizard--flush > .naif-wizard__frame {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
      }

      /* The list: hidden where it would crowd the pane; the count says it. */
      .naif-wizard__rail {
        display: none;
      }
      .naif-wizard__steps {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* The title over the list, and how far the wizard has got: a meter's
       2 px line and its words. */
      .naif-wizard__head {
        padding-inline: 14px 12px;
        padding-bottom: 12px;
      }
      .naif-wizard__title {
        margin-bottom: 10px;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
      }
      .naif-wizard__progress {
        height: var(--nf-meter);
        background: var(--nf-line-divider);
      }
      .naif-wizard__progress-fill {
        display: block;
        height: 100%;
        background: var(--nf-text-primary);
      }
      .naif-wizard__completed {
        margin-top: 6px;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        color: var(--nf-text-tertiary);
      }
      /* A step: the face every list of steps shares (core's NAIF_STEP_STYLES:
       mark, name, line; the open one's 2 px mark), as a full-width item. */
      .naif-wizard__step {
        width: 100%;
        margin: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
      }
      button.naif-wizard__step {
        cursor: pointer;
      }
      /* A step the path left out: its name struck through, in the third ink. */
      .naif-wizard__step--skipped {
        color: var(--nf-text-tertiary);
      }
      .naif-wizard__step--skipped .naif-wizard__name {
        text-decoration: line-through;
      }
      /* A step that opens: the hover tone, at once; the focus halo turned in,
       as every item inside a sheet (K-14). */
      button.naif-wizard__step:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
        color: var(--nf-text-primary);
      }
      button.naif-wizard__step:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-wizard__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* The pane: the count as a LABEL, the step's name, its line, the step. */
      .naif-wizard__pane {
        min-width: 0;
      }
      .naif-wizard__pane:focus {
        outline: 1px solid transparent;
      }
      .naif-wizard__count {
        margin-bottom: 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-wizard__heading {
        margin: 0;
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        color: var(--nf-text-primary);
      }
      /* A place the focus is taken to, not a control: no halo. */
      .naif-wizard__heading:focus {
        outline: 1px solid transparent;
        box-shadow: none;
      }
      .naif-wizard__lede {
        margin-top: 4px;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-secondary);
      }
      /* The content: the open step and whatever else the wizard holds, in
         the order written, 18 px apart; a hidden step takes no room. */
      .naif-wizard__content {
        display: flex;
        flex-direction: column;
        gap: 18px;
        margin-top: 18px;
      }
      .naif-wizard-step {
        display: block;
      }
      .naif-wizard-step[hidden] {
        display: none;
      }

      /* The summary: under the pane, past a divider; beside it where there is
       room. */
      .naif-wizard__summary {
        min-width: 0;
        margin-top: 18px;
        padding-top: 18px;
        border-top: 1px solid var(--nf-line-divider);
      }
      .naif-wizard__summary-label {
        margin-bottom: 10px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }

      @container naif-wizard (width >= 560px) {
        .naif-wizard__frame {
          grid-template-columns: 200px minmax(0, 1fr);
          column-gap: 24px;
        }
        /* The list runs the frame's height with its divider; its steps stay
         in view while a long step scrolls. */
        .naif-wizard__rail {
          display: block;
          grid-row: span 2;
          align-self: stretch;
          border-inline-end: 1px solid var(--nf-line-divider);
        }
        .naif-wizard__nav {
          position: sticky;
          top: 0;
        }
        .naif-wizard__summary {
          grid-column: 2;
        }
        /* Horizontal: the list in a row over the pane, a divider under it;
         each step its name, the open one's mark under it as the open tab's. */
        .naif-wizard--horizontal .naif-wizard__frame {
          grid-template-columns: minmax(0, 1fr);
        }
        .naif-wizard--horizontal .naif-wizard__rail {
          grid-row: auto;
          margin-bottom: 18px;
          border-inline-end: 0;
          border-bottom: 1px solid var(--nf-line-divider);
        }
        .naif-wizard--horizontal .naif-wizard__nav {
          position: static;
        }
        .naif-wizard--horizontal .naif-wizard__steps {
          display: flex;
        }
        .naif-wizard--horizontal .naif-wizard__item {
          flex: 1 1 0;
          min-width: 0;
        }
        .naif-wizard--horizontal .naif-wizard__line {
          display: none;
        }
        .naif-wizard--horizontal .naif-step--current::before {
          inset-block: auto 0;
          inset-inline: 0;
          width: auto;
          height: var(--nf-mark);
        }
        .naif-wizard--horizontal .naif-wizard__summary {
          grid-column: 1;
        }
      }
      @container naif-wizard (width >= 780px) {
        .naif-wizard__frame--summary {
          grid-template-columns: 200px minmax(0, 1fr) 220px;
        }
        .naif-wizard__frame--summary .naif-wizard__rail {
          grid-row: auto;
        }
        .naif-wizard__summary {
          grid-column: 3;
          align-self: stretch;
          margin-top: 0;
          padding-top: 0;
          padding-inline-start: 20px;
          border-top: 0;
          border-inline-start: 1px solid var(--nf-line-divider);
        }
        .naif-wizard--horizontal .naif-wizard__frame--summary {
          grid-template-columns: minmax(0, 1fr) 220px;
        }
        .naif-wizard--horizontal .naif-wizard__frame--summary .naif-wizard__rail {
          grid-column: 1 / -1;
        }
        .naif-wizard--horizontal .naif-wizard__summary {
          grid-column: 2;
        }
      }

      @media (forced-colors: active) {
        /* The shadow is gone: a page wizard takes a frame in the text colour. */
        .naif-wizard--page {
          border-color: CanvasText;
        }
        button.naif-wizard__step:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid Highlight;
        }
        .naif-wizard__progress {
          outline: 1px solid CanvasText;
        }
        .naif-wizard__progress-fill {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NaifWizard {
  private static seq = 0;
  private readonly injector = inject(Injector);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly defaults = inject(NAIF_WIZARD_DEFAULTS, { optional: true });
  protected readonly words = inject(NAIF_TEXT);
  /** The dialog the wizard is the body of, if any: its Cancel closes it. */
  protected readonly dialog = inject(NaifModal, { optional: true });
  protected readonly summaryId = `naif-wizard-${NaifWizard.seq++}-summary`;

  /** The open step, from 0; bind `[(current)]` to follow or set it. */
  readonly current = model(0);
  /**
   * How the steps are laid out: `vertical`, a list at the start (the
   * default), or `horizontal`, a row over the pane. Unset: the app's
   * `provideNaifWizardDefaults`, else `vertical`.
   */
  readonly orientation = input<NaifWizardOrientation | undefined>(undefined);
  /** UIStruct's name for {@link orientation}: `true` is `vertical`, `false` `horizontal`. */
  readonly vertical = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  });
  /** The wizard is the surface: no frame of its own, and its host's height (pair with a `chromeless` modal). */
  readonly flush = input(false, { transform: booleanAttribute });
  /** A title over the vertical list, with how far the wizard has got. */
  readonly title = input('');
  /** Name the pane after the open step: its label as a heading, its description under it. */
  readonly contentHeader = input(true, { transform: booleanAttribute });
  /**
   * The action on the last step, by its name: "Create switch" (§17). Empty:
   * the words' "Finish", and a word in development that the action has no name.
   */
  readonly finishLabel = input('');
  /** Back's words. Empty: the words' "Back". */
  readonly backLabel = input('');
  /** Next's words. Empty: the words' "Next". */
  readonly nextLabel = input('');
  /** Cancel's words. Empty: the words' "Cancel". */
  readonly cancelLabel = input('');
  /** The action's words while `submitting`. Empty: the action keeps its name and runs its line. */
  readonly submittingLabel = input('');
  /** The word after the count under the title: "2/5 {progressLabel}". Empty: "completed". */
  readonly progressLabel = input('');
  /** The list's name. Empty: the words' "Steps". */
  readonly stepsLabel = input('');
  /** The word a skipped step is read with: "Validate, skipped". Empty: the words' "skipped". */
  readonly skippedLabel = input('');
  /** The action has been sent and is awaited: it runs its line, Back and the list wait. */
  readonly submitting = input(false, { transform: booleanAttribute });
  /** Show Cancel. Unset: in a dialog, yes; on a page, no. */
  readonly cancelable = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  });
  /** A short line at the footer's start: "Recorded in the audit log". */
  readonly description = input('');
  /** The level of the open step's heading; 3 under a dialog's own. */
  readonly level = input<NaifHeadingLevel>(3);

  /** The action was chosen on the last step, every step able to go on. */
  readonly finished = output<void>();
  /** Cancel was pressed. */
  readonly cancelled = output<void>();
  /** The open step after a move by Back, Next or the list. */
  readonly stepChange = output<number>();

  /** The steps, in order. */
  readonly steps = contentChildren(NaifStep);
  protected readonly aside = contentChild(NaifWizardAside);

  /** The layout drawn: the wizard's own word, its UIStruct name, the app's default. */
  protected readonly isVertical = computed(() => {
    const own = this.orientation();
    if (own) return own === 'vertical';
    const legacy = this.vertical();
    if (legacy !== undefined) return legacy;
    const d = this.defaults;
    if (d?.orientation) return d.orientation === 'vertical';
    return d?.vertical ?? true;
  });

  /** The furthest step the wizard has stood on, by any way. */
  private readonly furthest = linkedSignal<number, number>({
    source: this.current,
    computation: (current, previous) => Math.max(current, previous?.value ?? current),
  });

  /** @internal The step open, if `current` names one. */
  readonly openStep = computed(() => this.steps()[this.current()]);
  protected readonly openLabel = computed(() => this.openStep()?.label() ?? '');
  protected readonly last = computed(() => this.current() >= this.steps().length - 1);
  /** The furthest step the list opens: reached, with every step before it able to go on. */
  protected readonly reach = computed(() => {
    const steps = this.steps();
    const far = Math.min(this.furthest(), steps.length - 1);
    let i = 0;
    while (i < far && steps[i].canAdvance()) i++;
    return i;
  });
  protected readonly count = computed(() =>
    this.words.stepOf(this.number(this.current() + 1), this.number(this.steps().length)),
  );
  /** How far the wizard has got: the furthest step stood on, of all. */
  protected readonly progress = computed(() => {
    const n = this.steps().length;
    return n ? (Math.min(this.furthest() + 1, n) / n) * 100 : 0;
  });
  protected readonly completed = computed(() => {
    const done = this.number(Math.min(this.furthest() + 1, this.steps().length));
    const all = this.number(this.steps().length);
    const word = this.progressLabel();
    return word ? `${done}/${all} ${word}` : this.words.stepsCompleted(done, all);
  });
  protected readonly skippedWord = computed(
    () => this.skippedLabel() || this.words.stepState.skipped,
  );
  protected readonly showCancel = computed(() => this.cancelable() ?? !!this.dialog);
  protected readonly forwardLabel = computed(() => {
    if (!this.last()) return this.nextLabel() || this.words.next;
    if (this.submitting() && this.submittingLabel()) return this.submittingLabel();
    return this.finishLabel() || this.words.finish;
  });
  /** Why Next (or the action) cannot go on: '' when it can. */
  protected readonly held = computed(() => {
    if (this.submitting()) return '';
    const steps = this.steps();
    const stop = this.last()
      ? steps.find((s) => !s.canAdvance() && !s.skipped())
      : this.openStep()?.canAdvance() === false
        ? this.openStep()
        : undefined;
    return stop ? stop.blockedReason() || this.words.incomplete(stop.label()) : '';
  });

  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  protected number(n: number): string {
    return this.numbers.format(n);
  }

  /** A move the wizard's own controls made: it takes the focus to the heading itself. */
  private selfMove = false;
  /** The focus was last in a step's content. */
  private focusInStep = false;

  constructor() {
    // The page moved the wizard while the focus was in the step it hides:
    // the focus goes to the new step's heading, not to <body>.
    let first = true;
    effect(() => {
      this.current();
      untracked(() => {
        const mine = this.selfMove;
        this.selfMove = false;
        if (first) {
          first = false;
          return;
        }
        if (mine || !this.focusInStep) return;
        afterNextRender(
          () => {
            const active = this.doc.activeElement;
            const lost =
              !active || active === this.doc.body || !!active.closest('.naif-wizard-step[hidden]');
            if (lost) this.focusCurrentTitle();
          },
          { injector: this.injector },
        );
      });
    });
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      afterNextRender(() => {
        if (!this.finishLabel())
          naifWarn(
            'naif-wizard',
            'The wizard has no finishLabel, so its last step says "Finish". Name the action ' +
              '("Create VM"), as a dialog names it (§17).',
          );
      });
  }

  /** Whether step `i` is drawn passed: behind the reach, not open, not skipped. */
  protected done(step: NaifStep, i: number): boolean {
    return i !== this.current() && i < this.reach() && !step.skipped();
  }

  /**
   * Put the focus on the open step's heading — or on the pane, when there is
   * no heading (`contentHeader` off). The wizard does it after its own moves,
   * and after the page's when the focus was in the step it hid; call it after
   * any other move that takes the focused element away.
   */
  focusCurrentTitle(): void {
    const target =
      this.host.querySelector<HTMLElement>('.naif-wizard__heading') ??
      this.host.querySelector<HTMLElement>('.naif-wizard__pane');
    target?.focus();
  }

  /** Go on to the next step, if the open one may. */
  next(): void {
    if (this.submitting() || this.last() || this.openStep()?.canAdvance() === false) return;
    this.go(this.current() + 1);
  }

  /** Go back a step. */
  back(): void {
    if (this.current() > 0) this.go(this.current() - 1);
  }

  /** Open a step already reached, as the list does; never one ahead, never a skipped one. */
  goTo(index: number): void {
    if (index < 0 || index > this.reach() || this.steps()[index]?.skipped()) return;
    this.go(index);
  }

  /** Choose the action, as the last step's button does, if every step may go on. */
  finish(): void {
    if (this.last() && !this.submitting() && !this.held()) this.finished.emit();
  }

  /** Next, or the action on the last step. */
  protected forward(): void {
    if (this.last()) this.finish();
    else this.next();
  }

  protected cancel(): void {
    this.cancelled.emit();
    this.dialog?.close('cancel');
  }

  protected onFocusin(event: FocusEvent): void {
    const target = event.target;
    this.focusInStep = target instanceof Element && !!target.closest('.naif-wizard-step');
  }

  /** Open step `i`, by the wizard's own controls; the focus goes to its heading. */
  private go(i: number): void {
    if (this.submitting() || i < 0 || i >= this.steps().length || i === this.current()) return;
    this.selfMove = true;
    this.current.set(i);
    this.stepChange.emit(i);
    afterNextRender(() => this.focusCurrentTitle(), { injector: this.injector });
  }
}
