import { InjectionToken, Signal } from '@angular/core';

/**
 * Stale data around a component: a stale card's context (review R-41). A
 * component that draws a value — a meter — reads it and draws its own value
 * stale too: grey, never past its threshold, "out of date" to a screen
 * reader. Stale data is never healthy, nor alarming (spec §9).
 */
export const NAIF_STALE = new InjectionToken<Signal<boolean>>('NAIF_STALE');
