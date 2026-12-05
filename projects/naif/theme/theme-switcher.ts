import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { NaifSegmented, type NaifSegmentedOption } from '@akcelik/naif/segmented';
import { NaifThemeService, type NaifMode } from './theme';

/**
 * The light / dark switch (UIStruct's `StrctThemeSwitcher`), wired to
 * {@link NaifThemeService}: a round segmented of the sun and the moon, the
 * setting's own form (K-33). It shows the theme in effect, so on a system
 * choice the one the system gives is selected; picking one stores it.
 *
 *   <naif-theme-switcher />
 *
 * UIStruct's palette dots are not drawn: Naif has one look, and four dots
 * that change nothing would be a lie. The palette stays in the service.
 */
@Component({
  selector: 'naif-theme-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifSegmented],
  template: `<naif-segmented
    iconOnly
    round
    [ariaLabel]="ariaLabel()"
    [options]="options()"
    [value]="theme.mode()"
    (valueChange)="$event && theme.setMode($event)"
  />`,
  host: { class: 'naif-theme-switcher' },
  styles: [
    `
      .naif-theme-switcher {
        display: inline-flex;
      }
    `,
  ],
})
export class NaifThemeSwitcher {
  protected readonly theme = inject(NaifThemeService);

  /**
   * Where the switcher sits: UIStruct's `header` or `surface`. Taken, not
   * drawn — Naif's header is a sheet like any other, so it reads the same
   * on both.
   */
  readonly tone = input<'header' | 'surface'>('header');
  /** The light button's name (localizable). */
  readonly lightLabel = input('Light');
  /** The dark button's name (localizable). */
  readonly darkLabel = input('Dark');
  /** The group's name, for assistive tech. */
  readonly ariaLabel = input('Theme');

  protected readonly options = computed<NaifSegmentedOption<NaifMode>[]>(() => [
    { value: 'light', label: this.lightLabel(), icon: 'sun' },
    { value: 'dark', label: this.darkLabel(), icon: 'moon' },
  ]);
}
