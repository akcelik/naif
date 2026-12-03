/*
 * Public API of @akcelik/naif/overlay: the pure placing (`naifPlace`) and
 * the layer that uses it (K-35).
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
