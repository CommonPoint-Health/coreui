// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ScaleHarnessFilters extends BaseHarnessFilters {
  /** `aria-label` of the input. */
  label?: string | RegExp;
}

/** Harness for `input[type=range][cpui-scale]`, with the marks and value of an enclosing `cpui-scale-wrapper`. */
export class CpuiScaleHarness extends ComponentHarness {
  static hostSelector = '.cpui-scale';

  static with(options: ScaleHarnessFilters = {}): HarnessPredicate<CpuiScaleHarness> {
    return new HarnessPredicate(CpuiScaleHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  async getValue(): Promise<number> {
    return Number(await (await this.host()).getProperty<string>('value'));
  }

  /** Sets the value as a drag would (fires input and change). */
  async setValue(value: number): Promise<void> {
    const host = await this.host();
    await host.setInputValue(String(value));
    await host.dispatchEvent('input');
    await host.dispatchEvent('change');
  }

  async getMin(): Promise<number> {
    return Number(await (await this.host()).getAttribute('min'));
  }

  async getMax(): Promise<number> {
    return Number(await (await this.host()).getAttribute('max'));
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('disabled');
  }

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  /** Highlighted share of the trough, 0–1. */
  async getFill(): Promise<number> {
    return Number(await (await this.host()).getCssValue('--cpui-scale-fill'));
  }

  /** The drawn fill level's share of the trough, 0–1 (0 when none is shown). */
  async getFillLevel(): Promise<number> {
    return Number(await (await this.host()).getCssValue('--cpui-scale-level'));
  }

  /** Presses an arrow key on the slider. */
  async press(key: 'left' | 'right' | 'up' | 'down'): Promise<void> {
    const keys = { left: TestKey.LEFT_ARROW, right: TestKey.RIGHT_ARROW, up: TestKey.UP_ARROW, down: TestKey.DOWN_ARROW };
    return (await this.host()).sendKeys(keys[key]);
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }
}

/** Harness for `cpui-scale-wrapper` (marks and value label around a scale). */
export class CpuiScaleWrapperHarness extends ComponentHarness {
  static hostSelector = '.cpui-scale-wrapper';

  private readonly markLabels = this.locatorForAll('.cpui-scale-mark-label');
  private readonly marks = this.locatorForAll('.cpui-scale-mark');
  private readonly value = this.locatorForOptional('.cpui-scale-value');

  async getScale(): Promise<CpuiScaleHarness> {
    return this.locatorFor(CpuiScaleHarness)();
  }

  /** Labels of the marks, in order (before, then after). */
  async getMarkLabels(): Promise<string[]> {
    return Promise.all((await this.markLabels()).map((l) => l.text()));
  }

  /** Number of marks drawn. */
  async getMarkCount(): Promise<number> {
    return (await this.marks()).length;
  }

  /** The value label, or null when `drawValue` is off. */
  async getValueText(): Promise<string | null> {
    return (await this.value())?.text() ?? null;
  }
}
