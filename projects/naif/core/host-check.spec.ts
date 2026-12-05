import { naifCheckHostDisplay, naifCheckHostInputs } from './host-check';
import { naifForgetWarnings } from './warn';

/** UIStruct's host checks, by Naif's names: a sibling's input written here must not fail silently. */
describe('naifCheckHostInputs and naifCheckHostDisplay', () => {
  let warnings: string[];
  let spy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    naifForgetWarnings();
    warnings = [];
    spy = vi
      .spyOn(console, 'warn')
      .mockImplementation((...args: unknown[]) => void warnings.push(String(args[0])));
  });
  afterEach(() => {
    spy.mockRestore();
    naifForgetWarnings();
    document.body.replaceChildren();
  });

  const host = (tag: string, attrs: Record<string, string>) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };

  it('names the input that takes the value written', () => {
    naifCheckHostInputs(host('naif-alert', { variant: 'warning' }), 'naif-alert', {
      status: 'info, success, warning, critical',
    });
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toContain('[naif-alert]');
    expect(warnings[0]).toContain('<naif-alert> has no "variant" input');
    expect(warnings[0]).toContain('did you mean "status"?');
    expect(warnings[0]).toContain('info, success, warning, critical');
  });

  it('lists the component’s own inputs when the value matches none', () => {
    naifCheckHostInputs(host('naif-badge', { size: 'sm' }), 'naif-badge', {
      status: 'neutral, accent, success, warning, critical',
      tone: 'plate, line',
    });
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toContain('<naif-badge> has no "size" input');
    expect(warnings[0]).toContain('its inputs are: "status", "tone"');
  });

  it('says nothing for the component’s own inputs, nor for HTML’s attributes', () => {
    naifCheckHostInputs(
      host('naif-alert', { status: 'warning', title: 'Heads up', 'data-x': '1' }),
      'naif-alert',
      { status: 'info, success, warning, critical' },
    );
    expect(warnings).toEqual([]);
  });

  it('says it once a page, however often it is checked', () => {
    const el = host('naif-alert', { variant: 'warning' });
    for (let i = 0; i < 3; i++)
      naifCheckHostInputs(el, 'naif-alert', { status: 'info, success, warning, critical' });
    expect(warnings.length).toBe(1);
  });

  it('names a selector without Naif’s prefix as it is written', () => {
    naifCheckHostInputs(host('app-gauge', { size: 'sm' }), 'app-gauge', {});
    expect(warnings[0]).toContain('[naif-app-gauge] <app-gauge> has no "size" input.');
  });

  it('says nothing about the display of a host not yet in the document', () => {
    naifCheckHostDisplay(document.createElement('naif-alert'), 'naif-alert', 'block');
    expect(warnings).toEqual([]);
  });

  it('warns when the page overrides the display a connected host needs', () => {
    const el = document.createElement('div');
    el.style.display = 'flex';
    document.body.append(el);
    naifCheckHostDisplay(el, 'naif-alert', 'block');
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toContain('needs display: block');
    expect(warnings[0]).toContain('flex');
    naifCheckHostDisplay(
      document.body.appendChild(document.createElement('div')),
      'naif-alert',
      'block',
    );
    expect(warnings.length, 'the display it needs: silence').toBe(1);
  });

  it('says nothing about a host hidden on purpose', () => {
    const el = document.body.appendChild(document.createElement('div'));
    el.hidden = true;
    el.style.display = 'none';
    naifCheckHostDisplay(el, 'naif-alert', 'block');
    expect(warnings).toEqual([]);
  });
});
