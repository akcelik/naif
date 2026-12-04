import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { Router } from '@angular/router';
import { NaifButton } from '@akcelik/naif/button';
import { NaifDialog, NaifDialogBody } from '@akcelik/naif/dialog';
import { NaifField, NaifInput } from '@akcelik/naif/field';
import { NaifState, provideNaifStateText } from '@akcelik/naif/state';
import { NaifTooltip } from '@akcelik/naif/tooltip';
import { COMPONENTS, TABS } from '../catalog';
import { anchorOf } from './fihrist';

/** One place the search can take the reader: a component's bâb, or a chapter. */
export interface Found {
  name: string;
  /** The chapter's word ("Kontroller"); "Bölüm" for a chapter itself. */
  chapter: string;
  /** The spec's section: "§8", or a chapter's "§7–§9". */
  section: string;
  path: string;
  /** The bâb's anchor; none for a chapter, or a component that is a chapter. */
  anchor: string | null;
  kind: 'component' | 'chapter';
  /** The other name it was found by ("NaifCombobox"), when not its own. */
  by: string | null;
}

/** Lower case, without marks: "İkon", "ikon" and "Ikon" are one word. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase();

/** The chapters in the bar's order: the written ones, then the path (Yol). */
const CHAPTERS = [
  ...TABS.filter((t) => t.id !== 'durum' && t.progress !== 'pending'),
  ...TABS.filter((t) => t.id === 'durum'),
];
const label = (path: string) => CHAPTERS.find((t) => '/' + t.id === path)?.label ?? '';

const PLACES = [
  ...COMPONENTS.filter((c) => c.path).map((c) => ({
    found: {
      name: c.name,
      chapter: label(c.path!),
      section: c.section,
      path: c.path!,
      // The icon is a chapter of its own: its page is its bâb.
      anchor: c.path === '/ikonlar' ? null : anchorOf(c.name),
      kind: 'component' as const,
      by: null,
    },
    keys: (c.keys ?? '').split(/\s+/).filter(Boolean),
  })),
  ...CHAPTERS.map((t) => ({
    found: {
      name: t.label,
      chapter: 'Bölüm',
      section: t.sections,
      path: t.id === 'giris' ? '/' : '/' + t.id,
      anchor: null,
      kind: 'chapter' as const,
      by: null,
    },
    keys: (t.keys ?? '').split(/\s+/).filter(Boolean),
  })),
];

/**
 * What a query finds, best first: the name itself, the name starting with
 * it, a word of the name, anywhere in the name; then a key that is the
 * query, a key starting with it, then anywhere in a key. Among names found
 * alike the shorter comes first ("Tree" before "Tree select"); other ties
 * keep the book's order. An empty query finds nothing: the dialog shows the
 * whole index instead.
 */
export function findPlaces(query: string): Found[] {
  const q = fold(query.trim());
  if (!q) return [];
  const scored: { found: Found; score: number; order: number }[] = [];
  PLACES.forEach((place, order) => {
    const name = fold(place.found.name);
    let score =
      name === q
        ? 0
        : name.startsWith(q)
          ? 1
          : name.split(/[\s-]+/).some((w) => w.startsWith(q))
            ? 2
            : name.includes(q)
              ? 3
              : -1;
    let by: string | null = null;
    if (score < 0) {
      const exact = place.keys.find((k) => fold(k) === q);
      const starts = exact ?? place.keys.find((k) => fold(k).startsWith(q));
      const within = starts ?? place.keys.find((k) => fold(k).includes(q));
      if (within) {
        score = exact ? 4 : starts ? 5 : 6;
        by = within;
      }
    }
    if (score >= 0) scored.push({ found: { ...place.found, by }, score, order });
  });
  const shorter = (a: Found, b: Found, score: number): number =>
    score < 4 ? a.name.length - b.name.length : 0;
  return scored
    .sort((a, b) => a.score - b.score || shorter(a.found, b.found, a.score) || a.order - b.order)
    .map((s) => s.found);
}

/** The whole book, chapter by chapter, each with its components. */
const INDEX = CHAPTERS.map((t) => ({
  chapter: PLACES.find((p) => p.found.kind === 'chapter' && p.found.name === t.label)!.found,
  components: PLACES.filter((p) => p.found.kind === 'component' && p.found.path === '/' + t.id).map(
    (p) => p.found,
  ),
}));

/**
 * The search: a component found by its name, its class, its selector or
 * another library's word for it, and the reader taken to its bâb. A plate
 * in the bar opens it, as do / and Ctrl+K anywhere but in a text field. It
 * is a Naif dialog, as wide as a form: a field, and under it the places as
 * links — with nothing typed, the whole book's index. Arrow keys go down the
 * list and back to the field; Enter in the field takes the first. The
 * places scroll under the field, so the dialog does not change its height
 * as the query does. On arriving, focus is on the bâb's title (or its
 * figure), so the keyboard and a screen reader start there.
 */
@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NaifButton, NaifDialog, NaifDialogBody, NaifField, NaifInput, NaifState, NaifTooltip],
  providers: [provideNaifStateText({ clearFilter: 'Aramayı temizle' })],
  host: { '(document:keydown)': 'shortcut($event)' },
  template: `
    <button
      class="search__open"
      naif-button
      variant="ghost"
      size="s"
      icon="search"
      aria-keyshortcuts="/ Control+K"
      naifTooltip="Kısayol: /"
      (click)="open.set(true)"
    >
      <span class="search__word">Ara</span>
    </button>
    <naif-dialog heading="Bileşen ara" dismissable [(open)]="open" (closed)="query.set('')">
      <ng-template naifDialogBody>
        <naif-field label="Ad, sınıf ya da seçici">
          <input
            naif-input
            type="search"
            autocomplete="off"
            spellcheck="false"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown)="fieldKey($event)"
          />
        </naif-field>
        <p class="search__count nf-label" lang="tr" aria-live="polite">{{ count() }}</p>
        <div class="search__results">
          @if (query().trim() && !found().length) {
            <naif-state
              state="no-match"
              [query]="query()"
              heading="Bu adla bir bileşen yok"
              (clear)="query.set('')"
            />
          } @else {
            <div class="search__places">
              @if (query().trim()) {
                <ol class="search__list">
                  @for (f of found(); track f.path + f.anchor + f.name) {
                    <li>
                      <a
                        class="search__place"
                        [href]="href(f)"
                        (click)="go($event, f)"
                        (keydown)="listKey($event)"
                      >
                        <span
                          class="search__name"
                          [attr.lang]="f.kind === 'component' ? 'en' : 'tr'"
                          >{{ f.name }}</span
                        >
                        @if (f.by) {
                          <span class="search__by" lang="en">{{ f.by }}</span>
                        }
                        <span class="search__where">{{ f.chapter }} · {{ f.section }}</span>
                      </a>
                    </li>
                  }
                </ol>
              } @else {
                @for (part of index; track part.chapter.path) {
                  <a
                    class="search__place search__place--chapter"
                    [href]="href(part.chapter)"
                    (click)="go($event, part.chapter)"
                    (keydown)="listKey($event)"
                  >
                    <span class="search__name" lang="tr">{{ part.chapter.name }}</span>
                    <span class="search__where">{{ part.chapter.section }}</span>
                  </a>
                  @if (part.components.length) {
                    <ol class="search__list" [attr.aria-label]="part.chapter.name">
                      @for (f of part.components; track f.name) {
                        <li>
                          <a
                            class="search__place search__place--in"
                            [href]="href(f)"
                            (click)="go($event, f)"
                            (keydown)="listKey($event)"
                          >
                            <span class="search__name" lang="en">{{ f.name }}</span>
                            <span class="search__where">{{ f.section }}</span>
                          </a>
                        </li>
                      }
                    </ol>
                  }
                }
              }
            </div>
          }
        </div>
      </ng-template>
    </naif-dialog>
  `,
  styles: `
    :host {
      display: contents;
    }
    .search__open {
      margin-inline-end: 16px;
    }
    /* In a narrow bar the glyph alone, so the tools still fit beside the
       mark; the word stays the button's name. */
    @media (max-width: 600px) {
      .search__word {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }
    .search__count {
      margin: 18px 0 6px;
      color: var(--nf-text-tertiary);
    }
    /* The places scroll under the field, which stays where it is: the
       dialog keeps one height whatever the query finds, so nothing jumps
       while the reader types. */
    .search__results {
      height: clamp(160px, calc(100vh - 340px), 480px);
      overflow-y: auto;
    }
    .search__list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* A place: its name, the other name it was found by, and where it is —
       one line, the plate's hover tone under the hand, the inward halo under
       the keyboard (it lives inside a sheet). */
    .search__place {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 12px;
      min-height: var(--nf-menu-item-h);
      padding: 6px 10px;
      color: var(--nf-text-primary);
      font: var(--nf-type-control);
      text-decoration: none;
    }
    .search__place:hover {
      background: var(--nf-surface-hover);
    }
    .search__place:focus-visible {
      outline: 1px solid transparent;
      box-shadow: var(--nf-focus-halo-inset);
    }
    .search__place--chapter {
      margin-top: 10px;
      font-weight: 500;
    }
    .search__place--in {
      padding-inline-start: 28px;
    }
    .search__name {
      flex: none;
    }
    .search__by {
      color: var(--nf-text-secondary);
      font: var(--nf-type-mono);
    }
    .search__where {
      margin-inline-start: auto;
      color: var(--nf-text-tertiary);
      font: var(--nf-type-small);
      white-space: nowrap;
    }
    @media (forced-colors: active) {
      .search__place:focus-visible {
        outline: 1px solid Highlight;
        outline-offset: -1px;
      }
    }
  `,
})
export class AppSearch {
  private readonly router = inject(Router);
  private readonly scroller = inject(ViewportScroller);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly found = computed(() => findPlaces(this.query()));
  protected readonly index = INDEX;
  private readonly places = INDEX.reduce((n, p) => n + 1 + p.components.length, 0);
  protected readonly count = computed(() =>
    this.query().trim() ? `${this.found().length} sonuç` : `${this.places} yer`,
  );

  /** / or Ctrl+K opens the search, unless the reader is typing somewhere. */
  protected shortcut(e: KeyboardEvent): void {
    if (this.open() || e.defaultPrevented) return;
    const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey;
    const k = e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey;
    if (!slash && !k) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))
      return;
    e.preventDefault();
    this.open.set(true);
  }

  protected href(f: Found): string {
    return this.router.serializeUrl(
      this.router.createUrlTree([f.path], { fragment: f.anchor ?? undefined }),
    );
  }

  /** Down from the field goes into the list; Enter takes the first place. */
  protected fieldKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.links()[0]?.focus();
    } else if (e.key === 'Enter') {
      const first = this.query().trim() ? this.found()[0] : undefined;
      if (first) {
        e.preventDefault();
        this.take(first);
      }
    }
  }

  /** Up and down the list; up from the first goes back to the field. */
  protected listKey(e: KeyboardEvent): void {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = this.links();
    const at = links.indexOf(e.target as HTMLAnchorElement);
    if (at < 0) return;
    e.preventDefault();
    const next = at + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) this.dialogEl()?.querySelector<HTMLInputElement>('input')?.focus();
    else links[Math.min(next, links.length - 1)].focus();
  }

  /** A plain click is taken in the page; a click for a new tab goes to the browser. */
  protected go(e: MouseEvent, f: Found): void {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    this.take(f);
  }

  private take(f: Found): void {
    this.open.set(false);
    void this.router.navigate([f.path], { fragment: f.anchor ?? undefined }).then(() => {
      afterNextRender(
        () => {
          const doc = this.host.nativeElement.ownerDocument;
          if (f.anchor) this.scroller.scrollToAnchor(f.anchor);
          else this.scroller.scrollToPosition([0, 0]);
          const title = f.anchor
            ? (doc.getElementById(`${f.anchor}-h`) ?? doc.getElementById(f.anchor))
            : doc.querySelector<HTMLElement>('main h1');
          if (!title) return;
          if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
          title.setAttribute('data-arrival', '');
          title.focus({ preventScroll: true });
        },
        { injector: this.injector },
      );
    });
  }

  private dialogEl(): HTMLElement | null {
    // Its own: a page of dialogs (Katmanlar) has open ones drawn inline.
    return this.host.nativeElement.querySelector('dialog[open]');
  }

  private links(): HTMLAnchorElement[] {
    return Array.from(this.dialogEl()?.querySelectorAll<HTMLAnchorElement>('.search__place') ?? []);
  }
}
