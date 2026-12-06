import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NaifButton } from '@akcelik/naif/button';
import { naifCapacity } from '@akcelik/naif/datagrid';
import { NaifFieldControl, NaifFieldElement } from '@akcelik/naif/field';
import { NaifIcon } from '@akcelik/naif/icon';
import { NAIF_TEXT } from '@akcelik/naif/text';
import { NaifTooltip } from '@akcelik/naif/tooltip';

/** Whether a file fits an `accept` list: extensions, `type/*` and exact types. */
export function naifFileAccepted(file: File, accept: string): boolean {
  const patterns = accept
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  if (!patterns.length) return true;
  const type = file.type.toLowerCase();
  return patterns.some((p) =>
    p.startsWith('.')
      ? file.name.toLowerCase().endsWith(p)
      : p.endsWith('/*')
        ? type.startsWith(p.slice(0, -1))
        : type === p,
  );
}

/**
 * Files to send (UIStruct `strct-file`, decision K-50): dragged onto the
 * zone or chosen through the system's picker. The value is a `File[]`.
 *
 *   <naif-field label="Certificate" hint="PEM or PFX, up to 64 KB.">
 *     <naif-file accept=".pem,.pfx" [(ngModel)]="files" />
 *   </naif-field>
 *
 * The control is the native file input: Tab reaches it, Enter or Space
 * opens the picker, the field's label is for it. The zone round it is a
 * plate, as a field's: a deeper tone under the pointer, the accent's tint
 * under the keyboard and while a file is dragged over it. The files chosen
 * are listed under it, each with its size and a button that takes it away.
 * Dropped files are held to `accept`, as the picker holds them.
 */
@Component({
  selector: 'naif-file',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NaifButton, NaifIcon, NaifTooltip],
  providers: [
    { provide: NaifFieldControl, useExisting: forwardRef(() => NaifFile) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NaifFile), multi: true },
  ],
  template: `<!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- the pointer's way to the native input inside, which the keyboard reaches itself -->
    <div
      class="naif-file__zone"
      [class.naif-file__zone--drag]="dragging()"
      [class.naif-file__zone--off]="isDisabled()"
      (click)="open($event)"
      (dragover)="onDragOver($event)"
      (dragleave)="dragging.set(false)"
      (drop)="onDrop($event)"
    >
      <naif-icon name="upload" [size]="16" />
      <span class="naif-file__prompt" [id]="promptId"
        >{{ dropLabel() || words.dropFiles }}
        <span class="naif-file__browse">{{ browseLabel() || words.browse }}</span></span
      >
      <input
        #input
        type="file"
        class="naif-file__native"
        [attr.id]="id() || null"
        [attr.aria-labelledby]="field ? null : promptId"
        [attr.aria-describedby]="inputDescribedBy()"
        [attr.aria-invalid]="field?.invalid() ? 'true' : null"
        [multiple]="multiple()"
        [accept]="accept()"
        [disabled]="isDisabled()"
        (change)="onSelect($event)"
        (blur)="onTouched()"
      />
    </div>
    @if (files().length) {
      <ul class="naif-file__list" [id]="listId">
        @for (file of files(); track $index) {
          <li class="naif-file__file">
            <span class="naif-file__name">{{ file.name }}</span>
            <span class="naif-file__size" dir="ltr"
              >{{ size(file).value }}
              <span class="naif-file__unit">{{ size(file).unit }}</span></span
            >
            <button
              naif-button
              variant="flat"
              size="sm"
              icon="close"
              iconOnly
              [attr.aria-label]="removeName(file)"
              [naifTooltip]="removeName(file)"
              [disabled]="isDisabled()"
              (click)="remove(file)"
            ></button>
          </li>
        }
      </ul>
    }`,
  host: { class: 'naif-file' },
  styles: [
    `
      .naif-file {
        display: block;
        flex: 1;
        min-width: 0;
      }
      /* The zone is a plate (K-8): no edge, no dashes. */
      .naif-file__zone {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: calc(var(--naif-field-h, var(--nf-control-m)) * 2);
        padding: 12px 16px;
        background: var(--nf-fill-plate);
        color: var(--nf-text-secondary);
        font: var(--nf-type-body);
        text-align: center;
        cursor: pointer;
        transition: background-color var(--nf-motion-hover);
      }
      .naif-file__zone:hover,
      .naif-field[data-naif-state~='hover'] .naif-file__zone {
        background: var(--nf-fill-plate-hover);
      }
      .naif-file__zone:has(.naif-file__native:focus-visible),
      .naif-field[data-naif-state~='focus'] .naif-file__zone,
      .naif-file__zone--drag {
        background: var(--nf-fill-accent-plate-hover);
      }
      .naif-field--error .naif-file__zone {
        background: var(--nf-fill-critical-quiet);
      }
      .naif-file__browse {
        color: var(--nf-accent);
      }
      .naif-file__zone--off {
        background: var(--nf-fill-plate);
        color: var(--nf-text-disabled);
        cursor: default;
      }
      .naif-file__zone--off .naif-file__browse {
        color: inherit;
      }
      /* The native input stays the control, out of sight: Tab reaches it,
         the zone shows where it is. */
      .naif-file__native {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        opacity: 0;
      }
      .naif-file__list {
        display: grid;
        gap: 2px;
        margin: 8px 0 0;
        padding: 0;
        list-style: none;
      }
      .naif-file__file {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: var(--nf-control-s);
        font: var(--nf-type-body);
      }
      .naif-file__name {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .naif-file__size {
        flex: none;
        color: var(--nf-text-secondary);
      }
      .naif-file__unit {
        font-weight: 400;
        color: var(--nf-text-tertiary);
      }
      @media (forced-colors: active) {
        .naif-file__zone {
          border: 1px solid CanvasText;
        }
        .naif-file__zone:has(.naif-file__native:focus-visible),
        .naif-field[data-naif-state~='focus'] .naif-file__zone,
        .naif-file__zone--drag {
          outline: 1px solid Highlight;
          outline-offset: 2px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .naif-file__zone {
          transition: none;
        }
      }
    `,
  ],
})
export class NaifFile extends NaifFieldControl implements ControlValueAccessor {
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly locale = inject(LOCALE_ID);
  protected readonly words = inject(NAIF_TEXT);
  private static next = 0;
  private readonly uid = `naif-file-${NaifFile.next++}`;
  protected readonly promptId = `${this.uid}-prompt`;
  protected readonly listId = `${this.uid}-list`;

  /** @internal */
  readonly kind = 'input' as const;
  /** @internal */
  override readonly ownsPlate = true;
  protected override readonly wiresHost = false;
  /** @internal */
  override readonly inactive = computed(() => this.isDisabled());

  /** More than one file. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The kinds of file taken: `.pem,.pfx`, `image/*`. */
  readonly accept = input('');
  /** Unavailable; forms' `setDisabledState` sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The zone's words before the picker's. Empty: the words' ("Drag files here or"). */
  readonly dropLabel = input('');
  /** The word that opens the picker. Empty: the words' ("browse"). */
  readonly browseLabel = input('');
  /** The remove button's name; the file's name follows it. Empty: the words' ("Remove a.pem"). */
  readonly removeLabel = input('');

  /** The files chosen. */
  readonly files = signal<File[]>([]);
  /** A file is dragged over the zone. */
  readonly dragging = signal(false);
  private readonly formsDisabled = signal(false);
  /** Unavailable: `disabled`, or a form's `disable()`. */
  readonly isDisabled = computed(() => this.disabled() || this.formsDisabled());
  protected readonly inputDescribedBy = computed(
    () =>
      [this.describedBy(), this.field ? this.promptId : '', this.files().length ? this.listId : '']
        .filter(Boolean)
        .join(' ') || null,
  );

  /**
   * The native input: the field's label is for it.
   * @internal
   */
  override get element(): NaifFieldElement {
    return this.input().nativeElement;
  }

  private onChange: (value: File[]) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  protected size(file: File): { value: string; unit?: string | null } {
    return naifCapacity(file.size, this.locale);
  }

  protected removeName(file: File): string {
    const label = this.removeLabel();
    return label ? `${label} ${file.name}` : this.words.remove(file.name);
  }

  protected open(event: MouseEvent): void {
    const input = this.input().nativeElement;
    if (this.isDisabled() || event.target === input) return;
    input.click();
  }

  /** Files chosen in the picker. */
  onSelect(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.files?.length) this.set(Array.from(target.files));
    // Cleared, so choosing the same file again is a change again.
    target.value = '';
  }

  /** Files dragged over the zone. */
  onDragOver(event: DragEvent): void {
    if (this.isDisabled()) return;
    event.preventDefault();
    this.dragging.set(true);
  }

  /** Files dropped on the zone. */
  onDrop(event: DragEvent): void {
    if (this.isDisabled()) return;
    event.preventDefault();
    this.dragging.set(false);
    const dropped = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
      naifFileAccepted(file, this.accept()),
    );
    if (dropped.length) this.set(dropped);
  }

  /** Take a file away. */
  remove(file: File): void {
    this.set(this.files().filter((f) => f !== file));
    this.input().nativeElement.focus();
  }

  private set(files: File[]): void {
    const next = this.multiple() ? files : files.slice(0, 1);
    this.files.set(next);
    this.onChange(next);
    this.onTouched();
  }

  /** A value the form writes after the control is gone is dropped: its model would emit to no one. */
  private readonly lifetime = inject(DestroyRef);

  writeValue(value: File[] | null): void {
    if (this.lifetime.destroyed) return;
    this.files.set(Array.isArray(value) ? value : []);
  }
  registerOnChange(fn: (value: File[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formsDisabled.set(disabled);
  }
}
