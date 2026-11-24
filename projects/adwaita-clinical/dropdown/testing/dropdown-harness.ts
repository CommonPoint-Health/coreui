// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { AdwOptionHarness, OptionHarnessFilters } from './option-harness';

export interface DropdownHarnessFilters extends BaseHarnessFilters {}

/** Harness for a dropdown (`adw-dropdown`). The open list lives in the CDK overlay container. */
export class AdwDropdownHarness extends ComponentHarness {
  static hostSelector = '.adw-dropdown';

  private readonly button = this.locatorFor('button.combo');

  static with(options: DropdownHarnessFilters = {}): HarnessPredicate<AdwDropdownHarness> {
    return new HarnessPredicate(AdwDropdownHarness, options);
  }

  /** The text on the button: the selected option's label, or the placeholder. */
  async getValueText(): Promise<string> {
    return (await (await this.locatorFor('button.combo > .label')()).text()).trim();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.button()).getProperty<boolean>('disabled')) ?? false;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-invalid')) === 'true';
  }

  /** Opens the list with a click (does nothing if open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.button()).click();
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

  /** Types into the search entry (the list must be open with `enableSearch`). */
  async search(text: string): Promise<void> {
    const search = await this.searchInput();
    if (!search) throw new Error('The dropdown has no open search entry.');
    await search.clear();
    await search.sendKeys(text);
  }

  /** The options of the open list. */
  async getOptions(filters: OptionHarnessFilters = {}): Promise<AdwOptionHarness[]> {
    const listId = await (await this.button()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForAll(
      AdwOptionHarness.with({ ...filters, ancestor: `.adw-popover #${listId}` }),
    )();
  }

  /** Titles of the open list's shown sections (`adw-option-section`), in order. */
  async getSectionTitles(): Promise<string[]> {
    const listId = await (await this.button()).getAttribute('aria-controls');
    const headers = await this.documentRootLocatorFactory().locatorForAll(
      `.adw-popover #${listId} .adw-option-section:not([hidden]) > .header`,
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
      `.adw-popover .dropdown-searchbar input[aria-controls="${listId}"]`,
    )();
  }
}
