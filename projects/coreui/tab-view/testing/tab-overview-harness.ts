// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface TabThumbnailHarnessFilters extends BaseHarnessFilters {
  /** The page's title (the thumbnail's accessible name). */
  title?: string | RegExp;
}

/** Harness for one thumbnail of an open `cpui-tab-overview`. */
export class CpuiTabThumbnailHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-overview .tab-thumbnail';

  static with(options: TabThumbnailHarnessFilters = {}): HarnessPredicate<CpuiTabThumbnailHarness> {
    return new HarnessPredicate(CpuiTabThumbnailHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  private readonly card = this.locatorFor('.thumbnail-card');
  private readonly closeButton = this.locatorForOptional('.tab-close-button');

  async getTitle(): Promise<string> {
    return (await (await this.card()).getAttribute('aria-label')) ?? '';
  }

  /** Whether it shows the selected page (`aria-current="page"`). */
  async isSelected(): Promise<boolean> {
    return (await (await this.card()).getAttribute('aria-current')) === 'page';
  }

  async isPinned(): Promise<boolean> {
    return (await this.host()).hasClass('pinned');
  }

  async needsAttention(): Promise<boolean> {
    return !!(await this.locatorForOptional('.needs-attention')());
  }

  async isTabStop(): Promise<boolean> {
    return (await (await this.card()).getAttribute('tabindex')) === '0';
  }

  async isFocused(): Promise<boolean> {
    return (await this.card()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.card()).focus();
  }

  /** Shows the page and closes the overview. */
  async activate(): Promise<void> {
    return (await this.card()).click();
  }

  /** Clicks the close button; pinned pages have none. */
  async close(): Promise<void> {
    const button = await this.closeButton();
    if (!button) throw new Error('A pinned page has no close button.');
    return button.click();
  }

  async pressKey(key: TestKey | string, modifiers: { control?: boolean; meta?: boolean; shift?: boolean } = {}): Promise<void> {
    return (await this.card()).sendKeys(modifiers, key);
  }
}

/** Harness for `cpui-tab-overview`. */
export class CpuiTabOverviewHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-overview';

  private readonly overview = this.locatorForOptional('.overview');
  private readonly searchToggle = this.locatorForOptional('.overview .cpui-header-bar button[cpui-toggle-button]');
  private readonly searchInput = this.locatorForOptional('.overview .cpui-search-bar input');
  private readonly newTabButton = this.locatorForOptional('.overview .new-tab-button');

  async isOpen(): Promise<boolean> {
    return !!(await this.overview());
  }

  /** The thumbnails shown, pinned ones first. */
  async getThumbnails(filters: TabThumbnailHarnessFilters = {}): Promise<CpuiTabThumbnailHarness[]> {
    return this.locatorForAll(CpuiTabThumbnailHarness.with(filters))();
  }

  /** The empty state's title ("No Open Tabs", "No Tabs Found"), or null. */
  async getEmptyTitle(): Promise<string | null> {
    const title = await this.locatorForOptional('.overview .cpui-status-page .title')();
    return title ? title.text() : null;
  }

  async isSearching(): Promise<boolean> {
    const toggle = await this.searchToggle();
    return !!toggle && (await toggle.getAttribute('aria-pressed')) === 'true';
  }

  async toggleSearch(): Promise<void> {
    const toggle = await this.searchToggle();
    if (!toggle) throw new Error('The overview has no search.');
    return toggle.click();
  }

  /** Types `text` into the search (opening it first). */
  async search(text: string): Promise<void> {
    if (!(await this.isSearching())) await this.toggleSearch();
    const input = (await this.searchInput())!;
    await input.clear();
    if (text) await input.sendKeys(text);
  }

  async hasNewTabButton(): Promise<boolean> {
    return !!(await this.newTabButton());
  }

  async clickNewTab(): Promise<void> {
    const button = await this.newTabButton();
    if (!button) throw new Error('The overview has no new tab button.');
    return button.click();
  }

  /** Presses a key in the overview. */
  async pressKey(key: TestKey | string, modifiers: { control?: boolean; meta?: boolean } = {}): Promise<void> {
    const overview = await this.overview();
    if (!overview) throw new Error('The overview is closed.');
    return overview.sendKeys(modifiers, key);
  }
}

/** Harness for `button[cpui-tab-button]`. */
export class CpuiTabButtonHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-button';

  /** The number shown on the icon, or null from 100 pages (the overflow icon). */
  async getCount(): Promise<number | null> {
    const label = await this.locatorForOptional('.label')();
    return label ? Number(await label.text()) : null;
  }

  async needsAttention(): Promise<boolean> {
    return (await this.locatorFor('.cpui-indicator-bin')()).hasClass('needs-attention');
  }

  async getAccessibleName(): Promise<string> {
    return (await (await this.host()).getAttribute('aria-label')) ?? '';
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}
