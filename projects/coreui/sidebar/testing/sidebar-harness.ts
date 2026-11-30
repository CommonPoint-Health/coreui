// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface SidebarRowHarnessFilters extends BaseHarnessFilters {
  /** The item's title. */
  title?: string | RegExp;
  selected?: boolean;
}

export interface SidebarHarnessFilters extends BaseHarnessFilters {
  /** The `label` of the item list. */
  label?: string | RegExp;
}

/** Harness for one item row of an `cpui-sidebar`, in either mode. */
export class CpuiSidebarRowHarness extends ComponentHarness {
  static hostSelector = '.navigation-sidebar .row, .cpui-sidebar .cpui-action-row';

  static with(options: SidebarRowHarnessFilters = {}): HarnessPredicate<CpuiSidebarRowHarness> {
    return new HarnessPredicate(CpuiSidebarRowHarness, options)
      .addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }

  private readonly titleEl = this.locatorForOptional('.title-box > .title, .header > .title > .title');
  private readonly subtitleEl = this.locatorForOptional('.title-box > .subtitle, .header > .title > .subtitle');
  private readonly activator = this.locatorForOptional('.cpui-row-activator');

  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  async getSubtitle(): Promise<string> {
    return (await (await this.subtitleEl())?.text()) ?? '';
  }

  /** Sidebar mode: `aria-selected`. Page-mode rows are never shown selected (as GTK). */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('disabled');
  }

  /** Whether the row is the list's tab stop (sidebar mode). */
  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }

  /** The element that takes focus: the option, or a page-mode row's activator. */
  private async target() {
    return (await this.activator()) ?? (await this.host());
  }

  async isFocused(): Promise<boolean> {
    return (await this.target()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.target()).focus();
  }

  async click(): Promise<void> {
    return (await this.target()).click();
  }

  /** Opens the item's context menu with a right click or Shift+F10. */
  async openContextMenu(via: 'mouse' | 'keyboard' = 'mouse'): Promise<void> {
    if (via === 'keyboard') return (await this.target()).sendKeys({ shift: true }, TestKey.F10);
    return (await this.host()).dispatchEvent('contextmenu', { button: 2 });
  }

  async press(key: 'up' | 'down' | 'home' | 'end' | 'enter' | 'space'): Promise<void> {
    const target = await this.target();
    if (key === 'space') return target.sendKeys(' ');
    const keys = { up: TestKey.UP_ARROW, down: TestKey.DOWN_ARROW, home: TestKey.HOME, end: TestKey.END, enter: TestKey.ENTER };
    return target.sendKeys(keys[key]);
  }
}

/** Harness for `cpui-sidebar`. */
export class CpuiSidebarHarness extends ComponentHarness {
  static hostSelector = '.cpui-sidebar';

  static with(options: SidebarHarnessFilters = {}): HarnessPredicate<CpuiSidebarHarness> {
    return new HarnessPredicate(CpuiSidebarHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  private readonly list = this.locatorForOptional('.navigation-sidebar');

  async getLabel(): Promise<string | null> {
    return (await (await this.list())?.getAttribute('aria-label')) ?? null;
  }

  async getMode(): Promise<'sidebar' | 'page'> {
    return (await (await this.host()).hasClass('page')) ? 'page' : 'sidebar';
  }

  /** No item is shown (the placeholder is). */
  async isEmpty(): Promise<boolean> {
    return (await this.host()).hasClass('empty');
  }

  async getRows(filters: SidebarRowHarnessFilters = {}): Promise<CpuiSidebarRowHarness[]> {
    return this.locatorForAll(CpuiSidebarRowHarness.with(filters))();
  }

  /** Titles of the shown sections (untitled sections are left out). */
  async getSectionTitles(): Promise<string[]> {
    const headings = await this.locatorForAll('.navigation-sidebar .heading, .cpui-preferences-group > .header .title')();
    return Promise.all(headings.map((h) => h.text()));
  }

  async getSelectedTitle(): Promise<string | null> {
    const [row] = await this.getRows({ selected: true });
    return row ? row.getTitle() : null;
  }

  /** Clicks the row with this title. */
  async activate(title: string | RegExp): Promise<void> {
    const row = await this.locatorFor(CpuiSidebarRowHarness.with({ title }))();
    return row.click();
  }
}
