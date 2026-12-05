import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  type InputSignal,
} from '@angular/core';
import { NaifIcon, NaifIconKey, NaifIconName } from '@akcelik/naif/icon';

/** The kinds of object Naif draws a card or a page header for (spec §11). */
export type NaifKind = 'cluster' | 'host' | 'vm' | 'csv' | 'vg' | 'datacenter' | 'vswitch';

/** Each kind's glyph and the word its LABEL starts with ("Cluster · DC2"). */
export const NAIF_KINDS: Readonly<Record<NaifKind, { icon: NaifIconName; label: string }>> = {
  cluster: { icon: 'cl', label: 'Cluster' },
  host: { icon: 'host', label: 'Host' },
  vm: { icon: 'vm', label: 'Virtual machine' },
  csv: { icon: 'csv', label: 'CSV' },
  vg: { icon: 'vg', label: 'Volume group' },
  datacenter: { icon: 'dc', label: 'Datacenter' },
  vswitch: { icon: 'net', label: 'Virtual switch' },
};

/**
 * The glyph tile: an object's kind, drawn as its glyph in a square frame
 * (spec §5 `glyph-tile`, §10, §11).
 *
 *   <naif-glyph kind="cluster" />             28 × 28, 15px glyph — a card, the top bar
 *   <naif-glyph kind="host" size="lg" />      48 × 48, 24px glyph — the page header
 *   <naif-glyph icon="folder" />              any glyph by name
 *
 * The frame is `line-frame` (`line-rule-strong` at the page header's size); a
 * holder that carries a state — a selected card — sets `--naif-glyph-edge` and
 * `--naif-glyph-ink`. Decorative: the words next to it name the object.
 */
@Component({
  selector: 'naif-glyph',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifIcon],
  template: `<naif-icon [name]="shownIcon()" [size]="size() === 'lg' ? 24 : 15" weight="glyph" />`,
  host: {
    class: 'naif-glyph',
    '[class.naif-glyph--l]': "size() === 'lg'",
    'aria-hidden': 'true',
  },
  styles: [
    `
      .naif-glyph {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: var(--nf-glyph-tile);
        height: var(--nf-glyph-tile);
        border: 1px solid var(--naif-glyph-edge, var(--nf-line-frame));
        color: var(--naif-glyph-ink, var(--nf-text-secondary));
      }
      .naif-glyph--l {
        width: var(--nf-glyph-tile-l);
        height: var(--nf-glyph-tile-l);
        border-color: var(--naif-glyph-edge, var(--nf-line-rule-strong));
        color: var(--naif-glyph-ink, var(--nf-text-primary));
      }
      @media (forced-colors: active) {
        .naif-glyph {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifGlyph {
  /** The object's kind; gives the glyph. */
  readonly kind = input<NaifKind | null>(null);
  /** A glyph by name, when the object is not one of the kinds. Wins over `kind`. */
  readonly icon: InputSignal<NaifIconKey | null> = input<NaifIconKey | null>(null);
  /** `md` 28px with a 15px glyph (default), `lg` 48px with a 24px glyph. */
  readonly size = input<'md' | 'lg'>('md');

  protected readonly shownIcon = computed(() => {
    const kind = this.kind();
    return this.icon() ?? (kind ? NAIF_KINDS[kind].icon : 'vm');
  });
}
