import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  output,
  type InputSignal,
} from '@angular/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';

/** What the frame shows: the picture, or why there is none. */
export type NaifMediaState = 'content' | 'loading' | 'empty' | 'off' | 'error';

const STATE_ICON: Record<'empty' | 'off' | 'error', NaifIconKey> = {
  empty: 'monitor',
  off: 'stopped',
  error: 'warning',
};

/**
 * A live picture in a frame of fixed ratio (UIStruct `strct-media-frame`,
 * decision K-54): a console's thumbnail, a camera. When there is no picture
 * yet, or none at all, the frame says why in its own small space — the
 * state component is too large for a 240 px card.
 *
 *   <naif-media-frame ratio="16 / 9" fit="contain"><img [src]="thumb" alt="" /></naif-media-frame>
 *   <naif-media-frame state="off" message="The VM is off" />
 *
 * - Lifted by the sheet's shadow, no line round it (K-80), on the ground's tone.
 * - `loading`: the 2 px loading line along the frame's top and the message —
 *   no spinner (spec §19).
 * - `off`: a screen that is off is dark in either theme: the frame takes the
 *   dark theme's ground.
 * - `error`: the warning icon and the message in `status-critical`.
 * - `interactive`: the whole frame is one button, named by `activateLabel`
 *   or the message; it emits `activated`. Hover deepens the shadow;
 *   the keyboard's focus is the halo (K-10).
 */
@Component({
  selector: 'naif-media-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon, NaifLoadingLine],
  template: `
    @if (state() === 'content') {
      <ng-content />
    } @else {
      @if (state() === 'loading') {
        <naif-loading-line class="naif-media-frame__line" active [delayed]="false" />
      }
      <span class="naif-media-frame__placeholder">
        @if (iconName(); as name) {
          <naif-icon [name]="name" [size]="20" />
        }
        @if (message()) {
          <span class="naif-media-frame__msg">{{ message() }}</span>
        }
      </span>
    }
    @if (interactive()) {
      <button
        type="button"
        class="naif-media-frame__hit"
        [attr.aria-label]="activateLabel() || message() || null"
        (click)="activated.emit()"
      ></button>
    }
  `,
  host: {
    class: 'naif-media-frame',
    '[style.aspect-ratio]': 'ratio()',
    '[attr.data-state]': 'state()',
    '[class.naif-media-frame--interactive]': 'interactive()',
    '[class.naif-media-frame--contain]': "fit() === 'contain'",
  },
  styles: [
    `
      .naif-media-frame {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 0;
        overflow: hidden;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-ground);
        color: var(--nf-text-tertiary);
      }
      .naif-media-frame > :is(img, video, canvas) {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      /* contain: a console's thumbnail shows the whole screen; cropping it
         loses the corner where the error is. */
      .naif-media-frame--contain > :is(img, video, canvas) {
        object-fit: contain;
      }
      /* A screen that is off is dark, in either theme. */
      .naif-media-frame[data-state='off'] {
        color-scheme: dark;
        background: var(--nf-surface-ground);
        color: var(--nf-text-secondary);
      }
      .naif-media-frame[data-state='error'] {
        color: var(--nf-status-critical);
      }
      .naif-media-frame__line {
        position: absolute;
        inset-inline: 0;
        top: 0;
      }
      .naif-media-frame__placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 8px;
        text-align: center;
      }
      .naif-media-frame__msg {
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }
      /* One stop over the whole frame: the picture is the button. */
      .naif-media-frame__hit {
        position: absolute;
        inset: 0;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        cursor: pointer;
      }
      .naif-media-frame--interactive:is(:hover, [data-naif-state~='hover']) {
        box-shadow: var(--nf-sheet-shadow-hover);
      }
      .naif-media-frame--interactive:has(.naif-media-frame__hit:focus-visible),
      .naif-media-frame--interactive[data-naif-state~='focus'] {
        outline: 1px solid transparent;
        box-shadow: var(--nf-focus-halo), var(--nf-sheet-shadow);
      }
      .naif-media-frame__hit:focus-visible {
        outline: none;
      }
      @media (forced-colors: active) {
        .naif-media-frame {
          border-color: CanvasText;
        }
        .naif-media-frame--interactive:has(.naif-media-frame__hit:focus-visible) {
          outline-color: Highlight;
          outline-offset: 2px;
        }
      }
    `,
  ],
})
export class NaifMediaFrame {
  /** The frame's ratio, as CSS `aspect-ratio` writes it. */
  readonly ratio = input('4 / 3');
  /** `cover` fills and crops; `contain` shows the whole picture. */
  readonly fit = input<'cover' | 'contain'>('cover');
  /** What it shows: the projected picture, or why there is none. */
  readonly state = input<NaifMediaState>('content');
  /** The placeholder's line: "The VM is off". */
  readonly message = input('');
  /** An icon in place of the state's own. */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** The whole frame is one button that emits `activated`. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** That button's name; else the message. */
  readonly activateLabel = input('');
  /** The frame was pressed. */
  readonly activated = output<void>();

  protected readonly iconName = computed<NaifIconKey | ''>(() => {
    const own = this.icon();
    if (own) return own;
    const state = this.state();
    return state === 'content' || state === 'loading' ? '' : STATE_ICON[state];
  });
}
