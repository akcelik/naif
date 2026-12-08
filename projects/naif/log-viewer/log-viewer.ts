import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NaifButton } from '@akcelik/naif/button';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** A log line: its text, and the severity it is drawn with when known. */
export interface NaifLogLine {
  text: string;
  level?: 'error' | 'warn' | 'info' | 'debug';
}

/** One piece of a line after its ANSI codes are read. */
interface LogSegment {
  text: string;
  cls: string;
}

interface RenderLine {
  index: number;
  level: string;
  segments: LogSegment[];
}

/** SGR code → the piece's class. Colour is state: only red, green and yellow keep theirs. */
const ANSI_CLASSES: Record<number, string> = {
  1: 'b',
  30: 'c30',
  31: 'c31',
  32: 'c32',
  33: 'c33',
  34: 'c34',
  35: 'c35',
  36: 'c36',
  37: 'c37',
  90: 'c90',
  91: 'c31',
  92: 'c32',
  93: 'c33',
  94: 'c34',
  95: 'c35',
  96: 'c36',
  97: 'c37',
};

const LEVEL_RE = /\b(ERROR|ERR|FATAL|WARN(?:ING)?|INFO|DEBUG|TRACE)\b/;

/** Other CSI sequences (erase in line ESC[K, cursor moves …): taken out before the colours are read. */
const NON_SGR_CSI_RE = /\u001b\[[0-9;]*[A-LN-Za-ln-z]/g;

/** A line's height: windowing counts in it. */
const LINE_H = 20;
/** Lines drawn past each end of the window. */
const OVERSCAN = 10;
/** The most lines `wrap` draws whole; past it the lines run on, windowed. */
const WRAP_CAP = 10_000;

/**
 * A log's tail as it is written (UIStruct `strct-log-viewer`, decision
 * K-54) — `kubectl logs -f` as a component:
 *
 *   <naif-log-viewer [lines]="lines()" [(follow)]="follow" [height]="360" />
 *
 * `naif-code` shows a text that is read whole; this one is a stream that
 * grows while it is read.
 *
 * - **Windowed:** only the lines in view, and ten past each end, are drawn,
 *   so a hundred thousand lines scroll flat.
 * - **Follow** (two-way): it keeps to the tail as lines come; scrolling up
 *   pauses it, the button or scrolling back to the end resumes it.
 * - **ANSI colours** read into spans — never markup — and the line's
 *   severity from `NaifLogLine.level` or, for a plain string, its own
 *   ERROR / WARN / INFO / DEBUG word. Colour is state (spec §4): an error is
 *   the critical word on the danger's quiet plate, a warning the watch's
 *   word, a debug line the third ink; of the ANSI colours only red, green
 *   and yellow keep a hue — they are the states' — the rest are the ink.
 * - **Wrap** draws every line, so a long one may take two: the window
 *   cannot count lines of unequal height. Past ten thousand lines it falls
 *   back to running on, and the button says so in its tooltip.
 * - The lines are a `log` region, named, and reached by the keyboard to be
 *   scrolled; a line's number is drawn, not written — it is not selected,
 *   copied or read out. `[live]="false"` stops a busy stream being read
 *   aloud.
 *
 * The mono lines read left to right in every language; the bar follows the
 * page. Its words come from `NaifText.log`.
 */
@Component({
  selector: 'naif-log-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifEmptyState, NaifTooltip],
  template: `
    <div class="naif-log-viewer__bar">
      <span class="naif-log-viewer__label">{{ name() }}</span>
      <span class="naif-log-viewer__count">{{ count() }}</span>
      <button
        naif-button
        size="sm"
        class="naif-log-viewer__wrap"
        [variant]="wrapActive() ? 'primary' : 'neutral'"
        [attr.aria-pressed]="wrapActive() ? 'true' : 'false'"
        [naifTooltip]="wrapCapped() ? wrapNote() : ''"
        (click)="wrapMode.set(!wrapMode())"
      >
        {{ wrapLabel() || words.log.wrap }}
      </button>
      <button
        naif-button
        size="sm"
        icon="chev-double-d"
        class="naif-log-viewer__follow"
        [variant]="follow() ? 'primary' : 'neutral'"
        [attr.aria-pressed]="follow() ? 'true' : 'false'"
        (click)="toggleFollow()"
      >
        {{ followLabel() || words.log.follow }}
      </button>
    </div>
    <div
      #scroller
      class="naif-log-viewer__scroll"
      role="log"
      tabindex="0"
      dir="ltr"
      [attr.aria-label]="name()"
      [attr.aria-live]="live() ? null : 'off'"
      [style.height.px]="height()"
      (scroll)="onScroll()"
    >
      @if (normalized().length) {
        <div
          class="naif-log-viewer__spacer"
          [style.height.px]="virtualized() ? totalHeight() : null"
        >
          <div
            class="naif-log-viewer__window"
            [class.naif-log-viewer__window--wrap]="wrapActive()"
            [style.transform]="'translateY(' + offsetY() + 'px)'"
          >
            @for (line of window(); track line.index) {
              <div
                class="naif-log-viewer__line naif-log-viewer__line--{{ line.level }}"
                [attr.data-n]="line.index + 1"
              >
                <span class="naif-log-viewer__text">
                  @for (seg of line.segments; track $index) {
                    <span class="naif-log-viewer__seg-{{ seg.cls }}">{{ seg.text }}</span>
                  }
                </span>
              </div>
            }
          </div>
        </div>
      } @else if (emptyWords() !== '') {
        <naif-empty-state
          [titleLevel]="null"
          class="naif-log-viewer__empty"
          variant="empty"
          icon="logs"
          [title]="emptyWords()"
          [live]="false"
        />
      }
    </div>
  `,
  host: {
    class: 'naif-log-viewer',
    '[attr.title]': 'null',
    '[style.--naif-log-digits]': 'digits()',
  },
  styles: [
    `
      /* naif-code's box: the ground's tone, lifted by its shadow, a band head. */
      .naif-log-viewer {
        display: block;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
      }
      .naif-log-viewer__bar {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 40px;
        padding-inline: 16px 12px;
        border-block-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-log-viewer__label {
        min-width: 0;
        overflow: hidden;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        font-weight: 500;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-log-viewer__count {
        flex: none;
        margin-inline-end: auto;
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      /* A narrow bar gives up the label's end, never a button's word. */
      .naif-log-viewer__wrap,
      .naif-log-viewer__follow {
        flex: none;
      }
      .naif-log-viewer__scroll {
        position: relative;
        overflow: auto;
        overscroll-behavior: contain;
      }
      /* Focus turns inward, over the lines. */
      .naif-log-viewer__scroll:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-log-viewer__spacer {
        position: relative;
      }
      /* As wide as its longest line, so a line's plate runs under all of it. */
      .naif-log-viewer__window {
        position: absolute;
        top: 0;
        inset-inline-start: 0;
        width: max-content;
        min-width: 100%;
      }
      /* Wrapped, nothing is windowed: the lines flow and size the box. */
      .naif-log-viewer__window--wrap {
        position: static;
        width: auto;
      }
      .naif-log-viewer__line {
        display: flex;
        height: ${LINE_H}px;
        padding-inline-end: 16px;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
        line-height: ${LINE_H}px;
        white-space: pre;
      }
      /* The line's number is drawn, not written: nothing to select, copy or
         read out. */
      .naif-log-viewer__line::before {
        content: attr(data-n);
        content: attr(data-n) / '';
        flex: none;
        box-sizing: content-box;
        min-width: calc(var(--naif-log-digits, 4) * 1ch);
        padding-inline: 12px 10px;
        color: var(--nf-text-tertiary);
        text-align: end;
      }
      .naif-log-viewer__window--wrap .naif-log-viewer__line {
        height: auto;
        min-height: ${LINE_H}px;
      }
      .naif-log-viewer__window--wrap .naif-log-viewer__text {
        min-width: 0;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      /* The severity: colour is state (spec §4). */
      .naif-log-viewer__line--error {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-log-viewer__line--error .naif-log-viewer__text {
        color: var(--nf-status-critical);
      }
      .naif-log-viewer__line--warn .naif-log-viewer__text {
        color: var(--nf-status-watch);
      }
      .naif-log-viewer__line--debug .naif-log-viewer__text {
        color: var(--nf-text-tertiary);
      }

      /* ANSI: the states' three hues, the rest the ink. */
      .naif-log-viewer__seg-b {
        font-weight: 600;
      }
      .naif-log-viewer__seg-c31 {
        color: var(--nf-status-critical);
      }
      .naif-log-viewer__seg-c32 {
        color: var(--nf-status-ok);
      }
      .naif-log-viewer__seg-c33 {
        color: var(--nf-status-watch);
      }
      .naif-log-viewer__seg-c30,
      .naif-log-viewer__seg-c90 {
        color: var(--nf-text-tertiary);
      }

      .naif-log-viewer__empty {
        --naif-empty-state-inset: 16px;
      }

      @media (forced-colors: active) {
        .naif-log-viewer,
        .naif-log-viewer__bar {
          border-color: CanvasText;
        }
        .naif-log-viewer__scroll:is(:focus-visible, [data-naif-state~='focus']) {
          outline: 1px solid Highlight;
        }
      }
    `,
  ],
})
export class NaifLogViewer {
  protected readonly words = inject(NAIF_TEXT);
  private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

  /** The lines: plain strings, or `{ text, level }`. */
  readonly lines = input<(string | NaifLogLine)[]>([]);
  /** The lines' box, in px. */
  readonly height = input(320);
  /** Keep to the tail as lines come (two-way); scrolling up pauses it. */
  readonly follow = model(true);
  /**
   * Break long lines at the edge instead of scrolling sideways (two-way).
   * Every line is then drawn; past ten thousand they run on again.
   */
  readonly wrapMode = model(false);
  /** Read streamed lines aloud (`role="log"` is polite); false sets `aria-live="off"`. */
  readonly live = input(true, { transform: booleanAttribute });
  /** Read a plain string's ERROR / WARN / INFO / DEBUG word as its severity. */
  readonly autoLevel = input(true, { transform: booleanAttribute });
  /** The log's name, in the bar and for the region; empty, the words' "Logs". */
  readonly title = input('');
  /** The words, over `NaifText.log`; empty keeps the words'. */
  readonly followLabel = input('');
  readonly wrapLabel = input('');
  /** Why wrapping is off past the line limit. Unset: the words'; `''`: no note, as UIStruct drew. */
  readonly wrapLimitNote = input<string>();
  /** Written after the count: "lines". Empty: the words' own ("1,204 lines"). */
  readonly linesLabel = input('');
  /**
   * The sentence when there is no line. Unset: the words' "No log lines";
   * `''`: nothing, as UIStruct drew.
   */
  readonly emptyText = input<string>();
  /** UIStruct's name for {@link emptyText}. */
  readonly emptyLabel = input<string>();

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly scrollTop = signal(0);
  private ignoreScroll = false;

  protected readonly name = computed(() => this.title() || this.words.log.title);
  protected readonly wrapNote = computed(() => this.wrapLimitNote() ?? this.words.log.wrapLimit);
  protected readonly emptyWords = computed(
    () => this.emptyText() ?? this.emptyLabel() ?? this.words.log.empty,
  );

  protected readonly normalized = computed<NaifLogLine[]>(() =>
    this.lines().map((l) => (typeof l === 'string' ? { text: l } : l)),
  );
  protected readonly count = computed(() => {
    const n = this.numbers.format(this.normalized().length);
    return this.linesLabel() ? `${n} ${this.linesLabel()}` : this.words.log.lines(n);
  });
  /** The numbers' column, as wide as the last number. */
  protected readonly digits = computed(() => Math.max(3, String(this.normalized().length).length));

  /** Wrapping asked for, past the cap: the lines run on. */
  protected readonly wrapCapped = computed(
    () => this.wrapMode() && this.normalized().length > WRAP_CAP,
  );
  /** Wrapping drawn: lines of unequal height, nothing windowed. */
  protected readonly wrapActive = computed(() => this.wrapMode() && !this.wrapCapped());
  /** Windowing counts in equal lines, so it holds only while lines do not wrap. */
  protected readonly virtualized = computed(() => !this.wrapActive());

  protected readonly totalHeight = computed(() => this.normalized().length * LINE_H || LINE_H);

  private readonly windowStart = computed(() => {
    if (!this.virtualized()) return 0;
    return Math.max(0, Math.floor(this.scrollTop() / LINE_H) - OVERSCAN);
  });

  protected readonly offsetY = computed(() => this.windowStart() * LINE_H);

  protected readonly window = computed<RenderLine[]>(() => {
    const all = this.normalized();
    const start = this.windowStart();
    const visible = this.virtualized()
      ? Math.ceil(this.height() / LINE_H) + OVERSCAN * 2
      : all.length;
    return all.slice(start, start + visible).map((line, i) => ({
      index: start + i,
      level: line.level ?? (this.autoLevel() ? detectLevel(line.text) : 'none'),
      segments: parseAnsi(line.text),
    }));
  });

  constructor() {
    // Keep to the tail as the lines grow, once they are drawn (in the browser only).
    afterRenderEffect({
      write: () => {
        this.totalHeight();
        this.wrapActive();
        if (this.follow()) untracked(() => this.toTail());
      },
    });
  }

  protected onScroll(): void {
    const el = this.scroller().nativeElement;
    this.scrollTop.set(el.scrollTop);
    if (this.ignoreScroll) {
      this.ignoreScroll = false;
      return;
    }
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - LINE_H;
    // Leaving the tail by hand pauses following; coming back to it resumes.
    if (this.follow() && !atEnd) this.follow.set(false);
    else if (!this.follow() && atEnd) this.follow.set(true);
  }

  protected toggleFollow(): void {
    const next = !this.follow();
    this.follow.set(next);
    if (next) this.toTail();
  }

  private toTail(): void {
    const el = this.scroller().nativeElement;
    const end = el.scrollHeight - el.clientHeight;
    // Only a scroll that moves fires an event to ignore.
    if (el.scrollTop < end - 1) {
      this.ignoreScroll = true;
      el.scrollTop = end;
    }
    this.scrollTop.set(el.scrollTop);
  }
}

function detectLevel(text: string): string {
  const m = LEVEL_RE.exec(text);
  if (!m) return 'none';
  const tok = m[1];
  if (tok.startsWith('ERR') || tok === 'FATAL') return 'error';
  if (tok.startsWith('WARN')) return 'warn';
  if (tok === 'DEBUG' || tok === 'TRACE') return 'debug';
  return 'info';
}

/**
 * Read a line's ANSI SGR codes into class-tagged pieces (16 colours and
 * bold); other CSI sequences (ESC[K, cursor moves …) are taken out first.
 * The pieces are text: nothing in a line is ever markup.
 */
export function parseAnsi(text: string): LogSegment[] {
  if (!text.includes('\u001b[')) return [{ text, cls: 'c37' }];
  text = text.replace(NON_SGR_CSI_RE, '');
  const segments: LogSegment[] = [];
  const re = /\u001b\[([0-9;]*)m/g;
  let last = 0;
  let current = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) segments.push({ text: text.slice(last, m.index), cls: clsOf(current) });
    for (const raw of (m[1] || '0').split(';')) {
      const code = Number(raw || '0');
      if (code === 0) current = new Set();
      else if (ANSI_CLASSES[code]) {
        // A new colour takes the old one's place; bold stays.
        if (code !== 1) for (const c of [...current]) if (c !== 'b') current.delete(c);
        current.add(ANSI_CLASSES[code]);
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) segments.push({ text: text.slice(last), cls: clsOf(current) });
  return segments.length ? segments : [{ text: '', cls: 'c37' }];
}

function clsOf(set: Set<string>): string {
  return set.size ? [...set].join(' naif-log-viewer__seg-') : 'c37';
}
