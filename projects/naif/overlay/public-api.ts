/*
 * Public API of @akcelik/naif/overlay: the pure placing (`naifPlace`), the
 * layer that uses it, and the directive that lays an element of the page's
 * own over it (K-35).
 */
export {
  type NaifSide,
  type NaifAlign,
  type NaifPlacement,
  type NaifBox,
  type NaifPlaced,
  naifPlace,
} from './position';
export * from './layer';
export { type NaifOverlayPlacement, NaifOverlay } from './overlay';
