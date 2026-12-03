/**
 * A name cut after each dot, dash, underscore, slash or colon: where it may
 * break onto a new line, never inside a piece ("HV-", "DC2-", "N03"). The
 * page header's heading and a stat's mono subline both break this way.
 */
export function naifBreakable(name: string): string[] {
  return name.split(/(?<=[.\-_/\\:])/).filter(Boolean);
}

/**
 * Nothing to say: null, undefined, NaN, an empty string or a date that is
 * not one. The datagrid draws it as a dash and sorts it last; the state
 * comparison counts it as not configured.
 */
export function naifIsEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === '' ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (value instanceof Date && Number.isNaN(value.getTime()))
  );
}
