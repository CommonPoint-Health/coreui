// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklevelbar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input, numberAttribute } from '@angular/core';
import { type StatusVariant } from 'commonpoint-health-coreui';

/** Named offsets: a block takes the name of the first offset at or above the value (GtkLevelBar offsets). */
export type LevelBarOffsets = Readonly<Record<string, number>>;

/** GTK's default offsets (GTK_LEVEL_BAR_OFFSET_LOW / _HIGH / _FULL), for the default 0–1 range. */
export const LEVEL_BAR_OFFSETS: LevelBarOffsets = { low: 0.25, high: 0.75, full: 1 };

interface Block {
  filled: boolean;
  /** Offset name of a filled block (`low`, `high`, `full` or an app's own). */
  level: string | null;
}

/**
 * A level indicator (GtkLevelBar) with `role="meter"` (APG Meter), e.g. for
 * a password strength, a battery or a pain score.
 *
 * ```html
 * <cpui-level-bar aria-label="Strength" [value]="0.6" />
 * <cpui-level-bar aria-label="Pain" mode="discrete" [min]="0" [max]="10" [value]="7"
 *                [offsets]="{ low: 3, high: 7, full: 10 }" />
 * ```
 *
 * The filled part takes the class of its offset: libadwaita colours `low`
 * with the warning colour, `high` (and any other) with the accent colour and
 * `full` with the success colour. Apps style their own offset names with
 * `.cpui-level-bar-block.<name>`. A `variant` (decision 0068) colours the
 * whole fill with one status colour instead. Give it a label.
 */
@Component({
  selector: 'cpui-level-bar',
  exportAs: 'cpuiLevelBar',
  template: `
    <span class="cpui-level-bar-trough" [style.--cpui-level-fill]="fill()">
      @if (mode() === 'continuous') {
        <span class="cpui-level-bar-block empty"></span>
        @if (fill() > 0) {
          <span class="cpui-level-bar-block filled" [class]="[level() ?? '', variant() ?? '']"></span>
        }
      } @else {
        @for (block of blocks(); track $index) {
          <span class="cpui-level-bar-block" [class.filled]="block.filled" [class.empty]="!block.filled" [class]="[block.level ?? '', block.filled ? (variant() ?? '') : '']"></span>
        }
      }
    </span>
  `,
  styleUrl: './level-bar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-level-bar',
    role: 'meter',
    '[class.horizontal]': '!vertical()',
    '[class.vertical]': 'vertical()',
    '[attr.data-cpui-variant]': 'variant()',
    '[class.discrete]': 'mode() === "discrete"',
    '[class.continuous]': 'mode() === "continuous"',
    '[class.inverted]': 'inverted()',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
  },
})
export class CpuiLevelBar {
  readonly value = input(0, { transform: numberAttribute });
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(1, { transform: numberAttribute });
  /** `continuous`, or `discrete`: one block per whole unit between min and max (GtkLevelBarMode). */
  readonly mode = input<'continuous' | 'discrete'>('continuous');
  /** Fill from the other end (GtkLevelBar:inverted). */
  readonly inverted = input(false, { transform: booleanAttribute });
  /** GtkOrientable: a `vertical` bar fills from the top (from the bottom with `inverted`). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  /**
   * A status colour for the fill (decision 0068), e.g. `critical` for a
   * value in the critical range. Say what it means in the label or nearby
   * text; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /** Offsets that name the fill level (GtkLevelBar offsets); defaults to GTK's. */
  readonly offsets = input<LevelBarOffsets>(LEVEL_BAR_OFFSETS);

  protected readonly clamped = computed(() => Math.min(this.max(), Math.max(this.min(), this.value())));
  protected readonly fill = computed(() => {
    const range = this.max() - this.min();
    return range > 0 ? (this.clamped() - this.min()) / range : 0;
  });

  /** gtk_level_bar_update_level_style_classes: the first offset at or above the value. */
  protected readonly level = computed(() => {
    const v = this.clamped();
    const sorted = Object.entries(this.offsets()).sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < sorted.length; i++) {
      const [name, at] = sorted[i]!;
      if (v <= at && (i === 0 || sorted[i - 1]![1] < v)) return name;
    }
    return null;
  });

  protected readonly blocks = computed<Block[]>(() => {
    const count = Math.max(0, Math.round(this.max()) - Math.round(this.min()));
    const filled = Math.min(count, Math.round(this.clamped()) - Math.round(this.min()));
    const level = this.level();
    return Array.from({ length: count }, (_, i) => ({ filled: i < filled, level: i < filled ? level : null }));
  });
}
