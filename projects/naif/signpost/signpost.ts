import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  Directive,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NaifPopover, NaifPopoverPlacement } from '@akcelik/naif/popover';

/**
 * The side of its trigger the signpost opens on. `right` and `left` are
 * after and before in the text direction: a right-to-left page mirrors
 * them (D-3).
 */
export type NaifSignpostPosition = 'top' | 'bottom' | 'left' | 'right';

const PLACEMENTS: Record<NaifSignpostPosition, NaifPopoverPlacement> = {
  top: 'top-start',
  bottom: 'bottom-start',
  right: 'right',
  left: 'left',
};

/**
 * A signpost (UIStruct `strct-signpost`, decision K-52): a few words of help
 * or detail behind a button, opened with a press and closed with another, a
 * press outside or Esc.
 *
 *   <naif-signpost placement="right">
 *     <button naif-button variant="flat" size="sm" icon="info" iconOnly
 *             aria-label="About live migration" naifSignpostTrigger></button>
 *     <h4>Live migration</h4>
 *     <p>Moves a running VM to another node without downtime.</p>
 *   </naif-signpost>
 *
 * It is a popover (`naif-popover`) with the tooltip's width (280 px), a
 * title and a paragraph set for it: the title 14/600, the paragraph in the
 * second ink. As every layer (spec §17, K-9) it is a sheet with its mat and
 * no arrow; its mat meets the trigger (K-13). It never takes the focus; Esc
 * gives it back to the trigger.
 */
@Component({
  selector: 'naif-signpost',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifPopover],
  template: `<naif-popover
    [(open)]="open"
    [placement]="popoverPlacement()"
    [ariaLabel]="ariaLabel()"
    [inline]="inline()"
  >
    <ng-container ngProjectAs="[naifPopoverTrigger]">
      <ng-content select="[naifSignpostTrigger]" />
    </ng-container>
    <ng-content />
  </naif-popover>`,
  host: { class: 'naif-signpost' },
  styles: `
    .naif-signpost {
      display: inline-block;
      --naif-popover-max-w: var(--nf-tooltip-max-w);
    }
    .naif-signpost h4 {
      margin: 0 0 6px;
      font: var(--nf-type-body);
      font-weight: 600;
      letter-spacing: var(--nf-type-body-tracking);
      color: var(--nf-text-primary);
    }
    .naif-signpost p {
      margin: 0;
      color: var(--nf-text-secondary);
    }
  `,
})
export class NaifSignpost {
  /** The side of the trigger it opens on (`bottom`); it turns at the edge of the screen. */
  readonly placement = input<NaifSignpostPosition | undefined>(undefined);
  /** UIStruct's name for {@link placement}. */
  readonly position = input<NaifSignpostPosition | undefined>(undefined);
  /** Its name. Empty: the words' "Details". */
  readonly ariaLabel = input('');
  /** Drawn open in the flow of the page, with no layer: for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Open or closed. */
  readonly open = signal(false);

  protected readonly popoverPlacement = computed(
    () => PLACEMENTS[this.placement() ?? this.position() ?? 'bottom'],
  );
  private readonly popover = viewChild(NaifPopover);
  /**
   * The panel's id, for the trigger's `aria-controls`.
   * @internal
   */
  readonly panelId = computed(() => this.popover()?.panelId ?? null);

  /** Open it if closed, close it if open. */
  toggle(): void {
    this.popover()?.toggle();
  }

  /** Close it; `restore` gives the focus back to where it was on opening, as Esc does. */
  close(restore = false): void {
    this.popover()?.close(restore);
  }
}

/**
 * The signpost's trigger: put it on a native `<button>` inside the
 * `naif-signpost`. It opens and closes the signpost — the pointer, Enter and
 * Space alike, one click each — and says so: `aria-haspopup="dialog"`,
 * `aria-expanded`, `aria-controls`.
 */
@Directive({
  selector: '[naifSignpostTrigger]',
  host: {
    '[attr.aria-haspopup]': "signpost ? 'dialog' : null",
    '[attr.aria-expanded]': "signpost ? (signpost.open() ? 'true' : 'false') : null",
    '[attr.aria-controls]': 'signpost?.panelId() ?? null',
    '(click)': 'signpost?.toggle()',
  },
})
export class NaifSignpostTrigger {
  protected readonly signpost = inject(NaifSignpost, { optional: true });
}
