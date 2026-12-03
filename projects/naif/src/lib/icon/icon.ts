import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { naifWarn } from '../dev/warn';
import { NAIF_GLYPH_ICONS, NAIF_ICONS, NaifIconName } from './glyphs';

/**
 * The pen an icon is drawn with (spec §21): an object glyph 1.1, an interface
 * icon 1.3, a chevron 1.5 — the same at every size, because the drawing
 * carries `vector-effect: non-scaling-stroke`.
 */
export type NaifIconWeight = 'glyph' | 'ui' | 'chevron';

/**
 * App icons, by name, drawn on the same 16 grid. A signal: an icon drawn
 * before its name was registered is drawn when it is (review R-45).
 */
const registered = signal<ReadonlyMap<string, string>>(new Map());

/** The drawing for a name: its own, never one the object prototype has ("constructor"). */
function drawingOf(name: string): string | undefined {
  return Object.hasOwn(NAIF_ICONS, name)
    ? (NAIF_ICONS as Record<string, string>)[name]
    : registered().get(name);
}

/**
 * Add an icon of your own, as the inner markup of a 0 0 16 16 drawing:
 *
 *   registerNaifIcon('rack-unit', '<rect x="2.5" y="6" width="11" height="4"/>');
 *
 * The markup is trusted and rendered as given — register only drawings you
 * ship, never strings from users or an API. A built-in name keeps its
 * drawing: the library's meaning of "host" is the same in every app. An icon
 * already on screen is drawn the moment its name is registered.
 */
export function registerNaifIcon(name: string, markup: string): void {
  if (Object.hasOwn(NAIF_ICONS, name)) {
    if (typeof ngDevMode !== 'undefined' && ngDevMode)
      naifWarn(
        'naif-icon',
        `"${name}" is a built-in icon; the registration is ignored and the built-in drawn. ` +
          'Register yours under a name of its own.',
        `built-in\u0000${name}`,
      );
    return;
  }
  registered.update((icons) => new Map(icons).set(name, markup));
}

/** The weight a name is drawn with when the call site does not give one. */
export function naifIconWeight(name: string): NaifIconWeight {
  if (name.startsWith('chev-')) return 'chevron';
  return NAIF_GLYPH_ICONS.has(name) ? 'glyph' : 'ui';
}

/**
 * A Naif icon:
 *
 *   <naif-icon name="host" />                      decorative, 16px, glyph pen
 *   <naif-icon name="refresh" [size]="14" />
 *   <naif-icon name="warning" label="Warning" />   meaningful: role="img"
 *
 * Left without a size it takes `--naif-icon-size` from around it — a button
 * sets 14px — and otherwise 16px. Without a label it is hidden from assistive
 * technology, which is what an icon beside its own words should be; an
 * icon-only button carries the label on the button, not here (spec §21).
 */
@Component({
  selector: 'naif-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-linecap="butt"
    stroke-linejoin="miter"
    focusable="false"
    [attr.role]="label() ? 'img' : null"
    [attr.aria-label]="label() || null"
    [attr.aria-hidden]="label() ? null : 'true'"
    [innerHTML]="markup()"
  ></svg>`,
  host: {
    class: 'naif-icon',
    '[class.naif-icon--glyph]': "shownWeight() === 'glyph'",
    '[class.naif-icon--chevron]': "shownWeight() === 'chevron'",
    '[style.--naif-icon-size.px]': 'size() ?? null',
  },
  styles: [
    `
      .naif-icon {
        display: inline-flex;
        flex: none;
        width: var(--naif-icon-size, var(--nf-icon));
        height: var(--naif-icon-size, var(--nf-icon));
        line-height: 0;
      }
      .naif-icon > svg {
        display: block;
        width: 100%;
        height: 100%;
        stroke-width: var(--nf-icon-stroke-ui);
      }
      /* The pen is the same at 12px and at 24px. vector-effect does not
         inherit, so it is set on the shapes, which are what draw. */
      .naif-icon > svg * {
        vector-effect: non-scaling-stroke;
      }
      .naif-icon--glyph > svg {
        stroke-width: var(--nf-icon-stroke-glyph);
      }
      .naif-icon--chevron > svg {
        stroke-width: var(--nf-icon-stroke-chevron);
      }
    `,
  ],
})
export class NaifIcon {
  private readonly sanitizer = inject(DomSanitizer);

  /** Built-in name (`NaifIconName`) or one added with `registerNaifIcon`. */
  readonly name = input.required<NaifIconName | (string & {})>();
  /** Size in px: 12, 14, 15, 16, 20 or 24 (spec §21). Unset: inherited, else 16. */
  readonly size = input<number | undefined>(undefined);
  /** The pen; unset, it follows the name (`naifIconWeight`). */
  readonly weight = input<NaifIconWeight | undefined>(undefined);
  /** Accessible name. Empty: decorative and hidden from assistive technology. */
  readonly label = input('');

  readonly shownWeight = computed<NaifIconWeight>(
    () => this.weight() ?? naifIconWeight(this.name()),
  );

  protected readonly markup = computed<SafeHtml>(() => {
    const name = this.name();
    const drawing = drawingOf(name);
    if (typeof ngDevMode !== 'undefined' && ngDevMode && drawing === undefined)
      naifWarn(
        'naif-icon',
        `Unknown icon "${name}" — it renders empty. Built-in names are ` +
          `NAIF_ICON_NAMES (type NaifIconName); add your own with registerNaifIcon().`,
      );
    return this.sanitizer.bypassSecurityTrustHtml(drawing ?? '');
  });
}
