import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  LOCALE_ID,
  input,
  linkedSignal,
  model,
  output,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifDialog, NaifDialogFooter } from '@akcelik/naif/dialog';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';

/**
 * One step of a wizard: its name in the list and over the pane, a short line
 * under the name, and whether the wizard may go on from it.
 *
 *   <naif-wizard-step label="General" description="Name and type"
 *                     [canAdvance]="form.controls.name.valid">
 *     …fields…
 *   </naif-wizard-step>
 *
 * Its content is made once, with the wizard, and kept: a step that is not
 * open is hidden, not removed, so what was typed in it stays (UIStruct: a
 * body under `@if` came up empty when its step opened later). A step that
 * does not apply is left out with `@if` round the whole step.
 */
@Component({
  selector: 'naif-wizard-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '<ng-content />',
  host: {
    class: 'naif-wizard-step',
    '[attr.hidden]': 'open() ? null : ""',
  },
})
export class NaifWizardStep {
  private readonly wizard = inject(NaifWizard);

  /** Its name: in the list of steps, and as the pane's heading. */
  readonly label = input.required<string>();
  /** A short line under the name: "Name and type". */
  readonly description = input('');
  /** The wizard may go on from here; while false, Next says why and does nothing. */
  readonly canAdvance = input(true, { transform: booleanAttribute });
  /** Why it cannot go on, when `canAdvance` is false. Empty: "Complete General first". */
  readonly blockedReason = input('');

  /** @internal The step the wizard stands on. */
  readonly open = computed(() => this.wizard.openStep() === this);
}

/**
 * What the wizard so far amounts to, beside its steps: a live summary.
 *
 *   <naif-property-sheet naifWizardSummary … />
 */
@Directive({ selector: '[naifWizardSummary]' })
export class NaifWizardSummary {}

/**
 * A wizard (decision K-38): a task done in steps, one pane at a time, most
 * often as the whole of a wide dialog.
 *
 *   <naif-dialog #dlg heading="New virtual switch" size="l" [(open)]="adding">
 *     <naif-wizard finishLabel="Create switch" [submitting]="saving()" (finished)="create(dlg)">
 *       <naif-wizard-step label="General" description="Name and type"
 *                         [canAdvance]="name().length > 0"> … </naif-wizard-step>
 *       <naif-wizard-step label="Uplinks" description="Adapters and teaming"> … </naif-wizard-step>
 *       <naif-wizard-step label="Review"> … </naif-wizard-step>
 *     </naif-wizard>
 *   </naif-dialog>
 *
 * - **The list** of steps stands at the start: each step's number, name and
 *   line; the one open carries the accent's 2 px mark, a passed one a check.
 *   A step already reached opens with a press; one ahead does not. Where the
 *   wizard is narrower than 560 px the list gives way to the count over the
 *   pane ("Step 2 of 4").
 * - **The pane** shows the open step under its name. Content of every step
 *   is kept: going back finds what was typed.
 * - **The footer** is the dialog's band: Cancel (in a dialog), Back (past the
 *   first step), then Next — on the last step the action, named by
 *   `finishLabel` ("Create switch"), never "Finish". Next that cannot go on
 *   is unavailable with its reason (`canAdvance`, `blockedReason`); the
 *   action waits for every step. In a dialog the footer holds the foot of
 *   the body while it scrolls.
 * - **Finishing:** the action emits `finished`; the page sends, binds
 *   `submitting` while it waits — the action runs its line, Back and the
 *   list wait — and closes the dialog with `close('action')` when done.
 *   Cancel closes the dialog with `cancel`; its `closed` says so.
 * - **Focus:** a move by Next, Back or the list takes the focus to the new
 *   step's heading, so a screen reader says where it is and Tab goes on into
 *   the step. `current` set by the page moves nothing.
 * - A `naifWizardSummary` element stands beside the pane (under it where
 *   there is no room), under the words' "Summary".
 * - **On a page**, outside a dialog, the wizard is a framed sheet of its
 *   own, with no Cancel: the page is left by its own ways.
 */
@Component({
  selector: 'naif-wizard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifDialogFooter, NgTemplateOutlet],
  template: `
    <div class="naif-wizard__frame" [class.naif-wizard__frame--summary]="summary()">
      <nav class="naif-wizard__rail" [attr.aria-label]="words.steps">
        <ol class="naif-wizard__steps">
          @for (step of steps(); track step; let i = $index) {
            <li class="naif-wizard__item">
              @if (i !== current() && i <= reach() && !submitting()) {
                <button
                  type="button"
                  class="naif-wizard__step"
                  [class.naif-wizard__step--done]="i < reach()"
                  (click)="go(i)"
                >
                  <ng-container *ngTemplateOutlet="face; context: { $implicit: step, index: i }" />
                </button>
              } @else {
                <span
                  class="naif-wizard__step"
                  [class.naif-wizard__step--current]="i === current()"
                  [class.naif-wizard__step--done]="i !== current() && i < reach()"
                  [attr.aria-current]="i === current() ? 'step' : null"
                >
                  <ng-container *ngTemplateOutlet="face; context: { $implicit: step, index: i }" />
                </span>
              }
            </li>
          }
        </ol>
      </nav>
      <ng-template #face let-step let-i="index">
        @if (i !== current() && i < reach()) {
          <naif-icon class="naif-wizard__mark" name="check" [size]="14" />
          <span class="naif-wizard__name" aria-hidden="true">{{ step.label() }}</span>
          <span class="naif-wizard__sr">{{ words.stepDone(step.label()) }}</span>
        } @else {
          <span class="naif-wizard__mark naif-wizard__num" aria-hidden="true">{{
            number(i + 1)
          }}</span>
          <span class="naif-wizard__name">{{ step.label() }}</span>
        }
        @if (step.description()) {
          <span class="naif-wizard__line">{{ step.description() }}</span>
        }
      </ng-template>

      <div class="naif-wizard__pane">
        <div class="naif-wizard__count" [attr.lang]="words.lang">{{ count() }}</div>
        @switch (headingLevel()) {
          @case (2) {
            <h2 #heading class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h2>
          }
          @case (4) {
            <h4 #heading class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h4>
          }
          @case (5) {
            <h5 #heading class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h5>
          }
          @case (6) {
            <h6 #heading class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h6>
          }
          @default {
            <h3 #heading class="naif-wizard__heading" tabindex="-1">{{ openLabel() }}</h3>
          }
        }
        @if (openStep()?.description(); as line) {
          <div class="naif-wizard__lede">{{ line }}</div>
        }
        <ng-content select="naif-wizard-step" />
      </div>

      @if (summary()) {
        <aside class="naif-wizard__summary" [attr.aria-labelledby]="summaryId">
          <div class="naif-wizard__summary-label" [id]="summaryId" [attr.lang]="words.lang">
            {{ words.summary }}
          </div>
          <ng-content select="[naifWizardSummary]" />
        </aside>
      }
    </div>

    <naif-dialog-footer [note]="note()">
      @if (dialog) {
        <button naif-button variant="quiet" (click)="dialog.close('cancel')">
          {{ words.cancel }}
        </button>
      }
      @if (current() > 0) {
        <button
          naif-button
          [disabledReason]="submitting() ? words.submitting : ''"
          (click)="go(current() - 1)"
        >
          {{ words.back }}
        </button>
      }
      <button
        naif-button
        variant="primary"
        [busy]="last() && submitting()"
        [disabledReason]="held()"
        (click)="forward()"
      >
        {{ last() ? finishLabel() : words.next }}
      </button>
    </naif-dialog-footer>
  `,
  host: { class: 'naif-wizard', '[class.naif-wizard--page]': '!dialog' },
  styles: `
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
    /* On a page the wizard is a sheet of its own, framed, the footer's band
       at its foot; in a dialog the dialog is the sheet. */
    .naif-wizard--page {
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
    }
    .naif-wizard--page > .naif-wizard__frame {
      padding: 18px 20px 0;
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
    /* A step: its mark (number or check), its name, its line. */
    .naif-wizard__step {
      position: relative;
      display: grid;
      grid-template-columns: 20px minmax(0, 1fr);
      column-gap: 8px;
      width: 100%;
      margin: 0;
      padding-block: 8px;
      padding-inline: 14px 12px;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: var(--nf-text-secondary);
      font: var(--nf-type-body);
      letter-spacing: var(--nf-type-body-tracking);
      text-align: start;
    }
    [data-naif-density='compact'] .naif-wizard__step {
      padding-block: 6px;
    }
    button.naif-wizard__step {
      cursor: pointer;
    }
    .naif-wizard__mark {
      grid-row: 1;
      align-self: center;
      color: var(--nf-text-tertiary);
    }
    .naif-wizard__num {
      font: var(--nf-type-mono);
      letter-spacing: var(--nf-type-mono-tracking);
    }
    .naif-wizard__step--done .naif-wizard__mark {
      color: var(--nf-text-secondary);
    }
    .naif-wizard__name {
      grid-column: 2;
      grid-row: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .naif-wizard__line {
      grid-column: 2;
      min-width: 0;
      font: var(--nf-type-meta);
      letter-spacing: var(--nf-type-meta-tracking);
      color: var(--nf-text-tertiary);
    }
    /* The open step: the first ink at 500, and the accent's 2 px mark at
       its start, drawn by an element so a focus halo and the mark show
       together (as the open tab's). */
    .naif-wizard__step--current {
      color: var(--nf-text-primary);
      font-weight: 500;
    }
    .naif-wizard__step--current::before {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      width: var(--nf-mark);
      background: var(--nf-accent);
    }
    .naif-wizard__step--current .naif-wizard__num {
      color: var(--nf-text-primary);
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
    .naif-wizard-step {
      display: block;
      margin-top: 18px;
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
      .naif-wizard__steps {
        position: sticky;
        top: 0;
      }
      .naif-wizard__summary {
        grid-column: 2;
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
    }

    /* Forced colours paint the mark's element the canvas: it takes the
       highlight, as the open tab's does. */
    @media (forced-colors: active) {
      .naif-wizard__step--current::before {
        forced-color-adjust: none;
        background: Highlight;
      }
      button.naif-wizard__step:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid Highlight;
      }
    }
  `,
})
export class NaifWizard {
  private static next = 0;
  private readonly injector = inject(Injector);
  protected readonly words = inject(NAIF_TEXT);
  /** The dialog the wizard is the body of, if any: its Cancel closes it. */
  protected readonly dialog = inject(NaifDialog, { optional: true });
  protected readonly summaryId = `naif-wizard-${NaifWizard.next++}-summary`;

  /** The open step, from 0; bind `[(current)]` to follow or set it. */
  readonly current = model(0);
  /** The action on the last step, by its name: "Create switch". Never "Finish" or "OK". */
  readonly finishLabel = input.required<string>();
  /** The action has been sent and is awaited: it runs its line, Back and the list wait. */
  readonly submitting = input(false, { transform: booleanAttribute });
  /** A short line at the footer's start: "Recorded in the audit log". */
  readonly note = input('');
  /** The level of the open step's heading; 3 under a dialog's own. */
  readonly headingLevel = input<NaifHeadingLevel>(3);

  /** The action was chosen on the last step, every step able to go on. */
  readonly finished = output<void>();

  /** @internal */
  readonly steps = contentChildren(NaifWizardStep);
  protected readonly summary = contentChild(NaifWizardSummary);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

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
  /** Why Next (or the action) cannot go on: '' when it can. */
  protected readonly held = computed(() => {
    if (this.submitting()) return '';
    const steps = this.steps();
    const stop = this.last()
      ? steps.find((s) => !s.canAdvance())
      : this.openStep()?.canAdvance() === false
        ? this.openStep()
        : undefined;
    return stop ? stop.blockedReason() || this.words.incomplete(stop.label()) : '';
  });

  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));
  protected number(n: number): string {
    return this.numbers.format(n);
  }

  /** Next, or the action on the last step. */
  protected forward(): void {
    if (this.submitting() || this.held()) return;
    if (this.last()) this.finished.emit();
    else this.go(this.current() + 1);
  }

  /** Open step `i`, by the wizard's own controls; the focus goes to its heading. */
  protected go(i: number): void {
    if (this.submitting() || i < 0 || i >= this.steps().length || i === this.current()) return;
    this.current.set(i);
    afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
  }
}
