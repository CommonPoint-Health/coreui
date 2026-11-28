// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0062): GTK's file chooser is excluded; a drop zone on a native file input
// and AdwDropTarget (GtkDropTarget, decision 0040).
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  DestroyRef,
  Injector,
  type OnInit,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwDropTarget, __uniqueId as uniqueId, type AdwDropEvent, __trackInvalid } from 'adwaita-clinical';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';

/** Why a file was not added. */
export type FileRejectReason = 'type' | 'size';

/** A file the zone did not add, with the reason and a message to show. */
export interface AdwFileRejection {
  file: File;
  reason: FileRejectReason;
  message: string;
}

// Extensions whose MIME type is known while a drag is still over the zone (only types are offered then).
const EXTENSION_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  txt: 'text/plain',
  csv: 'text/csv',
  xml: 'application/xml',
  json: 'application/json',
};

function tokens(accept: string): string[] {
  return accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

/** Whether `file` matches an `accept` list as `<input type="file">` reads it. Empty accepts everything. */
export function fileMatchesAccept(file: { name: string; type: string }, accept: string): boolean {
  const list = tokens(accept);
  if (!list.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return list.some((t) =>
    t.startsWith('.') ? name.endsWith(t) : t.endsWith('/*') ? type.startsWith(t.slice(0, -1)) : type === t,
  );
}

/** Whether a dragged item of MIME `type` may match `accept`; null when that can't be told yet. */
function typeMayMatch(type: string, accept: string): boolean | null {
  const list = tokens(accept);
  if (!list.length || !type) return true;
  const t = type.toLowerCase();
  let unknown = false;
  for (const token of list) {
    if (token.startsWith('.')) {
      const known = EXTENSION_TYPES[token.slice(1)];
      if (!known) unknown = true;
      else if (known === t) return true;
    } else if (token.endsWith('/*') ? t.startsWith(token.slice(0, -1)) : t === token) {
      return true;
    }
  }
  return unknown ? null : false;
}

/** A file size for people: "62 KB", "1.2 MB" (decimal units, as GNOME's g_format_size). */
export function formatFileSize(bytes: number, locale: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  let i = 0;
  let value = bytes;
  while (value >= 1000 && i < units.length - 1) {
    value /= 1000;
    i++;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: units[i],
    unitDisplay: i === 0 ? 'long' : 'short',
    maximumFractionDigits: value < 10 && i > 0 ? 1 : 0,
  }).format(value);
}

/**
 * A place to drop files, with a button to choose them (AdwFileDropZone).
 * Its value is the list of files added (`File[]`); bind `[(value)]` or
 * Angular forms. Nothing is uploaded: the app does that with the files.
 *
 * ```html
 * <adw-file-drop-zone heading="Drop scanned documents here" description="PDF, JPEG or PNG, up to 25 MB each"
 *                     accept=".pdf,.jpg,.jpeg,.png" [maxSize]="25e6" [(value)]="files" (rejected)="show($event)" />
 * ```
 *
 * The "Choose files…" button opens the native file chooser: the keyboard and
 * screen reader path. While files are dragged over the zone only its border
 * changes: the accent colour with a soft glow, or the error colour when the
 * dragged types can't be added. `accept` (as on a file input), `multiple`
 * (default) and `maxSize` (bytes) decide what is added; the rest is emitted in
 * `rejected` with a reason and a message. Additions and rejections are
 * announced. `compact` is a small inline zone for a row.
 */
@Component({
  selector: 'adw-file-drop-zone',
  exportAs: 'adwFileDropZone',
  imports: [AdwDropTarget, AdwButton, AdwIcon],
  template: `
    <div
      class="zone"
      role="group"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [attr.aria-labelledby]="compact() ? null : titleId"
      [attr.aria-describedby]="description() && !compact() ? descriptionId : null"
      [attr.aria-label]="compact() ? heading() : null"
      [attr.data-drop-reject]="dragRejected() ? '' : null"
      [adwDropTarget]="['Files']"
      [dropDisabled]="isDisabled()"
      (dropEnter)="onDragEnter($event)"
      (dropLeave)="drag.set(null)"
      (dropped)="onDrop($event)"
    >
      @if (compact()) {
        <adw-icon [name]="iconName()" />
        <button type="button" class="choose" [disabled]="isDisabled()" (click)="choose()">{{ compactLabel() }}</button>
      } @else {
        <adw-icon class="zone-icon" [name]="dragRejected() ? 'dialog-error-symbolic' : iconName()" />
        <p class="zone-title heading" [id]="titleId">{{ shownTitle() }}</p>
        @if (shownDescription(); as text) {
          <p class="zone-description" [id]="descriptionId">{{ text }}</p>
        }
        <button adw-button type="button" class="choose" [disabled]="isDisabled()" (click)="choose()">{{ chooseLabel() }}</button>
      }
      <input
        #input
        type="file"
        class="visually-hidden"
        tabindex="-1"
        aria-hidden="true"
        [accept]="accept()"
        [multiple]="multiple()"
        [disabled]="isDisabled()"
        (change)="onChosen()"
      />
    </div>
  `,
  styleUrl: './file-drop-zone.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwFileDropZone), multi: true }],
  host: {
    class: 'adw-file-drop-zone',
    '[class.compact]': 'compact()',
    '[class.disabled]': 'isDisabled()',
  },
})
export class AdwFileDropZone implements ControlValueAccessor, OnInit {
  private readonly announcer = inject(LiveAnnouncer);
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);
  private readonly plural = new Intl.PluralRules(this.locale);

  /** The files added. */
  readonly value = model<File[]>([]);
  /** Accepted types, as the `accept` attribute of a file input (".pdf,image/*"). Empty: any. */
  readonly accept = input('');
  /** Whether several files can be added (default); otherwise a new file replaces the last. */
  readonly multiple = input(true, { transform: booleanAttribute });
  /** Largest file size in bytes; 0: no limit. */
  readonly maxSize = input(0, { transform: numberAttribute });
  /** The heading ("Drop files here"); not `title`, which would give the host a tooltip. */
  readonly heading = input($localize`:@@adw.file-drop.title:Drop files here`);
  /** The line under the heading, typically what is accepted. */
  readonly description = input('');
  /** The choose button's label. */
  readonly chooseLabel = input($localize`:@@adw.file-drop.choose:Choose files…`);
  /** The compact zone's label. */
  readonly compactLabel = input($localize`:@@adw.file-drop.compact:Drop or choose`);
  /** The zone's icon. */
  readonly iconName = input<IconName>('upload-symbolic');
  /** A small inline zone, for a row. */
  readonly compact = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Files that were added, each time some are. */
  readonly added = output<File[]>();
  /** Files that were not added, with the reasons. */
  readonly rejected = output<AdwFileRejection[]>();

  protected readonly titleId = uniqueId('adw-file-drop-title-');
  protected readonly descriptionId = uniqueId('adw-file-drop-description-');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  /** The drag over the zone: how many files, and whether their types can be added. */
  protected readonly drag = signal<{ count: number; rejected: boolean } | null>(null);
  protected readonly dragRejected = computed(() => this.drag()?.rejected ?? false);
  protected readonly shownTitle = computed(() => {
    const drag = this.drag();
    if (!drag) return this.heading();
    return drag.rejected
      ? $localize`:@@adw.file-drop.reject:These files can’t be added`
      : $localize`:@@adw.file-drop.release:Release to add`;
  });
  protected readonly shownDescription = computed(() => {
    const drag = this.drag();
    if (!drag || drag.rejected || drag.count === 0) return this.description();
    return this.countText(drag.count);
  });

  private onChange: (value: File[]) => void = () => {};
  private onTouched: () => void = () => {};

  /** Opens the native file chooser. */
  choose(): void {
    if (!this.isDisabled()) this.input().nativeElement.click();
  }

  /** Adds files as a drop or the chooser does; returns the rejections. */
  addFiles(files: readonly File[]): AdwFileRejection[] {
    const accepted: File[] = [];
    const rejections: AdwFileRejection[] = [];
    for (const file of files) {
      const rejection = this.check(file);
      if (rejection) rejections.push(rejection);
      else accepted.push(file);
    }
    if (accepted.length) {
      const next = this.multiple() ? [...this.value(), ...accepted] : [accepted.at(-1) as File];
      this.value.set(next);
      this.onChange(next);
      this.added.emit(accepted);
    }
    if (rejections.length) this.rejected.emit(rejections);
    this.announce(accepted.length, rejections.length);
    this.onTouched();
    return rejections;
  }

  /** Removes a file from the value (for a remove button in an upload list). */
  remove(file: File): void {
    const next = this.value().filter((f) => f !== file);
    this.value.set(next);
    this.onChange(next);
  }

  protected onChosen(): void {
    const input = this.input().nativeElement;
    this.addFiles([...(input.files ?? [])]);
    input.value = ''; // choosing the same file again fires change again
  }

  protected onDragEnter(event: DragEvent): void {
    const items = [...(event.dataTransfer?.items ?? [])].filter((item) => item.kind === 'file');
    const accept = this.accept();
    const rejected = items.length > 0 && items.every((item) => typeMayMatch(item.type, accept) === false);
    this.drag.set({ count: items.length, rejected });
  }

  protected onDrop(event: AdwDropEvent): void {
    this.drag.set(null);
    const files = [...event.dataTransfer.files];
    this.addFiles(this.multiple() ? files : files.slice(0, 1));
  }

  private check(file: File): AdwFileRejection | null {
    if (!fileMatchesAccept(file, this.accept())) {
      return { file, reason: 'type', message: $localize`:@@adw.file-drop.type:This file type isn’t accepted` };
    }
    const max = this.maxSize();
    if (max > 0 && file.size > max) {
      const size = formatFileSize(file.size, this.locale);
      const limit = formatFileSize(max, this.locale);
      return { file, reason: 'size', message: $localize`:@@adw.file-drop.size:${size}:SIZE: is over the ${limit}:LIMIT: limit` };
    }
    return null;
  }

  private countText(n: number): string {
    return this.plural.select(n) === 'one'
      ? $localize`:@@adw.file-drop.count-one:${n}:COUNT: file`
      : $localize`:@@adw.file-drop.count-other:${n}:COUNT: files`;
  }

  private announce(added: number, rejected: number): void {
    const parts: string[] = [];
    if (added) {
      parts.push(
        this.plural.select(added) === 'one'
          ? $localize`:@@adw.file-drop.added-one:Added ${added}:COUNT: file`
          : $localize`:@@adw.file-drop.added-other:Added ${added}:COUNT: files`,
      );
    }
    if (rejected) {
      parts.push(
        this.plural.select(rejected) === 'one'
          ? $localize`:@@adw.file-drop.rejected-one:${rejected}:COUNT: file can’t be added`
          : $localize`:@@adw.file-drop.rejected-other:${rejected}:COUNT: files can’t be added`,
      );
    }
    if (parts.length) this.announcer.announce(parts.join('. '));
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  writeValue(value: File[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: File[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
