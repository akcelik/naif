import { type NaifStatus } from '@akcelik/naif/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NaifIcon, NaifIconKey } from '@akcelik/naif/icon';
import { NAIF_LAYER_STYLES, NaifLayer, NaifLayerOptions } from '@akcelik/naif/overlay';
import { NaifEmptyState } from '@akcelik/naif/empty-state';

import { NAIF_TEXT } from '@akcelik/naif/text';

/**
 * One port on a device — what a cable lands on. A wiring map's answer is
 * always "which port on this goes to which port on that", so the port, not
 * the device, is the end.
 */
export interface NaifWiringPort {
  /** A stable identity; a link names two of these. */
  id: string;
  /** What the port is called — "SLOT 3 Port 1", "Eth1/14". */
  label: string;
  /** The reading beside it — "25G · RDMA", "not heard". */
  meta?: string;
  /** Its state, as its dot. */
  status?: NaifStatus;
  /** The card behind the port — model, address, driver — on hover and focus, and always as text. */
  detail?: NaifWiringDetail;
  /**
   * What this port says with no drawn cable, in place of `unlinkedText`: on a
   * map read from LLDP an empty port is "nothing heard", not "not wired".
   */
  unlinked?: string;
}

/** One row of a detail card, as a description list reads it. */
export interface NaifWiringDetailRow {
  label: string;
  value: string;
  /** The value in the mono face — an address, an id, a version. */
  mono?: boolean;
}

/** The card behind a port or a device: what is asked next, without leaving the map. */
export interface NaifWiringDetail {
  /** The card's title; the port's or the device's label by default. */
  title?: string;
  rows: NaifWiringDetailRow[];
  /** A line under the rows — "Click to open it in Physical adapters." */
  note?: string;
}

/** A device: a host, a switch, a patch panel. */
export interface NaifWiringNode {
  id: string;
  label: string;
  /** The words beside it — "SET switch", "Nexus 93180 · LLDP". */
  sublabel?: string;
  /**
   * Its column. When no device declares one the cabling says it: a device
   * stands one column past the furthest device linking into it.
   */
  column?: number;
  icon?: NaifIconKey;
  /** Its ports, in the order they are read on the device. */
  ports: NaifWiringPort[];
  /** The card behind the device's head. */
  detail?: NaifWiringDetail;
}

/** One cable between two ports. */
export interface NaifWiringLink {
  /** A stable identity: what `selected` holds. */
  id: string;
  /** The port one end lands on. */
  from: string;
  /** The port the other end lands on. */
  to: string;
  /** The cable's state: what the two ends' disagreement is worth. */
  status?: NaifStatus;
  /** `dashed`: inferred rather than observed. */
  style?: 'solid' | 'dashed';
  /** A word on the cable itself — "PFC 3 ≠ 4", "6 flaps in 1 h". */
  label?: string;
}

/** A port's activation: the port, its device and its cables. */
export interface NaifWiringPortEvent {
  node: NaifWiringNode;
  port: NaifWiringPort;
  links: NaifWiringLink[];
}

/** Painting order: a problem is never drawn under a cable that agrees. */
const WEIGHT: Record<string, number> = {
  none: 0,
  neutral: 1,
  success: 1,
  accent: 2,
  warning: 3,
  critical: 4,
};
/** Where in its own strip a label may sit, best first. */
const TAG_SPOTS = [0.5, 0.37, 0.63, 0.26, 0.74];
/** Clear space kept around a placed label. */
const TAG_PAD = 5;
/** The shortest reach a cable's curve may have before it kinks. */
const MIN_REACH = 18;
/** Below this much strip a label is not drawn; both ports still say it. */
const MIN_TAG = 44;
/** How long the pointer rests on a port before its card appears. */
const DETAIL_DELAY = 300;
/** The grace the pointer has to travel from the port into the card. */
const DETAIL_GRACE = 160;
let wiringSeq = 0;

interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
}
interface Cubic {
  x1: number;
  y1: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  x2: number;
  y2: number;
}
/** A clear vertical strip between two columns of devices. */
interface Gap {
  l: number;
  r: number;
}
interface LinkPath {
  id: string;
  d: string;
  status: string;
  dashed: boolean;
  curve: Cubic;
  gap: Gap | null;
}

/** The `t` at which a cubic is nearest an x — sampled, then bisected. */
function tAtX(c: Cubic, x: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const d = Math.abs(pointAt(c, t).x - x);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  let lo = Math.max(0, best - 1 / 60);
  let hi = Math.min(1, best + 1 / 60);
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (Math.abs(pointAt(c, lo).x - x) < Math.abs(pointAt(c, hi).x - x)) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

function pointAt(c: Cubic, t: number): { x: number; y: number } {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return {
    x: a * c.x1 + b * c.cx1 + d * c.cx2 + e * c.x2,
    y: a * c.y1 + b * c.cy1 + d * c.cy2 + e * c.y2,
  };
}

/** The widest clear strip a cable crosses: where its label may sit off every device. */
function widestGap(gaps: Gap[], c: Cubic): Gap | null {
  const lo = Math.min(c.x1, c.x2);
  const hi = Math.max(c.x1, c.x2);
  let best: Gap | null = null;
  for (const g of gaps) {
    const l = Math.max(g.l, lo);
    const r = Math.min(g.r, hi);
    if (r - l > (best ? best.r - best.l : 0)) best = { l, r };
  }
  if (!best && hi - lo < 1) {
    for (const g of gaps) if (g.l >= lo - 1) return g;
  }
  return best;
}

function overlap(a: Rect, b: Rect): number {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return w > 0 && h > 0 ? w * h : 0;
}

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * A port-level wiring map: columns of devices, each device's ports in
 * order, and one curve per cable drawn between the two ports, not the two
 * boxes (UIStruct `strct-wiring`, decision K-56).
 *
 *   <naif-wiring [nodes]="nodes" [links]="links"
 *                [columns]="['Nodes · SET team', 'Switches']"
 *                navigable [(selected)]="link" />
 *
 * Node port → switch port as LLDP heard them, initiator → target, panel A →
 * panel B — and whether the two ends agree: a cable takes a state's colour
 * and a word on the line. A cable is a 1 px curve leaving and arriving
 * level; its word a tag plate in the clear strip it crosses, never over a
 * device. Picking a cable lifts it to 2 px, its two ports take the
 * selection's ground and a 2 px rail on the side the cable leaves by, and
 * the rest recede (`isolate`) — the drawing, never the words.
 *
 * One tab stop: ↑ ↓ walk a column's ports, → ← follow the cable to its far
 * end, Home End jump, Enter Space pick the port's cable. A port or a device
 * with a `detail` opens its card — a Naif layer beside it, away from its
 * cables — on hover and on focus; Esc closes it, and its rows are always in
 * the port's words. Narrower than 560 px the columns stack, the cables go,
 * and each port says where it leads under itself.
 */
@Component({
  selector: 'naif-wiring',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, NaifIcon, NaifEmptyState],
  template: `@if (!nodes().length) {
      @if (emptyText() !== '') {
        <naif-empty-state
          [titleLevel]="null"
          variant="empty"
          [title]="emptyText() ?? words.noWiring"
        />
      }
    } @else {
      <div class="naif-wiring__map">
        <svg class="naif-wiring__links" aria-hidden="true" [attr.viewBox]="viewBox()">
          @for (l of linkPaths(); track l.id) {
            <path
              class="naif-wiring__hit"
              [class.naif-wiring__hit--live]="navigable()"
              [attr.d]="l.d"
              (click)="pickLink(l.id)"
            />
            <path
              class="naif-wiring__link naif-wiring__link--{{ l.status }}"
              [class.naif-wiring__link--dashed]="l.dashed"
              [class.naif-wiring__link--on]="l.id === selected()"
              [attr.d]="l.d"
            />
          }
        </svg>
        @for (col of columnsView(); track col.index) {
          <div class="naif-wiring__col" role="group" [attr.aria-label]="col.heading || null">
            @if (col.heading) {
              <div class="naif-wiring__colhead" aria-hidden="true">{{ col.heading }}</div>
            }
            @for (node of col.nodes; track node.id) {
              <div class="naif-wiring__node" [attr.data-wiring-node]="node.id">
                <div
                  class="naif-wiring__nodehead"
                  (pointerenter)="hoverDetail('node', node.id, $event)"
                  (pointerleave)="leaveDetail()"
                >
                  @if (node.icon) {
                    <naif-icon class="naif-wiring__nodeicon" [name]="node.icon" />
                  }
                  <span class="naif-wiring__nodelabel">{{ node.label }}</span>
                  @if (node.sublabel) {
                    <span class="naif-wiring__nodesub">{{ node.sublabel }}</span>
                  }
                  @if (node.detail) {
                    <span class="naif-wiring__sr naif-wiring__detailsr">{{
                      detailText(node.detail)
                    }}</span>
                  }
                </div>
                <ul class="naif-wiring__ports" role="list">
                  @for (p of node.ports; track p.id) {
                    <li class="naif-wiring__portrow">
                      @if (navigable()) {
                        <button
                          type="button"
                          class="naif-wiring__port"
                          [attr.data-status]="p.status ?? null"
                          [class.naif-wiring__port--on]="isOn(p.id)"
                          [class.naif-wiring__port--on-start]="sideOf(p.id) === 'start'"
                          [class.naif-wiring__port--on-end]="sideOf(p.id) === 'end'"
                          [attr.data-wiring-port]="p.id"
                          [attr.tabindex]="isCursor(p.id) ? 0 : -1"
                          [attr.aria-describedby]="p.detail ? detailId(p.id) : null"
                          (click)="activatePort(node, p)"
                          (focus)="onPortFocus(p.id, $event)"
                          (blur)="leaveDetail()"
                          (pointerenter)="hoverDetail('port', p.id, $event)"
                          (pointerleave)="leaveDetail()"
                          (keydown)="onPortKeydown($event, p)"
                        >
                          <ng-container
                            *ngTemplateOutlet="portBody; context: { $implicit: p, node: node }"
                          />
                        </button>
                      } @else {
                        <span
                          class="naif-wiring__port"
                          [attr.data-status]="p.status ?? null"
                          [class.naif-wiring__port--on]="isOn(p.id)"
                          [class.naif-wiring__port--on-start]="sideOf(p.id) === 'start'"
                          [class.naif-wiring__port--on-end]="sideOf(p.id) === 'end'"
                          [attr.data-wiring-port]="p.id"
                          (pointerenter)="hoverDetail('port', p.id, $event)"
                          (pointerleave)="leaveDetail()"
                        >
                          <ng-container
                            *ngTemplateOutlet="portBody; context: { $implicit: p, node: node }"
                          />
                        </span>
                      }
                      @if (p.detail) {
                        <span
                          class="naif-wiring__sr naif-wiring__detailsr"
                          [attr.id]="detailId(p.id)"
                          >{{ detailText(p.detail) }}</span
                        >
                      }
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        }
        <div class="naif-wiring__tags" aria-hidden="true">
          @for (t of tagsView(); track t.id) {
            <span
              class="naif-wiring__tag naif-wiring__tag--{{ t.status }}"
              [class.naif-wiring__tag--on]="t.id === selected()"
              [attr.data-wiring-tag]="t.id"
              [style.inset-inline-start.px]="t.x"
              [style.top.px]="t.y"
              [style.max-width.px]="t.max"
              >{{ t.label }}</span
            >
          }
        </div>
      </div>
      <div
        class="naif-layer naif-wiring__card"
        aria-hidden="true"
        hidden
        (pointerenter)="holdDetail()"
        (pointerleave)="leaveDetail(true)"
      >
        @if (detailView(); as card) {
          <div class="naif-wiring__cardhead">{{ card.title }}</div>
          <dl class="naif-wiring__cardrows">
            @for (row of card.rows; track $index) {
              <dt class="naif-wiring__cardlabel">{{ row.label }}</dt>
              <dd class="naif-wiring__cardvalue" [class.naif-wiring__cardvalue--mono]="row.mono">
                {{ row.value }}
              </dd>
            }
          </dl>
          @if (card.note) {
            <p class="naif-wiring__cardnote">{{ card.note }}</p>
          }
        }
      </div>
      @if (label()) {
        <div class="naif-wiring__caption">{{ label() }}</div>
      }
      <ng-template #portBody let-p let-node="node">
        <span class="naif-wiring__dot" aria-hidden="true"></span>
        <span class="naif-wiring__portlabel">{{ p.label }}</span>
        @if (p.meta) {
          <span class="naif-wiring__portmeta">{{ p.meta }}</span>
        }
        <span class="naif-wiring__sr">{{ portSummary(node, p) }}</span>
      </ng-template>
    }`,
  host: {
    class: 'naif-wiring',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.data-on]': 'onTone()',
    '[class.naif-wiring--measured]': 'measured()',
    '[class.naif-wiring--isolated]': 'isolate() && activePorts().size > 0',
  },
  styles: [
    NAIF_LAYER_STYLES,
    `
      .naif-wiring {
        --naif-wiring-on: var(--nf-accent);
        display: block;
        container-type: inline-size;
        font: var(--nf-type-body);
        color: var(--nf-text-primary);
      }
      .naif-wiring[data-on='success'] {
        --naif-wiring-on: var(--nf-status-ok);
      }
      .naif-wiring[data-on='warning'] {
        --naif-wiring-on: var(--nf-status-watch);
      }
      .naif-wiring[data-on='critical'] {
        --naif-wiring-on: var(--nf-status-critical);
      }
      .naif-wiring__map {
        position: relative;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 56px;
      }
      .naif-wiring__col {
        position: relative;
        display: flex;
        flex: 0 1 auto;
        flex-direction: column;
        gap: 12px;
        min-width: 0;
        max-width: 340px;
      }
      .naif-wiring__colhead {
        font: var(--nf-type-label);
        letter-spacing: var(--nf-type-label-tracking);
        color: var(--nf-text-tertiary);
        text-transform: uppercase;
      }
      .naif-wiring__node {
        border: 1px solid transparent;
        box-shadow: var(--nf-sheet-shadow);
        background: var(--nf-surface-sheet);
      }
      .naif-wiring__nodehead {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
        padding: 8px 12px;
        background: var(--nf-surface-band);
      }
      .naif-wiring__nodeicon {
        flex: none;
        align-self: center;
        color: var(--nf-text-secondary);
      }
      .naif-wiring__nodelabel {
        min-width: 0;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
        overflow-wrap: anywhere;
      }
      .naif-wiring__nodesub {
        margin-inline-start: auto;
        min-width: 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
        overflow-wrap: anywhere;
      }
      .naif-wiring__ports {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .naif-wiring__port {
        --naif-wiring-dot: var(--nf-line-control);
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        width: 100%;
        margin: 0;
        padding: 6px 12px;
        border: 0;
        background: transparent;
        font: var(--nf-type-meta);
        color: var(--nf-text-primary);
        text-align: start;
      }
      .naif-wiring__port[data-status='success'] {
        --naif-wiring-dot: var(--nf-status-ok);
      }
      .naif-wiring__port[data-status='accent'] {
        --naif-wiring-dot: var(--nf-accent);
      }
      .naif-wiring__port[data-status='neutral'] {
        --naif-wiring-dot: var(--nf-text-tertiary);
      }
      .naif-wiring__port[data-status='warning'] {
        --naif-wiring-dot: var(--nf-status-watch);
      }
      .naif-wiring__port[data-status='critical'] {
        --naif-wiring-dot: var(--nf-status-critical);
      }
      .naif-wiring__dot {
        flex: none;
        width: var(--nf-dot);
        height: var(--nf-dot);
        border-radius: 50%;
        background: var(--naif-wiring-dot);
      }
      .naif-wiring__portlabel {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-wiring__portmeta {
        margin-inline-start: auto;
        padding-inline-start: 8px;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-wiring__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      button.naif-wiring__port {
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      button.naif-wiring__port:hover {
        background: var(--nf-surface-hover);
      }
      button.naif-wiring__port:focus-visible {
        box-shadow: var(--nf-focus-halo-inset);
        outline: 1px solid transparent;
      }
      /* Both ends of the picked cable: the selection's ground, and a 2 px
         rail on the edge the cable leaves by, so the two rails and the curve
         between them read as one gesture. */
      .naif-wiring__port--on,
      button.naif-wiring__port--on:hover {
        background: var(--nf-surface-selected);
      }
      .naif-wiring__port--on .naif-wiring__portlabel {
        font-weight: 500;
      }
      .naif-wiring__port--on-start {
        box-shadow: inset calc(2px * var(--naif-ltr, 1)) 0 0 var(--naif-wiring-on);
      }
      .naif-wiring__port--on-end {
        box-shadow: inset calc(-2px * var(--naif-ltr, 1)) 0 0 var(--naif-wiring-on);
      }
      .naif-wiring__port:dir(rtl),
      .naif-wiring__tag:dir(rtl) {
        --naif-ltr: -1;
      }
      .naif-wiring__links {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      /* An unremarked cable is a text tone, not a border's, or it reads as absent. */
      .naif-wiring__link {
        fill: none;
        stroke: var(--nf-text-tertiary);
        stroke-width: var(--nf-line);
      }
      .naif-wiring__link--success {
        stroke: var(--nf-status-ok);
      }
      .naif-wiring__link--accent {
        stroke: var(--nf-accent);
      }
      .naif-wiring__link--warning {
        stroke: var(--nf-status-watch);
      }
      .naif-wiring__link--critical {
        stroke: var(--nf-status-critical);
      }
      .naif-wiring__link--dashed {
        stroke-dasharray: 5 4;
      }
      .naif-wiring__link--on {
        stroke-width: var(--nf-meter);
      }
      /* A wide, unseen line the pointer can find; the ports are the keyboard's way in. */
      .naif-wiring__hit {
        fill: none;
        stroke: transparent;
        stroke-width: 14;
      }
      .naif-wiring__hit--live {
        cursor: pointer;
        pointer-events: stroke;
      }
      .naif-wiring--isolated .naif-wiring__link:not(.naif-wiring__link--on) {
        opacity: 0.3;
      }
      .naif-wiring--isolated .naif-wiring__port:not(.naif-wiring__port--on) .naif-wiring__dot {
        opacity: 0.4;
      }
      .naif-wiring__tags {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .naif-wiring__tag {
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
      .naif-wiring--measured .naif-wiring__tag {
        visibility: visible;
      }
      .naif-wiring__tag--critical {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-wiring__tag--on {
        color: var(--nf-text-primary);
        font-weight: 500;
      }
      .naif-wiring__caption {
        margin-block-start: 12px;
        font: var(--nf-type-meta);
        color: var(--nf-text-tertiary);
      }
      .naif-wiring__card {
        min-width: 190px;
        max-width: 320px;
        padding: 12px;
      }
      .naif-wiring__cardhead {
        margin-block-end: 8px;
        font: var(--nf-type-name);
        letter-spacing: var(--nf-type-name-tracking);
      }
      .naif-wiring__cardrows {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 3px 12px;
        margin: 0;
        font: var(--nf-type-small);
      }
      .naif-wiring__cardlabel {
        color: var(--nf-text-tertiary);
        white-space: nowrap;
      }
      .naif-wiring__cardvalue {
        margin: 0;
        overflow-wrap: anywhere;
      }
      .naif-wiring__cardvalue--mono {
        font-family: var(--nf-font-mono);
      }
      .naif-wiring__cardnote {
        margin: 8px 0 0;
        font: var(--nf-type-small);
        color: var(--nf-text-tertiary);
      }
      /* Narrow: the columns stack, the cables go, and each port writes under
         itself where it leads — the sentence the picture was drawing. */
      @container (max-width: 560px) {
        .naif-wiring__map {
          flex-direction: column;
          align-items: stretch;
          gap: 16px;
        }
        .naif-wiring__col {
          max-width: none;
        }
        .naif-wiring__links,
        .naif-wiring__tags,
        .naif-wiring__card {
          display: none;
        }
        .naif-wiring__port {
          flex-wrap: wrap;
        }
        .naif-wiring__sr {
          position: static;
          flex: 1 0 100%;
          width: auto;
          height: auto;
          padding-inline-start: calc(var(--nf-dot) + 8px);
          clip-path: none;
          font: var(--nf-type-small);
          color: var(--nf-text-tertiary);
          white-space: normal;
        }
        .naif-wiring__sr:empty {
          display: none;
        }
      }
      @media (forced-colors: active) {
        .naif-wiring__links,
        .naif-wiring__dot {
          forced-color-adjust: none;
        }
        .naif-wiring__link,
        .naif-wiring__link[class*='--'] {
          stroke: CanvasText;
        }
        .naif-wiring__link--on {
          stroke: Highlight;
        }
        .naif-wiring__dot {
          background: CanvasText;
        }
        .naif-wiring__port--on {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
        .naif-wiring__tag {
          border: 1px solid CanvasText;
        }
        .naif-wiring__node {
          border-color: CanvasText;
        }
      }
    `,
  ],
})
export class NaifWiring {
  protected readonly words = inject(NAIF_TEXT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly injector = inject(Injector);

  /** The devices, each with its ports. */
  readonly nodes = input<readonly NaifWiringNode[]>([]);
  /** The cables between their ports. */
  readonly links = input<readonly NaifWiringLink[]>([]);
  /** Column headings, in order. */
  readonly columns = input<readonly string[] | null>(null);
  /** The words under the map. */
  readonly label = input('');
  /**
   * What is said with nothing to draw; unset, "No wiring to show."; empty,
   * nothing — the page says it elsewhere, as UIStruct's empty string did.
   */
  readonly emptyText = input<string>();
  /**
   * What a port with no drawn cable says, unless it sets its own; unset,
   * "not wired"; empty, nothing (UIStruct's empty string).
   */
  readonly unlinkedText = input<string>();
  /** One tab stop with the arrows inside it; ports are buttons, cables can be clicked. */
  readonly navigable = input(false, { transform: booleanAttribute });
  /** While a cable is picked, the rest of the drawing recedes. */
  readonly isolate = input(true, { transform: booleanAttribute });
  /** The picked cable's id; a click on a cable or on its port sets it. */
  readonly selected = model<string | null>(null);
  /** The cable a click, or Enter or Space on its port, acted on. */
  readonly linkActivate = output<NaifWiringLink>();
  /** The port a click, or Enter or Space, acted on — with its cables. */
  readonly portActivate = output<NaifWiringPortEvent>();

  private readonly portIndex = computed(() => {
    const map = new Map<string, { node: NaifWiringNode; port: NaifWiringPort }>();
    for (const node of this.nodes()) {
      for (const port of node.ports ?? []) map.set(port.id, { node, port });
    }
    return map;
  });

  private readonly columnOf = computed<Map<string, number>>(() => {
    const nodes = this.nodes();
    const out = new Map<string, number>();
    if (nodes.some((n) => n.column !== undefined)) {
      for (const n of nodes) out.set(n.id, n.column ?? 0);
      return out;
    }
    const ports = this.portIndex();
    const into = new Map<string, string[]>();
    for (const l of this.links()) {
      const a = ports.get(l.from)?.node.id;
      const b = ports.get(l.to)?.node.id;
      if (!a || !b || a === b) continue;
      into.set(b, [...(into.get(b) ?? []), a]);
    }
    const depth = (id: string, seen: Set<string>): number => {
      if (seen.has(id)) return 0;
      seen.add(id);
      let d = 0;
      for (const p of into.get(id) ?? []) d = Math.max(d, depth(p, seen) + 1);
      seen.delete(id);
      return d;
    };
    for (const n of nodes) out.set(n.id, depth(n.id, new Set()));
    return out;
  });

  protected readonly columnsView = computed(() => {
    const byColumn = new Map<number, NaifWiringNode[]>();
    for (const n of this.nodes()) {
      const c = this.columnOf().get(n.id) ?? 0;
      byColumn.set(c, [...(byColumn.get(c) ?? []), n]);
    }
    const headings = this.columns() ?? [];
    return [...byColumn.keys()]
      .sort((a, b) => a - b)
      .map((index, at) => ({
        index,
        heading: headings[at] ?? '',
        nodes: byColumn.get(index) ?? [],
      }));
  });

  /** The cables both of whose ports are drawn, problems and the picked one last. */
  private readonly drawable = computed(() => {
    const ports = this.portIndex();
    const sel = this.selected();
    return this.links()
      .filter((l) => ports.has(l.from) && ports.has(l.to))
      .map((l, i) => ({ l, i }))
      .sort((a, b) => {
        const sa = a.l.id === sel ? 1 : 0;
        const sb = b.l.id === sel ? 1 : 0;
        if (sa !== sb) return sa - sb;
        const wa = WEIGHT[a.l.status ?? 'none'] ?? 0;
        const wb = WEIGHT[b.l.status ?? 'none'] ?? 0;
        return wa !== wb ? wa - wb : a.i - b.i;
      })
      .map((e) => e.l);
  });

  private linksOf(portId: string): NaifWiringLink[] {
    return this.links().filter((l) => l.from === portId || l.to === portId);
  }

  /** The two ports the picked cable lands on; none when it is not drawn here. */
  protected readonly activePorts = computed(() => {
    const id = this.selected();
    const link = this.links().find((l) => l.id === id);
    return new Set(link ? [link.from, link.to] : []);
  });

  protected isOn(portId: string): boolean {
    return this.activePorts().has(portId);
  }

  /** The edge of its card each end of the picked cable leaves by. */
  private readonly activeSides = computed(() => {
    const id = this.selected();
    const link = this.links().find((l) => l.id === id);
    const sides = new Map<string, 'start' | 'end'>();
    if (!link) return sides;
    const ports = this.portIndex();
    const columnOf = this.columnOf();
    const ca = columnOf.get(ports.get(link.from)?.node.id ?? '') ?? 0;
    const cb = columnOf.get(ports.get(link.to)?.node.id ?? '') ?? 0;
    sides.set(link.from, cb < ca ? 'start' : 'end');
    sides.set(link.to, cb > ca ? 'start' : 'end');
    return sides;
  });

  protected sideOf(portId: string): 'start' | 'end' | null {
    return this.activeSides().get(portId) ?? null;
  }

  /** The picked cable's state, worn by its two rails; a cable with none takes the accent. */
  protected readonly onTone = computed(() => {
    const id = this.selected();
    const status = this.links().find((l) => l.id === id)?.status;
    return status === 'success' || status === 'warning' || status === 'critical' ? status : null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearTimers();
      this.unlisten();
      this.layer?.destroy();
    });
    afterNextRender(() => this.observe());
    effect(() => {
      this.nodes();
      this.links();
      this.columns();
      this.navigable();
      // The geometry is the browser's: a page drawn on the server has no boxes to measure.
      if (this.browser) queueMicrotask(() => this.measure());
    });
  }

  // ── Geometry

  protected readonly linkPaths = signal<LinkPath[]>([]);
  protected readonly viewBox = signal('0 0 0 0');
  private readonly tagAt = signal<Map<string, { x: number; y: number }>>(new Map());
  /** The labels have been placed from their own size. */
  protected readonly measured = signal(false);

  /** Every label with room, in its cable's state, as wide as its strip allows. */
  protected readonly tagsView = computed(() => {
    const at = this.tagAt();
    const strips = new Map(this.linkPaths().map((p) => [p.id, p.gap]));
    const room = (id: string) => {
      const g = strips.get(id);
      return g ? g.r - g.l - 2 * TAG_PAD : 0;
    };
    return this.links()
      .filter((l) => !!l.label && room(l.id) >= MIN_TAG)
      .map((l) => ({
        id: l.id,
        label: l.label as string,
        status: l.status ?? 'none',
        max: Math.round(room(l.id)),
        x: at.get(l.id)?.x ?? 0,
        y: at.get(l.id)?.y ?? 0,
      }));
  });

  private observe(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const map = this.host.nativeElement.querySelector<HTMLElement>('.naif-wiring__map');
    if (!map) return;
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(map);
    for (const row of map.querySelectorAll('.naif-wiring__port')) ro.observe(row);
    this.destroyRef.onDestroy(() => ro.disconnect());
    this.measure();
  }

  /**
   * One curve per cable, from the real port rows: it leaves its card's edge
   * on the port's centre line and arrives on the other's, both control
   * points on those lines, so a cable leaves and arrives level.
   */
  private measure(): void {
    const map = this.host.nativeElement.querySelector<HTMLElement>('.naif-wiring__map');
    if (!map) {
      this.linkPaths.set([]);
      return;
    }
    const base = map.getBoundingClientRect();
    if (!base.width || !base.height) return;
    this.viewBox.set(`0 0 ${round(base.width)} ${round(base.height)}`);
    const anchors = new Map<string, { left: number; right: number; y: number }>();
    for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-port]')) {
      const id = el.getAttribute('data-wiring-port');
      if (!id) continue;
      const card = el.closest<HTMLElement>('.naif-wiring__node') ?? el;
      const r = el.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      anchors.set(id, {
        left: c.left - base.left,
        right: c.right - base.left,
        y: r.top + r.height / 2 - base.top,
      });
    }
    const bands: Gap[] = [];
    for (const card of map.querySelectorAll<HTMLElement>('.naif-wiring__node')) {
      const r = card.getBoundingClientRect();
      bands.push({ l: r.left - base.left, r: r.right - base.left });
    }
    bands.sort((a, b) => a.l - b.l);
    const merged: Gap[] = [];
    for (const b of bands) {
      const last = merged[merged.length - 1];
      if (last && b.l <= last.r + 1) last.r = Math.max(last.r, b.r);
      else merged.push({ ...b });
    }
    const gaps: Gap[] = [];
    for (let i = 1; i < merged.length; i++) {
      if (merged[i].l - merged[i - 1].r > 1) gaps.push({ l: merged[i - 1].r, r: merged[i].l });
    }
    // The columns are logical; under RTL "the inline end" is the left edge.
    const flow = getComputedStyle(map).direction === 'rtl' ? -1 : 1;
    const columnOf = this.columnOf();
    const ports = this.portIndex();
    const paths: LinkPath[] = [];
    for (const link of this.drawable()) {
      const a = anchors.get(link.from);
      const b = anchors.get(link.to);
      if (!a || !b) continue;
      const ca = columnOf.get(ports.get(link.from)?.node.id ?? '') ?? 0;
      const cb = columnOf.get(ports.get(link.to)?.node.id ?? '') ?? 0;
      let x1: number;
      let x2: number;
      let k1: number;
      let k2: number;
      if (ca === cb) {
        // Same column: both ends leave by the inline end and the cable loops back.
        x1 = flow > 0 ? a.right : a.left;
        x2 = flow > 0 ? b.right : b.left;
        const reach = Math.max(MIN_REACH * 2, Math.abs(b.y - a.y) * 0.5);
        k1 = flow * reach;
        k2 = flow * reach;
      } else {
        const dir = cb > ca ? flow : -flow;
        x1 = dir > 0 ? a.right : a.left;
        x2 = dir > 0 ? b.left : b.right;
        const reach = Math.max(MIN_REACH, Math.abs(x2 - x1) * 0.5);
        k1 = dir * reach;
        k2 = -dir * reach;
      }
      const curve: Cubic = {
        x1: round(x1),
        y1: round(a.y),
        cx1: round(x1 + k1),
        cy1: round(a.y),
        cx2: round(x2 + k2),
        cy2: round(b.y),
        x2: round(x2),
        y2: round(b.y),
      };
      paths.push({
        id: link.id,
        d: `M ${curve.x1} ${curve.y1} C ${curve.cx1} ${curve.cy1}, ${curve.cx2} ${curve.cy2}, ${curve.x2} ${curve.y2}`,
        status: link.status ?? 'none',
        dashed: link.style === 'dashed',
        curve,
        gap: widestGap(gaps, curve),
      });
    }
    this.linkPaths.set(paths);
    // A label is sized by the strip it was just given: placed a frame later.
    const place = () => this.placeTags(base.width, base.height, flow);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else queueMicrotask(place);
  }

  /** Each label on its own cable, in its strip, worst first, clear of those placed. */
  private placeTags(width: number, height: number, flow: number): void {
    const map = this.host.nativeElement.querySelector<HTMLElement>('.naif-wiring__map');
    if (!map) return;
    const curves = new Map(this.linkPaths().map((p) => [p.id, p.curve]));
    const strips = new Map(this.linkPaths().map((p) => [p.id, p.gap]));
    const sizes = new Map<string, { w: number; h: number }>();
    for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-tag]')) {
      const id = el.getAttribute('data-wiring-tag');
      if (!id) continue;
      const r = el.getBoundingClientRect();
      sizes.set(id, { w: r.width, h: r.height });
    }
    if (!sizes.size) {
      this.measured.set(true);
      return;
    }
    const order = this.links()
      .filter((l) => l.label && curves.has(l.id))
      .map((l, i) => ({ l, i }))
      .sort((a, b) => {
        const wa = WEIGHT[a.l.status ?? 'none'] ?? 0;
        const wb = WEIGHT[b.l.status ?? 'none'] ?? 0;
        return wa !== wb ? wb - wa : a.i - b.i;
      });
    const placed: Rect[] = [];
    const at = new Map<string, { x: number; y: number }>();
    for (const { l } of order) {
      const curve = curves.get(l.id);
      const strip = strips.get(l.id);
      const size = sizes.get(l.id);
      if (!curve || !strip || !size) continue;
      const halfW = size.w / 2 + TAG_PAD;
      const halfH = size.h / 2 + TAG_PAD;
      const lo = strip.l + halfW;
      const hi = Math.max(lo, strip.r - halfW);
      let best: { p: { x: number; y: number }; r: Rect } | null = null;
      let least = Infinity;
      for (const spot of TAG_SPOTS) {
        const target = Math.min(Math.max(strip.l + (strip.r - strip.l) * spot, lo), hi);
        const p = pointAt(curve, tAtX(curve, target));
        const r = { l: p.x - halfW, t: p.y - halfH, r: p.x + halfW, b: p.y + halfH };
        if (r.t < 0 || r.b > height) continue;
        let ov = 0;
        for (const q of placed) ov += overlap(r, q);
        if (ov === 0) {
          best = { p, r };
          break;
        }
        if (ov < least) {
          least = ov;
          best = { p, r };
        }
      }
      if (!best) continue;
      placed.push(best.r);
      // Written from the start edge: under RTL that is the right.
      at.set(l.id, { x: round(flow > 0 ? best.p.x : width - best.p.x), y: round(best.p.y) });
    }
    const prev = this.tagAt();
    const same =
      prev.size === at.size &&
      [...at].every(([id, p]) => prev.get(id)?.x === p.x && prev.get(id)?.y === p.y);
    if (!same) this.tagAt.set(at);
    this.measured.set(true);
  }

  // ── Selection and keyboard

  protected readonly cursor = signal<string | null>(null);
  private readonly firstPortId = computed(
    () => this.columnsView()[0]?.nodes[0]?.ports?.[0]?.id ?? null,
  );

  protected isCursor(portId: string): boolean {
    const at = this.cursor();
    if (at && this.portIndex().has(at)) return at === portId;
    return this.firstPortId() === portId;
  }

  protected pickLink(id: string): void {
    if (!this.navigable()) return;
    const link = this.links().find((l) => l.id === id);
    if (!link) return;
    this.selected.set(id);
    this.linkActivate.emit(link);
  }

  protected activatePort(node: NaifWiringNode, port: NaifWiringPort): void {
    if (!this.navigable()) return;
    this.cursor.set(port.id);
    const links = this.linksOf(port.id);
    this.portActivate.emit({ node, port, links });
    // A port with one cable is that cable; with several, it does not guess.
    if (links.length === 1) {
      this.selected.set(links[0].id);
      this.linkActivate.emit(links[0]);
    }
  }

  protected onPortKeydown(event: KeyboardEvent, port: NaifWiringPort): void {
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
    const next = this.neighbour(port.id, key);
    if (next) this.focusPort(next);
  }

  private columnPorts(index: number): string[] {
    const col = this.columnsView().find((c) => c.index === index);
    return (col?.nodes ?? []).flatMap((n) => (n.ports ?? []).map((p) => p.id));
  }

  /** → ← follow the cable to its far end, or fall through to the next column; ↑ ↓ walk the column. */
  private neighbour(portId: string, key: string): string | null {
    const ports = this.portIndex();
    const here = ports.get(portId);
    if (!here) return null;
    const columnOf = this.columnOf();
    const col = columnOf.get(here.node.id) ?? 0;
    const inColumn = this.columnPorts(col);
    const at = inColumn.indexOf(portId);
    const columns = this.columnsView().map((c) => c.index);
    const colAt = columns.indexOf(col);
    switch (key) {
      case 'ArrowDown':
        return inColumn[at + 1] ?? inColumn[0] ?? null;
      case 'ArrowUp':
        return inColumn[at - 1] ?? inColumn[inColumn.length - 1] ?? null;
      case 'Home':
        return inColumn[0] ?? null;
      case 'End':
        return inColumn[inColumn.length - 1] ?? null;
      default: {
        const forward = key === 'ArrowRight';
        for (const l of this.linksOf(portId)) {
          const far = l.from === portId ? l.to : l.from;
          const farCol = columnOf.get(ports.get(far)?.node.id ?? '') ?? col;
          if (forward ? farCol > col : farCol < col) return far;
        }
        const next = columns[colAt + (forward ? 1 : -1)];
        return next === undefined ? null : (this.columnPorts(next)[0] ?? null);
      }
    }
  }

  private focusPort(id: string): void {
    this.cursor.set(id);
    const el = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-wiring-port]'),
    ].find((n) => n.getAttribute('data-wiring-port') === id);
    el?.focus();
  }

  // ── The card behind a port or a device: hoverable, dismissible, persistent (WCAG 1.4.13)

  private readonly uid = ++wiringSeq;
  protected readonly detailAt = signal<{ kind: 'port' | 'node'; id: string } | null>(null);
  private detailAnchor: HTMLElement | null = null;
  private layer: NaifLayer | null = null;
  private readonly layerOptions: NaifLayerOptions = {
    anchor: () => this.detailAnchor,
    placement: { side: 'after', align: 'center' },
    dismiss: () => this.closeDetail(),
  };
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private inCard = false;
  private listening = false;

  protected detailId(portId: string): string {
    return `naif-wiring-${this.uid}-${portId}`;
  }

  /** The card as a sentence: what a screen reader has, and what the stacked map writes. */
  protected detailText(detail: NaifWiringDetail): string {
    const rows = (detail.rows ?? []).map((r) => `${r.label}: ${r.value}`).join(', ');
    return [rows, detail.note].filter(Boolean).join('. ');
  }

  private detailOf(kind: 'port' | 'node', id: string): NaifWiringDetail | null {
    if (kind === 'port') return this.portIndex().get(id)?.port.detail ?? null;
    return this.nodes().find((n) => n.id === id)?.detail ?? null;
  }

  protected readonly detailView = computed(() => {
    const at = this.detailAt();
    if (!at) return null;
    const detail = this.detailOf(at.kind, at.id);
    if (!detail) return null;
    const label =
      at.kind === 'port'
        ? (this.portIndex().get(at.id)?.port.label ?? '')
        : (this.nodes().find((n) => n.id === at.id)?.label ?? '');
    return { title: detail.title || label, rows: detail.rows ?? [], note: detail.note ?? '' };
  });

  protected hoverDetail(kind: 'port' | 'node', id: string, event: Event): void {
    if (!this.detailOf(kind, id)) return;
    const anchor = event.currentTarget as HTMLElement | null;
    this.clearTimers();
    const at = this.detailAt();
    if (at && at.kind === kind && at.id === id) return;
    this.openTimer = setTimeout(() => this.openDetail(kind, id, anchor), DETAIL_DELAY);
  }

  /** Focus is an intent, not a graze: the card opens at once. */
  protected onPortFocus(id: string, event: FocusEvent): void {
    this.cursor.set(id);
    if (!this.detailOf('port', id)) return;
    this.clearTimers();
    this.openDetail('port', id, event.currentTarget as HTMLElement | null);
  }

  protected holdDetail(): void {
    this.inCard = true;
    this.clearTimers();
  }

  protected leaveDetail(fromCard = false): void {
    if (fromCard) this.inCard = false;
    if (this.inCard) return;
    if (this.detailAnchor && this.detailAnchor.ownerDocument.activeElement === this.detailAnchor)
      return;
    this.clearOpenTimer();
    this.closeTimer = setTimeout(() => this.closeDetail(), DETAIL_GRACE);
  }

  protected closeDetail(): void {
    this.clearTimers();
    this.inCard = false;
    this.detailAnchor = null;
    this.detailAt.set(null);
    this.layer?.close();
    this.unlisten();
  }

  private openDetail(kind: 'port' | 'node', id: string, anchor: HTMLElement | null): void {
    this.detailAnchor = anchor;
    this.detailAt.set({ kind, id });
    this.listen();
    afterNextRender(
      () => {
        const card = this.host.nativeElement.querySelector<HTMLElement>('.naif-wiring__card');
        if (!card || !this.detailAnchor) return;
        // Beside the port, on the side its cables do not leave by.
        this.layerOptions.placement = {
          side: this.cableGoesForward() ? 'before' : 'after',
          align: 'center',
        };
        this.layer ??= new NaifLayer(card, this.layerOptions);
        this.layer.open();
      },
      { injector: this.injector },
    );
  }

  private cableGoesForward(): boolean {
    const at = this.detailAt();
    if (!at || at.kind !== 'port') return false;
    const ports = this.portIndex();
    const here = ports.get(at.id);
    if (!here) return false;
    const columnOf = this.columnOf();
    const col = columnOf.get(here.node.id) ?? 0;
    for (const l of this.linksOf(at.id)) {
      const far = l.from === at.id ? l.to : l.from;
      const farCol = columnOf.get(ports.get(far)?.node.id ?? '') ?? col;
      if (farCol !== col) return farCol > col;
    }
    return false;
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.closeDetail();
  };

  private listen(): void {
    if (this.listening) return;
    this.listening = true;
    this.host.nativeElement.ownerDocument.addEventListener('keydown', this.onKey, true);
  }

  private unlisten(): void {
    if (!this.listening) return;
    this.listening = false;
    this.host.nativeElement.ownerDocument.removeEventListener('keydown', this.onKey, true);
  }

  private clearOpenTimer(): void {
    if (this.openTimer) clearTimeout(this.openTimer);
    this.openTimer = null;
  }

  private clearTimers(): void {
    this.clearOpenTimer();
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = null;
  }

  // ── What it says

  /** Where a port's cable lands and how it is; a port with none says so. */
  protected portSummary(node: NaifWiringNode, port: NaifWiringPort): string {
    const ports = this.portIndex();
    const out = this.linksOf(port.id)
      .filter((l) => ports.has(l.from) && ports.has(l.to))
      .map((l) => {
        const far = l.from === port.id ? l.to : l.from;
        const end = ports.get(far);
        const where = end ? `${end.node.label} ${end.port.label}` : far;
        const said = l.status ? this.words.linkState[l.status] : '';
        const tone = said ? `, ${said}` : '';
        return `${where}${tone}${l.label ? ` — ${l.label}` : ''}`;
      });
    if (!out.length) return port.unlinked ?? this.unlinkedText() ?? this.words.notWired;
    return `→ ${out.join('; ')}`;
  }

  protected readonly ariaLabel = computed(() => {
    const devices = this.nodes().length;
    const ports = this.nodes().reduce((n, d) => n + (d.ports?.length ?? 0), 0);
    const shape = this.words.wiring(devices, ports, this.links().length);
    return this.label() ? `${shape} — ${this.label()}` : shape;
  });
}
