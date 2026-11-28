// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolorchooserwidget.c, gtk/gtkcoloreditor.c, gtk/gtkcolorplane.c and
// gtk/gtkcolorswatch.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  signal,
  untracked,
  DestroyRef,
  type OnInit,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Directionality } from '@angular/cdk/bidi';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwContextMenu, AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import {
  DEFAULT_PALETTE,
  type Hsv,
  type Rgba,
  defaultPaletteNames,
  describeColor,
  hsvToRgb,
  isLight,
  parseHex,
  rgbToHsv,
  toHex,
} from './color';
import { type AdwDropEvent, AdwDropTarget, __uniqueId as uniqueId, __loadStyles, __trackInvalid } from 'adwaita-clinical';
import { __AdwColorChooserStyles } from './color-chooser-styles';
import { hasModifierKey } from '@angular/cdk/keycodes';

const COLUMNS = 9;
const ROWS = 5;
/** gtkcolorchooserwidget.c max_custom for the default palette: one per column. */
const MAX_CUSTOM = 9;

const CUSTOM = $localize`:@@adw.color-chooser.custom:Custom`;
const ADD = $localize`:@@adw.color-chooser.add:Add Color`;
const PALETTE = $localize`:@@adw.color-chooser.palette:Colors`;
const PLANE = $localize`:@@adw.color-editor.plane:Saturation and value`;
const HUE = $localize`:@@adw.color-editor.hue:Hue`;
const ALPHA = $localize`:@@adw.color-editor.alpha:Alpha`;
const ENTRY = $localize`:@@adw.color-editor.entry:Color Name`;
const CUSTOMIZE = $localize`:@@adw.color-chooser.customize:Customize`;
const SWATCH_MENU = $localize`:@@adw.color-chooser.swatch-menu:Color`;
/** GtkColorSwatch's drag content is a GdkRGBA; on the web a colour type plus plain text (hex). */
const COLOR_TYPE = 'application/x-color';
const DROP_TYPES = [COLOR_TYPE, 'text/plain'];
const named = (name: string) => $localize`:@@adw.color-chooser.color:Color: ${name}:name:`;
const customNamed = (n: number, desc: string) => $localize`:@@adw.color-chooser.custom-color:Custom color ${n}:n:: ${desc}:color:`;

interface Swatch {
  hex: string;
  rgba: Rgba;
  label: string;
  light: boolean;
  /** Not opaque: drawn over a checkerboard (gtkcolorswatch.c swatch_snapshot). */
  translucent: boolean;
}

class CustomColorKeyOption {
  constructor(
    readonly swatch: Swatch,
    readonly index: number,
    private readonly host: HTMLElement,
  ) {}
  readonly disabled = false;
  getLabel(): string {
    return this.swatch.label;
  }
  focus(): void {
    this.host.querySelectorAll<HTMLElement>('.custom-swatches button')[this.index]?.focus();
  }
}

const swatch = (hex: string, label: string): Swatch => {
  const rgba = parseHex(hex)!;
  return { hex: toHex(rgba), rgba, label, light: isLight(rgba), translucent: rgba.a < 1 };
};

/**
 * Chooses a colour from GTK's palette, custom colours, or an editor
 * (GtkColorChooserWidget).
 *
 * ```html
 * <adw-color-chooser [(value)]="tagColor" />
 * ```
 *
 * The palette and the custom colours are radio groups (arrows move and
 * choose, in 2-D for the palette). "+" adds a custom colour from the current
 * one and opens the editor: a saturation / value plane (arrows; Shift for
 * bigger steps), hue and alpha sliders, and a hex entry. The value is a hex
 * string (`#rrggbb`, `#rrggbbaa` when not opaque). Angular forms.
 */
@Component({
  selector: 'adw-color-chooser',
  exportAs: 'adwColorChooser',
  imports: [AdwIcon, AdwEntry, AdwContextMenu, AdwPopoverMenu, AdwMenuItem, AdwDropTarget],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwColorChooser), multi: true }],
  host: { class: 'adw-color-chooser', '(keydown.escape)': 'onEscape($event)' },
  template: `
    @if (!editing()) {
      <div class="palette" role="radiogroup" [attr.aria-label]="paletteLabel" [attr.aria-invalid]="invalid() ? 'true' : null">
        @for (s of palette; track s.hex; let i = $index) {
          <button
            type="button"
            role="radio"
            class="adw-color-swatch"
            [class.top]="i % rows === 0"
            [class.bottom]="i % rows === rows - 1"
            [class.light]="s.light"
            [class.dark]="!s.light"
            [style.background-color]="s.hex"
            [attr.aria-label]="s.label"
            [attr.aria-checked]="selectedHex() === s.hex"
            [attr.tabindex]="paletteStop() === i ? 0 : -1"
            [disabled]="isDisabled()"
            [attr.draggable]="isDisabled() ? null : 'true'"
            [adwContextMenu]="isDisabled() ? null : swatchMenu"
            (menuOpened)="menuTarget = { hex: s.hex, index: null }"
            (keydown)="onSwatchKey($event, s.hex, null); onPaletteKey($event)"
            (dragstart)="onDragStart($event, s.hex)"
            (click)="choose(s.hex)"
          >
            @if (selectedHex() === s.hex) {
              <adw-icon name="object-select-symbolic" />
            }
          </button>
        }
      </div>
      <div class="custom-label" [id]="customId">{{ customLabel }}</div>
      <div class="custom">
        <button type="button" class="adw-color-swatch add" [attr.aria-label]="addLabel" [disabled]="isDisabled()" (click)="addCustom()">
          <adw-icon name="list-add-symbolic" />
        </button>
        <div class="custom-swatches" role="radiogroup" [attr.aria-labelledby]="customId" [attr.aria-invalid]="invalid() ? 'true' : null">
          @for (s of custom(); track $index; let i = $index) {
            <button
              type="button"
              role="radio"
              class="adw-color-swatch"
              [class.light]="s.light"
              [class.dark]="!s.light"
              [class.translucent]="s.translucent"
              [style.background-color]="s.hex"
              [style.--ac-swatch-color]="s.hex"
              [attr.aria-label]="s.label"
              [attr.aria-checked]="selectedHex() === s.hex"
              [attr.tabindex]="customStop() === i ? 0 : -1"
              [disabled]="isDisabled()"
              [attr.draggable]="isDisabled() ? null : 'true'"
              [adwContextMenu]="isDisabled() ? null : swatchMenu"
              (menuOpened)="menuTarget = { hex: s.hex, index: i }"
              [adwDropTarget]="dropTypes"
              dropEffect="copy"
              [dropDisabled]="isDisabled()"
              (dropped)="onDrop(i, $event)"
              (keydown)="onSwatchKey($event, s.hex, i); onCustomKey($event)"
              (dragstart)="onDragStart($event, s.hex)"
              (click)="choose(s.hex)"
            >
              @if (selectedHex() === s.hex) {
                <adw-icon name="object-select-symbolic" />
              }
            </button>
          }
        </div>
      </div>
      <adw-popover-menu #swatchMenu [attr.aria-label]="swatchMenuLabel">
        <button adw-menu-item (activated)="customizeTarget()">{{ customizeLabel }}</button>
      </adw-popover-menu>
    } @else {
      <div class="editor">
        <div
          class="plane"
          role="slider"
          tabindex="0"
          [attr.aria-label]="planeLabel"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="pct(hsv().s)"
          [attr.aria-valuetext]="planeText()"
          [style.background]="planeBackground()"
          (pointerdown)="onPlanePointer($event)"
          (pointermove)="onPlaneMove($event)"
          (keydown)="onPlaneKey($event)"
        >
          <span class="cursor" [style.inset-inline-start.%]="hsv().s * 100" [style.inset-block-end.%]="hsv().v * 100"></span>
        </div>
        <input
          type="range"
          class="adw-color-scale hue"
          min="0"
          max="360"
          step="1"
          [attr.aria-label]="hueLabel"
          [value]="round(hsv().h * 360)"
          [style.--ac-scale-gradient]="hueGradient()"
          (input)="onHue($event)"
        />
        @if (useAlpha()) {
          <input
            type="range"
            class="adw-color-scale alpha"
            min="0"
            max="100"
            step="1"
            [attr.aria-label]="alphaLabel"
            [value]="pct(rgba().a)"
            [style.--ac-scale-gradient]="alphaGradient()"
            (input)="onAlpha($event)"
          />
        }
        <div class="editor-row">
          <span
            class="adw-color-swatch sample"
            [class.translucent]="rgba().a < 1"
            [style.background-color]="selectedHex()"
            [style.--ac-swatch-color]="selectedHex()"
            aria-hidden="true"
          ></span>
          <input adw-entry [attr.aria-label]="entryLabel" [value]="selectedHex()" (change)="onText($event)" (keydown.enter)="onText($event)" />
        </div>
      </div>
    }
  `,
})
export class AdwColorChooser implements ControlValueAccessor, OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwColorChooserStyles);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  /** The colour, as hex (GtkColorChooser:rgba). */
  readonly value = model<string | null>(null);
  /** Custom colours, newest first (GTK keeps them in GSettings). */
  readonly customColors = model<string[]>([]);
  /** Offer and keep transparency (GtkColorChooser:use-alpha). */
  readonly useAlpha = input(true, { transform: booleanAttribute });
  /** Showing the editor (GtkColorChooserWidget:show-editor). */
  readonly editing = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly rows = ROWS;
  protected readonly paletteLabel = PALETTE;
  protected readonly customLabel = CUSTOM;
  protected readonly addLabel = ADD;
  protected readonly planeLabel = PLANE;
  protected readonly hueLabel = HUE;
  protected readonly alphaLabel = ALPHA;
  protected readonly entryLabel = ENTRY;
  protected readonly customizeLabel = CUSTOMIZE;
  protected readonly swatchMenuLabel = SWATCH_MENU;
  protected readonly dropTypes = DROP_TYPES;
  /** The swatch whose context menu is open. */
  protected menuTarget: { hex: string; index: number | null } | null = null;
  /** The custom colour the editor changes; null while it edits nothing stored. */
  private readonly editIndex = signal<number | null>(null);
  protected readonly customId = uniqueId('adw-color-custom');

  protected readonly palette: Swatch[] = DEFAULT_PALETTE.map((hex, i) => swatch(hex, named(defaultPaletteNames()[i]!)));
  protected readonly custom = computed(() =>
    this.customColors()
      .map((hex) => parseHex(hex))
      .filter((c): c is Rgba => !!c)
      .map((c, i) => ({ ...swatch(toHex(c), ''), label: customNamed(i + 1, describeColor(c)) })),
  );

  protected readonly rgba = computed(() => parseHex(this.value() ?? '') ?? { r: 1, g: 1, b: 1, a: 1 });
  protected readonly selectedHex = computed(() => (this.value() ? toHex(this.rgba()) : null));
  /** The editor's HSV, kept so hue survives grey colours (GtkColorEditor keeps h / s / v). */
  protected readonly hsv = signal<Hsv>({ h: 0, s: 0, v: 1 });

  protected readonly paletteStop = computed(() => {
    const i = this.palette.findIndex((s) => s.hex === this.selectedHex());
    return i >= 0 ? i : 0;
  });
  protected readonly customStop = computed(() => {
    const i = this.custom().findIndex((s) => s.hex === this.selectedHex());
    return i >= 0 ? i : 0;
  });
  protected readonly planeBackground = computed(() => {
    const hue = `hsl(${Math.round(this.hsv().h * 360)} 100% 50%)`;
    // gtkcolorplane.c: white → hue across, black upwards from the bottom.
    const across = this.dir?.value === 'rtl' ? 'to left' : 'to right';
    return `linear-gradient(to top, rgb(0 0 0), transparent), linear-gradient(${across}, rgb(255 255 255), ${hue})`;
  });
  /** The sliders run from the inline start, so the gradients do too (a native range is mirrored in RTL). */
  private readonly along = computed(() => (this.dir?.value === 'rtl' ? 'to left' : 'to right'));
  protected readonly hueGradient = computed(
    () => `linear-gradient(${this.along()}, ${[0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h} 100% 50%)`).join(', ')})`,
  );
  protected readonly alphaGradient = computed(() => {
    const { r, g, b } = this.rgba();
    const c = (a: number) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${a})`;
    return `linear-gradient(${this.along()}, ${c(0)}, ${c(1)})`;
  });
  protected readonly planeText = computed(
    () => $localize`:@@adw.color-editor.plane-value:Saturation ${this.pct(this.hsv().s)}:s:%, value ${this.pct(this.hsv().v)}:v:%`,
  );

  constructor() {
    // A value set from outside moves the editor too; the editor's own changes keep its hue.
    effect(() => {
      const hex = this.selectedHex();
      untracked(() => {
        if (hex && toHex(hsvToRgb(this.hsv(), this.rgba().a)) !== hex) this.syncHsv();
      });
    });
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected pct(n: number): number {
    return Math.round(n * 100);
  }

  protected round(n: number): number {
    return Math.round(n);
  }

  /** Chooses a colour (a swatch click). */
  choose(hex: string): void {
    if (this.isDisabled()) return;
    this.set(parseHex(hex)!);
    this.syncHsv();
    this.onTouched();
  }

  /** "+": adds the current colour as a custom one and edits it (gtkcolorchooserwidget.c add_custom). */
  addCustom(): void {
    const current = this.selectedHex() ?? '#ffffff';
    this.customColors.update((list) => [current, ...list].slice(0, MAX_CUSTOM));
    this.edit(current, 0);
  }

  /**
   * "Customize" (color.customize, gtkcolorchooserwidget.c): opens the editor on
   * a colour. A custom colour is edited in place; a palette colour becomes a
   * new custom colour first, as "+" does.
   */
  customize(hex: string, customIndex: number | null = null): void {
    if (this.isDisabled()) return;
    const c = parseHex(hex);
    if (!c) return;
    const value = toHex(c);
    if (customIndex === null || customIndex >= this.customColors().length) {
      this.customColors.update((list) => [value, ...list].slice(0, MAX_CUSTOM));
      customIndex = 0;
    }
    this.edit(value, customIndex);
  }

  private edit(hex: string, index: number): void {
    this.editIndex.set(index);
    this.set(parseHex(hex)!);
    this.syncHsv();
    this.editing.set(true);
    afterNextRender(() => this.el.querySelector<HTMLElement>('.plane')?.focus(), { injector: this.injector });
  }

  protected customizeTarget(): void {
    const target = this.menuTarget;
    if (target) this.customize(target.hex, target.index);
  }

  /** gtkcolorswatch.c key_controller_key_pressed: Enter / Space on the selected swatch customizes it. */
  protected onSwatchKey(event: KeyboardEvent, hex: string, customIndex: number | null): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (hasModifierKey(event)) return;
    if (this.selectedHex() !== hex) return;
    event.preventDefault();
    event.stopPropagation();
    this.customize(hex, customIndex);
  }

  /** gtkcolorswatch.c drag source: the colour, as a colour type and as hex text. */
  protected onDragStart(event: DragEvent, hex: string): void {
    const transfer = event.dataTransfer;
    if (!transfer || this.isDisabled()) return;
    transfer.setData(COLOR_TYPE, hex);
    transfer.setData('text/plain', hex);
    transfer.effectAllowed = 'copy';
  }

  /** gtkcolorswatch.c swatch_drag_drop: a colour dropped on a custom swatch replaces it. */
  protected onDrop(index: number, event: AdwDropEvent): void {
    const text = event.dataTransfer.getData(COLOR_TYPE) || event.dataTransfer.getData('text/plain');
    const c = parseHex(text.trim());
    if (!c) return;
    const hex = toHex(this.useAlpha() ? c : { ...c, a: 1 });
    this.customColors.update((list) => list.map((h, i) => (i === index ? hex : h)));
  }

  protected onEscape(event: Event): void {
    if (!this.editing()) return;
    event.stopPropagation();
    event.preventDefault();
    this.editing.set(false);
    this.editIndex.set(null);
  }

  // palette keys: 2-D radio group (columns are hues, rows shades)
  protected onPaletteKey(event: KeyboardEvent): void {
    const rtl = this.dir?.value === 'rtl';
    const i = this.paletteStop();
    const col = Math.floor(i / ROWS);
    const row = i % ROWS;
    let next: number | null;
    switch (event.key) {
      case 'ArrowUp': next = row > 0 ? i - 1 : null; break;
      case 'ArrowDown': next = row < ROWS - 1 ? i + 1 : null; break;
      case (rtl ? 'ArrowRight' : 'ArrowLeft'): next = col > 0 ? i - ROWS : null; break;
      case (rtl ? 'ArrowLeft' : 'ArrowRight'): next = col < COLUMNS - 1 ? i + ROWS : null; break;
      case 'Home': next = col * ROWS; break;
      case 'End': next = col * ROWS + ROWS - 1; break;
      default: return;
    }
    event.preventDefault();
    if (next === null) return;
    this.choose(this.palette[next]!.hex);
    this.focusIn('.palette', next);
  }

  protected onCustomKey(event: KeyboardEvent): void {
    const list = this.custom();
    const i = this.customStop();
    const options = list.map((swatch, index) => new CustomColorKeyOption(swatch, index, this.el));
    if (options.length === 0) return;
    const manager = new FocusKeyManager<CustomColorKeyOption>(options)
      .withHorizontalOrientation(this.dir?.value === 'rtl' ? 'rtl' : 'ltr')
      .withVerticalOrientation(true)
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
    manager.setActiveItem(options[i]!);
    manager.onKeydown(event);
    const target = manager.activeItem;
    if (!target) return;
    this.choose(target.swatch.hex);
    target.focus();
  }

  private focusIn(selector: string, index: number): void {
    afterNextRender(() => this.el.querySelectorAll<HTMLElement>(`${selector} > button`)[index]?.focus(), {
      injector: this.injector,
    });
  }

  // editor
  protected onPlanePointer(event: PointerEvent): void {
    if (event.button !== 0) return;
    const plane = event.currentTarget as HTMLElement;
    plane.setPointerCapture?.(event.pointerId);
    plane.focus();
    this.planeAt(plane, event);
  }

  protected onPlaneMove(event: PointerEvent): void {
    const plane = event.currentTarget as HTMLElement;
    if (plane.hasPointerCapture?.(event.pointerId)) this.planeAt(plane, event);
  }

  private planeAt(plane: HTMLElement, event: PointerEvent): void {
    const r = plane.getBoundingClientRect();
    let x = (event.clientX - r.left) / r.width;
    if (this.dir?.value === 'rtl') x = 1 - x;
    const y = 1 - (event.clientY - r.top) / r.height;
    this.setHsv({ ...this.hsv(), s: Math.min(1, Math.max(0, x)), v: Math.min(1, Math.max(0, y)) });
  }

  /** gtkcolorplane.c key_controller_key_pressed: arrows move by 1 %, Shift by 10 %. */
  protected onPlaneKey(event: KeyboardEvent): void {
    const rtl = this.dir?.value === 'rtl';
    const step = event.shiftKey ? 0.1 : 0.01;
    const { s, v } = this.hsv();
    let ns = s;
    let nv = v;
    switch (event.key) {
      case 'ArrowUp': nv = v + step; break;
      case 'ArrowDown': nv = v - step; break;
      case (rtl ? 'ArrowLeft' : 'ArrowRight'): ns = s + step; break;
      case (rtl ? 'ArrowRight' : 'ArrowLeft'): ns = s - step; break;
      default: return;
    }
    event.preventDefault();
    this.setHsv({ ...this.hsv(), s: Math.min(1, Math.max(0, ns)), v: Math.min(1, Math.max(0, nv)) });
  }

  protected onHue(event: Event): void {
    this.setHsv({ ...this.hsv(), h: Number((event.target as HTMLInputElement).value) / 360 });
  }

  protected onAlpha(event: Event): void {
    this.set({ ...this.rgba(), a: Number((event.target as HTMLInputElement).value) / 100 });
    this.updateCustom();
  }

  protected onText(event: Event): void {
    const input = event.target as HTMLInputElement;
    const c = parseHex(input.value);
    if (!c) {
      input.value = this.selectedHex() ?? '';
      return;
    }
    this.set(this.useAlpha() ? c : { ...c, a: 1 });
    this.syncHsv();
    this.updateCustom();
  }

  private setHsv(hsv: Hsv): void {
    this.hsv.set(hsv);
    this.set(hsvToRgb(hsv, this.rgba().a));
    this.updateCustom();
  }

  /** The custom colour being edited follows the editor (GtkColorEditor edits the custom swatch). */
  private updateCustom(): void {
    const hex = this.selectedHex();
    const index = this.editIndex() ?? 0;
    if (!this.editing() || !hex) return;
    this.customColors.update((list) =>
      list.length > index ? list.map((h, i) => (i === index ? hex : h)) : [hex, ...list].slice(0, MAX_CUSTOM),
    );
  }

  private set(c: Rgba): void {
    const hex = toHex(this.useAlpha() ? c : { ...c, a: 1 });
    if (hex === this.value()) return;
    this.value.set(hex);
    this.onChange(hex);
  }

  private syncHsv(): void {
    const next = rgbToHsv(this.rgba());
    // Keep the hue (and saturation) when the colour has none (grey / black).
    this.hsv.set({ h: next.s === 0 ? this.hsv().h : next.h, s: next.v === 0 ? this.hsv().s : next.s, v: next.v });
  }

  writeValue(value: string | null): void {
    this.value.set(value ? toHex(parseHex(value) ?? { r: 1, g: 1, b: 1, a: 1 }) : null);
    this.syncHsv();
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
