import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  Injectable,
  OnDestroy,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { NaifModal, NaifModalContent } from '@akcelik/naif/modal';
import { NaifKbd } from '@akcelik/naif/kbd';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** A registered hotkey. */
export interface NaifHotkey {
  /** The combo: `'g'`, `'shift+?'`, `'ctrl+k'`, `'meta+shift+p'`, `'mod+k'` — `mod` is Ctrl or ⌘. */
  combo: string;
  /** What it does, as the help lists it. */
  description: string;
  /** The help's group it is listed under; none: the words' "General". */
  group?: string;
  handler: (event: KeyboardEvent) => void;
}

function normalize(combo: string): string {
  return combo
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .sort()
    .join('+');
}

function comboOf(event: KeyboardEvent): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('ctrl');
  if (event.metaKey) parts.push('meta');
  if (event.altKey) parts.push('alt');
  if (event.shiftKey) parts.push('shift');
  parts.push(event.key.toLowerCase());
  return parts.sort().join('+');
}

/** `mod` is Ctrl, and ⌘ on a Mac keyboard: both match. */
function expand(combo: string): string[] {
  const n = combo.toLowerCase();
  if (!n.includes('mod')) return [normalize(n)];
  return [normalize(n.replace('mod', 'ctrl')), normalize(n.replace('mod', 'meta'))];
}

function typing(event: KeyboardEvent): boolean {
  const el = event.target as HTMLElement | null;
  if (!el?.tagName) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

/**
 * The application's hotkeys (UIStruct `StrctHotkeysService`, decision K-52),
 * registered in one place so the help can list them all:
 *
 *   private readonly hotkeys = inject(NaifHotkeysService);
 *   ngOnInit() {
 *     this.dispose = this.hotkeys.register({
 *       combo: 'mod+k', description: 'Open the command palette', group: 'Global',
 *       handler: () => this.palette.set(true),
 *     });
 *   }
 *
 * Combos: `'g'`, `'shift+?'`, `'ctrl+k'`, `'meta+shift+p'`, `'mod+k'` (Ctrl
 * or ⌘). A plain key waits while a field, a list or editable text has the
 * keyboard; a combo with Ctrl, ⌘ or Alt fires there too. The first match
 * takes the key (`preventDefault`); a key something else already took is
 * left alone. Pair it with `<naif-hotkeys-help />` for the list, on `?`.
 */
@Injectable({ providedIn: 'root' })
export class NaifHotkeysService implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly registry = signal<NaifHotkey[]>([]);
  /** Every registered hotkey, in the order registered. */
  readonly hotkeys = this.registry.asReadonly();

  private readonly listener = (event: KeyboardEvent) => this.onKeydown(event);

  constructor() {
    this.doc.addEventListener('keydown', this.listener);
  }

  /** Register a hotkey; the function it returns takes it back. */
  register(hotkey: NaifHotkey): () => void {
    this.registry.update((list) => [...list, hotkey]);
    return () => this.registry.update((list) => list.filter((h) => h !== hotkey));
  }

  private onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || !event.key) return;
    const combo = comboOf(event);
    const busy = typing(event);
    for (const hotkey of this.registry()) {
      if (!expand(hotkey.combo).includes(combo)) continue;
      // While typing, only a combo with a modifier fires.
      if (busy && !(event.ctrlKey || event.metaKey || event.altKey)) continue;
      event.preventDefault();
      hotkey.handler(event);
      return;
    }
  }

  ngOnDestroy(): void {
    this.doc.removeEventListener('keydown', this.listener);
  }
}

const KEY_NAMES: Record<string, string> = {
  mod: '⌘/Ctrl',
  meta: '⌘',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
  escape: 'Esc',
};

/** A combo's keys as the help draws them: `'mod+k'` → `['⌘/Ctrl', 'K']`. */
function hotkeyParts(combo: string): string[] {
  return combo.split('+').map((p) => {
    const key = p.trim();
    return KEY_NAMES[key.toLowerCase()] ?? key.toUpperCase();
  });
}

/**
 * The hotkeys' help (UIStruct `strct-hotkeys-help`, decision K-52): every
 * registered hotkey, by group, each with its keys. Put it once near the
 * root; it registers `?` (Shift+?) itself, which opens and closes it —
 * an `inline` one, drawn in the page for documentation, does not.
 *
 *   <naif-hotkeys-help />
 *
 * It is a small modal (`naif-modal`, `sm`): named by its title, the
 * focus in it on the ×, Esc, the × or a press on the scrim closes it and
 * the focus goes back. A group's name is a LABEL; each row is the
 * description at the start and its keys at the end, each key a plate.
 */
@Component({
  selector: 'naif-hotkeys-help',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifModal, NaifModalContent, NaifKbd],
  template: `<naif-modal
    [(open)]="open"
    [title]="title() || words.keyboardShortcuts"
    size="sm"
    dismissible
    [closeLabel]="closeLabel()"
    [inline]="inline()"
  >
    <ng-template naifModalContent>
      @for (group of grouped(); track group.name) {
        <section class="naif-hotkeys-help__group" [attr.aria-labelledby]="groupId($index)">
          <h3 class="naif-hotkeys-help__name" [id]="groupId($index)" [attr.lang]="words.lang">
            {{ group.name }}
          </h3>
          @for (hotkey of group.keys; track hotkey.combo + hotkey.description) {
            <div class="naif-hotkeys-help__row">
              <span class="naif-hotkeys-help__desc">{{ hotkey.description }}</span>
              <span class="naif-hotkeys-help__keys" dir="ltr">
                @for (part of parts(hotkey.combo); track $index) {
                  <naif-kbd>{{ part }}</naif-kbd>
                }
              </span>
            </div>
          }
        </section>
      } @empty {
        @if (emptyText() !== '') {
          <p class="naif-hotkeys-help__empty">{{ emptyText() ?? words.noShortcuts }}</p>
        }
      }
    </ng-template>
  </naif-modal>`,
  host: { class: 'naif-hotkeys-help' },
  styles: [
    `
      .naif-hotkeys-help {
        display: contents;
      }
      .naif-hotkeys-help__group + .naif-hotkeys-help__group {
        margin-top: 14px;
      }
      .naif-hotkeys-help__name {
        margin: 0 0 4px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-hotkeys-help__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 4px 0;
      }
      .naif-hotkeys-help__desc {
        color: var(--nf-text-primary);
      }
      .naif-hotkeys-help__keys {
        display: inline-flex;
        flex: none;
        gap: 4px;
      }
      .naif-hotkeys-help__empty {
        margin: 0;
        color: var(--nf-text-tertiary);
      }
    `,
  ],
})
export class NaifHotkeysHelp {
  private static next = 0;
  private readonly service = inject(NaifHotkeysService);
  protected readonly words = inject(NAIF_TEXT);
  private readonly id = `naif-hotkeys-help-${NaifHotkeysHelp.next++}`;

  /** Open or closed; bind `[(open)]`. `?` opens and closes it too. */
  readonly open = model(false);
  /** Its heading and name. Empty: the words' "Keyboard shortcuts". */
  readonly title = input('');
  /**
   * Said when nothing is registered. Unset: the words' "No shortcuts
   * registered."; `''`: nothing, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** The ×'s name. Empty: the words' "Close". */
  readonly closeLabel = input('');
  /** Drawn open in the page, not modal: documentation and tests only. */
  readonly inline = input(false, { transform: booleanAttribute });

  protected readonly grouped = computed(() => {
    const groups = new Map<string, NaifHotkey[]>();
    for (const hotkey of this.service.hotkeys()) {
      const name = hotkey.group ?? this.words.generalShortcuts;
      const list = groups.get(name);
      if (list) list.push(hotkey);
      else groups.set(name, [hotkey]);
    }
    return [...groups.entries()].map(([name, keys]) => ({ name, keys }));
  });

  constructor() {
    // Its own key, while it lives; an inline help is a picture and takes none.
    effect((onCleanup) => {
      if (this.inline()) return;
      const dispose = this.service.register({
        combo: 'shift+?',
        description: this.words.showShortcuts,
        group: this.words.generalShortcuts,
        handler: () => this.open.update((v) => !v),
      });
      onCleanup(dispose);
    });
  }

  protected groupId(i: number): string {
    return `${this.id}-group-${i}`;
  }

  protected parts(combo: string): string[] {
    return hotkeyParts(combo);
  }
}
