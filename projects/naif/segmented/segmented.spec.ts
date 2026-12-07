import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NaifSegmented, NaifSegmentedOption } from './segmented';

/** Reasons, for the whole and for one segment (review R-37). */
@Component({
  imports: [NaifSegmented],
  template: `
    <naif-segmented
      aria-label="Range"
      [options]="ranges"
      [(value)]="range"
      [disabled]="locked()"
      disabledReason="Requires Reader role"
    />
    <naif-segmented aria-label="Scope" [options]="scopes" [(value)]="scope" />
  `,
})
class Reasoned {
  ranges: NaifSegmentedOption<string>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
  ];
  scopes: NaifSegmentedOption<string>[] = [
    { value: 'mine', label: 'Mine' },
    { value: 'all', label: 'All', disabled: true, disabledReason: 'Requires Auditor role' },
    { value: 'team', label: 'Team', disabledReason: 'Only while disabled' },
  ];
  locked = signal(true);
  range = signal<string | null>('day');
  scope = signal<string | null>('mine');
}

/** Glyphs before the words: a theme switch. */
@Component({
  imports: [NaifSegmented],
  template: `
    <naif-segmented aria-label="Tema" [options]="modes" [(value)]="mode" />
    <naif-segmented aria-label="Tema" iconOnly [options]="modes" [(value)]="mode" />
    <naif-segmented aria-label="Tema" iconOnly round [options]="modes" [(value)]="mode" />
  `,
})
class Lit {
  modes: NaifSegmentedOption<string>[] = [
    { value: 'light', label: 'Şems', icon: 'sun' },
    { value: 'dark', label: 'Kamer', icon: 'moon' },
    { value: 'system', label: 'Sistem' },
  ];
  mode = signal<string | null>('light');
}

/** Values that are numbers (review R-38). */
@Component({
  imports: [NaifSegmented, ReactiveFormsModule],
  template: `<naif-segmented aria-label="Hours" [options]="hours" [formControl]="control" />`,
})
class Typed {
  hours: NaifSegmentedOption<number>[] = [
    { value: 1, label: '1 h' },
    { value: 24, label: '24 h' },
  ];
  control = new FormControl<number | null>(24);
}

@Component({
  imports: [NaifSegmented, ReactiveFormsModule],
  template: `
    <naif-segmented
      ariaLabel="Range"
      [options]="ranges"
      [(value)]="range"
      [disabled]="disabled()"
    />
    <naif-segmented aria-label="Filter by status" [options]="filters" [formControl]="control" />
  `,
})
class Host {
  ranges: NaifSegmentedOption<string>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  filters: NaifSegmentedOption<string>[] = [
    { value: 'all', label: 'All', count: 1284 },
    { value: 'watch', label: 'Watch', count: 3, status: 'warning' },
    { value: 'critical', label: 'Critical', count: 0, status: 'critical' },
  ];
  range = signal<string | null>('week');
  disabled = signal(false);
  control = new FormControl<string | null>('all');
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const groups = el.querySelectorAll<HTMLElement>('naif-segmented');
  const radios = (g: number) =>
    Array.from(groups[g].querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const segments = (g: number) =>
    Array.from(groups[g].querySelectorAll<HTMLLabelElement>('.naif-segmented__segment'));
  return { fixture, host: fixture.componentInstance, groups, radios, segments };
}

describe('NaifSegmented', () => {
  it('is a named radiogroup of native radios, one per option, sharing one name', () => {
    const { groups, radios, segments } = setup();
    expect(groups[0].getAttribute('role')).toBe('radiogroup');
    expect(groups[0].getAttribute('aria-label')).toBe('Range');
    expect(groups[1].getAttribute('aria-label')).toBe('Filter by status');
    expect(segments(0).map((s) => s.textContent?.trim())).toEqual(['Day', 'Week', 'Month']);
    expect(new Set(radios(0).map((r) => r.name)).size, 'one name').toBe(1);
    expect(radios(0)[0].name).not.toBe(radios(1)[0].name);
    expect(
      radios(0).every((r) => r.closest('label')),
      'each radio in its plate',
    ).toBe(true);
  });

  it('marks the chosen segment, and a click chooses another', () => {
    const { fixture, host, radios, segments } = setup();
    expect(radios(0).map((r) => r.checked)).toEqual([false, true, false]);
    expect(segments(0)[1].classList).toContain('naif-segmented__segment--checked');

    radios(0)[2].click();
    fixture.detectChanges();
    expect(host.range(), 'value after click').toBe('month');
    expect(segments(0)[2].classList).toContain('naif-segmented__segment--checked');
    expect(segments(0)[1].classList).not.toContain('naif-segmented__segment--checked');

    host.range.set('day');
    fixture.detectChanges();
    expect(radios(0).map((r) => r.checked)).toEqual([true, false, false]);
  });

  it('draws counts formatted for the locale, and names each radio with its count', () => {
    const { groups, radios } = setup();
    const counts = Array.from(groups[1].querySelectorAll('.naif-segmented__count')).map(
      (c) => c.textContent,
    );
    expect(counts, 'a zero is a count too').toEqual(['1,284', '3', '0']);
    expect(radios(1)[0].getAttribute('aria-label')).toBe('All 1,284');
    expect(groups[0].querySelector('.naif-segmented__count'), 'no count, no mono').toBeNull();
    expect(radios(0)[0].getAttribute('aria-label'), 'no count: the label names it').toBeNull();
  });

  it('draws a glyph before the word, hidden; the word still names the segment', () => {
    const fixture = TestBed.createComponent(Lit);
    fixture.detectChanges();
    const first = (fixture.nativeElement as HTMLElement).querySelector('naif-segmented')!;
    const segments = Array.from(first.querySelectorAll('.naif-segmented__segment'));
    const icons = segments.map((s) => s.querySelector('naif-icon'));
    expect(icons[0]?.nextElementSibling?.classList).toContain('naif-segmented__text');
    expect(icons[0]?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(icons[2], 'no icon, no glyph').toBeNull();
    expect(segments.map((s) => s.textContent?.trim())).toEqual(['Şems', 'Kamer', 'Sistem']);
  });

  it('iconOnly: the glyph alone, the word kept as the name and said in the tooltip', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(Lit);
    fixture.detectChanges();
    const [, narrow] = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-segmented');
    const segments = Array.from(narrow.querySelectorAll<HTMLElement>('.naif-segmented__segment'));
    const words = segments.map((s) => s.querySelector('.naif-segmented__text')!);
    expect(segments.map((s) => s.classList.contains('naif-segmented__segment--glyph'))).toEqual([
      true,
      true,
      false,
    ]);
    expect(words.map((w) => w.classList.contains('naif-segmented__text--hidden'))).toEqual([
      true,
      true,
      false,
    ]);
    expect(words[1].textContent, 'still the name').toBe('Kamer');

    const tips = TestBed.inject(NaifTooltips);
    segments[1].dispatchEvent(new MouseEvent('pointerenter'));
    vi.advanceTimersByTime(400);
    expect(tips.element?.hidden).toBe(false);
    expect(tips.element?.textContent).toBe('Kamer');
    segments[1].dispatchEvent(new MouseEvent('pointerleave'));
    segments[2].dispatchEvent(new MouseEvent('pointerenter'));
    vi.advanceTimersByTime(400);
    expect(tips.element?.hidden, 'its word is there to read').toBe(true);
    vi.useRealTimers();
  });

  it('round: the glyphs as circles, only when asked (K-33)', () => {
    const fixture = TestBed.createComponent(Lit);
    fixture.detectChanges();
    const [plain, square, round] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('naif-segmented'),
    );
    expect(plain.classList).not.toContain('naif-segmented--round');
    expect(square.classList).not.toContain('naif-segmented--round');
    expect(round.classList).toContain('naif-segmented--round');
    const glyphs = round.querySelectorAll('.naif-segmented__segment--glyph');
    expect(glyphs.length, 'a segment without an icon keeps its word, and its plate').toBe(2);
  });

  it('a reason, for the whole or for one segment: focusable, said, never chosen (R-37)', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const tip = TestBed.inject(NaifTooltips).id;
    const [locked, one] = [...el.querySelectorAll<HTMLElement>('naif-segmented')];
    const all = [...locked.querySelectorAll<HTMLInputElement>('input')];
    expect(all.every((r) => !r.disabled && r.getAttribute('aria-disabled') === 'true')).toBe(true);
    expect(all.every((r) => r.getAttribute('aria-describedby') === tip)).toBe(true);
    all[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.range()).toBe('day');
    expect(all.map((r) => r.checked)).toEqual([true, false]);

    const radios = [...one.querySelectorAll<HTMLInputElement>('input')];
    expect(radios.map((r) => r.getAttribute('aria-disabled'))).toEqual([null, 'true', null]);
    expect(radios[1].getAttribute('aria-describedby')).toBe(tip);
    expect(radios[2].hasAttribute('aria-describedby'), 'a reason alone says nothing').toBe(false);
    radios[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.scope()).toBe('mine');
    expect(radios.map((r) => r.checked)).toEqual([true, false, false]);
    radios[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.scope(), 'a reason alone never disables').toBe('team');
  });

  it('a reason alone never disables the whole (K-64)', () => {
    const fixture = TestBed.createComponent(Reasoned);
    fixture.componentInstance.locked.set(false);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const all = [...el.querySelector('naif-segmented')!.querySelectorAll('input')];
    expect(all.every((r) => !r.hasAttribute('aria-disabled'))).toBe(true);
    all[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.range()).toBe('week');
  });

  it('a troubled segment carries its status colour (spec §12 filter)', () => {
    const { segments } = setup();
    expect(segments(1)[0].className, 'no tone').not.toMatch(/--(watch|critical)/);
    expect(segments(1)[1].classList).toContain('naif-segmented__segment--warning');
    expect(segments(1)[2].classList).toContain('naif-segmented__segment--critical');
  });

  it('disabled disables every radio natively', () => {
    const { fixture, host, groups, radios } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(radios(0).every((r) => r.disabled)).toBe(true);
    expect(groups[0].classList).toContain('naif-segmented--off');
  });

  it('keeps the type of its values: a number in, a number out (R-38)', () => {
    const fixture = TestBed.createComponent(Typed);
    fixture.detectChanges();
    const radios = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input'),
    ];
    expect(radios.map((r) => r.checked)).toEqual([false, true]);
    radios[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.control.value).toBe(1);
  });

  it('works with a FormControl: reads, writes and disables', () => {
    const { fixture, host, radios } = setup();
    expect(radios(1).map((r) => r.checked)).toEqual([true, false, false]);

    radios(1)[1].click();
    fixture.detectChanges();
    expect(host.control.value).toBe('watch');

    host.control.setValue('critical');
    fixture.detectChanges();
    expect(radios(1).map((r) => r.checked)).toEqual([false, false, true]);

    host.control.disable();
    fixture.detectChanges();
    expect(radios(1).every((r) => r.disabled)).toBe(true);
  });
});

/** UIStruct's segmented (K-61): sizes, block, a segment's own disabled, a count that is the news. */
@Component({
  imports: [NaifSegmented],
  template: `
    <naif-segmented class="sm" ariaLabel="Small" size="sm" [options]="runs" value="all" />
    <naif-segmented class="md" ariaLabel="Medium" [options]="runs" value="all" />
    <naif-segmented class="lg" ariaLabel="Large" size="lg" [options]="runs" [(value)]="run" />
    <naif-segmented class="block" ariaLabel="Block" block [options]="runs" value="all" />
    <naif-segmented class="none" ariaLabel="None" />
  `,
})
class Shaped {
  run = signal<unknown>('all');
  runs: NaifSegmentedOption[] = [
    { value: 'all', label: 'All', count: 214, countLabel: (n) => `${n} runs` },
    { value: 'failed', label: 'Failed', count: 3, countStatus: 'critical' },
    { value: 'paused', label: 'Paused', disabled: true },
  ];
}

describe('NaifSegmented in UIStruct’s shape (K-61)', () => {
  function setup() {
    const fixture = TestBed.createComponent(Shaped);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const seg = (cls: string) => el.querySelector<HTMLElement>(`naif-segmented.${cls}`)!;
    return { fixture, el, seg, host: fixture.componentInstance };
  }

  it('size: sm and lg are the controls’ heights, md keeps the segment’s own', () => {
    const { seg } = setup();
    expect(seg('sm').style.getPropertyValue('--naif-segmented-h')).toBe('var(--nf-control-s)');
    expect(seg('md').style.getPropertyValue('--naif-segmented-h')).toBe('');
    expect(seg('lg').style.getPropertyValue('--naif-segmented-h')).toBe('var(--nf-control-l)');
  });

  it('block stretches; ariaLabel names the group; options may be left out', () => {
    const { seg } = setup();
    expect(seg('block').classList).toContain('naif-segmented--block');
    expect(seg('md').classList).not.toContain('naif-segmented--block');
    expect(seg('md').getAttribute('aria-label')).toBe('Medium');
    expect(seg('none').querySelectorAll('input').length).toBe(0);
  });

  it('a segment’s own disabled is native; the others still choose', () => {
    const { fixture, seg, host } = setup();
    const radios = [...seg('lg').querySelectorAll<HTMLInputElement>('input')];
    expect(radios.map((r) => r.disabled)).toEqual([false, false, true]);
    const labels = [...seg('lg').querySelectorAll('.naif-segmented__segment')];
    expect(labels[2].classList).toContain('naif-segmented__segment--off');
    radios[1].click();
    fixture.detectChanges();
    expect(host.run()).toBe('failed');
  });

  it('countStatus colours the count; countLabel names it', () => {
    const { seg } = setup();
    const counts = [...seg('md').querySelectorAll('.naif-segmented__count')];
    expect(counts[1].classList).toContain('naif-segmented__count--critical');
    expect(counts[1].classList).toContain('naif-segmented__count');
    expect(counts[0].className).toBe('naif-segmented__count');
    const radios = [...seg('md').querySelectorAll('input')];
    expect(radios[0].getAttribute('aria-label')).toBe('All, 214 runs');
    expect(radios[1].getAttribute('aria-label')).toBe('Failed 3');
    expect(radios[2].getAttribute('aria-label')).toBeNull();
  });

  it('isDisabled merges disabled and the form', () => {
    const fixture = TestBed.createComponent(NaifSegmented);
    const segmented = fixture.componentInstance;
    expect(segmented.isDisabled()).toBe(false);
    segmented.setDisabledState(true);
    expect(segmented.isDisabled()).toBe(true);
  });
});

/** Two groups of one name, and names the page writes on the element (K-73). */
@Component({
  imports: [NaifSegmented, NaifField, FormsModule],
  template: `
    <form>
      <naif-segmented class="one" name="mode" [options]="modes" [(ngModel)]="first" />
      <naif-segmented class="two" name="mode" [options]="modes" [(value)]="second" />
    </form>
    <span id="theme-word">Theme</span>
    <naif-segmented class="static" aria-labelledby="theme-word" [options]="modes" />
    <naif-segmented class="bound" [attr.aria-labelledby]="labelId()" [options]="modes" />
    <naif-segmented class="named" [attr.aria-label]="name()" [options]="modes" />
    <naif-field class="field" label="Mode" hint="How it runs">
      <naif-segmented aria-describedby="theme-word" [options]="modes" [(value)]="second" />
    </naif-field>
    <naif-field class="own" label="Mode">
      <naif-segmented aria-labelledby="theme-word" [options]="modes" [(value)]="second" />
    </naif-field>
  `,
})
class Named {
  modes: NaifSegmentedOption<string>[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  first = 'light';
  second = signal<string | null>('dark');
  labelId = signal<string | null>('theme-word');
  name = signal<string | null>('Appearance');
}

describe('NaifSegmented: its name and the page’s (K-73)', () => {
  async function named() {
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const seg = (cls: string) =>
      el.querySelector<HTMLElement>(`.${cls} naif-segmented, naif-segmented.${cls}`)!;
    const radios = (cls: string) => [...seg(cls).querySelectorAll<HTMLInputElement>('input')];
    return { fixture, el, seg, radios, host: fixture.componentInstance };
  }

  it('two groups of one name keep their own radios: checking one leaves the other', async () => {
    const { fixture, radios, host } = await named();
    expect(radios('one')[0].name).not.toBe(radios('two')[0].name);
    expect(radios('one')[0].name.startsWith('mode-'), 'the page’s name, made its own').toBe(true);
    expect(radios('one')[0].checked).toBe(true);
    expect(radios('two')[1].checked).toBe(true);
    radios('one')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.first, 'the form hears its own group').toBe('dark');
    expect(radios('two')[1].checked, 'the other group keeps its check').toBe(true);
    expect(host.second()).toBe('dark');
  });

  it('keeps the page’s aria-labelledby, written or bound', async () => {
    const { fixture, seg, host } = await named();
    expect(seg('static').getAttribute('aria-labelledby')).toBe('theme-word');
    expect(seg('bound').getAttribute('aria-labelledby')).toBe('theme-word');
    host.labelId.set(null);
    fixture.detectChanges();
    expect(seg('bound').hasAttribute('aria-labelledby')).toBe(false);
    host.labelId.set('theme-word');
    fixture.detectChanges();
    expect(seg('bound').getAttribute('aria-labelledby')).toBe('theme-word');
  });

  it('keeps the page’s bound aria-label', async () => {
    const { fixture, seg, host } = await named();
    expect(seg('named').getAttribute('aria-label')).toBe('Appearance');
    host.name.set('Look');
    fixture.detectChanges();
    expect(seg('named').getAttribute('aria-label')).toBe('Look');
  });

  it('in a field: the page’s labelledby wins over the label; its describedby comes first', async () => {
    const { el, seg } = await named();
    expect(seg('own').getAttribute('aria-labelledby')).toBe('theme-word');
    const field = el.querySelector('naif-field.field')!;
    const hint = field.querySelector('.naif-field__hint')!;
    const said = seg('field').getAttribute('aria-describedby')!.split(' ');
    expect(said[0]).toBe('theme-word');
    expect(said).toContain(hint.id);
    expect(seg('field').getAttribute('aria-labelledby'), 'named by the field’s label').toBe(
      field.querySelector('.naif-field__label')!.id,
    );
  });
});
