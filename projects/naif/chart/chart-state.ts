import { Directive } from '@angular/core';

/**
 * What a chart shows in place of its drawing while there is nothing to draw
 * (spec §19): the state component, or any words of the page's own. The
 * chart keeps its frame, its band and — for a time series — its axes and
 * grid; the projected element stands where the lines would be.
 *
 *   <naif-time-series heading="CPU and memory" [series]="[]">
 *     <naif-empty-state naifChartState variant="error" … />
 *   </naif-time-series>
 *
 * While it is there the drawing is not focusable and is not an image: a
 * state may hold buttons (Retry), which an image may not.
 */
@Directive({
  selector: '[naifChartState]',
  host: { class: 'naif-chart__state' },
})
export class NaifChartState {}
