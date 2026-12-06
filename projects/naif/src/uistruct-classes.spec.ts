import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NaifAccordion, NaifAccordionPanel } from '@akcelik/naif/accordion';
import { NaifAlert, NaifAlertActions } from '@akcelik/naif/alert';
import { NaifBadge } from '@akcelik/naif/badge';
import { NaifButton } from '@akcelik/naif/button';
import { NaifCard, NaifCardHeader, NaifCardHeaderNote } from '@akcelik/naif/card';
import { NaifSelect } from '@akcelik/naif/combobox';
import {
  NaifDropdown,
  NaifDropdownItem,
  NaifDropdownItemDescription,
  NaifDropdownItemIcon,
} from '@akcelik/naif/dropdown';
import { ɵnaifForgetWarnings as naifForgetWarnings } from '@akcelik/naif/core';
import { NaifEmptyState } from '@akcelik/naif/empty-state';
import { NaifInput } from '@akcelik/naif/field';
import { NaifFile } from '@akcelik/naif/file';
import { NaifFlow, type NaifFlowNode } from '@akcelik/naif/flow';
import { NaifHero } from '@akcelik/naif/hero';
import { NaifIcon } from '@akcelik/naif/icon';
import { NaifInputOtp } from '@akcelik/naif/input-otp';
import {
  NaifList,
  NaifListItem,
  NaifListItemDescription,
  NaifListItemMeta,
} from '@akcelik/naif/list';
import { NaifLogin } from '@akcelik/naif/login';
import { NaifProgress, type NaifProgressMarker } from '@akcelik/naif/meter';
import { NaifMetricTile } from '@akcelik/naif/metric-tile';
import { NaifStatusDot } from '@akcelik/naif/status-dot';
import { NaifStep, NaifWizard } from '@akcelik/naif/wizard';

/*
 * A UIStruct application's tests, styles and directives reach some of
 * UIStruct's internal classes. After the prefix rename those classes are
 * kept, as second classes, on the Naif element that does the same job
 * (K-69). They are hooks only: no Naif style reads them.
 */

@Component({
  imports: [NaifButton, NaifWizard, NaifStep],
  template: `
    <button naif-button variant="primary" class="primary">Save</button>
    <button naif-button variant="flat" class="flat">Cancel</button>
    <button naif-button variant="link" class="link">All hosts</button>
    <button naif-button class="neutral">Refresh</button>
    <naif-wizard title="New switch" finishLabel="Create switch">
      <naif-step label="General"><p>General body</p></naif-step>
      <naif-step label="Review"><p>Review body</p></naif-step>
    </naif-wizard>
  `,
})
class Buttons {}

@Component({
  imports: [NaifSelect, NaifInputOtp, NaifInput],
  template: `
    <naif-select aria-label="Scope" [options]="options" value="vm" />
    <naif-input-otp aria-label="Code" [groupSize]="3" />
    <naif-input-otp aria-label="Wide code" fill class="filled" />
    <textarea naif-input mono aria-label="Certificate"></textarea>
  `,
})
class Controls {
  readonly options = [
    { value: 'vm', label: 'Virtual machine' },
    { value: 'host', label: 'Host' },
  ];
}

@Component({
  imports: [
    NaifCard,
    NaifCardHeader,
    NaifCardHeaderNote,
    NaifList,
    NaifListItem,
    NaifListItemDescription,
    NaifListItemMeta,
    NaifEmptyState,
    NaifMetricTile,
  ],
  template: `
    <naif-card collapsible>
      <naif-card-header title="Capacity" [level]="3"
        ><span naifCardHeaderNote>2 h</span></naif-card-header
      >
    </naif-card>
    <naif-list>
      <naif-list-item interactive class="row">
        web-01
        <span naifListItemDescription>Above the average</span>
        <span naifListItemMeta>Rack 1</span>
      </naif-list-item>
    </naif-list>
    <naif-empty-state title="No groups yet." description="Create one above." size="sm" />
    <naif-metric-tile label="Alarms" [value]="3" caption="2 critical" captionStatus="critical" />
  `,
})
class Surfaces {}

@Component({
  imports: [
    NaifIcon,
    NaifAccordion,
    NaifAccordionPanel,
    NaifStatusDot,
    NaifHero,
    NaifLogin,
    NaifFlow,
    NaifBadge,
    NaifAlert,
    NaifAlertActions,
  ],
  template: `
    <naif-icon class="alarmed" name="host" badge="warning" mode="maintenance" />
    <naif-icon class="off" name="vm" lifecycle="off" />
    <naif-accordion
      ><naif-accordion-panel title="Storage">Body</naif-accordion-panel></naif-accordion
    >
    <naif-status-dot status="critical" label="Unreachable" />
    <naif-hero heading="Rack 2 is not ready">Two parts are missing.</naif-hero>
    <naif-login layout="full" brandName="Console" />
    <naif-flow layout="fan-out" label="Placement" [nodes]="nodes" [columns]="['Now', 'Lands on']" />
    <naif-badge tone="var(--page-tone)">Backup</naif-badge>
    <naif-alert status="warning">
      Two settings differ.
      <span naifAlertActions><button type="button">Align</button></span>
    </naif-alert>
  `,
})
class Marks {
  readonly nodes: NaifFlowNode[] = [
    { id: 'a', label: 'Rack 3', column: 0 },
    { id: 'b', label: 'Nowhere', column: 1, status: 'critical' },
  ];
}

@Component({
  imports: [NaifMetricTile, NaifProgress, NaifFile],
  template: `
    <naif-metric-tile class="critical" label="Open items" [value]="1" status="critical" />
    <naif-metric-tile class="neutral" label="Passed" [value]="59" caption="of 75" />
    <naif-progress label="Run time" [value]="40" [markers]="markers" />
    <naif-file />
  `,
})
class Attributes {
  readonly markers: NaifProgressMarker[] = [{ value: 60, label: 'Usual' }];
}

@Component({
  imports: [
    NaifDropdown,
    NaifDropdownItem,
    NaifDropdownItemIcon,
    NaifDropdownItemDescription,
    NaifIcon,
  ],
  template: `
    <naif-dropdown>
      <naif-dropdown-item class="with-icon" icon="host">Hosts</naif-dropdown-item>
      <naif-dropdown-item class="own-icon">
        <naif-icon naifDropdownItemIcon name="shield" />
        Backup
        <span naifDropdownItemDescription>Two are late</span>
      </naif-dropdown-item>
    </naif-dropdown>
  `,
})
class Menu {}

function render<T>(type: new () => T): HTMLElement {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe("UIStruct's internal classes as hooks (K-69)", () => {
  it('a button carries its variant; the wizard its title, step names, content and footer', () => {
    const el = render(Buttons);
    expect(el.querySelector('.primary')!.classList).toContain('naif-btn--primary');
    expect(el.querySelector('.flat')!.classList).toContain('naif-btn--flat');
    expect(el.querySelector('.link')!.classList).toContain('naif-btn--link');
    expect(el.querySelector('.neutral')!.className).not.toMatch(/naif-btn--/);

    const wizard = el.querySelector('naif-wizard')!;
    expect(wizard.querySelector('.naif-wiz__vtitle')?.textContent?.trim()).toBe('New switch');
    expect(
      [...wizard.querySelectorAll('.naif-wiz__vlabel')].map((e) => e.textContent?.trim()),
    ).toEqual(['General', 'Review']);
    expect(wizard.querySelector('.naif-wiz__content')?.textContent).toContain('General body');
    // The footer's primary button is Next — what a guard against a double advance looks for.
    const next = wizard.querySelector('.naif-wiz__foot button.naif-btn--primary');
    expect(next?.textContent?.trim()).toBe('Next');
  });

  it("a select's trigger, value and options; an OTP's boxes, separator and fill; a mono input", () => {
    const el = render(Controls);
    const select = el.querySelector('naif-select')!;
    expect(select.querySelector('button.naif-sel__btn')?.getAttribute('role')).toBe('combobox');
    expect(select.querySelector('.naif-sel__btn .naif-sel__value')?.textContent).toContain(
      'Virtual machine',
    );
    expect(
      [...select.querySelectorAll('.naif-sel__opt')].map((o) => o.getAttribute('role')),
    ).toEqual(['option', 'option']);

    const [grouped, filled] = [...el.querySelectorAll('naif-input-otp')];
    expect(grouped.querySelectorAll('input.naif-otp__box').length).toBe(6);
    expect(grouped.querySelectorAll('.naif-otp__sep').length).toBe(1);
    expect(grouped.querySelector('.naif-otp--fill')).toBeNull();
    expect(filled.querySelector('.naif-otp--fill')).not.toBeNull();

    expect(el.querySelector('textarea')!.classList).toContain('naif-control--mono');
  });

  it("a card header's title, end and arrow; a list row's parts; an empty state; a tile's line", () => {
    const el = render(Surfaces);
    expect(el.querySelector('h3.naif-card__htitle')?.textContent?.trim()).toBe('Capacity');
    expect(el.querySelector('.naif-card__hend')?.textContent).toContain('2 h');
    expect(el.querySelector('button.naif-card__collapse')).not.toBeNull();

    const row = el.querySelector('naif-list-item.row')!;
    expect(row.querySelector('button.naif-li__main .naif-li__title')?.textContent?.trim()).toBe(
      'web-01',
    );
    expect(row.querySelector('.naif-li__desc')?.textContent).toContain('Above the average');
    expect(row.querySelector('.naif-li__meta')?.textContent).toContain('Rack 1');

    const empty = el.querySelector('naif-empty-state')!;
    expect(empty.classList).toContain('naif-empty--sm');
    expect(empty.querySelector('.naif-empty__title')?.textContent?.trim()).toBe('No groups yet.');
    expect(empty.querySelector('.naif-empty__desc')?.textContent).toContain('Create one above.');

    const caption = el.querySelector('naif-metric-tile .naif-mt__caption')!;
    expect(caption.classList).toContain('naif-mt__caption--critical');
    expect(caption.textContent).toContain('2 critical');
  });

  it("an icon's marks, a panel's head, a dot, a hero, a login, a flow box, a badge, an alert", () => {
    const el = render(Marks);
    const alarmed = el.querySelector('naif-icon.alarmed')!;
    expect(alarmed.querySelector('.naif-icon__badge.naif-icon__badge--warning')).not.toBeNull();
    expect(alarmed.querySelector('.naif-icon__mode.naif-icon__mode--maintenance')).not.toBeNull();
    expect(el.querySelector('naif-icon.off .naif-icon__badge--off')).not.toBeNull();

    expect(el.querySelector('button.naif-acc__head')?.textContent).toContain('Storage');

    const dot = el.querySelector('naif-status-dot')!;
    expect(dot.classList).toContain('naif-dot--critical');
    expect(dot.querySelector('.naif-dot__sr')?.textContent).toContain('Unreachable');

    expect(el.querySelector('h2.naif-hero__heading')?.textContent?.trim()).toBe(
      'Rack 2 is not ready',
    );
    expect(el.querySelector('naif-login .naif-login__card--full')).not.toBeNull();
    expect(el.querySelector('[data-flow-node="b"]')!.classList).toContain(
      'naif-flow__box--critical',
    );
    expect(el.querySelector('[data-flow-node="a"]')!.classList).toContain(
      'naif-flow__box--neutral',
    );
    expect(el.querySelector('naif-badge')!.classList).toContain('naif-badge--tone');
    expect(el.querySelector('naif-alert .naif-alert__actions button')?.textContent).toBe('Align');
  });

  it("a tile's words, a marker's label, a file zone's name", async () => {
    naifForgetWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(Attributes);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const read = (e: Element) => (e.textContent ?? '').replace(/\s+/g, ' ').trim();

    // The words read whole keep a space between them, as UIStruct's tile's did.
    const critical = el.querySelector('naif-metric-tile.critical')!;
    expect(read(critical.querySelector('.naif-metric-tile__top')!)).toBe('Open items');
    expect(read(el.querySelector('naif-metric-tile.neutral')!)).toBe('Passed 59 of 75');

    expect(el.querySelector('.naif-progress__marker')?.getAttribute('data-marker')).toBe('Usual');

    // Outside a field the zone's prompt names the file input, and nothing warns.
    const input = el.querySelector<HTMLInputElement>('naif-file input[type="file"]')!;
    const prompt = el.querySelector('#' + input.getAttribute('aria-labelledby'))!;
    expect(read(prompt)).toBe('Drag files here or browse');
    expect(input.getAttribute('aria-describedby')).toBeNull();
    expect(
      warn.mock.calls.map((c) => String(c[0])).filter((w) => w.startsWith('[naif-field]')),
    ).toEqual([]);
    warn.mockRestore();
  });

  it("a menu item's lead, words, label and second line", () => {
    const el = render(Menu);
    const plain = el.querySelector('.with-icon')!;
    expect(plain.querySelector('naif-icon.naif-dd__itemlead')).not.toBeNull();
    expect(plain.querySelector('.naif-dd__itemtext > .naif-dd__itemlabel')?.textContent).toContain(
      'Hosts',
    );
    const own = el.querySelector('.own-icon')!;
    expect(own.querySelector('[naifDropdownItemIcon]')!.classList).toContain('naif-dd__itemlead');
    expect(own.querySelector('.naif-dd__itemtext > .naif-dd__itemlabel')?.textContent).toContain(
      'Backup',
    );
    expect(own.querySelector('.naif-dd__itemtext > .naif-dd__itemdesc')?.textContent).toContain(
      'Two are late',
    );
  });
});
