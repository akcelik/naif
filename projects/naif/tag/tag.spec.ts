import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifTag, NaifTagAdd, NaifTagLeading } from './tag';

@Component({
  imports: [NaifTag, NaifTagAdd, NaifTagLeading],
  template: `
    <naif-tag class="plain">owner:ops</naif-tag>
    <naif-tag class="removable" removable (removed)="removed = removed + 1">{{ words() }}</naif-tag>
    <naif-tag class="labelled" removable label="environment production">env:prod</naif-tag>
    <naif-tag class="named" removable removeLabel="Remove filter env: prod">env:prod</naif-tag>
    <button naif-tag-add class="add" (click)="adds = adds + 1">Add</button>
    <button
      naif-tag-add
      class="add-off"
      [disabled]="off()"
      [disabledReason]="reason()"
      (click)="adds = adds + 1"
    >
      Add label
    </button>
    <button naif-tag-add class="add-reason" [disabledReason]="reason()" (click)="adds = adds + 1">
      Add
    </button>
    <naif-tag class="leading" [status]="status()"
      ><span naifTagLeading class="dot"></span>APP02</naif-tag
    >
    <naif-tag
      class="active"
      interactive
      activateLabel="Open APP02"
      removable
      [disabled]="tagOff()"
      (activated)="activations = activations + 1"
      >APP02</naif-tag
    >
    <naif-tag class="link" [href]="'/vms/app02'" target="_blank">APP02</naif-tag>
    <naif-tag class="pill" shape="pill" mono>vlan:120</naif-tag>
  `,
})
class Host {
  words = signal('env:prod');
  reason = signal('Requires Tag Editor role');
  off = signal(true);
  status = signal<'neutral' | 'accent' | 'success' | 'warning' | 'critical'>('neutral');
  tagOff = signal(false);
  activations = 0;
  removed = 0;
  adds = 0;
}

/** Focus as the keyboard gives it: jsdom's :focus-visible reads the last key. */
const tabTo = (el: HTMLElement) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const q = <T extends Element>(selector: string) => el.querySelector(selector) as T;
  return { fixture, host: fixture.componentInstance, q };
}

describe('NaifTag', () => {
  it('is a plate with the words and no remove button by default', () => {
    const { q } = setup();
    const tag = q<HTMLElement>('naif-tag.plain');
    expect(tag.classList, 'the host carries the class').toContain('naif-tag');
    expect(tag.textContent?.trim()).toBe('owner:ops');
    expect(tag.querySelector('button'), 'no remove button unless asked').toBeNull();
    expect(tag.classList).not.toContain('naif-tag--removable');
  });

  it('a removable tag has a native remove button named after its words', () => {
    const { q } = setup();
    const tag = q<HTMLElement>('naif-tag.removable');
    const button = tag.querySelector('button') as HTMLButtonElement;
    expect(tag.classList).toContain('naif-tag--removable');
    expect(button, 'a native button').toBeInstanceOf(HTMLButtonElement);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Remove env:prod');
    expect(button.querySelector('naif-icon'), 'the close icon').toBeTruthy();
  });

  it('the remove button emits removed', () => {
    const { q, host } = setup();
    q<HTMLButtonElement>('naif-tag.removable button').click();
    expect(host.removed, 'one click, one removed').toBe(1);
  });

  it('the remove button follows the words when they change', () => {
    const { fixture, host, q } = setup();
    host.words.set('site:dc2');
    fixture.detectChanges();
    expect(q('naif-tag.removable button').getAttribute('aria-label')).toBe('Remove site:dc2');
  });

  it('label names the remove button instead of the words', () => {
    const { q } = setup();
    expect(q('naif-tag.labelled button').getAttribute('aria-label')).toBe(
      'Remove environment production',
    );
  });

  it('removeLabel is the remove button’s whole name', () => {
    const { q } = setup();
    expect(q('naif-tag.named button').getAttribute('aria-label')).toBe('Remove filter env: prod');
  });

  it('draws its status on its plate', () => {
    const { fixture, host, q } = setup();
    const tag = q<HTMLElement>('naif-tag.leading');
    expect(tag.className).not.toMatch(/naif-tag--(accent|success|warning|critical)/);
    for (const s of ['accent', 'success', 'warning', 'critical'] as const) {
      host.status.set(s);
      fixture.detectChanges();
      expect(tag.classList, s).toContain(`naif-tag--${s}`);
    }
  });

  it('puts naifTagLeading content before its words', () => {
    const { q } = setup();
    const body = q<HTMLElement>('naif-tag.leading .naif-tag__body');
    expect(body.firstElementChild?.classList).toContain('dot');
    expect(body.textContent?.trim()).toBe('APP02');
  });

  it('an interactive tag is a native button that emits activated, apart from its ×', () => {
    const { q, host } = setup();
    const tag = q<HTMLElement>('naif-tag.active');
    const [body, remove] = [...tag.querySelectorAll('button')];
    expect(body.classList).toContain('naif-tag__body');
    expect(body.getAttribute('aria-label')).toBe('Open APP02');
    expect(tag.classList).toContain('naif-tag--interactive');
    body.click();
    expect(host.activations).toBe(1);
    expect(remove.classList).toContain('naif-tag__remove');
    remove.click();
    expect(host.activations, 'the × is a second target').toBe(1);
  });

  it('disabled takes the × and the action away', () => {
    const { fixture, host, q } = setup();
    host.tagOff.set(true);
    fixture.detectChanges();
    const tag = q<HTMLElement>('naif-tag.active');
    expect(tag.querySelector('.naif-tag__remove')).toBeNull();
    const body = tag.querySelector('button')!;
    expect(body.getAttribute('aria-disabled')).toBe('true');
    body.click();
    expect(host.activations).toBe(0);
    expect(tag.classList).not.toContain('naif-tag--interactive');
    expect(tag.classList, 'the disabled ink').toContain('naif-tag--disabled');
  });

  it('with an href the body is a link; _blank adds rel', () => {
    const { q } = setup();
    const a = q<HTMLAnchorElement>('naif-tag.link a');
    expect(a.getAttribute('href')).toBe('/vms/app02');
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.textContent?.trim()).toBe('APP02');
  });

  it("takes UIStruct's pill and mono, and draws neither", () => {
    const { q } = setup();
    const tag = q<HTMLElement>('naif-tag.pill');
    expect(tag.className).not.toMatch(/naif-tag--(pill|mono)/);
    expect(tag.textContent?.trim()).toBe('vlan:120');
  });
});

describe('NaifTagAdd', () => {
  it('is a native button of type button with the plus before its words', () => {
    const { q, host } = setup();
    const add = q<HTMLButtonElement>('button.add');
    expect(add.classList).toContain('naif-tag-add');
    expect(add.getAttribute('type')).toBe('button');
    expect(add.textContent?.trim()).toBe('Add');
    expect(add.querySelector('naif-icon'), 'the plus icon').toBeTruthy();
    add.click();
    expect(host.adds).toBe(1);
  });

  it('with a reason it stays focusable, says why and swallows the click', () => {
    const { fixture, host, q } = setup();
    const add = q<HTMLButtonElement>('button.add-off');
    expect(add.textContent?.trim(), 'the projected words').toBe('Add label');
    expect(add.disabled).toBe(false);
    expect(add.getAttribute('aria-disabled')).toBe('true');
    expect(add.hasAttribute('title'), 'the Naif tooltip, not the native title').toBe(false);
    expect(add.classList).toContain('naif-tag-add--off');
    add.click();
    expect(host.adds, 'the click was swallowed').toBe(0);

    host.off.set(false);
    fixture.detectChanges();
    expect(add.getAttribute('aria-disabled')).toBeNull();
    add.click();
    expect(host.adds).toBe(1);
  });

  it('disabled alone is the native attribute, as on a button', () => {
    const { fixture, host, q } = setup();
    host.reason.set('');
    fixture.detectChanges();
    const add = q<HTMLButtonElement>('button.add-off');
    expect(add.disabled).toBe(true);
    expect(add.getAttribute('aria-disabled')).toBeNull();
  });

  it('a reason alone does not disable it (K-64)', () => {
    const { q, host } = setup();
    const add = q<HTMLButtonElement>('button.add-reason');
    expect(add.getAttribute('aria-disabled')).toBeNull();
    expect(add.classList).not.toContain('naif-tag-add--off');
    add.click();
    expect(host.adds).toBe(1);
  });

  it('says the reason in the Naif tooltip, linked with aria-describedby', () => {
    vi.useFakeTimers();
    try {
      const { q } = setup();
      const add = q<HTMLButtonElement>('button.add-off');
      tabTo(add);
      vi.advanceTimersByTime(400);
      const tip = TestBed.inject(NaifTooltips).element!;
      expect(tip.hidden).toBe(false);
      expect(tip.textContent).toBe('Requires Tag Editor role');
      expect(add.getAttribute('aria-describedby')).toBe(tip.id);
      add.blur();
      expect(tip.hidden).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
