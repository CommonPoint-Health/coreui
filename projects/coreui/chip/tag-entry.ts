// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita: modelled on the Nautilus search bar, tags inline with the text (decision 0059).
// The frame is libadwaita's entry box (src/stylesheet/widgets/_entries.scss).
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { __uniqueId as uniqueId, __statusClass, type StatusVariant, __trackInvalid, __CpuiValueAccessor } from 'commonpoint-health-coreui';
import { CPUI_CHIP_HOST, CpuiChip, __CpuiFieldChipHost } from './chip';

/**
 * A text entry that turns what is typed into removable chips (CpuiTagEntry).
 * Its value is the list of tags (`string[]`); bind it with `[(value)]` or
 * Angular forms.
 *
 * ```html
 * <label for="tags">Encounter tags</label>
 * <cpui-tag-entry inputId="tags" [(value)]="tags" />
 * ```
 *
 * Enter or a comma adds the text as a tag; pasted text is split at commas.
 * Backspace in an empty field removes the last tag. A tag that is already
 * there (ignoring case) is refused with a message below the entry. Additions
 * and removals are announced.
 *
 * The chips' remove buttons are out of the tab order: with the caret at the
 * start of the field, the left arrow (right in right-to-left text) moves to the
 * last chip, the arrows move between chips and back to the field, and Delete
 * or Backspace removes the focused chip.
 *
 * Label the text field with `inputId` and a `<label for>`, or `aria-label` /
 * `aria-labelledby`, which are passed on to it.
 */
@Component({
  selector: 'cpui-tag-entry',
  exportAs: 'cpuiTagEntry',
  imports: [CpuiChip],
  template: `
    <div class="box" role="presentation" [class]="statusClass()" (click)="onBoxClick($event)">
      @for (tag of value(); track $index) {
        <cpui-chip [removable]="!readonly()" (removed)="removeAt($index)" (keydown)="onChipKeydown($event)">{{ tag }}</cpui-chip>
      }
      <input
        #input
        class="text"
        type="text"
        autocomplete="off"
        [id]="inputId()"
        [placeholder]="placeholder()"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid() ? 'true' : null"
        (keydown)="onInputKeydown($event)"
        (input)="onInput()"
        (blur)="onTouched()"
      />
    </div>
    @if (error(); as message) {
      <div class="message error" [id]="errorId">{{ message }}</div>
    }
  `,
  styleUrl: './tag-entry.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiTagEntry), multi: true },
    { provide: CPUI_CHIP_HOST, useFactory: () => inject(CpuiTagEntry).__chipHost },
  ],
  host: {
    class: 'cpui-tag-entry',
    '[class.disabled]': 'isDisabled()',
  },
})
export class CpuiTagEntry extends __CpuiValueAccessor<string[]> implements OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly dir = inject(Directionality);

  /** The tags. */
  readonly value = model<string[]>([]);
  /** Placeholder of the text field. */
  readonly placeholder = input('');
  /** Id of the text field, for a `<label for>`. */
  readonly inputId = input<string>(uniqueId('cpui-tag-entry'));
  /** Accessible name of the text field. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** Ids of the elements that name the text field. */
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /** Ids of elements that describe the text field (a hint). */
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  /** Turns typed text into a tag (default: trimmed). An empty result adds nothing. */
  readonly normalize = input<(text: string) => string>((text) => text.trim());
  /** Disables the entry. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The tags show and can be focused, but none can be added or removed. */
  readonly readonly = input(false, { transform: booleanAttribute });

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  /** The message for a refused tag, cleared on the next edit. */
  protected readonly error = signal<string | null>(null);
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  protected readonly showInvalid = computed(() => this.error() !== null || this.controlInvalid());
  protected readonly statusClass = computed(() => __statusClass(this.showInvalid(), this.variant()));
  protected readonly errorId = uniqueId('cpui-tag-entry-error');
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.error() ? this.errorId : null].filter(Boolean).join(' ') || null,
  );

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly chips = viewChildren(CpuiChip);
  /** @internal */
  readonly __chipHost = new __CpuiFieldChipHost(() => this.isDisabled(), () => this.chips(), () => this.focus(), this.injector);


  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.controlInvalid);
  }

  /** Adds a tag, unless it is empty or already there. Returns whether it was added. */
  add(text: string): boolean {
    const tag = this.normalize()(text);
    if (!tag) return false;
    const lower = tag.toLocaleLowerCase();
    if (this.value().some((t) => t.toLocaleLowerCase() === lower)) {
      this.error.set($localize`:@@cpui.tag-entry.duplicate:"${tag}:TAG:" is already added`);
      return false;
    }
    this.commit([...this.value(), tag]);
    this.announcer.announce($localize`:@@cpui.tag-entry.added:Added ${tag}:TAG:`);
    return true;
  }

  /** Removes the tag at `index`. */
  removeAt(index: number): void {
    const tag = this.value()[index];
    if (tag === undefined) return;
    this.commit(this.value().filter((_, i) => i !== index));
    this.announcer.announce($localize`:@@cpui.tag-entry.removed:Removed ${tag}:TAG:`);
  }

  /** Moves focus to the text field. */
  focus(): void {
    this.input().nativeElement.focus();
  }

  protected onInput(): void {
    this.error.set(null);
    const field = this.input().nativeElement;
    if (!field.value.includes(',')) return;
    const parts = field.value.split(',');
    const rest = parts.pop() ?? '';
    const refused = parts.filter((part) => !this.add(part) && this.normalize()(part));
    // Keep a refused tag in the field so it can be corrected.
    field.value = refused.length ? refused.join(', ') : rest;
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    const field = this.input().nativeElement;
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
    const back = this.dir.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === 'Enter') {
      if (!field.value.trim()) return;
      event.preventDefault();
      if (this.add(field.value)) field.value = '';
    } else if (event.key === 'Backspace' && field.value === '' && this.value().length && !this.readonly()) {
      event.preventDefault();
      this.removeAt(this.value().length - 1);
    } else if (event.key === back && atStart && this.chips().length) {
      event.preventDefault();
      this.chips().at(-1)?.focus();
    }
  }

  protected onChipKeydown(event: KeyboardEvent): void {
    const chips = this.chips();
    const index = chips.findIndex((chip) => chip.focusTarget() === event.target);
    if (index < 0) return;
    const rtl = this.dir.value === 'rtl';
    const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key as 'ArrowLeft'];
    if (event.key === 'Home') {
      event.preventDefault();
      chips[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      this.focus();
    } else if (step) {
      event.preventDefault();
      const next = chips[index + step];
      if (next) next.focus();
      else if (step > 0) this.focus();
    }
  }

  protected onBoxClick(event: MouseEvent): void {
    // A click on the frame (not on a chip) puts the caret in the field.
    if (event.target === event.currentTarget) this.focus();
  }

  private commit(tags: string[]): void {
    this.value.set(tags);
    this.onChange(tags);
  }

  writeValue(value: string[] | null): void {
    this.value.set(value ?? []);
  }
}
