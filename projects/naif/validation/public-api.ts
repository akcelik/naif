/*
 * Public API of @akcelik/naif/validation. The status mark a verdict is
 * drawn with is the library's own, given out under a ɵ name for
 * `naif-field` (K-35).
 */
export {
  type NaifValidationStatus,
  type NaifValidationState,
  NaifCellStatus,
  naifValidationIcon,
  naifValidationTone,
  naifValidationMark as ɵnaifValidationMark,
} from './validation';
