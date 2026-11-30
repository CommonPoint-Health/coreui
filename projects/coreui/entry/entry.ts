// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkentry.c and gtk/gtktext.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { __statusClass, type StatusVariant, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiEntryStyles } from './entry-styles';

/**
 * Shared by CpuiEntry and CpuiTextArea: the native element, and the invalid
 * state of the Angular form control bound to it (decision 0008: Angular's
 * built-in value accessors do the binding). Internal.
 */
@Directive({
  host: {
    '[class.flat]': 'flat()',
    '[class]': 'statusClass()',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(input)': 'value.set(el.value)',
  },
})
export abstract class CpuiTextFieldBase implements OnInit {
  /** @internal */
  readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly destroyRef = inject(DestroyRef);

  /** No background or padding (GTK `entry.flat`), for entries inside other widgets. */
  readonly flat = input(false, { transform: booleanAttribute });

  /**
   * A status colour for the text and focus ring (libadwaita's `.warning`,
   * `.success` … on an entry; decision 0068), e.g. `warning` for a value
   * outside the reference range. A failed validation shows `error` instead.
   * Say what the status means in the field's hint; colour alone does not.
   */
  readonly variant = input<StatusVariant | null>(null);

  /** @internal The bound control is invalid and has been touched or changed. */
  readonly invalid = signal(false);
  /** @internal The status class shown: `error` while invalid, else the variant. */
  readonly statusClass = computed(() => __statusClass(this.invalid(), this.variant()));
  /** @internal The text, from input events and from the form control (values set from code fire no input event). */
  readonly value = signal('');

  ngOnInit(): void {
    this.value.set(this.el.value);
    const control = this.ngControl?.control;
    if (!control) return;
    // Control events follow writeValue, so the element already has the new value.
    const update = () => {
      this.invalid.set(control.invalid && (control.touched || control.dirty));
      this.value.set(this.el.value);
    };
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }
}

/**
 * A single-line text entry (GtkEntry) on a native `<input>`: labels,
 * autocomplete, form submission and Angular forms work as for any input.
 *
 * ```html
 * <label for="mrn">MRN</label>
 * <input cpui-entry id="mrn" [formControl]="mrn" />
 * ```
 *
 * While its form control is invalid and touched (or changed) it gets
 * `aria-invalid` and libadwaita's `.error` style. For icons, a progress bar,
 * a password or a search field, put it inside `cpui-entry-wrapper`,
 * `cpui-password-entry` or `cpui-search-entry`.
 */
@Component({
  selector: 'input[cpui-entry]',
  exportAs: 'cpuiEntry',
  template: '',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-entry' },
})
export class CpuiEntry extends CpuiTextFieldBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryStyles);
}

/**
 * A multi-line text field on a native `<textarea>`, with the entry's look
 * (libadwaita's entry and textview styles). Resizable vertically.
 *
 * ```html
 * <label for="note">Note</label>
 * <textarea cpui-text-area id="note" rows="4" [formControl]="note"></textarea>
 * ```
 */
@Component({
  selector: 'textarea[cpui-text-area]',
  exportAs: 'cpuiTextArea',
  // The text between the tags is the default value: keep it.
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-text-area', '[class.inline]': 'inline()' },
})
export class CpuiTextArea extends CpuiTextFieldBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryStyles);
  /**
   * No fill: the text sits on whatever is behind it and takes its colour
   * (GtkTextView `.inline`), e.g. editable text inside a card or row.
   * The focus ring stays.
   */
  readonly inline = input(false, { transform: booleanAttribute });
}
