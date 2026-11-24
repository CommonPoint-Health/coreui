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

  /** Moves the mouse onto it (single-click mode selects what is hovered). */
  async hover(): Promise<void> {
    return (await this.host()).dispatchEvent('pointerenter', { pointerType: 'mouse' });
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

  /** Moves the row with Ctrl+Shift+Up / Down / Home / End (`reorderableRows`, decision 0040). */
  async pressReorder(key: 'up' | 'down' | 'home' | 'end'): Promise<void> {
    const keys = { up: TestKey.UP_ARROW, down: TestKey.DOWN_ARROW, home: TestKey.HOME, end: TestKey.END };
    return (await this.host()).sendKeys({ control: true, shift: true }, keys[key]);
  }

  /** Starts editing the row's first editable cell with F2. */
  async editWithKeyboard(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.F2);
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

  /** The widths set on `adwColumnHeader`s (px), or null for natural widths, in display order. */
  async getColumnWidths(): Promise<(number | null)[]> {
    const headers = await this.locatorForAll('thead th.adw-column-header')();
    return Promise.all(
      headers.map(async (h) => {
        const match = /(?:^|;)\s*inline-size:\s*([\d.]+)px/.exec((await h.getAttribute('style')) ?? '');
        return match ? Number(match[1]) : null;
      }),
    );
  }

  /** Presses a key on a resizable header's grip (Left / Right, Shift for larger steps, Home, End). */
  async resizeColumn(text: string, key: TestKey, modifiers: { shift?: boolean } = {}): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.adw-icon' })).trim() !== text) continue;
      const grip = await this.locatorForOptional(`thead th:nth-child(${i + 1}) > .adw-column-resize-handle`)();
      if (!grip) throw Error(`Header "${text}" is not resizable.`);
      return grip.sendKeys(modifiers, key);
    }
    throw Error(`No header "${text}".`);
  }

  /** Moves a column with Ctrl+Shift+Left / Right on its header (`reorderableColumns`). */
  async pressReorderOnHeader(text: string, key: 'left' | 'right'): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.adw-icon' })).trim() !== text) continue;
      const target =
        (await this.locatorForOptional(`thead th:nth-child(${i + 1}) > button`)()) ?? headers[i]!;
      return target.sendKeys({ control: true, shift: true }, key === 'left' ? TestKey.LEFT_ARROW : TestKey.RIGHT_ARROW);
    }
    throw Error(`No header "${text}".`);
  }

  /** The `aria-sort` of each header (null where unsorted). */
  async getSortStates(): Promise<(string | null)[]> {
    return Promise.all((await this.headers()).map((h) => h.getAttribute('aria-sort')));
  }
}
