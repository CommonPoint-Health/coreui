// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface SwitchHarnessFilters extends BaseHarnessFilters {
  /** Accessible name from `aria-label`. */
  label?: string | RegExp;
  active?: boolean;
  disabled?: boolean;
}

/** Harness for `button[cpui-switch]`. */
export class CpuiSwitchHarness extends ComponentHarness {
  static hostSelector = '.cpui-switch';

  static with(options: SwitchHarnessFilters = {}): HarnessPredicate<CpuiSwitchHarness> {
    return new HarnessPredicate(CpuiSwitchHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getAriaLabel(), label))
      .addOption('active', options.active, async (h, active) => (await h.isActive()) === active)
      .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
  }

  /** Whether the switch is on (`aria-checked`). */
  async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  /**
   * The state shown by the trough colour (GtkSwitch:state). Equals
   * `isActive()` except during a delayed state change.
   */
  async getState(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-cpui-state')) === 'on';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }

  /** Whether `aria-invalid="true"` is set. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async getAriaLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** Toggles the switch with a click. */
  async toggle(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
