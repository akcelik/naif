import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NaifButton } from '../button/button';

/**
 * A value that is read, not edited (spec §8, as revised in K-8): a label and
 * the value, on no plate and over no line. Identifiers take the mono face.
 * The text stays selectable; `copy` adds a ghost button that puts the value
 * on the clipboard.
 *
 *   <naif-readonly label="Volume group" value="DC2.TnD.VG.01" mono copy />
 *   <naif-readonly label="Owner node"> <a href="/hosts/n4">TND-HV-04</a> </naif-readonly>
 *
 * Without `value`, the projected content is the value, and its text is what
 * `copy` copies.
 */
@Component({
  selector: 'naif-readonly',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<div class="naif-readonly__label">{{ label() }}</div>
    <div class="naif-readonly__row">
      <span #shown class="naif-readonly__value">{{ value() }}<ng-content /></span>
      @if (copy()) {
        <button
          naif-button
          variant="ghost"
          size="s"
          iconOnly
          [icon]="copied() ? 'check' : 'copy'"
          [attr.aria-label]="copyLabel() || 'Copy ' + label()"
          (click)="copyValue()"
          (blur)="copied.set(false)"
          (mouseleave)="copied.set(false)"
        ></button>
        <span class="naif-readonly__said" aria-live="polite">{{
          copied() ? copiedLabel() : ''
        }}</span>
      }
    </div>`,
  host: {
    class: 'naif-readonly',
    '[class.naif-readonly--mono]': 'mono()',
  },
  styles: [
    `
      /* No plate, no line (decision K-8): a read-only value is text on the
         surface, under the same label a field has. Its row is a control's
         height, so it lines up with the fields beside it. */
      .naif-readonly {
        display: block;
        min-width: 0;
      }
      .naif-readonly__label {
        margin-bottom: 6px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-secondary);
      }
      .naif-readonly__row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: var(--nf-control-m);
      }
      .naif-readonly__value {
        min-width: 0;
        font: var(--nf-type-body);
        letter-spacing: var(--nf-type-body-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-readonly--mono .naif-readonly__value {
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .naif-readonly__said {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ],
})
export class NaifReadonly {
  private readonly shown = viewChild.required<ElementRef<HTMLElement>>('shown');

  /** What the value is. */
  readonly label = input.required<string>();
  /** The value. Empty: the projected content is the value. */
  readonly value = input('');
  /** Set the value in the mono face — for identifiers, paths, addresses. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** Add a ghost button that copies the value. */
  readonly copy = input(false, { transform: booleanAttribute });
  /** The copy button's accessible name; unset, "Copy" and the label. */
  readonly copyLabel = input('');
  /** Said to assistive technology once the value is on the clipboard. */
  readonly copiedLabel = input('Copied');

  protected readonly copied = signal(false);

  protected copyValue(): void {
    const text = this.value() || this.shown().nativeElement.textContent?.trim() || '';
    // Without a clipboard (an insecure context) the text is still selectable.
    navigator.clipboard?.writeText(text).then(
      () => this.copied.set(true),
      () => this.copied.set(false),
    );
  }
}
