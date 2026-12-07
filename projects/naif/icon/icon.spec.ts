import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import {
  NAIF_ICONS,
  NAIF_ICON_ALIASES,
  NAIF_ICON_GROUPS,
  NAIF_ICON_NAMES,
  NAIF_SPEC_ICONS,
  type NaifIconName,
} from './glyphs';
import {
  NAIF_NAIF_ICON_SET,
  NAIF_RAW_ICONS,
  NaifIcon,
  naifIconWeight,
  provideNaifIconDefaults,
  registerNaifIcon,
} from './icon';

function render(name: string, inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifIcon);
  fixture.componentRef.setInput('name', name);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, svg: host.querySelector('svg') as SVGSVGElement };
}

describe('NaifIcon', () => {
  afterEach(() => naifForgetWarnings());

  it('draws on the 16 grid with square ends and mitred corners', () => {
    const { svg } = render('host');
    expect(svg.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke-linecap')).toBe('butt');
    expect(svg.getAttribute('stroke-linejoin')).toBe('miter');
    expect(svg.innerHTML).toContain('rect');
  });

  it('is decorative without a label and an image with one', () => {
    const plain = render('refresh').svg;
    expect(plain.getAttribute('aria-hidden')).toBe('true');
    expect(plain.getAttribute('role')).toBeNull();
    const named = render('warning', { ariaLabel: 'Warning' }).svg;
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('Warning');
    expect(named.getAttribute('aria-hidden')).toBeNull();
  });

  it('takes the pen from the meaning of the name, and the call site can say otherwise', () => {
    expect(naifIconWeight('host')).toBe('glyph');
    expect(naifIconWeight('csv')).toBe('glyph');
    expect(naifIconWeight('chev-r')).toBe('chevron');
    expect(naifIconWeight('refresh')).toBe('ui');
    expect(render('vg').host.classList).toContain('naif-icon--glyph');
    expect(render('chev-d').host.classList).toContain('naif-icon--chevron');
    const told = render('host', { weight: 'ui' }).host.classList;
    expect(told).not.toContain('naif-icon--glyph');
  });

  it('writes a given size on itself', () => {
    const { host } = render('plus', { size: 24 });
    expect(host.style.getPropertyValue('--naif-icon-size')).toBe('24px');
    expect(render('plus').host.style.getPropertyValue('--naif-icon-size')).toBe('');
  });

  it('draws registered app icons too', () => {
    registerNaifIcon('app-only', '<path d="M3 3h10"/>');
    expect(render('app-only').svg.innerHTML).toContain('M3 3h10');
  });

  it('draws an icon registered after it was drawn (R-45)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, svg } = render('app-late');
    expect(svg.innerHTML).toBe('');
    registerNaifIcon('app-late', '<path d="M2 8h12"/>');
    fixture.detectChanges();
    expect(svg.innerHTML).toContain('M2 8h12');
    warn.mockRestore();
  });

  it('keeps a built-in drawing and says so when an app registers over its name (R-45)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const before = render('host').svg.innerHTML;
    registerNaifIcon('host', '<path d="M1 1h1"/>');
    expect(render('host').svg.innerHTML).toBe(before);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/\[naif-icon\] "host" is a built-in icon/);
    warn.mockRestore();
  });

  it('draws nothing for a name the object prototype has, and says it is unknown (R-45)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (const name of ['constructor', 'toString', '__proto__']) {
      expect(render(name).svg.innerHTML, name).toBe('');
    }
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
      /Unknown icon "constructor"/,
    );
    warn.mockRestore();
  });

  it('is built as SVG elements, never through innerHTML or a trust bypass (R-47)', () => {
    const sanitizer = TestBed.inject(DomSanitizer);
    const bypass = vi.spyOn(sanitizer, 'bypassSecurityTrustHtml');
    const { svg } = render('host');
    expect(bypass).not.toHaveBeenCalled();
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg');
    const shapes = [...svg.children];
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes.every((e) => e.namespaceURI === 'http://www.w3.org/2000/svg')).toBe(true);
    bypass.mockRestore();
  });

  it('keeps only shapes and their geometry from a registered drawing (R-47)', () => {
    registerNaifIcon(
      'app-mixed',
      '<g transform="translate(1 1)"><line x1="2" y1="2" x2="12" y2="12" onclick="alert(1)"/>' +
        '<script>alert(2)</script><polyline points="2 8 8 2 14 8" style="stroke:red"/></g>' +
        '<image href="x.png"/><foreignObject><div>x</div></foreignObject>',
    );
    const { svg } = render('app-mixed');
    expect(svg.innerHTML).not.toMatch(/script|onclick|image|foreignObject|style|alert/);
    const g = svg.querySelector('g')!;
    expect(g.getAttribute('transform')).toBe('translate(1 1)');
    expect(g.querySelector('line')?.getAttribute('x2')).toBe('12');
    expect(g.querySelector('polyline')?.getAttribute('points')).toBe('2 8 8 2 14 8');
  });

  it('draws again when its name changes, and keeps one drawing', () => {
    const { fixture, host } = render('host');
    fixture.componentRef.setInput('name', 'refresh');
    fixture.detectChanges();
    expect(host.querySelectorAll('svg')).toHaveLength(1);
    expect(host.querySelector('svg')!.innerHTML).toBe(render('refresh').svg.innerHTML);
  });

  it("has every name of the spec's reference set (§21)", () => {
    expect(NAIF_SPEC_ICONS.length).toBe(46);
    for (const name of NAIF_SPEC_ICONS) expect(NAIF_ICONS[name], name).toBeTruthy();
    expect(NAIF_ICON_NAMES.length).toBe(Object.keys(NAIF_ICONS).length);
  });

  it("draws UIStruct's names as Naif's, with Naif's pen", () => {
    expect(NAIF_ICON_ALIASES['unlink']).toBe('link-off');
    for (const [from, to] of Object.entries(NAIF_ICON_ALIASES)) {
      expect(NAIF_ICONS[to], `${from} → ${to}`).toBeTruthy();
      expect(NAIF_ICONS[from as keyof typeof NAIF_ICONS], from).toBeUndefined();
    }
    expect(render('unlink').svg.innerHTML).toBe(render('link-off').svg.innerHTML);
    expect(naifIconWeight('unlink')).toBe(naifIconWeight('link-off'));
  });

  it("takes UIStruct's strictName, which wins over name", () => {
    const { svg } = render('refresh', { strictName: 'shieldCheck' });
    expect(svg.innerHTML).toBe(render('shield-check').svg.innerHTML);
    // UIStruct's names are NaifIconName members: a typed field takes them.
    const names: NaifIconName[] = ['portGroup', 'resourcePool', 'listView', 'running', 'layers'];
    for (const name of names) expect(render(name).svg.innerHTML, name).not.toBe('');
  });

  it('draws the names a UIStruct application wrote that UIStruct never drew (K-74)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const names: NaifIconName[] = ['activity', 'move', 'play'];
    for (const name of names) expect(render(name).svg.innerHTML, name).not.toBe('');
    expect(render('play').svg.innerHTML).toBe(render('start').svg.innerHTML);
    expect(naifIconWeight('activity')).toBe('ui');
    expect(naifIconWeight('move')).toBe('ui');
    expect(naifIconWeight('play')).toBe(naifIconWeight('start'));
    const grouped = NAIF_ICON_GROUPS.flatMap((g) => g.names) as readonly string[];
    expect(grouped).toContain('activity');
    expect(grouped).toContain('move');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('draws nothing and says nothing without a name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(NaifIcon);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('svg')!.innerHTML).toBe('');
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("writes UIStruct's size names as Naif's sizes", () => {
    const px = (size: string) =>
      render('plus', { size }).host.style.getPropertyValue('--naif-icon-size');
    expect(['xs', 'sm', 'md', 'lg', 'xl'].map(px)).toEqual([
      '12px',
      '14px',
      '16px',
      '20px',
      '24px',
    ]);
  });

  it('tones the glyph by its status', () => {
    expect(render('host').host.className).not.toMatch(/naif-icon--(info|success|warning|critical)/);
    expect(render('host', { status: 'critical' }).host.classList).toContain('naif-icon--critical');
    expect(render('host', { status: 'info' }).host.classList).toContain('naif-icon--info');
  });

  it('draws a count beside the glyph, capped at countMax, and says it after the name', () => {
    const { host, svg, fixture } = render('bell', { count: 7, ariaLabel: 'Alarms' });
    const count = () => host.querySelector('.naif-icon__count')!;
    expect(count().textContent).toBe('7');
    expect(count().classList).toContain('naif-icon__count--critical');
    expect(count().getAttribute('aria-hidden')).toBe('true');
    expect(host.classList).toContain('naif-icon--counted');
    expect(svg.getAttribute('aria-label')).toBe('Alarms, 7 new');
    fixture.componentRef.setInput('count', 120);
    fixture.componentRef.setInput('countStatus', 'warning');
    fixture.componentRef.setInput('countLabel', (n: number) => `${n} open`);
    fixture.detectChanges();
    expect(count().textContent).toBe('99+');
    expect(host.querySelectorAll('.naif-icon__count')).toHaveLength(1);
    expect(count().classList).toContain('naif-icon__count--warning');
    expect(svg.getAttribute('aria-label')).toBe('Alarms, 120 open');
    fixture.componentRef.setInput('count', 0);
    fixture.detectChanges();
    expect(host.querySelector('.naif-icon__count')).toBeNull();
  });

  it('keeps a count off a decorative icon: its button names it', () => {
    const { svg } = render('bell', { count: 3 });
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('aria-label')).toBeNull();
  });

  it('marks health in the top corner and power or mode in the bottom one', () => {
    const marks = (inputs: Record<string, unknown>) =>
      [...render('host', inputs).host.querySelectorAll('.naif-icon__mark')].map((m) =>
        // Naif's own classes; UIStruct's beside them are hooks (K-69).
        [...m.classList].filter((c) => c.startsWith('naif-icon__mark--')).join(' '),
      );
    expect(marks({})).toEqual([]);
    expect(marks({ badge: 'critical' })).toEqual([
      'naif-icon__mark--top naif-icon__mark--critical',
    ]);
    expect(marks({ badge: 'off' })).toEqual(['naif-icon__mark--bottom naif-icon__mark--off']);
    expect(marks({ badge: 'warning', lifecycle: 'running' })).toEqual([
      'naif-icon__mark--top naif-icon__mark--warning',
      'naif-icon__mark--bottom naif-icon__mark--running',
    ]);
    expect(marks({ lifecycle: 'paused', mode: 'maintenance' })).toEqual([
      'naif-icon__mark--bottom naif-icon__mark--maintenance',
    ]);
    expect(marks({ badge: 'unknown', count: 2 })).toEqual([]);
  });

  it('says its mode after its name', () => {
    const { svg, fixture } = render('host', { ariaLabel: 'esx-01', mode: 'maintenance' });
    expect(svg.getAttribute('aria-label')).toBe('esx-01, in maintenance');
    fixture.componentRef.setInput('modeLabel', () => 'bakımda');
    fixture.detectChanges();
    expect(svg.getAttribute('aria-label')).toBe('esx-01, bakımda');
  });

  it('draws an app set for names Naif does not have, and keeps its own for built-ins', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifIconDefaults({
          set: {
            name: 'app',
            glyphs: { host: '<path d="M1 1h1"/>', 'set-only': '<path d="M4 4h8"/>' },
            linecap: 'round',
            linejoin: 'round',
          },
        }),
      ],
    });
    const only = render('set-only').svg;
    expect(only.innerHTML).toContain('M4 4h8');
    expect(only.getAttribute('stroke-linecap')).toBe('butt');
    expect(render('host').svg.innerHTML).not.toContain('M1 1h1');
  });

  it("takes UIStruct's Naif set and changes nothing with it", () => {
    TestBed.configureTestingModule({
      providers: [provideNaifIconDefaults(() => ({ set: () => NAIF_NAIF_ICON_SET }))],
    });
    expect(NAIF_NAIF_ICON_SET.glyphs).toBe(NAIF_ICONS);
    expect(render('host').svg.querySelectorAll('rect').length).toBeGreaterThan(0);
  });

  it('draws a raw svg through the shape reader, without its colours', () => {
    registerNaifIcon(
      'app-raw',
      '<svg viewBox="0 0 24 24"><path d="M3 3h10" fill="#f00" style="fill:red"/></svg>',
      { raw: true },
    );
    expect(NAIF_RAW_ICONS['app-raw']).toContain('<svg');
    const { svg } = render('app-raw');
    expect(svg.innerHTML).toContain('M3 3h10');
    expect(svg.innerHTML).not.toMatch(/#f00|style|<svg/);
  });

  it('refuses a registration over the UIStruct name of a built-in', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const before = render('shield-check').svg.innerHTML;
    registerNaifIcon('shieldCheck', '<path d="M1 1h1"/>');
    expect(render('shieldCheck').svg.innerHTML).toBe(before);
    warn.mockRestore();
  });

  it("groups every name UIStruct groups, in Naif's names", () => {
    expect(NAIF_ICON_GROUPS.length).toBeGreaterThan(10);
    for (const name of NAIF_ICON_GROUPS.flatMap((g) => g.names))
      expect(NAIF_ICONS[name], name).toBeTruthy();
  });
});
