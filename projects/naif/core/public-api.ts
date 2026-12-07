/*
 * Public API of @akcelik/naif/core: what more than one entry point shares.
 * Names with ɵ are the library's own; they may change in any version.
 */
export type { NaifRouterLink } from './link';
export type { NaifShellRegion } from './shell-regions';
export type { NaifStatus, NaifStatusExtra, NaifThresholds } from './status';
export { NAIF_STALE } from './stale';

export { naifWarn as ɵnaifWarn, naifForgetWarnings as ɵnaifForgetWarnings } from './warn';
export { naifHostAria as ɵnaifHostAria } from './host-aria';
export {
  naifStored as ɵnaifStored,
  naifLocalStorage as ɵnaifLocalStorage,
  naifWriteUiStruct as ɵnaifWriteUiStruct,
  NAIF_UISTRUCT_WRITE_BACK as ɵNAIF_UISTRUCT_WRITE_BACK,
  provideNaifUiStructWriteBack,
} from './stored';
export { naifHeard as ɵnaifHeard, type NaifHeard as ɵNaifHeard } from './heard';
export { naifCheckHostInputs, naifCheckHostDisplay } from './host-check';
export { type NaifTextPart, naifTextOverlay as ɵnaifTextOverlay } from './text-overlay';
export { naifLinkParts as ɵnaifLinkParts, type NaifLinkParts as ɵNaifLinkParts } from './link';
export {
  NaifEditGroup as ɵNaifEditGroup,
  type NaifEditingRow as ɵNaifEditingRow,
} from './edit-group';
export { naifBreakable as ɵnaifBreakable, naifIsEmpty as ɵnaifIsEmpty } from './text-parts';
export {
  naifBrowserMenu as ɵnaifBrowserMenu,
  naifMenuKey as ɵnaifMenuKey,
  naifInField as ɵnaifInField,
} from './browser-menu';
export {
  NAIF_SHELL_REGIONS as ɵNAIF_SHELL_REGIONS,
  type NaifShellRegions as ɵNaifShellRegions,
} from './shell-regions';
export {
  naifShown as ɵnaifShown,
  naifTabbables as ɵnaifTabbables,
  naifFocusBack as ɵnaifFocusBack,
  naifWrapTab as ɵnaifWrapTab,
  naifLockScroll as ɵnaifLockScroll,
  naifUnlockScroll as ɵnaifUnlockScroll,
  naifOnScrim as ɵnaifOnScrim,
} from './focus';
export {
  naifModalOpened as ɵnaifModalOpened,
  naifModalClosed as ɵnaifModalClosed,
  naifTopModal as ɵnaifTopModal,
  naifWatchModals as ɵnaifWatchModals,
} from './modal-stack';
export { NAIF_STEP_STYLES as ɵNAIF_STEP_STYLES } from './step-face';
export { NAIF_TABLE_STYLES as ɵNAIF_TABLE_STYLES } from './table-styles';
export {
  type NaifControlSize,
  NaifControlSizeDirective,
  naifControlHeight,
  naifIconSize,
  naifControlSizeOf as ɵnaifControlSizeOf,
} from './control-size';
export { NaifControlDescription } from './control-description';
export { NAIF_PLATE_STYLES as ɵNAIF_PLATE_STYLES } from './plate-styles';
