import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { NaifStatus } from '@akcelik/naif/core';
import { NaifAccordion, NaifAccordionPanel, NaifAccordionPanelMeta } from './accordion';

@Component({
  imports: [NaifAccordion, NaifAccordionPanel, NaifAccordionPanelMeta],
  template: `
    <naif-accordion-panel class="fold" title="How deliveries are signed" variant="quiet">
      <p>Each delivery is signed with HMAC-SHA256.</p>
    </naif-accordion-panel>
    <naif-accordion-panel class="boxed" title="VLAN 1200" [status]="status()">
      Storage traffic
    </naif-accordion-panel>
    <naif-accordion-panel class="uistruct" heading="Older runs" appearance="quiet">
      Run 409
    </naif-accordion-panel>
    <naif-accordion>
      <naif-accordion-panel class="disk" title="Disk 2 · data.vhdx" [(expanded)]="open">
        <span naifAccordionPanelMeta class="changed">Changed</span>
        <input aria-label="Size" />
      </naif-accordion-panel>
      <naif-accordion-panel class="nic" title="Network adapter 1" [level]="2">
        Adapter
      </naif-accordion-panel>
    </naif-accordion>
  `,
})
class Host {
  open = signal(false);
  status = signal<NaifStatus>('neutral');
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

  it('takes UIStruct’s names: heading for title, appearance for variant', () => {
    const { panel, button } = setup();
    expect(button('uistruct').textContent?.trim()).toBe('Older runs');
    expect(panel('uistruct').classList).toContain('naif-accordion-panel--quiet');
    expect(panel('uistruct').classList).not.toContain('naif-accordion-panel--boxed');
    expect(panel('uistruct').hasAttribute('title'), 'no native tooltip (K-13)').toBe(false);
  });

  it('boxed on its own by default; in a stack every panel is a row', () => {
    const { panel } = setup();
    expect(panel('boxed').classList).toContain('naif-accordion-panel--boxed');
    expect(panel('fold').classList).not.toContain('naif-accordion-panel--boxed');
    expect(panel('disk').classList).not.toContain('naif-accordion-panel--boxed');
  });

  it('status: a dot and its word beside the title, outside the button, describing it', () => {
    const { fixture, host, panel, button } = setup();
    expect(panel('boxed').querySelector('naif-status-dot'), 'neutral: no dot').toBeNull();
    expect(button('boxed').hasAttribute('aria-describedby')).toBe(false);
    host.status.set('critical');
    fixture.detectChanges();
    const dot = panel('boxed').querySelector(
      '.naif-accordion-panel__meta > naif-status-dot',
    ) as HTMLElement;
    expect(dot.classList).toContain('naif-status-dot--critical');
    expect(dot.textContent?.trim()).toBe('Critical');
    expect(button('boxed').contains(dot)).toBe(false);
    expect(button('boxed').getAttribute('aria-describedby')).toBe(
      (dot.parentElement as HTMLElement).id,
    );
    expect(button('boxed').textContent?.trim(), 'named by the title alone').toBe('VLAN 1200');
    expect(panel('boxed').getAttribute('data-status')).toBe('critical');
  });
});
