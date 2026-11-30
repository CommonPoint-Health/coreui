// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcheckbutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * A check box or radio button with libadwaita's look (GtkCheckButton), on a
 * native `<input>`, so labels, keyboard, form submission and Angular forms
 * work as for any input (APG Checkbox, Radio Group).
 *
 * ```html
 * <label><input type="checkbox" cpui-check [(ngModel)]="fasting" /> Fasting</label>
 * <div role="radiogroup" aria-labelledby="route">
 *   <label><input type="radio" cpui-check name="route" value="oral" [formControl]="route" /> Oral</label>
 * </div>
 * ```
 *
 * Angular's own checkbox and radio value accessors bind it to forms
 * (decision 0008). `indeterminate` shows GTK's mixed state on check boxes.
 * `selectionMode` is GTK's round `.selection-mode` variant for selecting
 * items in lists and grids. Invalid form controls set `aria-invalid`.
 */
@Component({
  selector: 'input[type=checkbox][cpui-check], input[type=radio][cpui-check]',
  exportAs: 'cpuiCheck',
  template: '',
  styleUrl: './check.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-check',
    '[class.selection-mode]': 'selectionMode()',
    '[indeterminate]': 'indeterminate()',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
  },
})
export class CpuiCheck implements OnInit {
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly destroyRef = inject(DestroyRef);

  /** Mixed state on a check box (GtkCheckButton:inconsistent). Ignored on radios. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Round indicator for selecting items (GTK `.selection-mode`). */
  readonly selectionMode = input(false, { transform: booleanAttribute });

  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  ngOnInit(): void {
    const control = this.ngControl?.control;
    if (!control) return;
    const update = () => this.invalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }
}
