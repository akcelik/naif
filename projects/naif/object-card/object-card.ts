import { NAIF_STALE, type NaifStatus, type NaifStatusExtra } from '@akcelik/naif/core';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  output,
  viewChild,
  type InputSignal,
} from '@angular/core';
import type { NaifIconKey } from '@akcelik/naif/icon';
import { NaifBadge } from '@akcelik/naif/badge';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifGlyph, NaifKind } from '@akcelik/naif/glyph';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NgTemplateOutlet } from '@angular/common';

/** The card's two shapes: four regions, or one line in a grid of many. */
export type NaifObjectCardVariant = 'default' | 'compact';

/**
 * One measure of a card (spec §11): a LABEL in `text-tertiary` over the
 * value, 18/600, its unit a quieter 12 beside it — 14/600 in the compact
 * card. A real `dt` / `dd` pair; the card holds them in a `<dl>`, so it sits
 * on a `div`:
 *
 *   <div naif-object-card-measure label="Hosts" [value]="8"></div>
 *   <div naif-object-card-measure label="Memory" [value]="74" unit="%" status="warning"></div>
 *   <div naif-object-card-measure label="Free" value="5.86" unit="TB"></div>
 *
 * A number is written with `Intl.NumberFormat`; a string is shown as given
 * (a capacity the page has already put in its 1024-based unit). A value past
 * its threshold takes the state's colour, and a word for a screen reader,
 * so the colour is never alone. On a stale card every value goes grey.
 */
@Component({
  selector: 'div[naif-object-card-measure]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<dt class="naif-object-card-measure__label">{{ label() }}</dt>
    <dd class="naif-object-card-measure__value">
      <span class="naif-object-card-measure__figure" dir="ltr"
        ><span class="naif-object-card-measure__number">{{ shown() }}</span>
        @if (unit() && shown() !== '—') {
          <span class="naif-object-card-measure__unit">{{ unitText() }}</span>
        }
      </span>
      @if (statusWord()) {
        <span class="naif-object-card-measure__sr">, {{ statusWord() }}</span>
      }
    </dd>`,
  host: {
    class: 'naif-object-card-measure',
    '[class.naif-object-card-measure--warning]': "status() === 'warning'",
    '[class.naif-object-card-measure--critical]': "status() === 'critical'",
  },
})
export class NaifObjectCardMeasure {
  private readonly locale = inject(LOCALE_ID);

  /** What is measured: "Hosts", "Memory". */
  readonly label = input.required<string>();
  /** The value: a number (formatted for the locale) or a string shown as given. */
  readonly value = input<number | string | null | undefined>(undefined);
  /** The unit, after the value: "%", "GB", "TB". */
  readonly unit = input('');
  /** `warning` or `critical` once the value has passed its threshold. */
  readonly status = input<NaifStatus>('neutral');
  /** The state's word for a screen reader; unset, the state's own ("warning"). */
  readonly statusLabel = input('');

  private readonly number = computed(() => new Intl.NumberFormat(this.locale));
  /** A percentage has one place at most (K-21): 74.3%, never 74.256%. */
  private readonly percent = computed(
    () => new Intl.NumberFormat(this.locale, { maximumFractionDigits: 1 }),
  );
  protected readonly shown = computed(() => {
    const value = this.value();
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value !== 'number') return value;
    if (!Number.isFinite(value)) return '—';
    return (this.unit() === '%' ? this.percent() : this.number()).format(value);
  });
  /** A percent sign sits on the number; a word unit keeps a space that does not break. */
  protected readonly unitText = computed(() => {
    const unit = this.unit();
    return unit === '%' ? unit : ` ${unit}`;
  });
  /** Only a value past its threshold is coloured, and only then said. */
  protected readonly statusWord = computed(() => {
    const status = this.status();
    return status === 'warning' || status === 'critical' ? this.statusLabel() || status : '';
  });
}

/**
 * A card's context region (spec §11), by kind: a sparkline (cluster), two
 * meters (host), the relations (VM), a meter and the path (CSV), or a
 * one-sentence warning. It takes the free height, so the actions of cards
 * side by side stand on one line.
 *
 *   <div naifObjectCardContext> <naif-meter label="CPU" [value]="48" [threshold]="70" /> … </div>
 */
@Directive({
  selector: '[naifObjectCardContext]',
  host: { class: 'naif-object-card__context' },
})
export class NaifObjectCardContext {}

/**
 * A card's actions (spec §11): one neutral and one flat button. With
 * them the card is an `<article>` and only its name is a link.
 *
 *   <div naifObjectCardActions>
 *     <button naif-button>Review plan</button>
 *     <a naif-button variant="flat" href="/clusters/dc2-prd-cl-01">Open</a>
 *   </div>
 */
@Directive({
  selector: '[naifObjectCardActions]',
  host: { class: 'naif-object-card__actions' },
})
export class NaifObjectCardActions {}

/**
 * The object card (spec §11): another object, introduced as every object
 * is — identity, measures, context, actions, top to bottom, in that order
 * always. A sheet with no frame, set off by the sheet's shadow (K-80);
 * cards never share an edge (`naif-card-grid` keeps 16px of air between
 * them).
 *
 *   <naif-object-card kind="host" name="HV-DC2-N03" context="DC2.TnD.CL.01"
 *                   status="success" statusText="Up" href="/hosts/hv-dc2-n03">
 *     <div naif-object-card-measure label="VMs" [value]="31"></div>
 *     <div naif-object-card-measure label="Cores" [value]="64"></div>
 *     <div naif-object-card-measure label="RAM" value="1.0" unit="TB"></div>
 *     <div naifObjectCardContext> two meters </div>
 *     <div naifObjectCardActions> a neutral and a flat button </div>
 *   </naif-object-card>
 *
 * Interaction (mandatory): with no buttons inside, the whole card is one
 * `<a>`; with actions it is an `<article>` named by its name, and the name
 * alone is the link — never one interactive element inside another. Put
 * no links in the context of a card that has no actions.
 *
 * States live in the frame; the content never moves. Hover: the frame
 * deepens, the name is underlined. Selected: an ink frame and a second ink
 * line 3px out, the glyph tile and the LABEL in ink. Keyboard focus: the
 * soft halo (K-14). Trouble does not touch the frame: the status and the
 * measure's colour say it. Stale data is never healthy: the status turns
 * to the dashed ring with "as of", the values go grey — the context's too: a
 * Naif meter there reads the card's staleness itself (`NAIF_STALE`) and
 * loses its amber; what the page draws there follows `.naif-object-card--stale`.
 *
 * `variant="compact"`: one line — tile, name over a status line ("8 hosts
 * · 214 VMs"), two small measures on the right. In the normal state the
 * status line keeps quiet (only the dot; the word goes to the screen
 * reader); any other state says its word first.
 *
 * Without a router, `href` navigates the page; an application that routes
 * itself listens to `(opened)`, calls `preventDefault()` and navigates.
 *
 * `data-naif-state="hover|focus"` on the card shows a state without the
 * pointer or the keyboard — for documentation and visual tests only.
 */
@Component({
  selector: 'naif-object-card',
  providers: [{ provide: NAIF_STALE, useFactory: () => inject(NaifObjectCard).stale }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifGlyph, NaifBadge],
  template: `<ng-template #measuresSlot
      ><ng-content select="[naif-object-card-measure]"
    /></ng-template>
    <ng-template #contextSlot><ng-content select="[naifObjectCardContext]" /></ng-template>
    <ng-template #actionsSlot><ng-content select="[naifObjectCardActions]" /></ng-template>

    <ng-template #nameSlot>
      @if (nameLink()) {
        <a
          #nameEl
          class="naif-object-card__name naif-object-card__name--link"
          [id]="nameId"
          [href]="href()"
          (click)="opened.emit($event)"
          >{{ name() }}</a
        >
      } @else {
        <span #nameEl class="naif-object-card__name" [id]="nameId">{{ name() }}</span>
      }
    </ng-template>

    <ng-template #body>
      @if (variant() === 'compact') {
        <naif-glyph [kind]="kind()" [icon]="icon()" />
        <div class="naif-object-card__who">
          <ng-container [ngTemplateOutlet]="nameSlot" />
          <span class="naif-object-card__summary">
            <naif-badge
              [status]="status()"
              [stale]="stale()"
              [asOf]="asOf()"
              [label]="summarySr()"
              >{{ summaryText() }}</naif-badge
            >
          </span>
        </div>
        @if (measures().length) {
          <dl class="naif-object-card__measures">
            <ng-container [ngTemplateOutlet]="measuresSlot" />
          </dl>
        }
      } @else {
        <div class="naif-object-card__identity">
          <naif-glyph [kind]="kind()" [icon]="icon()" />
          <div class="naif-object-card__who">
            <span class="naif-object-card__label"
              ><span class="naif-object-card__kind" [attr.lang]="words.lang">{{
                kindLabel()
              }}</span>
              @if (context()) {
                <span class="naif-object-card__where"> · {{ context() }}</span>
              }
            </span>
            <ng-container [ngTemplateOutlet]="nameSlot" />
          </div>
          <span class="naif-object-card__status">
            <naif-badge [status]="status()" [stale]="stale()" [asOf]="asOf()">{{
              statusText()
            }}</naif-badge>
          </span>
        </div>
        @if (measures().length) {
          <div class="naif-object-card__divider"></div>
          <dl class="naif-object-card__measures">
            <ng-container [ngTemplateOutlet]="measuresSlot" />
          </dl>
        }
        @if (hasContext()) {
          <div class="naif-object-card__divider"></div>
          <ng-container [ngTemplateOutlet]="contextSlot" />
        }
        <ng-container [ngTemplateOutlet]="actionsSlot" />
      }
    </ng-template>

    @if (wholeLink()) {
      <a
        class="naif-object-card__surface"
        [href]="href()"
        [attr.aria-current]="selected() ? 'true' : null"
        (click)="opened.emit($event)"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <article
        class="naif-object-card__surface"
        [attr.aria-labelledby]="nameId"
        [attr.aria-current]="selected() ? 'true' : null"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </article>
    }`,
  host: {
    class: 'naif-object-card',
    '[class.naif-object-card--compact]': "variant() === 'compact'",
    '[class.naif-object-card--selected]': 'selected()',
    '[class.naif-object-card--stale]': 'stale()',
    '[class.naif-object-card--whole]': 'wholeLink()',
    '[class.naif-object-card--mono]': 'monoName()',
    '[class.naif-object-card--quiet-end]': '!actions()',
  },
  styles: [
    `
      .naif-object-card {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      /* The surface: a sheet, its shadow in place of a frame (K-80). In a grid the
         cards are as tall as the tallest; the context takes the free
         height, so the actions stand on one line. */
      .naif-object-card__surface {
        position: relative;
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        border: 1px solid transparent;
        background: var(--nf-surface-sheet);
        color: var(--nf-text-primary);
        box-shadow: var(--nf-sheet-shadow);
        text-decoration: none;
      }

      /* 1 · Identity: tile, LABEL over the name, the status on the right. */
      .naif-object-card__identity {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 16px var(--nf-card-pad-x) 14px;
      }
      .naif-object-card__who {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }
      /* The LABEL: the kind word in small capitals (English, from
         NAIF_KINDS); the context keeps its own case — an identifier
         uppercased would be another identifier (DC2.TnD → DC2.TND). */
      .naif-object-card__label {
        overflow: hidden;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        color: var(--nf-text-secondary);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .naif-object-card__kind {
        text-transform: uppercase;
      }
      .naif-object-card__where {
        text-transform: none;
      }
      /* The name keeps to one line, so the regions of cards side by side
         line up; a name cut short says itself in the tooltip. Room below
         for the hover underline, which overflow would clip. */
      .naif-object-card__name {
        margin-top: 1px;
        padding-bottom: 4px;
        margin-bottom: -4px;
        overflow: hidden;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        color: var(--nf-text-primary);
        text-decoration: none;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* A host is named in mono (spec §11): 15/500. */
      .naif-object-card--mono .naif-object-card__name {
        font-family: var(--nf-font-mono);
        font-weight: 500;
      }
      .naif-object-card__status {
        flex: none;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
      }

      /* Divider: inside the object, 18px in, never touching the frame. */
      .naif-object-card__divider {
        margin: 0 var(--nf-divider-inset);
        border-top: 1px solid var(--nf-line-divider);
      }

      /* 2 · Measures: three columns, an inner divider before the 2nd and
         3rd. */
      .naif-object-card__measures {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin: 0;
        padding: 12px var(--nf-card-pad-x);
      }
      .naif-object-card-measure {
        min-width: 0;
      }
      .naif-object-card-measure + .naif-object-card-measure {
        padding-inline-start: 14px;
        border-inline-start: 1px solid var(--nf-line-divider);
      }
      .naif-object-card-measure__label {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        text-transform: uppercase;
        color: var(--nf-text-tertiary);
      }
      .naif-object-card-measure__value {
        margin: 0;
        font: var(--nf-type-value-s);
        letter-spacing: var(--nf-type-value-s-tracking);
        color: var(--nf-text-primary);
        white-space: nowrap;
      }
      .naif-object-card-measure__unit {
        font: var(--nf-type-small);
        letter-spacing: var(--nf-type-small-tracking);
        color: var(--nf-text-tertiary);
      }
      .naif-object-card-measure--warning .naif-object-card-measure__value {
        color: var(--nf-status-watch);
      }
      .naif-object-card-measure--critical .naif-object-card-measure__value {
        color: var(--nf-status-critical);
      }
      /* Stale data is never healthy, nor alarming: grey — the measures, and
         the words of the context. A Naif meter there reads the card's
         staleness itself (NAIF_STALE); what the page draws there follows
         .naif-object-card--stale (review R-41). */
      .naif-object-card--stale .naif-object-card-measure__value,
      .naif-object-card--stale .naif-object-card__context {
        color: var(--nf-text-tertiary);
      }
      .naif-object-card-measure__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* 3 · Context: takes the free height. */
      .naif-object-card__context {
        flex: 1;
        min-width: 0;
        padding: 14px var(--nf-card-pad-x) 0;
      }
      .naif-object-card--quiet-end .naif-object-card__context {
        padding-bottom: 16px;
      }

      /* 4 · Actions: a neutral and a flat button, on the bottom line. */
      .naif-object-card__actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: auto;
        padding: 16px var(--nf-card-pad-x);
      }

      /* Compact: one line. */
      .naif-object-card--compact .naif-object-card__surface {
        flex-direction: row;
        align-items: center;
        gap: 14px;
        padding: 14px 16px;
      }
      .naif-object-card--compact .naif-object-card__name {
        margin-top: 0;
        font: var(--nf-type-body);
        font-weight: 600;
      }
      .naif-object-card--compact.naif-object-card--mono .naif-object-card__name {
        font-family: var(--nf-font-mono);
        font-weight: 500;
      }
      .naif-object-card__summary {
        overflow: hidden;
        font: var(--nf-type-meta);
        letter-spacing: var(--nf-type-meta-tracking);
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* The normal state keeps quiet: the dot, and the counts in the
         tertiary ink. */
      .naif-object-card__summary .naif-badge--success {
        color: var(--nf-text-tertiary);
      }
      .naif-object-card--compact .naif-object-card__measures {
        display: flex;
        flex: none;
        gap: 14px;
        padding: 0;
        text-align: end;
      }
      .naif-object-card--compact .naif-object-card-measure__value {
        font: var(--nf-type-body);
        font-weight: 600;
      }

      /* Hover: the shadow deepens; the name is underlined in the frame's
         hover tone.
         On a whole-card link the hand is on the link anywhere; on an
         article only the name is one. */
      .naif-object-card:not(.naif-object-card--selected)
        .naif-object-card__surface:is(:hover, [data-naif-state~='hover'] > *) {
        box-shadow: var(--nf-sheet-shadow-hover);
      }
      .naif-object-card--whole
        .naif-object-card__surface:is(:hover, [data-naif-state~='hover'] > *)
        .naif-object-card__name,
      .naif-object-card__name--link:hover,
      .naif-object-card[data-naif-state~='hover'] .naif-object-card__name {
        text-decoration: underline;
        text-decoration-color: var(--nf-line-frame-hover);
        text-decoration-thickness: 1px;
        text-underline-offset: 4px;
      }

      /* Selected: the ink frame and a second ink line 3px out — the double
         line; the tile's edge and the LABEL in ink. Selection, not focus:
         it stays with the focus elsewhere. */
      .naif-object-card--selected .naif-object-card__surface {
        border-color: var(--nf-text-primary);
        outline: 1px solid var(--nf-text-primary);
        outline-offset: 3px;
        --naif-glyph-edge: var(--nf-text-primary);
      }
      .naif-object-card--selected .naif-object-card__label {
        color: var(--nf-text-primary);
      }

      /* Keyboard focus: the soft halo round the card (K-14). A selected
         card keeps its double line under it. */
      .naif-object-card[data-naif-state~='focus'] .naif-object-card__surface {
        box-shadow: var(--nf-focus-halo), var(--nf-sheet-shadow);
      }
      .naif-object-card:not(.naif-object-card--selected)[data-naif-state~='focus']
        .naif-object-card__surface {
        outline: 1px solid transparent;
        outline-offset: 2px;
      }

      /* Forced colours: the shadow is gone, so the surface takes a frame in
         the text colour; selection takes the
         highlight on the frame and keeps its second line; focus is the
         outline the halo cannot be. */
      @media (forced-colors: active) {
        .naif-object-card__surface {
          border-color: CanvasText;
        }
        .naif-object-card--selected .naif-object-card__surface {
          border-color: Highlight;
          outline-color: CanvasText;
        }
        .naif-object-card__surface:focus-visible,
        .naif-object-card__name--link:focus-visible,
        .naif-object-card[data-naif-state~='focus'] .naif-object-card__surface {
          outline: 1px solid Highlight;
          outline-offset: 3px;
        }
      }
    `,
  ],
})
export class NaifObjectCard {
  private static next = 0;
  /** The name's id: the article is named by it. */
  protected readonly nameId = `naif-object-card-${NaifObjectCard.next++}-name`;

  /** The object's kind: gives the glyph and the LABEL's first word. */
  readonly kind = input.required<NaifKind>();
  /** A glyph by name, when the kind's own is not the right one. */
  readonly icon: InputSignal<NaifIconKey | null> = input<NaifIconKey | null>(null);
  /** The object's name. */
  readonly name = input.required<string>();
  /** Where the object lives: the LABEL reads "KIND · context". */
  readonly context = input('');
  /** The object's state (spec §9). */
  readonly status = input<NaifStatus | NaifStatusExtra>('success');
  /** The state's word: "Healthy", "Up", "Running", "Watch". */
  readonly statusText = input('');
  /** The data is older than it should be: drawn as unknown, values grey. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** When the object was last observed, for "as of 11:46". */
  readonly asOf = input<Date | string | null | undefined>(undefined);
  /** The object's page. With no actions the whole card links there; else the name. */
  readonly href = input<string | null | undefined>(undefined);
  /** The chosen card: the double ink line. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** `default` — four regions; `compact` — one line, for a grid of many. */
  readonly variant = input<NaifObjectCardVariant>('default');
  /** The compact card's second line: "8 hosts · 214 VMs". */
  readonly summary = input('');
  /** The name in mono; unset, a host's name is. */
  readonly mono = input<boolean | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)),
  });

  /** The card's link was followed — the whole card or its name. `preventDefault()` to route. */
  readonly opened = output<MouseEvent>();

  protected readonly measures = contentChildren(NaifObjectCardMeasure, { descendants: true });
  private readonly contextRegion = contentChild(NaifObjectCardContext, { descendants: true });
  protected readonly actions = contentChild(NaifObjectCardActions, { descendants: true });
  protected readonly hasContext = computed(() => !!this.contextRegion());

  /** No buttons inside: the whole card is the link. */
  protected readonly wholeLink = computed(() => !!this.href() && !this.actions());
  /** Buttons inside: the card is an article and the name alone links. */
  protected readonly nameLink = computed(() => !!this.href() && !this.wholeLink());
  protected readonly monoName = computed(() => this.mono() ?? this.kind() === 'host');
  protected readonly words = inject(NAIF_TEXT);
  protected readonly kindLabel = computed(() => this.words.kinds[this.kind()]);
  /** The normal state keeps its word for the screen reader; any other says it. */
  private readonly quiet = computed(() => this.status() === 'success' && !this.stale());
  protected readonly summaryText = computed(() =>
    this.quiet() ? this.summary() : [this.statusText(), this.summary()].filter(Boolean).join(' · '),
  );
  protected readonly summarySr = computed(() => (this.quiet() ? this.statusText() : ''));

  private readonly nameEl = viewChild<ElementRef<HTMLElement>>('nameEl');

  constructor() {
    // A name cut short by the card's width says itself in the tooltip.
    const tooltips = inject(NaifTooltips);
    effect((onCleanup) => {
      const el = this.nameEl()?.nativeElement;
      if (!el) return;
      const tip = tooltips.attach(el, () =>
        el.scrollWidth > el.clientWidth ? (el.textContent ?? '').trim() : '',
      );
      onCleanup(() => tip.detach());
    });
  }
}
