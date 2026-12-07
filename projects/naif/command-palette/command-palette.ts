import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ɵnaifFocusBack as naifFocusBack,
  ɵnaifLockScroll as naifLockScroll,
  ɵnaifModalClosed as naifModalClosed,
  ɵnaifModalOpened as naifModalOpened,
  ɵnaifOnScrim as naifOnScrim,
  ɵnaifUnlockScroll as naifUnlockScroll,
  ɵnaifWrapTab as naifWrapTab,
  type NaifStatus,
} from '@akcelik/naif/core';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifKbd } from '@akcelik/naif/kbd';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NaifLoadingLine } from '@akcelik/naif/loading-line';
import { NAIF_LAYER_STYLES } from '@akcelik/naif/overlay';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifTag } from '@akcelik/naif/tag';
import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A command's badge, as UIStruct named its tones. Colour is a state in
 * Naif: `success`, `warning` and `critical` are drawn as a status (ok,
 * watch, critical); `neutral` and `accent` as a tag.
 */
export type NaifCommandBadgeStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';

/** One command the palette can find. */
export interface NaifCommandItem {
  /** Stable key; it comes back with `(select)`. */
  id: string;
  label: string;
  /** Said at the row's end: a category, the place it lives ("Virtual machines · DC2"). */
  group?: string;
  /**
   * The section it is listed under. A palette fed from several sources —
   * the objects of one product, another's, the platform's pages — reads as
   * one list without headings.
   */
  section?: string;
  /**
   * A badge before the group: which product a result belongs to, where the
   * same VM is three results. Its words are part of the option's name.
   * `tone` (a free colour in UIStruct) is not drawn: colour is a state.
   */
  badge?: { label: string; status?: NaifCommandBadgeStatus; tone?: string };
  /** A quiet second line under the label. */
  description?: string;
  /** A Naif icon before the label. */
  icon?: NaifIconKey;
  /** A shortcut at the row's end, drawn as a key ("G then V"). */
  hint?: string;
  /** More words it is found by, beyond its label, group and section. */
  keywords?: string[];
  /** Anything the page wants back with `(select)`. */
  data?: unknown;
}

/** How well a query finds a command: `score` 0 is best; `by` the keyword it was found by, if not the label. */
export interface NaifCommandMatch {
  score: number;
  by: string | null;
}

/** Lower case, without marks: "İkon", "ikon" and "Ikon" are one word. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase();

/**
 * The command palette's ranking (K-52), for a page that ranks its own
 * places the same way: 0 the label itself, 1 the label starts with the
 * query, 2 a word of it does, 3 the query is inside it; then a keyword that
 * starts with it (4) or holds it (5). Case and marks do not count ("AĞAÇ"
 * finds "agac"). `null`: not found, or nothing asked.
 *
 *   naifCommandMatch('mig', 'Live migrate') → { score: 2, by: null }
 *   naifCommandMatch('vmotion', 'Live migrate', ['vMotion']) → { score: 4, by: 'vMotion' }
 */
export function naifCommandMatch(
  query: string,
  label: string,
  keywords: readonly string[] = [],
): NaifCommandMatch | null {
  const q = fold(query.trim());
  if (!q) return null;
  const name = fold(label);
  const score =
    name === q
      ? 0
      : name.startsWith(q)
        ? 1
        : name.split(/[\s-]+/).some((w) => w.startsWith(q))
          ? 2
          : name.includes(q)
            ? 3
            : -1;
  if (score >= 0) return { score, by: null };
  const starts = keywords.find((k) => fold(k).startsWith(q));
  const within = starts ?? keywords.find((k) => fold(k).includes(q));
  return within ? { score: starts ? 4 : 5, by: within } : null;
}

const STATUS: Partial<Record<NaifCommandBadgeStatus, NaifStatus>> = {
  success: 'success',
  warning: 'warning',
  critical: 'critical',
};

let nextId = 0;

/**
 * The command palette (UIStruct `strct-command-palette`, decision K-52): Ctrl K
 * (⌘K) anywhere, a field, and under it the commands and places that match —
 * a search over everything the console can do or show.
 *
 *   <naif-command-palette [items]="commands" [(open)]="paletteOpen"
 *                         (select)="run($event)" />
 *
 * Mount it once near the app's root. It opens with its two-way `open` or
 * the built-in Ctrl K / ⌘K (`hotkey`); a shortcut some other listener has
 * already taken is left alone.
 *
 * It is a layer (spec §17, K-9): the dialog's sheet, lifted by its shadow, over the
 * scrim, as wide as a form dialog (640 px), a seventh of the window from the
 * top. The field is a plate (K-8), its focus the accent's tint; the rows are
 * the menu's, the keyboard's place the inward halo (K-14); a section's
 * heading is a LABEL. While results are on their way the loading line runs
 * along the top of the list; with none yet, the state says "Searching…" in
 * the list's place (§19 — no spinner). No match is the state's one line.
 *
 * Keyboard: ↓ ↑ go round the options across every section, Home and End go
 * to the ends, Enter picks the active one and closes, Esc closes. It is the
 * ARIA combobox pattern — the field a `combobox`, the list a `listbox`, a
 * section a named `group`, a row an `option` named by all its words —
 * inside a modal `dialog`; the focus stays in the field and comes back to
 * where it was when the palette closes.
 *
 * Ranking (`naifCommandMatch`): the label itself, its start, a word's start,
 * inside it; then the group, the section and the keywords. With `filter`
 * false the palette is the server's: the items are shown as given, and the
 * typed query reaches the page through the two-way `query`. The results
 * keep their sections together, in `sectionOrder` and then as they come.
 *
 * `inline` draws it open in the flow of the page, not modal — for
 * documentation and tests.
 */
@Component({
  selector: 'naif-command-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [
    NaifField,
    NaifInput,
    NaifIcon,
    NaifKbd,
    NaifLoadingLine,
    NaifEmptyState,
    NaifBadge,
    NaifTag,
  ],
  template: `@if (!native && open() && !inline()) {
      <div class="naif-command-palette__scrim" data-naif-scrim aria-hidden="true"></div>
    }
    <!-- naif-cmdp, naif-cmdp__*: UIStruct's classes for the same panel and
         row parts, hooks for the apps written on it (K-69); no style reads
         them. -->
    <dialog
      #panel
      class="naif-layer naif-command-palette naif-cmdp"
      [class.naif-command-palette--inline]="inline()"
      [class.naif-layer--inline]="inline()"
      [attr.open]="inline() ? '' : null"
      [attr.aria-modal]="inline() ? null : 'true'"
      [attr.aria-label]="placeholderText()"
      (cancel)="onCancel($event)"
      (close)="onPlatformClose()"
    >
      @if (open() || inline()) {
        <div class="naif-command-palette__search">
          <naif-field [label]="placeholderText()" labelHidden icon="search" size="lg">
            <input
              #input
              naif-input
              type="text"
              role="combobox"
              autocomplete="off"
              spellcheck="false"
              aria-autocomplete="list"
              [attr.aria-expanded]="filtered().length ? 'true' : 'false'"
              [attr.aria-controls]="filtered().length ? listId : null"
              [attr.aria-activedescendant]="filtered().length ? optionId(activeIndex()) : null"
              [placeholder]="placeholderText()"
              [value]="query()"
              (input)="onType($event)"
              (select)="$event.stopPropagation()"
            />
            <naif-kbd aria-hidden="true">Esc</naif-kbd>
          </naif-field>
        </div>
        <div class="naif-command-palette__results">
          @if (loading() && filtered().length) {
            <naif-loading-line
              class="naif-command-palette__line"
              active
              [label]="loadingText() || words.searching"
            />
          }
          @if (filtered().length) {
            <!-- A press on a row keeps the focus in the field. -->
            <div
              class="naif-command-palette__list"
              role="listbox"
              [id]="listId"
              [attr.aria-label]="placeholderText()"
              (mousedown)="$event.preventDefault()"
            >
              @for (section of sections(); track section.id) {
                <!-- A section is a group with a heading, not an option: the
                     arrows go through every option across every section. -->
                <div
                  class="naif-command-palette__group"
                  role="group"
                  [attr.aria-labelledby]="section.label ? section.id : null"
                >
                  @if (section.label) {
                    <div class="naif-command-palette__section" [id]="section.id">
                      {{ section.label }}
                    </div>
                  }
                  @for (row of section.rows; track row.item.id) {
                    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- the pointer's way to an option; the keyboard picks it from the field (aria-activedescendant) -->
                    <div
                      class="naif-command-palette__item"
                      role="option"
                      [id]="optionId(row.index)"
                      [attr.aria-selected]="row.index === activeIndex() ? 'true' : 'false'"
                      [class.naif-command-palette__item--active]="row.index === activeIndex()"
                      (click)="pick(row.item)"
                      (mousemove)="activeIndex.set(row.index)"
                    >
                      @if (row.item.icon) {
                        <naif-icon
                          class="naif-command-palette__icon"
                          [name]="row.item.icon"
                          [size]="14"
                        />
                      }
                      <span class="naif-command-palette__text">
                        <span class="naif-command-palette__label">{{ row.item.label }}</span>
                        @if (row.item.description) {
                          <span class="naif-command-palette__desc">{{ row.item.description }}</span>
                        }
                      </span>
                      @if (row.item.hint) {
                        <naif-kbd dir="ltr">{{ row.item.hint }}</naif-kbd>
                      }
                      @if (row.item.badge; as badge) {
                        @if (statusOf(badge.status); as state) {
                          <naif-badge
                            class="naif-command-palette__badge naif-cmdp__badge"
                            [status]="state"
                            >{{ badge.label }}</naif-badge
                          >
                        } @else {
                          <naif-tag class="naif-command-palette__badge naif-cmdp__badge">{{
                            badge.label
                          }}</naif-tag>
                        }
                      }
                      @if (row.item.group) {
                        <span class="naif-command-palette__group-tag naif-cmdp__group">{{
                          row.item.group
                        }}</span>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          } @else if (loading() && loadingText() === '') {
            <!-- UIStruct drew its spinner alone for an empty loadingText: the line alone here. -->
            <naif-loading-line
              class="naif-command-palette__line"
              active
              [label]="words.searching"
            />
          } @else if (loading()) {
            <naif-empty-state
              [level]="null"
              variant="loading"
              [title]="loadingText() ?? words.searching"
            />
          } @else {
            <naif-empty-state
              [level]="null"
              variant="no-match"
              [query]="query()"
              [title]="emptyLine()"
              (clear)="clearQuery()"
            />
          }
        </div>
      }
    </dialog>`,
  host: {
    class: 'naif-command-palette-host',
    '(document:keydown)': 'onGlobalKey($event)',
    '(keydown)': 'onKey($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'onClick($event)',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-command-palette-host {
        display: contents;
      }
      /* The dialog's sheet, a seventh of the window from the top, as wide as
         a form; only the list scrolls. The UA hides a closed dialog with
         display: none — flex is given only to an open one. */
      .naif-layer.naif-command-palette {
        inset: 0;
        z-index: var(--nf-z-dialog);
        width: min(var(--nf-dialog-w-m), calc(100vw - 40px));
        max-width: none;
        height: fit-content;
        max-height: 60vh;
        margin: 14vh auto auto;
        flex-direction: column;
      }
      .naif-layer.naif-command-palette[open] {
        display: flex;
      }
      .naif-layer.naif-command-palette--inline {
        position: relative;
        inset: auto;
        z-index: auto;
        width: min(var(--nf-dialog-w-m), 100%);
        /* In a grid or a flex row it narrows with its box. */
        min-width: 0;
        max-height: none;
        margin: 0;
      }
      .naif-command-palette::backdrop {
        background: var(--nf-overlay-scrim);
      }
      .naif-command-palette__scrim {
        position: fixed;
        inset: 0;
        z-index: var(--nf-z-dialog);
        background: var(--nf-overlay-scrim);
      }
      .naif-command-palette__search {
        flex: none;
        padding: 12px;
      }
      .naif-command-palette__search .naif-kbd {
        flex: none;
      }
      .naif-command-palette__results {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding-bottom: 6px;
        --naif-empty-state-inset: 12px;
      }
      /* The loading line along the list's top edge: it takes no room, the
         rows do not move. */
      .naif-command-palette__line {
        position: sticky;
        top: 0;
        z-index: 1;
        margin-bottom: calc(-1 * var(--nf-mark));
      }
      .naif-command-palette__section {
        padding: 10px 12px 4px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      /* A row: the menu's. The pointer tints it; the keyboard's place — the
         one Enter picks — is the halo turned inward (K-14). */
      .naif-command-palette__item {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: var(--nf-menu-item-h);
        padding: 4px 12px;
        font: var(--nf-type-control);
        font-weight: 400;
        letter-spacing: var(--nf-type-control-tracking);
        color: var(--nf-text-primary);
        cursor: pointer;
      }
      .naif-command-palette__item:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-surface-hover);
      }
      .naif-command-palette__item--active {
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-command-palette__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-command-palette__text {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-width: 0;
      }
      .naif-command-palette__label,
      .naif-command-palette__desc,
      .naif-command-palette__group-tag {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-command-palette__desc {
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      .naif-command-palette__badge {
        flex: none;
      }
      /* The label is what is searched for: a long group gives way first. */
      .naif-command-palette__group-tag {
        flex: 0 1000 auto;
        min-width: 0;
        max-width: 55%;
        font: var(--nf-type-small);
        color: var(--nf-text-secondary);
      }
      @media (forced-colors: active) {
        .naif-command-palette__item--active {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NaifCommandPalette {
  private readonly doc = inject(DOCUMENT);
  protected readonly words = inject(NAIF_TEXT);
  /** True where the browser has `showModal()` and the top layer. */
  protected readonly native =
    typeof this.doc.defaultView?.HTMLDialogElement?.prototype.showModal === 'function';

  /** The commands it can find. */
  readonly items = input<NaifCommandItem[]>([]);
  /** Open or closed; bind `[(open)]`, or set it. */
  readonly open = model(false);
  /** Ctrl K and ⌘K open and close it from anywhere. */
  readonly hotkey = input(true, { transform: booleanAttribute });
  /** The field's placeholder and the palette's name. Empty: the words' "Type a command or search…". */
  readonly placeholder = input('');
  /**
   * Before the query that found nothing. Unset: the words' "No matches
   * for"; `''`: the query alone, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** The most rows it draws. */
  readonly maxResults = input(50);
  /**
   * Its own ranked filtering. False for a palette the server answers: the
   * items are drawn as given, and the query reaches the page through `query`.
   */
  readonly filter = input(true, { transform: booleanAttribute });
  /** The order of the sections — the product the user is in first; the rest as they come. */
  readonly sectionOrder = input<readonly string[]>([]);
  /** Results are on their way (a server-backed palette). */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * Said while they are. Unset: the words' "Searching…"; `''`: the loading
   * line alone, as UIStruct drew its spinner alone. The line keeps its name.
   */
  readonly loadingText = input<string>();
  /** Drawn open in the page, not modal: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });
  /**
   * A command was chosen (Enter or a press); the palette has closed. The
   * field's own native `select` event is stopped inside, so a listener here
   * hears this output only.
   */
  // eslint-disable-next-line @angular-eslint/no-output-native -- the canonical name (K-62); the native event is stopped in the field
  readonly select = output<NaifCommandItem>();
  /** UIStruct's name for {@link select}. */
  readonly picked = output<NaifCommandItem>();
  /** What is typed; two-way, so a page can answer it. Empties on each opening. */
  readonly query = model('');

  protected readonly activeIndex = signal(0);
  protected readonly listId = `naif-command-palette-${nextId++}`;
  protected readonly placeholderText = computed(
    () => this.placeholder() || this.words.commandSearch,
  );
  protected readonly emptyLine = computed(() =>
    [this.emptyText() ?? this.words.noMatchesFor, `“${this.query().trim()}”`]
      .filter(Boolean)
      .join(' '),
  );

  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('input');
  private shown = false;
  private opener: HTMLElement | null = null;
  private pressOnScrim = false;

  /** Ranked, cut to `maxResults`, each section kept together. */
  protected readonly filtered = computed(() => {
    const items = this.items();
    const max = this.maxResults();
    if (!this.filter() || !this.query().trim()) return this.bySection(items.slice(0, max));
    const q = this.query();
    const scored: { item: NaifCommandItem; score: number }[] = [];
    for (const item of items) {
      const keys = [item.group ?? '', item.section ?? '', ...(item.keywords ?? [])].filter(Boolean);
      const found = naifCommandMatch(q, item.label, keys);
      if (found) scored.push({ item, score: found.score });
    }
    return this.bySection(
      scored
        .sort((a, b) => a.score - b.score)
        .slice(0, max)
        .map((s) => s.item),
    );
  });

  /**
   * The results in their drawn order, in sections. The index each row
   * carries is the one the arrows and `aria-activedescendant` use: what the
   * keys do and what the eye sees are the same list.
   */
  protected readonly sections = computed(() => {
    const out: { label: string; id: string; rows: { item: NaifCommandItem; index: number }[] }[] =
      [];
    this.filtered().forEach((item, index) => {
      const label = item.section ?? '';
      const last = out[out.length - 1];
      if (last && last.label === label) last.rows.push({ item, index });
      else out.push({ label, id: `${this.listId}-section-${out.length}`, rows: [{ item, index }] });
    });
    return out;
  });

  constructor() {
    // Results that come late may shrink under the active one.
    effect(() => {
      const length = this.filtered().length;
      if (this.activeIndex() >= length) this.activeIndex.set(Math.max(0, length - 1));
    });
    // Each opening starts empty, on the first row.
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.query.set('');
        this.activeIndex.set(0);
      });
    });
    afterRenderEffect(() => {
      const open = this.open() && !this.inline();
      untracked(() => this.sync(open));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.shown) this.hide();
    });
  }

  protected optionId(index: number): string {
    return `${this.listId}-option-${index}`;
  }

  protected statusOf(status: NaifCommandBadgeStatus | undefined): NaifStatus | null {
    return (status && STATUS[status]) || null;
  }

  private bySection(list: NaifCommandItem[]): NaifCommandItem[] {
    const rank = new Map<string, number>();
    this.sectionOrder().forEach((name, i) => rank.set(name, i));
    let next = rank.size;
    for (const item of list) {
      const key = item.section ?? '';
      if (!rank.has(key)) rank.set(key, next++);
    }
    if (rank.size < 2) return list;
    return [...list].sort((a, b) => rank.get(a.section ?? '')! - rank.get(b.section ?? '')!);
  }

  private sync(open: boolean): void {
    if (open && !this.shown) this.show();
    else if (!open && this.shown) this.hide();
  }

  private show(): void {
    const panel = this.panel().nativeElement;
    this.shown = true;
    const active = this.doc.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    if (this.native) {
      if (!panel.open) panel.showModal();
      naifModalOpened(panel);
    } else {
      panel.setAttribute('open', '');
    }
    naifLockScroll(this.doc);
    this.inputRef()?.nativeElement.focus();
  }

  private hide(): void {
    const panel = this.panel().nativeElement;
    this.shown = false;
    if (this.native) {
      naifModalClosed(panel);
      if (panel.open) panel.close();
    } else {
      panel.removeAttribute('open');
    }
    naifUnlockScroll(this.doc);
    const back = this.opener;
    this.opener = null;
    naifFocusBack(back, this.doc);
  }

  /** Ctrl K, ⌘K: open or close it, unless something else took the key. */
  protected onGlobalKey(event: KeyboardEvent): void {
    if (!this.hotkey() || this.inline() || event.defaultPrevented || event.altKey) return;
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    this.open.update((open) => !open);
  }

  protected onType(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(0);
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.shown && !this.inline()) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.move(-1);
        break;
      case 'Home':
        event.preventDefault();
        this.moveTo(0);
        break;
      case 'End':
        event.preventDefault();
        this.moveTo(this.filtered().length - 1);
        break;
      case 'Enter': {
        const item = this.filtered()[this.activeIndex()];
        if (!item || !(event.target instanceof HTMLInputElement)) return;
        event.preventDefault();
        this.pick(item);
        break;
      }
      case 'Escape':
        if (event.defaultPrevented || event.isComposing || this.inline()) return;
        event.preventDefault();
        this.close();
        break;
      case 'Tab':
        if (!this.inline()) naifWrapTab(event, this.panel().nativeElement);
        break;
    }
  }

  private move(delta: number): void {
    const n = this.filtered().length;
    if (n) this.moveTo((this.activeIndex() + delta + n) % n);
  }

  private moveTo(index: number): void {
    if (index < 0) return;
    this.activeIndex.set(index);
    this.doc.getElementById(this.optionId(index))?.scrollIntoView?.({ block: 'nearest' });
  }

  protected pick(item: NaifCommandItem): void {
    this.close();
    this.select.emit(item);
    this.picked.emit(item);
  }

  protected clearQuery(): void {
    this.query.set('');
    this.activeIndex.set(0);
    this.inputRef()?.nativeElement.focus();
  }

  /** Close it; the focus goes back to where it was. */
  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.sync(false);
  }

  /** The platform asks to close (Esc in the top layer, a back gesture). */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  /** The platform closed it by itself. */
  protected onPlatformClose(): void {
    if (this.shown && this.open()) this.close();
  }

  protected onPointerDown(event: MouseEvent): void {
    this.pressOnScrim = this.shown && naifOnScrim(event, this.panel().nativeElement);
  }

  protected onMouseDown(event: MouseEvent): void {
    if (this.shown && naifOnScrim(event, this.panel().nativeElement)) event.preventDefault();
  }

  /** A press that began and ended on the scrim closes it: it only finds, nothing is lost. */
  protected onClick(event: MouseEvent): void {
    const scrim = this.pressOnScrim && naifOnScrim(event, this.panel().nativeElement);
    this.pressOnScrim = false;
    if (scrim) this.close();
  }
}
