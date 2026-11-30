// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiChipHarness } from 'commonpoint-health-coreui/chip/testing';
import { CpuiOptionHarness, OptionHarnessFilters } from './option-harness';

export interface MultiComboHarnessFilters extends BaseHarnessFilters {}

/** Harness for `cpui-multi-combo`. The open list lives in the CDK overlay container. */
export class CpuiMultiComboHarness extends ComponentHarness {
  static hostSelector = '.cpui-multi-combo';

  private readonly input = this.locatorFor('.multi-combo-field > input');
  private readonly more = this.locatorFor('.multi-combo-field > .more');

  static with(options: MultiComboHarnessFilters = {}): HarnessPredicate<CpuiMultiComboHarness> {
    return new HarnessPredicate(CpuiMultiComboHarness, options);
  }

  /** The chips of the chosen values. */
  async getChips(): Promise<CpuiChipHarness[]> {
    return this.locatorForAll(CpuiChipHarness.with({ selector: 'cpui-chip' }))();
  }

  /** Labels of the chosen values, in order. */
  async getChipLabels(): Promise<string[]> {
    const chips = await this.getChips();
    return Promise.all(chips.map((chip) => chip.getLabel()));
  }

  /** The "+n" chip's text while chips are folded, else null. */
  async getMoreText(): Promise<string | null> {
    const more = await this.more();
    return (await more.getProperty<boolean>('hidden')) ? null : (await more.text()).trim();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-expanded')) === 'true';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean>('disabled')) === true;
  }

  async isReadonly(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean>('readOnly')) === true;
  }

  async getText(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /** Replaces the text in the field, as typing does. */
  async type(text: string): Promise<void> {
    const input = await this.input();
    await input.clear();
    if (text) await input.sendKeys(text);
  }

  /** Sends keys to the text field. */
  async pressKey(key: TestKey | string): Promise<void> {
    return (await this.input()).sendKeys(key);
  }

  async focus(): Promise<void> {
    return (await this.input()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.input()).isFocused();
  }

  async blur(): Promise<void> {
    return (await this.input()).blur();
  }

  /** The listbox's `aria-multiselectable`. */
  async isMultiselectable(): Promise<boolean> {
    const id = await (await this.input()).getAttribute('aria-controls');
    const list = await this.documentRootLocatorFactory().locatorFor(`[id="${id}"]`)();
    return (await list.getAttribute('aria-multiselectable')) === 'true';
  }

  /** The options of the open list. */
  async getOptions(filters: OptionHarnessFilters = {}): Promise<CpuiOptionHarness[]> {
    const listId = await (await this.input()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForAll(
      CpuiOptionHarness.with({ ...filters, ancestor: `.cpui-popover #${listId}` }),
    )();
  }

  /** The id of the active option. */
  async getActiveDescendant(): Promise<string | null> {
    return (await this.input()).getAttribute('aria-activedescendant');
  }
}
