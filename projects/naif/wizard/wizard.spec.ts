import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifModal, NaifModalCloseReason } from '@akcelik/naif/modal';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { provideNaifText } from '@akcelik/naif/text';
import type { NaifHeadingLevel } from '@akcelik/naif/sheet';
import { NaifStep, NaifWizard, NaifWizardAside, provideNaifWizardDefaults } from './wizard';

@Component({
  imports: [NaifWizard, NaifStep, NaifWizardAside],
  template: `
    <naif-wizard
      finishLabel="Create switch"
      [(current)]="current"
      [submitting]="submitting()"
      [level]="level()"
      (finished)="finished = finished + 1"
    >
      <naif-step
        label="General"
        description="Name and type"
        [canAdvance]="name().length > 0"
        [blockedReason]="reason()"
      >
        <input id="name" [value]="name()" (input)="type($event)" />
      </naif-step>
      @if (withUplinks()) {
        <naif-step label="Uplinks" description="Adapters and teaming">
          <span id="uplinks">uplinks</span>
        </naif-step>
      }
      <naif-step label="Review"><span id="review">review</span></naif-step>
      @if (withSummary()) {
        <dl naifWizardAside id="summary">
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
  const footer = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-modal-footer button')];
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
    const list = q('nav.naif-wizard__nav')!;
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
    const steps = [...el.querySelectorAll('naif-step')];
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
    expect(el.querySelectorAll('naif-step')[1].querySelector('#uplinks')).not.toBeNull();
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
  imports: [NaifModal, NaifWizard, NaifStep],
  template: `
    <naif-modal title="New virtual switch" size="lg" [(open)]="open" (closed)="reason = $event">
      <naif-wizard finishLabel="Create switch">
        <naif-step label="General"><input id="first" /></naif-step>
        <naif-step label="Review">review</naif-step>
      </naif-wizard>
    </naif-modal>
  `,
})
class InDialog {
  open = signal(false);
  reason: NaifModalCloseReason | null = null;
}

describe('NaifWizard in a dialog', () => {
  it('has Cancel first, which closes the dialog with “cancel”', async () => {
    const fixture = TestBed.createComponent(InDialog);
    fixture.autoDetectChanges();
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.naif-modal-footer button')];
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
    const footer = el.querySelector('.naif-modal-footer')!;
    expect(footer.closest('.naif-modal__body')).not.toBeNull();
    expect(el.querySelectorAll('.naif-modal-footer').length).toBe(1);
  });
});

@Component({
  imports: [NaifWizard, NaifStep, NaifWizardAside],
  template: `
    <naif-wizard
      [vertical]="vertical()"
      [orientation]="orientation()"
      [title]="title()"
      [cancelable]="cancelable()"
      [contentHeader]="contentHeader()"
      [submitting]="submitting()"
      flush
      nextLabel="Continue"
      backLabel="Previous"
      cancelLabel="Discard"
      submittingLabel="Creating…"
      progressLabel="done"
      [(current)]="current"
      (cancelled)="cancelled = cancelled + 1"
      (stepChange)="moves.push($event)"
      (finished)="finished = finished + 1"
    >
      <naif-step label="Identity">
        <button id="inside" (click)="current.set(2)">jump</button>
      </naif-step>
      <naif-step label="Validate" [skipped]="skip()">validate</naif-step>
      <naif-step label="Review">review</naif-step>
      <aside naifWizardAside id="aside">live summary</aside>
    </naif-wizard>
  `,
})
class Compat {
  vertical = signal<boolean | undefined>(true);
  orientation = signal<'horizontal' | 'vertical' | undefined>(undefined);
  title = signal('Create virtual machine');
  cancelable = signal<boolean | undefined>(true);
  contentHeader = signal(true);
  submitting = signal(false);
  skip = signal(false);
  current = signal(0);
  cancelled = 0;
  finished = 0;
  moves: number[] = [];
}

describe('NaifWizard, UIStruct’s API', () => {
  function make() {
    const fixture = TestBed.createComponent(Compat);
    fixture.autoDetectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T | null;
    const footer = () => [...el.querySelectorAll<HTMLButtonElement>('.naif-modal-footer button')];
    const stable = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const wizard = fixture.debugElement.children[0].componentInstance as NaifWizard;
    return { fixture, el, host, q, footer, stable, wizard };
  }

  it('titles the vertical list and says how far it has got', async () => {
    const { host, q, stable, footer } = make();
    await stable();
    expect(q('.naif-wizard__title')!.textContent).toBe('Create virtual machine');
    expect(q('.naif-wizard__completed')!.textContent).toBe('1/3 done');
    footer().at(-1)!.click();
    await stable();
    expect(q('.naif-wizard__completed')!.textContent).toBe('2/3 done');
    host.vertical.set(false);
    await stable();
    expect(q('.naif-wizard__title'), 'the row has no title band').toBeNull();
    expect(q('naif-wizard')!.classList).toContain('naif-wizard--horizontal');
    host.orientation.set('vertical');
    await stable();
    expect(q('naif-wizard')!.classList, 'orientation wins').not.toContain(
      'naif-wizard--horizontal',
    );
  });

  it('takes the words given for its buttons, and emits cancelled and stepChange', async () => {
    const { host, footer, stable, el } = make();
    await stable();
    expect(footer().map((b) => b.textContent?.trim())).toEqual(['Discard', 'Continue']);
    footer().at(-1)!.click();
    await stable();
    expect(footer().map((b) => b.textContent?.trim())).toEqual(['Discard', 'Previous', 'Continue']);
    footer()[1].click();
    await stable();
    expect(host.moves).toEqual([1, 0]);
    footer()[0].click();
    expect(host.cancelled).toBe(1);
    host.cancelable.set(false);
    await stable();
    expect(footer().map((b) => b.textContent?.trim())).toEqual(['Continue']);
    expect(el.querySelector('naif-wizard')!.classList).toContain('naif-wizard--flush');
    expect(el.querySelector('naif-wizard')!.classList).not.toContain('naif-wizard--page');
  });

  it('says “Finish” with no finishLabel, and the submitting words while it waits', async () => {
    const { host, footer, stable } = make();
    host.current.set(2);
    await stable();
    expect(footer().at(-1)!.textContent?.trim()).toBe('Finish');
    footer().at(-1)!.click();
    expect(host.finished).toBe(1);
    host.submitting.set(true);
    await stable();
    expect(footer().at(-1)!.textContent?.trim()).toBe('Creating…');
  });

  it('draws a skipped step struck through, read “skipped”, and never opens it', async () => {
    const { host, el, q, stable, wizard } = make();
    host.skip.set(true);
    host.current.set(2);
    await stable();
    const items = [...el.querySelectorAll<HTMLElement>('.naif-wizard__item')];
    const skipped = items[1].firstElementChild!;
    expect(skipped.tagName).toBe('SPAN');
    expect(skipped.classList).toContain('naif-wizard__step--skipped');
    expect(skipped.classList).not.toContain('naif-wizard__step--done');
    expect(skipped.querySelector('.naif-wizard__sr')!.textContent).toBe('Validate, skipped');
    wizard.goTo(1);
    await stable();
    expect(host.current()).toBe(2);
    wizard.goTo(0);
    await stable();
    expect(host.current()).toBe(0);
    expect(q('.naif-wizard__heading')!.textContent).toBe('Identity');
  });

  it('moves the focus to the new heading when the page moves it from inside the step', async () => {
    const { q, stable } = make();
    await stable();
    const inside = q<HTMLButtonElement>('#inside')!;
    inside.focus();
    inside.click();
    await stable();
    expect(q('.naif-wizard__heading')!.textContent).toBe('Review');
    expect(document.activeElement).toBe(q('.naif-wizard__heading'));
  });

  it('focuses the pane when there is no heading', async () => {
    const { host, q, stable, wizard } = make();
    host.contentHeader.set(false);
    await stable();
    expect(q('.naif-wizard__heading')).toBeNull();
    wizard.focusCurrentTitle();
    expect(document.activeElement).toBe(q('.naif-wizard__pane'));
  });

  it('puts the aside beside the pane', async () => {
    const { q, stable } = make();
    await stable();
    expect(q('aside.naif-wizard__summary #aside')).not.toBeNull();
  });
});

@Component({
  imports: [NaifWizard, NaifStep],
  template: `<naif-wizard finishLabel="Create"
    ><naif-step label="One">one</naif-step></naif-wizard
  >`,
})
class Plain {}

describe('provideNaifWizardDefaults', () => {
  it('sets every wizard’s layout; UIStruct’s vertical: false is the row', () => {
    TestBed.configureTestingModule({ providers: [provideNaifWizardDefaults({ vertical: false })] });
    const fixture = TestBed.createComponent(Plain);
    fixture.detectChanges();
    const wizard = (fixture.nativeElement as HTMLElement).querySelector('naif-wizard')!;
    expect(wizard.classList).toContain('naif-wizard--horizontal');
  });

  it('is vertical with nothing said', () => {
    const fixture = TestBed.createComponent(Plain);
    fixture.detectChanges();
    const wizard = (fixture.nativeElement as HTMLElement).querySelector('naif-wizard')!;
    expect(wizard.classList).not.toContain('naif-wizard--horizontal');
  });
});

/** What a wizard holds besides its steps (UIStruct's default slot). */
@Component({
  imports: [NaifWizard, NaifStep, NaifWizardAside],
  template: `<naif-wizard finishLabel="Create" [(current)]="current">
    <p id="before">Changes apply to all hosts of DC2.TnD.CL.01.</p>
    <naif-step label="One"><span id="one">one</span></naif-step>
    <naif-step label="Two"><span id="two">two</span></naif-step>
    <p id="after">Recorded in the audit log.</p>
    <p naifWizardAside id="side">Summary</p>
  </naif-wizard>`,
})
class Held {
  current = signal(0);
}

describe('what a wizard holds besides its steps', () => {
  it('stands in the pane on every step, in the order written; the aside keeps its place', () => {
    const fixture = TestBed.createComponent(Held);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const content = el.querySelector('.naif-wizard__pane > .naif-wizard__content')!;
    const order = () =>
      [...content.children]
        .filter((c) => !c.hasAttribute('hidden'))
        .map((c) => c.id || c.localName);
    expect(order()).toEqual(['before', 'naif-step', 'after']);
    expect(content.querySelector('#one')).not.toBeNull();
    expect(content.querySelector('#side'), 'the aside is not in the pane').toBeNull();
    expect(el.querySelector('.naif-wizard__summary #side')).not.toBeNull();
    fixture.componentInstance.current.set(1);
    fixture.detectChanges();
    expect(order(), 'on every step').toEqual(['before', 'naif-step', 'after']);
    expect(content.querySelector('naif-step:not([hidden]) #two')).not.toBeNull();
  });
});
