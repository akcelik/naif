import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifStatus } from '@akcelik/naif/core';
import { provideNaifText } from '@akcelik/naif/text';
import { NaifLogin, NaifLoginLayout } from './login';

@Component({
  imports: [NaifLogin],
  template: `
    <naif-login
      [layout]="layout()"
      brandIcon="host"
      brandName="Console"
      tagline="Datacenter operations"
      [bandTone]="tone()"
      [mainWidth]="mainWidth()"
    >
      <div naifLoginBand>Production · appliance-01</div>
      <span naifLoginBrandMeta class="meta">Appliance</span>
      <svg naifLoginArt class="art" viewBox="0 0 10 10"></svg>
      <div naifLoginAside class="about"><h2>One console for the estate.</h2></div>
      <span naifLoginStatus class="status">All services answering</span>
      <form naifLoginMain class="form"><input aria-label="Username" /></form>
    </naif-login>
  `,
})
class Full {
  layout = signal<NaifLoginLayout>('full');
  tone = signal<NaifStatus>('neutral');
  mainWidth = signal<number | null>(null);
}

@Component({
  imports: [NaifLogin],
  template: `<naif-login><form class="form"></form></naif-login>`,
})
class Bare {}

function setup<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement | null;
  return { fixture, el, q, host: fixture.componentInstance };
}

describe('NaifLogin', () => {
  it("the product's side is the page's header: the glyph, the name, what stands beside it", () => {
    const { q } = setup(Full);
    const side = q('.naif-login__side') as HTMLElement;
    expect(side.tagName).toBe('HEADER');
    const brand = side.querySelector('.naif-login__brand') as HTMLElement;
    expect(brand.querySelector('naif-glyph')?.getAttribute('aria-hidden')).toBe('true');
    expect(brand.querySelector('.naif-login__product')?.textContent).toBe('Console');
    expect(brand.querySelector('.meta')?.textContent).toBe('Appliance');
    expect(side.querySelector('.naif-login__about .about h2')).not.toBeNull();
    expect(side.querySelector('.naif-login__tagline')?.textContent).toBe('Datacenter operations');
    expect(side.querySelector('.naif-login__status .status')).not.toBeNull();
  });

  it('the form stands in its own column, as wide as asked in full', () => {
    const { fixture, q, host } = setup(Full);
    expect(q('.naif-login__main .naif-login__form > form.form')).not.toBeNull();
    expect(q('.naif-login__side form')).toBeNull();
    expect(q('.naif-login__frame')!.style.getPropertyValue('--naif-login-main')).toBe('');
    host.mainWidth.set(520);
    fixture.detectChanges();
    expect(q('.naif-login__frame')!.style.getPropertyValue('--naif-login-main')).toBe('520px');
  });

  it('split frames the two sides, as wide as maxWidth', () => {
    const { fixture, el, q, host } = setup(Full);
    host.layout.set('split');
    fixture.detectChanges();
    expect(el.querySelector('naif-login')!.classList).toContain('naif-login--split');
    expect(q('.naif-login__frame')!.style.maxWidth).toBe('880px');
  });

  it('fills at least the window in every layout, whatever its container’s height (UIStruct)', () => {
    setup(Full);
    const css = [...document.querySelectorAll('style')]
      .map((s) => s.textContent ?? '')
      .find((t) => t.includes('.naif-login__frame'))!
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ');
    const host = /(?:^| )\.naif-login \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(host, 'the window, and the dynamic viewport where there is one').toContain(
      'min-height: 100vh; min-height: 100dvh;',
    );
    expect(host).not.toContain('min-height: 100%');
  });

  it('the frame keeps the second row with no band, so it fills the window still (K-77)', () => {
    setup(Full);
    const css = [...document.querySelectorAll('style')]
      .map((s) => s.textContent ?? '')
      .find((t) => t.includes('.naif-login__frame'))!
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ');
    expect(css).toContain(
      '.naif-login { container: naif-login / inline-size; display: grid; grid-template-rows: auto minmax(0, 1fr);',
    );
    expect(css).toContain('.naif-login > .naif-login__band { grid-row: 1; }');
    expect(css, 'the band hidden or not drawn').toContain(
      '.naif-login > .naif-login__inner, .naif-login > .naif-login__frame { grid-row: 2; }',
    );
  });

  it('center, the default, is one column for what is written inside', () => {
    const { q, el } = setup(Bare);
    expect(el.querySelector('naif-login')!.classList).toContain('naif-login--center');
    expect(q('.naif-login__inner > form.form')).not.toBeNull();
    expect(q('.naif-login__side')).toBeNull();
    expect(q('.naif-login__inner')!.style.maxWidth).toBe('880px');
  });

  it('the band runs across the top, named for a screen reader', () => {
    const { el, q } = setup(Full);
    const band = q('.naif-login__band') as HTMLElement;
    expect(band.tagName).toBe('SECTION');
    expect(band.getAttribute('aria-label')).toBe('Environment');
    expect(band.textContent?.trim()).toBe('Production · appliance-01');
    expect(el.querySelector('naif-login')!.firstElementChild).toBe(band);
  });

  it('critical lays the band on the danger plate; another status is a dot', () => {
    const { fixture, q, host } = setup(Full);
    expect(q('.naif-login__band')?.classList).not.toContain('naif-login__band--critical');
    expect(q('.naif-login__band naif-status-dot')).toBeNull();
    host.tone.set('critical');
    fixture.detectChanges();
    expect(q('.naif-login__band')?.classList).toContain('naif-login__band--critical');
    host.tone.set('warning');
    fixture.detectChanges();
    expect(q('.naif-login__band')?.classList).not.toContain('naif-login__band--critical');
    expect(q('.naif-login__band naif-status-dot')?.classList).toContain('naif-status-dot--warning');
  });

  it('bandStatus wins over bandTone', () => {
    const fixture = TestBed.createComponent(NaifLogin);
    fixture.componentRef.setInput('bandTone', 'warning');
    fixture.componentRef.setInput('bandStatus', 'critical');
    fixture.detectChanges();
    const band = (fixture.nativeElement as HTMLElement).querySelector('.naif-login__band')!;
    expect(band.classList).toContain('naif-login__band--critical');
  });

  it('the picture is decorative', () => {
    const { q } = setup(Full);
    const art = q('.naif-login__art') as HTMLElement;
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(art.querySelector('svg.art')).not.toBeNull();
  });

  it("the band's name comes from the app's words", () => {
    TestBed.configureTestingModule({ providers: [provideNaifText({ environment: 'Ortam' })] });
    const { q } = setup(Full);
    expect(q('.naif-login__band')?.getAttribute('aria-label')).toBe('Ortam');
  });
});
