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
import { naifCheckHostInputs } from '@akcelik/naif/core';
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
 *   ink; the actions (`[naifAlertActions]`) on the right, under the sentence
 *   on a narrow page; a × at the end when `dismissible`.
 * - A warning or a critical alert carries the LABEL "ADVISORY" in its
 *   colour, before the sentence — the object page's advisory (spec §10).
 *   `label` gives it another word, or one to an info or success alert.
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
  template: `<naif-icon class="naif-alert__icon" [name]="iconName()" [size]="16" />
    @if (labelText()) {
      <span class="naif-alert__label" [attr.lang]="label() === null ? words.lang : null">{{
        labelText()
      }}</span>
    }
    <span class="naif-alert__text"><ng-content /></span>
    <span class="naif-alert__action"><ng-content select="[naifAlertActions]" /></span>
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
    }`,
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
      /* One line on the ground: 8 px above and below, the rule under it. */
      .naif-alert {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 14px;
        padding: 8px 0;
        border-bottom: 1px solid var(--nf-line-rule);
        color: var(--nf-text-primary);
        --naif-alert-tone: var(--nf-accent);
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
      .naif-alert__text {
        flex: 0 1 auto;
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        overflow-wrap: anywhere;
      }
      .naif-alert__action {
        display: inline-flex;
        gap: 8px;
        margin-inline-start: auto;
      }
      .naif-alert__action:empty {
        display: none;
      }
      /* The ×: after the actions, or alone on the right. */
      .naif-button.naif-alert__close {
        flex: none;
        margin-block: -4px;
      }
      .naif-alert__action:empty + .naif-alert__close {
        margin-inline-start: auto;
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
   * The LABEL before the sentence. `null` (the default): "Advisory" on a
   * warning or a critical alert, none on the others; '' for none at all.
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
  protected readonly labelText = computed(() => {
    const label = this.label();
    if (label !== null) return label;
    const status = this.statusWord();
    return status === 'warning' || status === 'critical' ? this.words.alert : '';
  });
  protected readonly role = computed(() => {
    if (!this.live()) return 'group';
    return this.statusWord() === 'critical' ? 'alert' : 'status';
  });
}
