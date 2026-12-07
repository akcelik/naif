import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { naifCheckHostDisplay, naifCheckHostInputs } from '@akcelik/naif/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifButton } from '@akcelik/naif/button';

/** A boolean attribute that may be left unset: `undefined` stays `undefined`. */
function maybeBoolean(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}

/**
 * An alert's type (UIStruct `StrctAlertType`): what the sentence is about.
 * Drawn with the spec's mapping — `success` in `status-ok`, `warning` in
 * `status-watch`, `critical` in `status-critical`, `info` in the accent.
 */
export type NaifAlertType = 'info' | 'success' | 'warning' | 'critical';

/**
 * The alert's controls at its end — the fix the alert is about (UIStruct
 * `[strctAlertActions]`):
 *
 *   <span naifAlertActions><a naif-button variant="flat" href="/policies/qos">Assign policy</a></span>
 */
@Directive({ selector: '[naifAlertActions]' })
export class NaifAlertActions {}

/**
 * The page's own word (spec §10, UIStruct `strct-alert`): a line on the
 * ground, closed by a rule under it.
 *
 *   <naif-alert status="warning">
 *     No Storage QoS policy is assigned — all 4 volumes can draw unrestricted IOPS.
 *     <span naifAlertActions>
 *       <a naif-button variant="flat" href="/policies/qos" icon="arrow-r" iconPosition="end">
 *         Assign policy
 *       </a>
 *     </span>
 *   </naif-alert>
 *
 * - The 16 px mark of the type, in its colour; the sentence in the primary
 *   ink; the actions (`[naifAlertActions]`) on the right; a × at the end
 *   when `dismissible`. Narrower than 560 px the actions go under the
 *   sentence, and the × stays on the first line.
 * - The host is a block, as UIStruct's: a page may set its margin, or its
 *   display to block, without breaking the line (a dev-mode check says
 *   when another display is set).
 * - `label` draws a LABEL in the type's colour before the sentence. The
 *   object page's advisory (spec §10) writes `label="Advisory"`; none is
 *   drawn unless asked, as in UIStruct's alert, whose sentences ("This
 *   object could not be read.") were never advisories (K-60). Without a
 *   LABEL a warning or a critical alert still says its type first, to the
 *   ear alone ("Warning", "Critical").
 * - It is its own live region: `role="alert"` when critical, `role="status"`
 *   otherwise. A container that announces on its behalf sets `live` false,
 *   and it is a `role="group"`.
 * - `dismissible` draws the ×; pressing it says `closed`. The page removes
 *   the alert: it does not hide itself.
 * - UIStruct's names work too: `type` for `status`, `closable` for
 *   `dismissible`, `dismissLabel` for `closeLabel` (K-62).
 * - It is not an alarm: alarms go to the taskbar.
 */
@Component({
  selector: 'naif-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifButton],
  // The row carries the layout, not the host (UIStruct): a page that sets
  // the host's display for its spacing does not break the line.
  template: `<div class="naif-alert__row">
    <naif-icon class="naif-alert__icon" [name]="iconName()" [size]="16" />
    @if (label()) {
      <span class="naif-alert__label">{{ label() }}</span>
    } @else if (typeWord()) {
      <span class="naif-alert__sr">{{ typeWord() }}</span>
    }
    <span class="naif-alert__text"><ng-content /></span>
    <span class="naif-alert__action naif-alert__actions"
      ><ng-content select="[naifAlertActions]"
    /></span>
    @if (isDismissible()) {
      <button
        naif-button
        class="naif-alert__close"
        variant="flat"
        size="sm"
        icon="close"
        iconOnly
        [attr.aria-label]="closeLabel() || dismissLabel() || words.dismiss"
        (click)="closed.emit()"
      ></button>
    }
  </div>`,
  host: {
    class: 'naif-alert',
    '[attr.role]': 'role()',
    '[class.naif-alert--info]': "statusWord() === 'info'",
    '[class.naif-alert--success]': "statusWord() === 'success'",
    '[class.naif-alert--warning]': "statusWord() === 'warning'",
    '[class.naif-alert--critical]': "statusWord() === 'critical'",
  },
  styles: [
    `
      /* One line on the ground: 8 px above and below, the rule under it.
         Its width is the one it is given: the line folds by it. */
      .naif-alert {
        display: block;
        container: naif-alert / inline-size;
        padding: 8px 0;
        border-bottom: 1px solid var(--nf-line-rule);
        color: var(--nf-text-primary);
        --naif-alert-tone: var(--nf-accent);
      }
      /* The mark, the LABEL, the sentence, the actions, the ×: the sentence
         takes what is left and wraps in it. */
      .naif-alert__row {
        display: flex;
        align-items: center;
        gap: 8px 14px;
      }
      .naif-alert--success {
        --naif-alert-tone: var(--nf-status-ok);
      }
      .naif-alert--warning {
        --naif-alert-tone: var(--nf-status-watch);
      }
      .naif-alert--critical {
        --naif-alert-tone: var(--nf-status-critical);
      }
      .naif-alert__icon {
        color: var(--naif-alert-tone);
      }
      .naif-alert__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--naif-alert-tone);
      }
      .naif-alert__icon {
        flex: none;
      }
      /* The type's word, for the ear alone, where no LABEL says it. */
      .naif-alert__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .naif-alert__text {
        flex: 1 1 auto;
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        overflow-wrap: anywhere;
      }
      .naif-alert__action {
        display: inline-flex;
        flex: none;
        gap: 8px;
      }
      .naif-alert__action:empty {
        display: none;
      }
      /* The ×: at the end, after the actions. */
      .naif-button.naif-alert__close {
        flex: none;
        margin-block: -4px;
      }
      /* Narrow: the mark, the sentence and the × keep the first line — the
         LABEL, where there is one, between the mark and the × — and the
         actions go under the sentence, at the end. The mark and the × stand
         by the sentence's first line, not its middle. */
      @container naif-alert (width < 560px) {
        .naif-alert__row {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          align-items: start;
        }
        .naif-alert__icon {
          grid-area: 1 / 1;
          margin-block-start: var(--nf-space-2);
        }
        .naif-alert__label,
        .naif-alert__text,
        .naif-alert__action {
          grid-column: 2;
        }
        .naif-alert__label {
          align-self: center;
        }
        .naif-alert__action {
          justify-self: end;
        }
        /* With a ×, the actions end where it does: at the alert's end. */
        .naif-alert__row:has(> .naif-alert__close) > .naif-alert__action {
          grid-column: 2 / span 2;
        }
        .naif-button.naif-alert__close {
          grid-area: 1 / 3;
        }
      }

      /* Under the strip, the tabs or the header of an object page. */
      :is(.naif-page-header, .naif-tabs, .naif-stat-strip) + .naif-alert {
        margin-top: 20px;
      }
    `,
  ],
})
export class NaifAlert {
  protected readonly words = inject(NAIF_TEXT);

  constructor() {
    // Dev only: a component written the way a sibling is written compiles
    // and draws the default; say so (UIStruct's check). Guarded inline, so
    // a production build drops the call.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostInputs(host, 'naif-alert', {
          status: 'info, success, warning, critical',
          type: 'info, success, warning, critical',
          label: 'its accessible name',
        });
      if (typeof ngDevMode !== 'undefined' && ngDevMode)
        naifCheckHostDisplay(host, 'naif-alert', 'block');
    });
  }
  /** What it is about: `info` (the default), `success`, `warning` or `critical`. */
  readonly status = input<NaifAlertType | undefined>(undefined);
  /** UIStruct's name for {@link status}. */
  readonly type = input<NaifAlertType | undefined>(undefined);
  /** A Naif icon name in place of the type's own mark: a lock for a locked setting. `null` keeps the type's. */
  readonly icon = input<string | null>(null);
  /** Draw a × that says `closed`. */
  readonly dismissible = input<boolean | undefined, unknown>(undefined, {
    transform: maybeBoolean,
  });
  /** UIStruct's name for {@link dismissible}. */
  readonly closable = input<boolean | undefined, unknown>(undefined, { transform: maybeBoolean });
  /**
   * Its own live region (the default): `role="alert"` when critical,
   * `role="status"` otherwise. `false` for an alert a container announces
   * on its behalf: a `role="group"`.
   */
  readonly live = input(true, { transform: booleanAttribute });
  /** The ×'s accessible name. Empty: the words' "Dismiss". */
  readonly closeLabel = input('');
  /** UIStruct's name for {@link closeLabel}. */
  readonly dismissLabel = input('');
  /**
   * The LABEL before the sentence, in the type's colour: `label="Advisory"`
   * for the object page's advisory. `null` (the default) or empty: none, on
   * any alert — UIStruct's alert had none (K-60). Its holder carries the
   * `lang` of its words, for the capitals.
   */
  readonly label = input<string | null>(null);
  /** The × was pressed. */
  readonly closed = output<void>();

  /** The status word: `status`, else UIStruct's `type`, else `info`. */
  protected readonly statusWord = computed(() => this.status() ?? this.type() ?? 'info');
  protected readonly isDismissible = computed(() => this.dismissible() ?? this.closable() ?? false);
  protected readonly iconName = computed(() => {
    const own = this.icon();
    if (own) return own;
    return this.statusWord();
  });
  /** A warning's or a critical's word, said first where no LABEL stands. */
  protected readonly typeWord = computed(() => {
    const status = this.statusWord();
    return status === 'warning' || status === 'critical' ? this.words.statusLabel[status] : '';
  });
  protected readonly role = computed(() => {
    if (!this.live()) return 'group';
    return this.statusWord() === 'critical' ? 'alert' : 'status';
  });
}
