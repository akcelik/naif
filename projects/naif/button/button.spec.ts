import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifButton, NaifButtonGroup, NaifButtonSize, NaifButtonVariant } from './button';

@Component({
  imports: [NaifButton, NaifButtonGroup],
  template: `
    <button
      naif-button
      [variant]="variant()"
      [size]="size()"
      [loading]="loading()"
      [disabled]="disabled()"
      [disabledReason]="reason()"
      icon="refresh"
      (click)="clicks = clicks + 1"
    >
      Rescan
    </button>
    <a naif-button href="#x" [disabled]="true">Open</a>
    <button naif-button variant="flat" icon="more" iconOnly aria-label="More actions"></button>
    <naif-button-group split>
      <button naif-button variant="primary">Add</button>
      <button
        naif-button
        variant="primary"
        icon="chev-d"
        iconOnly
        aria-label="More add options"
      ></button>
    </naif-button-group>
  `,
})
class Host {
  variant = signal<NaifButtonVariant>('neutral');
  size = signal<NaifButtonSize>('md');
  loading = signal<boolean | number>(false);
  disabled = signal(false);
  reason = signal('');
  clicks = 0;
}

@Component({
  imports: [NaifButton],
  template: `<button naif-button variant="flat" icon="more" iconOnly>More actions</button>`,
})
class Worded {}

@Component({
  imports: [NaifButton],
  // The misuse under test: a button with no name.
  template: `<!-- eslint-disable-next-line @angular-eslint/template/elements-content -->
    <button naif-button variant="flat" icon="more" iconOnly></button>`,
})
class Nameless {}

/** Named by the icon inside it, as UIStruct pages write it (K-69). */
@Component({
  imports: [NaifButton, NaifIcon],
  template: `<button naif-button variant="flat" iconOnly>
    <naif-icon name="sync" ariaLabel="Configuration drift" />
  </button>`,
})
class IconNamed {}

@Component({
  imports: [NaifButton],
  template: `<p>See <button naif-button variant="link">all hosts</button> for the rest.</p>`,
})
class Linked {}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const button = el.querySelector('button') as HTMLButtonElement;
  return { fixture, host: fixture.componentInstance, el, button };
}

@Component({
  imports: [NaifButton],
  template: `<a naif-button href="/vms/new" disabled disabledReason="Requires Compute Operator role"
    >New VM</a
  >`,
})
class DisabledLink {}

describe('NaifButton', () => {
  it('is a native button of type button, neutral and medium by default', () => {
    const { button } = setup();
    expect(button.classList).toContain('naif-button');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).not.toMatch(/--primary|--critical|--flat|--link|--sm|--lg|--mini/);
    expect(button.querySelector('naif-icon')).toBeTruthy();
  });

  it('marks variant and size with classes, UIStruct’s words', () => {
    const { fixture, host, button } = setup();
    const cases: [NaifButtonVariant, string][] = [
      ['primary', 'naif-button--primary'],
      ['critical', 'naif-button--critical'],
      ['flat', 'naif-button--flat'],
      ['link', 'naif-button--link'],
    ];
    for (const [variant, cls] of cases) {
      host.variant.set(variant);
      fixture.detectChanges();
      expect(button.classList, variant).toContain(cls);
    }
    for (const [size, cls] of [
      ['sm', 'naif-button--sm'],
      ['lg', 'naif-button--lg'],
      ['mini', 'naif-button--mini'],
    ] as const) {
      host.size.set(size);
      fixture.detectChanges();
      expect(button.classList, size).toContain(cls);
    }
  });

  it('draws outline as neutral: a button is felt, never drawn (K-7)', () => {
    const { fixture, host, button } = setup();
    const neutral = button.className;
    host.variant.set('outline');
    fixture.detectChanges();
    expect(button.className).toBe(neutral);
  });

  it('accepts solid, and adds no fill: every plate is solid already', () => {
    const fixture = TestBed.createComponent(NaifButton);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const before = el.className;
    fixture.componentRef.setInput('solid', true);
    fixture.detectChanges();
    expect(el.className).toBe(before);
  });

  it('link is an action inside running text: still a button, never a flat one', () => {
    const fixture = TestBed.createComponent(Linked);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('.naif-button--link')!;
    expect(link.tagName).toBe('BUTTON');
    expect(link.getAttribute('type')).toBe('button');
    expect(link.classList).not.toContain('naif-button--flat');
  });

  it("block takes the holder's whole width, and only when asked", () => {
    const fixture = TestBed.createComponent(NaifButton);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).not.toContain('naif-button--block');
    fixture.componentRef.setInput('block', true);
    fixture.detectChanges();
    expect(el.classList).toContain('naif-button--block');
  });

  it('with no reason, disabled is the native attribute', () => {
    const { fixture, host, button } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBeNull();
    expect(button.classList).toContain('naif-button--off');
  });

  it('with a reason it keeps its tab stop, says no through aria-disabled and swallows the click', () => {
    const { fixture, host, button } = setup();
    host.disabled.set(true);
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('title'), 'the Naif tooltip, not the native title').toBe(false);
    button.focus();
    expect(document.activeElement).toBe(button);
    button.click();
    expect(host.clicks).toBe(0);

    host.disabled.set(false);
    fixture.detectChanges();
    button.click();
    expect(host.clicks, 'enabled again, it acts').toBe(1);
  });

  it('a reason without disabled says nothing and stops nothing, as UIStruct’s', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, button } = setup();
      host.reason.set('Requires Compute Operator role');
      fixture.detectChanges();
      expect(button.disabled).toBe(false);
      expect(button.hasAttribute('aria-disabled')).toBe(false);
      expect(button.classList).not.toContain('naif-button--off');
      button.dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(TestBed.inject(NaifTooltips).isShown).toBe(false);
      button.click();
      expect(host.clicks).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says the reason in the Naif tooltip, linked with aria-describedby', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, button } = setup();
      host.disabled.set(true);
      host.reason.set('Requires Compute Operator role');
      fixture.detectChanges();
      const tips = TestBed.inject(NaifTooltips);
      button.dispatchEvent(new MouseEvent('pointerenter'));
      const tip = tips.element!;
      expect(button.getAttribute('aria-describedby')).toBe(tip.id);
      vi.advanceTimersByTime(400);
      expect(tip.hidden, 'shown after the delay').toBe(false);
      expect(tip.getAttribute('role')).toBe('tooltip');
      expect(tip.textContent).toBe('Requires Compute Operator role');
      button.dispatchEvent(new MouseEvent('pointerleave'));
      expect(tip.hidden).toBe(true);
      expect(button.hasAttribute('aria-describedby')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('accepts where the reason is wished to appear', () => {
    const fixture = TestBed.createComponent(NaifButton);
    fixture.componentRef.setInput('disabledReasonPosition', 'bottom');
    fixture.detectChanges();
    expect(fixture.componentInstance.disabledReasonPosition()).toBe('bottom');
  });

  it('refuses a (click) written in the page’s template, and the parent’s', () => {
    @Component({
      imports: [NaifButton],
      template: `
        <!-- The parent only listens, to show the refused click never reaches it. -->
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
        <div (click)="outer = outer + 1">
          <button
            naif-button
            [disabled]="off()"
            disabledReason="Why not"
            (click)="inner = inner + 1"
          >
            Go
          </button>
        </div>
      `,
    })
    class TemplateHost {
      off = signal(true);
      inner = 0;
      outer = 0;
    }
    const fixture = TestBed.createComponent(TemplateHost);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const btn = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    btn.click();
    const keyActivation = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 });
    btn.dispatchEvent(keyActivation);
    expect(keyActivation.defaultPrevented).toBe(true);
    expect({ inner: host.inner, outer: host.outer }).toEqual({ inner: 0, outer: 0 });
    host.off.set(false);
    fixture.detectChanges();
    btn.click();
    expect({ inner: host.inner, outer: host.outer }).toEqual({ inner: 1, outer: 1 });
  });

  it('a button with no reason shows no tooltip', () => {
    vi.useFakeTimers();
    try {
      const { button } = setup();
      button.dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(TestBed.inject(NaifTooltips).isShown).toBe(false);
      expect(button.hasAttribute('aria-describedby')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('loading sets aria-busy, fills the plate as a glass and ignores clicks (K-84)', () => {
    const { fixture, host, button } = setup();
    host.loading.set(true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.naif-button__loading--indeterminate')).toBeTruthy();
    button.click();
    expect(host.clicks).toBe(0);

    host.loading.set(64);
    fixture.detectChanges();
    const water = button.querySelector('.naif-button__loading') as HTMLElement;
    expect(water.classList).not.toContain('naif-button__loading--indeterminate');
    expect(water.style.height, 'the level stands at its share').toBe('64%');
    expect(water.style.width, 'from side to side').toBe('');
    const drawn = getComputedStyle(water);
    expect(drawn.bottom, 'it rises from the foot').toBe('0px');
    expect(drawn.boxShadow, 'its surface').toContain('inset 0 2px 0');

    host.loading.set(false);
    fixture.detectChanges();
    expect(button.getAttribute('aria-busy')).toBeNull();
    button.click();
    expect(host.clicks).toBe(1);
  });

  it('a disabled link has no disabled attribute to use, so it says aria-disabled', () => {
    const { el } = setup();
    const link = el.querySelector('a') as HTMLAnchorElement;
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.hasAttribute('type')).toBe(false);
  });

  it('an icon-only button is square and draws no label', () => {
    const { el } = setup();
    const flat = el.querySelectorAll('button')[1];
    expect(flat.classList).toContain('naif-button--icon');
    expect(flat.querySelector('.naif-button__label')?.classList).toContain(
      'naif-button__label--hidden',
    );
    expect(flat.getAttribute('aria-label')).toBe('More actions');
  });

  it('an icon-only button keeps its words as its name, for the ear only', () => {
    const fixture = TestBed.createComponent(Worded);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    const label = button.querySelector('.naif-button__label')!;
    expect(label.textContent?.trim(), 'the name is its words').toBe('More actions');
    expect(label.classList).toContain('naif-button__label--hidden');
  });

  it('draws the icon written in it where it is given no icon of its own, as UIStruct’s (K-70)', () => {
    const fixture = TestBed.createComponent(IconNamed);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.classList, 'square').toContain('naif-button--icon');
    const label = button.querySelector('.naif-button__label')!;
    expect(label.querySelector('naif-icon'), 'the icon is in it').not.toBeNull();
    expect(label.classList, 'and seen').not.toContain('naif-button__label--hidden');
  });

  it('says so in development when an icon-only button has no name at all', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Nameless);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(
      /\[naif-button\].*icon-only.*no name/,
    );
    warn.mockRestore();
  });

  it('takes the name of a named icon inside it, and says nothing (K-69)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(IconNamed);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(warn.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/\[naif-button\]/);
    warn.mockRestore();
  });

  it('a link that cannot act does not open in a new tab on a middle click (§6)', () => {
    const fixture = TestBed.createComponent(DisabledLink);
    fixture.detectChanges();
    const a = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    const middle = new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true });
    a.dispatchEvent(middle);
    expect(middle.defaultPrevented).toBe(true);
  });

  it('a split group is a group, with the split class', () => {
    const { el } = setup();
    const group = el.querySelector('naif-button-group') as HTMLElement;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.classList).toContain('naif-button-group--split');
  });
});
