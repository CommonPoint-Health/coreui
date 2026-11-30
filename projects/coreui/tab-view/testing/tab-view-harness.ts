// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface TabHarnessFilters extends BaseHarnessFilters {
  /** The tab's title (its accessible name). */
  title?: string | RegExp;
  selected?: boolean;
}

export interface TabBarHarnessFilters extends BaseHarnessFilters {
  /** `label` of the tab list. */
  label?: string | RegExp;
}

/** Harness for one tab of an `cpui-tab-bar`. */
export class CpuiTabHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-bar .tab';

  static with(options: TabHarnessFilters = {}): HarnessPredicate<CpuiTabHarness> {
    return new HarnessPredicate(CpuiTabHarness, options)
      .addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }

  private readonly titleEl = this.locatorForOptional('.tab-title');
  private readonly closeButton = this.locatorForOptional('.tab-close-button');
  private readonly indicator = this.locatorForOptional('.tab-indicator');

  /** The title (the `aria-label` of a pinned tab). */
  async getTitle(): Promise<string> {
    const host = await this.host();
    return (await host.getAttribute('aria-label')) ?? (await (await this.titleEl())?.text()) ?? '';
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isPinned(): Promise<boolean> {
    return (await this.host()).hasClass('pinned');
  }

  async isLoading(): Promise<boolean> {
    return !!(await this.locatorForOptional('cpui-spinner')());
  }

  async needsAttention(): Promise<boolean> {
    return (await this.host()).hasClass('needs-attention');
  }

  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  /** Clicks the tab (selects it). */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Clicks the close button. */
  async close(): Promise<void> {
    const button = await this.closeButton();
    if (!button) throw new Error('This tab has no close button (pinned).');
    return button.click();
  }

  /**
   * Opens the view's context menu for this tab: a right click (`mouse`) or Shift+F10
   * (`keyboard`). Read the menu with `CpuiPopoverMenuHarness` from `commonpoint-health-coreui/menu/testing`.
   */
  /** The indicator's tooltip, or null without an indicator (CpuiTabPage:indicator-icon). */
  async getIndicatorTooltip(): Promise<string | null> {
    const indicator = await this.indicator();
    return indicator ? ((await indicator.getAttribute('title')) ?? '') : null;
  }

  /** Whether clicking the indicator activates it (CpuiTabPage:indicator-activatable). */
  async isIndicatorActivatable(): Promise<boolean> {
    return (await (await this.indicator())?.hasClass('activatable')) ?? false;
  }

  /** Clicks the indicator. */
  async clickIndicator(): Promise<void> {
    const indicator = await this.indicator();
    if (!indicator) throw new Error('The tab has no indicator.');
    return indicator.click();
  }

  async openContextMenu(via: 'mouse' | 'keyboard' = 'mouse'): Promise<void> {
    const host = await this.host();
    if (via === 'keyboard') return host.sendKeys({ shift: true }, TestKey.F10);
    return host.dispatchEvent('contextmenu', { button: 2 });
  }

  /**
   * Moves the tab with GTK's reorder keys: Shift+Left / Right (mirrored in RTL),
   * Shift+Page Up / Down, Shift+Home / End (decision 0040).
   */
  async pressReorder(key: 'left' | 'right' | 'page-up' | 'page-down' | 'home' | 'end'): Promise<void> {
    const keys = {
      left: TestKey.LEFT_ARROW,
      right: TestKey.RIGHT_ARROW,
      'page-up': TestKey.PAGE_UP,
      'page-down': TestKey.PAGE_DOWN,
      home: TestKey.HOME,
      end: TestKey.END,
    };
    return (await this.host()).sendKeys({ shift: true }, keys[key]);
  }

  async press(key: 'left' | 'right' | 'home' | 'end' | 'enter' | 'space' | 'delete'): Promise<void> {
    const host = await this.host();
    if (key === 'space') return host.sendKeys(' ');
    const keys = {
      left: TestKey.LEFT_ARROW,
      right: TestKey.RIGHT_ARROW,
      home: TestKey.HOME,
      end: TestKey.END,
      enter: TestKey.ENTER,
      delete: TestKey.DELETE,
    };
    return host.sendKeys(keys[key]);
  }
}

/** Harness for `cpui-tab-bar`. */
export class CpuiTabBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-bar';

  static with(options: TabBarHarnessFilters = {}): HarnessPredicate<CpuiTabBarHarness> {
    return new HarnessPredicate(CpuiTabBarHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.locatorFor('.tabbox')()).getAttribute('aria-label'), label),
    );
  }

  async getTabs(filters: TabHarnessFilters = {}): Promise<CpuiTabHarness[]> {
    return this.locatorForAll(CpuiTabHarness.with(filters))();
  }

  async getSelectedTitle(): Promise<string | null> {
    const [tab] = await this.getTabs({ selected: true });
    return tab ? tab.getTitle() : null;
  }

  /** Titles of the tabs, in the order shown (pinned first). */
  async getTabTitles(): Promise<string[]> {
    return Promise.all((await this.getTabs()).map((t) => t.getTitle()));
  }

  /** Clicks the tab with this title. */
  async select(title: string | RegExp): Promise<void> {
    const tab = await this.locatorFor(CpuiTabHarness.with({ title }))();
    return tab.click();
  }

  /** Whether the bar is shown (CpuiTabBar:tabs-revealed). */
  async isRevealed(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }
}

/** Harness for `cpui-tab-view`. */
export class CpuiTabViewHarness extends ComponentHarness {
  static hostSelector = '.cpui-tab-view';

  private readonly pageEls = this.locatorForAll('.cpui-tab-page');

  /** Title of the shown page, or null. */
  async getSelectedPageTitle(): Promise<string | null> {
    for (const page of await this.pageEls()) {
      if (!(await page.getProperty<boolean>('hidden'))) return page.getAttribute('aria-label');
    }
    return null;
  }

  async getPageCount(): Promise<number> {
    return (await this.pageEls()).length;
  }
}
