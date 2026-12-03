import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifDialog, NaifDialogCloseReason } from '@akcelik/naif/dialog';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { provideNaifText } from '@akcelik/naif/text';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifWizard, NaifWizardStep, NaifWizardSummary } from './wizard';

@Component({
  imports: [NaifWizard, NaifWizardStep, NaifWizardSummary],
  template: `
    <naif-wizard
      finishLabel="Create switch"
      [(current)]="current"
      [submitting]="submitting()"
      [headingLevel]="level()"
      (finished)="finished = finished + 1"
    >
      <naif-wizard-step
        label="General"
        description="Name and type"
        [canAdvance]="name().length > 0"
        [blockedReason]="reason()"
      >
        <input id="name" [value]="name()" (input)="type($event)" />
      </naif-wizard-step>
      @if (withUplinks()) {
        <naif-wizard-step label="Uplinks" description="Adapters and teaming">
          <span id="uplinks">uplinks</span>
        </naif-wizard-step>
      }
      <naif-wizard-step label="Review"><span id="review">review</span></naif-wizard-step>
      @if (withSummary()) {
        <dl naifWizardSummary id="summary">
          <dt>Name</dt>
          <dd>{{ name() }}</dd>
        </dl>
      }
    </naif-wizard>
  `,
})
class Host {
  current = signal(0);
  name = signal('');
  reason = signal('');
  submitting = signal(false);
  withUplinks = signal(true);
  withSummary = signal(false);
  level = signal<NaifHeadingLevel>(3);
  finished = 0;
  type(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const host = fixture.componentInstance;
  const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T | null;
  const items = () => [...el.querySelectorAll<HTMLElement>('.naif-wizard__item')];
  const footer = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-dialog-footer button')];
  const button = (words: string) => footer().find((b) => b.textContent?.trim() === words);
  const next = () => footer().at(-1)!;
  const stable = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const name = async (value: string) => {
    const input = q<HTMLInputElement>('#name')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await stable();
  };
  return { fixture, el, host, q, items, footer, button, next, stable, name };
}

describe('NaifWizard', () => {
  it('lists the steps, opens the first, and names it over the pane', async () => {
    const { q, items, next, stable } = setup();
    await stable();
    const list = q('nav.naif-wizard__rail')!;
    expect(list.getAttribute('aria-label')).toBe('Steps');
    expect(items().map((i) => i.querySelector('.naif-wizard__name')?.textContent)).toEqual([
      'General',
      'Uplinks',
      'Review',
    ]);
    const first = items()[0].firstElementChild!;
    expect(first.tagName).toBe('SPAN');
    expect(first.getAttribute('aria-current')).toBe('step');
    expect(q('.naif-wizard__count')!.textContent).toBe('Step 1 of 3');
    expect(q('.naif-wizard__count')!.getAttribute('lang')).toBe('en');
    expect(q('h3.naif-wizard__heading')!.textContent).toBe('General');
    expect(q('.naif-wizard__lede')!.textContent).toBe('Name and type');
    expect(next().textContent?.trim()).toBe('Next');
  });

  it('makes every step once and hides all but the open one', async () => {
    const { el, q, stable } = setup();
    await stable();
    const steps = [...el.querySelectorAll('naif-wizard-step')];
    expect(steps.length).toBe(3);
    expect(steps.map((s) => s.hasAttribute('hidden'))).toEqual([false, true, true]);
    expect(q('#review'), 'a later step is made with the wizard').not.toBeNull();
  });

  it('holds Next while the step cannot go on, saying why, and does nothing', async () => {
    vi.useFakeTimers();
    try {
      const { host, next, stable } = setup();
      await stable();
      expect(next().getAttribute('aria-disabled')).toBe('true');
      next().click();
      await stable();
      expect(host.current()).toBe(0);

      const tips = TestBed.inject(NaifTooltips);
      next().dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(tips.element!.textContent).toBe('Complete General first');
      next().dispatchEvent(new MouseEvent('pointerleave'));

      host.reason.set('Give the switch a name');
      await stable();
      next().dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(tips.element!.textContent).toBe('Give the switch a name');
      next().dispatchEvent(new MouseEvent('pointerleave'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('goes on with Next, marks the step passed, and keeps what was typed', async () => {
    const { host, q, items, next, button, name, stable } = setup();
    await stable();
    await name('VS-PROD');
    expect(next().hasAttribute('aria-disabled')).toBe(false);
    next().click();
    await stable();
    expect(host.current()).toBe(1);
    expect(q('.naif-wizard__count')!.textContent).toBe('Step 2 of 3');
    expect(q('.naif-wizard__heading')!.textContent).toBe('Uplinks');

    const passed = items()[0].firstElementChild!;
    expect(passed.tagName, 'a passed step opens again').toBe('BUTTON');
    expect(passed.classList).toContain('naif-wizard__step--done');
    expect(passed.querySelector('naif-icon')).not.toBeNull();
    expect(passed.querySelector('.naif-wizard__sr')!.textContent).toBe('General, done');
    expect(items()[1].firstElementChild!.getAttribute('aria-current')).toBe('step');
    expect(items()[2].firstElementChild!.tagName, 'a step ahead does not open').toBe('SPAN');

    button('Back')!.click();
    await stable();
    expect(host.current()).toBe(0);
    expect(q<HTMLInputElement>('#name')!.value).toBe('VS-PROD');
  });

  it('takes the focus to the new step’s heading on a move of its own', async () => {
    const { q, next, name, stable } = setup();
    await stable();
    await name('VS-PROD');
    next().focus();
    next().click();
    await stable();
    expect(document.activeElement).toBe(q('.naif-wizard__heading'));
    expect(q('.naif-wizard__heading')!.getAttribute('tabindex')).toBe('-1');
  });

  it('moves no focus when the page sets current', async () => {
    const { host, q, stable } = setup();
    await stable();
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    host.current.set(2);
    await stable();
    expect(q('.naif-wizard__heading')!.textContent).toBe('Review');
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('opens a reached step from the list, never one ahead', async () => {
    const { host, items, next, name, stable } = setup();
    await stable();
    await name('VS-PROD');
    next().click();
    await stable();
    next().click();
    await stable();
    expect(host.current()).toBe(2);
    (items()[0].firstElementChild as HTMLButtonElement).click();
    await stable();
    expect(host.current()).toBe(0);
    // Uplinks and Review were reached: both open from the list.
    expect(items()[1].firstElementChild!.tagName).toBe('BUTTON');
    expect(items()[2].firstElementChild!.tagName).toBe('BUTTON');
    expect(items()[2].firstElementChild!.classList, 'reached, not passed: no check').not.toContain(
      'naif-wizard__step--done',
    );

    // A step that can no longer go on closes the way past it.
    await name('');
    expect(items()[1].firstElementChild!.tagName).toBe('SPAN');
    expect(items()[2].firstElementChild!.tagName).toBe('SPAN');
  });

  it('names the action on the last step, and emits finished', async () => {
    const { host, next, name, stable } = setup();
    await stable();
    await name('VS-PROD');
    next().click();
    await stable();
    next().click();
    await stable();
    expect(next().textContent?.trim()).toBe('Create switch');
    next().click();
    await stable();
    expect(host.finished).toBe(1);
  });

  it('holds the action while any step cannot go on, naming that step', async () => {
    vi.useFakeTimers();
    try {
      const { host, next, stable } = setup();
      host.current.set(2);
      await stable();
      expect(next().getAttribute('aria-disabled')).toBe('true');
      next().click();
      expect(host.finished).toBe(0);
      next().dispatchEvent(new MouseEvent('pointerenter'));
      vi.advanceTimersByTime(400);
      expect(TestBed.inject(NaifTooltips).element!.textContent).toBe('Complete General first');
      next().dispatchEvent(new MouseEvent('pointerleave'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('while submitting runs the action’s line and holds Back and the list', async () => {
    const { host, items, next, button, name, stable } = setup();
    await stable();
    await name('VS-PROD');
    host.current.set(2);
    await stable();
    host.submitting.set(true);
    await stable();
    expect(next().getAttribute('aria-busy')).toBe('true');
    next().click();
    expect(host.finished).toBe(0);
    expect(button('Back')!.getAttribute('aria-disabled')).toBe('true');
    expect(items().every((i) => i.firstElementChild!.tagName === 'SPAN')).toBe(true);
    // The passed steps still show it.
    expect(items()[0].firstElementChild!.classList).toContain('naif-wizard__step--done');
  });

  it('shows no Back on the first step and no Cancel outside a dialog', async () => {
    const { footer, stable } = setup();
    await stable();
    expect(footer().map((b) => b.textContent?.trim())).toEqual(['Next']);
  });

  it('counts a step left out with @if, and one put back', async () => {
    const { host, el, q, items, stable } = setup();
    host.withUplinks.set(false);
    await stable();
    expect(items().length).toBe(2);
    expect(q('.naif-wizard__count')!.textContent).toBe('Step 1 of 2');
    host.withUplinks.set(true);
    await stable();
    expect(items().length).toBe(3);
    expect(el.querySelectorAll('naif-wizard-step')[1].querySelector('#uplinks')).not.toBeNull();
  });

  it('sets the heading at the level asked', async () => {
    const { host, q, stable } = setup();
    host.level.set(2);
    await stable();
    expect(q('h2.naif-wizard__heading')!.textContent).toBe('General');
    expect(q('h3.naif-wizard__heading')).toBeNull();
  });

  it('puts a summary beside the pane, under the words’ “Summary”', async () => {
    const { host, q, stable } = setup();
    await stable();
    expect(q('.naif-wizard__summary')).toBeNull();
    expect(q('.naif-wizard__frame--summary')).toBeNull();
    host.withSummary.set(true);
    await stable();
    const aside = q('aside.naif-wizard__summary')!;
    expect(aside).not.toBeNull();
    const label = q(`#${aside.getAttribute('aria-labelledby')}`)!;
    expect(label.textContent?.trim()).toBe('Summary');
    expect(aside.querySelector('#summary')).not.toBeNull();
  });

  it('speaks the app’s language', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideNaifText({
          lang: 'tr',
          steps: 'Adımlar',
          stepOf: (step, count) => `Adım ${step} / ${count}`,
          next: 'İleri',
        }),
      ],
    });
    const { q, next, stable } = setup();
    await stable();
    expect(q('nav')!.getAttribute('aria-label')).toBe('Adımlar');
    expect(q('.naif-wizard__count')!.textContent).toBe('Adım 1 / 3');
    expect(q('.naif-wizard__count')!.getAttribute('lang')).toBe('tr');
    expect(next().textContent?.trim()).toBe('İleri');
  });
});

@Component({
  imports: [NaifDialog, NaifWizard, NaifWizardStep],
  template: `
    <naif-dialog heading="New virtual switch" size="l" [(open)]="open" (closed)="reason = $event">
      <naif-wizard finishLabel="Create switch">
        <naif-wizard-step label="General"><input id="first" /></naif-wizard-step>
        <naif-wizard-step label="Review">review</naif-wizard-step>
      </naif-wizard>
    </naif-dialog>
  `,
})
class InDialog {
  open = signal(false);
  reason: NaifDialogCloseReason | null = null;
}

describe('NaifWizard in a dialog', () => {
  it('has Cancel first, which closes the dialog with “cancel”', async () => {
    const fixture = TestBed.createComponent(InDialog);
    fixture.autoDetectChanges();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.naif-dialog-footer button')];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(['Cancel', 'Next']);
    expect(document.activeElement, 'the dialog opens on the first field').toBe(
      el.querySelector('#first'),
    );
    buttons[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.open()).toBe(false);
    expect(fixture.componentInstance.reason).toBe('cancel');
  });

  it('sets its footer in the dialog’s body, where it holds the foot', async () => {
    const fixture = TestBed.createComponent(InDialog);
    fixture.autoDetectChanges();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const footer = el.querySelector('.naif-dialog-footer')!;
    expect(footer.closest('.naif-dialog__body')).not.toBeNull();
    expect(el.querySelectorAll('.naif-dialog-footer').length).toBe(1);
  });
});
