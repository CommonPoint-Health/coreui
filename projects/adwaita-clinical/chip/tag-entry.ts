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
  afterNextRender,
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
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { __uniqueId as uniqueId, __statusClass, type StatusVariant } from 'adwaita-clinical';
import { ADW_CHIP_HOST, AdwChip, type AdwChipHost } from './chip';

/**
 * A text entry that turns what is typed into removable chips (AdwTagEntry).
 * Its value is the list of tags (`string[]`); bind it with `[(value)]` or
 * Angular forms.
 *
 * ```html
 * <label for="tags">Encounter tags</label>
 * <adw-tag-entry inputId="tags" [(value)]="tags" />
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
  selector: 'adw-tag-entry',
  exportAs: 'adwTagEntry',
  imports: [AdwChip],
  template: `
    <div class="box" role="presentation" [class]="statusClass()" (click)="onBoxClick($event)">
      @for (tag of value(); track $index) {
        <adw-chip removable (removed)="removeAt($index)" (keydown)="onChipKeydown($event)">{{ tag }}</adw-chip>
      }
      <input
        #input
        class="text"
        type="text"
        autocomplete="off"
        [id]="inputId()"
        [placeholder]="placeholder()"
        [disabled]="isDisabled()"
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
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwTagEntry), multi: true },
    { provide: ADW_CHIP_HOST, useExisting: forwardRef(() => AdwTagEntry) },
  ],
  host: {
    class: 'adw-tag-entry',
    '[class.disabled]': 'isDisabled()',
  },
})
export class AdwTagEntry implements AdwChipHost, ControlValueAccessor, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly dir = inject(Directionality, { optional: true });

  /** The tags. */
  readonly value = model<string[]>([]);
  /** Placeholder of the text field. */
  readonly placeholder = input('');
  /** Id of the text field, for a `<label for>`. */
  readonly inputId = input<string>(uniqueId('adw-tag-entry-'));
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

  /** @internal */
  readonly selection = () => 'none' as const;

  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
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
  protected readonly errorId = uniqueId('adw-tag-entry-error-');
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.error() ? this.errorId : null].filter(Boolean).join(' ') || null,
  );

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly chips = viewChildren(AdwChip);

  private onChange: (value: string[]) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.controlInvalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** Adds a tag, unless it is empty or already there. Returns whether it was added. */
  add(text: string): boolean {
    const tag = this.normalize()(text);
    if (!tag) return false;
    const lower = tag.toLocaleLowerCase();
    if (this.value().some((t) => t.toLocaleLowerCase() === lower)) {
      this.error.set($localize`:@@adw.tag-entry.duplicate:"${tag}:TAG:" is already added`);
      return false;
    }
    this.commit([...this.value(), tag]);
    this.announcer.announce($localize`:@@adw.tag-entry.added:Added ${tag}:TAG:`);
    return true;
  }

  /** Removes the tag at `index`. */
  removeAt(index: number): void {
    const tag = this.value()[index];
    if (tag === undefined) return;
    this.commit(this.value().filter((_, i) => i !== index));
    this.announcer.announce($localize`:@@adw.tag-entry.removed:Removed ${tag}:TAG:`);
  }

  /** Moves focus to the text field. */
  focus(): void {
    this.input().nativeElement.focus();
  }

  /** @internal */
  tabIndexOf(): number {
    return -1;
  }

  /** @internal */
  isSelected(): boolean {
    return false;
  }

  /** @internal */
  toggle(): void {}

  /** @internal */
  focused(): void {}

  /** @internal Focus goes to the next chip, or to the field after the last one. */
  willRemove(chip: AdwChip): void {
    const index = this.chips().indexOf(chip);
    afterNextRender(
      () => {
        const next = this.chips()[index];
        if (next) next.focus();
        else this.focus();
      },
      { injector: this.injector },
    );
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
    const back = this.dir?.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === 'Enter') {
      if (!field.value.trim()) return;
      event.preventDefault();
      if (this.add(field.value)) field.value = '';
    } else if (event.key === 'Backspace' && field.value === '' && this.value().length) {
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
    const rtl = this.dir?.value === 'rtl';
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

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
