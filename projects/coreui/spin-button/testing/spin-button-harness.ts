// SPDX-License-Identifier: LGPL-3.0-or-later
import { __readStatus, type StatusVariant } from 'commonpoint-health-coreui';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface SpinButtonHarnessFilters extends BaseHarnessFilters {
  /** `aria-label` of the text field. */
  label?: string | RegExp;
}

type Key = 'up' | 'down' | 'pageUp' | 'pageDown' | 'ctrlHome' | 'ctrlEnd' | 'enter';

/** Harness for `cpui-spin-button`. */
export class CpuiSpinButtonHarness extends ComponentHarness {
  static hostSelector = '.cpui-spin-button';

  private readonly text = this.locatorFor('.cpui-spin-button-text');
  private readonly upButton = this.locatorFor('.cpui-spin-button-button.up');
  private readonly downButton = this.locatorFor('.cpui-spin-button-button.down');

  static with(options: SpinButtonHarnessFilters = {}): HarnessPredicate<CpuiSpinButtonHarness> {
    return new HarnessPredicate(CpuiSpinButtonHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.text()).getAttribute('aria-label'), label),
    );
  }

  /** The value (`aria-valuenow`), or null when empty. */
  async getValue(): Promise<number | null> {
    const now = await (await this.text()).getAttribute('aria-valuenow');
    return now === null ? null : Number(now);
  }

  /** The text shown in the field. */
  async getText(): Promise<string> {
    return (await this.text()).getProperty<string>('value');
  }

  /** The text read out for the value (`aria-valuetext`): the formatted value, or null when empty. */
  async getValueText(): Promise<string | null> {
    return (await this.text()).getAttribute('aria-valuetext');
  }

  /** Types `text` into the field and applies it (Enter). */
  async setText(text: string): Promise<void> {
    const el = await this.text();
    await el.clear();
    if (text) await el.sendKeys(text);
    await el.sendKeys(TestKey.ENTER);
  }

  /** Presses a key in the text field. */
  async press(key: Key): Promise<void> {
    const el = await this.text();
    switch (key) {
      case 'up': return el.sendKeys(TestKey.UP_ARROW);
      case 'down': return el.sendKeys(TestKey.DOWN_ARROW);
      case 'pageUp': return el.sendKeys(TestKey.PAGE_UP);
      case 'pageDown': return el.sendKeys(TestKey.PAGE_DOWN);
      case 'ctrlHome': return el.sendKeys({ control: true }, TestKey.HOME);
      case 'ctrlEnd': return el.sendKeys({ control: true }, TestKey.END);
      case 'enter': return el.sendKeys(TestKey.ENTER);
    }
  }

  /** Clicks the increase button once. */
  async increase(): Promise<void> {
    return (await this.upButton()).click();
  }

  /** Clicks the decrease button once. */
  async decrease(): Promise<void> {
    return (await this.downButton()).click();
  }

  async canIncrease(): Promise<boolean> {
    return !(await (await this.upButton()).getProperty<boolean>('disabled'));
  }

  async canDecrease(): Promise<boolean> {
    return !(await (await this.downButton()).getProperty<boolean>('disabled'));
  }

  async isDisabled(): Promise<boolean> {
    return (await this.text()).getProperty<boolean>('disabled');
  }

  async isReadonly(): Promise<boolean> {
    return (await this.text()).getProperty<boolean>('readOnly');
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.text()).getAttribute('aria-invalid')) === 'true';
  }

  async focus(): Promise<void> {
    return (await this.text()).focus();
  }

  async blur(): Promise<void> {
    return (await this.text()).blur();
  }

  /** The status colour shown (decision 0068; `error` also while invalid), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    return __readStatus(await this.host());
  }
}
