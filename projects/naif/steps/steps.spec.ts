import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifStepAction, NaifStepState, NaifSteps } from './steps';

const RUN: NaifStepState[] = [
  { id: 'check', label: 'Check', state: 'done' },
  { id: 'download', label: 'Download', state: 'done' },
  { id: 'maint', label: 'Maintenance', state: 'skipped', description: 'Host already drained' },
  { id: 'install', label: 'Install', state: 'active' },
  { id: 'restart', label: 'Restart', state: 'pending' },
  { id: 'verify', label: 'Verify', state: 'blocked' },
  { id: 'back', label: 'Back in service', state: 'failed' },
];

function build(inputs: Record<string, unknown> = {}, steps = RUN) {
  const fixture = TestBed.createComponent(NaifSteps);
  fixture.componentRef.setInput('steps', steps);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

/** Focus as the keyboard gives it: jsdom's :focus-visible reads the last key. */
const tabTo = (el: HTMLElement) => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  el.focus();
};

@Component({
  imports: [NaifSteps, NaifStepAction],
  template: `
    <naif-steps [steps]="steps" variant="cards">
      <ng-template naifStepAction let-step>
        <button type="button" class="act">{{ step.label }}</button>
      </ng-template>
    </naif-steps>
  `,
})
class CardHost {
  steps: NaifStepState[] = [
    { id: 'baseline', label: 'Baseline', state: 'done', description: 'Capture what is installed.' },
    { id: 'check', label: 'Check', state: 'active', description: 'Compare against the catalogue.' },
  ];
}

describe('NaifSteps', () => {
  it('is an ordered list carrying each step state', () => {
    const { el } = build();
    expect(el.querySelector('ol')).toBeTruthy();
    const items = el.querySelectorAll('li');
    expect(items.length).toBe(7);
    expect([...items].map((i) => i.getAttribute('data-state'))).toEqual([
      'done',
      'done',
      'skipped',
      'active',
      'pending',
      'blocked',
      'failed',
    ]);
  });

  it('marks the active step and says every state in words', () => {
    const { el } = build();
    const items = [...el.querySelectorAll('li')];
    expect(items[3].getAttribute('aria-current')).toBe('step');
    expect(items.filter((i) => i.getAttribute('aria-current')).length).toBe(1);
    expect(items[2].querySelector('.naif-steps__sr')?.textContent).toBe('skipped');
    expect(items[3].querySelector('.naif-steps__sr')?.textContent).toBe('in progress');
    expect(items[6].querySelector('.naif-steps__sr')?.textContent).toBe('failed');
  });

  it('says the state by a shape too, never by colour alone', () => {
    const items = build().el.querySelectorAll('li');
    // done, skipped, blocked and failed each carry an icon …
    for (const i of [0, 2, 5, 6]) expect(items[i].querySelector('naif-icon')).toBeTruthy();
    // … under way and not yet, a dot and a ring.
    expect(items[3].querySelector('.naif-steps__dot')).toBeTruthy();
    expect(items[4].querySelector('.naif-steps__dot')).toBeTruthy();
  });

  it('takes the state words from labels', () => {
    const { el } = build({ labels: { skipped: 'atlandı' } });
    expect(el.querySelectorAll('li')[2].querySelector('.naif-steps__sr')?.textContent).toBe(
      'atlandı',
    );
  });

  it('numbers the steps not yet done only when asked, and always on cards', () => {
    const marker = (el: HTMLElement) =>
      el.querySelectorAll('.naif-steps__marker')[3]?.textContent?.trim();
    expect(marker(build().el)).toBe('');
    expect(marker(build({ numbered: true }).el)).toBe('4');
    expect(marker(build({ variant: 'cards' }).el)).toBe('4');
    // A done step keeps its check: done is said by the shape, not the number.
    expect(
      build({ numbered: true }).el.querySelector('.naif-steps__marker naif-icon'),
    ).toBeTruthy();
  });

  it('puts the description in a Naif tooltip for pills and on the card itself', () => {
    vi.useFakeTimers();
    try {
      const pills = build().el.querySelectorAll('li');
      const step = pills[2] as HTMLElement;
      expect(step.hasAttribute('title')).toBe(false);
      expect(step.getAttribute('tabindex')).toBe('0');
      expect(pills[0].getAttribute('tabindex')).toBeNull();
      expect(step.querySelector('.naif-steps__desc')).toBeNull();
      tabTo(step);
      vi.advanceTimersByTime(400);
      const tip = TestBed.inject(NaifTooltips).element!;
      expect(tip.textContent).toBe('Host already drained');
      step.blur();
    } finally {
      vi.useRealTimers();
    }

    const cards = build({ variant: 'cards' }).el.querySelectorAll('li');
    expect(cards[2].getAttribute('tabindex')).toBeNull();
    expect(cards[2].querySelector('.naif-steps__desc')?.textContent).toBe('Host already drained');
  });

  it('renders a per-step action from the template', () => {
    const fixture = TestBed.createComponent(CardHost);
    fixture.detectChanges();
    const actions = (fixture.nativeElement as HTMLElement).querySelectorAll('.act');
    expect([...actions].map((a) => a.textContent)).toEqual(['Baseline', 'Check']);
  });

  it('carries the variant and orientation on the host', () => {
    expect(build({ variant: 'dots' }).el.classList).toContain('naif-steps--dots');
    expect(build({ appearance: 'dots' }).el.classList, 'UIStruct’s name').toContain(
      'naif-steps--dots',
    );
    expect(build({ appearance: 'dots', variant: 'rail' }).el.classList, 'variant wins').toContain(
      'naif-steps--rail',
    );
    expect(build({ orientation: 'vertical' }).el.classList).toContain('naif-steps--vertical');
    expect(build({ dense: true }).el.classList).toContain('naif-steps--dense');
    expect(build().el.classList).not.toContain('naif-steps--cards');
  });

  it("draws cards and a vertical list with the wizard's face", () => {
    const cards = build({ variant: 'cards' }).el.querySelectorAll('li');
    expect(cards[3].classList).toContain('naif-step');
    expect(cards[3].classList).toContain('naif-step--current');
    expect(cards[0].classList).toContain('naif-step--done');
    const vertical = build({ orientation: 'vertical' }).el.querySelectorAll('li');
    expect(vertical[3].classList).toContain('naif-step--current');
    expect(build().el.querySelector('.naif-step')).toBeNull();
  });
});

describe('NaifSteps — planned, a name and wrapping pills', () => {
  const plan: NaifStepState[] = [
    { id: 'a', label: 'Enter maintenance', state: 'planned' },
    { id: 'b', label: 'Migrate 12 VMs', state: 'planned' },
    { id: 'c', label: 'Back in service', state: 'planned' },
  ];
  const make = (inputs: Record<string, unknown> = {}) => build(inputs, plan);

  it('renders the planned state and says the word', () => {
    const { el } = make();
    const steps = [...el.querySelectorAll('.naif-steps__step')];
    expect(steps.map((s) => s.getAttribute('data-state'))).toEqual([
      'planned',
      'planned',
      'planned',
    ]);
    expect(steps[0].querySelector('.naif-steps__sr')!.textContent!.trim()).toBe('planned');
    expect(steps[0].getAttribute('aria-current')).toBeNull();
  });

  it('takes a name for the list, and it is the ol that carries it', () => {
    const { el } = make({ label: 'Migration plan' });
    expect(el.querySelector('ol')!.getAttribute('aria-label')).toBe('Migration plan');
    expect(make().el.querySelector('ol')!.getAttribute('aria-label')).toBeNull();
  });

  it('wrap is opt-in', () => {
    expect(make().el.classList).not.toContain('naif-steps--wrap');
    expect(make({ wrap: true }).el.classList).toContain('naif-steps--wrap');
  });

  it('the localizable word can be overridden', () => {
    const { el } = make({ labels: { planned: 'planlandı' } });
    expect(el.querySelector('.naif-steps__sr')!.textContent!.trim()).toBe('planlandı');
  });
});

describe('NaifSteps — rail', () => {
  const run: NaifStepState[] = [
    { id: 'check', label: 'Check', state: 'done' },
    { id: 'down', label: 'Download', state: 'done' },
    { id: 'inst', label: 'Install', state: 'active', description: 'Applying 6 updates' },
    { id: 'rest', label: 'Restart', state: 'pending' },
    { id: 'ver', label: 'Verify', state: 'planned' },
  ];
  const make = (extra: Record<string, unknown> = {}) =>
    build({ variant: 'rail', ...extra }, run).el;

  it('is one segment per step, and the host says which look it is', () => {
    const host = make();
    expect(host.classList).toContain('naif-steps--rail');
    expect(host.querySelectorAll('.naif-steps__bar').length).toBe(5);
    expect(host.querySelectorAll('.naif-steps__step').length).toBe(5);
    expect(host.querySelectorAll('.naif-steps__step[data-state="active"]').length).toBe(1);
  });

  it('says name and state for every step, as pills do, and keeps the tooltip', () => {
    const host = make();
    const steps = [...host.querySelectorAll('.naif-steps__step')];
    expect(steps.map((el) => el.querySelector('.naif-steps__label')!.textContent!.trim())).toEqual([
      'Check',
      'Download',
      'Install',
      'Restart',
      'Verify',
    ]);
    expect(steps.map((el) => el.querySelector('.naif-steps__sr')!.textContent!.trim())).toEqual([
      'done',
      'done',
      'in progress',
      'pending',
      'planned',
    ]);
    expect(steps[2].getAttribute('tabindex')).toBe('0');
    expect(steps[2].getAttribute('aria-current')).toBe('step');
  });

  it('names="none" keeps the name for a reader and hides it from the eye', () => {
    const host = make({ names: 'none' });
    expect(host.classList).toContain('naif-steps--rail-quiet');
    expect(host.querySelectorAll('.naif-steps__bar').length).toBe(5);
    expect(host.querySelector('.naif-steps__label')!.textContent!.trim()).toBe('Check');
  });

  it('names="only" is a heading row: names, no segments, no state said twice', () => {
    const host = make({ names: 'only' });
    expect(host.classList).toContain('naif-steps--rail-names');
    expect(host.querySelectorAll('.naif-steps__bar').length).toBe(0);
    expect(host.querySelectorAll('.naif-steps__sr').length).toBe(0);
    expect(host.querySelectorAll('[aria-current]').length).toBe(0);
    expect(host.querySelectorAll('.naif-steps__label').length).toBe(5);
  });

  it('leaves the other looks alone', () => {
    const host = build({}, run).el;
    expect(host.classList).not.toContain('naif-steps--rail');
    expect(host.querySelectorAll('.naif-steps__bar').length).toBe(0);
  });
});
