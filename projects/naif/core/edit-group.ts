import { Signal } from '@angular/core';

/** A row that edits in place, as its group sees it: it has a name. */
export interface NaifEditingRow {
  label(): string;
}

/**
 * Who keeps one row of a group editing at a time: a description list, or
 * a property sheet. A row asks it which row is open; while another one is,
 * the row's pencil waits and says why.
 */
export abstract class NaifEditGroup {
  /** The row being edited, if one is. */
  abstract readonly editingRow: Signal<NaifEditingRow | null>;
}
