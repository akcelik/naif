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

describe('ChartFormat, every unit (D-4)', () => {
  const f = new ChartFormat('en');
  it('says each unit with its own unit apart', () => {
    expect(f.value(1.5 * 1024 ** 2, 'rate')).toEqual({ value: '1.50', unit: 'MB/s' });
    expect(f.value(8_734.4, 'count')).toEqual({ value: '8,734.4', unit: null });
    expect(f.value(12.34, 'duration')).toEqual({ value: '12.3', unit: 'ms' });
    expect(f.value(2_345, 'duration')).toEqual({ value: '2.35', unit: 's' });
    expect(f.said(8_734, 'count')).toBe('8,734');
    expect(f.said(12, 'duration')).toBe('12 ms');
    expect(f.limit(20, 'duration'), 'a policy limit in its unit').toBe('20 ms');
    expect(f.limit(70, 'percent')).toBe('70%');
  });
});
