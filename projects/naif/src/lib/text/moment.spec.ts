import { naifMoment } from './moment';

describe('naifMoment', () => {
  // 3 December 2026, 14:00 in the test's own time zone.
  const now = new Date(2026, 11, 3, 14, 0).getTime();

  it('says the time alone for today, the instant in UTC beside it', () => {
    const m = naifMoment(new Date(2026, 11, 3, 11, 46), 'en-GB', now)!;
    expect(m.local).toBe('11:46');
    expect(m.iso).toBe(new Date(2026, 11, 3, 11, 46).toISOString().replace(/\.000Z$/, 'Z'));
  });

  it('says the day with the time when it is not today: three days old is not this morning (R-40)', () => {
    const m = naifMoment(new Date(2026, 10, 30, 1, 23), 'en-GB', now)!;
    expect(m.local).toContain('30');
    expect(m.local).toContain('Nov');
    expect(m.local).toContain('01:23');
  });

  it('and the year when it is not this year', () => {
    expect(naifMoment(new Date(2025, 11, 31, 23, 5), 'en-GB', now)!.local).toContain('2025');
  });

  it('nothing for nothing, or for what is not a time', () => {
    expect(naifMoment(null, 'en', now)).toBeNull();
    expect(naifMoment('', 'en', now)).toBeNull();
    expect(naifMoment('not a time', 'en', now)).toBeNull();
  });
});
