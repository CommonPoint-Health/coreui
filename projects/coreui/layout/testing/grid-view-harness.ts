// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface GridViewChildHarnessFilters extends BaseHarnessFilters {
  /** Text of the item. */
  text?: string | RegExp;
  /** Only selected items. */
  selected?: boolean;
}

/** Harness for a rendered item of `cpui-grid-view`. */
export class CpuiGridViewChildHarness extends ComponentHarness {
  static hostSelector = '.cpui-grid-view-child';

  static with(options: GridViewChildHarnessFilters = {}): HarnessPredicate<CpuiGridViewChildHarness> {
    return new HarnessPredicate(CpuiGridViewChildHarness, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  /** The item's index in `items`. */
  async getIndex(): Promise<number> {
    return Number(await (await this.host()).getAttribute('data-cpui-index'));
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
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

  async press(key: TestKey | string, modifiers: { shift?: boolean; control?: boolean } = {}): Promise<void> {
    return (await this.host()).sendKeys(modifiers, key);
  }
}

/** Harness for `cpui-grid-view`. */
export class CpuiGridViewHarness extends ComponentHarness {
  static hostSelector = '.cpui-grid-view';

  private readonly grid = this.locatorFor('[role="grid"]');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiGridViewHarness> {
    return new HarnessPredicate(CpuiGridViewHarness, options);
  }

  /** The rendered items only: the grid view renders the rows in view. */
  async getRenderedItems(filters: GridViewChildHarnessFilters = {}): Promise<CpuiGridViewChildHarness[]> {
    return this.locatorForAll(CpuiGridViewChildHarness.with(filters))();
  }

  /** Rows in all (`aria-rowcount`). */
  async getRowCount(): Promise<number> {
    return Number(await (await this.grid()).getAttribute('aria-rowcount'));
  }

  /** Columns (`aria-colcount`). */
  async getColumnCount(): Promise<number> {
    return Number(await (await this.grid()).getAttribute('aria-colcount'));
  }

  /** The focused item, if rendered. */
  async getFocusedItem(): Promise<CpuiGridViewChildHarness | null> {
    for (const item of await this.getRenderedItems()) if (await item.isFocused()) return item;
    return null;
  }
}
