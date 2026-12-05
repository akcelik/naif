import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTimeline, NaifTimelineItem, type NaifTimelineState } from './timeline';

@Component({
  imports: [NaifTimeline, NaifTimelineItem],
  template: `
    <ol naif-timeline>
      <li naif-timeline-item title="Approved" state="ok">09:12</li>
      <li naif-timeline-item title="Patched with warnings" state="watch">11:31</li>
      <li naif-timeline-item title="Patching" [state]="state()">Started 11:46</li>
      <li naif-timeline-item title="Waiting"></li>
    </ol>
  `,
})
class Host {
  state = signal<NaifTimelineState>('current');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const items = () => [...el.querySelectorAll<HTMLElement>('li')];
  return { fixture, el, items, host: fixture.componentInstance };
}

describe('NaifTimeline', () => {
  it('is a native list that stays one to assistive technology', () => {
    const { el, items } = setup();
    expect(el.querySelector('ol')?.getAttribute('role')).toBe('list');
    expect(items().length).toBe(4);
  });

  it('writes the title as text, never as a native tooltip', () => {
    const { items } = setup();
    expect(items()[0].hasAttribute('title')).toBe(false);
    expect(items()[0].querySelector('.naif-timeline-item__title')?.textContent).toContain(
      'Approved',
    );
    expect(items()[0].querySelector('.naif-timeline-item__body')?.textContent).toBe('09:12');
  });

  it('marks each state, says the ended ones as a word and the current as the step', () => {
    const { fixture, items, host } = setup();
    expect(items()[0].classList).toContain('naif-timeline-item--ok');
    expect(items()[1].classList).toContain('naif-timeline-item--watch');
    expect(items()[0].querySelector('.naif-timeline-item__sr')?.textContent).toBe(', done');
    expect(items()[1].querySelector('.naif-timeline-item__sr')?.textContent).toBe(', warning');
    expect(items()[2].getAttribute('aria-current')).toBe('step');
    expect(items()[2].querySelector('.naif-timeline-item__sr')).toBeNull();
    expect(items()[3].classList).toContain('naif-timeline-item--default');
    host.state.set('critical');
    fixture.detectChanges();
    expect(items()[2].hasAttribute('aria-current')).toBe(false);
    expect(items()[2].querySelector('.naif-timeline-item__sr')?.textContent).toBe(', failed');
  });

  it('keeps the rail out of the reading', () => {
    const { items } = setup();
    expect(items()[0].querySelector('.naif-timeline-item__rail')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });
});
