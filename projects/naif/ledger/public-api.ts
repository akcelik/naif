/* Public API of @akcelik/naif/ledger (K-35). */
export {
  type NaifLedgerState,
  type NaifLedgerEntry,
  type NaifLedgerColumn,
  NAIF_LEDGER_COLUMNS,
  type NaifLedgerText,
  NAIF_LEDGER_TEXT_EN,
  NAIF_LEDGER_TEXT,
  type NaifLedgerTextOverrides,
  provideNaifLedgerText,
  naifLedgerDays,
  naifDuration,
} from './ledger-model';
export * from './ledger';
