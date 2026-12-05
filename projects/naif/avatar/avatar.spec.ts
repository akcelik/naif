import { TestBed } from '@angular/core/testing';
import { NaifAvatar } from './avatar';

function build(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(NaifAvatar);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('NaifAvatar', () => {
  it('draws the initials of the name, and is named by it', () => {
    const el = build({ name: 'Ada Lovelace' });
    expect(el.classList).toContain('naif-avatar');
    expect(el.querySelector('.naif-avatar__initials')?.textContent?.trim()).toBe('AL');
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('Ada Lovelace');
    expect(el.getAttribute('data-tone')).toBe('neutral');
    expect(build({ name: 'ops' }).querySelector('.naif-avatar__initials')?.textContent).toBe('OP');
  });

  it('takes its size from sm, md and lg', () => {
    expect(build({ size: 'sm' }).classList).toContain('naif-avatar--sm');
    expect(build({ size: 'lg' }).classList).toContain('naif-avatar--lg');
    const md = build();
    expect(md.classList).not.toContain('naif-avatar--sm');
    expect(md.classList).not.toContain('naif-avatar--lg');
  });

  it('draws an icon instead of initials, and keeps a picture over an icon', () => {
    const icon = build({ name: 'Platform admins', icon: 'users', tone: 'critical' });
    expect(icon.querySelector('naif-icon')).toBeTruthy();
    expect(icon.querySelector('.naif-avatar__initials')).toBeNull();
    expect(icon.getAttribute('data-tone')).toBe('critical');

    const picture = build({ name: 'Ada Lovelace', icon: 'users', src: '/a.png' });
    const img = picture.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.getAttribute('alt'), 'the host carries the name').toBe('');
    expect(picture.querySelector('naif-icon')).toBeNull();
  });

  it('says the presence with the name, and draws its dot', () => {
    const el = build({ name: 'Ada Lovelace', status: 'busy' });
    expect(el.classList).toContain('naif-avatar--busy');
    expect(el.querySelector('.naif-avatar__status')).toBeTruthy();
    expect(el.getAttribute('aria-label')).toBe('Ada Lovelace, busy');
    expect(build({ name: 'Ada' }).querySelector('.naif-avatar__status')).toBeNull();
  });

  it('is decoration when it has no name', () => {
    const el = build({ icon: 'users' });
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-hidden')).toBe('true');
  });

  it("takes UIStruct's accent tones and its shape, and draws neither: the tile stays neutral and square", () => {
    for (const tone of ['accent', 'accent-soft'] as const) {
      const el = build({ name: 'Ada Lovelace', tone });
      expect(el.getAttribute('data-tone')).toBe(tone);
      expect(getComputedStyle(el).backgroundColor).toBe(
        getComputedStyle(build({ name: 'Ada Lovelace' })).backgroundColor,
      );
    }
    const round = build({ name: 'Ada Lovelace', shape: 'circle' });
    expect(round.className).not.toMatch(/circle|square/);
  });
});
