// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolordialogbutton.c, gtk/gtkcolordialog.c and
// gtk/gtkcolorchooserdialog.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
  DestroyRef,
  type OnInit,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwButton, __AdwButtonBase } from 'adwaita-clinical/button';
import { ADW_DIALOG_DATA, AdwDialogDefault, AdwDialogRef, AdwDialogService } from 'adwaita-clinical/dialog';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { __uniqueId as uniqueId, __loadStyles, __trackInvalid } from 'adwaita-clinical';
import { describeColor, isLight, parseHex, toHex } from './color';
import { AdwColorChooser } from './color-chooser';
import { __AdwColorChooserStyles } from './color-chooser-styles';
import { __AdwButtonStyles } from 'adwaita-clinical/button';

const TITLE = $localize`:@@adw.color-dialog.title:Pick a Color`;
const CANCEL = $localize`:@@adw.color-dialog.cancel:Cancel`;
const SELECT = $localize`:@@adw.color-dialog.select:Select`;

interface ColorDialogData {
  value: string | null;
  useAlpha: boolean;
  customColors: string[];
}

/** GtkColorDialog's window: the chooser with Cancel / Select. Internal. */
@Component({
  selector: 'adw-color-dialog',
  imports: [AdwColorChooser, AdwButton, AdwDialogDefault, AdwToolbarView, AdwTopBar, AdwHeaderBar],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-color-dialog' },
  template: `
    <!-- GtkColorDialog: a header bar with the title and the close button; Cancel / Select below the chooser. -->
    <adw-toolbar-view>
      <adw-header-bar adwTopBar />
      <div class="body">
        <adw-color-chooser [(value)]="value" [(editing)]="editing" [(customColors)]="custom" [useAlpha]="data.useAlpha" />
        <div class="buttons">
          <button adw-button (click)="cancel()">{{ cancelLabel }}</button>
          <button adw-button variant="suggested" adwDialogDefault [disabled]="!value()" (click)="select()">{{ selectLabel }}</button>
        </div>
      </div>
    </adw-toolbar-view>
  `,
})
export class AdwColorDialogContent {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwColorChooserStyles);
  protected readonly data = inject(ADW_DIALOG_DATA) as ColorDialogData;
  private readonly ref = inject(AdwDialogRef) as AdwDialogRef<{ value: string; customColors: string[] }>;
  protected readonly cancelLabel = CANCEL;
  protected readonly selectLabel = SELECT;
  protected readonly value = signal(this.data.value);
  protected readonly editing = signal(false);
  protected readonly custom = signal(this.data.customColors);

  /** gtkcolorchooserdialog.c: Cancel in the editor goes back to the palette. */
  protected cancel(): void {
    if (this.editing()) this.editing.set(false);
    else this.ref.close();
  }

  protected select(): void {
    const value = this.value();
    if (value) this.ref.close({ value, customColors: this.custom() });
  }
}

/**
 * A button showing a colour that opens a colour chooser dialog
 * (GtkColorDialogButton, `button.color`).
 *
 * ```html
 * <button adw-color-button aria-label="Tag colour" [(value)]="tagColor"></button>
 * ```
 *
 * The swatch is an image named by the colour ("Red 20 %, Green 40 %, …");
 * the dialog ("Pick a Color") has Cancel and Select. Angular forms.
 */
@Component({
  selector: 'button[adw-color-button]',
  exportAs: 'adwColorButton',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwColorButton), multi: true }],
  host: {
    class: 'adw-color-button color',
    'aria-haspopup': 'dialog',
    '[attr.aria-describedby]': 'ariaLabel() ? swatchId : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'open()',
    '(blur)': 'onTouched()',
  },
  template: `
    <span
      class="adw-color-swatch"
      role="img"
      [id]="swatchId"
      [class.light]="light()"
      [class.translucent]="(rgba()?.a ?? 1) < 1"
      [style.background-color]="value()"
      [style.--ac-swatch-color]="value()"
      [attr.aria-label]="description()"
    ></span>
  `,
})
export class AdwColorButton extends __AdwButtonBase implements ControlValueAccessor, OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwButtonStyles, __AdwColorChooserStyles);
  private readonly dialogs = inject(AdwDialogService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  /** The colour, as hex (GtkColorDialogButton:rgba). */
  readonly value = model<string | null>(null);
  /** Offer transparency in the chooser (GtkColorDialog:with-alpha). */
  readonly useAlpha = input(true, { transform: booleanAttribute });
  /** Custom colours shown in the chooser, newest first. */
  readonly customColors = model<string[]>([]);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  protected readonly swatchId = uniqueId('adw-color-button-swatch');
  protected readonly rgba = computed(() => parseHex(this.value() ?? ''));
  protected readonly light = computed(() => {
    const rgba = this.rgba();
    return rgba ? isLight(rgba) : true;
  });
  protected readonly description = computed(() => {
    const rgba = this.rgba();
    return rgba ? describeColor(rgba) : '';
  });
  protected override readonly kind = computed<'text' | 'image' | 'image-text'>(() => 'image');

  private onChange: (value: string | null) => void = () => {};
  protected onTouched: () => void = () => {};

  /** Opens the colour dialog (gtk_color_dialog_choose_rgba). */
  open(): void {
    if (this.isDisabled()) return;
    const ref = this.dialogs.open<{ value: string; customColors: string[] }>(AdwColorDialogContent, {
      title: TITLE,
      data: { value: this.value(), useAlpha: this.useAlpha(), customColors: this.customColors() },
      injector: this.injector,
    });
    ref.closed.subscribe((result) => {
      if (!result) return;
      this.customColors.set(result.customColors);
      const hex = toHex(parseHex(result.value)!);
      if (hex !== this.value()) {
        this.value.set(hex);
        this.onChange(hex);
      }
    });
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  writeValue(value: string | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
