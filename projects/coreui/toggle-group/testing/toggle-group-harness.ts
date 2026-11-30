// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ToggleHarnessFilters extends BaseHarnessFilters {
  /** Text content, or the `aria-label` of an icon toggle. */
  label?: string | RegExp;
  checked?: boolean;
  disabled?: boolean;
}

export interface ToggleGroupHarnessFilters extends BaseHarnessFilters {
  /** `aria-label` of the group. */
  label?: string | RegExp;
}

/** Harness for `button[cpui-toggle]`. */
export class CpuiToggleHarness extends ComponentHarness {
  static hostSelector = '.cpui-toggle';

  static with(options: ToggleHarnessFilters = {}): HarnessPredicate<CpuiToggleHarness> {
    return new HarnessPredicate(CpuiToggleHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label))
      .addOption('checked', options.checked, async (h, checked) => (await h.isChecked()) === checked)
      .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
  }

  /** `aria-label` if set, else the text. */
  async getLabel(): Promise<string> {
    const host = await this.host();
    return (await host.getAttribute('aria-label')) ?? (await host.text());
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  /** Whether the toggle is the group's tab stop (`tabindex="0"`). */
  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Presses an arrow key on the toggle. */
  async press(key: 'left' | 'right' | 'up' | 'down'): Promise<void> {
    const keys = { left: TestKey.LEFT_ARROW, right: TestKey.RIGHT_ARROW, up: TestKey.UP_ARROW, down: TestKey.DOWN_ARROW };
    return (await this.host()).sendKeys(keys[key]);
  }
}

/** Harness for `cpui-toggle-group`. */
export class CpuiToggleGroupHarness extends ComponentHarness {
  static hostSelector = '.cpui-toggle-group';

  static with(options: ToggleGroupHarnessFilters = {}): HarnessPredicate<CpuiToggleGroupHarness> {
    return new HarnessPredicate(CpuiToggleGroupHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  async getToggles(filters: ToggleHarnessFilters = {}): Promise<CpuiToggleHarness[]> {
    return this.locatorForAll(CpuiToggleHarness.with(filters))();
  }

  /** Label of the active toggle, or null. */
  async getActiveLabel(): Promise<string | null> {
    const [active] = await this.getToggles({ checked: true });
    return active ? active.getLabel() : null;
  }

  /** Clicks the toggle with this label. */
  async select(label: string | RegExp): Promise<void> {
    const toggle = await this.locatorFor(CpuiToggleHarness.with({ label }))();
    return toggle.click();
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }
}
