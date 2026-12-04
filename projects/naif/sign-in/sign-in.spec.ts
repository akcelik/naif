import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNaifText } from '@akcelik/naif/text';
import {
  NaifSignIn,
  NaifSignInAbout,
  NaifSignInArt,
  NaifSignInBand,
  NaifSignInMeta,
  NaifSignInTone,
} from './sign-in';

@Component({
  imports: [NaifSignIn, NaifSignInBand, NaifSignInMeta, NaifSignInArt, NaifSignInAbout],
  template: `
    <naif-sign-in product="Console" glyph="host" [tone]="tone()">
      <div naifSignInBand>Production · appliance-01</div>
      <span naifSignInMeta class="meta">Appliance</span>
      <svg naifSignInArt class="art" viewBox="0 0 10 10"></svg>
      <div naifSignInAbout class="about"><h2>One console for the estate.</h2></div>
      <form class="form"><input aria-label="Username" /></form>
    </naif-sign-in>
  `,
})
class Full {
  tone = signal<NaifSignInTone>('neutral');
}

@Component({
  imports: [NaifSignIn],
  template: `<naif-sign-in product="Console"><form class="form"></form></naif-sign-in>`,
})
class Bare {}

function setup<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const q = (s: string) => el.querySelector(s) as HTMLElement | null;
  return { fixture, el, q, host: fixture.componentInstance };
}

describe('NaifSignIn', () => {
  it("the product's side is the page's header: the glyph, the name, what stands beside it", () => {
    const { q } = setup(Full);
    const side = q('.naif-sign-in__side') as HTMLElement;
    expect(side.tagName).toBe('HEADER');
    const brand = side.querySelector('.naif-sign-in__brand') as HTMLElement;
    expect(brand.querySelector('naif-glyph')?.getAttribute('aria-hidden')).toBe('true');
    expect(brand.querySelector('.naif-sign-in__product')?.textContent).toBe('Console');
    expect(brand.querySelector('.meta')?.textContent).toBe('Appliance');
    expect(side.querySelector('.naif-sign-in__about .about h2')).not.toBeNull();
  });

  it('the form stands in its own column', () => {
    const { q } = setup(Full);
    expect(q('.naif-sign-in__main .naif-sign-in__form > form.form')).not.toBeNull();
    expect(q('.naif-sign-in__side form')).toBeNull();
  });

  it('the band runs across the top, named for a screen reader', () => {
    const { q } = setup(Full);
    const band = q('.naif-sign-in__band') as HTMLElement;
    expect(band.tagName).toBe('SECTION');
    expect(band.getAttribute('aria-label')).toBe('Environment');
    expect(band.textContent?.trim()).toBe('Production · appliance-01');
    const frame = q('.naif-sign-in__frame') as HTMLElement;
    expect(frame.firstElementChild).toBe(band);
  });

  it('critical lays the band on the danger plate', () => {
    const { fixture, q, host } = setup(Full);
    expect(q('.naif-sign-in__band')?.classList).not.toContain('naif-sign-in__band--critical');
    host.tone.set('critical');
    fixture.detectChanges();
    expect(q('.naif-sign-in__band')?.classList).toContain('naif-sign-in__band--critical');
  });

  it('the picture is decorative', () => {
    const { q } = setup(Full);
    const art = q('.naif-sign-in__art') as HTMLElement;
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(art.querySelector('svg.art')).not.toBeNull();
  });

  it('without a band or a picture, neither is drawn', () => {
    const { q } = setup(Bare);
    expect(q('.naif-sign-in__band')).toBeNull();
    expect(q('.naif-sign-in__art')).toBeNull();
    expect(q('.naif-sign-in__product')?.textContent).toBe('Console');
    expect(q('.naif-sign-in__main form.form')).not.toBeNull();
  });

  it("the band's name comes from the app's words", () => {
    TestBed.configureTestingModule({ providers: [provideNaifText({ environment: 'Ortam' })] });
    const { q } = setup(Full);
    expect(q('.naif-sign-in__band')?.getAttribute('aria-label')).toBe('Ortam');
  });
});
