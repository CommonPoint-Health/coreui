// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  BaseHarnessFilters,
  ComponentHarness,
  type ComponentHarnessConstructor,
  HarnessPredicate,
  TestKey,
} from '@angular/cdk/testing';
import { CpuiMenuButtonHarness, type CpuiMenuItemHarness } from 'commonpoint-health-coreui/menu/testing';

export interface ColumnHeaderHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
}

/** Harness for a data row of `cpui-column-view`. */
export class CpuiColumnViewRowHarness extends ComponentHarness {
  static hostSelector = 'tbody > tr:not(.cpui-column-view-placeholder)';

  private readonly cells = this.locatorForAll('td');
  private readonly expander = this.locatorForOptional('.cpui-tree-expander > .expander');

  /** Text of each cell. */
  async getCellTexts(): Promise<string[]> {
    return Promise.all((await this.cells()).map((c) => c.text({ exclude: '.cpui-icon' })));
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

/** Harness for `table[cpui-column-view]`. */
export class CpuiColumnViewHarness extends ComponentHarness {
  static hostSelector = '.cpui-column-view';

  private readonly headers = this.locatorForAll('thead th');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiColumnViewHarness> {
    return new HarnessPredicate(CpuiColumnViewHarness, options);
  }

  /** `table` when read-only, `treegrid` when rows take focus. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async getHeaderTexts(): Promise<string[]> {
    return Promise.all((await this.headers()).map(async (h) => (await h.text({ exclude: '.cpui-icon' })).trim()));
  }

  async getRows(): Promise<CpuiColumnViewRowHarness[]> {
    return this.locatorForAll(CpuiColumnViewRowHarness)();
  }

  /** Clicks a sortable header by its text. */
  async clickHeader(text: string): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.cpui-icon' })).trim() !== text) continue;
      const button = await this.locatorForOptional(`thead th:nth-child(${i + 1}) > button`)();
      if (!button) throw Error(`Header "${text}" is not sortable.`);
      return button.click();
    }
    throw Error(`No header "${text}".`);
  }

  /** The widths set on `cpuiColumnHeader`s (px), or null for natural widths, in display order. */
  async getColumnWidths(): Promise<(number | null)[]> {
    const headers = await this.locatorForAll(CpuiColumnHeaderHarness)();
    return Promise.all(headers.map((h) => h.getWidth()));
  }

  /** Presses a key on a resizable header's grip (Left / Right, Shift for larger steps, Home, End). */
  async resizeColumn(text: string, key: TestKey, modifiers: { shift?: boolean } = {}): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.cpui-icon' })).trim() !== text) continue;
      const grip = await this.locatorForOptional(`thead th:nth-child(${i + 1}) > .cpui-column-resize-handle`)();
      if (!grip) throw Error(`Header "${text}" is not resizable.`);
      return grip.sendKeys(modifiers, key);
    }
    throw Error(`No header "${text}".`);
  }

  /** Moves a column with Ctrl+Shift+Left / Right on its header (`reorderableColumns`). */
  async pressReorderOnHeader(text: string, key: 'left' | 'right'): Promise<void> {
    const headers = await this.headers();
    for (let i = 0; i < headers.length; i++) {
      if ((await headers[i]!.text({ exclude: '.cpui-icon' })).trim() !== text) continue;
      const target =
        (await this.locatorForOptional(`thead th:nth-child(${i + 1}) > button`)()) ?? headers[i]!;
      return target.sendKeys({ control: true, shift: true }, key === 'left' ? TestKey.LEFT_ARROW : TestKey.RIGHT_ARROW);
    }
    throw Error(`No header "${text}".`);
  }

  /** Whether `loading` shows placeholder rows (decision 0066). */
  async isLoading(): Promise<boolean> {
    return (await this.host()).hasClass('loading');
  }

  /** How many placeholder rows `loading` shows. */
  async getPlaceholderRowCount(): Promise<number> {
    return (await this.locatorForAll('tbody > tr.cpui-column-view-placeholder')()).length;
  }

  /** `aria-rowcount`: header rows plus every data row, set with virtual scrolling (else null). */
  async getAriaRowCount(): Promise<number | null> {
    const value = await (await this.host()).getAttribute('aria-rowcount');
    return value === null ? null : Number(value);
  }

  /** The `aria-rowindex` of each rendered data row (virtual scrolling), in display order. */
  async getRowIndexes(): Promise<(number | null)[]> {
    const rows = await this.locatorForAll('tbody > tr:not(.cpui-column-view-placeholder)')();
    return Promise.all(
      rows.map(async (row) => {
        const value = await row.getAttribute('aria-rowindex');
        return value === null ? null : Number(value);
      }),
    );
  }

  /** The `aria-sort` of each header (null where unsorted). */
  async getSortStates(): Promise<(string | null)[]> {
    return Promise.all((await this.headers()).map((h) => h.getAttribute('aria-sort')));
  }
}

/** Harness for `cpui-column-view-columns`, the "Columns" menu (decision 0066). */
export class CpuiColumnViewColumnsHarness extends ComponentHarness {
  static hostSelector = '.cpui-column-view-columns';

  private readonly button = this.locatorFor(CpuiMenuButtonHarness);

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiColumnViewColumnsHarness> {
    return new HarnessPredicate(CpuiColumnViewColumnsHarness, options);
  }

  /** The menu button. */
  async getButton(): Promise<CpuiMenuButtonHarness> {
    return this.button();
  }

  /** The menu's check items, opening the menu first. */
  async getItems(): Promise<CpuiMenuItemHarness[]> {
    const button = await this.button();
    await button.open();
    const menu = await button.getMenu();
    if (!menu) throw Error('The Columns menu did not open.');
    return menu.getItems();
  }

  /** Each column's title and state, opening the menu first. */
  async getColumns(): Promise<{ title: string; checked: boolean; disabled: boolean }[]> {
    const items = await this.getItems();
    return Promise.all(
      items.map(async (item) => ({
        title: (await item.getText()).trim(),
        checked: await item.isChecked(),
        disabled: await item.isDisabled(),
      })),
    );
  }

  /** Clicks the item of the column titled `title` (the menu closes, as GTK's does). */
  async toggleColumn(title: string): Promise<void> {
    for (const item of await this.getItems()) {
      if ((await item.getText()).trim() === title) return item.click();
    }
    throw Error(`No column "${title}" in the menu.`);
  }
}

/** A predicate on a harness's `getText()`, for the header and tree cell harnesses. */
function withText<T extends ComponentHarness & { getText(): Promise<string> }>(
  type: ComponentHarnessConstructor<T>,
  options: ColumnHeaderHarnessFilters,
): HarnessPredicate<T> {
  return new HarnessPredicate(type, options).addOption('text', options.text, (h, text) =>
    HarnessPredicate.stringMatches(h.getText(), text),
  );
}

/** Harness for `th[cpuiColumnHeader]` (resizable and reorderable headers). */
export class CpuiColumnHeaderHarness extends ComponentHarness {
  static hostSelector = '.cpui-column-header';

  static with(options: ColumnHeaderHarnessFilters = {}): HarnessPredicate<CpuiColumnHeaderHarness> {
    return withText(CpuiColumnHeaderHarness, options);
  }

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  async isResizable(): Promise<boolean> {
    return (await this.host()).hasClass('resizable');
  }

  async isReorderable(): Promise<boolean> {
    return (await this.host()).hasClass('reorderable');
  }

  /** The width set on the column in px, or null while it sizes to its content. */
  async getWidth(): Promise<number | null> {
    const match = /(?:^|;)\s*inline-size:\s*([\d.]+)px/.exec((await (await this.host()).getAttribute('style')) ?? '');
    return match ? Number(match[1]) : null;
  }
}

/** Harness for `th[cpuiSortHeader]`. */
export class CpuiSortHeaderHarness extends ComponentHarness {
  static hostSelector = '.cpui-sort-header';

  private readonly button = this.locatorFor('.cpui-sort-header-button');

  static with(options: ColumnHeaderHarnessFilters = {}): HarnessPredicate<CpuiSortHeaderHarness> {
    return withText(CpuiSortHeaderHarness, options);
  }

  async getText(): Promise<string> {
    return (await (await this.locatorFor('.cpui-sort-header-label')()).text()).trim();
  }

  /** `aria-sort`, or null while the column is not the sort column. */
  async getSortDirection(): Promise<'ascending' | 'descending' | null> {
    const sort = await (await this.host()).getAttribute('aria-sort');
    return sort === 'ascending' || sort === 'descending' ? sort : null;
  }

  /** Sorts by this column, or reverses the order when it already is the sort column. */
  async click(): Promise<void> {
    return (await this.button()).click();
  }
}

/** Harness for `cpui-tree-expander` (the indented, expandable cell content of a tree row). */
export class CpuiTreeExpanderHarness extends ComponentHarness {
  static hostSelector = '.cpui-tree-expander';

  private readonly expander = this.locatorForOptional('.expander');

  static with(options: ColumnHeaderHarnessFilters = {}): HarnessPredicate<CpuiTreeExpanderHarness> {
    return withText(CpuiTreeExpanderHarness, options);
  }

  async getText(): Promise<string> {
    return (await (await this.locatorFor('.cpui-tree-expander-child')()).text()).trim();
  }

  /** Whether the row has children, so the expander arrow shows. */
  async isExpandable(): Promise<boolean> {
    return (await this.expander()) !== null;
  }

  /** Indent steps before the content: one per level, plus one where a leaf has no arrow. */
  async getIndentCount(): Promise<number> {
    return (await this.locatorForAll(':scope > .indent')()).length;
  }

  /** Clicks the expander arrow. */
  async toggle(): Promise<void> {
    const arrow = await this.expander();
    if (!arrow) throw new Error('This tree row has no children: there is no expander arrow.');
    return arrow.click();
  }
}

/** Harness for `cdk-virtual-scroll-viewport[cpuiColumnViewScroll]` (a virtually scrolled column view). */
export class CpuiColumnViewScrollHarness extends ComponentHarness {
  static hostSelector = '.cpui-column-view-scroll';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiColumnViewScrollHarness> {
    return new HarnessPredicate(CpuiColumnViewScrollHarness, options);
  }

  /** The column view inside. */
  async getColumnView(): Promise<CpuiColumnViewHarness> {
    return this.locatorFor(CpuiColumnViewHarness)();
  }

  /** Rows rendered now; with virtual scrolling fewer than the data has. */
  async getRenderedRowCount(): Promise<number> {
    return (await this.locatorForAll(CpuiColumnViewRowHarness)()).length;
  }
}
