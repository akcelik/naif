import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  inject,
  input,
  signal,
} from '@angular/core';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifButton } from '@akcelik/naif/button';

/**
 * A 28px ghost button that puts a value on the clipboard (spec §8, §13):
 * the copy icon turns to a check once it is there, and a polite live region
 * says so to assistive technology, until the hand moves on.
 *
 *   <naif-copy text="01JDZ8K4T6R2M9V3QX5HB7C1NE" label="Copy object ID" />
 *   <naif-copy [text]="readShown" label="Copy path" />     a function, read at the press
 *
 * Without a clipboard (an insecure context) nothing breaks: the value stays
 * on the page, selectable. Shared by the read-only value and the property
 * sheet.
 */
@Component({
  selector: 'naif-copy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<button
      naif-button
      variant="ghost"
      size="s"
      iconOnly
      [icon]="copied() ? 'check' : 'copy'"
      [attr.aria-label]="label() || words.copy('')"
      (click)="copyValue()"
      (blur)="copied.set(false)"
      (mouseleave)="copied.set(false)"
    ></button>
    <span class="naif-copy__said" aria-live="polite">{{
      copied() ? copiedLabel() || words.copied : ''
    }}</span>`,
  host: { class: 'naif-copy' },
  styles: [
    `
      .naif-copy {
        display: inline-flex;
        flex: none;
      }
      .naif-copy__said {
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
export class NaifCopy {
  /** What is copied: the text, or a function that reads it at the press. */
  readonly text = input.required<string | (() => string)>();
  /** The button's accessible name: "Copy object ID". Empty: the words' "Copy" (`provideNaifText`). */
  readonly label = input('');
  /** Said to assistive technology once the value is on the clipboard. Empty: the words' "Copied". */
  readonly copiedLabel = input('');
  protected readonly words = inject(NAIF_TEXT);

  protected readonly copied = signal(false);

  protected copyValue(): void {
    const text = this.text();
    const value = typeof text === 'function' ? text() : text;
    navigator.clipboard?.writeText(value).then(
      () => this.copied.set(true),
      () => this.copied.set(false),
    );
  }
}
