import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { NaifIcon, NaifTheme, NaifThemeMode } from 'naif';
import { TABS } from './catalog';

/**
 * The showcase is laid out the way Naif lays out a reference: one bar — the
 * mark, the areas of the spec as tabs, the light / dark choice — and under it
 * a single column of plates. No rail, no side list: the page is a sheet of
 * paper ruled once at the top, as a manuscript page is ruled by its cetvel.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, NaifIcon],
  template: `
    <a class="skip" href="#main">İçeriğe geç</a>
    <header class="bar">
      <div class="bar__in">
        <a class="brand" routerLink="/">
          <span class="brand__elif" aria-hidden="true"></span>
          <span class="brand__name">Naif</span>
          <span class="brand__tag" lang="tr">Çizgi dili</span>
        </a>
        <nav class="tabs" aria-label="Bölümler">
          @for (tab of tabs; track tab.id) {
            <a
              class="tab"
              [class.is-active]="tab.id === activeTab()"
              [class.is-pending]="tab.progress === 'pending'"
              [routerLink]="tab.id === 'giris' ? '/' : '/' + tab.id"
              [attr.aria-current]="tab.id === activeTab() ? 'page' : null"
              >{{ tab.label }}</a
            >
          }
        </nav>
        <div class="mode" role="group" aria-label="Tema">
          @for (m of modes; track m.id) {
            <button
              type="button"
              class="mode__opt"
              [class.is-on]="theme.mode() === m.id"
              [attr.aria-pressed]="theme.mode() === m.id"
              (click)="setMode(m.id)"
            >
              <naif-icon [name]="m.icon" [size]="14" />{{ m.label }}
            </button>
          }
        </div>
      </div>
    </header>
    <main id="main" class="main" tabindex="-1">
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
    }
    .skip {
      position: absolute;
      left: 8px;
      top: -48px;
      z-index: 20;
      padding: 6px 10px;
      border: 1px solid var(--nf-line-control);
      background: var(--nf-surface-sheet);
      color: var(--nf-text-primary);
    }
    .skip:focus {
      top: 8px;
    }

    /* The one rule at the top of the page. */
    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--nf-surface-ground);
      box-shadow: inset 0 -1px 0 var(--nf-line-rule);
    }
    .bar__in {
      display: flex;
      align-items: stretch;
      gap: 0 24px;
      max-width: 1440px;
      margin: 0 auto;
      padding: 0 clamp(16px, 3vw, 40px);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 56px;
      color: var(--nf-text-primary);
      text-decoration: none;
      white-space: nowrap;
    }
    /* The mark is an elif: one upright line — the first letter, the line
       every other is measured against. */
    .brand__elif {
      width: 1px;
      height: 22px;
      background: var(--nf-text-primary);
    }
    .brand__name {
      font: var(--nf-type-body);
      font-weight: 600;
    }
    @media (max-width: 1360px) {
      .brand__tag {
        display: none;
      }
    }
    .brand__tag {
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      color: var(--nf-text-tertiary);
    }

    /* Tabs (spec §10): the bar's own rule is inset, so the 2px mark of the
       active tab sits on it and is never clipped by the scroll. */
    .tabs {
      display: flex;
      flex: 1 1 0;
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tab {
      display: inline-flex;
      align-items: center;
      padding: 0 11px;
      font: var(--nf-type-body);
      color: var(--nf-text-secondary);
      text-decoration: none;
      white-space: nowrap;
    }
    .tab:hover {
      color: var(--nf-text-primary);
    }
    .tab.is-pending {
      color: var(--nf-text-tertiary);
    }
    .tab.is-active {
      color: var(--nf-accent);
      font-weight: 500;
      box-shadow: inset 0 -2px 0 var(--nf-accent);
    }
    .tab:focus-visible {
      outline: 1px solid var(--nf-accent);
      outline-offset: -3px;
    }

    /* Light / dark / system: a segmented control (spec §8). */
    .mode {
      display: flex;
      align-self: center;
      height: 30px;
      border: 1px solid var(--nf-line-control);
    }
    .mode__opt {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 0 12px;
      border: 0;
      background: transparent;
      color: var(--nf-text-secondary);
      font: var(--nf-type-meta);
      cursor: pointer;
    }
    .mode__opt + .mode__opt {
      border-left: 1px solid var(--nf-line-frame);
    }
    .mode__opt:hover {
      color: var(--nf-text-primary);
    }
    .mode__opt.is-on {
      color: var(--nf-text-primary);
      font-weight: 500;
      box-shadow: inset 0 -2px 0 var(--nf-text-primary);
    }

    .main {
      display: block;
      background: var(--nf-surface-ground);
    }
    .main:focus {
      outline: none;
    }

    @media (forced-colors: active) {
      .bar {
        border-bottom: 1px solid CanvasText;
      }
      .tab.is-active,
      .mode__opt.is-on {
        text-decoration: underline;
        text-underline-offset: 6px;
      }
      .brand__elif {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
})
export class App {
  protected readonly theme = inject(NaifTheme);
  private readonly router = inject(Router);
  protected readonly tabs = TABS;
  protected readonly modes: { id: NaifThemeMode; label: string; icon: string }[] = [
    { id: 'light', label: 'Açık', icon: 'sun' },
    { id: 'dark', label: 'Koyu', icon: 'moon' },
    { id: 'system', label: 'Sistem', icon: 'monitor' },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly activeTab = computed(() => {
    const segment = this.url().split(/[/#?]/)[1] ?? '';
    return segment || 'giris';
  });

  protected setMode(mode: NaifThemeMode): void {
    this.theme.set(mode);
  }
}
