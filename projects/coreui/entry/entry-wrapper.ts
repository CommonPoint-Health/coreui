// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkentry.c (icons, progress) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  computed,
  contentChild,
  input,
} from '@angular/core';
import { CpuiEntry } from './entry';
import { __CpuiEntryWrapperStyles } from './entry-wrapper-styles';
import { __loadStyles, __optionalNumber } from 'commonpoint-health-coreui';

/**
 * A small icon button inside an entry (GTK entry icons): `<button cpuiEntryIcon>`
 * with an `<cpui-icon>` and an `aria-label`. 24px target.
 */
@Directive({
  selector: 'button[cpuiEntryIcon]',
  host: { class: 'cpui-entry-icon', type: 'button' },
})
export class CpuiEntryIcon {}

/**
 * Shared by the entry wrappers: the box is drawn by the wrapper, the
 * projected `input[cpui-entry]` is its text. Internal.
 */
@Directive({
  host: {
    class: 'cpui-entry-wrapper',
    '[class]': 'entry()?.statusClass() ?? ""',
    '(click)': 'focusInput($event)',
  },
})
export abstract class CpuiEntryWrapperBase {
  /** @internal */
  readonly entry = contentChild(CpuiEntry);

  /** A click on the box outside the text (padding, icons) focuses the text, as in GTK. */
  protected focusInput(event: MouseEvent): void {
    const target = event.target as Element;
    if (target.closest('button, a, input')) return;
    this.entry()?.el.focus();
  }
}

/**
 * An entry with icons, buttons or a progress bar around a projected
 * `input[cpui-entry]` (GtkEntry's icons and progress).
 *
 * ```html
 * <cpui-entry-wrapper [progress]="upload">
 *   <cpui-icon cpuiEntryStart name="system-search-symbolic" />
 *   <input cpui-entry aria-label="Find patient" />
 *   <button cpuiEntryIcon cpuiEntryEnd aria-label="Scan"><cpui-icon name="camera-photo-symbolic" /></button>
 * </cpui-entry-wrapper>
 * ```
 *
 * `progress` (0–1) draws GTK's thin progress bar along the bottom edge;
 * null hides it.
 */
@Component({
  selector: 'cpui-entry-wrapper',
  exportAs: 'cpuiEntryWrapper',
  template: `
    <ng-content select="[cpuiEntryStart]" />
    <ng-content />
    <ng-content select="[cpuiEntryEnd]" />
    @if (percent() !== null) {
      <span
        class="cpui-entry-progress"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="percent()"
        [attr.aria-label]="progressLabel()"
        ><span class="cpui-entry-progress-bar" [style.inline-size.%]="percent()"></span
      ></span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CpuiEntryWrapper extends CpuiEntryWrapperBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryWrapperStyles);
  /** Progress fraction, 0–1 (GtkEntry:progress-fraction); null hides the bar. */
  readonly progress = input<number | null, unknown>(null, {
    transform: __optionalNumber,
  });
  /** Accessible name of the progress bar. */
  readonly progressLabel = input($localize`:@@cpui.entry.progress:Progress`);

  protected readonly percent = computed(() => {
    const p = this.progress();
    return p === null || Number.isNaN(p) ? null : Math.round(Math.min(1, Math.max(0, p)) * 100);
  });
}
