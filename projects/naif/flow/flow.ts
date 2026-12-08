import { type NaifStatus } from '@akcelik/naif/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';

import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * A node's own content in a fan-out or a tree — chips, a bar, a count. The
 * template's context is the node (`let-node`), its `data` included.
 */
@Directive({ selector: 'ng-template[naifFlowNode]' })
export class NaifFlowNodeTemplate {}

/** An edge between two nodes of a `fan-out` or a `tree`. */
export interface NaifFlowEdge {
  from: string;
  to: string;
  /** The line's colour: a state's, or the quiet line of a link with none. */
  status?: NaifStatus;
  style?: 'solid' | 'dashed';
  /** Traffic on it: drawn in short dashes, still (decision K-56). */
  animated?: boolean;
  /**
   * A word on the line — "LACP · 2 × 10 GbE", "down 2 d". Drawn in the clear
   * strip the edge turns in, never over a box, cut to that strip; the column
   * gap grows to make room for the widest. Said in the source node's words too.
   */
  label?: string;
}

/**
 * A column of a `fan-out` or a `tree`, when a heading alone is not enough: a
 * column no node lands in is still part of the answer — "Lands on: no other
 * member" — so it is drawn with its note.
 */
export interface NaifFlowColumn {
  heading: string;
  /** What the column says when nothing is in it; empty leaves it undrawn. */
  emptyText?: string;
}

/** One end of a flow, or one box of a fan-out. */
export interface NaifFlowNode {
  /** A stable identity. */
  id: string;
  label: string;
  /** A second line under the label. */
  sublabel?: string;
  /** A role word ("ACTIVE", "STANDBY"). */
  role?: string;
  /** Its state, as a dot before the label. */
  status?: NaifStatus;
  /** A leading icon, when the node's kind is part of the answer. */
  icon?: NaifIconKey;
  /** Its column (`fan-out`); a `tree` takes it from the node's depth. */
  column?: number;
  /**
   * How far the status reaches: `border` (default) is the dot alone;
   * `surface` tones the whole box — for a node that is the finding.
   */
  emphasis?: 'border' | 'surface';
  /** Anything the node template needs. */
  data?: unknown;
}

/** The way the traffic goes. */
export type NaifFlowDirection = 'forward' | 'reverse' | 'both';
/** The axis a chain lies along. */
export type NaifFlowOrientation = 'horizontal' | 'vertical';

/** How far an anchor stays off a box's corner. */
const ANCHOR_INSET = 9;
/** The least room between two anchors on one side of one box. */
const MIN_ANCHOR_PITCH = 7;
/** Room around an edge's label inside its strip. */
const TAG_PAD = 5;
/** Below this much strip a label is not drawn. */
const MIN_TAG = 44;
/** The widest gap the labels may ask of the columns. */
const MAX_LABEL_GAP = 184;
/** The width a column keeps whatever the labels ask. */
const MIN_COL = 112;
/** The tick where an edge meets a box it shares with others: a square this wide. */
const ANCHOR = 4;
/** The least room a crossing run needs between two boxes. */
const MIN_CLEAR = 16;
/** The channel kept under the diagram when nothing else will do. */
const SKIP_LANE = 24;
/** Where along its trunk a label may sit, best first. */
const TAG_SPOTS = [0.5, 0.36, 0.64, 0.26, 0.74];
/** Worst first: a critical label keeps the middle of its own run. */
const WEIGHT: Record<string, number> = {
  none: 0,
  neutral: 1,
  success: 1,
  accent: 2,
  warning: 3,
  critical: 4,
};

interface FlowBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface FlowRect {
  l: number;
  t: number;
  r: number;
  b: number;
}
/** An x range no box occupies: where a trunk and a label may go. */
interface FlowStrip {
  l: number;
  r: number;
}
interface FlowEdgePath {
  key: string;
  from: string;
  to: string;
  d: string;
  status: string;
  dashed: boolean;
  animated: boolean;
}
interface FlowEdgeTag {
  key: string;
  from: string;
  to: string;
  text: string;
  status: string;
  x: number;
  y: number;
  max: number;
}
interface FlowAnchor {
  key: string;
  from: string;
  to: string;
  x: number;
  y: number;
  status: string;
}

const round = (n: number): number => Math.round(n * 100) / 100;

/** An orthogonal polyline, square at its turns; zero-length legs dropped. */
function squarePath(points: { x: number; y: number }[]): string {
  const pts: { x: number; y: number }[] = [];
  for (const p of points) {
    const last = pts[pts.length - 1];
    if (!last || Math.abs(last.x - p.x) > 0.01 || Math.abs(last.y - p.y) > 0.01) pts.push(p);
  }
  if (pts.length < 2) return '';
  return pts.map((p, i) => `${i ? 'L' : 'M'} ${round(p.x)} ${round(p.y)}`).join(' ');
}
const overlapArea = (a: FlowRect, b: FlowRect): number =>
  Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
  Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const later = (fn: () => void) =>
  typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : queueMicrotask(fn);

/**
 * What goes where: a connection between two ends or a chain of them — a
 * replication, a sync, a pipeline — or a fan-out of boxes in columns with
 * the edges between them (UIStruct `strct-flow`, decision K-56).
 *
 *   <naif-flow [nodes]="[{ id: 'a', label: 'node01', role: 'ACTIVE', status: 'success' },
 *                        { id: 'b', label: 'node02', role: 'STANDBY' }]"
 *              live label="replication · 0 lag" />
 *   <naif-flow layout="fan-out" [nodes]="nodes" [edges]="edges" [columns]="['Source', 'Lands on']" />
 *
 * A chain is a 2 px connector with its arrow; `live` runs the loading line's
 * stroke along it in the way of the traffic (both ways: back and forth), and
 * stops under reduced motion. Colour is a state: the connector is ink
 * unless `status` says otherwise. A fan-out's edges are 1 px orthogonal
 * lines, square at their turns, each in a lane of its own, measured from the
 * boxes; a column with nothing in it can still say so. `navigable` makes the
 * boxes one tab stop walked with the arrows; picking one lets the edges it
 * is not on recede (`isolate`), never the words. Narrower than 480 px the
 * columns stack and the edges go: each node says where it leads in words.
 */
@Component({
  selector: 'naif-flow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifIcon],
  template: `@if (layout() !== 'chain') {
      <div class="naif-flow__fan" [style.padding-block-end.px]="skipLane() || null">
        <svg class="naif-flow__edges" aria-hidden="true" [attr.viewBox]="viewBox()">
          @for (e of edgePaths(); track e.key) {
            <path
              class="naif-flow__edge naif-flow__edge--{{ e.status }}"
              [class.naif-flow__edge--dashed]="e.dashed"
              [class.naif-flow__edge--animated]="e.animated"
              [class.naif-flow__edge--on]="isOn(e)"
              [attr.d]="e.d"
            />
          }
          @for (a of edgeAnchors(); track a.key) {
            <rect
              class="naif-flow__anchor naif-flow__anchor--{{ a.status }}"
              [class.naif-flow__anchor--on]="isOn(a)"
              [attr.x]="a.x - anchor / 2"
              [attr.y]="a.y - anchor / 2"
              [attr.width]="anchor"
              [attr.height]="anchor"
            />
          }
        </svg>
        @if (edgeTags().length) {
          <div class="naif-flow__tags" aria-hidden="true">
            @for (t of edgeTags(); track t.key) {
              <span
                class="naif-flow__tag naif-flow__tag--{{ t.status }}"
                [class.naif-flow__tag--on]="isOn(t)"
                [attr.data-flow-tag]="t.key"
                [style.inset-inline-start.px]="t.x"
                [style.top.px]="t.y"
                [style.max-width.px]="t.max"
                >{{ t.text }}</span
              >
            }
          </div>
        }
        @for (col of columnsView(); track col.index; let i = $index) {
          <div
            class="naif-flow__col"
            role="group"
            [attr.aria-label]="col.heading || null"
            [style.margin-inline-start.px]="extraGap()[i] || null"
          >
            @if (col.heading) {
              <div class="naif-flow__colhead" aria-hidden="true">{{ col.heading }}</div>
            }
            @if (!col.nodes.length && col.emptyText) {
              <p class="naif-flow__colempty">{{ col.emptyText }}</p>
            }
            @if (col.nodes.length) {
              <ul class="naif-flow__boxes" role="list">
                @for (node of col.nodes; track node.id) {
                  <li class="naif-flow__cell">
                    @if (navigable()) {
                      <button
                        type="button"
                        class="naif-flow__box naif-flow__box--navigable naif-flow__box--{{
                          node.status ?? 'neutral'
                        }}"
                        [class.naif-flow__box--surface]="node.emphasis === 'surface'"
                        [class.naif-flow__box--picked]="node.id === selected()"
                        [class.naif-flow__box--on]="isLit(node.id)"
                        [attr.data-status]="node.status ?? null"
                        [attr.data-flow-node]="node.id"
                        [attr.aria-pressed]="node.id === selected()"
                        [attr.tabindex]="isCursor(node) ? 0 : -1"
                        (click)="activate(node)"
                        (focus)="cursor.set(node.id)"
                        (keydown)="onNodeKeydown($event, node)"
                      >
                        <ng-container
                          *ngTemplateOutlet="boxContent; context: { $implicit: node }"
                        />
                      </button>
                    } @else {
                      <div
                        class="naif-flow__box naif-flow__box--{{ node.status ?? 'neutral' }}"
                        [class.naif-flow__box--surface]="node.emphasis === 'surface'"
                        [class.naif-flow__box--picked]="node.id === selected()"
                        [class.naif-flow__box--on]="isLit(node.id)"
                        [attr.data-status]="node.status ?? null"
                        [attr.data-flow-node]="node.id"
                      >
                        <ng-container
                          *ngTemplateOutlet="boxContent; context: { $implicit: node }"
                        />
                      </div>
                    }
                  </li>
                }
              </ul>
            }
          </div>
        }
      </div>
      @if (label()) {
        <div class="naif-flow__caption">{{ label() }}</div>
      }
      <ng-template #boxContent let-node>
        @if (nodeTpl(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl; context: { $implicit: node, node: node }" />
        } @else {
          <span class="naif-flow__head">
            @if (node.status) {
              <span class="naif-flow__dot" aria-hidden="true"></span>
            }
            @if (node.icon) {
              <naif-icon class="naif-flow__icon" [name]="node.icon" />
            }
            <span class="naif-flow__label">{{ node.label }}</span>
          </span>
          @if (node.role) {
            <span class="naif-flow__role">{{ node.role }}</span>
          }
          @if (node.sublabel) {
            <span class="naif-flow__sub">{{ node.sublabel }}</span>
          }
        }
        <span class="naif-flow__sr">{{ nodeSummary(node) }}</span>
      </ng-template>
    } @else {
      <div class="naif-flow__row">
        @for (node of nodes(); track node.id; let last = $last) {
          <div class="naif-flow__node" [attr.data-status]="node.status ?? null">
            <span class="naif-flow__dot" aria-hidden="true"></span>
            <span class="naif-flow__text">
              <span class="naif-flow__label">{{ node.label }}</span>
              @if (node.role) {
                <span class="naif-flow__role">{{ node.role }}</span>
              }
              @if (node.sublabel) {
                <span class="naif-flow__sub">{{ node.sublabel }}</span>
              }
            </span>
          </div>
          @if (!last) {
            <div class="naif-flow__conn" aria-hidden="true">
              <span class="naif-flow__line">
                @if (animated()) {
                  <span class="naif-flow__beat"></span>
                }
              </span>
              @if (showArrow('forward')) {
                <svg class="naif-flow__arrow naif-flow__arrow--fwd" viewBox="0 0 10 10">
                  <path [attr.d]="orientation() === 'vertical' ? 'M1 3l4 4 4-4' : 'M3 1l4 4-4 4'" />
                </svg>
              }
              @if (showArrow('reverse')) {
                <svg class="naif-flow__arrow naif-flow__arrow--rev" viewBox="0 0 10 10">
                  <path [attr.d]="orientation() === 'vertical' ? 'M1 7l4-4 4 4' : 'M7 1L3 5l4 4'" />
                </svg>
              }
            </div>
          }
        }
      </div>
      @if (caption()) {
        <div class="naif-flow__caption">{{ caption() }}</div>
      }
    }`,
  host: {
    class: 'naif-flow',
    '[attr.role]': "layout() === 'chain' ? 'img' : null",
    '[attr.aria-label]': "layout() === 'chain' ? ariaLabel() : null",
    '[attr.data-status]': 'status() ?? null',
    '[class.naif-flow--fan]': "layout() !== 'chain'",
    '[class.naif-flow--vertical]': "orientation() === 'vertical'",
    '[class.naif-flow--live]': 'animated()',
    '[class.naif-flow--reverse]': "direction() === 'reverse'",
    '[class.naif-flow--both]': "direction() === 'both'",
    '[class.naif-flow--measured]': 'measured()',
    '[class.naif-flow--isolated]': "layout() !== 'chain' && isolate() && !!selected()",
  },
  styles: [
    `
      /* The ink of a line, an arrow, a dot: a state's colour, or the quiet ink. */
      .naif-flow,
      .naif-flow__node,
      .naif-flow__box {
        --naif-flow-ink: var(--nf-text-tertiary);
      }
      .naif-flow[data-status='success'],
      .naif-flow__node[data-status='success'],
      .naif-flow__box[data-status='success'] {
        --naif-flow-ink: var(--nf-status-ok);
      }
      .naif-flow[data-status='accent'],
      .naif-flow__node[data-status='accent'],
      .naif-flow__box[data-status='accent'] {
        --naif-flow-ink: var(--nf-accent);
      }
      .naif-flow[data-status='warning'],
      .naif-flow__node[data-status='warning'],
      .naif-flow__box[data-status='warning'] {
        --naif-flow-ink: var(--nf-status-watch);
      }
      .naif-flow[data-status='critical'],
      .naif-flow__node[data-status='critical'],
      .naif-flow__box[data-status='critical'] {
        --naif-flow-ink: var(--nf-status-critical);
      }
      .naif-flow {
        display: block;
        font: var(--nf-type-body);
        color: var(--nf-text-primary);
      }

      /* ── A chain: boxes and the connectors between them. */
      .naif-flow__row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .naif-flow--vertical .naif-flow__row {
        flex-direction: column;
        align-items: stretch;
      }
      .naif-flow__node,
      .naif-flow__box {
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        border-radius: 0;
        background: var(--nf-surface-sheet);
      }
      .naif-flow__node {
        display: flex;
        flex: 0 1 auto;
        min-width: 0;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
      }
      .naif-flow__dot {
        flex: none;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-flow-ink);
      }
      .naif-flow__text {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .naif-flow__label {
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        color: var(--nf-text-primary);
        overflow-wrap: anywhere;
      }
      .naif-flow__role {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        color: var(--nf-text-tertiary);
        text-transform: uppercase;
      }
      .naif-flow__sub {
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-flow__conn {
        position: relative;
        flex: 1 1 auto;
        align-self: center;
        min-width: 40px;
        height: var(--nf-meter);
      }
      .naif-flow--vertical .naif-flow__conn {
        flex: 0 0 28px;
        width: var(--nf-meter);
        min-width: 0;
        height: 28px;
      }
      /* Still, the connector is the ink; live, it is the meter's track and
         the loading line's stroke runs along it. */
      .naif-flow__line {
        position: absolute;
        inset: 0;
        overflow: hidden;
        background: var(--naif-flow-ink);
      }
      .naif-flow--live .naif-flow__line {
        background: var(--nf-line-divider);
      }
      .naif-flow__beat {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-start: 0;
        width: 30%;
        background: var(--naif-flow-ink);
        animation: naif-flow-beat var(--nf-motion-loading) infinite;
      }
      .naif-flow__beat:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-flow--reverse .naif-flow__beat {
        animation-direction: reverse;
      }
      .naif-flow--both .naif-flow__beat {
        animation-direction: alternate;
      }
      .naif-flow--vertical .naif-flow__beat {
        inset-inline: 0;
        bottom: auto;
        width: auto;
        height: 30%;
        animation-name: naif-flow-beat-down;
      }
      @keyframes naif-flow-beat {
        from {
          transform: translateX(calc(-100% * var(--naif-ltr, 1)));
        }
        to {
          transform: translateX(calc(334% * var(--naif-ltr, 1)));
        }
      }
      @keyframes naif-flow-beat-down {
        from {
          transform: translateY(-100%);
        }
        to {
          transform: translateY(334%);
        }
      }
      /* Stillness: the stroke stops across the whole connector. */
      @media (prefers-reduced-motion: reduce) {
        .naif-flow__beat {
          inset: 0;
          width: auto;
          height: auto;
          animation: none;
        }
      }
      .naif-flow__arrow {
        position: absolute;
        width: 10px;
        height: 10px;
        overflow: visible;
        fill: none;
        stroke: var(--naif-flow-ink);
        stroke-width: var(--nf-icon-stroke-chevron);
        stroke-linecap: square;
        vector-effect: non-scaling-stroke;
      }
      .naif-flow__arrow--fwd {
        top: -4px;
        inset-inline-end: -3px;
      }
      .naif-flow__arrow--rev {
        top: -4px;
        inset-inline-start: -3px;
      }
      .naif-flow__arrow:dir(rtl) {
        transform: scaleX(-1);
      }
      .naif-flow--vertical .naif-flow__arrow {
        inset-inline: 0;
        margin-inline: auto;
        transform: none;
      }
      .naif-flow--vertical .naif-flow__arrow--fwd {
        top: auto;
        bottom: -3px;
      }
      .naif-flow--vertical .naif-flow__arrow--rev {
        top: -3px;
      }
      .naif-flow__caption {
        margin-block-start: 8px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
        text-align: center;
      }
      .naif-flow--vertical .naif-flow__caption {
        text-align: start;
      }

      /* ── A fan-out: columns of boxes over the measured edges. */
      .naif-flow--fan {
        container-type: inline-size;
      }
      .naif-flow__fan {
        --naif-flow-col-gap: 48px;
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: var(--naif-flow-col-gap);
      }
      .naif-flow__edges {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .naif-flow__edge {
        fill: none;
        stroke: var(--nf-line-control);
        stroke-width: var(--nf-line);
      }
      .naif-flow__edge--success {
        stroke: var(--nf-status-ok);
      }
      .naif-flow__edge--accent {
        stroke: var(--nf-accent);
      }
      .naif-flow__edge--neutral {
        stroke: var(--nf-text-tertiary);
      }
      .naif-flow__edge--warning {
        stroke: var(--nf-status-watch);
      }
      .naif-flow__edge--critical {
        stroke: var(--nf-status-critical);
      }
      .naif-flow__edge--dashed {
        stroke-dasharray: 4 3;
      }
      .naif-flow__edge--animated {
        stroke-dasharray: 5 4;
      }
      .naif-flow__edge--on {
        stroke-width: var(--nf-meter);
      }
      .naif-flow__anchor {
        fill: var(--nf-line-control);
      }
      .naif-flow__anchor--success {
        fill: var(--nf-status-ok);
      }
      .naif-flow__anchor--accent {
        fill: var(--nf-accent);
      }
      .naif-flow__anchor--neutral {
        fill: var(--nf-text-tertiary);
      }
      .naif-flow__anchor--warning {
        fill: var(--nf-status-watch);
      }
      .naif-flow__anchor--critical {
        fill: var(--nf-status-critical);
      }
      /* Picking a node lets the lines it is not on recede — the drawing only:
         a word taken out of contrast is not quiet, it is unreadable. */
      .naif-flow--isolated .naif-flow__edge:not(.naif-flow__edge--on),
      .naif-flow--isolated .naif-flow__anchor:not(.naif-flow__anchor--on) {
        opacity: 0.25;
      }
      /* The word on a line: a tag plate the line runs into. */
      .naif-flow__tags {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .naif-flow__tag {
        position: absolute;
        display: block;
        overflow: hidden;
        padding: 1px 6px;
        background: var(--nf-fill-plate);
        font: var(--nf-type-small);
        color: var(--nf-text-secondary);
        text-overflow: ellipsis;
        white-space: nowrap;
        transform: translate(calc(-50% * var(--naif-ltr, 1)), -50%);
        visibility: hidden;
      }
      .naif-flow__tag:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-flow--measured .naif-flow__tag {
        visibility: visible;
      }
      .naif-flow__tag--critical {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-flow__tag--on {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      .naif-flow__col {
        position: relative;
        flex: 1 1 0;
        min-width: 0;
      }
      .naif-flow__colhead {
        margin-block-end: 8px;
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        color: var(--nf-text-tertiary);
        text-transform: uppercase;
      }
      .naif-flow__boxes {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .naif-flow__cell {
        display: flex;
        min-width: 0;
      }
      .naif-flow__box {
        display: flex;
        flex: 1;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        min-width: 0;
        margin: 0;
        padding: 8px 12px;
        font: inherit;
        color: inherit;
        text-align: start;
        overflow-wrap: anywhere;
      }
      .naif-flow__head {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .naif-flow__icon {
        flex: none;
        color: var(--nf-text-secondary);
      }
      /* A node that is the finding: the state fills the box. */
      .naif-flow__box--surface {
        background: var(--nf-surface-band);
      }
      .naif-flow__box--surface[data-status='critical'] {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-flow__box--surface[data-status='accent'] {
        background: var(--nf-fill-accent-plate);
      }
      .naif-flow__box--on {
        box-shadow: var(--nf-sheet-shadow-hover);
      }
      .naif-flow__box--picked {
        border-color: var(--nf-line-selected);
        background: var(--nf-surface-selected);
      }
      .naif-flow__box--navigable {
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-flow__box--navigable:hover:not(.naif-flow__box--picked) {
        background: var(--nf-surface-hover);
      }
      .naif-flow__box--navigable:focus-visible {
        box-shadow: var(--nf-focus-halo), var(--nf-sheet-shadow);
        outline: 1px solid transparent;
      }
      .naif-flow__colempty {
        margin: 0;
        padding: 8px 12px;
        border: 1px dashed var(--nf-line-dashed);
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-flow__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Narrow: the columns stack and the lines go, since lines between
         stacked columns say nothing; each node says where it leads. */
      @container (max-width: 480px) {
        .naif-flow__fan {
          flex-direction: column;
          gap: 12px;
        }
        .naif-flow__col {
          margin-inline-start: 0 !important;
          padding-inline-start: 12px;
          border-inline-start: 1px solid var(--nf-line-rule);
        }
        .naif-flow__edges,
        .naif-flow__tags {
          display: none;
        }
      }
      @media (forced-colors: active) {
        .naif-flow__dot,
        .naif-flow__line,
        .naif-flow__beat,
        .naif-flow__edges,
        .naif-flow__arrow {
          forced-color-adjust: none;
          --naif-flow-ink: CanvasText;
        }
        .naif-flow--live .naif-flow__line {
          background: GrayText;
        }
        .naif-flow__edge,
        .naif-flow__edge[class*='--'] {
          stroke: CanvasText;
        }
        .naif-flow__anchor,
        .naif-flow__anchor[class*='--'] {
          fill: CanvasText;
        }
        .naif-flow__node,
        .naif-flow__box {
          border-color: CanvasText;
        }
        .naif-flow__box--picked {
          outline: 1px solid Highlight;
          outline-offset: 1px;
        }
        .naif-flow__tag {
          border: 1px solid CanvasText;
        }
      }
    `,
  ],
})
export class NaifFlow {
  protected readonly words = inject(NAIF_TEXT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly nodeTpl = contentChild(NaifFlowNodeTemplate, { read: TemplateRef });

  /** The ends, in order; a fan-out's boxes. */
  readonly nodes = input<readonly NaifFlowNode[]>([]);
  /** Traffic now: the stroke runs along the chain's connector. */
  readonly live = input(false, { transform: booleanAttribute });
  /** The way the traffic goes. */
  readonly direction = input<NaifFlowDirection>('forward');
  /** The words under the connector ("replication · 0 lag"). */
  readonly label = input('');
  /** The chain's colour: a state's; none is ink. */
  readonly status = input<NaifStatus | null>(null);
  /** The axis of a chain. */
  readonly orientation = input<NaifFlowOrientation>('horizontal');
  /**
   * `chain` (default) is A → B. `fan-out` puts the nodes in columns and draws
   * the edges between them; `tree` is a fan-out whose columns are depths.
   */
  readonly layout = input<'chain' | 'fan-out' | 'tree'>('chain');
  /** A fan-out's or a tree's edges. */
  readonly edges = input<readonly NaifFlowEdge[] | null>(null);
  /** Column headings in order — a string, or `{ heading, emptyText }`. */
  readonly columns = input<readonly (string | NaifFlowColumn)[] | null>(null);
  /**
   * One tab stop for the diagram, walked with the arrows: ← → along the
   * edges (or the columns), ↑ ↓ within a column, Home End to its ends. Off
   * by default: a pipeline that only shows keeps no tab stop.
   */
  readonly navigable = input(false, { transform: booleanAttribute });
  /** A node clicked, or Enter or Space on it. */
  readonly nodeActivate = output<NaifFlowNode>();
  /** The picked node's id; picking it again clears it. */
  readonly selected = model<string | null>(null);
  /** While a node is picked, the edges it is not on recede. */
  readonly isolate = input(true, { transform: booleanAttribute });

  private readonly columnDefs = computed(() =>
    (this.columns() ?? []).map((c) => (typeof c === 'string' ? { heading: c } : c)),
  );

  /** Which column each node sits in: its own, or its depth along the edges. */
  private readonly columnOf = computed<Map<string, number>>(() => {
    const nodes = this.nodes();
    const map = new Map<string, number>();
    if (this.layout() === 'tree') {
      const parents = new Map<string, string>();
      for (const e of this.edges() ?? []) parents.set(e.to, e.from);
      const depth = (id: string, seen = new Set<string>()): number => {
        const parent = parents.get(id);
        if (parent === undefined || seen.has(id)) return 0;
        seen.add(id);
        return depth(parent, seen) + 1;
      };
      for (const n of nodes) map.set(n.id, n.column ?? depth(n.id));
      return map;
    }
    for (const [i, n] of nodes.entries()) map.set(n.id, n.column ?? i);
    return map;
  });

  /** The columns as drawn: a heading, a note for an empty one, the nodes. */
  protected readonly columnsView = computed(() => {
    const byColumn = new Map<number, NaifFlowNode[]>();
    for (const n of this.nodes()) {
      const c = this.columnOf().get(n.id) ?? 0;
      byColumn.set(c, [...(byColumn.get(c) ?? []), n]);
    }
    const defs = this.columnDefs();
    const declared = defs.map((d, i) => (d.emptyText ? i : -1)).filter((i) => i >= 0);
    return [...new Set([...byColumn.keys(), ...declared])]
      .sort((a, b) => a - b)
      .map((index) => ({
        index,
        heading: defs[index]?.heading ?? '',
        emptyText: defs[index]?.emptyText ?? '',
        nodes: byColumn.get(index) ?? [],
      }));
  });

  /** The picked node and those it is wired to. */
  private readonly lit = computed<Set<string>>(() => {
    const id = this.selected();
    const out = new Set<string>();
    if (!id) return out;
    out.add(id);
    for (const e of this.edges() ?? []) {
      if (e.from === id) out.add(e.to);
      if (e.to === id) out.add(e.from);
    }
    return out;
  });

  protected isOn(e: { from: string; to: string }): boolean {
    const id = this.selected();
    return !!id && (e.from === id || e.to === id);
  }

  protected isLit(id: string): boolean {
    return this.lit().has(id);
  }

  /** The node holding the tab stop. */
  protected readonly cursor = signal<string | null>(null);

  protected isCursor(node: NaifFlowNode): boolean {
    const at = this.cursor();
    if (at && this.nodes().some((n) => n.id === at)) return at === node.id;
    return this.columnsView()[0]?.nodes[0]?.id === node.id;
  }

  protected activate(node: NaifFlowNode): void {
    if (!this.navigable()) return;
    this.cursor.set(node.id);
    this.selected.set(this.selected() === node.id ? null : node.id);
    this.nodeActivate.emit(node);
  }

  protected onNodeKeydown(event: KeyboardEvent, node: NaifFlowNode): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!this.navigable() || !keys.includes(event.key)) return;
    event.preventDefault();
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const key =
      rtl && event.key === 'ArrowRight'
        ? 'ArrowLeft'
        : rtl && event.key === 'ArrowLeft'
          ? 'ArrowRight'
          : event.key;
    const next = this.neighbour(node, key);
    if (next) this.focusNode(next);
  }

  /** Where a key leads from a node: along an edge, or within the column. */
  private neighbour(node: NaifFlowNode, key: string): string | null {
    const cols = this.columnsView();
    const col = cols.find((c) => c.nodes.some((n) => n.id === node.id));
    if (!col) return null;
    const within = col.nodes.findIndex((n) => n.id === node.id);
    const edges = this.edges() ?? [];
    switch (key) {
      case 'ArrowDown':
        return col.nodes[within + 1]?.id ?? col.nodes[0]?.id ?? null;
      case 'ArrowUp':
        return col.nodes[within - 1]?.id ?? col.nodes[col.nodes.length - 1]?.id ?? null;
      case 'Home':
        return col.nodes[0]?.id ?? null;
      case 'End':
        return col.nodes[col.nodes.length - 1]?.id ?? null;
      case 'ArrowRight': {
        const out = edges.find((e) => e.from === node.id)?.to;
        if (out) return out;
        return cols[cols.indexOf(col) + 1]?.nodes[0]?.id ?? null;
      }
      default: {
        const into = edges.find((e) => e.to === node.id)?.from;
        if (into) return into;
        return cols[cols.indexOf(col) - 1]?.nodes[0]?.id ?? null;
      }
    }
  }

  private focusNode(id: string): void {
    this.cursor.set(id);
    // By the attribute, not a selector: an id is the consumer's string.
    const el = [...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-flow-node]')].find(
      (n) => n.getAttribute('data-flow-node') === id,
    );
    el?.focus();
  }

  /** What a node says besides itself: where it leads, with the words on the lines. */
  protected nodeSummary(node: NaifFlowNode): string {
    const out = (this.edges() ?? [])
      .filter((e) => e.from === node.id)
      .map((e) => {
        const to = this.nodes().find((n) => n.id === e.to)?.label ?? e.to;
        return e.label ? `${to} (${e.label})` : to;
      });
    return out.length ? `→ ${out.join(', ')}` : '';
  }

  /** The measured geometry, drawn again whenever the boxes move. */
  protected readonly edgePaths = signal<FlowEdgePath[]>([]);
  protected readonly edgeAnchors = signal<FlowAnchor[]>([]);
  protected readonly edgeTags = signal<FlowEdgeTag[]>([]);
  protected readonly viewBox = signal('0 0 0 0');
  /** The room kept before each column for the words in the strip ahead of it. */
  protected readonly extraGap = signal<number[]>([]);
  /** A channel under the columns, for an edge with no gutter to pass a column in. */
  protected readonly skipLane = signal(0);
  /** False until the labels have been measured and placed. */
  protected readonly measured = signal(false);
  protected readonly anchor = ANCHOR;
  private trunks = new Map<
    string,
    { x: number; y0: number; y1: number; strip: FlowStrip; at: number }
  >();
  private stripCount = 0;

  constructor() {
    afterNextRender(() => this.observe());
    effect(() => {
      this.nodes();
      this.edges();
      this.layout();
      // The geometry is the browser's: a page drawn on the server has no boxes to measure.
      if (this.browser) queueMicrotask(() => this.measure());
    });
  }

  private observe(): void {
    if (this.layout() === 'chain' || typeof ResizeObserver === 'undefined') return;
    const fan = this.host.nativeElement.querySelector<HTMLElement>('.naif-flow__fan');
    if (!fan) return;
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(fan);
    for (const box of fan.querySelectorAll('.naif-flow__box')) ro.observe(box);
    let gone = false;
    this.destroyRef.onDestroy(() => {
      gone = true;
      ro.disconnect();
    });
    this.measure();
    // The labels are placed from their width, which the page's faces change
    // once they arrive and no box resizes for: measure again then.
    this.host.nativeElement.ownerDocument.fonts?.ready.then(() => {
      if (!gone) this.measure();
    });
  }

  /**
   * Orthogonal connectors from the boxes' real places. An edge leaves its
   * source at its own anchor, turns in its own lane inside a clear strip and
   * arrives at its own anchor, so no two edges share a pixel; one that must
   * pass a column goes round it through a gutter, never through a box.
   */
  private measure(): void {
    if (this.layout() === 'chain') return;
    const fan = this.host.nativeElement.querySelector<HTMLElement>('.naif-flow__fan');
    const edges = this.edges();
    const clear = () => {
      this.edgePaths.set([]);
      this.edgeAnchors.set([]);
      this.edgeTags.set([]);
      this.trunks.clear();
      this.measured.set(true);
    };
    if (!fan || !edges?.length) {
      clear();
      return;
    }
    const base = fan.getBoundingClientRect();
    this.viewBox.set(`0 0 ${Math.round(base.width)} ${Math.round(base.height)}`);
    const boxes = new Map<string, HTMLElement>();
    for (const el of fan.querySelectorAll<HTMLElement>('[data-flow-node]')) {
      const id = el.getAttribute('data-flow-node');
      if (id) boxes.set(id, el);
    }
    const rect = (id: string): FlowBox | null => {
      const el = boxes.get(id);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
    };

    interface Run {
      e: NaifFlowEdge;
      i: number;
      a: FlowBox;
      b: FlowBox;
      /** The side each end leaves from: the facing sides, whichever way the columns run. */
      x1: number;
      x2: number;
      y1: number;
      y2: number;
      lane: number;
      strip: FlowStrip | null;
      stripAt: number;
      atA: number;
      atB: number;
      laneA: number;
      laneB: number;
      clear: number | null;
    }
    const runs: Run[] = [];
    for (const [i, e] of edges.entries()) {
      const a = rect(e.from);
      const b = rect(e.to);
      if (!a || !b) continue;
      const ahead = b.x >= a.x;
      runs.push({
        e,
        i,
        a,
        b,
        x1: ahead ? a.x + a.w : a.x,
        x2: ahead ? b.x : b.x + b.w,
        y1: a.y + a.h / 2,
        y2: b.y + b.h / 2,
        lane: 0,
        strip: null,
        stripAt: -1,
        atA: -1,
        atB: -1,
        laneA: 0,
        laneB: 0,
        clear: null,
      });
    }
    if (!runs.length) {
      clear();
      return;
    }

    // The clear strips: the x no box, heading or note occupies.
    const obstacles: FlowBox[] = [
      ...fan.querySelectorAll<HTMLElement>('.naif-flow__colhead, .naif-flow__colempty'),
    ].map((el) => {
      const b = el.getBoundingClientRect();
      return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height };
    });
    const merged: FlowStrip[] = [];
    const bands = [
      ...[...boxes.values()].map((el) => {
        const r = el.getBoundingClientRect();
        return { l: r.left - base.left, r: r.right - base.left };
      }),
      ...obstacles.map((o) => ({ l: o.x, r: o.x + o.w })),
    ].sort((p, q) => p.l - q.l);
    for (const band of bands) {
      const last = merged[merged.length - 1];
      if (last && band.l <= last.r + 0.5) last.r = Math.max(last.r, band.r);
      else merged.push({ ...band });
    }
    const strips = merged.slice(0, -1).map((m, i) => ({ l: m.r, r: merged[i + 1].l }));

    // Anchors: several edges on one side of a box spread across it, ordered
    // by their far ends so they never cross on the way out.
    const spread = (box: FlowBox, k: number, at: number): number => {
      if (k <= 1) return box.y + box.h / 2;
      const inset = Math.min(ANCHOR_INSET, Math.max(2, box.h / 2 - 2));
      let top = box.y + inset;
      let bottom = box.y + box.h - inset;
      if (bottom - top < MIN_ANCHOR_PITCH * (k - 1)) {
        top = box.y + 2;
        bottom = box.y + box.h - 2;
      }
      return top + ((bottom - top) * at) / (k - 1);
    };
    const bySide = (id: string, out: boolean): Run[] =>
      runs
        .filter((r) => (out ? r.e.from : r.e.to) === id)
        .sort((p, q) => {
          const pf = out ? p.b : p.a;
          const qf = out ? q.b : q.a;
          return pf.y + pf.h / 2 - (qf.y + qf.h / 2);
        });
    const outCount = new Map<string, number>();
    const inCount = new Map<string, number>();
    for (const id of new Set(runs.map((r) => r.e.from))) {
      const set = bySide(id, true);
      outCount.set(id, set.length);
      set.forEach((r, at) => (r.y1 = spread(r.a, set.length, at)));
    }
    for (const id of new Set(runs.map((r) => r.e.to))) {
      const set = bySide(id, false);
      inCount.set(id, set.length);
      set.forEach((r, at) => (r.y2 = spread(r.b, set.length, at)));
    }

    // The strips each run turns in: one between adjacent columns; out and in
    // again round a column it skips.
    for (const r of runs) {
      const lo = Math.min(r.x1, r.x2);
      const hi = Math.max(r.x1, r.x2);
      const within: number[] = [];
      strips.forEach((st, at) => {
        if (Math.min(st.r, hi) - Math.max(st.l, lo) > 1) within.push(at);
      });
      if (!within.length) continue;
      const forward = r.x2 >= r.x1;
      r.atA = forward ? within[0] : within[within.length - 1];
      r.atB = forward ? within[within.length - 1] : within[0];
      const span = (at: number) => ({
        l: Math.max(strips[at].l, lo),
        r: Math.min(strips[at].r, hi),
      });
      const sa = span(r.atA);
      const sb = span(r.atB);
      r.stripAt = sb.r - sb.l > sa.r - sa.l ? r.atB : r.atA;
      r.strip = span(r.stripAt);
      r.laneA = (sa.l + sa.r) / 2;
      r.laneB = (sb.l + sb.r) / 2;
    }

    // A run that crosses a column takes the roomiest gutter nearest its line.
    const bottom = Math.max(0, ...runs.flatMap((o) => [o.a.y + o.a.h, o.b.y + o.b.h]));
    let wantLane = false;
    for (const r of runs) {
      if (r.atA === r.atB || r.atA < 0) continue;
      const lo = Math.min(r.laneA, r.laneB);
      const hi = Math.max(r.laneA, r.laneB);
      const blocks = [
        ...runs.flatMap((o) => [o.a, o.b]).filter((box) => box !== r.a && box !== r.b),
        ...obstacles,
      ]
        .filter((box) => box.x < hi && box.x + box.w > lo)
        .map((box) => ({ t: box.y, b: box.y + box.h }))
        .sort((p, q) => p.t - q.t);
      const rows: { t: number; b: number }[] = [];
      for (const band of blocks) {
        const last = rows[rows.length - 1];
        if (last && band.t <= last.b + 0.5) last.b = Math.max(last.b, band.b);
        else rows.push({ ...band });
      }
      if (!rows.length) continue;
      const want = (r.y1 + r.y2) / 2;
      const inner = rows.slice(0, -1).map((m, i) => ({ t: m.b, b: rows[i + 1].t }));
      const outer = [
        { t: 0, b: rows[0].t },
        { t: rows[rows.length - 1].b, b: bottom + SKIP_LANE },
      ];
      const fits = (g: { t: number; b: number }) => g.b - g.t >= MIN_CLEAR;
      const nearest = (list: { t: number; b: number }[]) =>
        list
          .filter(fits)
          .sort((p, q) => Math.abs((p.t + p.b) / 2 - want) - Math.abs((q.t + q.b) / 2 - want))[0];
      const gap = nearest(inner) ?? nearest(outer) ?? null;
      r.clear = gap ? Math.min(Math.max((gap.t + gap.b) / 2, 2), bottom + SKIP_LANE - 2) : null;
      if (r.clear !== null && r.clear > bottom) wantLane = true;
    }
    const lane = wantLane ? SKIP_LANE : 0;
    if (Math.abs(lane - this.skipLane()) > 0.5) {
      this.skipLane.set(lane);
      later(() => this.measure());
      return;
    }

    // Every trunk in a strip gets an x of its own.
    const inStrip = new Map<number, { run: Run; out: boolean }[]>();
    for (const r of runs) {
      if (r.atA < 0) continue;
      inStrip.set(r.atA, [...(inStrip.get(r.atA) ?? []), { run: r, out: true }]);
      if (r.atB !== r.atA)
        inStrip.set(r.atB, [...(inStrip.get(r.atB) ?? []), { run: r, out: false }]);
    }
    for (const [at, list] of inStrip) {
      const st = strips[at];
      const mid = (m: { run: Run; out: boolean }) =>
        m.out
          ? (m.run.y1 + (m.run.clear ?? m.run.y2)) / 2
          : ((m.run.clear ?? m.run.y1) + m.run.y2) / 2;
      const order = [...list].sort((p, q) => mid(p) - mid(q));
      order.forEach((m, i) => {
        const x = st.l + ((st.r - st.l) * (i + 1)) / (order.length + 1);
        if (m.out) m.run.laneA = x;
        else m.run.laneB = x;
        if (m.run.atA === m.run.atB) m.run.laneB = x;
      });
      for (const m of order)
        if (m.run.stripAt === at) m.run.lane = m.out ? m.run.laneA : m.run.laneB;
    }
    for (const r of runs) {
      if (r.atA >= 0) continue;
      r.lane = (r.x1 + r.x2) / 2;
      r.laneA = r.lane;
      r.laneB = r.lane;
    }

    const paths: FlowEdgePath[] = [];
    const anchors: FlowAnchor[] = [];
    const tags: FlowEdgeTag[] = [];
    const trunks = new Map<
      string,
      { x: number; y0: number; y1: number; strip: FlowStrip; at: number }
    >();
    this.stripCount = strips.length;
    for (const r of runs) {
      const { x1, x2, y1, y2, laneA, laneB, clear: across } = r;
      const key = `${r.e.from}-${r.e.to}-${r.i}`;
      const status = r.e.status ?? 'none';
      const route =
        across !== null && r.atA !== r.atB
          ? [
              { x: x1, y: y1 },
              { x: laneA, y: y1 },
              { x: laneA, y: across },
              { x: laneB, y: across },
              { x: laneB, y: y2 },
              { x: x2, y: y2 },
            ]
          : Math.abs(y1 - y2) < 0.5
            ? [
                { x: x1, y: y1 },
                { x: x2, y: y2 },
              ]
            : [
                { x: x1, y: y1 },
                { x: r.lane, y: y1 },
                { x: r.lane, y: y2 },
                { x: x2, y: y2 },
              ];
      paths.push({
        key,
        from: r.e.from,
        to: r.e.to,
        d: squarePath(route),
        status,
        dashed: r.e.style === 'dashed',
        animated: !!r.e.animated,
      });
      // The tick sits against the box, not on its edge: the box paints over the lines.
      const away = Math.sign(x2 - x1) || 1;
      if ((outCount.get(r.e.from) ?? 0) > 1)
        anchors.push({
          key: `${key}-out`,
          from: r.e.from,
          to: r.e.to,
          x: round(x1 + (away * ANCHOR) / 2),
          y: round(y1),
          status,
        });
      if ((inCount.get(r.e.to) ?? 0) > 1)
        anchors.push({
          key: `${key}-in`,
          from: r.e.from,
          to: r.e.to,
          x: round(x2 - (away * ANCHOR) / 2),
          y: round(y2),
          status,
        });
      if (r.e.label && r.strip && r.strip.r - r.strip.l >= MIN_TAG) {
        const tLane = r.stripAt === r.atA ? laneA : laneB;
        const tFrom = r.stripAt === r.atA ? y1 : (across ?? y1);
        const tTo = r.stripAt === r.atA ? (across ?? y2) : y2;
        trunks.set(key, {
          x: tLane,
          y0: Math.min(tFrom, tTo),
          y1: Math.max(tFrom, tTo),
          strip: r.strip,
          at: r.stripAt,
        });
        tags.push({
          key,
          from: r.e.from,
          to: r.e.to,
          text: r.e.label,
          status,
          x: round(this.inline(tLane, base.width)),
          y: round((tFrom + tTo) / 2),
          max: Math.round(r.strip.r - r.strip.l - TAG_PAD * 2),
        });
      }
    }
    this.trunks = trunks;
    this.edgePaths.set(paths);
    this.edgeAnchors.set(anchors);
    const before = this.edgeTags();
    const same =
      tags.length === before.length &&
      tags.every((t, i) => before[i]?.key === t.key && before[i]?.text === t.text);
    this.edgeTags.set(same ? before.map((t, i) => ({ ...t, max: tags[i].max })) : tags);
    if (!tags.length) {
      this.measured.set(true);
      return;
    }
    // A label is placed from its own size, known once it is laid out.
    later(() => this.placeTags(base.width, base.height));
  }

  /** A tag's place from the start edge: the x measured from the left, turned in RTL. */
  private inline(x: number, width: number): number {
    return getComputedStyle(this.host.nativeElement).direction === 'rtl' ? width - x : x;
  }

  /**
   * The labels: first the columns move apart until the widest has a strip
   * to live in, then each slides along its trunk, worst first, until it
   * clears every label already placed.
   */
  private placeTags(width: number, height: number): void {
    const fan = this.host.nativeElement.querySelector<HTMLElement>('.naif-flow__fan');
    if (!fan) return;
    const sizes = new Map<string, { w: number; h: number; natural: number }>();
    for (const el of fan.querySelectorAll<HTMLElement>('[data-flow-tag]')) {
      const key = el.getAttribute('data-flow-tag');
      if (!key) continue;
      const r = el.getBoundingClientRect();
      sizes.set(key, { w: r.width, h: r.height, natural: el.scrollWidth + 1 });
    }
    if (!sizes.size) {
      this.measured.set(true);
      return;
    }
    const cols = fan.querySelectorAll('.naif-flow__col').length;
    const gapBase =
      Number.parseFloat(getComputedStyle(fan).getPropertyValue('--naif-flow-col-gap')) || 48;
    const want = new Array<number>(cols).fill(0);
    const aligned = this.stripCount === cols - 1;
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    for (const tag of this.edgeTags()) {
      const trunk = this.trunks.get(tag.key);
      const size = sizes.get(tag.key);
      if (!trunk || !size) continue;
      // Strip i stands between the columns i and i + 1 from the left; the room
      // goes on the start side of the one after it in reading order.
      const owner = !aligned ? -1 : rtl ? cols - 1 - trunk.at : trunk.at + 1;
      const need = Math.min(MAX_LABEL_GAP, size.natural + TAG_PAD * 2);
      if (owner > 0 && owner < cols) want[owner] = Math.max(want[owner], need);
      else for (let i = 1; i < cols; i++) want[i] = Math.max(want[i], need);
    }
    const extra = want.map((w) => Math.max(0, w - gapBase));
    const room = Math.max(
      0,
      fan.getBoundingClientRect().width - MIN_COL * cols - gapBase * (cols - 1),
    );
    const asked = extra.reduce((a, b) => a + b, 0);
    const scale = asked > room ? room / asked : 1;
    const give = extra.map((e) => Math.round(e * scale));
    const have = this.extraGap();
    if (give.length !== have.length || give.some((g, i) => Math.abs(g - (have[i] ?? 0)) > 0.5)) {
      this.extraGap.set(give);
      later(() => this.measure());
      return;
    }

    const placed: FlowRect[] = [];
    const at = new Map<string, { x: number; y: number }>();
    const order = [...this.edgeTags()].sort(
      (p, q) => (WEIGHT[q.status] ?? 0) - (WEIGHT[p.status] ?? 0),
    );
    for (const tag of order) {
      const trunk = this.trunks.get(tag.key);
      const size = sizes.get(tag.key);
      if (!trunk || !size) continue;
      const halfW = size.w / 2 + TAG_PAD;
      const halfH = size.h / 2 + TAG_PAD;
      const lo = trunk.y0 + halfH;
      const hi = trunk.y1 - halfH;
      const tall = hi > lo;
      let best: { x: number; y: number; r: FlowRect } | null = null;
      let least = Infinity;
      const left = trunk.strip.l + halfW;
      const right = Math.max(left, trunk.strip.r - halfW);
      const clamp = (v: number) => Math.min(Math.max(v, left), right);
      for (const spot of TAG_SPOTS) {
        const x = clamp(tall ? trunk.x : trunk.strip.l + (trunk.strip.r - trunk.strip.l) * spot);
        const y = tall
          ? Math.min(Math.max(trunk.y0 + (trunk.y1 - trunk.y0) * spot, lo), hi)
          : (trunk.y0 + trunk.y1) / 2;
        const r = { l: x - halfW, t: y - halfH, r: x + halfW, b: y + halfH };
        if (r.t < 0 || r.b > height) continue;
        let ov = 0;
        for (const q of placed) ov += overlapArea(r, q);
        if (ov === 0) {
          best = { x, y, r };
          break;
        }
        if (ov < least) {
          least = ov;
          best = { x, y, r };
        }
      }
      if (!best) continue;
      placed.push(best.r);
      at.set(tag.key, { x: round(this.inline(best.x, width)), y: round(best.y) });
    }
    const moved = this.edgeTags().some((t) => {
      const p = at.get(t.key);
      return !!p && (p.x !== t.x || p.y !== t.y);
    });
    if (moved) this.edgeTags.set(this.edgeTags().map((t) => ({ ...t, ...(at.get(t.key) ?? {}) })));
    this.measured.set(true);
  }

  /** A chain needs two ends to carry anything. */
  protected readonly connected = computed(() => this.nodes().length > 1);
  protected readonly animated = computed(() => this.live() && this.connected());

  protected showArrow(dir: 'forward' | 'reverse'): boolean {
    const d = this.direction();
    return d === 'both' || d === dir;
  }

  /** The words under a chain; a lone end says it has no connection. */
  protected readonly caption = computed(() =>
    this.connected() ? this.label() : this.label() || this.words.noConnection,
  );

  /** The chain said in one sentence. */
  protected readonly ariaLabel = computed(() => {
    const labels = this.nodes().map((n) => n.label);
    if (labels.length === 0) return this.label() || this.words.flow('', false, '').trim();
    if (labels.length === 1) return this.words.flowAlone(labels[0]);
    const sep =
      this.direction() === 'both' ? ' ↔ ' : this.direction() === 'reverse' ? ' ← ' : ' → ';
    return this.words.flow(labels.join(sep), this.live(), this.label());
  });
}
