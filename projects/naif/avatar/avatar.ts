import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
  type InputSignal,
} from '@angular/core';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { injectNaifTooltip } from '@akcelik/naif/tooltip';

/** An avatar's size: `sm` 28 px, `md` 32 px (the default), `lg` 48 px. */
export type NaifAvatarSize = 'sm' | 'md' | 'lg';
/** Whether the person is there: a dot at the tile's corner, or none. */
export type NaifAvatarStatus = 'none' | 'online' | 'busy' | 'offline';
/**
 * The tile's tone (UIStruct's `StrctStatus | 'accent-soft'`): neutral, the
 * colour of a state the avatar stands for, or the accent's — the one the
 * reader acts as (`accent` an accent frame, `accent-soft` the soft accent plate).
 */
export type NaifAvatarTone = NaifStatus | 'accent-soft';

/**
 * Who or what did something, as a small square (UIStruct `strct-avatar`,
 * decision K-54): a picture when `src` is given, otherwise an icon
 * (`icon`: a group, an assistant, an app), otherwise the initials of `name`.
 *
 *   <naif-avatar name="Ada Lovelace" status="online" />
 *   <naif-avatar name="Platform admins" icon="users" size="sm" />
 *
 * - Square, as every corner in Naif (radius 0): a tile closed by the
 *   frame's line, the glyph tile's language. No circle: UIStruct's `shape`
 *   is taken and not drawn.
 * - The name is the avatar's: `role="img"` named "Ada Lovelace, online",
 *   and the whole name in a Naif tooltip, since the initials shorten it.
 *   With no name the tile is only decoration and is hidden from assistive
 *   technology.
 * - `status` is a 6 px status dot in the tile's corner: online `status-ok`,
 *   busy `status-critical`, offline a ring — what is closed (spec §9).
 * - `tone` is for an avatar that stands for a state (the source of an
 *   alarm): the frame and the ink take the state's colour. `accent` is
 *   the reader's own — you, the account in use — an accent frame and ink;
 *   `accent-soft` lays the soft accent plate under them, edge to edge.
 */
@Component({
  selector: 'naif-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `
    @if (src()) {
      <img class="naif-avatar__img" [src]="src()" alt="" />
    } @else if (icon()) {
      <naif-icon class="naif-avatar__icon" [name]="icon()!" [size]="iconSize()" />
    } @else {
      <span class="naif-avatar__initials" aria-hidden="true">{{ initials() }}</span>
    }
    @if (status() !== 'none') {
      <span class="naif-avatar__status" aria-hidden="true"></span>
    }
  `,
  host: {
    class: 'naif-avatar',
    '[attr.data-tone]': 'tone()',
    '[class.naif-avatar--sm]': "size() === 'sm'",
    '[class.naif-avatar--lg]': "size() === 'lg'",
    '[class.naif-avatar--online]': "status() === 'online'",
    '[class.naif-avatar--busy]': "status() === 'busy'",
    '[class.naif-avatar--offline]': "status() === 'offline'",
    '[attr.role]': "name() ? 'img' : null",
    '[attr.aria-label]': 'spoken() || null',
    '[attr.aria-hidden]': "name() ? null : 'true'",
  },
  styles: [
    `
      .naif-avatar {
        --naif-avatar-ink: var(--nf-text-secondary);
        --naif-avatar-edge: var(--nf-line-frame);
        position: relative;
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: var(--nf-control-m);
        height: var(--nf-control-m);
        border: 1px solid var(--naif-avatar-edge);
        border-radius: 0;
        overflow: hidden;
        color: var(--naif-avatar-ink);
        font: var(--nf-type-control);
        font-weight: 600;
        letter-spacing: var(--nf-type-control-tracking);
        vertical-align: middle;
      }
      .naif-avatar--sm {
        width: var(--nf-control-s);
        height: var(--nf-control-s);
        font: var(--nf-type-small);
        font-weight: 600;
      }
      .naif-avatar--lg {
        width: var(--nf-glyph-tile-l);
        height: var(--nf-glyph-tile-l);
        font: var(--nf-type-heading);
        letter-spacing: var(--nf-type-heading-tracking);
        --naif-avatar-edge: var(--nf-line-rule-strong);
        --naif-avatar-ink: var(--nf-text-primary);
      }
      .naif-avatar:is([data-tone='accent'], [data-tone='accent-soft']) {
        --naif-avatar-edge: var(--nf-accent);
        --naif-avatar-ink: var(--nf-accent);
      }
      .naif-avatar[data-tone='accent-soft'] {
        --naif-avatar-edge: var(--nf-fill-accent-plate);
        background: var(--nf-fill-accent-plate);
      }
      .naif-avatar[data-tone='success'] {
        --naif-avatar-edge: var(--nf-status-ok);
        --naif-avatar-ink: var(--nf-status-ok);
      }
      .naif-avatar[data-tone='warning'] {
        --naif-avatar-edge: var(--nf-status-watch);
        --naif-avatar-ink: var(--nf-status-watch);
      }
      .naif-avatar[data-tone='critical'] {
        --naif-avatar-edge: var(--nf-status-critical);
        --naif-avatar-ink: var(--nf-status-critical);
      }
      .naif-avatar__img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .naif-avatar__initials {
        line-height: 1;
      }
      .naif-avatar__icon {
        line-height: 0;
      }
      /* Presence: a status dot in the corner, inside the tile (spec §9). */
      .naif-avatar__status {
        position: absolute;
        inset-inline-end: 2px;
        bottom: 2px;
        width: var(--nf-dot);
        height: var(--nf-dot);
        box-sizing: border-box;
        border-radius: 50%;
        background: var(--nf-text-tertiary);
      }
      .naif-avatar--online .naif-avatar__status {
        background: var(--nf-status-ok);
      }
      .naif-avatar--busy .naif-avatar__status {
        background: var(--nf-status-critical);
      }
      .naif-avatar--offline .naif-avatar__status {
        background: transparent;
        box-shadow: inset 0 0 0 1.25px var(--nf-text-tertiary);
      }
      @media (forced-colors: active) {
        .naif-avatar {
          --naif-avatar-edge: CanvasText;
        }
        .naif-avatar__status {
          forced-color-adjust: none;
          background: CanvasText;
        }
        .naif-avatar--offline .naif-avatar__status {
          background: transparent;
          border: 1px solid CanvasText;
          box-shadow: none;
        }
      }
    `,
  ],
})
export class NaifAvatar {
  private readonly words = inject(NAIF_TEXT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** A picture's address; wins over the icon and the initials. */
  readonly src = input('');
  /**
   * An icon in place of initials — a group, an assistant, an app. A
   * picture still wins.
   */
  readonly icon: InputSignal<NaifIconKey | ''> = input<NaifIconKey | ''>('');
  /** The name: its initials are drawn, and it names the avatar. */
  readonly name = input('');
  /** `sm` 28 px, `md` 32 px, `lg` 48 px. */
  readonly size = input<NaifAvatarSize>('md');
  /** Whether the person is there: a dot in the corner. */
  readonly status = input<NaifAvatarStatus>('none');
  /** `neutral`, the colour of a state the avatar stands for, or the accent's. */
  readonly tone = input<NaifAvatarTone>('neutral');
  /**
   * UIStruct's `circle` (a person) or `square` (a thing). Taken, not drawn:
   * every avatar in Naif is the square tile.
   */
  readonly shape = input<'circle' | 'square'>('circle');

  protected readonly iconSize = computed(() =>
    this.size() === 'lg' ? 24 : this.size() === 'sm' ? 14 : 16,
  );

  protected readonly initials = computed(() => {
    const parts = this.name().trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toLocaleUpperCase();
  });

  /** "Ada Lovelace, online": the name and, when it is said, the presence. */
  protected readonly spoken = computed(() => {
    const name = this.name().trim();
    const status = this.status();
    if (!name) return '';
    return status === 'none' ? name : this.words.presence(name, this.words.presenceState[status]);
  });

  /** The whole name on hover: the initials shorten it. */
  protected readonly tipId = injectNaifTooltip(
    () => this.host,
    () => this.spoken(),
  );
}
