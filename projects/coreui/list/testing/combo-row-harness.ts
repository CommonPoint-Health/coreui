// SPDX-License-Identifier: LGPL-3.0-or-later
import { HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiOptionHarness, type OptionHarnessFilters } from 'commonpoint-health-coreui/dropdown/testing';
import { CpuiActionRowHarness, ActionRowHarnessFilters } from './action-row-harness';

/** Harness for `cpui-combo-row`. The open list lives in the CDK overlay container. */
export class CpuiComboRowHarness extends CpuiActionRowHarness {
  static override hostSelector = '.cpui-combo-row';

  private readonly trigger = this.locatorFor('.cpui-row-activator');
  private readonly current = this.locatorForOptional('.suffixes > .current');

  static override with(options: ActionRowHarnessFilters = {}): HarnessPredicate<CpuiComboRowHarness> {
    return new HarnessPredicate(CpuiComboRowHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The selected option's text at the end of the row ('' with `useSubtitle` or no selection). */
  async getValueText(): Promise<string> {
    return (await (await this.current())?.text())?.trim() ?? '';
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-expanded')) === 'true';
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-invalid')) === 'true';
  }

  /** Whether the value cannot be changed (`aria-readonly`): the list stays closed. */
  async isReadonly(): Promise<boolean> {
    return (await (await this.trigger()).getAttribute('aria-readonly')) === 'true';
  }

  /** Opens the list with a click on the row (does nothing if open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.trigger()).click();
  }

  /** Sends keys to the row's combobox (or the search entry while it has focus). */
  async pressKey(key: TestKey | string, modifiers: { alt?: boolean } = {}): Promise<void> {
    const search = await this.searchInput();
    if (search && (await search.isFocused())) return search.sendKeys(key);
    return (await this.trigger()).sendKeys(modifiers, key);
  }

  override async focus(): Promise<void> {
    return (await this.trigger()).focus();
  }

  override async isFocused(): Promise<boolean> {
    return (await this.trigger()).isFocused();
  }

  /** The options of the open list. */
  /** Titles of the open list's shown sections (`cpui-option-section`), in order. */
  async getSectionTitles(): Promise<string[]> {
    const listId = await (await this.trigger()).getAttribute('aria-controls');
    const headers = await this.documentRootLocatorFactory().locatorForAll(
      `.cpui-popover #${listId} .cpui-option-section:not([hidden]) > .header`,
    )();
    return Promise.all(headers.map((h) => h.text()));
  }

  async getOptions(filters: OptionHarnessFilters = {}): Promise<CpuiOptionHarness[]> {
    const listId = await (await this.trigger()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForAll(
      CpuiOptionHarness.with({ ...filters, ancestor: `.cpui-popover #${listId}` }),
    )();
  }

  /** Opens the list and chooses the first option matching `filters`. */
  async selectOption(filters: OptionHarnessFilters): Promise<void> {
    await this.open();
    const [option] = await this.getOptions(filters);
    if (!option) throw new Error(`No option matches ${JSON.stringify(filters)}.`);
    await option.click();
  }

  async getActiveDescendant(): Promise<string | null> {
    return (await this.trigger()).getAttribute('aria-activedescendant');
  }

  private async searchInput() {
    const listId = await (await this.trigger()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForOptional(`.cpui-popover input[aria-controls="${listId}"]`)();
  }
}
