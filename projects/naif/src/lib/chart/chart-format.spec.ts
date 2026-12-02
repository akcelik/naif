import { ChartFormat } from './chart-format';

describe('ChartFormat', () => {
  const format = new ChartFormat('en-US');

  it('knows when a window holds more than one day, in the user’s time zone', () => {
    // Local moments: the runner's own zone, as the charts read them.
    const morning = new Date(2026, 11, 1, 8, 0).getTime();
    const evening = new Date(2026, 11, 1, 22, 30).getTime();
    const next = new Date(2026, 11, 2, 0, 10).getTime();
    expect(format.spansDays(morning, evening), 'one day').toBe(false);
    expect(format.spansDays(evening, next), 'past midnight').toBe(true);
    expect(format.spansDays(next - 24 * 3_600_000, next), 'a 24 h window').toBe(true);
  });

  it('writes a moment with its day when asked: "Dec 1, 16:40"', () => {
    const t = new Date(2026, 11, 1, 16, 40).getTime();
    expect(format.moment(t, false)).toBe('16:40');
    expect(format.moment(t, true)).toBe('Dec 1, 16:40');
  });
});
