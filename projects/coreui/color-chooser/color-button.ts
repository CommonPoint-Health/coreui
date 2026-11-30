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
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiButton, __CpuiValueButton } from 'commonpoint-health-coreui/button';
import { CPUI_DIALOG_DATA, CpuiDialogDefault, CpuiDialogRef, CpuiDialogService } from 'commonpoint-health-coreui/dialog';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { __uniqueId as uniqueId, __loadStyles, __trackInvalid } from 'commonpoint-health-coreui';
import { describeColor, isLight, parseHex, toHex } from './color';
import { CpuiColorChooser } from './color-chooser';
import { __CpuiColorChooserStyles } from './color-chooser-styles';
import { __CpuiButtonStyles } from 'commonpoint-health-coreui/button';

const TITLE = $localize`:@@cpui.color-dialog.title:Pick a Color`;
const CANCEL = $localize`:@@cpui.color-dialog.cancel:Cancel`;
const SELECT = $localize`:@@cpui.color-dialog.select:Select`;

interface ColorDialogData {
  value: string | null;
  useAlpha: boolean;
  customColors: string[];
}

/** GtkColorDialog's window: the chooser with Cancel / Select. Internal. */
@Component({
  selector: 'cpui-color-dialog',
  imports: [CpuiColorChooser, CpuiButton, CpuiDialogDefault, CpuiToolbarView, CpuiTopBar, CpuiHeaderBar],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-color-dialog' },
  template: `
    <!-- GtkColorDialog: a header bar with the title and the close button; Cancel / Select below the chooser. -->
    <cpui-toolbar-view>
      <cpui-header-bar cpuiTopBar />
      <div class="body">
        <cpui-color-chooser [(value)]="value" [(editing)]="editing" [(customColors)]="custom" [useAlpha]="data.useAlpha" />
        <div class="buttons">
          <button cpui-button (click)="cancel()">{{ cancelLabel }}</button>
          <button cpui-button variant="suggested" cpuiDialogDefault [disabled]="!value()" (click)="select()">{{ selectLabel }}</button>
        </div>
      </div>
    </cpui-toolbar-view>
  `,
})
export class CpuiColorDialogContent {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiColorChooserStyles);
  protected readonly data = inject(CPUI_DIALOG_DATA) as ColorDialogData;
  private readonly ref = inject(CpuiDialogRef) as CpuiDialogRef<{ value: string; customColors: string[] }>;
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
 * <button cpui-color-button aria-label="Tag colour" [(value)]="tagColor"></button>
 * ```
 *
 * The swatch is an image named by the colour ("Red 20 %, Green 40 %, …");
 * the dialog ("Pick a Color") has Cancel and Select. Angular forms.
 */
@Component({
  selector: 'button[cpui-color-button]',
  exportAs: 'cpuiColorButton',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiColorButton), multi: true }],
  host: {
    class: 'cpui-color-button color',
    'aria-haspopup': 'dialog',
    '[attr.aria-describedby]': 'ariaLabel() ? swatchId : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'open()',
    '(blur)': 'onTouched()',
  },
  template: `
    <span
      class="cpui-color-swatch"
      role="img"
      [id]="swatchId"
      [class.light]="light()"
      [class.translucent]="(rgba()?.a ?? 1) < 1"
      [style.background-color]="value()"
      [style.--cpui-swatch-color]="value()"
      [attr.aria-label]="description()"
    ></span>
  `,
})
export class CpuiColorButton extends __CpuiValueButton<string | null> implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiButtonStyles, __CpuiColorChooserStyles);
  private readonly dialogs = inject(CpuiDialogService);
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

  protected readonly swatchId = uniqueId('cpui-color-button-swatch');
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

  /** Opens the colour dialog (gtk_color_dialog_choose_rgba). */
  open(): void {
    if (this.isDisabled()) return;
    const ref = this.dialogs.open<{ value: string; customColors: string[] }>(CpuiColorDialogContent, {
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
}
