import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  model,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A page's number, or a gap of pages not shown. */
type PageToken = number | 'dots';

/**
 * A pager (UIStruct `strct-pagination`, decision K-53): previous, the first
 * page, a window round the current one with gaps, the last page, next.
 *
 *   <naif-pagination [total]="240" [pageSize]="20" [(page)]="page" />
 *
 * Up to seven pages every page is shown; past that the first and the last,
 * the current one and its two neighbours, "…" for the rest. Each page is a
 * flat button in the quiet ink (K-7); the current one is the place of interaction, the
 * accent's faint plate, `aria-current="page"`. At the ends previous and next
 * stay where they are and say why they do not go (`disabledReason`), so the
 * focus is never lost (K-18). The page is pulled back into range when
 * `total` or `pageSize` shrink the count.
 *
 * `data-naif-state="hover|focus"` on a page button shows it in that state —
 * for documentation, never for real UI.
 */
@Component({
  selector: 'naif-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifTooltip],
  template: `<button
      naif-button
      variant="flat"
      size="sm"
      icon="chev-l"
      iconOnly
      class="naif-pagination__step"
      [attr.aria-label]="prevLabel() || words.previousPage"
      [naifTooltip]="prevLabel() || words.previousPage"
      [disabled]="page() <= 1"
      [disabledReason]="page() <= 1 ? words.firstPage : ''"
      (click)="go(page() - 1)"
    ></button>
    @for (token of pages(); track $index) {
      @if (token === 'dots') {
        <span class="naif-pagination__gap" aria-hidden="true"
          ><naif-icon name="more" [size]="14"
        /></span>
      } @else {
        <button
          naif-button
          variant="flat"
          size="sm"
          class="naif-pagination__page"
          [class.naif-pagination__page--current]="token === page()"
          [attr.aria-current]="token === page() ? 'page' : null"
          [attr.aria-label]="pageName(token)"
          (click)="go(token)"
        >
          {{ number(token) }}
        </button>
      }
    }
    <button
      naif-button
      variant="flat"
      size="sm"
      icon="chev-r"
      iconOnly
      class="naif-pagination__step"
      [attr.aria-label]="nextLabel() || words.nextPage"
      [naifTooltip]="nextLabel() || words.nextPage"
      [disabled]="page() >= pageCount()"
      [disabledReason]="page() >= pageCount() ? words.lastPage : ''"
      (click)="go(page() + 1)"
    ></button>`,
  host: {
    class: 'naif-pagination',
    role: 'navigation',
    '[attr.aria-label]': 'ariaLabel() || ariaLabelAttribute() || regionLabel() || words.pagination',
  },
  styles: [
    `
      .naif-pagination {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      /* A page: a 28 px flat button in the quiet ink, as wide as its number
         needs; the pointer darkens it. */
      .naif-pagination .naif-pagination__page.naif-button {
        min-width: var(--nf-control-s);
        padding-inline: 6px;
        font-family: var(--nf-font-mono);
        font-weight: 400;
        color: var(--nf-text-secondary);
      }
      .naif-pagination .naif-pagination__page.naif-button:is(:hover, [data-naif-state~='hover']) {
        color: var(--nf-text-primary);
      }
      /* The current page is the place of interaction: the accent's faint
         plate, its number in the accent (K-8). */
      .naif-pagination .naif-pagination__page.naif-pagination__page--current.naif-button--flat {
        background: var(--nf-fill-accent-plate);
        color: var(--nf-accent);
        font-weight: 500;
        --naif-button-wash: var(--nf-fill-accent-plate-hover);
        --naif-button-press: var(--nf-fill-accent-plate-pressed);
      }
      .naif-pagination__gap {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 20px;
        height: var(--nf-control-s);
        color: var(--nf-text-tertiary);
      }
      /* Right to left, previous points right and next left. */
      .naif-pagination__step .naif-icon:dir(rtl) {
        transform: scaleX(-1);
      }

      @media (forced-colors: active) {
        .naif-pagination .naif-pagination__page.naif-pagination__page--current.naif-button--flat {
          forced-color-adjust: none;
          border-color: Highlight;
          background: Highlight;
          color: HighlightText;
        }
      }
    `,
  ],
})
export class NaifPagination {
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** Previous's name. Empty: the words' "Previous page". */
  readonly prevLabel = input('');
  /** Next's name. Empty: the words' "Next page". */
  readonly nextLabel = input('');
  /** The pager's name. Empty: the words' "Pagination". */
  readonly ariaLabel = input('');
  /** The same name written as the HTML attribute, `aria-label="…"`; `ariaLabel` wins. */
  readonly ariaLabelAttribute = input('', {
    // eslint-disable-next-line @angular-eslint/no-input-rename -- the native attribute's own name
    alias: 'aria-label',
  });
  /** UIStruct's name for {@link ariaLabel}. */
  readonly regionLabel = input('');
  /** The word before a page's number in its name ("Page 3"). Empty: the words' own. */
  readonly pageLabel = input('');

  /** How many items there are. */
  readonly total = input.required<number>();
  /** Items on a page. */
  readonly pageSize = input(10);
  /** The current page, from 1. */
  readonly page = model(1);

  /** How many pages there are; at least one. */
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / Math.max(1, this.pageSize()))),
  );

  private readonly format = computed(() => new Intl.NumberFormat(this.locale));

  constructor() {
    // Pull the page back into range when total or pageSize shrink the count.
    effect(() => {
      const count = this.pageCount();
      const current = this.page();
      const held = Math.max(1, Math.min(count, current));
      if (held !== current) this.page.set(held);
    });
  }

  protected readonly pages = computed<PageToken[]>(() => {
    const count = this.pageCount();
    const current = this.page();
    if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
    const tokens: PageToken[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(count - 1, current + 1);
    if (start > 2) tokens.push('dots');
    for (let p = start; p <= end; p++) tokens.push(p);
    if (end < count - 1) tokens.push('dots');
    tokens.push(count);
    return tokens;
  });

  /** Go to a page, held to the range. */
  go(target: number): void {
    const held = Math.max(1, Math.min(this.pageCount(), target));
    if (held !== this.page()) this.page.set(held);
  }

  protected number(n: number): string {
    return this.format().format(n);
  }

  protected pageName(n: number): string {
    const said = this.number(n);
    return this.pageLabel() ? `${this.pageLabel()} ${said}` : this.words.page(said);
  }
}
