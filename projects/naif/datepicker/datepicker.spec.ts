import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import { NaifField } from '@akcelik/naif/field';
import { NaifTooltips } from '@akcelik/naif/tooltip';
import { NAIF_DP_DOW, NAIF_DP_DOW_FULL, NAIF_DP_MONTHS, naifDpPad } from './calendar';
import { NaifDatepicker } from './datepicker';
import { NaifDatetimePicker } from './datetime-picker';

@Component({
  imports: [NaifField, NaifDatepicker, ReactiveFormsModule],
  template: `<naif-field label="Maintenance starts" required>
    <naif-datepicker [formControl]="day" [weekStart]="1" />
  </naif-field>`,
})
class Host {
  day = new FormControl<string>('2026-03-04');
}

/** The pickers the user may not change, and why (review R-37). */
@Component({
  imports: [NaifField, NaifDatepicker, NaifDatetimePicker],
  template: `<naif-field label="Maintenance starts">
      <naif-datepicker [disabled]="disabled()" disabledReason="Requires Maintenance Admin role" />
    </naif-field>
    <naif-field label="Run the backup at">
      <naif-datetime-picker [disabled]="disabled()" disabledReason="Requires Backup Admin role" />
    </naif-field>`,
})
class Reasoned {
  disabled = signal(true);
}

/** Each picker's input and calendar button, and the datetime picker's two lists. */
function reasoned() {
  const fixture = TestBed.createComponent(Reasoned);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const [date, datetime] = Array.from(el.querySelectorAll<HTMLElement>('naif-field'));
  const parts = (field: HTMLElement) => ({
    input: field.querySelector('input') as HTMLInputElement,
    button: field.querySelector('.naif-datepicker__open') as HTMLButtonElement,
    plate: field.querySelector('.naif-field__plate') as HTMLElement,
  });
  return {
    fixture,
    date: parts(date),
    datetime: parts(datetime),
    lists: Array.from(datetime.querySelectorAll('select')),
  };
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('naif-datepicker input') as HTMLInputElement;
  const button = el.querySelector('.naif-datepicker__open') as HTMLButtonElement;
  const panel = el.querySelector('.naif-datepicker__panel') as HTMLElement;
  const day = (iso: string) =>
    el.querySelector(`.naif-calendar__day[data-iso="${iso}"]`) as HTMLButtonElement;
  const key = (target: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
    );
    fixture.detectChanges();
  };
  return { fixture, el, input, button, panel, day, key, host: fixture.componentInstance };
}

@Component({
  selector: 'app-sized-date',
  imports: [NaifField, NaifDatepicker, NaifControlSizeDirective],
  template: `<naif-field label="One"><naif-datepicker size="sm" /></naif-field>
    <naif-field label="Two" size="lg"><naif-datepicker /></naif-field>
    <div naifControlSize="lg">
      <naif-field label="Three"><naif-datepicker /></naif-field>
    </div>`,
})
class SizedDate {}

@Component({
  selector: 'app-sized-datetime',
  imports: [NaifField, NaifDatetimePicker, NaifControlSizeDirective],
  template: `<naif-field label="One"><naif-datetime-picker size="sm" /></naif-field>
    <naif-field label="Two" size="lg"><naif-datetime-picker /></naif-field>
    <div naifControlSize="lg">
      <naif-field label="Three"><naif-datetime-picker /></naif-field>
    </div>`,
})
class SizedDatetime {}

/** UIStruct's English names, given back to a picker in another language. */
@Component({
  imports: [NaifDatepicker],
  template: `<naif-datepicker
    inline
    value="2026-03-04"
    [monthNames]="months"
    [weekdayNames]="dow"
    [weekdayNamesFull]="full"
  />`,
})
class Named {
  months = NAIF_DP_MONTHS;
  dow = NAIF_DP_DOW;
  full = NAIF_DP_DOW_FULL;
}

describe('NaifDatepicker', () => {
  it('a read-only input named by the field, the day in words, required said', () => {
    const { el, input } = setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.readOnly).toBe(true);
    expect(input.value).toBe('Mar 4, 2026');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(el.querySelector('.naif-field__required')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('the button opens a dialog named by its month; the chosen day is selected', () => {
    const { fixture, button, panel, day } = setup();
    expect(button.getAttribute('aria-label')).toBe('Open calendar');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel.getAttribute('role')).toBe('dialog');
    const title = panel.querySelector(`#${panel.getAttribute('aria-labelledby')}`);
    expect(title?.textContent?.trim()).toBe('March 2026');
    const chosen = day('2026-03-04');
    expect(chosen.getAttribute('role')).toBe('gridcell');
    expect(chosen.getAttribute('aria-selected')).toBe('true');
    expect(chosen.getAttribute('tabindex')).toBe('0');
    expect(chosen.getAttribute('aria-label')).toBe('Wednesday, March 4, 2026');
    expect(panel.querySelector('[role="grid"]')).not.toBeNull();
  });

  it('the week starts where it is told; a column head says the full name', () => {
    const { el } = setup();
    const heads = Array.from(el.querySelectorAll('[role="columnheader"]'));
    expect(heads[0].getAttribute('aria-label')).toBe('Monday');
    expect(heads[6].getAttribute('aria-label')).toBe('Sunday');
  });

  it('the keys move the day; Enter chooses and gives the focus back', async () => {
    const { fixture, input, day, key, host } = setup();
    key(input, 'ArrowDown');
    await fixture.whenStable();
    key(day('2026-03-04'), 'ArrowRight');
    expect(day('2026-03-05').getAttribute('tabindex')).toBe('0');
    key(day('2026-03-05'), 'ArrowDown');
    expect(day('2026-03-12').getAttribute('tabindex')).toBe('0');
    key(day('2026-03-12'), 'Home');
    expect(day('2026-03-09').getAttribute('tabindex')).toBe('0');
    key(day('2026-03-09'), 'End');
    expect(day('2026-03-15').getAttribute('tabindex')).toBe('0');
    key(day('2026-03-15'), 'PageDown');
    expect(day('2026-04-15').getAttribute('tabindex')).toBe('0');
    key(day('2026-04-15'), 'PageUp', { shiftKey: true });
    expect(day('2025-04-15').getAttribute('tabindex')).toBe('0');
    key(day('2025-04-15'), 'Enter');
    expect(host.day.value).toBe('2025-04-15');
    expect(document.activeElement === input || !input.isConnected).toBe(true);
  });

  it('a month on keeps the day, cut to the month’s end', () => {
    const { fixture, button, day, host } = setup();
    host.day.setValue('2026-01-31');
    button.click();
    fixture.detectChanges();
    const next = fixture.nativeElement.querySelector(
      '.naif-calendar__head button:last-child',
    ) as HTMLButtonElement;
    expect(next.getAttribute('aria-label')).toBe('Next month');
    next.click();
    fixture.detectChanges();
    expect(day('2026-02-28').getAttribute('tabindex')).toBe('0');
  });

  it('Esc closes without a change and is not passed on', () => {
    const { fixture, button, day, key, host } = setup();
    button.click();
    fixture.detectChanges();
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    key(day('2026-03-04'), 'Escape');
    document.removeEventListener('keydown', outer);
    expect(outer).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(host.day.value).toBe('2026-03-04');
  });

  it('a press on a day chooses it', () => {
    const { fixture, button, day, host } = setup();
    button.click();
    fixture.detectChanges();
    day('2026-03-20').click();
    fixture.detectChanges();
    expect(host.day.value).toBe('2026-03-20');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('off: the input and the button are disabled, the plate says so', () => {
    const { fixture, el, input, button, host } = setup();
    host.day.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    expect(button.disabled).toBe(true);
    expect(input.getAttribute('aria-disabled'), 'no reason: the native attribute alone').toBeNull();
    expect(el.querySelector('.naif-field__plate')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('a value that is not a date reads as none', () => {
    const { fixture, input, host } = setup();
    host.day.setValue('2026-02-30');
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(input.placeholder).toBe('Select a date');
  });

  it('an empty placeholder says nothing, as UIStruct drew; the date and time picker too (K-73)', () => {
    for (const type of [NaifDatepicker, NaifDatetimePicker]) {
      const fixture = TestBed.createComponent<NaifDatepicker | NaifDatetimePicker>(type);
      fixture.componentRef.setInput('placeholder', '');
      fixture.detectChanges();
      const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
      expect(input.placeholder, type.name).toBe('');
    }
  });
});

@Component({
  imports: [NaifField, NaifDatetimePicker, ReactiveFormsModule],
  template: `<naif-field label="Run the backup at">
    <naif-datetime-picker [formControl]="at" [minuteStep]="15" />
  </naif-field>`,
})
class TimeHost {
  at = new FormControl<string>('2026-03-04T09:07');
}

describe('NaifDatetimePicker', () => {
  function make() {
    const fixture = TestBed.createComponent(TimeHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const [hour, minute] = Array.from(el.querySelectorAll('select')) as HTMLSelectElement[];
    return { fixture, el, hour, minute, host: fixture.componentInstance };
  }

  it('the date, the hour and the minute, each named; an off-step minute stays', () => {
    const { el, hour, minute } = make();
    expect((el.querySelector('input') as HTMLInputElement).value).toBe('Mar 4, 2026');
    expect(hour.getAttribute('aria-label')).toBe('Hour');
    expect(minute.getAttribute('aria-label')).toBe('Minute');
    expect(hour.value).toBe('09');
    expect(Array.from(minute.options).map((o) => o.value)).toEqual(['00', '07', '15', '30', '45']);
    expect(minute.value).toBe('07');
  });

  it('a change of the time makes one value', () => {
    const { fixture, hour, minute, host } = make();
    hour.value = '14';
    hour.dispatchEvent(new Event('change'));
    minute.value = '30';
    minute.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(host.at.value).toBe('2026-03-04T14:30');
  });

  it('a day chosen keeps the time', () => {
    const { fixture, el, host } = make();
    (el.querySelector('.naif-datepicker__open') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('.naif-calendar__day[data-iso="2026-03-10"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(host.at.value).toBe('2026-03-10T09:07');
  });

  it('with no day, a time keeps the value empty', () => {
    const { fixture, hour, host } = make();
    host.at.setValue('');
    fixture.detectChanges();
    hour.value = '10';
    hour.dispatchEvent(new Event('change'));
    expect(host.at.value).toBe('');
  });
});

describe('The date pickers with a reason (R-37)', () => {
  it('keep both triggers focusable, say why and do not open', () => {
    const { fixture, date, datetime } = reasoned();
    const tip = TestBed.inject(NaifTooltips).id;
    for (const { input, button, plate } of [date, datetime]) {
      expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(tip);
      for (const trigger of [input, button]) {
        expect(
          trigger.disabled,
          'never natively disabled: it keeps the focus and the tooltip',
        ).toBe(false);
        trigger.focus();
        expect(document.activeElement).toBe(trigger);
        expect(trigger.getAttribute('aria-disabled')).toBe('true');
      }
      expect(plate.getAttribute('aria-disabled'), 'the plate says so').toBe('true');
      input.click();
      button.click();
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      fixture.detectChanges();
      expect(button.getAttribute('aria-expanded')).toBe('false');
    }
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    for (const { input, button } of [date, datetime]) {
      for (const trigger of [input, button]) {
        expect(trigger.getAttribute('aria-disabled'), 'a reason alone never disables').toBeNull();
      }
      expect(input.getAttribute('aria-describedby') ?? '').not.toContain(tip);
    }
  });

  it('the datetime picker’s hour and minute, after them, stay off', () => {
    const { lists } = reasoned();
    expect(lists.length).toBe(2);
    expect(lists.every((list) => list.disabled)).toBe(true);
  });

  it('takes UIStruct’s size: its own wins, else the field’s, else one round it', () => {
    const fixture = TestBed.createComponent(SizedDate);
    fixture.detectChanges();
    const fields = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-field');
    expect([...fields].map((f) => f.getAttribute('data-naif-size'))).toEqual(['sm', 'lg', 'lg']);
  });

  it('the datetime picker takes UIStruct’s size the same way', () => {
    const fixture = TestBed.createComponent(SizedDatetime);
    fixture.detectChanges();
    const fields = (fixture.nativeElement as HTMLElement).querySelectorAll('naif-field');
    expect([...fields].map((f) => f.getAttribute('data-naif-size'))).toEqual(['sm', 'lg', 'lg']);
  });

  it('UIStruct’s names and pad: the words a picker takes for its own', () => {
    expect(naifDpPad(4)).toBe('04');
    expect(naifDpPad(12)).toBe('12');
    expect(NAIF_DP_MONTHS.length).toBe(12);
    const fixture = TestBed.createComponent(Named);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const heads = Array.from(el.querySelectorAll('[role="columnheader"]'));
    expect(heads.map((h) => h.textContent?.trim())).toEqual(NAIF_DP_DOW);
    expect(heads[0].getAttribute('aria-label')).toBe('Sunday');
    const title = el.querySelector('.naif-calendar__head')?.textContent ?? '';
    expect(NAIF_DP_MONTHS.some((m) => title.includes(m))).toBe(true);
  });
});
