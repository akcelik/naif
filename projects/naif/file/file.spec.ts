import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NaifField } from '@akcelik/naif/field';
import { NaifFile, naifFileAccepted } from './file';

@Component({
  imports: [NaifField, NaifFile, ReactiveFormsModule],
  template: `<naif-field label="Certificate" hint="PEM, up to 64 KB.">
    <naif-file accept=".pem,image/*" multiple [formControl]="files" />
  </naif-field>`,
})
class Host {
  files = new FormControl<File[]>([]);
}

const pem = new File(['x'.repeat(2048)], 'host.pem', { type: 'application/x-pem-file' });
const png = new File(['x'], 'logo.png', { type: 'image/png' });
const exe = new File(['x'], 'setup.exe', { type: 'application/octet-stream' });

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const input = el.querySelector('.naif-file__native') as HTMLInputElement;
  const zone = el.querySelector('.naif-file__zone') as HTMLElement;
  const drop = (files: File[]) => {
    const event = new Event('drop', { cancelable: true }) as DragEvent;
    Object.defineProperty(event, 'dataTransfer', { value: { files } });
    zone.dispatchEvent(event);
    fixture.detectChanges();
  };
  return { fixture, el, input, zone, drop, host: fixture.componentInstance };
}

describe('NaifFile', () => {
  it('holds a file to an accept list', () => {
    expect(naifFileAccepted(pem, '.pem,.pfx')).toBe(true);
    expect(naifFileAccepted(png, 'image/*')).toBe(true);
    expect(naifFileAccepted(exe, '.pem,image/*')).toBe(false);
    expect(naifFileAccepted(exe, '')).toBe(true);
  });

  it('the control is the native file input, named by the field', () => {
    const { el, input } = setup();
    expect(input.type).toBe('file');
    expect(el.querySelector('label')?.getAttribute('for')).toBe(input.id);
    expect(input.accept).toBe('.pem,image/*');
    expect(input.multiple).toBe(true);
    const prompt = el.querySelector('.naif-file__prompt') as HTMLElement;
    expect(input.getAttribute('aria-describedby')).toContain(prompt.id);
    expect(prompt.textContent).toContain('Drag files here or');
  });

  it('a click on the zone opens the picker', () => {
    const { input, zone } = setup();
    const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
    zone.click();
    expect(click).toHaveBeenCalled();
  });

  it('takes the dropped files that fit, lists them with their size, and takes one away', () => {
    const { fixture, el, input, drop, host } = setup();
    drop([pem, exe, png]);
    expect(host.files.value).toEqual([pem, png]);
    const rows = el.querySelectorAll('.naif-file__file');
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('.naif-file__name')?.textContent).toBe('host.pem');
    expect(
      rows[0].querySelector('.naif-file__size')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('2.00 KB');
    const list = el.querySelector('.naif-file__list') as HTMLElement;
    expect(input.getAttribute('aria-describedby')).toContain(list.id);
    const remove = rows[0].querySelector('button') as HTMLButtonElement;
    expect(remove.getAttribute('aria-label')).toContain('host.pem');
    remove.click();
    fixture.detectChanges();
    expect(host.files.value).toEqual([png]);
    expect(document.activeElement).toBe(input);
  });

  it('is off with the form', () => {
    const { fixture, input, drop, host } = setup();
    host.files.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    drop([pem]);
    expect(host.files.value).toEqual([]);
  });
});
