import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  NaifBytesPipe,
  NaifCapacityPipe,
  NaifDurationPipe,
  NaifRatePipe,
  NaifSiPipe,
  naifFormatBytes,
  naifFormatDuration,
  naifFormatRate,
  naifFormatSi,
  naifRate,
  naifSaid,
  naifSi,
} from './format';

@Component({
  imports: [NaifBytesPipe, NaifCapacityPipe, NaifDurationPipe, NaifRatePipe, NaifSiPipe],
  template: `
    <span class="capacity">{{ 157840048128 | naifCapacity }}</span>
    <span class="rate">{{ 2400000000 | naifRate }}</span>
    <span class="duration">{{ 134000 | naifDuration }}</span>
    <span class="si">{{ 12400 | naifSi: 'IOPS' }}</span>
    <span class="none">{{ null | naifRate }}</span>
    <span class="bytes">{{ 157840048128 | naifBytes }}</span>
    <span class="bytes-decimal">{{ 157840048128 | naifBytes: false : 1 }}</span>
    <span class="ui-args">{{ 2400000000 | naifRate: 2 }} {{ 12400 | naifSi: 'IOPS' : 2 }}</span>
    <span class="one-unit">{{ 134000 | naifDuration: 1 }}</span>
  `,
})
class Host {}

describe('naifRate', () => {
  it('counts bits per second in steps of 1000, three figures', () => {
    expect(naifRate(0)).toEqual({ value: '0', unit: 'bit/s' });
    expect(naifRate(940_000_000)).toEqual({ value: '940', unit: 'Mbit/s' });
    expect(naifRate(2_400_000_000)).toEqual({ value: '2.40', unit: 'Gbit/s' });
    expect(naifRate(41_000)).toEqual({ value: '41.0', unit: 'kbit/s' });
    expect(naifRate(-2_400_000_000)).toEqual({ value: '-2.40', unit: 'Gbit/s' });
  });

  it('says a value that rounds to 1000 as the next unit', () => {
    expect(naifRate(999_960_000)).toEqual({ value: '1.00', unit: 'Gbit/s' });
  });

  it('writes the number in the reader’s locale', () => {
    expect(naifRate(2_400_000_000, 'de-DE').value).toBe('2,40');
  });

  it('gives nothing for what is not a number', () => {
    expect(naifRate(Number.NaN)).toEqual({ value: '', unit: null });
  });
});

describe('naifSi', () => {
  it('puts the prefix in the unit’s span, with the unit after it', () => {
    expect(naifSi(940)).toEqual({ value: '940', unit: null });
    expect(naifSi(12_400)).toEqual({ value: '12.4', unit: 'k' });
    expect(naifSi(3_200_000, undefined, 'IOPS')).toEqual({ value: '3.20', unit: 'M IOPS' });
    expect(naifSi(940, undefined, 'IOPS')).toEqual({ value: '940', unit: 'IOPS' });
  });
});

describe('naifSaid', () => {
  it('joins the parts into words, a dash for nothing', () => {
    expect(naifSaid({ value: '147', unit: 'GB' })).toBe('147 GB');
    expect(
      naifSaid([
        { value: '2', unit: 'm' },
        { value: '14', unit: 's' },
      ]),
    ).toBe('2 m 14 s');
    expect(naifSaid({ value: '', unit: null })).toBe('—');
    expect(naifSaid([])).toBe('—');
  });
});

describe('format pipes', () => {
  it('write capacity, rate, duration and SI as words', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const text = (c: string) => el.querySelector(`.${c}`)?.textContent;
    expect(text('capacity')).toBe('147 GB');
    expect(text('rate')).toBe('2.40 Gbit/s');
    expect(text('duration')).toBe('2 m 14 s');
    expect(text('si')).toBe('12.4 k IOPS');
    expect(text('none')).toBe('—');
  });
});

describe("UIStruct's format functions and naifBytes", () => {
  it('say bytes, rates, durations and SI counts as words, the Naif way', () => {
    expect(naifFormatBytes(157_840_048_128)).toBe('147 GB');
    expect(naifFormatBytes(157_840_048_128, { binary: false })).toBe('158 GB');
    expect(naifFormatBytes(1500, { binary: false })).toBe('1.50 kB');
    expect(naifFormatBytes(Number.NaN)).toBe('—');
    expect(naifFormatRate(2_400_000_000)).toBe('2.40 Gbit/s');
    expect(naifFormatDuration(134_000)).toBe('2 m 14 s');
    expect(naifFormatDuration(134_000, { maxUnits: 1 })).toBe('2 m');
    expect(naifFormatSi(12_400, { unit: 'IOPS' })).toBe('12.4 k IOPS');
    expect(naifFormatSi(12_400, { locale: 'de' })).toBe('12,4 k');
  });

  it('naifBytes is the capacity pipe under UIStruct’s name, with its arguments', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const text = (c: string) => el.querySelector(`.${c}`)?.textContent;
    expect(text('bytes')).toBe('147 GB');
    expect(text('bytes-decimal')).toBe('158 GB');
    expect(text('ui-args')).toBe('2.40 Gbit/s 12.4 k IOPS');
    expect(text('one-unit')).toBe('2 m');
  });

  it('a pipe made with new, outside an injector, still writes (as UIStruct’s may be)', () => {
    expect(new NaifBytesPipe().transform(1024 ** 3, true)).toBe('1.00 GB');
    expect(new NaifCapacityPipe().transform(157_840_048_128)).toBe('147 GB');
    expect(new NaifRatePipe().transform(2_400_000_000)).toBe('2.40 Gbit/s');
    expect(new NaifDurationPipe().transform(134_000)).toBe('2 m 14 s');
    expect(new NaifSiPipe().transform(12_400, 'IOPS')).toBe('12.4 k IOPS');
  });
});
