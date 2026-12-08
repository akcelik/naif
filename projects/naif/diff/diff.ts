import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { NaifCopy } from '@akcelik/naif/copy';
import { NAIF_TEXT } from '@akcelik/naif/text';

/** One line of a computed line diff. */
export interface NaifDiffRow {
  type: 'ctx' | 'add' | 'del';
  /** Its number in the text before; null for an added line. */
  oldNo: number | null;
  /** Its number in the text after; null for a removed line. */
  newNo: number | null;
  text: string;
}

interface ShownRow extends NaifDiffRow {
  kind: 'row';
}

/** A fold of unchanged lines, named by the index of its first line. */
interface FoldRow {
  kind: 'skip';
  count: number;
  startIndex: number;
}

type UnifiedRow = ShownRow | FoldRow;

/** One half of a split row: the old line on one side, the new on the other. */
interface SplitCell {
  type: 'ctx' | 'add' | 'del' | 'empty';
  no: number | null;
  text: string;
}

interface SplitPair {
  kind: 'row';
  left: SplitCell;
  right: SplitCell;
}

type SplitRow = SplitPair | FoldRow;

/**
 * A line diff of two texts (longest common subsequence), for a count of
 * changes, an "anything changed?" check or a drawing of one's own. The
 * common head and tail are set aside first — two configurations mostly
 * agree — and a middle too large to compare (over four million pairs) is
 * read as all removed, then all added.
 */
export function naifComputeDiff(before: string, after: string): NaifDiffRow[] {
  const a = before.split('\n');
  const b = after.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);

  const rows: NaifDiffRow[] = [];
  for (let i = 0; i < start; i++)
    rows.push({ type: 'ctx', oldNo: i + 1, newNo: i + 1, text: a[i] });

  if (midA.length * midB.length <= 4_000_000) {
    const n = midA.length;
    const m = midB.length;
    const dp = new Uint32Array((n + 1) * (m + 1));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * (m + 1) + j] =
          midA[i] === midB[j]
            ? dp[(i + 1) * (m + 1) + j + 1] + 1
            : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        rows.push({ type: 'ctx', oldNo: start + i + 1, newNo: start + j + 1, text: midA[i] });
        i++;
        j++;
      } else if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + j + 1]) {
        rows.push({ type: 'del', oldNo: start + i + 1, newNo: null, text: midA[i] });
        i++;
      } else {
        rows.push({ type: 'add', oldNo: null, newNo: start + j + 1, text: midB[j] });
        j++;
      }
    }
    for (; i < n; i++) rows.push({ type: 'del', oldNo: start + i + 1, newNo: null, text: midA[i] });
    for (; j < m; j++) rows.push({ type: 'add', oldNo: null, newNo: start + j + 1, text: midB[j] });
  } else {
    for (let i = 0; i < midA.length; i++)
      rows.push({ type: 'del', oldNo: start + i + 1, newNo: null, text: midA[i] });
    for (let j = 0; j < midB.length; j++)
      rows.push({ type: 'add', oldNo: null, newNo: start + j + 1, text: midB[j] });
  }

  for (let i = endA, j = endB; i < a.length; i++, j++)
    rows.push({ type: 'ctx', oldNo: i + 1, newNo: j + 1, text: a[i] });
  return rows;
}

/**
 * Two versions of a text, line against line (UIStruct `strct-diff`,
 * decision K-53): a change waiting for approval, a configuration against
 * what runs. Unified by default, `split` side by side; a long run of
 * unchanged lines folds into "· 12 unchanged lines ·", which opens.
 *
 *   <naif-diff [before]="running" [after]="draft" title="vm-template.yaml" language="yaml" />
 *   <naif-diff [before]="running" [after]="draft" mode="split" beforeLabel="Running" afterLabel="Draft" />
 *
 * It is the code box (K-45) with two texts: mono on the ground's tone,
 * lifted by its shadow (K-80), a band head with the name, the language, the counts and a copy of
 * the new text. A line is told by its sign as well as its tone, so it reads
 * without colour: an added line on the accent's faint plate — the new value,
 * waiting, as "not applied" is (§13); a removed line on the faint tone of
 * the danger that takes something away. The words stay in the primary ink;
 * colour is state (K-45), not a language's syntax.
 *
 * Line numbers and signs are drawn, not written: they are not selected or
 * copied; a screen reader hears "added" or "removed" before the line. The
 * text reads left to right in every language. Past `maxHeight` the lines
 * scroll inside the frame, a named region that takes the keyboard.
 */
@Component({
  selector: 'naif-diff',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifCopy],
  template: `<div class="naif-diff__head">
      <span class="naif-diff__title">{{ name() }}</span>
      @if (language()) {
        <span class="naif-diff__language" lang="en">{{ language() }}</span>
      }
      <span class="naif-diff__stats" dir="ltr">
        <span class="naif-diff__stat naif-diff__stat--add">+{{ addCount() }}</span>
        <span class="naif-diff__stat naif-diff__stat--del">−{{ delCount() }}</span>
      </span>
      @if (copyable()) {
        <naif-copy [text]="after()" [ariaLabel]="copyAfterLabel() || words.copyAfter" />
      }
    </div>
    @if (mode() === 'split') {
      <!-- The sides follow the lines below them, which read left to right. -->
      <div class="naif-diff__sides" dir="ltr" aria-hidden="true">
        <span dir="auto">{{ beforeLabel() ?? words.before }}</span>
        <span dir="auto">{{ afterLabel() ?? words.after }}</span>
      </div>
    }
    <div
      class="naif-diff__scroll"
      dir="ltr"
      tabindex="0"
      role="region"
      [attr.aria-label]="name()"
      [style.max-height.px]="maxHeight()"
    >
      @if (mode() === 'unified') {
        <table class="naif-diff__table">
          <tbody>
            @for (row of unifiedRows(); track $index) {
              @if (row.kind === 'skip') {
                <tr>
                  <td class="naif-diff__fold" colspan="4">
                    <ng-container
                      [ngTemplateOutlet]="fold"
                      [ngTemplateOutletContext]="{ $implicit: row }"
                    />
                  </td>
                </tr>
              } @else {
                <tr class="naif-diff__row naif-diff__row--{{ row.type }}">
                  <td class="naif-diff__no" [attr.data-no]="row.oldNo ?? ''"></td>
                  <td class="naif-diff__no" [attr.data-no]="row.newNo ?? ''"></td>
                  <td class="naif-diff__sign naif-diff__sign--{{ row.type }}"></td>
                  <td class="naif-diff__text">
                    @if (said(row.type); as s) {
                      <span class="naif-diff__sr">{{ s }} </span>
                    }
                    <span class="naif-diff__line" [textContent]="row.text"></span>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      } @else {
        <table class="naif-diff__table naif-diff__table--split">
          <tbody>
            @for (row of splitRows(); track $index) {
              @if (row.kind === 'skip') {
                <tr>
                  <td class="naif-diff__fold" colspan="6">
                    <ng-container
                      [ngTemplateOutlet]="fold"
                      [ngTemplateOutletContext]="{ $implicit: row }"
                    />
                  </td>
                </tr>
              } @else {
                <tr class="naif-diff__row">
                  @for (cell of [row.left, row.right]; track $index) {
                    <td
                      class="naif-diff__no naif-diff__cell--{{ cell.type }}"
                      [attr.data-no]="cell.no ?? ''"
                    ></td>
                    <td
                      class="naif-diff__sign naif-diff__sign--{{ cell.type }} naif-diff__cell--{{
                        cell.type
                      }}"
                    ></td>
                    <td class="naif-diff__text naif-diff__cell--{{ cell.type }}">
                      @if (said(cell.type); as s) {
                        <span class="naif-diff__sr">{{ s }} </span>
                      }
                      <span class="naif-diff__line" [textContent]="cell.text"></span>
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      }
    </div>
    <ng-template #fold let-row>
      <button
        type="button"
        class="naif-diff__skip"
        [attr.aria-expanded]="isExpanded(row.startIndex)"
        (click)="toggle(row.startIndex)"
      >
        · {{ foldWords(row.count) }} ·
      </button>
    </ng-template>`,
  host: {
    class: 'naif-diff',
    // `title` is the band's heading, not a native tooltip over the whole diff (K-13).
    '[attr.title]': 'null',
  },
  styles: [
    `
      /* The code box (K-45): the ground's tone, lifted by its shadow (K-80). */
      .naif-diff {
        display: block;
        min-width: 0;
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-ground);
        color: var(--nf-text-primary);
      }
      /* The band head: the name in its own case, the language a LABEL, the
         counts, the copy button last. */
      .naif-diff__head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        min-height: 40px;
        padding-inline: 16px 12px;
        border-block-end: 1px solid var(--nf-line-frame);
        background: var(--nf-surface-band);
      }
      .naif-diff__title {
        min-width: 0;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        font-weight: 500;
        overflow-wrap: anywhere;
      }
      .naif-diff__language {
        flex: none;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-diff__stats {
        display: inline-flex;
        gap: 8px;
        font: var(--nf-type-mono);
      }
      .naif-diff__stat--add {
        color: var(--nf-accent);
      }
      .naif-diff__stat--del {
        color: var(--nf-status-critical);
      }
      .naif-diff__head > .naif-copy {
        margin-inline-start: auto;
      }
      .naif-diff__sides {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        padding: 6px 16px;
        border-block-end: 1px solid var(--nf-line-row);
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-diff__scroll {
        overflow: auto;
      }
      .naif-diff__scroll:focus-visible {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-diff__table {
        width: 100%;
        margin-block: 12px;
        border-collapse: collapse;
        font: var(--nf-type-mono);
        letter-spacing: var(--nf-type-mono-tracking);
      }
      .naif-diff__table td {
        padding: 0;
        vertical-align: top;
      }
      /* Numbers and signs are the cells' own drawing: nothing to select,
         copy or read out. */
      .naif-diff__no {
        width: 1%;
        min-width: 4ch;
        text-align: end;
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-diff__table .naif-diff__no {
        padding-inline: 12px 4px;
      }
      .naif-diff__no::before {
        content: attr(data-no);
        content: attr(data-no) / '';
      }
      .naif-diff__table .naif-diff__sign {
        width: 1%;
        padding-inline: 8px 4px;
        text-align: center;
      }
      .naif-diff__sign--add::before {
        content: '+';
        content: '+' / '';
        color: var(--nf-accent);
      }
      .naif-diff__sign--del::before {
        content: '−';
        content: '−' / '';
        color: var(--nf-status-critical);
      }
      .naif-diff__table .naif-diff__text {
        padding-inline: 4px 16px;
        overflow-wrap: anywhere;
      }
      /* The line as written: its spaces kept, wrapping where it must. */
      .naif-diff__line {
        white-space: pre-wrap;
      }
      .naif-diff__table--split .naif-diff__text {
        width: 50%;
      }
      /* An added line on the accent's faint plate: the new value, waiting;
         a removed one on the danger's faint tone. */
      .naif-diff__row--add > *,
      .naif-diff__cell--add {
        background: var(--nf-fill-accent-plate);
      }
      .naif-diff__row--del > *,
      .naif-diff__cell--del {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-diff__cell--empty {
        background: var(--nf-surface-band);
      }
      .naif-diff__row--add .naif-diff__no,
      .naif-diff__row--del .naif-diff__no,
      .naif-diff__cell--add.naif-diff__no,
      .naif-diff__cell--del.naif-diff__no {
        color: var(--nf-text-secondary);
      }
      .naif-diff__table .naif-diff__fold {
        padding-block: 4px;
      }
      /* A fold: a quiet plate the width of the box; it opens what it hides. */
      .naif-diff__skip {
        display: block;
        width: 100%;
        margin: 0;
        padding: 4px 16px;
        border: 0;
        border-radius: 0;
        background: var(--nf-fill-plate);
        color: var(--nf-text-secondary);
        font: var(--nf-type-small);
        text-align: center;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-diff__skip:is(:hover, [data-naif-state~='hover']) {
        background: var(--nf-fill-plate-hover);
        color: var(--nf-text-primary);
      }
      .naif-diff__skip:is(:focus-visible, [data-naif-state~='focus']) {
        outline: 1px solid transparent;
        outline-offset: -1px;
        box-shadow: var(--nf-focus-halo-inset);
      }
      .naif-diff__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-diff__skip {
          transition: none;
        }
      }

      /* Forced colours: the tones are gone; the signs say it, and the fold
         is a button's edge. */
      @media (forced-colors: active) {
        .naif-diff,
        .naif-diff__head {
          border-color: CanvasText;
        }
        .naif-diff__skip {
          border: 1px solid ButtonText;
        }
        .naif-diff__skip:focus-visible,
        .naif-diff__scroll:focus-visible {
          outline: 1px solid Highlight;
          outline-offset: -3px;
        }
      }
    `,
  ],
})
export class NaifDiff {
  protected readonly words = inject(NAIF_TEXT);

  /** The text before. */
  readonly before = input.required<string>();
  /** The text after. */
  readonly after = input.required<string>();
  /** One column (`unified`) or the two texts side by side (`split`). */
  readonly mode = input<'unified' | 'split'>('unified');
  /** Unchanged lines kept round a change before the rest fold; 0 folds nothing. */
  readonly context = input(3);
  /** The name in the head. Empty: the words' "Diff". */
  readonly title = input('');
  /** The language, as a LABEL in the head. */
  readonly language = input('');
  /** The old side's name in a split. Unset: the words' "Before"; `''`: none, as UIStruct drew. */
  readonly beforeLabel = input<string>();
  /** The new side's name in a split. Unset: the words' "After"; `''`: none, as UIStruct drew. */
  readonly afterLabel = input<string>();
  /** A button that copies the new text. */
  readonly copyable = input(true, { transform: booleanAttribute });
  /** The copy button's name. Empty: the words' "Copy new version". */
  readonly copyAfterLabel = input('');
  /** The word after a fold's count ("unchanged lines"). Empty: the words' own. */
  readonly unchangedLabel = input('');
  /** Past this height (px) the lines scroll; null grows with them. */
  readonly maxHeight = input<number | null>(null);

  /** The folds opened, by the index of their first line. */
  private readonly expanded = signal<ReadonlySet<number>>(new Set());

  protected readonly name = computed(() => this.title() || this.words.diff);
  protected readonly rows = computed(() => naifComputeDiff(this.before(), this.after()));
  protected readonly addCount = computed(() => this.rows().filter((r) => r.type === 'add').length);
  protected readonly delCount = computed(() => this.rows().filter((r) => r.type === 'del').length);

  /** The lines in runs: shown, or folded with what they hide. */
  private readonly chunks = computed<{ skip: boolean; start: number; rows: NaifDiffRow[] }[]>(
    () => {
      const rows = this.rows();
      const ctx = this.context();
      if (ctx <= 0) return [{ skip: false, start: 0, rows }];
      // A line within `ctx` of a change is shown.
      const shown = new Array<boolean>(rows.length).fill(false);
      rows.forEach((r, i) => {
        if (r.type === 'ctx') return;
        for (let k = Math.max(0, i - ctx); k <= Math.min(rows.length - 1, i + ctx); k++)
          shown[k] = true;
      });
      const out: { skip: boolean; start: number; rows: NaifDiffRow[] }[] = [];
      let i = 0;
      while (i < rows.length) {
        const vis = shown[i];
        const start = i;
        while (i < rows.length && shown[i] === vis) i++;
        const slice = rows.slice(start, i);
        // Two lines are not worth a fold.
        out.push({ skip: !vis && slice.length > 2, start, rows: slice });
      }
      return out;
    },
  );

  protected readonly unifiedRows = computed<UnifiedRow[]>(() => {
    const out: UnifiedRow[] = [];
    const open = this.expanded();
    for (const chunk of this.chunks()) {
      if (chunk.skip) {
        out.push({ kind: 'skip', count: chunk.rows.length, startIndex: chunk.start });
        if (!open.has(chunk.start)) continue;
      }
      for (const r of chunk.rows) out.push({ kind: 'row', ...r });
    }
    return out;
  });

  protected readonly splitRows = computed<SplitRow[]>(() => {
    const out: SplitRow[] = [];
    const open = this.expanded();
    for (const chunk of this.chunks()) {
      if (chunk.skip) {
        out.push({ kind: 'skip', count: chunk.rows.length, startIndex: chunk.start });
        if (!open.has(chunk.start)) continue;
      }
      // A run of removed lines pairs with the run of added lines after it.
      const rows = chunk.rows;
      let i = 0;
      while (i < rows.length) {
        const r = rows[i];
        if (r.type === 'ctx') {
          out.push({
            kind: 'row',
            left: { type: 'ctx', no: r.oldNo, text: r.text },
            right: { type: 'ctx', no: r.newNo, text: r.text },
          });
          i++;
          continue;
        }
        const dels: NaifDiffRow[] = [];
        const adds: NaifDiffRow[] = [];
        while (i < rows.length && rows[i].type === 'del') dels.push(rows[i++]);
        while (i < rows.length && rows[i].type === 'add') adds.push(rows[i++]);
        for (let k = 0; k < Math.max(dels.length, adds.length); k++) {
          const d = dels[k];
          const a = adds[k];
          out.push({
            kind: 'row',
            left: d
              ? { type: 'del', no: d.oldNo, text: d.text }
              : { type: 'empty', no: null, text: '' },
            right: a
              ? { type: 'add', no: a.newNo, text: a.text }
              : { type: 'empty', no: null, text: '' },
          });
        }
      }
    }
    return out;
  });

  constructor() {
    // A fold is named by where it starts in this diff: new texts, no folds open.
    effect(() => {
      this.before();
      this.after();
      this.expanded.set(new Set());
    });
  }

  protected isExpanded(startIndex: number): boolean {
    return this.expanded().has(startIndex);
  }

  protected toggle(startIndex: number): void {
    const next = new Set(this.expanded());
    if (next.has(startIndex)) next.delete(startIndex);
    else next.add(startIndex);
    this.expanded.set(next);
  }

  protected said(type: string): string {
    return type === 'add' ? this.words.lineAdded : type === 'del' ? this.words.lineRemoved : '';
  }

  protected foldWords(count: number): string {
    return this.unchangedLabel()
      ? `${count} ${this.unchangedLabel()}`
      : this.words.unchanged(String(count));
  }
}
