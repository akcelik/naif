# @akcelik/naif — public API

Written by `scripts/api-report.mjs` from the published declarations; do not
edit by hand. `npm run check:package` fails while the package and this record
differ; `npm run api:update` writes it anew. What counts as public, and which
change needs which version, is in the README ("Versioning") and K-35.

## @akcelik/naif

```ts
export * from "@akcelik/naif/core";
export * from "@akcelik/naif/text";
export * from "@akcelik/naif/icon";
export * from "@akcelik/naif/theme";
export * from "@akcelik/naif/glyph";
export * from "@akcelik/naif/button";
export * from "@akcelik/naif/field";
export * from "@akcelik/naif/copy";
export * from "@akcelik/naif/checkbox";
export * from "@akcelik/naif/radio";
export * from "@akcelik/naif/toggle";
export * from "@akcelik/naif/segmented";
export * from "@akcelik/naif/tag";
export * from "@akcelik/naif/badge";
export * from "@akcelik/naif/status-dot";
export * from "@akcelik/naif/meter";
export * from "@akcelik/naif/overlay";
export * from "@akcelik/naif/dropdown";
export * from "@akcelik/naif/split-button";
export * from "@akcelik/naif/combobox";
export * from "@akcelik/naif/modal";
export * from "@akcelik/naif/confirm";
export * from "@akcelik/naif/wizard";
export * from "@akcelik/naif/toast";
export * from "@akcelik/naif/tooltip";
export * from "@akcelik/naif/breadcrumb";
export * from "@akcelik/naif/page-header";
export * from "@akcelik/naif/tabs";
export * from "@akcelik/naif/stat-strip";
export * from "@akcelik/naif/metric-tile";
export * from "@akcelik/naif/alert";
export * from "@akcelik/naif/sheet";
export * from "@akcelik/naif/card";
export * from "@akcelik/naif/object-card";
export * from "@akcelik/naif/description-list";
export * from "@akcelik/naif/property-sheet";
export * from "@akcelik/naif/list";
export * from "@akcelik/naif/code";
export * from "@akcelik/naif/accordion";
export * from "@akcelik/naif/login";
export * from "@akcelik/naif/password";
export * from "@akcelik/naif/number";
export * from "@akcelik/naif/input-otp";
export * from "@akcelik/naif/input-mask";
export * from "@akcelik/naif/file";
export * from "@akcelik/naif/range";
export * from "@akcelik/naif/shell";
export * from "@akcelik/naif/nav";
export * from "@akcelik/naif/loading-line";
export * from "@akcelik/naif/spinner";
export * from "@akcelik/naif/datagrid";
export * from "@akcelik/naif/state-compare";
export * from "@akcelik/naif/ledger";
export * from "@akcelik/naif/tree";
export * from "@akcelik/naif/empty-state";
export * from "@akcelik/naif/chart";
export * from "@akcelik/naif/drawer";
export * from "@akcelik/naif/popover";
export * from "@akcelik/naif/signpost";
export * from "@akcelik/naif/command-palette";
export * from "@akcelik/naif/tour";
export * from "@akcelik/naif/hotkeys";
export * from "@akcelik/naif/announcer";
export * from "@akcelik/naif/validation";
export * from "@akcelik/naif/datepicker";
export * from "@akcelik/naif/time-range";
export * from "@akcelik/naif/tree-select";
export * from "@akcelik/naif/cascade-select";
export * from "@akcelik/naif/chips";
export * from "@akcelik/naif/searchbox";
export * from "@akcelik/naif/inline-edit";
export * from "@akcelik/naif/avatar";
export * from "@akcelik/naif/kbd";
export * from "@akcelik/naif/divider";
export * from "@akcelik/naif/section-header";
export * from "@akcelik/naif/markdown";
export * from "@akcelik/naif/qr";
export * from "@akcelik/naif/media-frame";
export * from "@akcelik/naif/live-indicator";
export * from "@akcelik/naif/hero";
export * from "@akcelik/naif/watermark";
export * from "@akcelik/naif/state-ribbon";
export * from "@akcelik/naif/steps";
export * from "@akcelik/naif/log-viewer";
export * from "@akcelik/naif/table";
export * from "@akcelik/naif/pagination";
export * from "@akcelik/naif/filter-bar";
export * from "@akcelik/naif/transfer";
export * from "@akcelik/naif/reorder";
export * from "@akcelik/naif/status-matrix";
export * from "@akcelik/naif/heatmap";
export * from "@akcelik/naif/change";
export * from "@akcelik/naif/diff";
export * from "@akcelik/naif/timeline";
export * from "@akcelik/naif/format";
export * from "@akcelik/naif/toolbar";
export * from "@akcelik/naif/menubar";
export * from "@akcelik/naif/splitter";
export * from "@akcelik/naif/stack";
export * from "@akcelik/naif/section-menu";
export * from "@akcelik/naif/product-switcher";
export * from "@akcelik/naif/notification-center";
export * from "@akcelik/naif/speed-dial";
export * from "@akcelik/naif/window";
export * from "@akcelik/naif/chat";
export * from "@akcelik/naif/knob";
export * from "@akcelik/naif/rating";
export * from "@akcelik/naif/color-picker";
export * from "@akcelik/naif/flow";
export * from "@akcelik/naif/wiring";
```

## @akcelik/naif/accordion

```ts
export type NaifAccordionPanelVariant = 'boxed' | 'quiet';
@Component
  selector: "naif-accordion"
  content *
export declare class NaifAccordion {
}
@Directive
  selector: "[naifAccordionPanelMeta]"
export declare class NaifAccordionPanelMeta {
}
@Component
  selector: "naif-accordion-panel"
  input title
  input heading
  input level
  input status
  input expanded
  input variant
  input appearance
  output expandedChange (expanded)
  content [naifAccordionPanelMeta]
  content *
export declare class NaifAccordionPanel {
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    readonly heading: import("@angular/core").InputSignal<string | undefined>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly status: import("@angular/core").InputSignal<NaifStatus>;
    readonly expanded: import("@angular/core").ModelSignal<boolean>;
    readonly variant: import("@angular/core").InputSignal<NaifAccordionPanelVariant | undefined>;
    readonly appearance: import("@angular/core").InputSignal<NaifAccordionPanelVariant | undefined>;
    toggle(): void;
}
```

## @akcelik/naif/alert

```ts
export type NaifAlertType = 'info' | 'success' | 'warning' | 'critical';
@Directive
  selector: "[naifAlertActions]"
export declare class NaifAlertActions {
}
@Component
  selector: "naif-alert"
  input status
  input type
  input icon
  input dismissible
  input closable
  input live
  input closeLabel
  input dismissLabel
  input label
  output closed
  content *
  content [naifAlertActions]
export declare class NaifAlert {
    constructor();
    readonly status: import("@angular/core").InputSignal<NaifAlertType | undefined>;
    readonly type: import("@angular/core").InputSignal<NaifAlertType | undefined>;
    readonly icon: import("@angular/core").InputSignal<string | null>;
    readonly dismissible: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly closable: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly dismissLabel: import("@angular/core").InputSignal<string>;
    readonly label: import("@angular/core").InputSignal<string | null>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
}
export interface NaifAlertBarItem {
    id?: string | number;
    text: string;
    type?: NaifAlertType;
}
export declare const NAIF_ALERT_BAR_LABELS: NaifAlertBarLabels;
export declare function provideNaifAlertBarText(text: NaifTextPart<NaifAlertBarLabels>): Provider;
interface Ledger {
    type: NaifAlertType;
    count: number;
    first: number;
    active: boolean;
    label: string;
}
@Component
  selector: "naif-alert-bar"
  input alerts
  input dismissible
  input closable
  input labels
  output dismissed
  output shown
export declare class NaifAlertBar {
    readonly alerts: import("@angular/core").InputSignal<readonly NaifAlertBarItem[]>;
    readonly dismissible: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly closable: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly labels: import("@angular/core").InputSignal<Partial<NaifAlertBarLabels>>;
    readonly dismissed: import("@angular/core").OutputEmitterRef<NaifAlertBarItem>;
    readonly shown: import("@angular/core").OutputEmitterRef<NaifAlertBarItem>;
    constructor();
}
```

## @akcelik/naif/announcer

```ts
export declare class NaifAnnouncer implements OnDestroy {
    constructor();
    announce(message: string, politeness?: 'polite' | 'assertive'): void;
    ngOnDestroy(): void;
}
```

## @akcelik/naif/avatar

```ts
export type NaifAvatarSize = 'sm' | 'md' | 'lg';
export type NaifAvatarStatus = 'none' | 'online' | 'busy' | 'offline';
export type NaifAvatarTone = NaifStatus | 'accent-soft';
@Component
  selector: "naif-avatar"
  input src
  input icon
  input name
  input size
  input status
  input tone
  input shape
export declare class NaifAvatar {
    readonly src: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly name: InputSignal<string>;
    readonly size: InputSignal<NaifAvatarSize>;
    readonly status: InputSignal<NaifAvatarStatus>;
    readonly tone: InputSignal<NaifAvatarTone>;
    readonly shape: InputSignal<"circle" | "square">;
}
```

## @akcelik/naif/badge

```ts
export type NaifBadgeStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';
@Component
  selector: "naif-badge"
  input status
  input solid
  input tone
  input rollup
  input stale
  input asOf
  input label
  content *
export declare class NaifBadge {
    constructor();
    readonly status: InputSignal<NaifBadgeStatus | NaifStatusExtra>;
    readonly solid: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly tone: InputSignal<string>;
    readonly rollup: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly asOf: InputSignal<string | Date | null | undefined>;
    readonly label: InputSignal<string>;
}
```

## @akcelik/naif/breadcrumb

```ts
export interface NaifCrumb {
    label: string;
    href?: string;
    link?: NaifRouterLink;
    queryParams?: Params;
    fragment?: string;
}
@Component
  selector: "naif-breadcrumb-item"
  input current
  input interactive
  output activated
  content *
export declare class NaifBreadcrumbItem {
    readonly current: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
}
type Slot = {
    crumb: NaifCrumb;
    fold?: undefined;
} | {
    crumb?: undefined;
    fold: NaifCrumb[];
};
@Component
  selector: "naif-breadcrumb"
  input items
  input current
  input max
  input aria-label (ariaLabel)
  input regionLabel
  input foldLabel
  content *
export declare class NaifBreadcrumb {
    readonly items: import("@angular/core").InputSignal<readonly NaifCrumb[]>;
    readonly current: import("@angular/core").InputSignal<string>;
    readonly max: import("@angular/core").InputSignal<number>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly regionLabel: import("@angular/core").InputSignal<string>;
    readonly foldLabel: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/button

```ts
export type NaifButtonVariant = 'primary' | 'critical' | 'outline' | 'flat' | 'neutral' | 'link';
export type NaifButtonSize = 'sm' | 'md' | 'lg' | 'mini';
export type NaifButtonReasonPosition = 'top' | 'bottom' | 'left' | 'right';
@Component
  selector: "button[naif-button], a[naif-button]"
  input variant
  input size
  input solid
  input icon
  input iconPosition
  input iconOnly
  input loading
  input disabled
  input disabledReason
  input disabledReasonPosition
  input type
  input block
  content *
export declare class NaifButton {
    readonly variant: InputSignal<NaifButtonVariant>;
    readonly size: InputSignal<NaifButtonSize>;
    readonly solid: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly icon: InputSignal<NaifIconKey | undefined>;
    readonly iconPosition: InputSignal<"end" | "start">;
    readonly iconOnly: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: InputSignal<number | boolean>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: InputSignal<string>;
    readonly disabledReasonPosition: InputSignal<NaifButtonReasonPosition>;
    readonly type: InputSignal<"button" | "reset" | "submit">;
    readonly block: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
@Component
  selector: "naif-button-group"
  input split
  content *
export declare class NaifButtonGroup {
    readonly split: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/card

```ts
export type NaifCardHeaderVariant = 'title' | 'overline';
export type NaifCardHeaderLevel = 2 | 3 | 4 | 5 | 6 | null;
@Component
  selector: "naif-card"
  input status
  input interactive
  input selected
  input dense
  input fill
  input loading
  input collapsible
  input headerToggles
  input collapsed
  output collapsedChange (collapsed)
  content *
export declare class NaifCard {
    readonly status: InputSignal<NaifStatus>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly selected: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly fill: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly headerToggles: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapsed: import("@angular/core").ModelSignal<boolean>;
    toggle(): void;
}
@Directive
  selector: "[naifCardHeaderLeading]"
export declare class NaifCardHeaderLeading {
}
@Directive
  selector: "[naifCardHeaderMeta]"
export declare class NaifCardHeaderMeta {
}
@Directive
  selector: "[naifCardHeaderNote]"
export declare class NaifCardHeaderNote {
}
@Directive
  selector: "[naifCardHeaderActions]"
export declare class NaifCardHeaderActions {
}
@Component
  selector: "naif-card-header"
  input icon
  input title
  input heading
  input variant
  input appearance
  input level
  input wrap
  input collapseLabel
  input expandLabel
  content [naifCardHeaderLeading]
  content [naifCardHeaderMeta]
  content *
  content [naifCardHeaderNote]
  content [naifCardHeaderActions]
export declare class NaifCardHeader {
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly title: InputSignal<string>;
    readonly heading: InputSignal<string>;
    readonly variant: InputSignal<NaifCardHeaderVariant | undefined>;
    readonly appearance: InputSignal<NaifCardHeaderVariant | undefined>;
    readonly level: InputSignal<NaifCardHeaderLevel>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapseLabel: InputSignal<string>;
    readonly expandLabel: InputSignal<string>;
}
@Component
  selector: "naif-card-block"
  content *
export declare class NaifCardBlock {
}
@Component
  selector: "naif-card-footer"
  content *
export declare class NaifCardFooter {
}
@Component
  selector: "naif-card-grid"
  input columns
  content *
export declare class NaifCardGrid {
    readonly columns: import("@angular/core").InputSignalWithTransform<number, unknown>;
}
```

## @akcelik/naif/cascade-select

```ts
export interface NaifCascadeOption {
    label: string;
    value?: unknown;
    children?: readonly NaifCascadeOption[];
}
export declare abstract class NaifCascadeHost {
    abstract pick(value: unknown): void;
    abstract isSelected(value: unknown): boolean;
}
@Component
  selector: "naif-cascade-column"
  input items required
  input submenu
  input focusOnOpen
  input id
  input ariaLabelledby
  input emptyText
  input inline
  output closed
  output close
  output back
export declare class NaifCascadeColumn {
    readonly items: import("@angular/core").InputSignal<readonly NaifCascadeOption[]>;
    readonly submenu: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly focusOnOpen: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly id: import("@angular/core").InputSignal<string>;
    readonly ariaLabelledby: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly close: import("@angular/core").OutputEmitterRef<void>;
    readonly back: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
@Component
  selector: "naif-cascade-select"
  input options
  input placeholder
  input emptyText
  input disabled
  input disabledReason
  input compareWith
  input size
  input inline
export declare class NaifCascadeSelect extends NaifFieldControl implements ControlValueAccessor, NaifCascadeHost {
    readonly options: import("@angular/core").InputSignal<readonly NaifCascadeOption[]>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly compareWith: import("@angular/core").InputSignal<(a: unknown, b: unknown) => boolean>;
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<unknown>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    isSelected(value: unknown): boolean;
    toggle(): void;
    openPanel(): void;
    close(returnFocus?: boolean): void;
    closePanel(): void;
    pick(value: unknown): void;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: unknown) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/change

```ts
@Component
  selector: "naif-change"
  input from
  input to
  input mono
  input label
  input addedLabel
  input removedLabel
  input removedMark
export declare class NaifChange {
    readonly from: import("@angular/core").InputSignal<string>;
    readonly to: import("@angular/core").InputSignal<string>;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<((from: string, to: string) => string) | null>;
    readonly addedLabel: import("@angular/core").InputSignal<((to: string) => string) | null>;
    readonly removedLabel: import("@angular/core").InputSignal<((from: string) => string) | null>;
    readonly removedMark: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/chart

```ts
export type NaifChartTime = Date | number | string;
export interface NaifChartPoint {
    t: NaifChartTime;
    v: number | null;
}
export interface NaifTimedSeries {
    name: string;
    id?: string;
    points: readonly NaifChartPoint[];
    staleFrom?: NaifChartTime | null;
}
export interface NaifChartEvent {
    t: NaifChartTime;
    label: string;
    status?: NaifChartStatus | 'note';
}
export type NaifTimeSeriesType = 'line' | 'bar';
export type NaifChartRange = '24h' | '7d' | '30d';
export type NaifChartUnit = 'percent' | 'bytes' | 'rate' | 'count' | 'duration';
export type NaifChartStatus = 'accent' | 'success' | 'warning' | 'critical';
export declare const NAIF_CHART_RANGES: Readonly<Record<NaifChartRange, {
    span: number;
    bucket: number;
}>>;
export interface NaifChartSample {
    t: number;
    v: number | null;
}
export declare function naifChartNewest(series: readonly (readonly NaifChartSample[])[]): number;
export declare function naifChartStaleFrom(series: readonly (readonly NaifChartSample[])[], interval: number, now: number): number | null;
export interface NaifChartBucket {
    t: number;
    avg: number;
    max: number;
    last: number;
    count: number;
}
export declare function naifChartSample(samples: readonly NaifChartSample[], from: number, to: number, bucket: number): NaifChartBucket[];
export interface NaifChartXY {
    t: number;
    v: number;
}
export declare function naifChartCut(points: readonly NaifChartXY[], threshold: number | null): {
    points: NaifChartXY[];
    over: boolean;
}[];
export interface NaifChartScale {
    max: number;
    step: number;
    ticks: number[];
}
export declare function naifChartNice(max: number): NaifChartScale;
export interface NaifChartCapacityScale {
    max: number;
    ticks: {
        value: number;
        label: string;
    }[];
    unit: string;
}
export declare function naifChartUnitText(unit: string | null | undefined): string;
export declare function naifChartAxis(max: number, unit: NaifChartUnit, locale?: string): NaifChartCapacityScale;
export interface NaifChartText {
    lang: string;
    viewAsTable: string;
    viewAsChart: string;
    now: string;
    range: string;
    ranges: Record<NaifChartRange, string>;
    rangeLong: Record<NaifChartRange, string>;
    last: (range: string) => string;
    buckets: Record<NaifChartRange, string>;
    guardrail: (value: string) => string;
    limit: (value: string) => string;
    scale: (top: string, threshold: string | null) => string;
    maxOf: (bucket: string) => string;
    utc: (time: string) => string;
    aboveGuardrail: string;
    aboveLimit: string;
    aboveThreshold: string;
    staleValue: string;
    noValue: string;
    stale: string;
    loading: string;
    loadingLine: string;
    refreshing: string;
    retry: string;
    refreshingLine: string;
    noData: string;
    time: string;
    name: string;
    value: string;
    avg: string;
    max: string;
    event: string;
    points: string;
    summary: (heading: string, context: string, range: string) => string;
    crosses: (series: string, guardrail: string, time: string) => string;
    stays: (guardrail: string) => string;
    eventAt: (label: string, time: string) => string;
    staleSince: (time: string) => string;
    staleUnknown: string;
    staleSeries: (names: string) => string;
    keys: string;
    ranking: (heading: string, context: string, count: string, noun: string) => string;
    highest: (name: string, value: string) => string;
    overLimit: (count: number, countText: string, limit: string) => string;
    multiples: (heading: string, range: string, count: string, noun: string) => string;
    overThreshold: (names: string[], threshold: string) => string;
    point: (time: string, values: string) => string;
    position: (n: string, of: string) => string;
    sparkline: (latest: string, low: string, high: string) => string;
    donut: (parts: readonly string[]) => string;
    share: (label: string, value: string, percent: string) => string;
    slice: (n: string) => string;
    total: string;
    meanOf: (bucket: string) => string;
    step: (ms: number) => string;
    between: (from: string, to: string) => string;
    stackedNote: string;
    logNote: string;
    brushKeys: (zoom: boolean) => string;
    selected: (from: string, to: string) => string;
    zoomedTo: (window: string) => string;
    zoomedOut: string;
    resetZoom: string;
    chartEmpty: string;
    chartPoints: (count: string, low: string, high: string, latest: string) => string;
    chartSeries: (count: string, parts: readonly string[]) => string;
    latest: (label: string, value: string) => string;
    seriesName: (n: string) => string;
    pointName: (n: string) => string;
    ago: (seconds: string) => string;
}
export declare const NAIF_CHART_TEXT_EN: NaifChartText;
export declare const NAIF_CHART_TEXT: InjectionToken<NaifChartText>;
export declare function provideNaifChartText(text: NaifTextPart<NaifChartText>): Provider;
@Directive
  selector: "[naifChartState]"
export declare class NaifChartState {
}
export type NaifChartInk = 1 | 2 | 3 | 4;
export interface NaifLegendItem {
    label: string;
    value?: string | number;
    status?: NaifStatus;
    ink?: NaifChartInk;
    color?: string;
    shape?: 'square' | 'dot' | 'line' | 'dash';
    muted?: boolean;
    off?: boolean;
    disabled?: boolean;
    disabledReason?: string;
    reason?: string;
    description?: string;
}
@Component
  selector: "naif-legend"
  input items required
  input orientation
  input interactive
  input variant
  input appearance
  output itemToggle
export declare class NaifLegend {
    readonly items: import("@angular/core").InputSignal<readonly NaifLegendItem[]>;
    readonly orientation: import("@angular/core").InputSignal<"horizontal" | "vertical">;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly variant: import("@angular/core").InputSignal<"legend" | "picker" | undefined>;
    readonly appearance: import("@angular/core").InputSignal<"legend" | "picker" | undefined>;
    readonly itemToggle: import("@angular/core").OutputEmitterRef<string>;
}
export type NaifChartType = 'line' | 'area' | 'bar';
export type NaifChartCurve = 'smooth' | 'linear' | 'step';
export type NaifChartSlot = 'chart-1' | 'chart-2' | 'chart-3' | 'chart-4' | 'chart-5' | 'chart-6' | 'chart-7' | 'chart-8';
export type NaifChartColor = NaifChartStatus | NaifChartSlot;
export interface NaifChartSeries {
    data: (number | null)[];
    label?: string;
    color?: NaifChartColor;
    status?: NaifChartStatus;
    area?: boolean;
    curve?: NaifChartCurve;
    dash?: boolean | string;
    lower?: (number | null)[];
    upper?: (number | null)[];
}
export interface NaifChartAnnotation {
    index: number;
    label?: string;
    status?: NaifChartStatus;
    dashed?: boolean;
}
export interface NaifChartThreshold {
    value: number;
    label?: string;
    status?: NaifChartStatus;
    dashed?: boolean;
}
export interface NaifChartSummaryInfo {
    count: number;
    series?: {
        label: string;
        latest: string;
    }[];
    min?: string;
    max?: string;
    latest?: string;
}
interface Pt {
    x: number;
    y: number;
}
interface Stroke$1 {
    key: string;
    d: string;
    cls: string;
}
interface Shape {
    key: string;
    d: string;
    cls: string;
}
interface Drawn {
    label: string;
    ink: NaifChartInk;
    dashed: boolean;
    status: NaifChartStatus | null;
    pts: (Pt | null)[];
    strokes: Stroke$1[];
    shapes: Shape[];
    offset: number;
    data: (number | null)[];
    lower?: (number | null)[];
    upper?: (number | null)[];
}
@Component
  selector: "naif-chart"
  input data
  input series
  input type
  input curve
  input area
  input glow
  input live
  input interval
  input interactive
  input strokeWidth
  input grid
  input dots
  input legend
  input labels
  input xTicks
  input xFormat
  input status
  input height
  input max
  input min
  input yAxis
  input yTicks
  input axisFormat
  input thresholds
  input emptyText
  input agoFormat
  input valueFormat
  input annotations
  input activeIndex
  input brush
  input zoom
  input stacked
  input scale
  input times
  input gapText
  input resetLabel
  input nowLabel
  input summaryFormat
  input ariaLabel
  output hoverIndex
  output brushChange
export declare class NaifChart {
    readonly data: import("@angular/core").InputSignal<(number | null)[]>;
    readonly series: import("@angular/core").InputSignal<NaifChartSeries[] | null>;
    readonly type: import("@angular/core").InputSignal<NaifChartType>;
    readonly curve: import("@angular/core").InputSignal<NaifChartCurve>;
    readonly area: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly glow: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly interval: import("@angular/core").InputSignal<number>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly strokeWidth: import("@angular/core").InputSignal<number | undefined>;
    readonly grid: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly dots: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly legend: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly labels: import("@angular/core").InputSignal<string[]>;
    readonly xTicks: import("@angular/core").InputSignal<number | null>;
    readonly xFormat: import("@angular/core").InputSignal<((label: string, index: number) => string) | null>;
    readonly status: import("@angular/core").InputSignal<NaifChartStatus | null>;
    readonly height: import("@angular/core").InputSignal<number>;
    readonly max: import("@angular/core").InputSignal<number | null>;
    readonly min: import("@angular/core").InputSignal<number | null>;
    readonly yAxis: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly yTicks: import("@angular/core").InputSignal<number>;
    readonly axisFormat: import("@angular/core").InputSignal<((v: number) => string) | null>;
    readonly thresholds: import("@angular/core").InputSignal<NaifChartThreshold[]>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly agoFormat: import("@angular/core").InputSignal<((seconds: number) => string) | null>;
    readonly valueFormat: import("@angular/core").InputSignal<((v: number) => string) | null>;
    readonly annotations: import("@angular/core").InputSignal<NaifChartAnnotation[]>;
    readonly activeIndex: import("@angular/core").InputSignal<number | null>;
    readonly brush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly zoom: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stacked: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly scale: import("@angular/core").InputSignal<"linear" | "log">;
    readonly times: import("@angular/core").InputSignal<(number | Date)[] | null>;
    readonly gapText: import("@angular/core").InputSignal<string | undefined>;
    readonly resetLabel: import("@angular/core").InputSignal<string>;
    readonly nowLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly summaryFormat: import("@angular/core").InputSignal<((info: NaifChartSummaryInfo) => string) | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly hoverIndex: import("@angular/core").OutputEmitterRef<number | null>;
    readonly brushChange: import("@angular/core").OutputEmitterRef<[
        number,
        number
    ] | null>;
    constructor();
    resetZoom(): void;
    toSVG(): string;
    toPNG(scale?: number): Promise<string>;
}
interface ChartTableRow {
    id: number;
    t: number;
    cells: (NaifChartBucket | null)[];
    over: boolean[];
    stale: boolean;
    event: string | null;
}
interface Bar$1 {
    key: string;
    x: number;
    y: number;
    w: number;
    h: number;
    cls: string;
}
interface Stroke {
    key: string;
    d: string;
    cls: string;
    offset: number;
}
interface Mark {
    key: string;
    x: number;
    y: number;
    text: string;
    unit: string;
    cls: string;
    end: boolean;
}
@Component
  selector: "naif-time-series"
  input title
  input level
  input context
  input series
  input unit
  input guardrail
  input guardrailStatus
  input events
  input range
  input ranges
  input now
  input interval
  input staleFrom
  input summary
  input height
  input flush
  input loading
  input scrub
  input table
  input type
  input stacked
  input scale
  input brush
  input zoom
  input zoomed
  input problem
  output rangeChange (range)
  output scrubChange (scrub)
  output tableChange (table)
  output zoomedChange (zoomed)
  output brushChange
  output retry
  content [naifChartState]
export declare class NaifTimeSeries {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly context: import("@angular/core").InputSignal<string>;
    readonly series: import("@angular/core").InputSignal<readonly NaifTimedSeries[]>;
    readonly unit: import("@angular/core").InputSignal<NaifChartUnit>;
    readonly guardrail: import("@angular/core").InputSignal<number | null>;
    readonly guardrailStatus: import("@angular/core").InputSignal<NaifChartStatus>;
    readonly events: import("@angular/core").InputSignal<readonly NaifChartEvent[]>;
    readonly range: import("@angular/core").ModelSignal<NaifChartRange>;
    readonly ranges: import("@angular/core").InputSignal<readonly NaifChartRange[]>;
    readonly now: import("@angular/core").InputSignal<NaifChartTime | null>;
    readonly interval: import("@angular/core").InputSignal<number | null>;
    readonly staleFrom: import("@angular/core").InputSignal<NaifChartTime | null>;
    readonly summary: import("@angular/core").InputSignal<string>;
    readonly height: import("@angular/core").InputSignal<number>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly scrub: import("@angular/core").ModelSignal<number | null>;
    readonly table: import("@angular/core").ModelSignal<boolean>;
    readonly type: import("@angular/core").InputSignal<NaifTimeSeriesType>;
    readonly stacked: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly scale: import("@angular/core").InputSignal<"linear" | "log">;
    readonly brush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly zoom: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly zoomed: import("@angular/core").ModelSignal<readonly [
        number,
        number
    ] | null>;
    readonly brushChange: import("@angular/core").OutputEmitterRef<readonly [
        number,
        number
    ] | null>;
    readonly problem: import("@angular/core").InputSignal<NaifProblem | null>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
export interface NaifBarItem {
    id?: string;
    name: string;
    value: number | null;
}
interface Bar {
    key: string;
    name: string;
    value: number | null;
    text: string;
    unit: string;
    width: number;
    over: boolean;
}
@Component
  selector: "naif-bar-ranking"
  input title
  input level
  input context
  input items
  input limit
  input limitStatus
  input noun
  input summary
  input flush
  input loading
  input stale
  input asOf
  input active
  input table
  input problem
  output activeChange (active)
  output tableChange (table)
  output retry
  content [naifChartState]
export declare class NaifBarRanking {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly context: import("@angular/core").InputSignal<string>;
    readonly items: import("@angular/core").InputSignal<readonly NaifBarItem[]>;
    readonly limit: import("@angular/core").InputSignal<number | null>;
    readonly limitStatus: import("@angular/core").InputSignal<NaifChartStatus>;
    readonly noun: import("@angular/core").InputSignal<string>;
    readonly summary: import("@angular/core").InputSignal<string>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly asOf: import("@angular/core").InputSignal<NaifChartTime | null>;
    readonly active: import("@angular/core").ModelSignal<string | null>;
    readonly table: import("@angular/core").ModelSignal<boolean>;
    readonly problem: import("@angular/core").InputSignal<NaifProblem | null>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
}
interface Cell {
    key: string;
    name: string;
    paths: {
        key: string;
        d: string;
        stale: boolean;
    }[];
    value: string;
    unit: string;
    over: boolean;
    stale: boolean;
}
@Component
  selector: "naif-small-multiples"
  input title
  input level
  input context
  input series
  input unit
  input threshold
  input thresholdStatus
  input range
  input now
  input interval
  input staleFrom
  input noun
  input summary
  input flush
  input loading
  input scrub
  input active
  input table
  input problem
  output scrubChange (scrub)
  output activeChange (active)
  output tableChange (table)
  output retry
  content [naifChartState]
export declare class NaifSmallMultiples {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly context: import("@angular/core").InputSignal<string>;
    readonly series: import("@angular/core").InputSignal<readonly NaifTimedSeries[]>;
    readonly unit: import("@angular/core").InputSignal<NaifChartUnit>;
    readonly threshold: import("@angular/core").InputSignal<number | null>;
    readonly thresholdStatus: import("@angular/core").InputSignal<NaifChartStatus>;
    readonly range: import("@angular/core").InputSignal<NaifChartRange>;
    readonly now: import("@angular/core").InputSignal<NaifChartTime | null>;
    readonly interval: import("@angular/core").InputSignal<number | null>;
    readonly staleFrom: import("@angular/core").InputSignal<NaifChartTime | null>;
    readonly noun: import("@angular/core").InputSignal<string>;
    readonly summary: import("@angular/core").InputSignal<string>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly scrub: import("@angular/core").ModelSignal<number | null>;
    readonly active: import("@angular/core").ModelSignal<string | null>;
    readonly table: import("@angular/core").ModelSignal<boolean>;
    readonly problem: import("@angular/core").InputSignal<NaifProblem | null>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
}
@Component
  selector: "naif-sparkline"
  input data required
  input status
  input area
  input width
  input height
  input ariaLabel
  input unit
  input min
  input max
  input threshold
  input events
  input stale
export declare class NaifSparkline {
    readonly data: import("@angular/core").InputSignal<readonly (number | null)[]>;
    readonly status: import("@angular/core").InputSignal<NaifChartStatus | null>;
    readonly area: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly width: import("@angular/core").InputSignal<number | null>;
    readonly height: import("@angular/core").InputSignal<number>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly unit: import("@angular/core").InputSignal<NaifChartUnit>;
    readonly min: import("@angular/core").InputSignal<number | null>;
    readonly max: import("@angular/core").InputSignal<number | null>;
    readonly threshold: import("@angular/core").InputSignal<number | null>;
    readonly events: import("@angular/core").InputSignal<readonly number[]>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
export interface NaifDonutSegment {
    value: number;
    label?: string;
    status?: NaifStatus;
    ink?: NaifChartInk;
    color?: string;
}
@Component
  selector: "naif-donut"
  input segments required
  input size
  input thickness
  input centerValue
  input centerLabel
  input legend
  input legendPosition
  input keepEmpty
  input gap
  input interactive
export declare class NaifDonut {
    readonly segments: import("@angular/core").InputSignal<readonly NaifDonutSegment[]>;
    readonly size: import("@angular/core").InputSignal<number>;
    readonly thickness: import("@angular/core").InputSignal<number>;
    readonly centerValue: import("@angular/core").InputSignal<string | number>;
    readonly centerLabel: import("@angular/core").InputSignal<string>;
    readonly legend: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly legendPosition: import("@angular/core").InputSignal<"below" | "side">;
    readonly keepEmpty: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly gap: import("@angular/core").InputSignal<number>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/chat

```ts
export type NaifChatAuthor = 'user' | 'assistant' | 'system';
@Directive
  selector: "[naifChatMessageActions]"
export declare class NaifChatMessageActions {
}
@Directive
  selector: "[naifChatAttachment]"
export declare class NaifChatAttachment {
}
@Component
  selector: "naif-chat-thread"
  input loading
  input busy
  input label
  input typingLabel
  input autoScroll
  content *
export declare class NaifChatThread {
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly busy: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: InputSignal<string>;
    readonly typingLabel: InputSignal<string>;
    readonly autoScroll: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
    scrollToEnd(): void;
}
@Component
  selector: "naif-chat-message"
  input author
  input name
  input avatarIcon
  input streaming
  input time
  input timeFormat
  input authorNames
  content *
  content [naifChatAttachment]
  content [naifChatMessageActions]
export declare class NaifChatMessage {
    readonly author: InputSignal<NaifChatAuthor>;
    readonly name: InputSignal<string>;
    readonly avatarIcon: InputSignal<NaifIconKey | ''>;
    readonly streaming: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly time: InputSignal<Date | null>;
    readonly timeFormat: InputSignal<((d: Date) => string) | null>;
    readonly authorNames: InputSignal<Record<NaifChatAuthor, string> | null>;
}
@Component
  selector: "naif-chat-composer"
  input value
  input placeholder
  input label
  input disabled
  input sendDisabled
  input loading
  input busy
  input stopLabel
  input maxRows
  input sendLabel
  output valueChange (value)
  output stop
  output send
export declare class NaifChatComposer {
    readonly value: import("@angular/core").ModelSignal<string>;
    readonly placeholder: InputSignal<string>;
    readonly label: InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly sendDisabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly busy: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stopLabel: InputSignal<string>;
    readonly maxRows: InputSignal<number>;
    readonly sendLabel: InputSignal<string>;
    readonly stop: import("@angular/core").OutputEmitterRef<void>;
    readonly send: import("@angular/core").OutputEmitterRef<string>;
    submit(): void;
}
```

## @akcelik/naif/checkbox

```ts
@Component
  selector: "naif-checkbox"
  input checked
  input indeterminate
  input disabled
  input disabledReason
  input description
  input tabIndex
  input aria-describedby (ownDescribedBy)
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  output checkedChange (checked)
  output indeterminateChange (indeterminate)
  content *
  content [naifControlDescription]
export declare class NaifCheckbox implements ControlValueAccessor {
    readonly checked: import("@angular/core").ModelSignal<boolean>;
    readonly indeterminate: import("@angular/core").ModelSignal<boolean>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly tabIndex: import("@angular/core").InputSignal<number | null>;
    readonly ownDescribedBy: import("@angular/core").InputSignal<string | null | undefined>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    onToggle(event: Event): void;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: boolean) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/chips

```ts
@Component
  selector: "naif-chips"
  input placeholder
  input ariaLabel
  input allowDuplicates
  input disabled
export declare class NaifChips extends NaifFieldControl implements ControlValueAccessor {
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly allowDuplicates: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<string[]>;
    remove(index: number): void;
    writeValue(value: string[] | null): void;
    registerOnChange(fn: (value: string[]) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/code

```ts
@Directive
  selector: "[naifCode]"
  input copyable
  input value
  input wrap
  input copyLabel
export declare class NaifCodeInline {
    readonly copyable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").InputSignal<string>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly copyLabel: import("@angular/core").InputSignal<string>;
    constructor();
}
@Component
  selector: "naif-code"
  input code required
  input title
  input language
  input copyable
  input wrap
  input lineNumbers
  input maxLines
  input maxHeight
  input collapsible
  input collapsed
  input collapseLabel
  input expandLabel
  input ariaLabel
  input regionLabel
  output collapsedChange (collapsed)
export declare class NaifCode {
    readonly code: import("@angular/core").InputSignal<string>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly language: import("@angular/core").InputSignal<string>;
    readonly copyable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly lineNumbers: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly maxLines: import("@angular/core").InputSignal<number | null>;
    readonly maxHeight: import("@angular/core").InputSignal<number | null>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapsed: import("@angular/core").ModelSignal<boolean>;
    readonly collapseLabel: import("@angular/core").InputSignal<string>;
    readonly expandLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly regionLabel: import("@angular/core").InputSignal<string>;
    constructor();
}
```

## @akcelik/naif/color-picker

```ts
export declare const NAIF_COLOR_SWATCHES: readonly string[];
@Component
  selector: "naif-color-picker"
  input size
  input swatches
  input placeholder
  input disabled
  input disabledReason
  input inline
export declare class NaifColorPicker extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly swatches: import("@angular/core").InputSignal<readonly string[]>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<string>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
    pick(color: string): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/combobox

```ts
export interface NaifOption<T = unknown> {
    value: T;
    label: string;
    disabled?: boolean;
    group?: string;
    icon?: NaifIconKey;
    description?: string;
    disabledReason?: string;
}
interface NaifOptionRow<T> {
    key: string;
    header?: string;
    option?: NaifOption<T>;
    index: number;
}
@Component
  selector: "naif-select"
  input options
  input value
  input placeholder
  input ariaLabel
  input listLabel
  input emptyText
  input disabled
  input disabledReason
  input compareWith
  input size
  input filterLabel
  input inline
  output valueChange (value)
export declare class NaifSelect<T = unknown> extends NaifFieldControl implements ControlValueAccessor {
    readonly options: import("@angular/core").InputSignal<readonly NaifOption<T>[]>;
    readonly value: import("@angular/core").ModelSignal<T | null>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly listLabel: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly compareWith: import("@angular/core").InputSignal<(a: T, b: T) => boolean>;
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly filterLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly open: import("@angular/core").WritableSignal<boolean>;
    readonly activeIndex: import("@angular/core").WritableSignal<number>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    constructor();
    isSelected(value: T): boolean;
    toggle(): void;
    openList(start?: 'chosen' | 'chosen-or-last' | 'first' | 'last'): void;
    close(returnFocus?: boolean): void;
    writeValue(value: T | null): void;
    registerOnChange(fn: (value: T | null) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
@Component
  selector: "naif-combobox"
  input options
  input placeholder
  input ariaLabel
  input loading
  input clearable
  input multiple
  input emptyText
  input clearLabel
  input removeLabel
  input allowCustomValue
  input customText
  input disabled
  input compareWith
  input size
export declare class NaifCombobox<T = unknown> extends NaifFieldControl implements ControlValueAccessor {
    readonly options: import("@angular/core").InputSignal<readonly NaifOption<T>[]>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly clearable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly multiple: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly removeLabel: import("@angular/core").InputSignal<string>;
    readonly allowCustomValue: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly customText: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly compareWith: import("@angular/core").InputSignal<(a: T, b: T) => boolean>;
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly query: import("@angular/core").WritableSignal<string>;
    readonly value: import("@angular/core").WritableSignal<T | null>;
    readonly values: import("@angular/core").WritableSignal<T[]>;
    readonly open: import("@angular/core").WritableSignal<boolean>;
    readonly activeIndex: import("@angular/core").WritableSignal<number>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    constructor();
    openList(): void;
    onType(event: Event): void;
    onKeydown(event: KeyboardEvent): void;
    select(option: NaifOption<T>, event: Event): void;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: unknown) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/command-palette

```ts
export type NaifCommandBadgeStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';
export interface NaifCommandItem {
    id: string;
    label: string;
    group?: string;
    section?: string;
    badge?: {
        label: string;
        status?: NaifCommandBadgeStatus;
        tone?: string;
    };
    description?: string;
    icon?: NaifIconKey;
    hint?: string;
    keywords?: string[];
    data?: unknown;
}
export interface NaifCommandMatch {
    score: number;
    by: string | null;
}
export declare function naifCommandMatch(query: string, label: string, keywords?: readonly string[]): NaifCommandMatch | null;
@Component
  selector: "naif-command-palette"
  input items
  input open
  input hotkey
  input placeholder
  input emptyText
  input maxResults
  input filter
  input sectionOrder
  input loading
  input loadingText
  input inline
  input query
  output openChange (open)
  output select
  output picked
  output queryChange (query)
export declare class NaifCommandPalette {
    readonly items: import("@angular/core").InputSignal<NaifCommandItem[]>;
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly hotkey: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly maxResults: import("@angular/core").InputSignal<number>;
    readonly filter: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly sectionOrder: import("@angular/core").InputSignal<readonly string[]>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loadingText: import("@angular/core").InputSignal<string | undefined>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifCommandItem>;
    readonly picked: import("@angular/core").OutputEmitterRef<NaifCommandItem>;
    readonly query: import("@angular/core").ModelSignal<string>;
    constructor();
    close(): void;
}
```

## @akcelik/naif/confirm

```ts
export interface NaifConfirmObject {
    glyph: string;
    name: string;
    context?: string;
}
export type NaifConfirmTone = 'default' | 'critical';
export interface NaifConfirmOptions {
    title: string;
    message: string;
    confirmLabel?: string;
    tone?: NaifConfirmTone;
    objects?: readonly NaifConfirmObject[];
    description?: string;
    typeToConfirm?: string;
    notice?: string;
    cancelLabel?: string;
    opener?: HTMLElement | null;
    colorScheme?: 'light' | 'dark';
}
export interface NaifConfirmRequest extends NaifConfirmOptions {
    resolve(ok: boolean): void;
}
@Component
  selector: "naif-confirm"
  input options required
  input open
  input inline
  input confirmLabel
  input cancelLabel
  input closeLabel
  output openChange (open)
  output answered
export declare class NaifConfirmDialog {
    readonly options: import("@angular/core").InputSignal<NaifConfirmOptions>;
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly confirmLabel: import("@angular/core").InputSignal<string>;
    readonly cancelLabel: import("@angular/core").InputSignal<string>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly answered: import("@angular/core").OutputEmitterRef<boolean>;
    constructor();
    dismiss(): void;
}
export interface NaifConfirmRef {
    readonly result: Promise<boolean>;
    update(changes: Partial<NaifConfirmOptions>): void;
    close(): void;
}
export declare class NaifConfirmService {
    readonly active: Signal<NaifConfirmRequest | null>;
    confirm(options: NaifConfirmOptions): Promise<boolean>;
    settle(result: boolean): void;
    open(options: NaifConfirmOptions): NaifConfirmRef;
}
@Component
  selector: "naif-confirm-outlet"
  input confirmLabel
  input cancelLabel
  input closeLabel
export declare class NaifConfirmOutlet {
    readonly confirmLabel: import("@angular/core").InputSignal<string>;
    readonly cancelLabel: import("@angular/core").InputSignal<string>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    constructor();
}
```

## @akcelik/naif/copy

```ts
@Component
  selector: "naif-copy"
  input text required
  input label
  input ariaLabel
  input copyLabel
  input copiedLabel
  input failedLabel
  output copied
export declare class NaifCopy {
    readonly text: import("@angular/core").InputSignal<string | (() => string)>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly copyLabel: import("@angular/core").InputSignal<string>;
    readonly copiedLabel: import("@angular/core").InputSignal<string>;
    readonly failedLabel: import("@angular/core").InputSignal<string>;
    readonly copied: import("@angular/core").OutputEmitterRef<string>;
    constructor();
    copy(): void;
}
```

## @akcelik/naif/core

```ts
export type NaifRouterLink = string | readonly unknown[] | UrlTree;
export type NaifShellRegion = 'bar' | 'rail' | 'nav' | 'main' | 'tasks' | 'toasts';
export type NaifStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';
export type NaifStatusExtra = 'off' | 'pending' | 'unknown';
export interface NaifThresholds {
    warning?: number;
    critical?: number;
}
export declare const NAIF_STALE: InjectionToken<Signal<boolean>>;
export declare function provideNaifUiStructWriteBack(on?: boolean | (() => boolean)): Provider;
export declare function naifCheckHostInputs(host: HTMLElement, selector: string, owns: Record<string, string>): void;
export declare function naifCheckHostDisplay(host: HTMLElement, selector: string, expected: string): void;
export type NaifTextPart<T> = T extends ((...args: never[]) => unknown) ? T : T extends readonly unknown[] ? T : T extends object ? {
    [K in keyof T]?: NaifTextPart<T[K]>;
} : T;
export type NaifControlSize = 'sm' | 'md' | 'lg';
export declare function naifControlHeight(size: NaifControlSize): string;
export declare function naifIconSize(size: NaifControlSize): string;
@Directive
  selector: "[naifControlSize]"
  input naifControlSize
export declare class NaifControlSizeDirective {
    readonly naifControlSize: import("@angular/core").InputSignalWithTransform<NaifControlSize, "" | NaifControlSize>;
}
@Directive
  selector: "[naifControlDescription]"
export declare class NaifControlDescription {
}
```

## @akcelik/naif/datagrid

```ts
export type NaifDatagridId = string | number;
export type NaifRowId<T = any> = string | ((row: T) => unknown);
export type NaifDatagridStatus = 'muted' | 'accent' | 'warning' | 'critical';
export type NaifDatagridSortDir = 'asc' | 'desc';
export interface NaifDatagridSort {
    key: string;
    dir: NaifDatagridSortDir;
}
export interface NaifDatagridValue {
    value: string;
    unit?: string | null;
}
export interface NaifDatagridColumn<T = any> {
    key: string;
    label: string;
    sortable?: boolean;
    align?: 'start' | 'center' | 'end';
    width?: string;
    resizable?: boolean;
    sticky?: boolean;
    filterable?: boolean;
    filterOptions?: unknown[];
    editable?: boolean;
    editor?: 'text' | 'number' | 'select';
    sortValue?: (row: T) => unknown;
    comparator?: (a: T, b: T) => number;
    exportValue?: (row: T) => unknown;
    keepInPane?: boolean;
    hidden?: boolean;
    editorOptions?: readonly {
        value: unknown;
        label: string;
        disabled?: boolean;
    }[] | ((row: T) => readonly {
        value: unknown;
        label: string;
        disabled?: boolean;
    }[]);
    editorMin?: number;
    editorMax?: number;
    editorStep?: number;
    mono?: boolean;
    muted?: boolean;
    numeric?: boolean;
    emptyText?: string;
    emptyLabel?: string;
    descriptionKey?: string;
    group?: string;
    value?: (row: T) => unknown;
    format?: (value: unknown, row: T) => string | NaifDatagridValue | null | undefined;
    unit?: string;
    description?: (row: T) => string | null | undefined;
    strong?: boolean;
    status?: (row: T) => NaifDatagridStatus | null | undefined;
    meter?: boolean;
    threshold?: number | ((row: T) => number | null | undefined);
    separated?: boolean;
    wrap?: boolean;
    hideable?: boolean;
    labelHidden?: boolean;
}
export type NaifDatagridFilters = Record<string, string | unknown[]>;
export interface NaifDatagridSelection<T = any> {
    enabled?: boolean;
    mode?: 'none' | 'multiple' | 'single';
    column?: 'auto' | 'none';
    rowSelectable?: (row: T) => boolean | string;
    groupSelect?: boolean;
    initial?: readonly unknown[] | null;
}
export interface NaifDatagridPaging {
    mode?: 'pages' | 'more';
    pageSize?: number;
    hasMore?: boolean;
    loadingMore?: boolean;
    moreTotal?: number | null;
    lazy?: boolean;
    total?: number | null;
}
export interface NaifDatagridPane {
    enabled?: boolean;
    listWidth?: string;
    takeoverWidth?: number;
}
export interface NaifDatagridVirtual {
    enabled?: boolean;
    viewportHeight?: number;
    rowHeight?: number;
}
export interface NaifDatagridGrouping {
    by?: string | null;
    groups?: readonly NaifDatagridGroup[] | null;
    showEmpty?: boolean;
    childrenKey?: string | null;
}
export interface NaifDatagridFiltering {
    quick?: boolean;
    fields?: string[] | null;
    align?: 'start' | 'end';
}
export interface NaifDatagridState {
    key?: string | null;
    sync?: boolean;
}
export interface NaifDatagridLazyState {
    page: number;
    pageSize: number;
    sortKey: string | null;
    sortDir: NaifDatagridSortDir;
    filters: NaifDatagridFilters;
    quickFilter: string;
    scope?: string | null;
}
export interface NaifDatagridGroup {
    value: unknown;
    label?: string;
    status?: NaifStatus;
    note?: string;
    collapsed?: boolean;
    count?: number;
}
export interface NaifDatagridColumnState {
    widths?: Record<string, number>;
    hidden?: string[];
    order?: string[];
    sortKey?: string | null;
    sortDir?: 'asc' | 'desc';
}
export interface NaifDatagridCellEdit<T = any> {
    row: T;
    column: NaifDatagridColumn<T>;
    value: string;
    typedValue: unknown;
    previous: unknown;
}
export interface NaifDatagridDefaults {
    maxHeight?: number | 'fill' | null;
    fillMin?: number;
    fit?: 'content' | 'sheet';
    wrap?: 'columns' | 'unless-single-line';
}
export declare const NAIF_DATAGRID_DEFAULTS: InjectionToken<NaifDatagridDefaults>;
export declare function provideNaifDatagridDefaults(defaults: NaifDatagridDefaults): Provider;
export interface NaifDatagridScope<T = any> {
    id: string;
    label: string;
    count?: number;
    status?: 'warning' | 'critical';
    predicate?: (row: T) => boolean;
}
export interface NaifDatagridBulkAction<T = unknown> {
    id: string;
    label: string;
    tone?: 'default' | 'critical';
    disabled?: boolean;
    disabledReason?: string;
    when?: (rows: readonly T[]) => true | string;
}
export interface NaifDatagridBulkEvent {
    id: string;
    ids: unknown[];
}
export interface NaifDatagridSection {
    key: string;
    title: string;
    description?: string;
}
export declare const NAIF_DATAGRID_CLIENT_LIMIT = 500;
export declare function naifDatagridSort<T>(rows: readonly T[], sort: NaifDatagridSort | null, columns: readonly NaifDatagridColumn<T>[], collator: Intl.Collator): T[];
export declare function naifCapacity(bytes: number, locale?: string): NaifDatagridValue;
export interface NaifDatagridLabels {
    row: string;
    rows: string;
    pagination: string;
    selected: string;
    selectAll: string;
    selectRow: string;
    selectRowFor: (id: string, name: string) => string;
    selectAllInGroup: (group: string) => string;
    openDetail: string;
    toggleDetail: string;
    closeDetail: string;
    backToList: string;
    rowActions: string;
    chooseColumns: string;
    refresh: string;
    actions: string;
    filterColumn: string;
    filterPlaceholder: string;
    clearFilter: string;
    editCell: string;
    editCellInstructions: string;
    detailColumn: string;
    expandColumn: string;
    selectColumn: string;
    toggleChildren: string;
    quickFilter: string;
    loadMore: string;
    showing: (shown: number, total?: number) => string;
    resizeColumn: (column: string) => string;
    noMatches: string;
    readFailed: string;
    noMatchesFor: (query: string) => string;
    clearFilters: string;
    pageSelected: (shown: number) => string;
    selectAllCount: (total: number) => string;
    allSelected: (total: number) => string;
    clearSelection: string;
    sortedAscending: (column: string) => string;
    sortedDescending: (column: string) => string;
    sortCleared: string;
    pageOf: (page: number, pages: number) => string;
    rowsMatch: (shown: number, total: number) => string;
}
export interface NaifDatagridText extends NaifDatagridLabels {
    nothingSelected?: string;
    filterBy: string;
    columns: string;
    compactRows: string;
    selection: string;
    rowAt: (place: string) => string;
    actionsFor: (name: string) => string;
    loading: (noun: string) => string;
    loadingLine: (noun: string) => string;
    refreshing: string;
    refreshingLine: string;
    empty: (noun: string) => string;
    noMatch: (noun: string, search: string, filter: string | null) => {
        head: string;
        query: string;
        tail: string;
    };
    rangeOf: (count: string) => string;
    previousPage: string;
    nextPage: string;
    firstPage: string;
    lastPage: string;
    aboveThreshold: (threshold: string) => string;
}
export declare const NAIF_DATAGRID_TEXT_EN: NaifDatagridText;
export declare const NAIF_DATAGRID_TEXT: InjectionToken<NaifDatagridText>;
export declare function provideNaifDatagridText(text: NaifTextPart<NaifDatagridText>): Provider;
export type NaifDatagridEmptyReason = 'empty' | 'no-match';
export interface NaifDatagridEmptyContext {
    $implicit: NaifDatagridEmptyReason;
    reason: NaifDatagridEmptyReason;
    search: string;
    filter: string | null;
    clear: () => void;
}
@Directive
  selector: "ng-template[naifDatagridEmpty]"
export declare class NaifDatagridEmpty {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridEmptyContext;
}
export interface NaifDatagridRowActionContext<T = any> {
    $implicit: T;
    row: T;
    id: unknown;
    name: string;
    label: string;
}
@Directive
  selector: "ng-template[naifDatagridRowAction]"
export declare class NaifDatagridRowAction {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridRowActionContext;
}
export interface NaifDatagridSectionContext<T = any> {
    $implicit: NaifDatagridSection;
    section: NaifDatagridSection;
    rows: T[];
}
@Directive
  selector: "ng-template[naifDatagridSection]"
export declare class NaifDatagridSectionHeader {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifDatagridSectionContext;
}
export interface NaifDatagridGroupView {
    key: unknown;
    label: string;
    count: number;
    collapsed: boolean;
    status?: NaifDatagridGroup['status'];
    note?: string;
}
export interface NaifGroupHeaderContext {
    $implicit: NaifDatagridGroupView;
    group: NaifDatagridGroupView;
    count: number;
}
@Directive
  selector: "ng-template[naifGroupHeader]"
export declare class NaifGroupHeaderDef {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifGroupHeaderContext;
}
export interface NaifRowDetailContext<T = any> {
    $implicit: T;
    row: T;
}
@Directive
  selector: "[naifRowDetail]"
export declare class NaifRowDetailDef {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifRowDetailContext;
}
@Directive
  selector: "[naifDetailPaneTitle]"
export declare class NaifDetailPaneTitle {
}
@Directive
  selector: "[naifDetailPaneMeta]"
export declare class NaifDetailPaneMeta {
}
@Directive
  selector: "[naifDetailPaneActions]"
export declare class NaifDetailPaneActions {
}
@Directive
  selector: "[naifDatagridActionCell]"
  exportAs: naifDatagridActionCell
export declare class NaifDatagridActionCell {
}
@Directive
  selector: "naif-dropdown[naifDatagridRowMenu]"
export declare class NaifDatagridRowMenu {
    constructor();
}
@Directive
  selector: "[naifDatagridActionBar]"
export declare class NaifDatagridActionBar {
}
@Directive
  selector: "[naifDatagridActionBarCaption]"
export declare class NaifDatagridActionBarCaption {
}
@Directive
  selector: "[naifDatagridToolbarEnd]"
export declare class NaifDatagridToolbarEnd {
}
@Directive
  selector: "[naifDatagridFooter]"
export declare class NaifDatagridFooter {
}
interface CellView {
    text: string | null;
    unit: string | null;
    sub: string | null;
    status: NaifDatagridStatus | null;
    meter: number | null;
    threshold: number | null;
    over: boolean;
}
interface ColumnRun<T> {
    group: string | null;
    columns: NaifDatagridColumn<T>[];
}
interface BodyItem<T> {
    key: unknown;
    row?: T;
    group?: NaifDatagridGroupView;
}
interface BodySegment<T> {
    key: string;
    section: NaifDatagridSection | null;
    items: BodyItem<T>[];
    rows: T[];
}
@Component
  selector: "naif-datagrid"
  input columns
  input rows
  input rowId
  input labels
  input caption
  input rowName
  input ariaLabel
  input ariaLabelledby
  input noun
  input dense
  input compact
  input singleLine
  input flush
  input toolbarSize
  input emptyText
  input verticalAlign
  input sortMark
  input rowStatus
  input rowState
  input sections
  input fixedHeader
  input maxHeight (maxHeightInput)
  input fillMin (fillMinInput)
  input minWidth
  input densityToggle
  input loading
  input error
  input problem (problemInput)
  input state
  input columnChooser
  input footerActionsDisabled
  input columnState
  input selection
  input selectedIds
  input selectedId
  input bulkActions
  input rowActions
  input filtering
  input quickFilter
  input filters
  input scopes
  input scope
  input scopeAriaLabel
  input paging (pagingInput)
  input page
  input virtual (virtualInput)
  input expandable
  input pane (paneInput)
  input activeRowId
  input grouping
  input collapsedGroups
  input resizable
  input reorderable
  input editHint
  input interactionMode
  output retry
  output syncChange
  output columnStateChange (columnState)
  output selectedIdsChange (selectedIds)
  output selectedIdChange (selectedId)
  output selectionChange
  output bulkAction
  output rowAction
  output quickFilterChange (quickFilter)
  output filtersChange (filters)
  output scopeChange (scope)
  output pageChange (page)
  output lazyLoad
  output loadMore
  output activeRowIdChange (activeRowId)
  output collapsedGroupsChange (collapsedGroups)
  output cellEdit
  output rowActivate
  content [naifDatagridActionBarCaption]
  content [naifDatagridActionBar]
  content [naifDatagridToolbarEnd]
  content [naifDetailPaneTitle]
  content [naifDetailPaneMeta]
  content [naifDetailPaneActions]
  content [naifDatagridFooter]
export declare class NaifDatagrid<T = any> {
    readonly columns: import("@angular/core").InputSignal<readonly NaifDatagridColumn<T>[]>;
    readonly rows: import("@angular/core").InputSignal<readonly T[]>;
    readonly rowId: import("@angular/core").InputSignal<NaifRowId<T> | null>;
    readonly labels: import("@angular/core").InputSignal<Partial<NaifDatagridLabels>>;
    readonly caption: import("@angular/core").InputSignal<string>;
    readonly rowName: import("@angular/core").InputSignal<((row: T) => string) | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabelledby: import("@angular/core").InputSignal<string>;
    readonly noun: import("@angular/core").InputSignal<string>;
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly compact: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly singleLine: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly toolbarSize: import("@angular/core").InputSignal<"lg" | "md" | "sm" | undefined>;
    readonly emptyText: import("@angular/core").InputSignal<string | null | undefined>;
    readonly verticalAlign: import("@angular/core").InputSignal<"middle" | "top">;
    readonly sortMark: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly rowStatus: import("@angular/core").InputSignal<((row: T) => NaifDatagridStatus | null | undefined) | null>;
    readonly rowState: import("@angular/core").InputSignal<((row: T) => string | null | undefined) | null>;
    readonly sections: import("@angular/core").InputSignal<((row: T) => NaifDatagridSection | null | undefined) | null>;
    readonly fixedHeader: import("@angular/core").InputSignal<boolean | "auto">;
    readonly maxHeightInput: import("@angular/core").InputSignalWithTransform<string | number | null | undefined, string | number | null | undefined>;
    readonly fillMinInput: import("@angular/core").InputSignal<number | null>;
    readonly minWidth: import("@angular/core").InputSignal<string | undefined>;
    readonly densityToggle: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly error: import("@angular/core").InputSignal<string | null>;
    readonly problemInput: import("@angular/core").InputSignal<NaifProblem | null>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
    readonly state: import("@angular/core").InputSignal<NaifDatagridState>;
    readonly syncChange: import("@angular/core").OutputEmitterRef<void>;
    readonly columnChooser: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly footerActionsDisabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly columnState: import("@angular/core").ModelSignal<NaifDatagridColumnState | null>;
    readonly selection: import("@angular/core").InputSignal<NaifDatagridSelection<T>>;
    readonly selectedIds: import("@angular/core").ModelSignal<readonly unknown[] | null>;
    readonly selectedId: import("@angular/core").ModelSignal<unknown>;
    readonly selectionChange: import("@angular/core").OutputEmitterRef<T[]>;
    readonly bulkActions: import("@angular/core").InputSignal<readonly NaifDatagridBulkAction<T>[]>;
    readonly bulkAction: import("@angular/core").OutputEmitterRef<NaifDatagridBulkEvent>;
    readonly rowActions: import("@angular/core").InputSignal<((row: T) => NaifMenuItem[]) | null>;
    readonly rowAction: import("@angular/core").OutputEmitterRef<{
        row: T;
        item: NaifMenuItem;
    }>;
    readonly filtering: import("@angular/core").InputSignal<NaifDatagridFiltering>;
    readonly quickFilter: import("@angular/core").ModelSignal<string>;
    readonly filters: import("@angular/core").ModelSignal<NaifDatagridFilters>;
    readonly scopes: import("@angular/core").InputSignal<readonly NaifDatagridScope<T>[]>;
    readonly scope: import("@angular/core").ModelSignal<string | null>;
    readonly scopeAriaLabel: import("@angular/core").InputSignal<string>;
    readonly pagingInput: import("@angular/core").InputSignal<NaifDatagridPaging | "more" | "pages">;
    readonly page: import("@angular/core").ModelSignal<number>;
    readonly lazyLoad: import("@angular/core").OutputRef<NaifDatagridLazyState>;
    readonly loadMore: import("@angular/core").OutputEmitterRef<void>;
    readonly virtualInput: import("@angular/core").InputSignalWithTransform<boolean | NaifDatagridVirtual, boolean | "" | NaifDatagridVirtual | null | undefined>;
    readonly expandable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly paneInput: import("@angular/core").InputSignalWithTransform<boolean | NaifDatagridPane, boolean | "" | NaifDatagridPane | null | undefined>;
    readonly activeRowId: import("@angular/core").ModelSignal<unknown>;
    readonly grouping: import("@angular/core").InputSignal<NaifDatagridGrouping>;
    readonly collapsedGroups: import("@angular/core").ModelSignal<readonly unknown[]>;
    readonly resizable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly reorderable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly editHint: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly cellEdit: import("@angular/core").OutputEmitterRef<NaifDatagridCellEdit<T>>;
    readonly interactionMode: import("@angular/core").InputSignal<"grid" | "table">;
    readonly rowActivate: import("@angular/core").OutputEmitterRef<T>;
    readonly pageSize: import("@angular/core").Signal<number>;
    readonly total: import("@angular/core").Signal<number | null>;
    readonly virtual: import("@angular/core").Signal<boolean>;
    readonly maxHeight: import("@angular/core").Signal<number | null>;
    readonly sort: import("@angular/core").Signal<NaifDatagridSort | null>;
    readonly shownRows: import("@angular/core").Signal<readonly T[]>;
    constructor();
    sortBy(key: string): void;
    clearFilters(): void;
    toggleColumn(key: string, visible: boolean): void;
    moveColumn(from: string, to: string): void;
    lockedReason(row: T): string | null;
    toggleRow(row: T): void;
    toggleAll(): void;
    selectAllFiltered(): void;
    clearSelection(): void;
    selectSingle(row: T): void;
    toggleGroup(key: unknown): void;
    toggleExpand(row: T): void;
    openDetail(row: T, event?: Event): void;
    closePane(): void;
    toggleTreeRow(row: T): void;
    startEdit(row: T, c: NaifDatagridColumn<T>): void;
    toCSV(): string;
    toXLSX(): Uint8Array;
    downloadXLSX(filename?: string): void;
    downloadCSV(filename?: string): void;
}
```

## @akcelik/naif/datepicker

```ts
@Component
  selector: "naif-datepicker"
  input size
  input placeholder
  input monthNames
  input weekdayNames
  input weekdayNamesFull
  input weekStart
  input prevMonthLabel
  input nextMonthLabel
  input openLabel
  input disabled
  input disabledReason
  input inline
export declare class NaifDatepicker extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly monthNames: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekdayNames: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekdayNamesFull: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekStart: import("@angular/core").InputSignal<number | null>;
    readonly prevMonthLabel: import("@angular/core").InputSignal<string>;
    readonly nextMonthLabel: import("@angular/core").InputSignal<string>;
    readonly openLabel: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<string>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
    shiftMonth(delta: number): void;
    pick(iso: string): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
@Component
  selector: "naif-datetime-picker"
  input size
  input placeholder
  input minuteStep
  input monthNames
  input weekdayNames
  input weekdayNamesFull
  input weekStart
  input prevMonthLabel
  input nextMonthLabel
  input openLabel
  input hourLabel
  input minuteLabel
  input disabled
  input disabledReason
  input inline
export declare class NaifDatetimePicker extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly minuteStep: import("@angular/core").InputSignal<number>;
    readonly monthNames: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekdayNames: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekdayNamesFull: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly weekStart: import("@angular/core").InputSignal<number | null>;
    readonly prevMonthLabel: import("@angular/core").InputSignal<string>;
    readonly nextMonthLabel: import("@angular/core").InputSignal<string>;
    readonly openLabel: import("@angular/core").InputSignal<string>;
    readonly hourLabel: import("@angular/core").InputSignal<string>;
    readonly minuteLabel: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<string>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
export declare const naifDpPad: (n: number) => string;
export declare const NAIF_DP_MONTHS: string[];
export declare const NAIF_DP_DOW: string[];
export declare const NAIF_DP_DOW_FULL: string[];
```

## @akcelik/naif/description-list

```ts
export interface NaifDescItem {
    label: string;
    value?: string | number;
    mono?: boolean;
    muted?: boolean;
}
export type NaifDescAlign = 'between' | 'start' | 'grid';
@Directive
  selector: "[naifDescActions]"
export declare class NaifDescActions {
}
@Component
  selector: "naif-desc, div[naifDesc]"
  input label required
  input mono
  input muted
  input status
  input statusLabel
  input icon
  input description
  input note
  input href
  input routerLink
  input queryParams
  input queryParamsHandling
  input fragment
  input target
  input copyable
  input copyLabel
  input editable
  input value
  input unit
  input hint
  input inputLabel
  input inputmode
  input editLabel
  input saveLabel
  input cancelLabel
  input editing
  output editingChange (editing)
  output saved
  output canceled
  content *
  content [naifDescActions]
export declare class NaifDesc {
    readonly label: InputSignal<string>;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly muted: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly status: InputSignal<NaifStatus | null>;
    readonly statusLabel: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly description: InputSignal<string>;
    readonly note: InputSignal<string>;
    readonly href: InputSignal<string>;
    readonly routerLink: InputSignal<NaifRouterLink | null>;
    readonly queryParams: InputSignal<Params | null>;
    readonly queryParamsHandling: InputSignal<QueryParamsHandling | null>;
    readonly fragment: InputSignal<string>;
    readonly target: InputSignal<string>;
    readonly copyable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly copyLabel: InputSignal<string>;
    readonly editable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: InputSignal<string | number | null | undefined>;
    readonly unit: InputSignal<string>;
    readonly hint: InputSignal<string>;
    readonly inputLabel: InputSignal<string>;
    readonly inputmode: InputSignal<string | null>;
    readonly editLabel: InputSignal<string>;
    readonly saveLabel: InputSignal<string>;
    readonly cancelLabel: InputSignal<string>;
    readonly editing: import("@angular/core").ModelSignal<boolean>;
    readonly saved: import("@angular/core").OutputEmitterRef<string>;
    readonly canceled: import("@angular/core").OutputEmitterRef<void>;
    edit(): void;
}
@Component
  selector: "naif-description-list"
  input items
  input inline
  input align
  input labelWidth
  content *
export declare class NaifDescriptionList implements ɵNaifEditGroup {
    readonly items: InputSignal<readonly NaifDescItem[]>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly align: InputSignal<NaifDescAlign>;
    readonly labelWidth: InputSignal<string | null>;
    readonly editingRow: Signal<NaifDesc | null>;
}
```

## @akcelik/naif/diff

```ts
export interface NaifDiffRow {
    type: 'ctx' | 'add' | 'del';
    oldNo: number | null;
    newNo: number | null;
    text: string;
}
interface ShownRow extends NaifDiffRow {
    kind: 'row';
}
interface FoldRow {
    kind: 'skip';
    count: number;
    startIndex: number;
}
type UnifiedRow = ShownRow | FoldRow;
interface SplitCell {
    type: 'ctx' | 'add' | 'del' | 'empty';
    no: number | null;
    text: string;
}
interface SplitPair {
    kind: 'row';
    left: SplitCell;
    right: SplitCell;
}
type SplitRow = SplitPair | FoldRow;
export declare function naifComputeDiff(before: string, after: string): NaifDiffRow[];
@Component
  selector: "naif-diff"
  input before required
  input after required
  input mode
  input context
  input title
  input language
  input beforeLabel
  input afterLabel
  input copyable
  input copyAfterLabel
  input unchangedLabel
  input maxHeight
export declare class NaifDiff {
    readonly before: import("@angular/core").InputSignal<string>;
    readonly after: import("@angular/core").InputSignal<string>;
    readonly mode: import("@angular/core").InputSignal<"split" | "unified">;
    readonly context: import("@angular/core").InputSignal<number>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly language: import("@angular/core").InputSignal<string>;
    readonly beforeLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly afterLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly copyable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly copyAfterLabel: import("@angular/core").InputSignal<string>;
    readonly unchangedLabel: import("@angular/core").InputSignal<string>;
    readonly maxHeight: import("@angular/core").InputSignal<number | null>;
    constructor();
}
```

## @akcelik/naif/divider

```ts
@Component
  selector: "naif-divider"
  input orientation
  input vertical
  content *
export declare class NaifDivider {
    readonly orientation: import("@angular/core").InputSignal<"horizontal" | "vertical" | undefined>;
    readonly vertical: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/drawer

```ts
@Directive
  selector: "[naifDrawerFooter]"
export declare class NaifDrawerFooter {
}
export type NaifDrawerSide = 'start' | 'end' | 'top' | 'bottom';
export type NaifDrawerSize = 'sm' | 'md' | 'lg';
@Component
  selector: "naif-drawer"
  input open
  input side
  input size
  input title
  input dismissible
  input dismissable
  input ariaLabel
  input closeLabel
  input inline
  output openChange (open)
  content *
  content [naifDrawerFooter]
export declare class NaifDrawer {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly side: import("@angular/core").InputSignal<NaifDrawerSide>;
    readonly size: import("@angular/core").InputSignal<NaifDrawerSize>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly dismissible: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly dismissable: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
    close(): void;
}
```

## @akcelik/naif/dropdown

```ts
export type NaifMenuFocus = 'first' | 'last' | null;
@Component
  selector: "naif-dropdown"
  input align
  input popover
  input popoverLabel
  input focusable
  input id
  input title
  input ariaLabel
  input inline
  input placement
  output opened
  output closed
  content [naifDropdownTrigger]
  content *
export declare class NaifDropdown implements OnDestroy {
    constructor();
    readonly align: InputSignal<"end" | "start">;
    readonly popover: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly popoverLabel: InputSignal<string>;
    readonly focusable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly id: InputSignal<string>;
    readonly title: InputSignal<string>;
    readonly ariaLabel: InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly placement: InputSignal<NaifPlacement>;
    readonly opened: import("@angular/core").OutputEmitterRef<void>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly open: import("@angular/core").Signal<boolean>;
    ngOnDestroy(): void;
    toggle(): void;
    openMenu(): void;
    openFrom(anchor: HTMLElement, focus?: NaifMenuFocus, parent?: NaifDropdown | null): void;
    openAt(opener: HTMLElement, point: {
        x: number;
        y: number;
    }, focus?: NaifMenuFocus): void;
    close(restoreFocus?: boolean): void;
}
@Directive
  selector: "[naifDropdownTrigger]"
  input naifDropdownTrigger (dropdown)
export declare class NaifDropdownTrigger {
    readonly dropdown: InputSignal<"" | NaifDropdown | null | undefined>;
    constructor();
}
@Directive
  selector: "[naifDropdownItemAction]"
export declare class NaifDropdownItemAction {
}
@Directive
  selector: "[naifDropdownItemIcon]"
  input tone
export declare class NaifDropdownItemIcon {
    readonly tone: InputSignal<string>;
}
@Directive
  selector: "[naifDropdownItemLabel]"
export declare class NaifDropdownItemLabel {
}
@Directive
  selector: "[naifDropdownItemDescription]"
export declare class NaifDropdownItemDescription {
}
@Component
  selector: "naif-dropdown-item, a[naifDropdownItem], button[naifDropdownItem]"
  input icon
  input shortcut
  input hint
  input critical
  input disabled
  input disabledReason
  input naifSubmenu
  input selected
  content [naifDropdownItemIcon]
  content [naifDropdownItemLabel]
  content *
  content [naifDropdownItemDescription]
  content [naifDropdownItemAction]
export declare class NaifDropdownItem {
    readonly icon: InputSignal<NaifIconKey | undefined>;
    readonly shortcut: InputSignal<string>;
    readonly hint: InputSignal<string | null | undefined>;
    readonly critical: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: InputSignal<string>;
    readonly naifSubmenu: InputSignal<NaifDropdown | null | undefined>;
    readonly selected: import("@angular/core").InputSignalWithTransform<boolean | null, unknown>;
    constructor();
}
@Component
  selector: "naif-dropdown-group"
  input label
  content *
export declare class NaifDropdownGroup {
    readonly label: InputSignal<string>;
}
@Component
  selector: "naif-dropdown-divider"
export declare class NaifDropdownDivider {
}
export interface NaifMenuItem {
    label?: string;
    icon?: NaifIconKey;
    critical?: boolean;
    disabled?: boolean;
    hint?: string;
    divider?: boolean;
    children?: NaifMenuItem[];
    action?: (data?: unknown) => void;
    data?: unknown;
}
export type NaifMenuPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right-start' | 'left-start';
export interface NaifMenuOpenOptions {
    x?: number;
    y?: number;
    anchor?: Element | DOMRect;
    placement?: NaifMenuPlacement;
    offset?: number;
    items: NaifMenuItem[];
    data?: unknown;
    onSelect?: (item: NaifMenuItem) => void;
}
@Component
  selector: "naif-menu-panel"
  input items required
  input data
  input x
  input y
  input submenu
  input anchorRect
  input placement
  input offset
  output select
  output closed
  output close
  output back
export declare class NaifMenuPanel {
    readonly items: InputSignal<readonly NaifMenuItem[]>;
    readonly data: InputSignal<unknown>;
    readonly x: InputSignal<number>;
    readonly y: InputSignal<number>;
    readonly submenu: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly anchorRect: InputSignal<DOMRect | null>;
    readonly placement: InputSignal<NaifMenuPlacement>;
    readonly offset: InputSignal<number | undefined>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifMenuItem>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly close: import("@angular/core").OutputEmitterRef<void>;
    readonly back: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
@Component
  selector: "naif-submenu"
  input label
  input icon
  content [naifSubmenuLabel]
  content *
export declare class NaifSubmenu {
    readonly label: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | undefined>;
    readonly open: import("@angular/core").WritableSignal<boolean>;
    constructor();
}
export declare class NaifMenuService {
    open(options: NaifMenuOpenOptions): void;
    close(): void;
}
@Directive
  selector: "[naifContextMenu]"
  input naifContextMenu (items) required
  input naifContextMenuData (data)
  output menuSelect
export declare class NaifContextMenuTrigger {
    readonly items: InputSignal<NaifDropdown | readonly NaifMenuItem[] | null | undefined>;
    readonly data: InputSignal<unknown>;
    readonly menuSelect: import("@angular/core").OutputEmitterRef<NaifMenuItem>;
}
```

## @akcelik/naif/empty-state

```ts
export interface NaifEmptyStateText {
    empty: (noun: string) => string;
    noMatch: (noun: string, query: string, filter: string | null) => {
        head: string;
        query: string;
        tail: string;
    };
    clearFilter: string;
    loading: (noun: string) => string;
    loadingLine: (noun: string) => string;
    refreshing: string;
    refreshingLine: string;
    partial: (source: string, since: string) => string;
    stale: (time: string, source: string) => string;
    retryNow: string;
    error: (noun: string) => string;
    retry: string;
    copyDetails: string;
    copied: string;
    request: (id: string) => string;
    denied: (object: string) => string;
    deniedRole: (role: string) => string;
    notfound: (object: string) => string;
    lastKnown: (place: string) => string;
    backTo: (parent: string) => string;
}
export declare const NAIF_EMPTY_STATE_TEXT_EN: NaifEmptyStateText;
export declare const NAIF_EMPTY_STATE_TEXT: InjectionToken<NaifEmptyStateText>;
export declare function provideNaifEmptyStateText(text: NaifTextPart<NaifEmptyStateText>): Provider;
export type NaifEmptyVariant = 'empty' | 'denied' | 'error' | 'notfound' | 'loading';
export type NaifEmptyVariantExtra = 'no-match' | 'refreshing' | 'partial' | 'stale';
export interface NaifProblem {
    kind: 'error' | 'partial';
    description?: string;
    source?: string;
    errorKind?: string;
    requestId?: string;
    retryable?: boolean;
    since?: Date | string | number | null;
    asOf?: Date | string | number | null;
}
interface Part {
    text: string;
    kind: 'words' | 'source' | 'time';
}
interface Moment {
    local: string;
    iso: string;
}
@Component
  selector: "naif-empty-state"
  input variant
  input noun
  input title
  input level
  input titleLevel
  input description
  input icon
  input status
  input tone
  input size
  input query
  input filter
  input source
  input since
  input asOf
  input errorKind
  input requestId
  input retryable
  input object
  input requiredRole
  input lastKnown
  input parent
  input whoCan
  input delayed
  input line
  input live
  output clear
  output retry
  content *
export declare class NaifEmptyState {
    readonly variant: InputSignal<NaifEmptyVariant | NaifEmptyVariantExtra>;
    readonly noun: InputSignal<string>;
    readonly title: InputSignal<string>;
    readonly level: InputSignal<2 | 3 | 4 | 5 | 6 | null | undefined>;
    readonly titleLevel: InputSignal<2 | 3 | 4 | 5 | 6 | null | undefined>;
    readonly description: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly status: InputSignal<NaifStatus | undefined>;
    readonly tone: InputSignal<string>;
    readonly size: InputSignal<"md" | "sm">;
    readonly query: InputSignal<string>;
    readonly filter: InputSignal<string | null>;
    readonly source: InputSignal<string>;
    readonly since: InputSignal<string | number | Date | null>;
    readonly asOf: InputSignal<string | number | Date | null>;
    readonly errorKind: InputSignal<string>;
    readonly requestId: InputSignal<string>;
    readonly retryable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly object: InputSignal<string>;
    readonly requiredRole: InputSignal<string>;
    readonly lastKnown: InputSignal<string>;
    readonly parent: InputSignal<NaifCrumb | null>;
    readonly whoCan: InputSignal<string>;
    readonly delayed: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly line: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly clear: import("@angular/core").OutputEmitterRef<void>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
}
```

## @akcelik/naif/field

```ts
export type NaifFieldElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement;
export interface NaifFieldDefaults {
    density?: 'comfortable' | 'compact';
}
export declare const NAIF_FIELD_DEFAULTS: InjectionToken<NaifFieldDefaults>;
export declare function provideNaifFieldDefaults(defaults: NaifFieldDefaults): Provider;
@Directive
  selector: "[naifFieldPrefix]"
export declare class NaifFieldPrefix {
}
@Directive
  selector: "[naifFieldSuffix]"
export declare class NaifFieldSuffix {
}
@Directive
  selector: "ng-template[naifFieldHint]"
export declare class NaifFieldHint {
}
@Directive
  selector: "[naifFieldValue]"
  input naifFieldValue
export declare class NaifFieldValue {
    readonly naifFieldValue: InputSignal<"" | "control" | "text">;
}
@Directive
  selector: "[naifFieldGroup]"
export declare class NaifFieldGroup {
}
@Directive
  selector: never
  input id (ownId)
  input aria-describedby (ownDescribedBy)
export declare abstract class NaifFieldControl implements AfterViewChecked {
    readonly ownId: InputSignal<string | null | undefined>;
    readonly ownDescribedBy: InputSignal<string | null | undefined>;
    readonly id: Signal<string>;
    constructor();
}
@Component
  selector: "naif-field"
  input label
  input labelHidden
  input hint
  input error
  input unit
  input icon
  input size
  input required
  input validationState
  input layout
  input density (densityInput)
  content [naifFieldPrefix]
  content *
  content [naifFieldSuffix]
export declare class NaifField {
    readonly label: InputSignal<string>;
    readonly labelHidden: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly hint: import("@angular/core").InputSignalWithTransform<string, string | null | undefined>;
    readonly error: import("@angular/core").InputSignalWithTransform<string, string | readonly string[] | null | undefined>;
    readonly unit: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | undefined>;
    readonly size: InputSignal<NaifControlSize | undefined>;
    readonly required: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly validationState: InputSignal<NaifValidationState | null>;
    readonly layout: InputSignal<"inline" | "stacked">;
    readonly densityInput: InputSignal<"comfortable" | "compact" | undefined>;
    readonly density: Signal<"comfortable" | "compact">;
    constructor();
}
@Directive
  selector: "input[naifInput], textarea[naifInput], select[naifInput], input[naif-input], textarea[naif-input], select[naif-input]"
  input size
  input mono
export declare class NaifInput extends NaifFieldControl {
    readonly size: InputSignal<NaifControlSize | undefined>;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
@Component
  selector: "naif-readonly"
  input label required
  input value
  input mono
  input copy
  input copyLabel
  input copiedLabel
  content *
export declare class NaifReadonly {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly value: import("@angular/core").InputSignal<string>;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly copy: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly copyLabel: import("@angular/core").InputSignal<string>;
    readonly copiedLabel: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/file

```ts
export declare function naifFileAccepted(file: File, accept: string): boolean;
@Component
  selector: "naif-file"
  input multiple
  input accept
  input disabled
  input dropLabel
  input browseLabel
  input removeLabel
export declare class NaifFile extends NaifFieldControl implements ControlValueAccessor {
    readonly multiple: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly accept: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly dropLabel: import("@angular/core").InputSignal<string>;
    readonly browseLabel: import("@angular/core").InputSignal<string>;
    readonly removeLabel: import("@angular/core").InputSignal<string>;
    readonly files: import("@angular/core").WritableSignal<File[]>;
    readonly dragging: import("@angular/core").WritableSignal<boolean>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    onSelect(event: Event): void;
    onDragOver(event: DragEvent): void;
    onDrop(event: DragEvent): void;
    remove(file: File): void;
    writeValue(value: File[] | null): void;
    registerOnChange(fn: (value: File[]) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/filter-bar

```ts
export interface NaifFilterChip {
    id: string;
    label: string;
    data?: unknown;
}
@Component
  selector: "naif-filter-bar"
  input query
  input filters
  input count
  input placeholder
  input countLabel
  input clearLabel
  input removeLabel
  output queryChange (query)
  output search
  output removed
  output cleared
  content *
export declare class NaifFilterBar {
    readonly query: import("@angular/core").ModelSignal<string>;
    readonly filters: import("@angular/core").InputSignal<NaifFilterChip[]>;
    readonly count: import("@angular/core").InputSignal<number | null>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly countLabel: import("@angular/core").InputSignal<string>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly removeLabel: import("@angular/core").InputSignal<string>;
    readonly search: import("@angular/core").OutputEmitterRef<string>;
    readonly removed: import("@angular/core").OutputEmitterRef<NaifFilterChip>;
    readonly cleared: import("@angular/core").OutputEmitterRef<void>;
}
```

## @akcelik/naif/flow

```ts
@Directive
  selector: "ng-template[naifFlowNode]"
export declare class NaifFlowNodeTemplate {
}
export interface NaifFlowEdge {
    from: string;
    to: string;
    status?: NaifStatus;
    style?: 'solid' | 'dashed';
    animated?: boolean;
    label?: string;
}
export interface NaifFlowColumn {
    heading: string;
    emptyText?: string;
}
export interface NaifFlowNode {
    id: string;
    label: string;
    sublabel?: string;
    role?: string;
    status?: NaifStatus;
    icon?: NaifIconKey;
    column?: number;
    emphasis?: 'border' | 'surface';
    data?: unknown;
}
export type NaifFlowDirection = 'forward' | 'reverse' | 'both';
export type NaifFlowOrientation = 'horizontal' | 'vertical';
interface FlowEdgePath {
    key: string;
    from: string;
    to: string;
    d: string;
    status: string;
    dashed: boolean;
    animated: boolean;
}
interface FlowEdgeTag {
    key: string;
    from: string;
    to: string;
    text: string;
    status: string;
    x: number;
    y: number;
    max: number;
}
interface FlowAnchor {
    key: string;
    from: string;
    to: string;
    x: number;
    y: number;
    status: string;
}
@Component
  selector: "naif-flow"
  input nodes
  input live
  input direction
  input label
  input status
  input orientation
  input layout
  input edges
  input columns
  input navigable
  input selected
  input isolate
  output nodeActivate
  output selectedChange (selected)
export declare class NaifFlow {
    readonly nodes: import("@angular/core").InputSignal<readonly NaifFlowNode[]>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly direction: import("@angular/core").InputSignal<NaifFlowDirection>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly status: import("@angular/core").InputSignal<NaifStatus | null>;
    readonly orientation: import("@angular/core").InputSignal<NaifFlowOrientation>;
    readonly layout: import("@angular/core").InputSignal<"chain" | "fan-out" | "tree">;
    readonly edges: import("@angular/core").InputSignal<readonly NaifFlowEdge[] | null>;
    readonly columns: import("@angular/core").InputSignal<readonly (string | NaifFlowColumn)[] | null>;
    readonly navigable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly nodeActivate: import("@angular/core").OutputEmitterRef<NaifFlowNode>;
    readonly selected: import("@angular/core").ModelSignal<string | null>;
    readonly isolate: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
```

## @akcelik/naif/format

```ts
export declare function naifRate(bitsPerSecond: number, locale?: string): NaifDatagridValue;
export declare function naifSi(value: number, locale?: string, unit?: string): NaifDatagridValue;
export declare function naifSaid(parts: NaifDatagridValue | readonly NaifDatagridValue[]): string;
export declare function naifFormatBytes(bytes: number, options?: {
    binary?: boolean;
    digits?: number;
    locale?: string;
}): string;
export declare function naifFormatRate(bitsPerSecond: number, options?: {
    digits?: number;
    locale?: string;
}): string;
export declare function naifFormatDuration(ms: number, options?: {
    maxUnits?: number;
    locale?: string;
}): string;
export declare function naifFormatSi(value: number, options?: {
    digits?: number;
    unit?: string;
    locale?: string;
}): string;
@Pipe("naifBytes")
export declare class NaifBytesPipe implements PipeTransform {
    transform(bytes: number | null | undefined, binary?: boolean, digits?: number): string;
}
@Pipe("naifCapacity")
export declare class NaifCapacityPipe implements PipeTransform {
    transform(bytes: number | null | undefined): string;
}
@Pipe("naifRate")
export declare class NaifRatePipe implements PipeTransform {
    transform(bitsPerSecond: number | null | undefined, digits?: number): string;
}
@Pipe("naifDuration")
export declare class NaifDurationPipe implements PipeTransform {
    transform(ms: number | null | undefined, maxUnits?: number): string;
}
@Pipe("naifSi")
export declare class NaifSiPipe implements PipeTransform {
    transform(value: number | null | undefined, unit?: string, digits?: number): string;
}
```

## @akcelik/naif/glyph

```ts
export type NaifKind = 'cluster' | 'host' | 'vm' | 'csv' | 'vg' | 'datacenter' | 'vswitch';
export declare const NAIF_KINDS: Readonly<Record<NaifKind, {
    icon: NaifIconName;
    label: string;
}>>;
@Component
  selector: "naif-glyph"
  input kind
  input icon
  input size
export declare class NaifGlyph {
    readonly kind: InputSignal<NaifKind | null>;
    readonly icon: InputSignal<NaifIconKey | null>;
    readonly size: InputSignal<"lg" | "md">;
}
```

## @akcelik/naif/heatmap

```ts
export interface NaifHeatmapCell {
    row: string;
    col: string;
    value: number;
}
export interface NaifHeatmapSummaryInfo {
    rows: number;
    cols: number;
    min: number;
    max: number;
}
export type NaifHeatmapStatus = 'accent' | 'success' | 'warning' | 'critical';
type Tone = 'none' | 'zero' | 'l1' | 'l2' | 'l3' | 'l4' | 'success' | 'warning' | 'critical';
interface CellView {
    key: string;
    row: string;
    col: string;
    r: number;
    c: number;
    value: number | undefined;
    tone: Tone;
    tip: string;
}
@Component
  selector: "naif-heatmap"
  input data
  input rows
  input cols
  input max
  input colLabelEvery
  input colLabel
  input valueFormat
  input thresholds
  input status
  input emptyText
  input ariaLabel
  input summaryFormat
  input cellHeight
  input gap
  input rowLabelWidth
export declare class NaifHeatmap {
    readonly data: import("@angular/core").InputSignal<NaifHeatmapCell[]>;
    readonly rows: import("@angular/core").InputSignal<string[] | null>;
    readonly cols: import("@angular/core").InputSignal<string[] | null>;
    readonly max: import("@angular/core").InputSignal<number | null>;
    readonly colLabelEvery: import("@angular/core").InputSignal<number>;
    readonly colLabel: import("@angular/core").InputSignal<((col: string, index: number) => string) | null>;
    readonly valueFormat: import("@angular/core").InputSignal<((value: number, row: string, col: string) => string) | null>;
    readonly thresholds: import("@angular/core").InputSignal<NaifThresholds | null>;
    readonly status: import("@angular/core").InputSignal<NaifHeatmapStatus>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly summaryFormat: import("@angular/core").InputSignal<((info: NaifHeatmapSummaryInfo) => string) | null>;
    readonly cellHeight: import("@angular/core").InputSignal<number>;
    readonly gap: import("@angular/core").InputSignal<number>;
    readonly rowLabelWidth: import("@angular/core").InputSignal<number>;
}
```

## @akcelik/naif/hero

```ts
@Directive
  selector: "[naifHeroMeta]"
export declare class NaifHeroMeta {
}
@Directive
  selector: "[naifHeroActions]"
export declare class NaifHeroActions {
}
@Component
  selector: "naif-hero"
  input status
  input icon
  input title
  input heading
  input dense
  input live
  content *
  content [naifHeroMeta]
  content [naifHeroActions]
export declare class NaifHero {
    readonly status: InputSignal<NaifStatus>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly title: InputSignal<string | undefined>;
    readonly heading: InputSignal<string | undefined>;
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean | "assertive" | "polite", unknown>;
}
```

## @akcelik/naif/hotkeys

```ts
export interface NaifHotkey {
    combo: string;
    description: string;
    group?: string;
    handler: (event: KeyboardEvent) => void;
}
export declare class NaifHotkeysService implements OnDestroy {
    readonly hotkeys: import("@angular/core").Signal<NaifHotkey[]>;
    constructor();
    register(hotkey: NaifHotkey): () => void;
    ngOnDestroy(): void;
}
@Component
  selector: "naif-hotkeys-help"
  input open
  input title
  input emptyText
  input closeLabel
  input inline
  output openChange (open)
export declare class NaifHotkeysHelp {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
```

## @akcelik/naif/icon

```ts
export declare const NAIF_ICONS: {
    readonly activity: "…";
    readonly ai: "…";
    readonly 'ai-chip': "…";
    readonly alarm: "…";
    readonly api: "…";
    readonly app: "…";
    readonly archive: "…";
    readonly 'arrow-d': "…";
    readonly 'arrow-l': "…";
    readonly 'arrow-r': "…";
    readonly 'arrow-u': "…";
    readonly backup: "…";
    readonly ban: "…";
    readonly bars: "…";
    readonly battery: "…";
    readonly bell: "…";
    readonly 'bell-off': "…";
    readonly bluetooth: "…";
    readonly book: "…";
    readonly braille: "…";
    readonly brain: "…";
    readonly calendar: "…";
    readonly 'calendar-clock': "…";
    readonly certificate: "…";
    readonly chart: "…";
    readonly chat: "…";
    readonly check: "…";
    readonly 'chev-d': "…";
    readonly 'chev-double-d': "…";
    readonly 'chev-double-l': "…";
    readonly 'chev-double-r': "…";
    readonly 'chev-double-u': "…";
    readonly 'chev-l': "…";
    readonly 'chev-r': "…";
    readonly 'chev-u': "…";
    readonly ckpt: "…";
    readonly cl: "…";
    readonly clipboard: "…";
    readonly clock: "…";
    readonly close: "…";
    readonly cloud: "…";
    readonly 'cloud-off': "…";
    readonly code: "…";
    readonly collapse: "…";
    readonly columns: "…";
    readonly compass: "…";
    readonly compress: "…";
    readonly console: "…";
    readonly container: "…";
    readonly copy: "…";
    readonly cpu: "…";
    readonly critical: "…";
    readonly csv: "…";
    readonly dc: "…";
    readonly dedup: "…";
    readonly density: "…";
    readonly 'density-comfortable': "…";
    readonly 'density-compact': "…";
    readonly deployment: "…";
    readonly dns: "…";
    readonly download: "…";
    readonly 'drag-handle': "…";
    readonly 'dual-control': "…";
    readonly droplet: "…";
    readonly ethernet: "…";
    readonly event: "…";
    readonly 'exit-fullscreen': "…";
    readonly external: "…";
    readonly eye: "…";
    readonly 'eye-off': "…";
    readonly fan: "…";
    readonly favorite: "…";
    readonly file: "…";
    readonly filter: "…";
    readonly fingerprint: "…";
    readonly firewall: "…";
    readonly flag: "…";
    readonly folder: "…";
    readonly form: "…";
    readonly fullscreen: "…";
    readonly gauge: "…";
    readonly globe: "…";
    readonly gpu: "…";
    readonly grid: "…";
    readonly hba: "…";
    readonly hearing: "…";
    readonly help: "…";
    readonly hexagon: "…";
    readonly history: "…";
    readonly home: "…";
    readonly host: "…";
    readonly hourglass: "…";
    readonly info: "…";
    readonly ingress: "…";
    readonly key: "…";
    readonly keyboard: "…";
    readonly link: "…";
    readonly 'link-off': "…";
    readonly 'list-view': "…";
    readonly 'load-balancer': "…";
    readonly lock: "…";
    readonly 'lock-timed': "…";
    readonly login: "…";
    readonly logout: "…";
    readonly logs: "…";
    readonly 'low-vision': "…";
    readonly mail: "…";
    readonly maintenance: "…";
    readonly megaphone: "…";
    readonly memory: "…";
    readonly menu: "…";
    readonly metrics: "…";
    readonly migrate: "…";
    readonly minus: "…";
    readonly model: "…";
    readonly monitor: "…";
    readonly moon: "…";
    readonly more: "…";
    readonly 'more-vertical': "…";
    readonly motherboard: "…";
    readonly move: "…";
    readonly net: "…";
    readonly 'neural-network': "…";
    readonly nic: "…";
    readonly node: "…";
    readonly 'optical-disc': "…";
    readonly palette: "…";
    readonly panel: "…";
    readonly pause: "…";
    readonly pencil: "…";
    readonly pin: "…";
    readonly plus: "…";
    readonly pod: "…";
    readonly port: "…";
    readonly 'port-group': "…";
    readonly power: "…";
    readonly printer: "…";
    readonly psu: "…";
    readonly queue: "…";
    readonly rack: "…";
    readonly redo: "…";
    readonly refresh: "…";
    readonly replicate: "…";
    readonly 'resource-pool': "…";
    readonly restore: "…";
    readonly robot: "…";
    readonly rocket: "…";
    readonly router: "…";
    readonly scrub: "…";
    readonly 'sd-card': "…";
    readonly search: "…";
    readonly sensor: "…";
    readonly service: "…";
    readonly settings: "…";
    readonly share: "…";
    readonly shield: "…";
    readonly 'shield-alert': "…";
    readonly 'shield-check': "…";
    readonly 'sign-language': "…";
    readonly siren: "…";
    readonly skip: "…";
    readonly snapshot: "…";
    readonly sort: "…";
    readonly 'sort-asc': "…";
    readonly 'sort-desc': "…";
    readonly ssd: "…";
    readonly star: "…";
    readonly start: "…";
    readonly stop: "…";
    readonly success: "…";
    readonly sun: "…";
    readonly switch: "…";
    readonly sync: "…";
    readonly tag: "…";
    readonly tape: "…";
    readonly target: "…";
    readonly template: "…";
    readonly thermometer: "…";
    readonly timer: "…";
    readonly tpl: "…";
    readonly trace: "…";
    readonly trash: "…";
    readonly tune: "…";
    readonly undo: "…";
    readonly 'universal-access': "…";
    readonly unlock: "…";
    readonly upload: "…";
    readonly ups: "…";
    readonly usb: "…";
    readonly user: "…";
    readonly users: "…";
    readonly 'vendor-cisco': "…";
    readonly 'vendor-dell': "…";
    readonly 'vendor-hpe': "…";
    readonly 'vendor-kaytus': "…";
    readonly 'vendor-vmware': "…";
    readonly vg: "…";
    readonly vhdx: "…";
    readonly vm: "…";
    readonly 'vm-clone': "…";
    readonly 'vm-migration': "…";
    readonly vpn: "…";
    readonly wand: "…";
    readonly warning: "…";
    readonly wheelchair: "…";
    readonly wifi: "…";
    readonly 'wifi-off': "…";
    readonly 'zoom-in': "…";
    readonly 'zoom-out': "…";
};
export type NaifIconName = keyof typeof NAIF_ICONS | keyof typeof NAIF_ICON_ALIASES;
export type NaifIconKey = NaifIconName | (string & {});
export declare const NAIF_ICON_NAMES: readonly (keyof typeof NAIF_ICONS)[];
export declare const NAIF_SPEC_ICONS: readonly (keyof typeof NAIF_ICONS)[];
export declare const NAIF_GLYPH_ICONS: ReadonlySet<string>;
export declare const NAIF_ICON_ALIASES: {
    readonly aiChip: "ai-chip";
    readonly arrowDown: "arrow-d";
    readonly arrowLeft: "arrow-l";
    readonly arrowRight: "arrow-r";
    readonly arrowUp: "arrow-u";
    readonly bellOff: "bell-off";
    readonly bolt: "event";
    readonly calendarClock: "calendar-clock";
    readonly chevronDoubleDown: "chev-double-d";
    readonly chevronDoubleLeft: "chev-double-l";
    readonly chevronDoubleRight: "chev-double-r";
    readonly chevronDoubleUp: "chev-double-u";
    readonly chevronDown: "chev-d";
    readonly chevronLeft: "chev-l";
    readonly chevronRight: "chev-r";
    readonly chevronUp: "chev-u";
    readonly cloudOff: "cloud-off";
    readonly cluster: "cl";
    readonly datacenter: "dc";
    readonly disk: "vhdx";
    readonly dots: "more-vertical";
    readonly dragHandle: "drag-handle";
    readonly dualControl: "dual-control";
    readonly ellipsis: "more";
    readonly exitFullscreen: "exit-fullscreen";
    readonly externalLink: "external";
    readonly eyeOff: "eye-off";
    readonly heart: "favorite";
    readonly layers: "app";
    readonly linkOff: "link-off";
    readonly listView: "list-view";
    readonly loadBalancer: "load-balancer";
    readonly lockTimed: "lock-timed";
    readonly lowVision: "low-vision";
    readonly network: "net";
    readonly neuralNetwork: "neural-network";
    readonly opticalDisc: "optical-disc";
    readonly paused: "pause";
    readonly play: "start";
    readonly portGroup: "port-group";
    readonly resourcePool: "resource-pool";
    readonly running: "start";
    readonly sdCard: "sd-card";
    readonly shieldAlert: "shield-alert";
    readonly shieldCheck: "shield-check";
    readonly sidebar: "panel";
    readonly signLanguage: "sign-language";
    readonly sortAsc: "sort-asc";
    readonly sortDesc: "sort-desc";
    readonly sortNone: "sort";
    readonly sparkles: "ai";
    readonly stopped: "stop";
    readonly storage: "vg";
    readonly terminal: "console";
    readonly universalAccess: "universal-access";
    readonly unlink: "link-off";
    readonly vmClone: "vm-clone";
    readonly vmMigration: "vm-migration";
    readonly vmSnapshot: "ckpt";
    readonly vmTemplate: "tpl";
    readonly volume: "csv";
    readonly wifiOff: "wifi-off";
    readonly zoomIn: "zoom-in";
    readonly zoomOut: "zoom-out";
    readonly vendorCisco: "vendor-cisco";
    readonly vendorDell: "vendor-dell";
    readonly vendorHpe: "vendor-hpe";
    readonly vendorKaytus: "vendor-kaytus";
    readonly vendorVmware: "vendor-vmware";
    readonly webhook: "event";
};
export declare const NAIF_ICON_GROUPS: readonly {
    label: string;
    names: readonly (keyof typeof NAIF_ICONS)[];
}[];
export type NaifIconWeight = 'glyph' | 'ui' | 'chevron';
export type NaifIconStatus = 'neutral' | 'info' | 'success' | 'warning' | 'critical';
export type NaifIconSizeName = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type NaifIconBadge = 'none' | 'success' | 'warning' | 'critical' | 'running' | 'paused' | 'off' | 'info' | 'unknown' | 'inherit';
export type NaifIconMode = 'none' | 'maintenance' | 'maintenanceEntering';
export interface NaifIconSet {
    readonly name: string;
    readonly glyphs: Readonly<Partial<Record<string, string>>>;
    readonly linecap: 'round' | 'butt' | 'square';
    readonly linejoin: 'round' | 'miter' | 'bevel';
    readonly marks?: 'shape' | 'dot';
}
export interface NaifIconDefaults {
    set?: NaifIconSet | null | (() => NaifIconSet | null);
}
export declare const NAIF_ICON_DEFAULTS: InjectionToken<NaifIconDefaults>;
export declare function provideNaifIconDefaults(defaults: NaifIconDefaults | (() => NaifIconDefaults)): Provider;
export declare const NAIF_NAIF_ICON_SET: NaifIconSet;
export declare const NAIF_RAW_ICONS: Readonly<Record<string, string>>;
export declare function registerNaifIcon(name: string, markup: string, options?: {
    raw?: boolean;
}): void;
export declare function naifIconWeight(name: string): NaifIconWeight;
@Component
  selector: "naif-icon"
  input name
  input strictName
  input size
  input status
  input strokeWidth
  input weight
  input badge
  input mode
  input lifecycle
  input modeLabel
  input ariaLabel
  input count
  input countMax
  input countStatus
  input countLabel
export declare class NaifIcon {
    readonly name: import("@angular/core").InputSignal<NaifIconKey>;
    readonly strictName: import("@angular/core").InputSignal<NaifIconName | null>;
    readonly size: import("@angular/core").InputSignal<number | NaifIconSizeName | undefined>;
    readonly status: import("@angular/core").InputSignal<NaifIconStatus>;
    readonly strokeWidth: import("@angular/core").InputSignal<number>;
    readonly weight: import("@angular/core").InputSignal<NaifIconWeight | undefined>;
    readonly badge: import("@angular/core").InputSignal<NaifIconBadge>;
    readonly mode: import("@angular/core").InputSignal<NaifIconMode>;
    readonly lifecycle: import("@angular/core").InputSignal<"none" | "off" | "paused" | "running">;
    readonly modeLabel: import("@angular/core").InputSignal<(mode: NaifIconMode) => string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly count: import("@angular/core").InputSignal<number | null>;
    readonly countMax: import("@angular/core").InputSignal<number>;
    readonly countStatus: import("@angular/core").InputSignal<NaifStatus>;
    readonly countLabel: import("@angular/core").InputSignal<(n: number) => string>;
    constructor();
}
```

## @akcelik/naif/inline-edit

```ts
@Component
  selector: "naif-inline-edit"
  input disabled
  input placeholder
  input editLabel
  input announcement
  input editing
  output editingChange (editing)
export declare class NaifInlineEdit implements ControlValueAccessor {
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly editLabel: import("@angular/core").InputSignal<string>;
    readonly announcement: import("@angular/core").InputSignal<((value: string) => string) | null>;
    readonly editing: import("@angular/core").ModelSignal<boolean>;
    readonly value: import("@angular/core").WritableSignal<string>;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/input-mask

```ts
export declare const NAIF_MASKS: {
    readonly phoneTr: "(999) 999 99 99";
    readonly nationalIdTr: "99999999999";
    readonly creditCard: "9999 9999 9999 9999";
    readonly mac: "HH:HH:HH:HH:HH:HH";
    readonly wwpn: "HH:HH:HH:HH:HH:HH:HH:HH";
};
export declare function naifMask(raw: string, mask: string, uppercase?: boolean): string;
@Component
  selector: "naif-input-mask"
  input size
  input mask required
  input placeholder
  input uppercase
  input disabled
export declare class NaifInputMask extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly mask: import("@angular/core").InputSignal<string>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly uppercase: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly display: import("@angular/core").WritableSignal<string>;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/input-otp

```ts
@Component
  selector: "naif-input-otp"
  input length
  input masked
  input autofocus
  input groupSize
  input fill
  input align
  input size
  input disabled
export declare class NaifInputOtp extends NaifFieldControl implements ControlValueAccessor {
    readonly length: import("@angular/core").InputSignal<number>;
    readonly masked: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly autofocus: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly groupSize: import("@angular/core").InputSignal<number>;
    readonly fill: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly align: import("@angular/core").InputSignal<"center" | "end" | "start">;
    readonly size: import("@angular/core").InputSignal<"lg" | "md">;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly slots: import("@angular/core").WritableSignal<string[]>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    constructor();
    focus(index?: number): void;
    onInput(i: number, event: Event): void;
    onKeydown(i: number, event: KeyboardEvent): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/kbd

```ts
@Component
  selector: "naif-kbd"
  content *
export declare class NaifKbd {
}
```

## @akcelik/naif/knob

```ts
export type NaifKnobStatus = 'accent' | 'success' | 'warning' | 'critical';
@Component
  selector: "naif-knob"
  input min
  input max
  input step
  input size
  input thickness
  input status
  input label
  input disabled
export declare class NaifKnob extends NaifFieldControl implements ControlValueAccessor {
    readonly min: import("@angular/core").InputSignal<number>;
    readonly max: import("@angular/core").InputSignal<number>;
    readonly step: import("@angular/core").InputSignal<number>;
    readonly size: import("@angular/core").InputSignal<number>;
    readonly thickness: import("@angular/core").InputSignal<number>;
    readonly status: import("@angular/core").InputSignal<NaifKnobStatus>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<number>;
    constructor();
    writeValue(value: number | null): void;
    registerOnChange(fn: (value: number) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/ledger

```ts
export type NaifLedgerState = 'running' | 'done' | 'failed' | 'cancelled';
export interface NaifLedgerEntry {
    id?: NaifDatagridId;
    at: Date | string;
    event: string;
    object?: string | null;
    initiator?: string | null;
    state: NaifLedgerState;
    progress?: number | null;
    detail?: string | null;
    duration?: number | null;
}
export type NaifLedgerColumn = 'at' | 'event' | 'object' | 'initiator' | 'result' | 'duration';
export declare const NAIF_LEDGER_COLUMNS: readonly NaifLedgerColumn[];
export interface NaifLedgerText {
    lang: string;
    columns: Record<NaifLedgerColumn, string>;
    states: Record<NaifLedgerState, string>;
    units: {
        d: string;
        h: string;
        m: string;
        s: string;
    };
}
export declare const NAIF_LEDGER_TEXT_EN: NaifLedgerText;
export declare const NAIF_LEDGER_TEXT: InjectionToken<NaifLedgerText>;
export declare function provideNaifLedgerText(text: NaifTextPart<NaifLedgerText>): Provider;
export declare function naifLedgerDays(options?: {
    locale?: string;
    now?: Date;
}): (at: Date) => NaifDatagridSection;
export declare function naifDuration(ms: number, locale?: string, units?: NaifLedgerText['units']): NaifDatagridValue[];
interface EntryView {
    local: string;
    iso: string;
    words: string;
    progress: number | null;
    duration: NaifDatagridValue[];
}
@Component
  selector: "naif-ledger"
  input entries
  input ariaLabel
  input ariaLabelledby
  input noun
  input empty
  input columns
  input days
  input now
  input loading
  input flush
  input fixedHeader
  input maxHeight
  input minWidth
  input rowState
  input words
export declare class NaifLedger {
    readonly entries: InputSignal<readonly NaifLedgerEntry[]>;
    readonly ariaLabel: InputSignal<string>;
    readonly ariaLabelledby: InputSignal<string>;
    readonly noun: InputSignal<string>;
    readonly empty: InputSignal<string>;
    readonly columns: InputSignal<readonly NaifLedgerColumn[]>;
    readonly days: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly now: InputSignal<Date | null>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly fixedHeader: InputSignal<boolean | "auto">;
    readonly maxHeight: InputSignal<string>;
    readonly minWidth: InputSignal<string>;
    readonly rowState: InputSignal<((entry: NaifLedgerEntry) => string | null | undefined) | null>;
    readonly words: InputSignal<NaifTextPart<NaifLedgerText> | null>;
    constructor();
}
```

## @akcelik/naif/list

```ts
@Directive
  selector: "[naifListItemLeading]"
export declare class NaifListItemLeading {
}
@Directive
  selector: "[naifListItemDescription]"
  input mono
export declare class NaifListItemDescription {
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
@Directive
  selector: "[naifListItemMeta]"
export declare class NaifListItemMeta {
}
@Directive
  selector: "[naifListItemTrailing]"
export declare class NaifListItemTrailing {
}
@Directive
  selector: "a[naifListLink], button[naifListLink]"
  input current
export declare class NaifListLink {
    readonly current: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
@Component
  selector: "naif-list-item, li[naif-list-item]"
  input mono
  input interactive
  input wrap
  input disabled
  input disabledReason
  input selected
  input status
  output activated
  content [naifListItemLeading]
  content *
  content [naifListItemDescription]
  content [naifListItemMeta]
  content [naifListItemTrailing]
export declare class NaifListItem {
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly selected: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly status: import("@angular/core").InputSignal<NaifStatus | null>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
@Component
  selector: "naif-list, ul[naif-list], ol[naif-list]"
  input dense
  input wrap
  input flush
  input dividers
  input emptyText
  input ariaLabel
  input label
  content *
export declare class NaifList {
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly dividers: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly emptyText: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly label: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/live-indicator

```ts
export type NaifLiveState = 'live' | 'connecting' | 'reconnecting' | 'paused' | 'stale';
export type NaifLiveLabels = NaifText['live'];
@Component
  selector: "naif-live-indicator"
  input state
  input interval
  input updatedAt
  input labels
export declare class NaifLiveIndicator {
    readonly state: import("@angular/core").InputSignal<NaifLiveState>;
    readonly interval: import("@angular/core").InputSignal<number | null>;
    readonly updatedAt: import("@angular/core").InputSignal<number | Date | null>;
    readonly labels: import("@angular/core").InputSignal<Partial<{
        live: string;
        liveEvery: (seconds: number) => string;
        connecting: string;
        reconnecting: string;
        paused: string;
        stale: (relative: string) => string;
        justNow: string;
        minutesAgo: (n: number) => string;
        hoursAgo: (n: number) => string;
    }>>;
    constructor();
}
```

## @akcelik/naif/loading-line

```ts
export declare function naifDelayed(active: () => boolean, token?: string, fallback?: number): Signal<boolean>;
@Component
  selector: "naif-loading-line"
  input active
  input label
  input delayed
export declare class NaifLoadingLine {
    readonly active: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly delayed: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/log-viewer

```ts
export interface NaifLogLine {
    text: string;
    level?: 'error' | 'warn' | 'info' | 'debug';
}
interface LogSegment {
    text: string;
    cls: string;
}
interface RenderLine {
    index: number;
    level: string;
    segments: LogSegment[];
}
@Component
  selector: "naif-log-viewer"
  input lines
  input height
  input follow
  input wrapMode
  input live
  input autoLevel
  input title
  input followLabel
  input wrapLabel
  input wrapLimitNote
  input linesLabel
  input emptyText
  input emptyLabel
  output followChange (follow)
  output wrapModeChange (wrapMode)
export declare class NaifLogViewer {
    readonly lines: import("@angular/core").InputSignal<(string | NaifLogLine)[]>;
    readonly height: import("@angular/core").InputSignal<number>;
    readonly follow: import("@angular/core").ModelSignal<boolean>;
    readonly wrapMode: import("@angular/core").ModelSignal<boolean>;
    readonly live: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly autoLevel: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly followLabel: import("@angular/core").InputSignal<string>;
    readonly wrapLabel: import("@angular/core").InputSignal<string>;
    readonly wrapLimitNote: import("@angular/core").InputSignal<string | undefined>;
    readonly linesLabel: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly emptyLabel: import("@angular/core").InputSignal<string | undefined>;
    constructor();
}
```

## @akcelik/naif/login

```ts
export type NaifLoginLayout = 'center' | 'split' | 'full';
@Component
  selector: "naif-login"
  input maxWidth
  input layout
  input split
  input mainWidth
  input bandStatus
  input bandTone
  input bandLabel
  input art
  input brandIcon
  input brandName
  input tagline
  content [naifLoginBand]
  content *
  content [naifLoginBrandMeta]
  content [naifLoginArt]
  content [naifLoginAside]
  content [naifLoginStatus]
  content [naifLoginMain]
export declare class NaifLogin {
    readonly maxWidth: import("@angular/core").InputSignal<number>;
    readonly layout: import("@angular/core").InputSignal<NaifLoginLayout>;
    readonly split: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly mainWidth: import("@angular/core").InputSignal<number | null>;
    readonly bandStatus: import("@angular/core").InputSignal<NaifStatus | undefined>;
    readonly bandTone: import("@angular/core").InputSignal<NaifStatus | undefined>;
    readonly bandLabel: import("@angular/core").InputSignal<string>;
    readonly art: import("@angular/core").InputSignal<"grid" | "network" | "none">;
    readonly brandIcon: import("@angular/core").InputSignal<"" | NaifIconKey>;
    readonly brandName: import("@angular/core").InputSignal<string>;
    readonly tagline: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/markdown

```ts
export declare const NAIF_MD_LIMITS: Readonly<{
    source: number;
    lines: number;
    depth: number;
    delimiters: number;
    scan: number;
}>;
export type NaifMdAlign = 'start' | 'center' | 'end' | null;
export type NaifMdInline = {
    kind: 'text';
    text: string;
} | {
    kind: 'code';
    text: string;
} | {
    kind: 'strong';
    children: NaifMdInline[];
} | {
    kind: 'em';
    children: NaifMdInline[];
} | {
    kind: 'del';
    children: NaifMdInline[];
} | {
    kind: 'link';
    href: string;
    children: NaifMdInline[];
} | {
    kind: 'break';
} | {
    kind: 'token';
    token: string;
    text: string;
    data?: unknown;
};
export type NaifMdBlock = {
    kind: 'p';
    inlines: NaifMdInline[];
} | {
    kind: 'heading';
    level: number;
    inlines: NaifMdInline[];
} | {
    kind: 'code';
    text: string;
    lang: string;
    closed: boolean;
} | {
    kind: 'list';
    ordered: boolean;
    start: number;
    items: NaifMdBlock[][];
} | {
    kind: 'quote';
    blocks: NaifMdBlock[];
} | {
    kind: 'rule';
} | {
    kind: 'table';
    head: NaifMdInline[][];
    rows: NaifMdInline[][][];
    align: NaifMdAlign[];
};
export interface NaifMdToken {
    start: number;
    length: number;
    token: string;
    data?: unknown;
}
export type NaifMdTokenizer = (text: string) => NaifMdToken[];
export declare function naifParseMarkdown(source: string, options?: {
    streaming?: boolean;
    tokenize?: NaifMdTokenizer;
    breaks?: boolean;
}): NaifMdBlock[];
export declare function naifClassifyHref(href: string, options?: {
    mailto?: boolean;
}): 'external' | 'internal' | null;
@Directive
  selector: "ng-template[naifMarkdownToken]"
  input naifMarkdownToken
export declare class NaifMarkdownToken {
    readonly naifMarkdownToken: import("@angular/core").InputSignal<string>;
}
@Component
  selector: "naif-markdown"
  input source
  input tree
  input streaming
  input headingOffset
  input linkPolicy
  input tokens
  input breaks
  input newTabLabel
  input inheritedTokens
  output navigate
export declare class NaifMarkdown {
    readonly source: import("@angular/core").InputSignal<string>;
    readonly tree: import("@angular/core").InputSignal<NaifMdBlock[] | null>;
    readonly streaming: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly headingOffset: import("@angular/core").InputSignal<number>;
    readonly linkPolicy: import("@angular/core").InputSignal<((href: string) => "external" | "internal" | null) | null>;
    readonly tokens: import("@angular/core").InputSignal<NaifMdTokenizer | null>;
    readonly breaks: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly newTabLabel: import("@angular/core").InputSignal<string>;
    readonly inheritedTokens: import("@angular/core").InputSignal<readonly NaifMarkdownToken[]>;
    readonly navigate: import("@angular/core").OutputEmitterRef<string>;
}
```

## @akcelik/naif/media-frame

```ts
export type NaifMediaState = 'content' | 'loading' | 'empty' | 'off' | 'error';
@Component
  selector: "naif-media-frame"
  input ratio
  input fit
  input state
  input message
  input icon
  input interactive
  input activateLabel
  output activated
  content *
export declare class NaifMediaFrame {
    readonly ratio: InputSignal<string>;
    readonly fit: InputSignal<"contain" | "cover">;
    readonly state: InputSignal<NaifMediaState>;
    readonly message: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly activateLabel: InputSignal<string>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
}
```

## @akcelik/naif/menubar

```ts
export interface NaifMenubarEntry {
    label?: string;
    icon?: NaifIconKey;
    critical?: boolean;
    disabled?: boolean;
    disabledReason?: string;
    hint?: string;
    divider?: boolean;
    children?: NaifMenubarEntry[];
    action?: (data?: unknown) => void;
    data?: unknown;
}
export interface NaifMenubarItem {
    id: string;
    label: string;
    items: NaifMenubarEntry[];
}
export interface NaifMenubarPick {
    menu: NaifMenubarItem;
    item: NaifMenubarEntry;
}
@Component
  selector: "naif-menubar"
  input menus required
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  output select
  output picked
export declare class NaifMenubar {
    readonly menus: import("@angular/core").InputSignal<readonly NaifMenubarItem[]>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifMenubarPick>;
    readonly picked: import("@angular/core").OutputEmitterRef<NaifMenubarPick>;
}
```

## @akcelik/naif/meter

```ts
export type NaifMeterSurface = 'sheet' | 'ground';
@Component
  selector: "naif-meter"
  input value
  input threshold
  input label
  input showValue
  input surface
  input quiet
  input progress
  input stale
export declare class NaifMeter {
    readonly value: import("@angular/core").InputSignal<number | null | undefined>;
    readonly threshold: import("@angular/core").InputSignal<number | null | undefined>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly showValue: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly surface: import("@angular/core").InputSignal<NaifMeterSurface>;
    readonly quiet: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly progress: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
export type NaifProgressStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';
export interface NaifProgressMarker {
    value: number;
    label: string;
    valueText?: string;
    status?: NaifProgressStatus;
}
export interface NaifProgressSegment {
    value: number;
    status?: NaifProgressStatus;
    label?: string;
}
@Component
  selector: "naif-progress"
  input value
  input unreadText
  input label
  input status
  input visibleLabel
  input showValue
  input valueText
  input description
  input caption
  input descriptionStatus
  input captionStatus
  input ariaLabel
  input valuePosition
  input indeterminate
  input segments
  input markers
  input thresholds
  input inline
  input surface
export declare class NaifProgress {
    readonly value: import("@angular/core").InputSignal<number | null | undefined>;
    readonly unreadText: import("@angular/core").InputSignal<string | undefined>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly status: import("@angular/core").InputSignal<NaifProgressStatus>;
    readonly visibleLabel: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly showValue: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly valueText: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly caption: import("@angular/core").InputSignal<string>;
    readonly descriptionStatus: import("@angular/core").InputSignal<NaifProgressStatus | null | undefined>;
    readonly captionStatus: import("@angular/core").InputSignal<NaifProgressStatus | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly valuePosition: import("@angular/core").InputSignal<"end" | "top">;
    readonly indeterminate: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly segments: import("@angular/core").InputSignal<NaifProgressSegment[] | null>;
    readonly markers: import("@angular/core").InputSignal<NaifProgressMarker[] | null>;
    readonly thresholds: import("@angular/core").InputSignal<NaifThresholds | null>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly surface: import("@angular/core").InputSignal<NaifMeterSurface>;
}
export type NaifGaugeStatus = 'accent' | 'success' | 'warning' | 'critical';
@Component
  selector: "naif-gauge"
  input value
  input status
  input thresholds
  input label
  input ariaLabel
  input size
  input thickness
  input surface
  input stale
export declare class NaifGauge {
    readonly value: import("@angular/core").InputSignal<number | null | undefined>;
    readonly status: import("@angular/core").InputSignal<NaifGaugeStatus | null>;
    readonly thresholds: import("@angular/core").InputSignal<NaifThresholds | null>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly size: import("@angular/core").InputSignal<number>;
    readonly thickness: import("@angular/core").InputSignal<number>;
    readonly surface: import("@angular/core").InputSignal<"ground" | "sheet">;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/metric-tile

```ts
export type NaifMetricStatus = 'neutral' | 'accent' | 'success' | 'warning' | 'critical';
@Directive
  selector: "[naifMetricMeter]"
export declare class NaifMetricMeter {
}
@Component
  selector: "naif-metric-tile"
  input label required
  input value required
  input unit
  input format
  input icon
  input status
  input statusLabel
  input description
  input caption
  input descriptionStatus
  input captionStatus
  input href
  input interactive
  input pressed
  input size
  input navigate
  input delta
  input deltaSuffix
  input deltaAriaLabel
  input invertDelta
  input loading
  input data
  input stale
  input asOf
  output activated
  content [naifMetricMeter]
export declare class NaifMetricTile {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly value: import("@angular/core").InputSignal<string | number | null>;
    readonly unit: import("@angular/core").InputSignal<string>;
    readonly format: import("@angular/core").InputSignal<Intl.NumberFormatOptions>;
    readonly icon: import("@angular/core").InputSignal<NaifIconKey>;
    readonly status: import("@angular/core").InputSignal<NaifMetricStatus>;
    readonly statusLabel: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string | undefined>;
    readonly caption: import("@angular/core").InputSignal<string>;
    readonly descriptionStatus: import("@angular/core").InputSignal<NaifMetricStatus | null | undefined>;
    readonly captionStatus: import("@angular/core").InputSignal<NaifMetricStatus | null>;
    readonly href: import("@angular/core").InputSignal<string | null>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly pressed: import("@angular/core").InputSignalWithTransform<boolean | null, string | boolean | null | undefined>;
    readonly size: import("@angular/core").InputSignal<"md" | "sm">;
    readonly navigate: import("@angular/core").InputSignal<"app" | "browser">;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
    readonly delta: import("@angular/core").InputSignal<number | null>;
    readonly deltaSuffix: import("@angular/core").InputSignal<string>;
    readonly deltaAriaLabel: import("@angular/core").InputSignal<(delta: number, suffix: string) => string>;
    readonly invertDelta: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly data: import("@angular/core").InputSignal<readonly (number | null)[]>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly asOf: import("@angular/core").InputSignal<string | Date | null | undefined>;
}
```

## @akcelik/naif/modal

```ts
export type NaifModalSize = 'sm' | 'md' | 'lg' | 'xl';
export type NaifModalCloseReason = 'escape' | 'close-button' | 'scrim' | 'cancel' | 'action' | 'api';
@Directive
  selector: "[naifModalContent]"
export declare class NaifModalContent {
}
@Component
  selector: "naif-modal"
  input open
  input title
  input size
  input hideFooter
  input chromeless
  input closeLabel
  input dismissible
  input closeOnEscape
  input closeOnBackdrop
  input draggable
  input panelClass
  input backdropClass
  input variant
  input initialFocus
  input returnFocus
  input inline
  output openChange (open)
  output closed
  content *
  content naif-modal-footer
  content [naifModalFooter]
export declare class NaifModal {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly size: import("@angular/core").InputSignal<NaifModalSize>;
    readonly hideFooter: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly chromeless: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly dismissible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closeOnEscape: import("@angular/core").InputSignalWithTransform<boolean | null, string | boolean | null | undefined>;
    readonly closeOnBackdrop: import("@angular/core").InputSignalWithTransform<boolean | null, string | boolean | null | undefined>;
    readonly draggable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly panelClass: import("@angular/core").InputSignal<string>;
    readonly backdropClass: import("@angular/core").InputSignal<string>;
    readonly variant: import("@angular/core").InputSignal<"glass" | "solid">;
    readonly initialFocus: import("@angular/core").InputSignal<string>;
    readonly returnFocus: import("@angular/core").InputSignal<HTMLElement | null | undefined>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closed: import("@angular/core").OutputEmitterRef<NaifModalCloseReason>;
    constructor();
    close(reason?: NaifModalCloseReason): void;
}
@Component
  selector: "naif-modal-footer"
  input description
  content *
export declare class NaifModalFooter {
    readonly description: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/nav

```ts
@Component
  selector: "naif-nav"
  content *
export declare class NaifNav {
}
@Component
  selector: "naif-nav-item"
  input active
  input label
  content *
export declare class NaifNavItem {
    readonly active: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/notification-center

```ts
@Component
  selector: "naif-notification-center"
  input title
  input clearLabel
  input markAllReadLabel
  input emptyText
  input maxItems
  input bellLabelFormat
  input timeFormat
  input inline
  output activated
export declare class NaifNotificationCenter {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly markAllReadLabel: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly maxItems: import("@angular/core").InputSignal<number>;
    readonly bellLabelFormat: import("@angular/core").InputSignal<((unread: number) => string) | null>;
    readonly timeFormat: import("@angular/core").InputSignal<((timestamp: number) => string) | null>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly activated: import("@angular/core").OutputEmitterRef<NaifTask>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
}
```

## @akcelik/naif/number

```ts
@Component
  selector: "naif-number"
  input size
  input min
  input max
  input step
  input placeholder
  input ariaLabel
  input incrementLabel
  input decrementLabel
  input disabled
export declare class NaifNumber extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly min: import("@angular/core").InputSignal<number | null>;
    readonly max: import("@angular/core").InputSignal<number | null>;
    readonly step: import("@angular/core").InputSignal<number>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly incrementLabel: import("@angular/core").InputSignal<string>;
    readonly decrementLabel: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<number | null>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    writeValue(value: number | null): void;
    registerOnChange(fn: (value: number | null) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/object-card

```ts
export type NaifObjectCardVariant = 'default' | 'compact';
@Component
  selector: "div[naif-object-card-measure]"
  input label required
  input value
  input unit
  input status
  input statusLabel
export declare class NaifObjectCardMeasure {
    readonly label: InputSignal<string>;
    readonly value: InputSignal<string | number | null | undefined>;
    readonly unit: InputSignal<string>;
    readonly status: InputSignal<NaifStatus>;
    readonly statusLabel: InputSignal<string>;
}
@Directive
  selector: "[naifObjectCardContext]"
export declare class NaifObjectCardContext {
}
@Directive
  selector: "[naifObjectCardActions]"
export declare class NaifObjectCardActions {
}
@Component
  selector: "naif-object-card"
  input kind required
  input icon
  input name required
  input context
  input status
  input statusText
  input stale
  input asOf
  input href
  input selected
  input variant
  input summary
  input mono
  output opened
  content [naif-object-card-measure]
  content [naifObjectCardContext]
  content [naifObjectCardActions]
export declare class NaifObjectCard {
    readonly kind: InputSignal<NaifKind>;
    readonly icon: InputSignal<NaifIconKey | null>;
    readonly name: InputSignal<string>;
    readonly context: InputSignal<string>;
    readonly status: InputSignal<NaifStatus | NaifStatusExtra>;
    readonly statusText: InputSignal<string>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly asOf: InputSignal<string | Date | null | undefined>;
    readonly href: InputSignal<string | null | undefined>;
    readonly selected: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly variant: InputSignal<NaifObjectCardVariant>;
    readonly summary: InputSignal<string>;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly opened: import("@angular/core").OutputEmitterRef<MouseEvent>;
    constructor();
}
```

## @akcelik/naif/overlay

```ts
export type NaifSide = 'below' | 'above' | 'after' | 'before';
export type NaifAlign = 'start' | 'center' | 'end';
export interface NaifPlacement {
    side?: NaifSide;
    align?: NaifAlign;
    offset?: number;
    margin?: number;
    matchWidth?: boolean;
}
export interface NaifBox {
    top: number;
    left: number;
    width: number;
    height: number;
}
export interface NaifPlaced {
    top: number;
    left: number;
    side: NaifSide;
    maxHeight?: number;
}
export declare function naifPlace(anchor: NaifBox, size: {
    width: number;
    height: number;
}, viewport: {
    width: number;
    height: number;
}, placement?: NaifPlacement, rtl?: boolean): NaifPlaced;
export declare const NAIF_LAYER_STYLES: string;
export type NaifDismissReason = 'outside' | 'scroll';
export interface NaifLayerOptions {
    anchor: () => Element | null | undefined;
    at?: () => {
        x: number;
        y: number;
    } | null | undefined;
    placement?: NaifPlacement;
    dismiss?: (reason: NaifDismissReason) => void;
    inside?: () => readonly (Element | null | undefined)[];
    closeOnScroll?: boolean;
}
export declare class NaifLayer {
    readonly panel: HTMLElement;
    constructor(panel: HTMLElement, options: NaifLayerOptions);
    get isOpen(): boolean;
    open(): NaifPlaced | null;
    reposition(): NaifPlaced | null;
    close(): void;
    destroy(): void;
}
export type NaifOverlayPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left';
@Directive
  selector: "[naifOverlay]"
  input naifOverlay (anchor) required
  input naifOverlayPlacement (placement)
  input naifOverlayMatchWidth (matchWidth)
  input naifOverlayGap (gap)
export declare class NaifOverlay {
    readonly anchor: import("@angular/core").InputSignal<HTMLElement>;
    readonly placement: import("@angular/core").InputSignal<NaifOverlayPlacement>;
    readonly matchWidth: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly gap: import("@angular/core").InputSignal<number | undefined>;
    constructor();
    position(): void;
}
```

## @akcelik/naif/page-header

```ts
@Directive
  selector: "[naifPageHeaderCrumbs]"
export declare class NaifPageHeaderCrumbs {
}
@Directive
  selector: "[naifPageHeaderActions]"
export declare class NaifPageHeaderActions {
}
@Directive
  selector: "[naifPageHeaderTitleMeta]"
export declare class NaifPageHeaderTitleMeta {
}
@Component
  selector: "naif-page-header"
  input kind
  input icon
  input context
  input label
  input title required
  input description
  input subtitle
  input divider
  input level
  input size
  content [naifPageHeaderCrumbs]
  content [naifPageHeaderTitleMeta]
  content [naifPageHeaderActions]
  content *
export declare class NaifPageHeader {
    readonly kind: InputSignal<NaifKind | null>;
    readonly icon: InputSignal<NaifIconKey | '' | null>;
    readonly context: InputSignal<string>;
    readonly label: InputSignal<string>;
    readonly title: InputSignal<string>;
    readonly description: InputSignal<string>;
    readonly subtitle: InputSignal<string>;
    readonly divider: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly level: InputSignal<1 | 2 | 3 | 4>;
    readonly size: InputSignal<"page" | "pane">;
}
```

## @akcelik/naif/pagination

```ts
type PageToken = number | 'dots';
@Component
  selector: "naif-pagination"
  input prevLabel
  input nextLabel
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input regionLabel
  input pageLabel
  input total required
  input pageSize
  input page
  output pageChange (page)
export declare class NaifPagination {
    readonly prevLabel: import("@angular/core").InputSignal<string>;
    readonly nextLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string>;
    readonly regionLabel: import("@angular/core").InputSignal<string>;
    readonly pageLabel: import("@angular/core").InputSignal<string>;
    readonly total: import("@angular/core").InputSignal<number>;
    readonly pageSize: import("@angular/core").InputSignal<number>;
    readonly page: import("@angular/core").ModelSignal<number>;
    readonly pageCount: import("@angular/core").Signal<number>;
    constructor();
    go(target: number): void;
}
```

## @akcelik/naif/password

```ts
export declare function naifPasswordScore(value: string): number;
@Component
  selector: "naif-password"
  input size
  input placeholder
  input meter
  input disabled
  input strengthLabels
  input showLabel
  input hideLabel
  input autocomplete
  input capsLockText
  output capsLock
export declare class NaifPassword extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly meter: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly strengthLabels: import("@angular/core").InputSignal<readonly string[]>;
    readonly showLabel: import("@angular/core").InputSignal<string>;
    readonly hideLabel: import("@angular/core").InputSignal<string>;
    readonly autocomplete: import("@angular/core").InputSignal<string>;
    readonly capsLockText: import("@angular/core").InputSignal<string | undefined>;
    readonly capsLock: import("@angular/core").OutputEmitterRef<boolean>;
    readonly value: import("@angular/core").WritableSignal<string>;
    readonly revealed: import("@angular/core").WritableSignal<boolean>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    onInput(event: Event): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/popover

```ts
export type NaifPopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right' | 'left';
@Component
  selector: "naif-popover"
  input open
  input placement
  input ariaLabel
  input maxWidth
  input trap
  input inline
  output openChange (open)
  content [naifPopoverTrigger]
  content *
export declare class NaifPopover {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly placement: import("@angular/core").InputSignal<NaifPopoverPlacement>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly maxWidth: import("@angular/core").InputSignal<number | null>;
    readonly trap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
    toggle(): void;
    close(restore?: boolean): void;
}
@Directive
  selector: "[naifPopoverTrigger]"
export declare class NaifPopoverTrigger {
}
```

## @akcelik/naif/product-switcher

```ts
export interface NaifProductItem {
    id: string;
    name: string;
    label?: string;
    shortLabel?: string;
    icon?: NaifIconKey;
    description?: string;
    status?: NaifStatus;
    tone?: string;
    accent?: string;
    headerTone?: string;
    routerLink?: NaifRouterLink;
    href?: string;
    disabled?: boolean;
    disabledReason?: string;
}
@Component
  selector: "naif-product-switcher"
  input items
  input footerItems
  input current
  input switchLabel
  input shortLabelWidth
  output currentChange (current)
  output opened
  output select
export declare class NaifProductSwitcher {
    readonly items: import("@angular/core").InputSignal<readonly NaifProductItem[]>;
    readonly footerItems: import("@angular/core").InputSignal<readonly NaifProductItem[]>;
    readonly current: import("@angular/core").ModelSignal<string | null>;
    readonly switchLabel: import("@angular/core").InputSignal<string>;
    readonly shortLabelWidth: import("@angular/core").InputSignal<number>;
    readonly opened: import("@angular/core").OutputEmitterRef<void>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifProductItem>;
    constructor();
}
```

## @akcelik/naif/property-sheet

```ts
@Component
  selector: "naif-property-sheet"
  input title required
  input level
  input editable
  input editLabel
  input editingNote
  output editRequested
  content *
export declare class NaifPropertySheet implements ɵNaifEditGroup {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly editable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly editLabel: import("@angular/core").InputSignal<string>;
    readonly editingNote: import("@angular/core").InputSignal<string>;
    readonly editRequested: import("@angular/core").OutputEmitterRef<void>;
    readonly editingRow: Signal<NaifDesc | null>;
}
@Component
  selector: "naif-property-grid"
  content *
export declare class NaifPropertyGrid {
}
```

## @akcelik/naif/qr

```ts
export type NaifQrEcc = 'L' | 'M' | 'Q' | 'H';
export declare function naifQrMatrix(value: string, ecc?: NaifQrEcc): boolean[][];
@Component
  selector: "naif-qr"
  input value required
  input size
  input label
  input errorCorrection
  input quietZone
export declare class NaifQr {
    readonly value: import("@angular/core").InputSignal<string>;
    readonly size: import("@angular/core").InputSignal<number>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly errorCorrection: import("@angular/core").InputSignal<NaifQrEcc>;
    readonly quietZone: import("@angular/core").InputSignal<number>;
}
```

## @akcelik/naif/radio

```ts
@Component
  selector: "naif-radio-group"
  input value
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input variant
  input name
  input disabled
  output valueChange (value)
  content *
export declare class NaifRadioGroup<T = unknown> implements ControlValueAccessor {
    readonly value: import("@angular/core").ModelSignal<T | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly variant: import("@angular/core").InputSignal<"card" | "default">;
    readonly name: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    constructor();
    select(value: T): void;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: T | null) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
@Component
  selector: "naif-radio"
  input value required
  input disabled
  input disabledReason
  input description
  input icon
  input aria-describedby (ownDescribedBy)
  content *
  content [naifControlDescription]
export declare class NaifRadio<T = unknown> {
    readonly value: import("@angular/core").InputSignal<T>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly icon: import("@angular/core").InputSignal<"" | NaifIconKey>;
    readonly ownDescribedBy: import("@angular/core").InputSignal<string | null | undefined>;
}
```

## @akcelik/naif/range

```ts
@Component
  selector: "naif-range"
  input min
  input max
  input step
  input showValue
  input valueFormat
  input disabled
export declare class NaifRange extends NaifFieldControl implements ControlValueAccessor {
    readonly min: import("@angular/core").InputSignal<number>;
    readonly max: import("@angular/core").InputSignal<number>;
    readonly step: import("@angular/core").InputSignal<number>;
    readonly showValue: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly valueFormat: import("@angular/core").InputSignal<((value: number) => string) | null>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<number>;
    writeValue(value: number | null): void;
    registerOnChange(fn: (value: number) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/rating

```ts
@Component
  selector: "naif-rating"
  input max
  input size
  input readonly
  input ariaLabel
  input starAriaLabel
  input disabled
export declare class NaifRating extends NaifFieldControl implements ControlValueAccessor {
    readonly max: import("@angular/core").InputSignal<number>;
    readonly size: import("@angular/core").InputSignal<number>;
    readonly readonly: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly starAriaLabel: import("@angular/core").InputSignal<((star: number, max: number) => string) | null>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<number>;
    writeValue(value: number | null): void;
    registerOnChange(fn: (value: number) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/reorder

```ts
export interface NaifReorderEvent {
    from: number;
    to: number;
}
export interface NaifReorderMoveEvent {
    item: HTMLElement;
    fromList: string;
    toList: string;
    fromIndex: number;
    toIndex: number;
}
@Directive
  selector: "[naifReorderGroup]"
  output moved
export declare class NaifReorderGroup {
    readonly moved: import("@angular/core").OutputEmitterRef<NaifReorderMoveEvent>;
}
@Directive
  selector: "[naifReorder]"
  input reorderDisabled
  input instructions
  input announcement
  input listId
  input moveAnnouncement
  output reordered
export declare class NaifReorder {
    readonly reordered: import("@angular/core").OutputEmitterRef<NaifReorderEvent>;
    readonly reorderDisabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly instructions: import("@angular/core").InputSignal<string | null>;
    readonly announcement: import("@angular/core").InputSignal<((label: string, position: number, total: number) => string) | null>;
    readonly listId: import("@angular/core").InputSignal<string>;
    readonly moveAnnouncement: import("@angular/core").InputSignal<((label: string, list: string, position: number, total: number) => string) | null>;
    constructor();
}
@Directive
  selector: "[naifReorderHandle]"
export declare class NaifReorderHandle {
}
@Directive
  selector: "[naifReorderItem]"
export declare class NaifReorderItem {
}
```

## @akcelik/naif/searchbox

```ts
@Component
  selector: "naif-searchbox"
  input size
  input placeholder
  input hint
  input trigger
  input clearable
  input ariaLabel
  input clearLabel
  input disabled
  input value
  output valueChange (value)
  output search
  output activated
export declare class NaifSearchbox extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly placeholder: import("@angular/core").InputSignal<string>;
    readonly hint: import("@angular/core").InputSignal<string>;
    readonly trigger: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly clearable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").ModelSignal<string>;
    readonly search: import("@angular/core").OutputEmitterRef<string>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    clear(): void;
    focus(): void;
    writeValue(value: string | null): void;
    registerOnChange(fn: (value: string) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/section-header

```ts
export type NaifSectionHeaderVariant = 'title' | 'overline';
@Directive
  selector: "[naifSectionHeaderMeta]"
export declare class NaifSectionHeaderMeta {
}
@Directive
  selector: "[naifSectionHeaderActions]"
export declare class NaifSectionHeaderActions {
}
@Component
  selector: "naif-section-header"
  input title
  input heading
  input description
  input level
  input variant
  input appearance
  input divider
  content [naifSectionHeaderMeta]
  content [naifSectionHeaderActions]
  content *
export declare class NaifSectionHeader {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly heading: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly variant: import("@angular/core").InputSignal<NaifSectionHeaderVariant | undefined>;
    readonly appearance: import("@angular/core").InputSignal<NaifSectionHeaderVariant | undefined>;
    readonly divider: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/section-menu

```ts
export type NaifMenuLinkStatus = 'accent' | 'success' | 'warning' | 'critical';
export interface NaifMenuLink {
    id: string;
    label: string;
    icon?: NaifIconKey;
    disabled?: boolean;
    disabledReason?: string;
    value?: string;
    badge?: string | number;
    badgeStatus?: NaifMenuLinkStatus;
    dot?: boolean;
    dotStatus?: NaifMenuLinkStatus;
    trailingIcon?: NaifIconKey;
    routerLink?: NaifRouterLink;
    href?: string;
}
export interface NaifMenuSection {
    label: string;
    icon?: NaifIconKey;
    expanded?: boolean;
    items: NaifMenuLink[];
}
@Component
  selector: "naif-section-menu"
  input sections required
  input activeId
  input collapsible
  input showIcons
  input density
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  output activeIdChange (activeId)
  output select
export declare class NaifSectionMenu {
    constructor();
    readonly sections: import("@angular/core").InputSignal<NaifMenuSection[]>;
    readonly activeId: import("@angular/core").ModelSignal<string | null>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly showIcons: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly density: import("@angular/core").InputSignal<"comfortable" | "compact" | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifMenuLink>;
}
```

## @akcelik/naif/segmented

```ts
export interface NaifSegmentedOption<T = unknown> {
    value: T;
    label: string;
    icon?: NaifIconKey;
    count?: number;
    countStatus?: NaifStatus;
    countLabel?: (count: number) => string;
    disabled?: boolean;
    status?: 'warning' | 'critical';
    disabledReason?: string;
}
export type NaifSegmentedSize = NaifControlSize;
@Component
  selector: "naif-segmented"
  input options
  input value
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input size
  input block
  input name
  input disabled
  input disabledReason
  input iconOnly
  input round
  output valueChange (value)
export declare class NaifSegmented<T = unknown> implements ControlValueAccessor {
    readonly options: import("@angular/core").InputSignal<readonly NaifSegmentedOption<T>[]>;
    readonly value: import("@angular/core").ModelSignal<T | null>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly size: import("@angular/core").InputSignal<NaifControlSize>;
    readonly block: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly name: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly iconOnly: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly round: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: T | null) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/sheet

```ts
export type NaifHeadingLevel = 2 | 3 | 4 | 5 | 6;
@Directive
  selector: "[naifSheetActions]"
export declare class NaifSheetActions {
}
@Directive
  selector: "[naifSheetRow]"
export declare class NaifSheetRow {
}
@Component
  selector: "naif-sheet-footer"
  content *
export declare class NaifSheetFooter {
}
@Component
  selector: "naif-sheet"
  input title
  input context
  input level
  input description
  content [naifSheetActions]
  content *
  content naif-sheet-footer
export declare class NaifSheet {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly context: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly description: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/shell

```ts
export interface NaifShellText {
    lang: string;
    skip: string;
    menu: string;
    views: string;
    navigator: string;
    tasks: string;
    filter: string;
    filterPlaceholder: string;
    reveal: string;
    collapseAll: string;
    resize: string;
    collapse: string;
    close: string;
    more: string;
    expand: string;
    collapseRail: string;
    recentTasks: string;
    running: (count: string) => string;
    failed: (count: string) => string;
    noneRunning: string;
    stateRunning: string;
    stateDone: string;
    stateFailed: string;
    alarms: string;
    critical: (count: string) => string;
    warning: (count: string) => string;
    noAlarms: string;
    allTasks: string;
    showTasks: string;
    hideTasks: string;
    clearEnded: string;
    noTasks: string;
    columns: {
        task: string;
        object: string;
        status: string;
        started: string;
    };
    ended: (task: {
        name: string;
        ok: boolean;
        object?: string;
        detail?: string;
    }) => string;
}
export declare const NAIF_SHELL_TEXT_EN: NaifShellText;
export declare const NAIF_SHELL_TEXT: InjectionToken<NaifShellText>;
export declare function provideNaifShellText(text: NaifTextPart<NaifShellText>): Provider;
export type NaifTaskState = 'running' | 'done' | 'failed';
export interface NaifTask {
    readonly id: number;
    readonly name: string;
    readonly object?: string;
    readonly state: NaifTaskState;
    readonly progress?: number;
    readonly detail?: string;
    readonly started: Date;
    readonly ended?: Date;
}
export interface NaifTaskOptions {
    name: string;
    object?: string;
    progress?: number;
    detail?: string;
    started?: Date;
}
export type NaifTaskChanges = Partial<Pick<NaifTask, 'name' | 'object' | 'progress' | 'detail'>>;
export interface NaifTaskRef {
    readonly id: number;
    update(changes: NaifTaskChanges): void;
    finish(detail?: string): void;
    fail(detail?: string): void;
}
export declare class NaifTasks {
    readonly all: Signal<readonly NaifTask[]>;
    readonly running: Signal<NaifTask[]>;
    readonly failed: Signal<NaifTask[]>;
    readonly panelOpen: Signal<boolean>;
    readonly unread: Signal<NaifTask[]>;
    add(options: NaifTaskOptions): NaifTaskRef;
    ref(id: number): NaifTaskRef;
    update(id: number, changes: NaifTaskChanges): void;
    finish(id: number, detail?: string): void;
    fail(id: number, detail?: string): void;
    remove(id: number): void;
    clearEnded(): void;
    isRead(id: number): boolean;
    markRead(id: number): void;
    markAllRead(): void;
    showPanel(focus?: boolean): void;
    hidePanel(): void;
    togglePanel(): void;
}
export type NaifShellTier = 'wide' | 'mid' | 'drawer' | 'narrow';
export declare class NaifShellService {
    readonly mobileNavOpen: WritableSignal<boolean>;
    readonly navId: string;
    drawerToggle: HTMLElement | null;
    readonly leadColumns: WritableSignal<readonly number[]>;
    readonly railTone: WritableSignal<string | null>;
    readonly headerPresent: WritableSignal<boolean>;
    closeNav(): void;
}
interface ShellSearch {
    focus(): void;
}
@Component
  selector: "naif-shell"
  input navWidth
  input navCollapsed
  input drawerOpen
  input storageKey
  input searchShortcut
  input skipLinkLabel
  input skipLinkTarget
  input closeNavLabel
  input closeNavOnNavigate
  output navWidthChange (navWidth)
  output navCollapsedChange (navCollapsed)
  output drawerOpenChange (drawerOpen)
  content naif-header, header[naif-shell-bar]
  content naif-state-ribbon
  content *
  content naif-footer, footer[naif-taskbar]
export declare class NaifShell implements OnInit {
    readonly navWidth: import("@angular/core").ModelSignal<number | null>;
    readonly navCollapsed: import("@angular/core").ModelSignal<boolean>;
    readonly drawerOpen: import("@angular/core").ModelSignal<boolean>;
    readonly storageKey: import("@angular/core").InputSignal<string>;
    readonly searchShortcut: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly skipLinkLabel: import("@angular/core").InputSignal<string>;
    readonly skipLinkTarget: import("@angular/core").InputSignal<string | null>;
    readonly closeNavLabel: import("@angular/core").InputSignal<string>;
    readonly closeNavOnNavigate: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly tier: import("@angular/core").Signal<NaifShellTier>;
    constructor();
    ngOnInit(): void;
    showNav(from?: HTMLElement | null): void;
    hideNav(): void;
    openDrawer(from?: HTMLElement | null): void;
    closeDrawer(returnFocus?: boolean): void;
    toggleDrawer(from?: HTMLElement | null): void;
    objectChosen(): void;
    focusSearch(): void;
}
@Directive
  selector: "[naifShellMain]"
  input id
export declare class NaifShellMain {
    readonly id: import("@angular/core").InputSignal<string>;
    constructor();
}
@Directive
  selector: "[naifShellSearch]"
export declare class NaifShellSearch implements ShellSearch {
    constructor();
}
export interface NaifHeaderActionConfig {
    label: string;
    icon?: string;
    overflow?: 'phone' | 'never';
    run?: () => void;
}
@Directive
  selector: "[naifHeaderAction]"
  input naifHeaderAction (config) required
export declare class NaifHeaderAction {
    readonly config: import("@angular/core").InputSignal<NaifHeaderActionConfig>;
    readonly template: TemplateRef<unknown>;
}
@Component
  selector: "naif-header"
  input drawerToggleAriaLabel
  input accent
  input overflowBreakpoint
  input overflowLabel
  content *
export declare class NaifHeader {
    readonly drawerToggleAriaLabel: import("@angular/core").InputSignal<string>;
    readonly accent: import("@angular/core").InputSignal<string>;
    readonly overflowBreakpoint: import("@angular/core").InputSignal<number>;
    readonly overflowLabel: import("@angular/core").InputSignal<string>;
    constructor();
}
@Component
  selector: "naif-vertical-nav"
  input drawerMaxWidth
  input closeButton
  input closeLabel
  input trapFocus
  content *
export declare class NaifVerticalNav {
    readonly drawerMaxWidth: import("@angular/core").InputSignal<string>;
    readonly closeButton: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly trapFocus: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
@Component
  selector: "naif-footer"
  content *
export declare class NaifFooter {
    constructor();
}
export type NaifRailStatus = 'accent' | 'success' | 'warning' | 'critical';
export interface NaifRailItem {
    id: string;
    label: string;
    icon: string;
    badge?: string | number;
    badgeStatus?: NaifRailStatus;
    disabled?: boolean;
    placement?: 'top' | 'bottom';
    routerLink?: NaifRouterLink;
    href?: string;
    dot?: boolean;
    dotStatus?: NaifRailStatus;
    trailingIcon?: string;
}
@Component
  selector: "naif-rail"
  input items required
  input activeId
  input collapsed
  input collapsible
  input ariaLabel
  input expandAriaLabel
  input collapseAriaLabel
  input collapseText
  output activeIdChange (activeId)
  output collapsedChange (collapsed)
  output select
export declare class NaifRail {
    readonly items: import("@angular/core").InputSignal<NaifRailItem[]>;
    readonly activeId: import("@angular/core").ModelSignal<string | null>;
    readonly collapsed: import("@angular/core").ModelSignal<boolean>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly expandAriaLabel: import("@angular/core").InputSignal<string>;
    readonly collapseAriaLabel: import("@angular/core").InputSignal<string>;
    readonly collapseText: import("@angular/core").InputSignal<string>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifRailItem>;
    constructor();
}
@Component
  selector: "header[naif-shell-bar]"
  input product required
  input glyph
  input menuLabel
  content [naifShellSearch]
  content *
export declare class NaifShellBar {
    readonly product: InputSignal<string>;
    readonly glyph: InputSignal<NaifIconKey>;
    readonly menuLabel: InputSignal<string>;
    constructor();
}
@Component
  selector: "nav[naif-shell-rail]"
  input view
  input label
  input id
  output viewChange (view)
  content *
export declare class NaifShellRail {
    readonly view: import("@angular/core").ModelSignal<string>;
    readonly label: InputSignal<string>;
    readonly id: InputSignal<string>;
    constructor();
}
@Component
  selector: "button[naif-shell-view]"
  input view
  input icon required
  input end
export declare class NaifShellView {
    readonly view: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey>;
    readonly end: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
@Component
  selector: "nav[naif-shell-nav]"
  input title
  input label
  input id
  input filter
  input filterLabel
  input filterPlaceholder
  input summary
  input total
  output filterChange (filter)
  output reveal
  output collapseAll
  content *
export declare class NaifShellNav {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly id: import("@angular/core").InputSignal<string>;
    readonly filter: import("@angular/core").ModelSignal<string>;
    readonly filterLabel: import("@angular/core").InputSignal<string>;
    readonly filterPlaceholder: import("@angular/core").InputSignal<string>;
    readonly summary: import("@angular/core").InputSignal<string>;
    readonly total: import("@angular/core").InputSignal<string>;
    readonly reveal: import("@angular/core").OutputEmitterRef<void>;
    readonly collapseAll: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
export interface NaifAlarmSummary {
    critical: number;
    warning: number;
}
@Component
  selector: "footer[naif-taskbar]"
  input label
  input alarms
  content *
export declare class NaifTaskbar {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly alarms: import("@angular/core").InputSignal<NaifAlarmSummary | null>;
    constructor();
}
export type { NaifShellRegion };
```

## @akcelik/naif/signpost

```ts
export type NaifSignpostPosition = 'top' | 'bottom' | 'left' | 'right';
@Component
  selector: "naif-signpost"
  input placement
  input position
  input ariaLabel
  input inline
  content [naifSignpostTrigger]
  content *
export declare class NaifSignpost {
    readonly placement: import("@angular/core").InputSignal<NaifSignpostPosition | undefined>;
    readonly position: import("@angular/core").InputSignal<NaifSignpostPosition | undefined>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly open: import("@angular/core").WritableSignal<boolean>;
    toggle(): void;
    close(restore?: boolean): void;
}
@Directive
  selector: "[naifSignpostTrigger]"
export declare class NaifSignpostTrigger {
}
```

## @akcelik/naif/speed-dial

```ts
export type NaifSpeedDialDirection = 'up' | 'down' | 'left' | 'right';
@Component
  selector: "naif-speed-dial"
  input icon
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input direction
  input inline
  content *
export declare class NaifSpeedDial {
    readonly icon: InputSignal<NaifIconKey>;
    readonly ariaLabel: InputSignal<string>;
    readonly ariaLabelAttribute: InputSignal<string>;
    readonly direction: InputSignal<NaifSpeedDialDirection>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
}
```

## @akcelik/naif/spinner

```ts
export type NaifSpinnerSize = 'sm' | 'md' | 'lg';
@Component
  selector: "naif-spinner"
  input size
  input label
  input caption
  input delayed
export declare class NaifSpinner {
    readonly size: import("@angular/core").InputSignal<NaifSpinnerSize>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly caption: import("@angular/core").InputSignal<string>;
    readonly delayed: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/split-button

```ts
@Component
  selector: "naif-split-button"
  input label required
  input items
  input icon
  input solid
  input disabled
  input disabledReason
  input menuLabel
  output action
  output select
  output picked
export declare class NaifSplitButton {
    readonly label: InputSignal<string>;
    readonly items: InputSignal<readonly NaifMenuItem[]>;
    readonly icon: InputSignal<NaifIconKey | undefined>;
    readonly solid: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: InputSignal<string>;
    readonly menuLabel: InputSignal<string>;
    readonly action: import("@angular/core").OutputEmitterRef<void>;
    readonly select: import("@angular/core").OutputEmitterRef<NaifMenuItem>;
    readonly picked: import("@angular/core").OutputEmitterRef<NaifMenuItem>;
}
```

## @akcelik/naif/splitter

```ts
@Component
  selector: "naif-splitter"
  input split
  input min
  input max
  input unit
  input minSize
  input maxSize
  input collapsible
  input collapsed
  input orientation
  input vertical
  input gutterLabel
  input collapsedLabel
  input step
  output splitChange (split)
  output collapsedChange (collapsed)
  content [naifPaneStart]
  content [naifPaneEnd]
export declare class NaifSplitter {
    readonly split: import("@angular/core").ModelSignal<number>;
    readonly min: import("@angular/core").InputSignal<number>;
    readonly max: import("@angular/core").InputSignal<number>;
    readonly unit: import("@angular/core").InputSignal<"percent" | "px">;
    readonly minSize: import("@angular/core").InputSignal<number | null>;
    readonly maxSize: import("@angular/core").InputSignal<number | null>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapsed: import("@angular/core").ModelSignal<boolean>;
    readonly orientation: import("@angular/core").InputSignal<"horizontal" | "vertical" | undefined>;
    readonly vertical: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly gutterLabel: import("@angular/core").InputSignal<string>;
    readonly collapsedLabel: import("@angular/core").InputSignal<string>;
    readonly step: import("@angular/core").InputSignal<number>;
    constructor();
}
export declare const NAIF_RESIZE_HANDLE_STYLES: string;
@Directive
  selector: "[naifResizeHandle]"
  exportAs: naifResizeHandle
  input naifResizeHandle (axis)
  input size
  input min
  input max
  input step
  input collapsible
  input collapsed
  input collapsedLabel
  input side
  output sizeChange (size)
  output collapsedChange (collapsed)
export declare class NaifResizeHandle {
    readonly axis: import("@angular/core").InputSignalWithTransform<"x" | "y", "" | "x" | "y" | null | undefined>;
    readonly size: import("@angular/core").ModelSignal<number>;
    readonly min: import("@angular/core").InputSignal<number>;
    readonly max: import("@angular/core").InputSignal<number>;
    readonly step: import("@angular/core").InputSignal<number>;
    readonly collapsible: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly collapsed: import("@angular/core").ModelSignal<boolean>;
    readonly collapsedLabel: import("@angular/core").InputSignal<string>;
    readonly side: import("@angular/core").InputSignal<"after" | "before">;
    readonly dragging: import("@angular/core").WritableSignal<boolean>;
    constructor();
}
```

## @akcelik/naif/stack

```ts
@Component
  selector: "naif-stack"
  content *
export declare class NaifStack {
}
@Component
  selector: "div[naif-stack-item], div[naifStackItem], naif-stack-item"
  input label required
  content *
export declare class NaifStackItem {
    readonly label: import("@angular/core").InputSignal<string>;
    constructor();
}
```

## @akcelik/naif/stat-strip

```ts
declare const MOST: {
    readonly l: 6;
    readonly m: 3;
    readonly s: 2;
};
type Size = keyof typeof MOST;
interface Place {
    first: boolean;
    span: number;
}
@Component
  selector: "naif-stat-strip"
  input aria-label (ariaLabel)
  content *
export declare class NaifStatStrip {
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
}
@Component
  selector: "div[naif-stat]"
  input label required
  input value
  input unit
  input format
  input status
  input statusLabel
  input description
  input descriptionMono
  input stale
  input asOf
  content *
export declare class NaifStat {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly value: import("@angular/core").InputSignal<string | number | null | undefined>;
    readonly unit: import("@angular/core").InputSignal<string>;
    readonly format: import("@angular/core").InputSignal<Intl.NumberFormatOptions>;
    readonly status: import("@angular/core").InputSignal<NaifMetricStatus>;
    readonly statusLabel: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly descriptionMono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stale: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly asOf: import("@angular/core").InputSignal<string | Date | null | undefined>;
}
```

## @akcelik/naif/state-compare

```ts
export type NaifStateCompareState = 'in-sync' | 'pending' | 'drift' | 'unknown';
export type NaifStateCompareAction = 'apply' | 'remediate';
export type NaifStateEquals<V = unknown> = (a: V, b: V) => boolean;
export interface NaifStateLayers<V = unknown> {
    desired: V;
    configured: V;
    observed: V;
    stale?: boolean;
}
export interface NaifStateComparison {
    state: NaifStateCompareState;
    highlight: {
        configured: boolean;
        observed: boolean;
    };
    action: NaifStateCompareAction | null;
}
export interface NaifStateSummary {
    drift: number;
    pending: number;
    inSync: number;
    unknown: number;
    total: number;
}
export declare function naifStateEquals(a: unknown, b: unknown): boolean;
export declare function naifStateCompare<V>(layers: NaifStateLayers<V>, equals?: NaifStateEquals<V>): NaifStateComparison;
export declare function naifStateSummary(comparisons: Iterable<NaifStateComparison>): NaifStateSummary;
export interface NaifStateCompareText {
    lang: string;
    noun: string;
    columns: {
        property: string;
        desired: string;
        configured: string;
        observed: string;
        status: string;
        action: string;
    };
    inSync: string;
    pending: string;
    drift: string;
    unknown: string;
    since: string;
    notApplied: string;
    now: string;
    differs: string;
    lastKnown: string;
    apply: string;
    remediate: string;
    history: string;
    reconcile: string;
    summary: {
        drift: (count: string) => string;
        pending: (count: string) => string;
        inSync: (count: string) => string;
        unknown: (count: string) => string;
        reconciled: string;
    };
    terms: {
        desired: string;
        configured: string;
        observed: string;
    };
    on: string;
    off: string;
}
export declare const NAIF_STATE_COMPARE_TEXT_EN: NaifStateCompareText;
export declare const NAIF_STATE_COMPARE_TEXT: InjectionToken<NaifStateCompareText>;
export declare function provideNaifStateCompareText(text: NaifTextPart<NaifStateCompareText>): Provider;
export interface NaifStateProperty<V = unknown> {
    id?: NaifDatagridId;
    name: string;
    technical?: string | null;
    desired: V;
    configured: V;
    observed: V;
    unit?: string | null;
    mono?: boolean;
    format?: (value: V) => string | NaifDatagridValue | null | undefined;
    equals?: NaifStateEquals<V>;
    since?: Date | string | null;
    stale?: boolean;
    asOf?: Date | string | null;
    loading?: boolean | number;
    disabled?: boolean;
    disabledReason?: string;
}
interface Shown {
    text: string | null;
    unit: string | null;
    mono: boolean;
}
interface Clock {
    local: string;
    iso: string;
}
interface Row<V> {
    id: NaifDatagridId;
    property: NaifStateProperty<V>;
    comparison: NaifStateComparison;
    desired: Shown;
    configured: Shown;
    observed: Shown;
    hasConfigured: boolean;
    since: Clock | null;
}
@Component
  selector: "naif-state-compare"
  input properties
  input equals
  input ariaLabel
  input ariaLabelledby
  input reconciledAt
  input reconciling
  input reconcileDisabled
  input reconcileDisabledReason
  input dense
  input loading
  input flush
  input rowState
  output apply
  output remediate
  output reconcile
  output history
export declare class NaifStateCompare<V = unknown> {
    readonly properties: import("@angular/core").InputSignal<readonly NaifStateProperty<V>[]>;
    readonly equals: import("@angular/core").InputSignal<NaifStateEquals<V>>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabelledby: import("@angular/core").InputSignal<string>;
    readonly reconciledAt: import("@angular/core").InputSignal<string | Date | null | undefined>;
    readonly reconciling: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly reconcileDisabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly reconcileDisabledReason: import("@angular/core").InputSignal<string>;
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly rowState: import("@angular/core").InputSignal<((property: NaifStateProperty<V>) => string | null | undefined) | null>;
    readonly apply: import("@angular/core").OutputEmitterRef<NaifStateProperty<V>>;
    readonly remediate: import("@angular/core").OutputEmitterRef<NaifStateProperty<V>>;
    readonly reconcile: import("@angular/core").OutputEmitterRef<void>;
    readonly history: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
```

## @akcelik/naif/state-ribbon

```ts
@Directive
  selector: "[naifStateRibbonActions], [naifRibbonActions]"
export declare class NaifStateRibbonActions {
}
export type NaifStateRibbonAlign = 'content' | 'full';
@Component
  selector: "naif-state-ribbon"
  input status
  input tone
  input state
  input pulse
  input align
  input label
  input announce
  content *
  content [naifStateRibbonActions], [naifRibbonActions]
export declare class NaifStateRibbon {
    readonly status: import("@angular/core").InputSignal<NaifStatus | undefined>;
    readonly tone: import("@angular/core").InputSignal<NaifStatus | undefined>;
    readonly state: import("@angular/core").InputSignal<string>;
    readonly pulse: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly align: import("@angular/core").InputSignal<NaifStateRibbonAlign>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly announce: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    constructor();
}
```

## @akcelik/naif/status-dot

```ts
export type NaifStatusDotSize = 'sm' | 'md';
@Component
  selector: "naif-status-dot"
  input status
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input label
  input size
  input pulse
  input variant
export declare class NaifStatusDot {
    constructor();
    readonly status: import("@angular/core").InputSignal<NaifStatus | NaifStatusExtra>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly size: import("@angular/core").InputSignal<NaifStatusDotSize>;
    readonly pulse: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly variant: import("@angular/core").InputSignal<"ring" | "solid">;
}
```

## @akcelik/naif/status-matrix

```ts
export type NaifMatrixState = 'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'unjudged' | 'off-subject';
export interface NaifMatrixAxis {
    id: string;
    code?: string;
    label: string;
    hint?: string;
    kind?: 'subject' | 'summary';
}
export interface NaifMatrixCell {
    row: string;
    col: string;
    state: NaifMatrixState;
    detail?: string;
}
export interface NaifMatrixCellRef {
    row: string;
    col: string;
}
export interface NaifMatrixCellEvent {
    row: NaifMatrixAxis;
    col: NaifMatrixAxis;
    state: NaifMatrixState;
    cell: NaifMatrixCell | null;
}
export type NaifMatrixRollup = 'none' | 'row' | 'col' | 'both';
@Component
  selector: "naif-status-matrix"
  input rows
  input cols
  input cells
  input defaultState
  input rowHeading
  input label
  input emptyText
  input rollup
  input rollupLabel
  input rowIds
  input stateText
  input navigable
  input selected
  input legend
  output selectedChange (selected)
  output cellActivate
export declare class NaifStatusMatrix {
    readonly rows: import("@angular/core").InputSignal<NaifMatrixAxis[]>;
    readonly cols: import("@angular/core").InputSignal<NaifMatrixAxis[]>;
    readonly cells: import("@angular/core").InputSignal<NaifMatrixCell[]>;
    readonly defaultState: import("@angular/core").InputSignal<NaifMatrixState>;
    readonly rowHeading: import("@angular/core").InputSignal<string>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly rollup: import("@angular/core").InputSignal<NaifMatrixRollup>;
    readonly rollupLabel: import("@angular/core").InputSignal<string>;
    readonly rowIds: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly stateText: import("@angular/core").InputSignal<Partial<Record<NaifMatrixState, string>> | null>;
    readonly navigable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly selected: import("@angular/core").ModelSignal<NaifMatrixCellRef | null>;
    readonly legend: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly cellActivate: import("@angular/core").OutputEmitterRef<NaifMatrixCellEvent>;
}
```

## @akcelik/naif/steps

```ts
export type NaifStepPhase = 'planned' | 'pending' | 'active' | 'done' | 'failed' | 'skipped' | 'blocked';
export interface NaifStepState {
    id: string;
    label: string;
    state: NaifStepPhase;
    description?: string;
}
export type NaifStepsLabels = NaifText['stepState'];
@Directive
  selector: "ng-template[naifStepAction]"
export declare class NaifStepAction {
}
@Component
  selector: "naif-steps"
  input steps required
  input variant
  input appearance
  input names
  input orientation
  input numbered
  input dense
  input label
  input wrap
  input labels
export declare class NaifSteps {
    readonly steps: import("@angular/core").InputSignal<NaifStepState[]>;
    readonly variant: import("@angular/core").InputSignal<"cards" | "dots" | "pills" | "rail" | undefined>;
    readonly appearance: import("@angular/core").InputSignal<"cards" | "dots" | "pills" | "rail" | undefined>;
    readonly names: import("@angular/core").InputSignal<"none" | "only" | "under">;
    readonly orientation: import("@angular/core").InputSignal<"horizontal" | "vertical">;
    readonly numbered: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly dense: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly wrap: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly labels: import("@angular/core").InputSignal<Partial<{
        planned: string;
        pending: string;
        active: string;
        done: string;
        failed: string;
        skipped: string;
        blocked: string;
    }>>;
}
```

## @akcelik/naif/table

```ts
export interface NaifColumn {
    key: string;
    label: string;
    align?: 'start' | 'center' | 'end';
    width?: string;
}
export type NaifRow = Record<string, unknown>;
export interface NaifCellContext {
    $implicit: NaifRow;
    row: NaifRow;
    value: unknown;
    column: NaifColumn;
}
@Directive
  selector: "[naifCell]"
  input naifCell (key) required
export declare class NaifCellDef {
    readonly key: import("@angular/core").InputSignal<string>;
}
@Component
  selector: "naif-table"
  input columns required
  input rows required
  input striped
  input hover
  input emptyText
  input loading
  input label
  input rowState
export declare class NaifTable {
    readonly columns: import("@angular/core").InputSignal<NaifColumn[]>;
    readonly rows: import("@angular/core").InputSignal<NaifRow[]>;
    readonly striped: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly hover: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly rowState: import("@angular/core").InputSignal<((row: NaifRow, index: number) => string | null) | null>;
    constructor();
}
```

## @akcelik/naif/tabs

```ts
export type NaifTabCountStatus = 'neutral' | 'warning' | 'critical';
export interface NaifTabItem {
    id: string;
    label: string;
    count?: number | string | null;
    countStatus?: NaifTabCountStatus;
    countLabel?: string;
    href?: string;
    link?: NaifRouterLink;
    queryParams?: Params;
    fragment?: string;
    disabled?: boolean;
    disabledReason?: string;
}
@Component
  selector: "naif-tab"
  input label required
  input disabled
  input disabledReason
  content *
export declare class NaifTab {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly panelId: string;
    readonly buttonId: string;
    readonly active: import("@angular/core").Signal<boolean>;
    readonly keepAlive: import("@angular/core").Signal<boolean>;
}
@Component
  selector: "naif-tabs"
  input selectedIndex
  input keepAlive
  input items
  input activeId
  input mode
  input aria-label (ariaLabel)
  output selectedIndexChange (selectedIndex)
  output activeIdChange (activeId)
  content *
export declare class NaifTabs {
    readonly tabs: import("@angular/core").Signal<readonly NaifTab[]>;
    readonly selectedIndex: import("@angular/core").ModelSignal<number>;
    readonly keepAlive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly items: import("@angular/core").InputSignal<readonly NaifTabItem[]>;
    readonly activeId: import("@angular/core").ModelSignal<string | null>;
    readonly mode: import("@angular/core").InputSignal<"links" | "tablist">;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    constructor();
    select(index: number): void;
}
@Directive
  selector: "[naifTabPanel]"
  input naifTabPanel required
  input naifTabPanelOf (of) required
export declare class NaifTabPanel {
    readonly naifTabPanel: import("@angular/core").InputSignal<string>;
    readonly of: import("@angular/core").InputSignal<NaifTabs>;
    constructor();
}
```

## @akcelik/naif/tag

```ts
@Directive
  selector: "[naifTagLeading]"
export declare class NaifTagLeading {
}
export type NaifTagStatus = NaifStatus;
@Component
  selector: "naif-tag"
  input status
  input removable
  input disabled
  input label
  input removeLabel
  input activateLabel
  input href
  input target
  input interactive
  input shape
  input mono
  output removed
  output activated
  content [naifTagLeading]
  content *
export declare class NaifTag {
    readonly status: import("@angular/core").InputSignal<NaifStatus>;
    readonly removable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly removeLabel: import("@angular/core").InputSignal<string>;
    readonly activateLabel: import("@angular/core").InputSignal<string>;
    readonly href: import("@angular/core").InputSignal<string | null>;
    readonly target: import("@angular/core").InputSignal<string>;
    readonly interactive: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly shape: import("@angular/core").InputSignal<"default" | "pill">;
    readonly mono: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly removed: import("@angular/core").OutputEmitterRef<void>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
    constructor();
}
@Component
  selector: "button[naif-tag-add]"
  input disabled
  input disabledReason
  content *
export declare class NaifTagAdd {
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    constructor();
}
```

## @akcelik/naif/text

```ts
export interface NaifText {
    lang: string;
    asOf: {
        head: string;
        tail: string;
    };
    outOfDate: string;
    notRead: string;
    staleValue: (value: string) => string;
    threshold: (value: string, at: string, over: boolean) => string;
    remove: (what: string) => string;
    copy: (what: string) => string;
    copied: string;
    copyFailed: string;
    code: string;
    copyCode: string;
    collapse: string;
    expand: string;
    edit: string;
    save: string;
    cancel: string;
    finishEditing: (what: string) => string;
    editingNote: string;
    summary: string;
    select: string;
    filter: string;
    noMatch: string;
    noOptions: string;
    useValue: (typed: string) => string;
    loading: string;
    dismiss: string;
    close: string;
    breadcrumb: string;
    moreLevels: string;
    sections: string;
    confirm: string;
    typeToConfirm: {
        head: string;
        tail: string;
    };
    more: (count: string) => string;
    alert: string;
    alertBar: NaifAlertBarLabels;
    environment: string;
    showPassword: string;
    capsLock: string;
    strength: readonly string[];
    increment: string;
    decrement: string;
    character: (index: number, count: number) => string;
    dropFiles: string;
    browse: string;
    steps: string;
    stepOf: (step: string, count: string) => string;
    stepDone: (step: string) => string;
    incomplete: (step: string) => string;
    back: string;
    next: string;
    submitting: string;
    finish: string;
    stepsCompleted: (done: string, count: string) => string;
    kinds: Record<NaifKind, string>;
    panel: string;
    details: string;
    commandSearch: string;
    noMatchesFor: string;
    searching: string;
    skip: string;
    done: string;
    keyboardShortcuts: string;
    noShortcuts: string;
    showShortcuts: string;
    generalShortcuts: string;
    selectDate: string;
    openCalendar: string;
    previousMonth: string;
    nextMonth: string;
    hour: string;
    minute: string;
    timeRange: string;
    selectTimeRange: string;
    quickRanges: string;
    absoluteRange: string;
    from: string;
    to: string;
    apply: string;
    rangeOrder: string;
    noItems: string;
    clearSelection: string;
    search: string;
    clearSearch: string;
    empty: string;
    changedTo: (value: string) => string;
    valueCleared: string;
    presence: (name: string, state: string) => string;
    presenceState: {
        online: string;
        busy: string;
        offline: string;
    };
    stepState: {
        planned: string;
        pending: string;
        active: string;
        done: string;
        failed: string;
        skipped: string;
        blocked: string;
    };
    live: {
        live: string;
        liveEvery: (seconds: number) => string;
        connecting: string;
        reconnecting: string;
        paused: string;
        stale: (relative: string) => string;
        justNow: string;
        minutesAgo: (n: number) => string;
        hoursAgo: (n: number) => string;
    };
    systemState: string;
    qrCode: string;
    newTab: string;
    log: {
        title: string;
        follow: string;
        wrap: string;
        wrapLimit: string;
        lines: (count: string) => string;
        empty: string;
    };
    table: string;
    pagination: string;
    previousPage: string;
    nextPage: string;
    page: (n: string) => string;
    firstPage: string;
    lastPage: string;
    results: (count: string) => string;
    clearFilters: string;
    removeFilter: (what: string) => string;
    available: string;
    assigned: string;
    assignSelected: string;
    unassignSelected: string;
    selectFirst: string;
    reorderHint: string;
    moved: (item: string, position: string, total: string) => string;
    movedTo: (item: string, list: string, position: string, total: string) => string;
    change: (from: string, to: string) => string;
    changeSet: (to: string) => string;
    changeRemoved: (from: string) => string;
    diff: string;
    before: string;
    after: string;
    unchanged: (count: string) => string;
    copyAfter: string;
    lineAdded: string;
    lineRemoved: string;
    timeline: {
        success: string;
        warning: string;
        critical: string;
    };
    matrix: {
        states: Record<'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'unjudged' | 'off-subject', string>;
        worst: string;
        empty: string;
        ofRow: (column: string) => string;
        summary: string;
        count: (checks: string, subjects: string) => string;
    };
    heatmap: string;
    noData: string;
    heatmapSummary: (name: string, rows: string, cols: string, min: string, max: string) => string;
    above: (count: string, at: string) => string;
    toolbarLabel: string;
    toolbarSelected: (count: string) => string;
    toolbarClear: string;
    menubarLabel: string;
    moreActions: string;
    splitterLabel: string;
    splitterCollapsed: string;
    productSwitch: string;
    notificationsLabel: string;
    notificationsUnread: (count: string) => string;
    notificationsMarkRead: string;
    notificationsClear: string;
    notificationsEmpty: string;
    speedDialLabel: string;
    windowMinimize: string;
    windowMaximize: string;
    windowRestore: string;
    windowResize: (corner: string) => string;
    windowDock: string;
    windowRestoreChip: (heading: string) => string;
    windowCloseChip: (heading: string) => string;
    chatLabel: string;
    chatTyping: string;
    chatAuthors: {
        user: string;
        assistant: string;
        system: string;
    };
    chatMessage: string;
    chatSend: string;
    chatStop: string;
    rating: string;
    ratingStar: (star: string, max: string) => string;
    pickColor: string;
    colors: string;
    hexColor: string;
    gauge: string;
    progress: string;
    inProgress: string;
    noConnection: string;
    flow: (path: string, live: boolean, caption: string) => string;
    flowAlone: (node: string) => string;
    noWiring: string;
    notWired: string;
    wiring: (devices: number, ports: number, links: number) => string;
    linkState: Record<'neutral' | 'accent' | 'success' | 'warning' | 'critical', string>;
    statusLabel: Record<'neutral' | 'accent' | 'success' | 'warning' | 'critical' | 'off' | 'pending' | 'unknown', string>;
}
export interface NaifAlertBarLabels {
    region: string;
    ledger: string;
    prev: string;
    next: string;
    dismiss: string;
    position: (n: number, total: number) => string;
    severity: (name: string, count: number, total: number) => string;
    info: string;
    success: string;
    warning: string;
    critical: string;
}
export declare const NAIF_TEXT_EN: NaifText;
export declare const NAIF_TEXT: InjectionToken<NaifText>;
export type NaifTextOverrides = NaifTextPart<NaifText>;
export declare function provideNaifText(text: NaifTextOverrides): Provider;
export interface NaifMoment {
    local: string;
    iso: string;
}
export declare function naifMoment(value: Date | string | number | null | undefined, locale: string, now?: number): NaifMoment | null;
```

## @akcelik/naif/theme

```ts
export type NaifMode = 'dark' | 'light';
export type NaifThemeMode = NaifMode | 'system';
export type NaifPalette = 'arctic' | 'ember' | 'sage' | 'naif';
export interface NaifPaletteInfo {
    id: NaifPalette;
    label: string;
    swatch: string;
}
export declare const NAIF_PALETTES: readonly NaifPaletteInfo[];
export declare const NAIF_THEME_KEY = "naif-theme";
export declare const NAIF_PALETTE_KEY = "naif-palette";
export declare const NAIF_DENSITY_KEY = "naif-density";
export declare const NAIF_BOOT_SCRIPT: string;
export declare class NaifThemeService {
    readonly choice: import("@angular/core").Signal<NaifThemeMode>;
    readonly mode: import("@angular/core").Signal<NaifMode>;
    readonly isDark: import("@angular/core").Signal<boolean>;
    readonly palette: import("@angular/core").Signal<NaifPalette>;
    readonly palettes: readonly NaifPaletteInfo[];
    constructor();
    setMode(mode: NaifThemeMode): void;
    toggleMode(): void;
    setPalette(palette: NaifPalette): void;
}
export type NaifDensityMode = 'comfortable' | 'compact';
export declare class NaifDensity {
    readonly mode: import("@angular/core").Signal<NaifDensityMode>;
    constructor();
    set(mode: NaifDensityMode): void;
}
@Component
  selector: "naif-theme-switcher"
  input tone
  input lightLabel
  input darkLabel
  input ariaLabel
export declare class NaifThemeSwitcher {
    readonly tone: import("@angular/core").InputSignal<"header" | "surface">;
    readonly lightLabel: import("@angular/core").InputSignal<string>;
    readonly darkLabel: import("@angular/core").InputSignal<string>;
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/time-range

```ts
export interface NaifTimeRange {
    from: Date;
    to: Date;
    presetId?: string;
}
export interface NaifTimeRangePreset {
    id: string;
    label: string;
    ms: number;
}
export declare const NAIF_TIME_RANGE_PRESETS: readonly NaifTimeRangePreset[];
@Component
  selector: "naif-time-range"
  input range
  input presets
  input align
  input size
  input dialogLabel
  input quickLabel
  input absoluteLabel
  input fromLabel
  input toLabel
  input applyLabel
  input invalidLabel
  input placeholderLabel
  input inline
  output rangeChange (range)
  output applied
export declare class NaifTimeRangePicker {
    readonly range: import("@angular/core").ModelSignal<NaifTimeRange | null>;
    readonly presets: import("@angular/core").InputSignal<readonly NaifTimeRangePreset[]>;
    readonly align: import("@angular/core").InputSignal<"end" | "start">;
    readonly size: import("@angular/core").InputSignal<"md" | "sm">;
    readonly dialogLabel: import("@angular/core").InputSignal<string>;
    readonly quickLabel: import("@angular/core").InputSignal<string>;
    readonly absoluteLabel: import("@angular/core").InputSignal<string>;
    readonly fromLabel: import("@angular/core").InputSignal<string>;
    readonly toLabel: import("@angular/core").InputSignal<string>;
    readonly applyLabel: import("@angular/core").InputSignal<string>;
    readonly invalidLabel: import("@angular/core").InputSignal<string>;
    readonly placeholderLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly applied: import("@angular/core").OutputEmitterRef<NaifTimeRange>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    close(returnFocus?: boolean): void;
    refresh(): void;
}
```

## @akcelik/naif/timeline

```ts
export type NaifTimelineState = 'default' | 'current' | 'success' | 'warning' | 'critical';
@Component
  selector: "naif-timeline, ol[naif-timeline], ul[naif-timeline]"
  content *
export declare class NaifTimeline {
}
@Component
  selector: "naif-timeline-item, li[naif-timeline-item]"
  input title required
  input state
  content *
export declare class NaifTimelineItem {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly state: import("@angular/core").InputSignal<NaifTimelineState>;
}
```

## @akcelik/naif/toast

```ts
export type NaifToastType = 'info' | 'success' | 'warning' | 'critical';
export interface NaifToastAction {
    label: string;
    run: (toast: NaifToastRef) => void;
    keepOpen?: boolean;
}
export interface NaifToastOptions {
    type?: NaifToastType;
    duration?: number;
    title?: string;
    description?: string;
    object?: string;
    action?: NaifToastAction | readonly NaifToastAction[];
    progress?: number | 'indeterminate';
}
export interface NaifToast extends Omit<NaifToastOptions, 'type' | 'duration'> {
    id: number;
    type: NaifToastType;
    message: string;
    duration: number;
}
export type NaifToastChanges = Partial<NaifToastOptions> & {
    message?: string;
};
export interface NaifNotification {
    id: number;
    type: NaifToastType;
    title: string;
    message: string;
    timestamp: number;
    read: boolean;
}
export declare const NAIF_NOTIFICATION_HISTORY_LIMIT = 50;
export interface NaifToastRef {
    readonly id: number;
    update(changes: NaifToastChanges): void;
    dismiss(): void;
}
export interface NaifToastDefaults {
    overflow?: () => void;
    closeLabel?: string;
    moreLabel?: (count: number) => string;
}
export declare const NAIF_TOAST_DEFAULTS: InjectionToken<NaifToastDefaults>;
export declare function provideNaifToastDefaults(defaults: NaifToastDefaults): Provider;
@Component
  selector: "naif-toast"
  input toast required
  input closeLabel
  output closed
  output activated
export declare class NaifToastItem {
    readonly toast: import("@angular/core").InputSignal<NaifToastOptions & {
        message: string;
    }>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly activated: import("@angular/core").OutputEmitterRef<NaifToastAction>;
}
export declare class NaifToastService {
    readonly toasts: Signal<NaifToast[]>;
    readonly history: Signal<NaifNotification[]>;
    readonly unreadCount: Signal<number>;
    constructor();
    configure(defaults: NaifToastDefaults): void;
    show(message: string, options?: NaifToastOptions): number;
    info(message: string, duration?: number): number;
    success(message: string, duration?: number): number;
    warning(message: string, duration?: number): number;
    critical(message: string, duration?: number): number;
    update(id: number, changes: NaifToastChanges): void;
    pause(id: number): void;
    resume(id: number): void;
    dismiss(id: number): void;
    clear(): void;
    markRead(id: number): void;
    markAllRead(): void;
    clearHistory(): void;
}
@Component
  selector: "naif-toast-outlet"
  input ariaLabel
  input regionLabel
  input closeLabel
  input dismissLabel
export declare class NaifToastOutlet {
    readonly ariaLabel: import("@angular/core").InputSignal<string>;
    readonly regionLabel: import("@angular/core").InputSignal<string>;
    readonly closeLabel: import("@angular/core").InputSignal<string>;
    readonly dismissLabel: import("@angular/core").InputSignal<string>;
    constructor();
}
```

## @akcelik/naif/toggle

```ts
@Component
  selector: "naif-toggle"
  input checked
  input disabled
  input disabledReason
  input description
  input aria-describedby (ownDescribedBy)
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  output checkedChange (checked)
  content *
  content [naifControlDescription]
export declare class NaifToggle implements ControlValueAccessor {
    readonly checked: import("@angular/core").ModelSignal<boolean>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly ownDescribedBy: import("@angular/core").InputSignal<string | null | undefined>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly isDisabled: import("@angular/core").Signal<boolean>;
    onToggle(event: Event): void;
    writeValue(value: unknown): void;
    registerOnChange(fn: (value: boolean) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/toolbar

```ts
@Directive
  selector: "[naifToolbarCaption]"
export declare class NaifToolbarCaption {
}
@Component
  selector: "naif-toolbar"
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input orientation
  input selectionCount
  input divided
  input selectionLabel
  input clearLabel
  output cleared
  content [naifToolbarCaption]
  content *
export declare class NaifToolbar {
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly orientation: import("@angular/core").InputSignal<"horizontal" | "vertical">;
    readonly selectionCount: import("@angular/core").InputSignal<number>;
    readonly divided: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly selectionLabel: import("@angular/core").InputSignal<((count: number) => string) | null>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly cleared: import("@angular/core").OutputEmitterRef<void>;
}
@Component
  selector: "naif-toolbar-spacer"
export declare class NaifToolbarSpacer {
}
```

## @akcelik/naif/tooltip

```ts
export declare const NAIF_TOOLTIP_STYLES: string;
export type NaifTooltipPosition = 'top' | 'bottom' | 'left' | 'right';
export interface NaifTooltipHandle {
    update(): void;
    point(on: boolean): void;
    detach(): void;
}
export declare class NaifTooltips implements OnDestroy {
    readonly id: string;
    attach(el: HTMLElement, text: () => string | null | undefined, order?: number, position?: () => NaifTooltipPosition | null | undefined): NaifTooltipHandle;
    ngOnDestroy(): void;
}
@Directive
  selector: "[naifTooltip]"
  input naifTooltip (text)
  input placement
  input tooltipPosition
export declare class NaifTooltip {
    readonly text: import("@angular/core").InputSignal<string | null | undefined>;
    readonly placement: import("@angular/core").InputSignal<NaifTooltipPosition | undefined>;
    readonly tooltipPosition: import("@angular/core").InputSignal<NaifTooltipPosition | undefined>;
    constructor();
}
export declare function injectNaifTooltip(anchor: () => HTMLElement | null | undefined, text: () => string | null | undefined, order?: number): string;
export declare function naifShowTooltip(host: HTMLElement, text: string, position?: NaifTooltipPosition, doc?: Document): {
    id: string;
    dispose: () => void;
} | null;
```

## @akcelik/naif/tour

```ts
export interface NaifTourStep {
    target: string | null;
    title: string;
    body: string;
}
@Component
  selector: "naif-tour"
  input open
  input steps required
  input nextLabel
  input backLabel
  input skipLabel
  input doneLabel
  input inline
  output openChange (open)
  output finished
  output closed
  output dismissed
export declare class NaifTour {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly steps: import("@angular/core").InputSignal<NaifTourStep[]>;
    readonly nextLabel: import("@angular/core").InputSignal<string>;
    readonly backLabel: import("@angular/core").InputSignal<string>;
    readonly skipLabel: import("@angular/core").InputSignal<string>;
    readonly doneLabel: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly finished: import("@angular/core").OutputEmitterRef<void>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly dismissed: import("@angular/core").OutputEmitterRef<void>;
    constructor();
    close(): void;
}
```

## @akcelik/naif/transfer

```ts
export interface NaifTransferItem {
    id: string;
    label: string;
    icon?: NaifIconKey;
    disabled?: boolean;
    disabledReason?: string;
    data?: unknown;
}
export interface NaifTransferMove {
    direction: 'assign' | 'unassign';
    ids: string[];
}
@Component
  selector: "naif-transfer"
  input items required
  input assigned
  input sourceLabel
  input targetLabel
  input searchPlaceholder
  input emptyText
  input emptyLabel
  input assignLabel
  input unassignLabel
  input noun
  output assignedChange (assigned)
  output moved
export declare class NaifTransfer {
    readonly items: import("@angular/core").InputSignal<NaifTransferItem[]>;
    readonly assigned: import("@angular/core").ModelSignal<string[]>;
    readonly sourceLabel: import("@angular/core").InputSignal<string>;
    readonly targetLabel: import("@angular/core").InputSignal<string>;
    readonly searchPlaceholder: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly emptyLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly assignLabel: import("@angular/core").InputSignal<string>;
    readonly unassignLabel: import("@angular/core").InputSignal<string>;
    readonly noun: import("@angular/core").InputSignal<string>;
    readonly moved: import("@angular/core").OutputEmitterRef<NaifTransferMove>;
    assign(): void;
    unassign(): void;
}
```

## @akcelik/naif/tree-select

```ts
@Component
  selector: "naif-tree-select"
  input size
  input nodes
  input placeholder
  input clearable
  input emptyText
  input clearLabel
  input disabled
  input disabledReason
  input inline
export declare class NaifTreeSelect extends NaifFieldControl implements ControlValueAccessor {
    readonly size: import("@angular/core").InputSignal<NaifControlSize | undefined>;
    readonly nodes: import("@angular/core").InputSignal<readonly NaifTreeNodeData[]>;
    readonly placeholder: import("@angular/core").InputSignal<string | undefined>;
    readonly clearable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly clearLabel: import("@angular/core").InputSignal<string>;
    readonly disabled: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly disabledReason: import("@angular/core").InputSignal<string>;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly value: import("@angular/core").WritableSignal<string | null>;
    readonly open: import("@angular/core").Signal<boolean>;
    constructor();
    toggle(): void;
    openPanel(): void;
    closePanel(): void;
    close(returnFocus?: boolean): void;
    pick(node: NaifTreeNodeData): void;
    clear(): void;
    writeValue(value: NaifTreeId | null): void;
    registerOnChange(fn: (value: NaifTreeId | null) => void): void;
    registerOnTouched(fn: () => void): void;
    setDisabledState(disabled: boolean): void;
}
```

## @akcelik/naif/tree

```ts
export type NaifTreeId = string;
export type NaifTreeReach = 'ok' | 'stale' | 'unreachable' | 'orphaned';
export type NaifTreePower = 'on' | 'off' | 'suspended';
export type NaifTreeHealth = 'ok' | 'unknown' | 'warning' | 'critical';
export interface NaifTreeRollup {
    warning?: number;
    critical?: number;
    unknown?: number;
}
export interface NaifTreeNodeData {
    id?: NaifTreeId;
    label: string;
    kind?: NaifKind | 'group' | (string & {});
    icon?: string;
    status?: NaifStatus | NaifStatusExtra;
    health?: NaifTreeHealth;
    statusText?: string;
    stateLabel?: string;
    badge?: NaifIconBadge;
    mode?: NaifIconMode;
    reach?: NaifTreeReach;
    power?: NaifTreePower;
    rollup?: NaifTreeRollup;
    active?: boolean;
    expanded?: boolean;
    children?: NaifTreeNodeData[];
    count?: number;
    meta?: string;
    tag?: {
        label: string;
        status?: NaifBadgeStatus;
    };
    hasChildren?: boolean;
    loading?: boolean;
    data?: unknown;
}
export declare function naifTreeKey(node: NaifTreeNodeData): NaifTreeId;
export type NaifTreeNodeMenuFn = (node: NaifTreeNodeData) => NaifMenuItem[];
export interface NaifTreeDropEvent {
    source: NaifTreeNodeData;
    target: NaifTreeNodeData;
    position: 'into';
}
export interface NaifTreeDropRefusal {
    source: NaifTreeNodeData;
    target: NaifTreeNodeData;
    reason: string;
}
export interface NaifTreeMenuEvent {
    node: NaifTreeNodeData;
    item: NaifMenuItem;
}
export type NaifTreeStateWords = Partial<Record<NaifIconBadge | NaifIconMode | NaifTreeReach | NaifTreePower | NaifTreeHealth, string>>;
export declare const defaultStateWords: NaifTreeStateWords;
export type NaifTreeSeverity = 0 | 1 | 2 | 3;
export interface NaifTreeEntry {
    readonly node: NaifTreeNodeData;
    readonly parent: NaifTreeId | null;
    readonly depth: number;
    readonly lower: string;
    readonly worst: NaifTreeSeverity;
    readonly issues: number;
    readonly unknowns: number;
}
export interface NaifTreeIndex {
    readonly roots: readonly NaifTreeNodeData[];
    readonly entries: ReadonlyMap<NaifTreeId, NaifTreeEntry>;
    readonly keys: ReadonlyMap<NaifTreeNodeData, NaifTreeId>;
    readonly duplicates: readonly NaifTreeId[];
    readonly expanded: ReadonlySet<NaifTreeId>;
    readonly active: NaifTreeId | null;
}
export declare function naifTreeIndex(nodes: readonly NaifTreeNodeData[]): NaifTreeIndex;
export type NaifTreeGuide = 'vertical' | 'empty' | 'tee' | 'elbow';
export declare function naifTreeGuides(depth: number, guides: readonly boolean[], isLast: boolean): NaifTreeGuide[];
export interface NaifTreeRow {
    readonly node: NaifTreeNodeData;
    readonly id: NaifTreeId;
    readonly index: number;
    readonly depth: number;
    readonly guides: readonly boolean[];
    readonly last: boolean;
    readonly cols: readonly NaifTreeGuide[];
    readonly branch: boolean;
    readonly open: boolean;
    readonly forced: boolean;
    readonly setSize: number;
    readonly posInSet: number;
    readonly worst: NaifTreeSeverity;
    readonly match: readonly [
        number,
        number
    ] | null;
    readonly waiting?: boolean;
}
export declare function naifTreeRows(index: NaifTreeIndex, expanded: ReadonlySet<NaifTreeId>, filter?: string): NaifTreeRow[];
export declare function naifTreeWindow(top: number, height: number, count: number, rowHeight: number, overscan?: number): {
    start: number;
    end: number;
};
export declare function naifTreePath(nodes: readonly NaifTreeNodeData[], id: NaifTreeId): NaifTreeNodeData[] | null;
export interface NaifTreeText {
    lang: string;
    noMatch: (query: string) => {
        head: string;
        query: string;
        tail: string;
    };
    clearFilter: string;
    state: (words: string) => string;
    stateWords: NaifTreeStateWords;
    issueInside: string;
    unknownInside: string;
    issueInsideCount?: (count: number, countText: string, worst?: 'critical' | 'warning', worstText?: string) => string;
    unknownInsideCount?: (count: number, countText: string) => string;
    loading: string;
    actionsFor: (name: string) => string;
    reveal: string;
    collapseAll: string;
    filter: string;
    filterPlaceholder: string;
}
export declare const NAIF_TREE_TEXT_EN: NaifTreeText;
export declare const NAIF_TREE_TEXT: InjectionToken<NaifTreeText>;
export declare function provideNaifTreeText(text: NaifTextPart<NaifTreeText>): Provider;
export interface NaifTreeRowActionContext {
    $implicit: NaifTreeNodeData;
    node: NaifTreeNodeData;
    label: string;
}
@Directive
  selector: "ng-template[naifTreeRowAction]"
export declare class NaifTreeRowAction {
    static ngTemplateContextGuard(_dir: unknown, ctx: unknown): ctx is NaifTreeRowActionContext;
}
@Directive
  selector: "naif-dropdown[naifTreeRowMenu]"
export declare class NaifTreeRowMenu {
    constructor();
}
interface Drawn {
    row: NaifTreeRow;
    dom: string;
    top: number;
    group: boolean;
    mono: boolean;
    icon: string | null;
    receded: boolean;
    cut: 'unreachable' | 'orphaned' | null;
    stopped: boolean;
    mode: 'maintenance' | 'entering' | null;
    tag: {
        label: string;
        status: NaifBadgeStatus;
    } | null;
    drag: boolean;
    drop: boolean;
    selected: boolean;
    active: boolean;
    state: string | null;
    mark: 'warning' | 'critical' | 'unknown' | null;
    ring: boolean;
    inside: 'warning' | 'critical' | null;
    issues: string | null;
    busy: boolean;
    menu: boolean;
    said: string;
    trailing: TemplateRef<unknown> | null;
    count: string | null;
    parts: {
        before: string;
        hit: string;
        after: string;
    } | null;
    reach: NaifTreeReach;
    rollup: 'warning' | 'critical' | null;
    badge: 'warning' | 'critical' | 'unknown' | null;
}
@Component
  selector: "naif-tree"
  input nodes
  input expandedIds
  input selectedId
  input filter
  input monoKinds
  input ariaLabel
  input aria-label (ariaLabelAttribute)
  input density
  input flush
  input framed
  input maxHeight
  input rowState
  input loadingLabel
  input stateWords
  input stale
  input chevronAriaLabel
  input canDrag
  input canDrop
  input dragExpandDelay
  input nodeMenu
  input problem
  output expandedIdsChange (expandedIds)
  output expandedChange
  output nodeToggled
  output selectedIdChange (selectedId)
  output filterChange (filter)
  output nodeActivate
  output nodeActivated
  output loadChildren
  output nodeDrop
  output dropRefused
  output nodeMenuSelect
  output retry
  content *
export declare class NaifTree implements AfterContentChecked {
    readonly nodes: import("@angular/core").InputSignal<readonly NaifTreeNodeData[] | null>;
    readonly expandedIds: import("@angular/core").ModelSignal<string[] | null>;
    readonly expandedChange: import("@angular/core").OutputEmitterRef<string[]>;
    readonly nodeToggled: import("@angular/core").OutputEmitterRef<{
        node: NaifTreeNodeData;
        expanded: boolean;
    }>;
    readonly selectedId: import("@angular/core").ModelSignal<string | null>;
    readonly filter: import("@angular/core").ModelSignal<string>;
    readonly monoKinds: import("@angular/core").InputSignal<readonly string[]>;
    readonly ariaLabel: import("@angular/core").InputSignal<string | null>;
    readonly ariaLabelAttribute: import("@angular/core").InputSignal<string | null>;
    readonly density: import("@angular/core").InputSignal<"comfortable" | "compact" | null>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly framed: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly maxHeight: import("@angular/core").InputSignal<number | null>;
    readonly rowState: import("@angular/core").InputSignal<((node: NaifTreeNodeData) => string | null | undefined) | null>;
    readonly nodeActivate: import("@angular/core").OutputEmitterRef<NaifTreeNodeData>;
    readonly nodeActivated: import("@angular/core").OutputEmitterRef<NaifTreeNodeData>;
    readonly loadChildren: import("@angular/core").OutputEmitterRef<NaifTreeNodeData>;
    readonly loadingLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly stateWords: import("@angular/core").InputSignal<Partial<Record<"critical" | "info" | "inherit" | "maintenance" | "maintenanceEntering" | "none" | "off" | "ok" | "on" | "orphaned" | "paused" | "running" | "stale" | "success" | "suspended" | "unknown" | "unreachable" | "warning", string>> | null>;
    readonly stale: import("@angular/core").InputSignal<string | null>;
    readonly chevronAriaLabel: import("@angular/core").InputSignal<(expanded: boolean, label: string) => string>;
    readonly canDrag: import("@angular/core").InputSignal<((node: NaifTreeNodeData) => boolean) | null>;
    readonly canDrop: import("@angular/core").InputSignal<((source: NaifTreeNodeData, target: NaifTreeNodeData) => boolean | string) | null>;
    readonly dragExpandDelay: import("@angular/core").InputSignal<number>;
    readonly nodeDrop: import("@angular/core").OutputEmitterRef<NaifTreeDropEvent>;
    readonly dropRefused: import("@angular/core").OutputEmitterRef<NaifTreeDropRefusal>;
    readonly nodeMenu: import("@angular/core").InputSignal<NaifTreeNodeMenuFn | null>;
    readonly nodeMenuSelect: import("@angular/core").OutputEmitterRef<NaifTreeMenuEvent>;
    readonly problem: import("@angular/core").InputSignal<NaifProblem | null>;
    readonly retry: import("@angular/core").OutputEmitterRef<void>;
    constructor();
    focus(): void;
    reveal(id: NaifTreeId, options?: {
        focus?: boolean;
    }): boolean;
    collapseAll(): void;
    expandAll(): void;
    ngAfterContentChecked(): void;
}
@Component
  selector: "naif-tree-node"
  input node
  input id
  input label
  input icon
  input badge
  input mode
  input stateLabel
  input reach
  input power
  input status
  input health
  input rollup
  input active
  input expanded
  input nodeMenu
  output expandedChange (expanded)
  output activated
  output nodeActivate
  output nodeActivated
  output nodeMenuSelect
  content [naifTreeTrailing]
  content *
export declare class NaifTreeNode {
    readonly node: import("@angular/core").InputSignal<NaifTreeNodeData | null>;
    readonly id: import("@angular/core").InputSignal<string | undefined>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly icon: import("@angular/core").InputSignal<string | undefined>;
    readonly badge: import("@angular/core").InputSignal<NaifIconBadge>;
    readonly mode: import("@angular/core").InputSignal<NaifIconMode>;
    readonly stateLabel: import("@angular/core").InputSignal<string | undefined>;
    readonly reach: import("@angular/core").InputSignal<NaifTreeReach>;
    readonly power: import("@angular/core").InputSignal<NaifTreePower>;
    readonly status: import("@angular/core").InputSignal<NaifStatus | NaifStatusExtra | undefined>;
    readonly health: import("@angular/core").InputSignal<NaifTreeHealth | undefined>;
    readonly rollup: import("@angular/core").InputSignal<NaifTreeRollup | null>;
    readonly active: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly expanded: import("@angular/core").ModelSignal<boolean>;
    readonly nodeMenu: import("@angular/core").InputSignal<NaifTreeNodeMenuFn | null>;
    readonly activated: import("@angular/core").OutputEmitterRef<void>;
    readonly nodeActivate: import("@angular/core").OutputEmitterRef<NaifTreeNodeData>;
    readonly nodeActivated: import("@angular/core").OutputEmitterRef<NaifTreeNodeData>;
    readonly nodeMenuSelect: import("@angular/core").OutputEmitterRef<NaifTreeMenuEvent>;
    readonly parent: NaifTreeNode | null;
    readonly level: number;
    readonly hasChildren: Signal<boolean>;
    readonly isOpen: Signal<boolean>;
    toggle(): void;
    contentChildNodes(): readonly NaifTreeNode[];
    typeaheadLabel(): string;
    rowEl(): HTMLElement | null;
}
@Component
  selector: "naif-tree-panel"
  input title
  input summary
  input total
  content *
export declare class NaifTreePanel {
    readonly title: import("@angular/core").InputSignal<string>;
    readonly summary: import("@angular/core").InputSignal<string>;
    readonly total: import("@angular/core").InputSignal<string>;
}
```

## @akcelik/naif/validation

```ts
export type NaifValidationStatus = 'idle' | 'checking' | 'ok' | 'warning' | 'error' | 'accent' | 'info';
export interface NaifValidationState {
    status: NaifValidationStatus;
    message?: string;
}
export declare function naifValidationTone(status: NaifValidationStatus): string;
export declare function naifValidationIcon(status: NaifValidationStatus): NaifIconName | '';
@Component
  selector: "naif-cell-status, [naif-cell-status]"
  input state required
  input loadingLabel
  input icon
  input announce
export declare class NaifCellStatus {
    readonly state: InputSignal<NaifValidationState>;
    readonly loadingLabel: InputSignal<string>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly announce: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
}
```

## @akcelik/naif/watermark

```ts
@Component
  selector: "naif-watermark"
  input text required
  input opacity
  input angle
  input gap
  input fontSize
  content *
export declare class NaifWatermark {
    readonly text: import("@angular/core").InputSignal<string>;
    readonly opacity: import("@angular/core").InputSignal<number>;
    readonly angle: import("@angular/core").InputSignal<number>;
    readonly gap: import("@angular/core").InputSignal<number>;
    readonly fontSize: import("@angular/core").InputSignal<number>;
}
```

## @akcelik/naif/window

```ts
export interface NaifWindowOutsidePointer {
    target: Node;
    cancel: () => void;
}
export interface NaifWindowBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface NaifWindowLabels {
    minimize: string;
    maximize: string;
    restore: string;
    close: string;
    dock: string;
    minimizeHint: string;
    maximizeHint: string;
    restoreHint: string;
    closeHint: string;
}
export type NaifWindowCorner = 'nw' | 'ne' | 'sw' | 'se';
export declare class NaifWindowService {
    readonly windows: import("@angular/core").WritableSignal<NaifWindow[]>;
    readonly minimized: import("@angular/core").Signal<NaifWindow[]>;
    register(w: NaifWindow): void;
    unregister(w: NaifWindow): void;
    raise(): number;
}
@Component
  selector: "naif-window"
  input open
  input minimized
  input maximized
  input bounds
  input title
  input heading
  input resizable
  input minWidth
  input minHeight
  input palette
  input closeOnOutside
  input labels
  input resizeLabel
  input icon
  input data
  input titleDblclick
  input inline
  output openChange (open)
  output minimizedChange (minimized)
  output maximizedChange (maximized)
  output boundsChange (bounds)
  output closed
  output titleDblclicked
  output outsidePointer
  content [naifWindowTitleMeta]
  content [naifWindowActions]
  content *
  content [naifWindowStatus]
export declare class NaifWindow {
    readonly open: import("@angular/core").ModelSignal<boolean>;
    readonly minimized: import("@angular/core").ModelSignal<boolean>;
    readonly maximized: import("@angular/core").ModelSignal<boolean>;
    readonly bounds: import("@angular/core").ModelSignal<NaifWindowBounds | null>;
    readonly title: InputSignal<string>;
    readonly heading: InputSignal<string>;
    readonly resizable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly minWidth: InputSignal<number>;
    readonly minHeight: InputSignal<number>;
    readonly palette: InputSignal<"dark" | "inherit" | "light">;
    readonly closeOnOutside: InputSignal<"minimize" | "none">;
    readonly labels: InputSignal<Partial<NaifWindowLabels>>;
    readonly resizeLabel: InputSignal<((corner: NaifWindowCorner) => string) | null>;
    readonly icon: InputSignal<NaifIconKey | ''>;
    readonly data: InputSignal<unknown>;
    readonly titleDblclick: InputSignal<"maximize" | "none">;
    readonly inline: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly closed: import("@angular/core").OutputEmitterRef<void>;
    readonly titleDblclicked: import("@angular/core").OutputEmitterRef<void>;
    readonly outsidePointer: import("@angular/core").OutputEmitterRef<NaifWindowOutsidePointer>;
    readonly rect: import("@angular/core").Signal<NaifWindowBounds>;
    constructor();
    raise(): void;
    minimize(): void;
    restore(): void;
    close(): void;
}
@Directive
  selector: "ng-template[naifWindowDockItem]"
export declare class NaifWindowDockItem {
}
@Component
  selector: "naif-window-dock"
  input label
  input closeLabel
  input restoreLabel
  input restoreMode
  output restoreRequest
export declare class NaifWindowDock {
    readonly label: InputSignal<string>;
    readonly closeLabel: InputSignal<((title: string) => string) | null>;
    readonly restoreLabel: InputSignal<((w: NaifWindow) => string) | null>;
    readonly restoreMode: InputSignal<"dock" | "request">;
    readonly restoreRequest: import("@angular/core").OutputEmitterRef<NaifWindow>;
}
```

## @akcelik/naif/wiring

```ts
export interface NaifWiringPort {
    id: string;
    label: string;
    meta?: string;
    status?: NaifStatus;
    detail?: NaifWiringDetail;
    unlinked?: string;
}
export interface NaifWiringDetailRow {
    label: string;
    value: string;
    mono?: boolean;
}
export interface NaifWiringDetail {
    title?: string;
    rows: NaifWiringDetailRow[];
    note?: string;
}
export interface NaifWiringNode {
    id: string;
    label: string;
    sublabel?: string;
    column?: number;
    icon?: NaifIconKey;
    ports: NaifWiringPort[];
    detail?: NaifWiringDetail;
}
export interface NaifWiringLink {
    id: string;
    from: string;
    to: string;
    status?: NaifStatus;
    style?: 'solid' | 'dashed';
    label?: string;
}
export interface NaifWiringPortEvent {
    node: NaifWiringNode;
    port: NaifWiringPort;
    links: NaifWiringLink[];
}
interface Cubic {
    x1: number;
    y1: number;
    cx1: number;
    cy1: number;
    cx2: number;
    cy2: number;
    x2: number;
    y2: number;
}
interface Gap {
    l: number;
    r: number;
}
interface LinkPath {
    id: string;
    d: string;
    status: string;
    dashed: boolean;
    curve: Cubic;
    gap: Gap | null;
}
@Component
  selector: "naif-wiring"
  input nodes
  input links
  input columns
  input label
  input emptyText
  input unlinkedText
  input navigable
  input isolate
  input selected
  output selectedChange (selected)
  output linkActivate
  output portActivate
export declare class NaifWiring {
    readonly nodes: import("@angular/core").InputSignal<readonly NaifWiringNode[]>;
    readonly links: import("@angular/core").InputSignal<readonly NaifWiringLink[]>;
    readonly columns: import("@angular/core").InputSignal<readonly string[] | null>;
    readonly label: import("@angular/core").InputSignal<string>;
    readonly emptyText: import("@angular/core").InputSignal<string | undefined>;
    readonly unlinkedText: import("@angular/core").InputSignal<string | undefined>;
    readonly navigable: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly isolate: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly selected: import("@angular/core").ModelSignal<string | null>;
    readonly linkActivate: import("@angular/core").OutputEmitterRef<NaifWiringLink>;
    readonly portActivate: import("@angular/core").OutputEmitterRef<NaifWiringPortEvent>;
    constructor();
}
```

## @akcelik/naif/wizard

```ts
@Component
  selector: "naif-step"
  input label required
  input description
  input canAdvance
  input blockedReason
  input skipped
  content *
export declare class NaifStep {
    readonly label: import("@angular/core").InputSignal<string>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly canAdvance: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly blockedReason: import("@angular/core").InputSignal<string>;
    readonly skipped: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly active: import("@angular/core").Signal<boolean>;
}
@Directive
  selector: "[naifWizardAside]"
export declare class NaifWizardAside {
}
export type NaifWizardOrientation = 'horizontal' | 'vertical';
export interface NaifWizardDefaults {
    orientation?: NaifWizardOrientation;
    vertical?: boolean;
}
export declare const NAIF_WIZARD_DEFAULTS: InjectionToken<NaifWizardDefaults>;
export declare function provideNaifWizardDefaults(defaults: NaifWizardDefaults): Provider;
@Component
  selector: "naif-wizard"
  input current
  input orientation
  input vertical
  input flush
  input title
  input contentHeader
  input finishLabel
  input backLabel
  input nextLabel
  input cancelLabel
  input submittingLabel
  input progressLabel
  input stepsLabel
  input skippedLabel
  input submitting
  input cancelable
  input description
  input level
  output currentChange (current)
  output finished
  output cancelled
  output stepChange
  content *
  content [naifWizardAside]
export declare class NaifWizard {
    readonly current: import("@angular/core").ModelSignal<number>;
    readonly orientation: import("@angular/core").InputSignal<NaifWizardOrientation | undefined>;
    readonly vertical: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly flush: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly title: import("@angular/core").InputSignal<string>;
    readonly contentHeader: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly finishLabel: import("@angular/core").InputSignal<string>;
    readonly backLabel: import("@angular/core").InputSignal<string>;
    readonly nextLabel: import("@angular/core").InputSignal<string>;
    readonly cancelLabel: import("@angular/core").InputSignal<string>;
    readonly submittingLabel: import("@angular/core").InputSignal<string>;
    readonly progressLabel: import("@angular/core").InputSignal<string>;
    readonly stepsLabel: import("@angular/core").InputSignal<string>;
    readonly skippedLabel: import("@angular/core").InputSignal<string>;
    readonly submitting: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    readonly cancelable: import("@angular/core").InputSignalWithTransform<boolean | undefined, unknown>;
    readonly description: import("@angular/core").InputSignal<string>;
    readonly level: import("@angular/core").InputSignal<NaifHeadingLevel>;
    readonly finished: import("@angular/core").OutputEmitterRef<void>;
    readonly cancelled: import("@angular/core").OutputEmitterRef<void>;
    readonly stepChange: import("@angular/core").OutputEmitterRef<number>;
    readonly steps: import("@angular/core").Signal<readonly NaifStep[]>;
    constructor();
    focusCurrentTitle(): void;
    next(): void;
    back(): void;
    goTo(index: number): void;
    finish(): void;
}
```
