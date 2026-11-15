// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

/** Harness for a data row of `adw-column-view`. */
export class AdwColumnViewRowHarness extends ComponentHarness {
  static hostSelector = 'tbody > tr';

  private readonly cells = this.locatorForAll('td');
  private readonly expander = this.locatorForOptional('.adw-tree-expander > .expander');

  /** Text of each cell. */
  async getCellTexts(): Promise<string[]> {
    return Promise.all((await this.cells()).map((c) => c.text({ exclude: '.adw-icon' })));
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  /** `aria-expanded` of a tree row, or null for rows without children. */
  async isExpanded(): Promise<boolean | null> {
    const value = await (await this.host()).getAttribute('aria-expanded');
    return value === null ? null : value === 'true';
  }

  async getLevel(): Promise<number | null> {
    const value = await (await this.host()).getAttribute('aria-level');
    return value === null ? null : Number(value);
  }

  async click(modifiers: { shift?: boolean; control?: boolean } = {}): Promise<void> {
    return (await this.host()).click(modifiers);
  }

  async doubleClick(): Promise<void> {
    return (await this.host()).dispatchEvent('dblclick');
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async press(key: TestKey | string, modifiers: { shift?: boolean; control?: boolean } = {}): Promise<void> {
    return (await this.host()).sendKeys(modifiers, key);
  }

  /** Clicks the tree expander's arrow. */
  async toggleExpanded(): Promise<void> {
    const expander = await this.expander();
    if (!expander) throw Error('The row has no tree expander arrow.');
    return expander.click();
  }
}

/** Harness for `table[adw-column-view]`. */
export class AdwColumnViewHarness extends ComponentHarness {
  static hostSelector = '.adw-column-view';

  private readonly headers = this.locatorForAll('thead th');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwColumnViewHarness> {
    return new HarnessPredicate(AdwColumnViewHarness, options);
  }

  /** `table` when read-only, `treegrid` when rows take focus. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async getHeaderTexts(): Promise<string[]> {
    return Promise.all((await this.headers()).map(async (h) => (await h.text({ exclude: '.adw-icon' })).trim()));
  }

  async getRows(): Promise<AdwColumnViewRowHarness[]> {
    return this.locatorForAll(AdwColumnViewRowHarness)();
  }

  /** Clicks a sortable header by its text. */
  async clickHeader(text: string): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.adw-icon' })).trim() !== text) continue;
      const button = await this.locatorForOptional(`thead th:nth-child(${i + 1}) > button`)();
      if (!button) throw Error(`Header "${text}" is not sortable.`);
      return button.click();
    }
    throw Error(`No header "${text}".`);
  }

  /** The `aria-sort` of each header (null where unsorted). */
  async getSortStates(): Promise<(string | null)[]> {
    return Promise.all((await this.headers()).map((h) => h.getAttribute('aria-sort')));
  }
}
