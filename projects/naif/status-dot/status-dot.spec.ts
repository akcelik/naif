import { TestBed } from '@angular/core/testing';
import { provideNaifText } from '@akcelik/naif/text';
import { NaifStatusDot } from './status-dot';

function create(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifStatusDot);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

const sr = (el: HTMLElement) => el.querySelector('.naif-status-dot__sr')?.textContent?.trim();

describe('NaifStatusDot', () => {
  it('is a neutral dot by default, said in words', () => {
    const { el } = create();
    expect(el.classList).toContain('naif-status-dot');
    for (const tone of ['accent', 'success', 'warning', 'critical'])
      expect(el.classList).not.toContain(`naif-status-dot--${tone}`);
    expect(sr(el)).toBe('Neutral');
  });

  it('marks the status on the host, and only that one', () => {
    const { el } = create({ status: 'critical' });
    expect(el.classList).toContain('naif-status-dot--critical');
    expect(el.classList).not.toContain('naif-status-dot--success');
  });

  it('says each status in its own word when no label is given', () => {
    const words = {
      neutral: 'Neutral',
      accent: 'Info',
      success: 'OK',
      warning: 'Warning',
      critical: 'Critical',
      off: 'Off',
      pending: 'Pending',
      unknown: 'Unknown',
    };
    for (const [status, word] of Object.entries(words))
      expect(sr(create({ status }).el), status).toBe(word);
  });

  it('ariaLabel overrides the word; so do the aria-label attribute and UIStruct’s label', () => {
    expect(sr(create({ status: 'success', ariaLabel: 'All hosts up' }).el)).toBe('All hosts up');
    const attribute = create({ status: 'success', 'aria-label': 'Most hosts up' }).el;
    expect(sr(attribute)).toBe('Most hosts up');
    expect(attribute.hasAttribute('aria-label'), 'not left on a host with no role').toBe(false);
    expect(sr(create({ status: 'success', label: 'Some hosts up' }).el)).toBe('Some hosts up');
    expect(sr(create({ status: 'success', ariaLabel: 'Up', label: 'Down' }).el)).toBe('Up');
  });

  it('the words come from NaifText, in the app’s language', () => {
    TestBed.configureTestingModule({
      providers: [provideNaifText({ statusLabel: { warning: 'Uyarı' } })],
    });
    expect(sr(create({ status: 'warning' }).el)).toBe('Uyarı');
  });

  it('keeps the drawn mark hidden from assistive technology', () => {
    const { el } = create();
    expect(el.querySelector('.naif-status-dot__mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('marks the small size, which draws the same 6 px dot', () => {
    const { el } = create({ size: 'sm' });
    expect(el.classList).toContain('naif-status-dot--sm');
  });

  it('marks pulse on the host and leaves it off by default', () => {
    const { fixture, el } = create();
    expect(el.classList).not.toContain('naif-status-dot--pulse');
    fixture.componentRef.setInput('pulse', true);
    fixture.detectChanges();
    expect(el.classList).toContain('naif-status-dot--pulse');
  });

  it('is solid by default and a ring on request, in the status colour', () => {
    const { fixture, el } = create({ status: 'warning' });
    expect(el.classList).not.toContain('naif-status-dot--ring');
    fixture.componentRef.setInput('variant', 'ring');
    fixture.detectChanges();
    expect(el.classList).toContain('naif-status-dot--ring');
    expect(el.classList).toContain('naif-status-dot--warning');
  });

  it('draws Naif’s own states: off a ring, unknown a dashed ring', () => {
    expect(create({ status: 'off' }).el.classList).toContain('naif-status-dot--off');
    expect(create({ status: 'unknown' }).el.classList).toContain('naif-status-dot--unknown');
  });
});
