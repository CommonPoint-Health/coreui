// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkscale.c and gtk/gtkrange.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  OnInit,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { NgControl } from '@angular/forms';
import { __CpuiScaleStyles } from './scale-styles';
import { __loadStyles, __optionalNumber } from 'commonpoint-health-coreui';

/** A mark on a scale (gtk_scale_add_mark). */
export interface ScaleMark {
  value: number;
  /** Text under / beside the mark. */
  label?: string;
  /** `before` (above, or start when vertical) or `after` (the default). */
  position?: 'before' | 'after';
}

/**
 * A slider (GtkScale) on a native `<input type="range">`: role, keyboard
 * (arrows, Page Up/Down, Home/End) and Angular forms are the browser's and
 * Angular's own (decision 0008). Put it in `cpui-scale-wrapper` for marks or a value
 * label.
 *
 * ```html
 * <label for="pain">Pain score</label>
 * <input type="range" cpui-scale id="pain" [min]="0" [max]="10" [formControl]="pain" />
 * ```
 *
 * `[(value)]` works too. Invalid form controls set `aria-invalid`.
 *
 * `fillLevel` with `showFillLevel` draws a second fill on the trough up to that
 * value, e.g. how much of a recording has loaded (GtkRange:fill-level); by
 * default the slider cannot pass it (`restrictToFillLevel`). `hasOrigin`
 * (on by default) draws the highlight from the minimum to the value.
 */
@Component({
  selector: 'input[type=range][cpui-scale]',
  exportAs: 'cpuiScale',
  template: '',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-scale',
    '[class.vertical]': 'vertical()',
    '[class.horizontal]': '!vertical()',
    '[attr.min]': 'min()',
    '[attr.max]': 'max()',
    '[attr.step]': 'step()',
    '[attr.aria-orientation]': 'vertical() ? "vertical" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '[style.--cpui-scale-fill]': 'fill()',
    '[style.--cpui-scale-level]': 'level()',
    '(input)': 'onInput()',
    '[class.fine-tune]': 'fineTune() !== null',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'endFineTune($event)',
    '(pointercancel)': 'endFineTune($event)',
  },
})
export class CpuiScale implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiScaleStyles);
  /** @internal */
  readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality);

  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  /** Step; `any` for continuous values. */
  readonly step = input<number | 'any'>(1);
  /** GtkOrientable: `vertical` puts the minimum at the bottom. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  /** The value, when bound with `[(value)]` rather than forms. */
  readonly value = model<number | null>(null);
  /** Highlight the trough from the minimum to the value (GtkScale:has-origin). */
  readonly hasOrigin = input(true, { transform: booleanAttribute });
  /** The fill level, or null for none (GtkRange:fill-level). */
  readonly fillLevel = input<number | null, unknown>(null, { transform: __optionalNumber });
  /** Draw the fill level on the trough (GtkRange:show-fill-level). */
  readonly showFillLevel = input(false, { transform: booleanAttribute });
  /** The value cannot pass the fill level (GtkRange:restrict-to-fill-level). */
  readonly restrictToFillLevel = input(true, { transform: booleanAttribute });

  /** @internal The value the element shows. */
  readonly current = signal(0);
  protected readonly invalid = signal(false);
  /** Highlighted share of the trough, 0–1 (GtkScale's highlight node). */
  protected readonly fill = computed(() => (this.hasOrigin() ? this.share(this.current()) : 0));
  /** The fill level's share of the trough, 0–1 (GtkRange's fill node; gtkrange.c L1525–1550). */
  protected readonly level = computed(() => {
    const level = this.fillLevel();
    return this.showFillLevel() && level !== null ? this.share(level) : 0;
  });

  private share(value: number): number {
    const min = this.min(), max = this.max();
    return max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  }

  /** The highest value allowed: the fill level when it restricts, on a step (gtkrange.c L1121, L1153). */
  private limit(): number | null {
    const level = this.fillLevel();
    if (level === null || !this.restrictToFillLevel()) return null;
    const min = this.min(), step = this.step();
    const snapped = step === 'any' || step <= 0 ? level : min + Math.floor((level - min) / step) * step;
    return Math.max(min, snapped);
  }

  /** Clamps the element's value to the fill level; returns whether it changed. */
  private clampToLevel(): boolean {
    const limit = this.limit();
    if (limit === null || Number(this.el.value) <= limit) return false;
    this.el.value = String(limit);
    return true;
  }

  constructor() {
    // After render, so min / max / step are on the element before the value is clamped to them.
    afterRenderEffect(() => {
      this.min();
      this.max();
      this.step();
      const v = this.value();
      if (v !== null && Number(this.el.value) !== v) this.el.value = String(v);
      // gtk_range_set_fill_level re-sets the value when the level restricts it: tell forms and [(value)].
      if (this.clampToLevel()) {
        this.el.dispatchEvent(new Event('input', { bubbles: true }));
        this.el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      this.current.set(Number(this.el.value));
    });
    // The native input has no fill level: clamp in the capture phase, which runs before
    // Angular's own input listeners at the target, so forms only ever see allowed values.
    const clamp = () => void this.clampToLevel();
    this.el.addEventListener('input', clamp, { capture: true });
    this.destroyRef.onDestroy(() => this.el.removeEventListener('input', clamp, { capture: true }));
  }

  ngOnInit(): void {
    const control = this.ngControl?.control;
    if (!control) return;
    // Control events follow writeValue, so the element already has the new value.
    const update = () => {
      this.invalid.set(control.invalid && (control.touched || control.dirty));
      this.current.set(Number(this.el.value));
    };
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** The Shift-drag in progress (GtkRange's zoom), or null. */
  protected readonly fineTune = signal<{ pointer: number; start: number; from: number } | null>(null);

  // gtkrange.c update_zoom_state / update_slider_position: Shift-press starts a
  // fine-tune drag that moves the value at a quarter of the pointer's speed
  // (zoom 0.25 for scales). GTK starts it only on the slider; a native range
  // input can't tell, so here Shift-press anywhere on the scale does.
  protected onPointerDown(event: PointerEvent): void {
    if (!event.shiftKey || event.button !== 0 || this.el.disabled) return;
    event.preventDefault(); // no native jump or drag
    this.el.focus();
    this.el.setPointerCapture?.(event.pointerId);
    this.fineTune.set({ pointer: event.pointerId, start: this.coordinate(event), from: Number(this.el.value) });
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.fineTune();
    if (!drag || drag.pointer !== event.pointerId) return;
    const rect = this.el.getBoundingClientRect();
    const length = this.vertical() ? rect.height : rect.width;
    const min = this.min(), max = this.max();
    if (length <= 0 || max <= min) return;
    const raw = drag.from + (0.25 * (this.coordinate(event) - drag.start) * (max - min)) / length;
    const step = this.step();
    const snapped = step === 'any' || step <= 0 ? raw : min + Math.round((raw - min) / step) * step;
    const next = Math.min(this.limit() ?? max, max, Math.max(min, snapped));
    if (next === Number(this.el.value)) return;
    this.el.value = String(next);
    // As a native drag: forms and [(value)] listen to these.
    this.el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  protected endFineTune(event: PointerEvent): void {
    const drag = this.fineTune();
    if (!drag || drag.pointer !== event.pointerId) return;
    this.fineTune.set(null);
    this.el.releasePointerCapture?.(event.pointerId);
    if (Number(this.el.value) !== drag.from) this.el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Position along the scale's travel, growing towards the maximum (mirrored in RTL; up when vertical). */
  private coordinate(event: PointerEvent): number {
    if (this.vertical()) return -event.clientY;
    return this.dir.value === 'rtl' ? -event.clientX : event.clientX;
  }

  protected onInput(): void {
    const v = Number(this.el.value);
    this.current.set(v);
    if (this.value() !== null || !this.ngControl) this.value.set(v);
  }
}

interface PlacedMark {
  label: string | null;
  /** 0–1 along the slider's travel. */
  at: number;
}

/**
 * A scale with GTK's marks and value label, around an
 * `input[type=range][cpui-scale]`.
 *
 * ```html
 * <label for="vol">Volume</label>
 * <cpui-scale-wrapper drawValue [digits]="0" [marks]="[{ value: 0, label: 'Off' }, { value: 50 }, { value: 100, label: 'Max' }]">
 *   <input type="range" cpui-scale id="vol" [(value)]="volume" />
 * </cpui-scale-wrapper>
 * ```
 *
 * The value label and marks are visual only (`aria-hidden`); the input carries
 * the value. Numbers use the app's `LOCALE_ID` and `digits` (GtkScale:digits).
 */
@Component({
  selector: 'cpui-scale-wrapper',
  exportAs: 'cpuiScaleWrapper',
  template: `
    @if (drawValue() && (valuePosition() === 'top' || valuePosition() === 'start')) {
      <span class="cpui-scale-value" [class]="valuePosition()" aria-hidden="true">{{ valueText() }}</span>
    }
    <span class="cpui-scale-body">
      @if (before().length) {
        <span class="cpui-scale-marks before" aria-hidden="true">
          @for (mark of before(); track $index) {
            <span class="cpui-scale-mark" [class.at-start]="mark.at === 0" [class.at-end]="mark.at === 1"
                  [style.--cpui-scale-mark-at]="mark.at">
              @if (mark.label) {
                <span class="cpui-scale-mark-label">{{ mark.label }}</span>
              }
              <span class="cpui-scale-mark-indicator"></span>
            </span>
          }
        </span>
      }
      <ng-content />
      @if (after().length) {
        <span class="cpui-scale-marks after" aria-hidden="true">
          @for (mark of after(); track $index) {
            <span class="cpui-scale-mark" [class.at-start]="mark.at === 0" [class.at-end]="mark.at === 1"
                  [style.--cpui-scale-mark-at]="mark.at">
              <span class="cpui-scale-mark-indicator"></span>
              @if (mark.label) {
                <span class="cpui-scale-mark-label">{{ mark.label }}</span>
              }
            </span>
          }
        </span>
      }
    </span>
    @if (drawValue() && (valuePosition() === 'bottom' || valuePosition() === 'end')) {
      <span class="cpui-scale-value" [class]="valuePosition()" aria-hidden="true">{{ valueText() }}</span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-scale-wrapper',
    '[class.vertical]': 'scale()?.orientation() === "vertical"',
    '[class.marks-before]': 'before().length > 0',
    '[class.marks-after]': 'after().length > 0',
    '[class.value-inline]': 'drawValue() && (valuePosition() === "start" || valuePosition() === "end")',
  },
})
export class CpuiScaleWrapper {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiScaleStyles);
  private readonly locale = inject(LOCALE_ID);
  protected readonly scale = contentChild(CpuiScale);

  readonly marks = input<readonly ScaleMark[]>([]);
  /** Show the value next to the slider (GtkScale:draw-value). */
  readonly drawValue = input(false, { transform: booleanAttribute });
  /** Where the value is shown (GtkScale:value-pos). */
  readonly valuePosition = input<'top' | 'bottom' | 'start' | 'end'>('top');
  /** Decimals of the value label (GtkScale:digits). */
  readonly digits = input(1, { transform: numberAttribute });

  private readonly format = computed(
    () => new Intl.NumberFormat(this.locale, { minimumFractionDigits: this.digits(), maximumFractionDigits: this.digits() }),
  );
  protected readonly valueText = computed(() => {
    const s = this.scale();
    return s ? this.format().format(s.current()) : '';
  });

  private place(position: 'before' | 'after'): PlacedMark[] {
    const s = this.scale();
    if (!s) return [];
    const min = s.min(), max = s.max();
    return this.marks()
      .filter((m) => (m.position ?? 'after') === position && m.value >= min && m.value <= max)
      .map((m) => ({ label: m.label ?? null, at: max > min ? (m.value - min) / (max - min) : 0 }));
  }

  protected readonly before = computed(() => this.place('before'));
  protected readonly after = computed(() => this.place('after'));
}
