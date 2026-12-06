import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifTag } from '@akcelik/naif/tag';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** One filter in force, shown as a tag in a `naif-filter-bar`. */
export interface NaifFilterChip {
  /** Stable identity, given back with `(removed)`. */
  id: string;
  /** The tag's words: "state: running". */
  label: string;
  /** Anything the page wants back with `(removed)`. */
  data?: unknown;
}

/**
 * The strip above a list of data (UIStruct `strct-filter-bar`, decision
 * K-53): a search field, the filters in force — each a tag that takes
 * itself away — "Clear filters", the page's own controls, and the count at
 * the end. It filters nothing itself: it shows the state and says what the
 * user asked for.
 *
 *   <naif-filter-bar [(query)]="q" [filters]="chips" [count]="rows.length"
 *                    (removed)="drop($event)" (cleared)="reset()" />
 *
 * The search is `naif-field` with a native search input (Esc empties it,
 * Enter sends `(search)`); the filters are `naif-tag`s; "Clear filters" is a
 * flat button; the count is said politely (`aria-live`) as it changes.
 * When a tag's remove button takes its tag away, the focus goes to the
 * remove button now in its place, else to the search field — never to
 * `<body>`.
 */
@Component({
  selector: 'naif-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifField, NaifInput, NaifTag],
  template: `<naif-field
      class="naif-filter-bar__search"
      [label]="placeholder() || words.search"
      labelHidden
    >
      <input
        naif-input
        type="search"
        role="searchbox"
        autocomplete="off"
        spellcheck="false"
        [placeholder]="placeholder() || words.search"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
        (keydown.enter)="search.emit(query())"
        (search)="$event.stopPropagation()"
      />
    </naif-field>
    @for (chip of filters(); track chip.id) {
      <naif-tag
        class="naif-filter-bar__chip"
        removable
        [label]="chip.label"
        [removeLabel]="removeName(chip)"
        (removed)="removeChip(chip, $index)"
        >{{ chip.label }}</naif-tag
      >
    }
    @if (filters().length > 0) {
      <button naif-button variant="flat" size="sm" (click)="cleared.emit()">
        {{ clearLabel() || words.clearFilters }}
      </button>
    }
    <ng-content />
    @if (count() !== null) {
      <span class="naif-filter-bar__count" aria-live="polite">{{ countWords() }}</span>
    }`,
  host: { class: 'naif-filter-bar' },
  styles: [
    `
      /* The datagrid's toolbar, alone (spec §12): the search, the tags in a
         row that wraps, the count at the end. */
      .naif-filter-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
        width: 100%;
      }
      .naif-filter-bar__search {
        width: 260px;
        max-width: 100%;
      }
      .naif-filter-bar__count {
        margin-inline-start: auto;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
    `,
  ],
})
export class NaifFilterBar {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);

  /** The search text. */
  readonly query = model('');
  /** The filters in force. */
  readonly filters = input<NaifFilterChip[]>([]);
  /** How many results; null shows no count. */
  readonly count = input<number | null>(null);
  /** The search's placeholder and name. Empty: the words' "Search". */
  readonly placeholder = input('');
  /** The word after the count ("results"). Empty: the words' "12 results". */
  readonly countLabel = input('');
  /** The way back to everything. Empty: the words' "Clear filters". */
  readonly clearLabel = input('');
  /** The word before a tag's words in its remove button's name. Empty: "Remove filter …". */
  readonly removeLabel = input('');
  /**
   * Enter in the search field, with its text. UIStruct's name (K-53); the
   * field's own native `search` event is stopped inside, so a listener here
   * hears this output only.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- UIStruct's name; the native event is stopped in the field
  readonly search = output<string>();
  /** A tag's remove button was pressed. */
  readonly removed = output<NaifFilterChip>();
  /** "Clear filters" was pressed. */
  readonly cleared = output<void>();

  private readonly number = computed(() => new Intl.NumberFormat(this.locale));

  /** "12 results": the count in the user's language, with its word. */
  protected readonly countWords = computed(() => {
    const n = this.number().format(this.count() ?? 0);
    return this.countLabel() ? `${n} ${this.countLabel()}` : this.words.results(n);
  });

  protected removeName(chip: NaifFilterChip): string {
    return this.removeLabel()
      ? `${this.removeLabel()} ${chip.label}`
      : this.words.removeFilter(chip.label);
  }

  /** A tag's ×: say so, then give the focus the removal takes away a new home. */
  protected removeChip(chip: NaifFilterChip, index: number): void {
    this.removed.emit(chip);
    // The page drops the tag (and this button) on the next render: the focus
    // goes to the remove button sliding into its slot, else to the search.
    afterNextRender(
      () => {
        const xs = this.host.querySelectorAll<HTMLButtonElement>('.naif-tag__remove');
        const next = xs[Math.min(index, xs.length - 1)];
        if (next) next.focus();
        else this.host.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
      },
      { injector: this.injector },
    );
  }
}
