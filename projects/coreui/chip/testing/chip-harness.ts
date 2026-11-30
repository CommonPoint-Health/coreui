// SPDX-License-Identifier: LGPL-3.0-or-later
import { __readStatus, type StatusVariant } from 'commonpoint-health-coreui';
import { CpuiIconHarness } from 'commonpoint-health-coreui/icon/testing';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ChipHarnessFilters extends BaseHarnessFilters {
  /** The chip's label. */
  label?: string | RegExp;
  selected?: boolean;
}

export interface ChipSetHarnessFilters extends BaseHarnessFilters {
  /** `aria-label` of the set. */
  label?: string | RegExp;
}

const KEYS = {
  left: TestKey.LEFT_ARROW,
  right: TestKey.RIGHT_ARROW,
  up: TestKey.UP_ARROW,
  down: TestKey.DOWN_ARROW,
  home: TestKey.HOME,
  end: TestKey.END,
  delete: TestKey.DELETE,
  backspace: TestKey.BACKSPACE,
  enter: TestKey.ENTER,
};
type Key = keyof typeof KEYS;

/** Harness for `cpui-chip` and `button[cpui-chip]`. */
export class CpuiChipHarness extends ComponentHarness {
  static hostSelector = '.cpui-chip';

  private readonly labelEl = this.locatorFor(':scope > .label');
  private readonly removeButton = this.locatorForOptional(':scope > .remove');

  static with(options: ChipHarnessFilters = {}): HarnessPredicate<CpuiChipHarness> {
    return new HarnessPredicate(CpuiChipHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }

  async getLabel(): Promise<string> {
    return (await (await this.labelEl()).text()).trim();
  }

  /** Whether a toggle chip is on (`aria-pressed` or `aria-checked`). */
  async isSelected(): Promise<boolean> {
    const host = await this.host();
    const state = (await host.getAttribute('aria-pressed')) ?? (await host.getAttribute('aria-checked'));
    return state === 'true';
  }

  /** The leading icon's name (the check mark on a selected toggle chip), or null. */
  async getIconName(): Promise<string | null> {
    const icon = await this.locatorForOptional(CpuiIconHarness.with({ selector: '.chip-icon' }))();
    return icon ? icon.getName() : null;
  }

  async isRemovable(): Promise<boolean> {
    return (await this.removeButton()) !== null;
  }

  async isInvalid(): Promise<boolean> {
    return (await this.host()).hasClass('error');
  }

  /** The status colour shown (`error` also while invalid), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    return __readStatus(await this.host());
  }

  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    return (await host.hasClass('disabled'));
  }

  /** The element keyboard focus lands on: the toggle or the remove button. */
  private async target() {
    return (await this.removeButton()) ?? (await this.host());
  }

  /** Whether the chip's focus target is its set's tab stop. */
  async isTabStop(): Promise<boolean> {
    return (await (await this.target()).getAttribute('tabindex')) === '0';
  }

  async isFocused(): Promise<boolean> {
    return (await this.target()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.target()).focus();
  }

  /** Clicks a toggle chip. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Clicks the remove button. */
  async remove(): Promise<void> {
    const button = await this.removeButton();
    if (!button) throw new Error('The chip is not removable.');
    return button.click();
  }

  /** The remove button's accessible name, built from its labelled-by ids. */
  async getRemoveLabel(): Promise<string | null> {
    const button = await this.removeButton();
    if (!button) return null;
    const ids = (await button.getAttribute('aria-labelledby'))?.split(' ') ?? [];
    const names = await Promise.all(
      ids.map(async (id) => (await (await this.documentRootLocatorFactory().locatorFor(`[id="${id}"]`)()).text()).trim()),
    );
    return names.join(' ');
  }

  /** Presses a key on the chip's focus target. */
  async press(key: Key): Promise<void> {
    return (await this.target()).sendKeys(KEYS[key]);
  }
}

/** Harness for `cpui-chip-set`. */
export class CpuiChipSetHarness extends ComponentHarness {
  static hostSelector = '.cpui-chip-set';

  static with(options: ChipSetHarnessFilters = {}): HarnessPredicate<CpuiChipSetHarness> {
    return new HarnessPredicate(CpuiChipSetHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  async getChips(filters: ChipHarnessFilters = {}): Promise<CpuiChipHarness[]> {
    return this.locatorForAll(CpuiChipHarness.with(filters))();
  }

  /** Labels of the selected chips. */
  async getSelectedLabels(): Promise<string[]> {
    const chips = await this.getChips({ selected: true });
    return Promise.all(chips.map((chip) => chip.getLabel()));
  }

  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }
}

/** Harness for `cpui-tag-entry`. */
export class CpuiTagEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-tag-entry';

  private readonly input = this.locatorFor('input.text');
  private readonly message = this.locatorForOptional('.message.error');

  async getChips(filters: ChipHarnessFilters = {}): Promise<CpuiChipHarness[]> {
    return this.locatorForAll(CpuiChipHarness.with(filters))();
  }

  /** The tags shown as chips. */
  async getTags(): Promise<string[]> {
    const chips = await this.getChips();
    return Promise.all(chips.map((chip) => chip.getLabel()));
  }

  async getInputValue(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /** Types into the field (without pressing Enter). */
  async type(text: string): Promise<void> {
    const input = await this.input();
    await input.focus();
    return input.sendKeys(text);
  }

  /** Types a tag and presses Enter. */
  async addTag(text: string): Promise<void> {
    await this.type(text);
    return (await this.input()).sendKeys(TestKey.ENTER);
  }

  /** Presses a key in the text field. */
  async pressInInput(key: Key): Promise<void> {
    return (await this.input()).sendKeys(KEYS[key]);
  }

  async isInputFocused(): Promise<boolean> {
    return (await this.input()).isFocused();
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  /** The error message below the entry, or null. */
  async getError(): Promise<string | null> {
    const message = await this.message();
    return message ? (await message.text()).trim() : null;
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean>('disabled')) === true;
  }

  async isReadonly(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean>('readOnly')) === true;
  }
}
