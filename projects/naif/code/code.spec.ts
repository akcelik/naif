import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNaifText } from '@akcelik/naif/text';
import { NaifCode } from './code';

const CONFIG = 'hostname: hv-dc2-n05\nruncmd:\n  - [systemctl, restart, agent]\n';

@Component({
  imports: [NaifCode],
  template: `
    <naif-code class="named" [code]="config" label="cloud-init.yaml" language="yaml" />
    <naif-code class="language" [code]="config" language="yaml" />
    <naif-code class="bare" [code]="command()" />
    <naif-code class="quiet" [code]="command()" [copyable]="false" />
    <naif-code class="numbered" [code]="config" lineNumbers [maxLines]="lines()" />
    <naif-code class="wrapped" [code]="config" lineNumbers wrap />
  `,
})
class Host {
  config = CONFIG;
  command = signal('Get-VM -ComputerName HV-DC2-N05');
  lines = signal<number | null>(12);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const code = (name: string) => el.querySelector(`naif-code.${name}`) as HTMLElement;
  return { fixture, el, code, host: fixture.componentInstance };
}

describe('NaifCode', () => {
  let writeText: ReturnType<typeof vi.fn>;
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  beforeEach(() => {
    writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete (navigator as { clipboard?: unknown }).clipboard;
  });

  it('shows the text as it is written, in a pre, left to right', () => {
    const { code } = setup();
    const text = code('named').querySelector('pre > code.naif-code__text') as HTMLElement;
    // The last line break ends the last line; it does not start an empty one.
    expect(text.textContent).toBe(CONFIG.slice(0, -1));
    expect(code('named').querySelector('.naif-code__scroll')?.getAttribute('dir')).toBe('ltr');
  });

  it('copies the text as given, last line break and all', async () => {
    const { fixture, code } = setup();
    (code('named').querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(CONFIG);
  });

  it('puts a name and a language in a band head, the copy button last', () => {
    const { code } = setup();
    const head = code('named').querySelector('.naif-code__head') as HTMLElement;
    expect(head.querySelector('.naif-code__label')?.textContent).toBe('cloud-init.yaml');
    const language = head.querySelector('.naif-code__language') as HTMLElement;
    expect(language.textContent).toBe('yaml');
    // A LABEL in capitals: "yaml" is no word of the page's language.
    expect(language.getAttribute('lang')).toBe('en');
    expect(head.lastElementChild?.tagName).toBe('NAIF-COPY');
    expect(head.querySelector('button')?.getAttribute('aria-label')).toBe('Copy cloud-init.yaml');
    expect(code('named').querySelector('.naif-code__body > naif-copy')).toBeNull();
  });

  it('a language alone is a head too', () => {
    const { code } = setup();
    const head = code('language').querySelector('.naif-code__head') as HTMLElement;
    expect(head.querySelector('.naif-code__label')).toBeNull();
    expect(head.querySelector('.naif-code__language')?.textContent).toBe('yaml');
  });

  it('with nothing to name it, no head: the copy button stands in its own column', () => {
    const { code } = setup();
    expect(code('bare').querySelector('.naif-code__head')).toBeNull();
    const copy = code('bare').querySelector('.naif-code__body > naif-copy') as HTMLElement;
    expect(copy).not.toBeNull();
    expect(copy.querySelector('button')?.getAttribute('aria-label')).toBe('Copy code');
  });

  it('copyable off leaves no button', () => {
    const { code } = setup();
    expect(code('quiet').querySelector('button')).toBeNull();
    expect(code('quiet').querySelector('naif-copy')).toBeNull();
  });

  it('is a group named by its label, its language, or "Code"', () => {
    const { code } = setup();
    const name = (n: string) => {
      const scroll = code(n).querySelector('.naif-code__scroll') as HTMLElement;
      expect(scroll.getAttribute('role')).toBe('group');
      return scroll.getAttribute('aria-label');
    };
    expect(name('named')).toBe('cloud-init.yaml');
    expect(name('language')).toBe('yaml');
    expect(name('bare')).toBe('Code');
  });

  it("numbers the lines as the pre's own drawing, not as its text", () => {
    const { code } = setup();
    const pre = code('numbered').querySelector('pre') as HTMLElement;
    expect(pre.classList).toContain('naif-code__pre--numbered');
    expect(pre.getAttribute('data-lines')).toBe('1\n2\n3');
    // Nothing but the code to select, copy or read out.
    expect(pre.textContent).toBe(CONFIG.slice(0, -1));
    expect(pre.children.length).toBe(1);
  });

  it('wrap breaks the lines, and then they are not numbered', () => {
    const { code } = setup();
    expect(code('wrapped').classList).toContain('naif-code--wrap');
    const pre = code('wrapped').querySelector('pre') as HTMLElement;
    expect(pre.classList).not.toContain('naif-code__pre--numbered');
    expect(pre.hasAttribute('data-lines')).toBe(false);
    expect(code('numbered').classList).not.toContain('naif-code--wrap');
  });

  it('maxLines gives the scroll its room, in lines', () => {
    const { fixture, code, host } = setup();
    expect(code('numbered').style.getPropertyValue('--naif-code-lines')).toBe('12');
    host.lines.set(null);
    fixture.detectChanges();
    expect(code('numbered').style.getPropertyValue('--naif-code-lines')).toBe('');
  });

  it('takes the focus only while it has more to show than its room', async () => {
    const { fixture, code } = setup();
    await fixture.whenStable();
    // jsdom lays nothing out: everything fits.
    const scroll = code('bare').querySelector('.naif-code__scroll') as HTMLElement;
    expect(scroll.hasAttribute('tabindex')).toBe(false);

    const tall = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get: () => 400,
    });
    try {
      const next = setup();
      await next.fixture.whenStable();
      next.fixture.detectChanges();
      const box = next.code('numbered').querySelector('.naif-code__scroll') as HTMLElement;
      expect(box.getAttribute('tabindex')).toBe('0');
    } finally {
      if (tall) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', tall);
    }
  });

  it("takes the app's words", () => {
    TestBed.configureTestingModule({
      providers: [provideNaifText({ code: 'Kod', copyCode: 'Kodu kopyala' })],
    });
    const { code } = setup();
    expect(code('bare').querySelector('.naif-code__scroll')?.getAttribute('aria-label')).toBe(
      'Kod',
    );
    expect(code('bare').querySelector('button')?.getAttribute('aria-label')).toBe('Kodu kopyala');
  });
});
