import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifButton, NaifButtonGroup } from './button';

@Component({
  imports: [NaifButton, NaifButtonGroup],
  template: `
    <button
      naif-button
      [variant]="variant()"
      [size]="size()"
      [busy]="busy()"
      [disabled]="disabled()"
      [disabledReason]="reason()"
      icon="refresh"
      (click)="clicks = clicks + 1"
    >
      Rescan
    </button>
    <a naif-button href="#x" [disabled]="true">Open</a>
    <button naif-button variant="ghost" icon="more" iconOnly aria-label="More actions"></button>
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
  variant = signal<'primary' | 'secondary' | 'quiet' | 'danger' | 'ghost'>('secondary');
  size = signal<'s' | 'm' | 'l'>('m');
  busy = signal<boolean | number>(false);
  disabled = signal(false);
  reason = signal('');
  clicks = 0;
}

@Component({
  imports: [NaifButton],
  template: `<button naif-button variant="ghost" icon="more" iconOnly>More actions</button>`,
})
class Worded {}

@Component({
  imports: [NaifButton],
  // The misuse under test: a button with no name.
  template: `<!-- eslint-disable-next-line @angular-eslint/template/elements-content -->
    <button naif-button variant="ghost" icon="more" iconOnly></button>`,
})
class Nameless {}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const button = el.querySelector('button') as HTMLButtonElement;
  return { fixture, host: fixture.componentInstance, el, button };
}

@Component({
  imports: [NaifButton],
  template: `<a naif-button href="/vms/new" disabledReason="Requires Compute Operator role"
    >New VM</a
  >`,
})
class DisabledLink {}

describe('NaifButton', () => {
  it('is a native button of type button, secondary and medium by default', () => {
    const { button } = setup();
    expect(button.classList).toContain('naif-button');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).not.toMatch(/--primary|--danger|--quiet|--s\b|--l\b/);
    expect(button.querySelector('naif-icon')).toBeTruthy();
  });

  it('marks variant and size with classes', () => {
    const { fixture, host, button } = setup();
    host.variant.set('danger');
    host.size.set('l');
    fixture.detectChanges();
    expect(button.classList).toContain('naif-button--danger');
    expect(button.classList).toContain('naif-button--l');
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

  it('plain disabled is the native attribute', () => {
    const { fixture, host, button } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBeNull();
    expect(button.classList).toContain('naif-button--off');
  });

  it('a reason keeps the button focusable, says why and swallows the click', () => {
    const { fixture, host, button } = setup();
    host.disabled.set(true);
    host.reason.set('Requires Compute Operator role');
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('title'), 'the Naif tooltip, not the native title').toBe(false);
    button.click();
    expect(host.clicks).toBe(0);
  });

  it('says the reason in the Naif tooltip, linked with aria-describedby', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, button } = setup();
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

  it('busy sets aria-busy, draws the line and ignores clicks', () => {
    const { fixture, host, button } = setup();
    host.busy.set(true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.naif-button__busy--indeterminate')).toBeTruthy();
    button.click();
    expect(host.clicks).toBe(0);

    host.busy.set(64);
    fixture.detectChanges();
    const line = button.querySelector('.naif-button__busy') as HTMLElement;
    expect(line.classList).not.toContain('naif-button__busy--indeterminate');
    expect(line.style.width).toBe('64%');

    host.busy.set(false);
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
    const ghost = el.querySelectorAll('button')[1];
    expect(ghost.classList).toContain('naif-button--icon');
    expect(ghost.querySelector('.naif-button__label')?.classList).toContain(
      'naif-button__label--hidden',
    );
    expect(ghost.getAttribute('aria-label')).toBe('More actions');
  });

  it('an icon-only button keeps its words as its name, for the ear only', () => {
    const fixture = TestBed.createComponent(Worded);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    const label = button.querySelector('.naif-button__label')!;
    expect(label.textContent?.trim(), 'the name is its words').toBe('More actions');
    expect(label.classList).toContain('naif-button__label--hidden');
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
