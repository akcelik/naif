import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  viewChild,
  type InputSignal,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import type { NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer, type NaifPlacement } from '@akcelik/naif/overlay';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** Where a speed dial's actions open (UIStruct `StrctSpeedDialDirection`). */
export type NaifSpeedDialDirection = 'up' | 'down' | 'left' | 'right';

/** Each direction as a layer's side; left and right are the text's, mirrored right to left. */
const PLACEMENT: Record<NaifSpeedDialDirection, NaifPlacement> = {
  up: { side: 'above', align: 'center' },
  down: { side: 'below', align: 'center' },
  left: { side: 'before', align: 'center' },
  right: { side: 'after', align: 'center' },
};

let nextId = 0;

/**
 * A button that opens a few actions beside it — the page's main actions
 * kept at hand in a corner (UIStruct `strct-speed-dial`, decision K-55).
 * The actions are the page's own buttons, named:
 *
 *   <naif-speed-dial icon="plus" aria-label="Create" direction="up">
 *     <button naif-button variant="flat" icon="vm" iconOnly aria-label="Virtual machine"
 *             naifTooltip="Virtual machine"></button>
 *     <button naif-button variant="flat" icon="volume" iconOnly aria-label="Volume"
 *             naifTooltip="Volume"></button>
 *   </naif-speed-dial>
 *
 * - The button is a primary icon button (the accent's quiet plate, K-7),
 *   40 px; `aria-expanded` and `aria-controls` tie it to its actions. Open,
 *   its icon is the ×.
 * - The actions open in a layer — the sheet and its mat — on the
 *   `direction` side; left and right follow the text, so right to left
 *   they mirror. Tab goes from the button into them.
 * - An action pressed closes them, focus back on the button; so do Esc and
 *   a press outside.
 */
@Component({
  selector: 'naif-speed-dial',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton],
  template: `<button
      #fab
      naif-button
      class="naif-speed-dial__fab"
      variant="primary"
      size="lg"
      iconOnly
      [icon]="open() ? 'close' : icon()"
      [attr.aria-label]="name()"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="panelId"
      (click)="toggle()"
    ></button>
    <!-- A press on an action, by pointer or key, reaches here and closes the
         dial; the actions are the stops. -->
    <div
      #panel
      class="naif-layer naif-speed-dial__actions naif-speed-dial__actions--{{ direction() }}"
      [class.naif-layer--inline]="inline()"
      role="group"
      hidden
      [id]="panelId"
      [attr.aria-label]="name()"
      (click)="onActionClick($event)"
    >
      <ng-content />
    </div>`,
  host: {
    class: 'naif-speed-dial',
    '[class.naif-speed-dial--inline]': 'inline()',
    '[attr.data-direction]': 'direction()',
    '[attr.aria-label]': 'null',
    '(keydown)': 'onKeydown($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-speed-dial {
        display: inline-flex;
      }
      /* Drawn open in the page, for documentation: the actions on their
         side of the button, their mat meeting it. */
      .naif-speed-dial--inline {
        align-items: center;
        gap: var(--nf-overlay-offset);
      }
      .naif-speed-dial--inline[data-direction='up'] {
        flex-direction: column-reverse;
      }
      .naif-speed-dial--inline[data-direction='down'] {
        flex-direction: column;
      }
      .naif-speed-dial--inline[data-direction='left'] {
        flex-direction: row-reverse;
      }
      /* The actions: a column (up, down) or a row (left, right) of the
         page's buttons on the layer's sheet. */
      .naif-layer.naif-speed-dial__actions {
        flex-direction: column;
        gap: 4px;
        padding: 4px;
      }
      /* Flex only while shown: a closed popover is the browser's to hide. */
      .naif-layer.naif-speed-dial__actions:is(:popover-open, :not([popover])) {
        display: flex;
      }
      .naif-layer.naif-speed-dial__actions--left,
      .naif-layer.naif-speed-dial__actions--right {
        flex-direction: row;
      }
      .naif-layer.naif-speed-dial__actions[hidden] {
        display: none;
      }
    `,
  ],
})
export class NaifSpeedDial {
  protected readonly text = inject(NAIF_TEXT);
  private readonly fab = viewChild.required('fab', { read: ElementRef });
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  protected readonly panelId = `naif-speed-dial-${nextId++}`;

  /** The button's icon, closed. */
  readonly icon: InputSignal<NaifIconKey> = input<NaifIconKey>('ellipsis');
  /** The button's name. Empty: the words' "Actions". */
  readonly ariaLabel = input('');
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input('', {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  protected readonly name = computed(
    () => this.ariaLabel() || this.ariaLabelAttribute() || this.text.speedDialLabel,
  );
  /** Where the actions open. */
  readonly direction = input<NaifSpeedDialDirection>('up');
  /** The actions drawn open in the flow of the page, not over it — for documentation and tests. */
  readonly inline = input(false, { transform: booleanAttribute });
  private readonly opened = signal(false);
  /** The actions are open. */
  readonly open = this.opened.asReadonly();

  private layer: NaifLayer | null = null;
  private readonly placement = computed(() => PLACEMENT[this.direction()] ?? PLACEMENT.up);

  constructor() {
    afterNextRender(() => {
      if (this.inline()) {
        this.opened.set(true);
        this.panel().nativeElement.hidden = false;
        return;
      }
      const placement = () => this.placement();
      this.layer = new NaifLayer(this.panel().nativeElement, {
        anchor: () => this.fab().nativeElement,
        get placement() {
          return placement();
        },
        dismiss: () => this.close(false),
        closeOnScroll: false,
      });
    });
    inject(DestroyRef).onDestroy(() => this.layer?.destroy());
  }

  /** Open the actions, or close them. */
  toggle(): void {
    if (this.open()) this.close(false);
    else if (this.inline()) {
      this.opened.set(true);
      this.panel().nativeElement.hidden = false;
    } else if (this.layer) {
      this.opened.set(true);
      this.layer.open();
    }
  }

  /** Close the actions; with `returnFocus`, focus goes back to the button. */
  close(returnFocus = false): void {
    if (!this.open()) return;
    this.opened.set(false);
    if (this.inline()) this.panel().nativeElement.hidden = true;
    else this.layer?.close();
    if (returnFocus) (this.fab().nativeElement as HTMLElement).focus();
  }

  protected onActionClick(event: MouseEvent): void {
    // An action that cannot run swallows its own click; any other closes the dial.
    if (event.target === this.panel().nativeElement) return;
    this.close(true);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || !this.open() || event.defaultPrevented) return;
    event.preventDefault();
    // A dialog round the dial must not close on the same Esc.
    event.stopPropagation();
    this.close(true);
  }
}
