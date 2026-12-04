import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifAccordion, NaifAccordionMeta, NaifAccordionPanel } from './accordion';

@Component({
  imports: [NaifAccordion, NaifAccordionPanel, NaifAccordionMeta],
  template: `
    <naif-accordion-panel class="fold" heading="How deliveries are signed">
      <p>Each delivery is signed with HMAC-SHA256.</p>
    </naif-accordion-panel>
    <naif-accordion>
      <naif-accordion-panel class="disk" heading="Disk 2 · data.vhdx" [(expanded)]="open">
        <span naifAccordionMeta class="changed">Changed</span>
        <input aria-label="Size" />
      </naif-accordion-panel>
      <naif-accordion-panel class="nic" heading="Network adapter 1" [headingLevel]="2">
        Adapter
      </naif-accordion-panel>
    </naif-accordion>
  `,
})
class Host {
  open = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const panel = (name: string) => el.querySelector(`naif-accordion-panel.${name}`) as HTMLElement;
  const button = (name: string) =>
    panel(name).querySelector('.naif-accordion-panel__toggle') as HTMLButtonElement;
  const body = (name: string) =>
    panel(name).querySelector('.naif-accordion-panel__body') as HTMLElement;
  return { fixture, el, panel, button, body, host: fixture.componentInstance };
}

describe('NaifAccordionPanel', () => {
  it('a heading holding a button that controls the content (WAI-ARIA accordion)', () => {
    const { panel, button, body } = setup();
    const heading = panel('fold').querySelector('h3') as HTMLElement;
    expect(heading.contains(button('fold'))).toBe(true);
    expect(button('fold').getAttribute('type')).toBe('button');
    expect(button('fold').textContent?.trim()).toBe('How deliveries are signed');
    expect(button('fold').getAttribute('aria-expanded')).toBe('false');
    expect(button('fold').getAttribute('aria-controls')).toBe(body('fold').id);
  });

  it('closed, the content stays in the page, found by find in page', () => {
    const { body } = setup();
    expect(body('fold').getAttribute('hidden')).toBe('until-found');
    expect(body('fold').textContent).toContain('HMAC-SHA256');
  });

  it('opens and closes on a press', () => {
    const { fixture, panel, button, body } = setup();
    button('fold').click();
    fixture.detectChanges();
    expect(button('fold').getAttribute('aria-expanded')).toBe('true');
    expect(body('fold').hasAttribute('hidden')).toBe(false);
    expect(panel('fold').classList).toContain('naif-accordion-panel--open');
    button('fold').click();
    fixture.detectChanges();
    expect(body('fold').getAttribute('hidden')).toBe('until-found');
  });

  it('find in page opens it (beforematch)', () => {
    const { fixture, button, body } = setup();
    body('fold').dispatchEvent(new Event('beforematch'));
    fixture.detectChanges();
    expect(button('fold').getAttribute('aria-expanded')).toBe('true');
  });

  it('expanded is two-way', () => {
    const { fixture, button, host } = setup();
    host.open.set(true);
    fixture.detectChanges();
    expect(button('disk').getAttribute('aria-expanded')).toBe('true');
    button('disk').click();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
  });

  it('what stands beside the heading is outside the button and describes it', () => {
    const { panel, button } = setup();
    const changed = panel('disk').querySelector('.changed') as HTMLElement;
    expect(button('disk').contains(changed)).toBe(false);
    const meta = changed.closest('.naif-accordion-panel__meta') as HTMLElement;
    expect(button('disk').getAttribute('aria-describedby')).toBe(meta.id);
    expect(button('disk').textContent?.trim()).toBe('Disk 2 · data.vhdx');
    expect(button('fold').hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps what was typed while closed', () => {
    const { fixture, panel, button } = setup();
    button('disk').click();
    fixture.detectChanges();
    const input = panel('disk').querySelector('input') as HTMLInputElement;
    input.value = '128';
    button('disk').click();
    fixture.detectChanges();
    button('disk').click();
    fixture.detectChanges();
    expect(panel('disk').querySelector('input')).toBe(input);
    expect(input.value).toBe('128');
  });

  it('takes the heading level the page needs', () => {
    const { panel } = setup();
    expect(panel('nic').querySelector('h2 > .naif-accordion-panel__toggle')).not.toBeNull();
    expect(panel('nic').querySelector('h3')).toBeNull();
  });

  it('a stack holds its panels in order, each opening on its own', () => {
    const { fixture, el, button } = setup();
    const stack = el.querySelector('naif-accordion') as HTMLElement;
    expect(stack.classList).toContain('naif-accordion');
    const panels = [...stack.querySelectorAll('naif-accordion-panel')];
    expect(panels.map((p) => ['disk', 'nic'].find((n) => p.classList.contains(n)))).toEqual([
      'disk',
      'nic',
    ]);
    button('disk').click();
    button('nic').click();
    fixture.detectChanges();
    expect(button('disk').getAttribute('aria-expanded')).toBe('true');
    expect(button('nic').getAttribute('aria-expanded')).toBe('true');
  });
});
