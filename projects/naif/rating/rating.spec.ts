import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifRating } from './rating';

@Component({
  imports: [NaifField, NaifRating, ReactiveFormsModule],
  template: `<naif-field label="Runbook usefulness" [error]="error()">
      <naif-rating [formControl]="score" />
    </naif-field>
    <naif-rating readonly ariaLabel="Driver quality" [max]="4" [formControl]="quality" />`,
})
class Host {
  error = signal('');
  score = new FormControl(3);
  quality = new FormControl(2);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const groups = el.querySelectorAll<HTMLElement>('[role="radiogroup"]');
  const stars = (g: number) => [...groups[g].querySelectorAll<HTMLButtonElement>('[role="radio"]')];
  return { fixture, el, host: fixture.componentInstance, groups, stars };
}

describe('NaifRating', () => {
  it('is a radio group of star buttons, named by the field, one tab stop on the chosen star', () => {
    const { el, groups, stars } = setup();
    expect(groups[0].getAttribute('aria-label')).toBe('Runbook usefulness');
    expect(el.querySelector('label')?.getAttribute('for')).toBe(groups[0].id);
    const five = stars(0);
    expect(five.length).toBe(5);
    expect(five.map((s) => s.getAttribute('aria-checked'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(five.map((s) => s.tabIndex)).toEqual([-1, -1, 0, -1, -1]);
    expect(five[1].getAttribute('aria-label')).toBe('2 of 5');
    expect(five.filter((s) => s.classList.contains('naif-rating__star--on')).length).toBe(3);
    expect(el.querySelector('.naif-field--bare')).toBeTruthy();
    expect(groups[1].getAttribute('aria-label')).toBe('Driver quality');
    expect(groups[1].getAttribute('aria-readonly')).toBe('true');
  });

  it('chooses with a press; the chosen star again clears to 0', () => {
    const { fixture, host, stars } = setup();
    stars(0)[4].click();
    fixture.detectChanges();
    expect(host.score.value).toBe(5);
    expect(host.score.touched).toBe(true);
    expect(stars(0)[4].tabIndex).toBe(0);
    stars(0)[4].click();
    fixture.detectChanges();
    expect(host.score.value).toBe(0);
    expect(stars(0)[0].tabIndex, 'none chosen: the first holds the stop').toBe(0);
  });

  it('moves the focus with the arrows, round the ends, Home and End', () => {
    const { fixture, stars } = setup();
    document.body.append(fixture.nativeElement);
    try {
      const five = stars(0);
      five[2].focus();
      const key = (k: string) => {
        const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
        (document.activeElement as HTMLElement).dispatchEvent(event);
        return event;
      };
      expect(key('ArrowRight').defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(five[3]);
      key('ArrowDown');
      key('ArrowDown');
      expect(document.activeElement, 'round the end').toBe(five[0]);
      key('ArrowLeft');
      expect(document.activeElement).toBe(five[4]);
      key('Home');
      expect(document.activeElement).toBe(five[0]);
      key('End');
      expect(document.activeElement).toBe(five[4]);
      expect(key('Tab').defaultPrevented).toBe(false);
    } finally {
      fixture.nativeElement.remove();
    }
  });

  it('previews under the pointer, and read only never chooses', () => {
    const { fixture, host, stars } = setup();
    stars(0)[3].dispatchEvent(new PointerEvent('pointerenter'));
    fixture.detectChanges();
    expect(stars(0).filter((s) => s.classList.contains('naif-rating__star--on')).length).toBe(4);
    expect(host.score.value, 'a preview is not a choice').toBe(3);
    stars(1)[3].dispatchEvent(new PointerEvent('pointerenter'));
    stars(1)[3].click();
    fixture.detectChanges();
    expect(host.quality.value).toBe(2);
    expect(stars(1).filter((s) => s.classList.contains('naif-rating__star--on')).length).toBe(2);
  });

  it('is a form control both ways, off and invalid as the form and field say', () => {
    const { fixture, el, host, groups, stars } = setup();
    host.score.setValue(1);
    fixture.detectChanges();
    expect(stars(0)[0].getAttribute('aria-checked')).toBe('true');
    fixture.componentInstance.error.set('Rate it before closing.');
    fixture.detectChanges();
    expect(groups[0].getAttribute('aria-invalid')).toBe('true');
    expect(groups[0].getAttribute('aria-describedby')).toContain(
      el.querySelector('.naif-field__error')!.id,
    );
    host.score.disable();
    fixture.detectChanges();
    expect(stars(0).every((s) => s.disabled)).toBe(true);
    expect(el.querySelector('.naif-field__plate')?.getAttribute('aria-disabled')).toBe('true');
  });
});
