import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTimeline, NaifTimelineItem, type NaifTimelineState } from './timeline';

@Component({
  imports: [NaifTimeline, NaifTimelineItem],
  template: `
    <ol naif-timeline>
      <li naif-timeline-item title="Approved" state="success">09:12</li>
      <li naif-timeline-item title="Patched with warnings" state="warning">11:31</li>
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
    expect(items()[0].classList).toContain('naif-timeline-item--success');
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

describe('NaifTimeline — UIStruct’s element form', () => {
  @Component({
    imports: [NaifTimeline, NaifTimelineItem],
    template: `
      <naif-timeline>
        <naif-timeline-item title="Checkpoint taken" state="success">14:02</naif-timeline-item>
        <naif-timeline-item title="Moving SQL-PRD-01" state="current"
          >Started 14:05</naif-timeline-item
        >
      </naif-timeline>
    `,
  })
  class Written {}

  it('is a list of items, each saying what it is', () => {
    const fixture = TestBed.createComponent(Written);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const list = el.querySelector('naif-timeline') as HTMLElement;
    expect(list.classList).toContain('naif-timeline');
    expect(list.getAttribute('role')).toBe('list');
    const items = Array.from(list.querySelectorAll('naif-timeline-item'));
    expect(items.map((i) => i.getAttribute('role'))).toEqual(['listitem', 'listitem']);
    expect(items[1].getAttribute('aria-current')).toBe('step');
    expect(items[0].querySelector('.naif-timeline-item__title')?.textContent).toContain(
      'Checkpoint taken',
    );
  });
});

describe('NaifTimeline — each entry says itself with its state (K-73)', () => {
  @Component({
    imports: [NaifTimeline, NaifTimelineItem],
    template: `
      <naif-timeline>
        @for (c of chain; track c.name) {
          <naif-timeline-item [title]="c.name" [state]="c.state">{{ c.note }}</naif-timeline-item>
        }
      </naif-timeline>
    `,
  })
  class Chain {
    chain: { name: string; state: NaifTimelineState; note: string }[] = [
      { name: 'Root CA', state: 'success', note: 'Trusted' },
      { name: 'Leaf', state: 'critical', note: 'Expired' },
      { name: '', state: 'success', note: 'Unnamed intermediate' },
    ];
  }

  it('the state’s word stands with its entry’s title, never alone or as a key', () => {
    const fixture = TestBed.createComponent(Chain);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const said = [...el.querySelectorAll('naif-timeline-item')].map((item) =>
      item.querySelector('.naif-timeline-item__title')!.textContent!.replace(/\s+/g, ' ').trim(),
    );
    expect(said[0]).toBe('Root CA, done');
    expect(said[1]).toBe('Leaf, failed');
    expect(said[2], 'no title: the word alone, no stray comma').toBe('done');
    expect(said.join(' ')).not.toMatch(/success|critical/);
  });
});
