// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiSidebarHarness } from 'commonpoint-health-coreui/sidebar/testing';

export interface ViewStackHarnessFilters extends BaseHarnessFilters {}

export interface ViewSwitcherTabHarnessFilters extends BaseHarnessFilters {
  /** The page title on the tab (its accessible name). */
  label?: string | RegExp;
  selected?: boolean;
}

export interface ViewSwitcherHarnessFilters extends BaseHarnessFilters {
  /** `aria-label` of the tab list. */
  label?: string | RegExp;
}

/** Harness for `cpui-view-stack`. */
export class CpuiViewStackHarness extends ComponentHarness {
  static hostSelector = '.cpui-view-stack';

  static with(options: ViewStackHarnessFilters = {}): HarnessPredicate<CpuiViewStackHarness> {
    return new HarnessPredicate(CpuiViewStackHarness, options);
  }

  private readonly pageEls = this.locatorForAll('.cpui-view-stack-page');

  /** Titles (`aria-label`) of every page, shown or not. */
  async getPageTitles(): Promise<string[]> {
    const pages = await this.pageEls();
    return Promise.all(pages.map(async (p) => (await p.getAttribute('aria-label')) ?? ''));
  }

  /** Title of the shown page, or null. */
  async getVisiblePageTitle(): Promise<string | null> {
    for (const page of await this.pageEls()) {
      if (!(await page.getProperty<boolean>('hidden'))) return page.getAttribute('aria-label');
    }
    return null;
  }

  /** Whether the stack takes the width of its widest page (CpuiViewStack:hhomogeneous). */
  async isHhomogeneous(): Promise<boolean> {
    return (await this.host()).hasClass('hhomogeneous');
  }

  /** Whether the stack takes the height of its tallest page (CpuiViewStack:vhomogeneous). */
  async isVhomogeneous(): Promise<boolean> {
    return (await this.host()).hasClass('vhomogeneous');
  }

  /** Text of the shown page. */
  async getVisiblePageText(): Promise<string> {
    for (const page of await this.pageEls()) {
      if (!(await page.getProperty<boolean>('hidden'))) return page.text();
    }
    return '';
  }
}

/** Harness for one tab of a view switcher (`cpui-view-switcher` or `cpui-inline-view-switcher`). */
export class CpuiViewSwitcherTabHarness extends ComponentHarness {
  static hostSelector = '.cpui-view-switcher-button, .cpui-inline-view-switcher-toggle, .cpui-stack-switcher-button';

  static with(options: ViewSwitcherTabHarnessFilters = {}): HarnessPredicate<CpuiViewSwitcherTabHarness> {
    return new HarnessPredicate(CpuiViewSwitcherTabHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label))
      .addOption('selected', options.selected, async (h, selected) => (await h.isSelected()) === selected);
  }

  private readonly labelEl = this.locatorForOptional('.box > .label, .label-bin > .label, .cpui-stack-switcher-button > .label');
  private readonly badgeEl = this.locatorForOptional('.indicator > .label');

  /** `aria-label` (icons-only inline switchers), else the visible title. */
  async getLabel(): Promise<string> {
    const host = await this.host();
    return (await host.getAttribute('aria-label')) ?? (await (await this.labelEl())?.text()) ?? '';
  }

  /** The badge text ("3", "999+"), or '' for none or a dot. */
  async getBadge(): Promise<string> {
    return (await (await this.badgeEl())?.text()) ?? '';
  }

  /** The accessible description (badge / needs attention), or ''. */
  async getDescription(): Promise<string> {
    const host = await this.host();
    const id = await host.getAttribute('aria-describedby');
    if (!id) return '';
    const el = await this.locatorForOptional(`#${id}`)();
    return (await el?.text()) ?? '';
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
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

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async press(key: 'left' | 'right' | 'home' | 'end'): Promise<void> {
    const keys = { left: TestKey.LEFT_ARROW, right: TestKey.RIGHT_ARROW, home: TestKey.HOME, end: TestKey.END };
    return (await this.host()).sendKeys(keys[key]);
  }
}

/** Harness for `cpui-view-switcher`, `cpui-inline-view-switcher` and `cpui-stack-switcher` (tab lists). */
export class CpuiViewSwitcherHarness extends ComponentHarness {
  static hostSelector = '.cpui-view-switcher, .cpui-inline-view-switcher, .cpui-stack-switcher';

  static with(options: ViewSwitcherHarnessFilters = {}): HarnessPredicate<CpuiViewSwitcherHarness> {
    return new HarnessPredicate(CpuiViewSwitcherHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  async getTabs(filters: ViewSwitcherTabHarnessFilters = {}): Promise<CpuiViewSwitcherTabHarness[]> {
    return this.locatorForAll(CpuiViewSwitcherTabHarness.with(filters))();
  }

  async getSelectedLabel(): Promise<string | null> {
    const [tab] = await this.getTabs({ selected: true });
    return tab ? tab.getLabel() : null;
  }

  /** Clicks the tab with this label. */
  async select(label: string | RegExp): Promise<void> {
    const tab = await this.locatorFor(CpuiViewSwitcherTabHarness.with({ label }))();
    return tab.click();
  }

  /** `wide` or `narrow` (`cpui-view-switcher` only). */
  async getPolicy(): Promise<'wide' | 'narrow' | null> {
    const host = await this.host();
    if (await host.hasClass('wide')) return 'wide';
    if (await host.hasClass('narrow')) return 'narrow';
    return null;
  }
}

/** Harness for `cpui-view-switcher-bar` (a narrow view switcher at the bottom). */
export class CpuiViewSwitcherBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-view-switcher-bar';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiViewSwitcherBarHarness> {
    return new HarnessPredicate(CpuiViewSwitcherBarHarness, options);
  }

  /** Whether the bar is shown (`revealed` and the stack has more than one visible page). */
  async isRevealed(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }

  /** The switcher inside the bar. */
  async getSwitcher(): Promise<CpuiViewSwitcherHarness> {
    return this.locatorFor(CpuiViewSwitcherHarness)();
  }
}

/** Harness for `cpui-view-switcher-sidebar` (a view stack's pages as sidebar items). */
export class CpuiViewSwitcherSidebarHarness extends ComponentHarness {
  static hostSelector = '.cpui-view-switcher-sidebar';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiViewSwitcherSidebarHarness> {
    return new HarnessPredicate(CpuiViewSwitcherSidebarHarness, options);
  }

  /** The sidebar inside, with one row per visible page. */
  async getSidebar(): Promise<CpuiSidebarHarness> {
    return this.locatorFor(CpuiSidebarHarness)();
  }
}
