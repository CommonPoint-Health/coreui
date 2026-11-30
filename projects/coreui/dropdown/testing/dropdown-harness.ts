// SPDX-License-Identifier: LGPL-3.0-or-later
import { __readStatus, type StatusVariant } from 'commonpoint-health-coreui';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiOptionHarness, OptionHarnessFilters } from './option-harness';

export interface DropdownHarnessFilters extends BaseHarnessFilters {}

/**
 * Harness for a dropdown (`cpui-dropdown`), also in `autocomplete` mode, where
 * the combobox is a text field. The open list lives in the CDK overlay container.
 */
export class CpuiDropdownHarness extends ComponentHarness {
  static hostSelector = '.cpui-dropdown';

  /** The combobox: the button, or the text field in autocomplete mode. */
  private readonly button = this.locatorFor('button.combo, .combo-entry > input');
  private readonly field = this.locatorForOptional('.combo-entry > input');

  static with(options: DropdownHarnessFilters = {}): HarnessPredicate<CpuiDropdownHarness> {
    return new HarnessPredicate(CpuiDropdownHarness, options);
  }

  /** The text on the button: the selected option's label, or the placeholder. */
  async getValueText(): Promise<string> {
    const field = await this.field();
    if (field) return field.getProperty<string>('value');
    return (await (await this.locatorFor('button.combo > .label')()).text()).trim();
  }

  /** Autocomplete: replaces the text in the field, as typing does. */
  async type(text: string): Promise<void> {
    const field = await this.field();
    if (!field) throw new Error('The dropdown is not in autocomplete mode.');
    await field.clear();
    if (text) await field.sendKeys(text);
  }

  /** Autocomplete: moves focus out of the field (which commits its text). */
  async blur(): Promise<void> {
    return (await this.button()).blur();
  }

  /** The "Searching…" or "No results" row of the open list, or null. */
  async getStatusText(): Promise<string | null> {
    if (!(await this.isOpen())) return null;
    // Only one list is open at a time.
    const status = await this.documentRootLocatorFactory().locatorForOptional(
      '.cpui-popover .cpui-dropdown-popup > .dropdown-status',
    )();
    return status ? (await status.text()).trim() : null;
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.button()).getProperty<boolean>('disabled')) ?? false;
  }

  /** Whether the value cannot be changed (`aria-readonly` on the button, `readonly` on the autocomplete field). */
  async isReadonly(): Promise<boolean> {
    const trigger = await this.button();
    return (await trigger.getAttribute('aria-readonly')) === 'true' || (await trigger.getProperty<boolean>('readOnly')) === true;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-invalid')) === 'true';
  }

  /** Opens the list with a click, or Down in autocomplete mode (does nothing if open). */
  async open(): Promise<void> {
    if (await this.isOpen()) return;
    const field = await this.field();
    if (field) return field.sendKeys(TestKey.DOWN_ARROW);
    await (await this.button()).click();
  }

  /** Closes the list with Escape (does nothing if closed). */
  async close(): Promise<void> {
    if (await this.isOpen()) await this.pressKey(TestKey.ESCAPE);
  }

  /** Sends keys to the focused part: the search entry if it has focus, else the button. */
  async pressKey(key: TestKey | string): Promise<void> {
    const search = await this.searchInput();
    if (search && (await search.isFocused())) return search.sendKeys(key);
    return (await this.button()).sendKeys(key);
  }

  /** Types into the search entry (the list must be open with `searchEnabled`). */
  async search(text: string): Promise<void> {
    const search = await this.searchInput();
    if (!search) throw new Error('The dropdown has no open search entry.');
    await search.clear();
    await search.sendKeys(text);
  }

  /** The options of the open list. */
  async getOptions(filters: OptionHarnessFilters = {}): Promise<CpuiOptionHarness[]> {
    const listId = await (await this.button()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForAll(
      CpuiOptionHarness.with({ ...filters, ancestor: `.cpui-popover #${listId}` }),
    )();
  }

  /** Titles of the open list's shown sections (`cpui-option-section`), in order. */
  async getSectionTitles(): Promise<string[]> {
    const listId = await (await this.button()).getAttribute('aria-controls');
    const headers = await this.documentRootLocatorFactory().locatorForAll(
      `.cpui-popover #${listId} .cpui-option-section:not([hidden]) > .header`,
    )();
    return Promise.all(headers.map((h) => h.text()));
  }

  /** Opens the list and chooses the first option matching `filters`. */
  async selectOption(filters: OptionHarnessFilters): Promise<void> {
    await this.open();
    const [option] = await this.getOptions(filters);
    if (!option) throw new Error(`No option matches ${JSON.stringify(filters)}.`);
    await option.click();
  }

  /** The id of the active option (aria-activedescendant on the focused combobox). */
  async getActiveDescendant(): Promise<string | null> {
    const search = await this.searchInput();
    return ((search ?? (await this.button())).getAttribute('aria-activedescendant'));
  }

  async focus(): Promise<void> {
    return (await this.button()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.button()).isFocused();
  }

  private async searchInput() {
    const listId = await (await this.button()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForOptional(
      `.cpui-popover .dropdown-searchbar input[aria-controls="${listId}"]`,
    )();
  }

  /** The status colour shown (decision 0068; `error` also while invalid), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    return __readStatus(await this.locatorFor('button.combo, .combo-entry')());
  }
}
