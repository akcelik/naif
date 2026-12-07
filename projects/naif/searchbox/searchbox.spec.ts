import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifField } from '@akcelik/naif/field';
import { NaifControlSizeDirective } from '@akcelik/naif/core';
import { NaifSearchbox } from './searchbox';

@Component({
  imports: [NaifField, NaifSearchbox],
  template: `<naif-field label="Search VMs" labelHidden>
      <naif-searchbox
        [(value)]="query"
        hint="Ctrl K"
        placeholder="Search VMs"
        (search)="searched.push($event)"
      />
    </naif-field>
    <naif-field label="Command palette" labelHidden>
      <naif-searchbox
        trigger
        hint="Ctrl K"
        ariaLabel="Ctrl or Cmd K"
        (activated)="opened = opened + 1"
      />
    </naif-field>`,
})
class Host {
  query = signal('');
  searched: string[] = [];
  opened = 0;
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('.naif-searchbox__input') as HTMLInputElement;
  const button = el.querySelector('.naif-searchbox__trigger') as HTMLButtonElement;
  const type = (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const key = (k: string) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return { fixture, el, host: fixture.componentInstance, input, button, type, key };
}

describe('NaifSearchbox', () => {
  it('a search input on the field: labelled by it, the lens drawn by the field', () => {
    const { el, input } = setup();
    expect(input.type).toBe('search');
    expect(input.getAttribute('role'), 'said outright, as UIStruct’s is (K-69)').toBe('searchbox');
    expect(el.querySelector(`label[for="${input.id}"]`)?.textContent?.trim()).toBe('Search VMs');
    const plate = input.closest('.naif-field__plate')!;
    expect(plate.querySelector('.naif-field__icon'), 'the field draws the lens').not.toBeNull();
    const button = el.querySelector('.naif-searchbox__trigger')!.closest('.naif-field__plate')!;
    expect(button.querySelector('.naif-field__icon'), 'the button draws its own lens').toBeNull();
  });

  it('the key hint shows until typing; then an × that clears', async () => {
    const { fixture, el, host, input, type } = setup();
    const hint = () => input.parentElement!.querySelector('.naif-searchbox__hint');
    expect(hint()?.textContent).toBe('Ctrl K');
    expect(hint()?.getAttribute('aria-hidden')).toBe('true');
    type('web');
    expect(host.query()).toBe('web');
    expect(hint()).toBeNull();
    const clear = el.querySelector('.naif-searchbox__clear') as HTMLButtonElement;
    expect(clear.getAttribute('aria-label')).toBe('Clear search');
    clear.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.query()).toBe('');
    expect(document.activeElement).toBe(input);
  });

  it('Enter searches; Esc with words clears them and stops there, with none it goes on', () => {
    const { host, type, key, input } = setup();
    type('db-01');
    key('Enter');
    expect(host.searched).toEqual(['db-01']);
    // The input's own native search event is not the output (UIStruct's name, K-60).
    input.dispatchEvent(new Event('search', { bubbles: true }));
    expect(host.searched).toEqual(['db-01']);
    const outer = vi.fn();
    document.addEventListener('keydown', outer);
    expect(key('Escape').defaultPrevented).toBe(true);
    expect(host.query()).toBe('');
    expect(outer).not.toHaveBeenCalled();
    key('Escape');
    document.removeEventListener('keydown', outer);
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it('Esc empties the input at once, before change detection runs', () => {
    const { type, input } = setup();
    type('db-01');
    // No detectChanges: a dialog reads the input's own value on the next Esc.
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(input.value).toBe('');
  });

  it('the button form: named by what it shows first, then the extra words', () => {
    const { host, button } = setup();
    expect(button.getAttribute('aria-label')).toBe('Search Ctrl K, Ctrl or Cmd K');
    expect(button.querySelector('.naif-searchbox__label')?.textContent?.trim()).toBe('Search');
    button.click();
    expect(host.opened).toBe(1);
  });
});

/** Outside a field (K-61): a plate of its own, its own lens, a size. */
@Component({
  imports: [NaifSearchbox, NaifControlSizeDirective],
  template: `
    <naif-searchbox class="own" ariaLabel="Filter hosts" size="lg" [(value)]="query" />
    <div naifControlSize="sm">
      <naif-searchbox class="round" ariaLabel="Filter VMs" />
    </div>
  `,
})
class Alone {
  query = signal('web');
}

describe('NaifSearchbox outside a field (K-61)', () => {
  it('is a plate of its own, with its lens, named by ariaLabel', () => {
    const fixture = TestBed.createComponent(Alone);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const own = el.querySelector('naif-searchbox.own')!;
    expect(own.classList).toContain('naif-alone');
    expect(own.getAttribute('data-naif-size')).toBe('lg');
    expect(own.querySelector('.naif-searchbox__lens')).toBeTruthy();
    expect(own.querySelector('input')!.getAttribute('aria-label')).toBe('Filter hosts');
    expect(own.querySelector('.naif-searchbox__clear'), 'the × for the words').toBeTruthy();
    expect(el.querySelector('naif-searchbox.round')!.getAttribute('data-naif-size')).toBe('sm');
  });

  it('isDisabled merges disabled and the form', () => {
    const fixture = TestBed.createComponent(NaifSearchbox);
    const box = fixture.componentInstance;
    expect(box.isDisabled()).toBe(false);
    box.setDisabledState(true);
    expect(box.isDisabled()).toBe(true);
  });
});
