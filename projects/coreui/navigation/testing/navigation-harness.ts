// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';

export interface NavigationPageHarnessFilters extends BaseHarnessFilters {
  /** The page's title (its accessible name). */
  title?: string | RegExp;
}

/** Harness for `cpui-navigation-page`. */
export class CpuiNavigationPageHarness extends ComponentHarness {
  static hostSelector = '.cpui-navigation-page';

  static with(options: NavigationPageHarnessFilters = {}): HarnessPredicate<CpuiNavigationPageHarness> {
    return new HarnessPredicate(CpuiNavigationPageHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.host()).getAttribute('aria-label')) ?? '';
  }

  /** Shown (not hidden; a page sliding out still counts until its transition ends). */
  async isShown(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }
}

/** Shared by the views: pages and the keys that go back. */
abstract class NavigationContainerHarness extends ComponentHarness {
  async getPages(filters: NavigationPageHarnessFilters = {}): Promise<CpuiNavigationPageHarness[]> {
    return this.locatorForAll(CpuiNavigationPageHarness.with(filters))();
  }

  /** Titles of the pages that are shown. */
  async getShownPageTitles(): Promise<string[]> {
    const shown: string[] = [];
    for (const page of await this.getPages()) if (await page.isShown()) shown.push(await page.getTitle());
    return shown;
  }

  /** Presses Escape inside the view. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  /** Presses Alt+Left (go back in LTR). */
  async pressAltLeft(): Promise<void> {
    return (await this.host()).sendKeys({ alt: true }, TestKey.LEFT_ARROW);
  }
}

/** Harness for `cpui-navigation-view`. */
export class CpuiNavigationViewHarness extends NavigationContainerHarness {
  static hostSelector = '.cpui-navigation-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiNavigationViewHarness> {
    return new HarnessPredicate(CpuiNavigationViewHarness, options);
  }

  /** Title of the visible page (the last shown one). */
  async getVisiblePageTitle(): Promise<string | null> {
    return (await this.getShownPageTitles()).at(-1) ?? null;
  }

  /** Presses Alt+Right (go forward to `nextPage` in LTR, go back in RTL). */
  async pressAltRight(): Promise<void> {
    return (await this.host()).sendKeys({ alt: true }, TestKey.RIGHT_ARROW);
  }

  /** Releases the mouse's Back or Forward button over the view. */
  async releaseMouseButton(button: 'back' | 'forward'): Promise<void> {
    return (await this.host()).dispatchEvent('mouseup', { button: button === 'back' ? 3 : 4 });
  }
}

/** Harness for `cpui-navigation-split-view`. */
export class CpuiNavigationSplitViewHarness extends NavigationContainerHarness {
  static hostSelector = '.cpui-navigation-split-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiNavigationSplitViewHarness> {
    return new HarnessPredicate(CpuiNavigationSplitViewHarness, options);
  }

  async isCollapsed(): Promise<boolean> {
    return (await this.host()).hasClass('collapsed');
  }

  /** Whether the sidebar is user-resizable (`resizable`). */
  async isResizable(): Promise<boolean> {
    return (await this.host()).hasClass('resizable');
  }

  /** The sidebar resize handle (role separator), or null when it is not shown. */
  async getSidebarHandle(): Promise<TestElement | null> {
    return this.locatorForOptional(':scope > .sidebar-handle')();
  }

  /** The handle's aria-valuenow: the sidebar's share of the view, 0–100; null without a handle. */
  async getSidebarHandleValue(): Promise<number | null> {
    const handle = await this.getSidebarHandle();
    return handle ? Number(await handle.getAttribute('aria-valuenow')) : null;
  }

  /** Presses a key on the sidebar resize handle, e.g. TestKey.RIGHT_ARROW, with optional modifiers. */
  async pressSidebarHandleKey(key: TestKey, modifiers: { control?: boolean } = {}): Promise<void> {
    const handle = await this.getSidebarHandle();
    if (!handle) throw Error('The sidebar resize handle is not shown.');
    return handle.sendKeys(modifiers, key);
  }
}

/** Harness for `cpui-overlay-split-view`. */
export class CpuiOverlaySplitViewHarness extends ComponentHarness {
  static hostSelector = '.cpui-overlay-split-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiOverlaySplitViewHarness> {
    return new HarnessPredicate(CpuiOverlaySplitViewHarness, options);
  }

  private readonly shield = this.locatorFor('.shield');
  private readonly sidebar = this.locatorFor('.cpui-split-sidebar');
  private readonly content = this.locatorFor('.cpui-split-content');

  async isCollapsed(): Promise<boolean> {
    return (await this.host()).hasClass('collapsed');
  }

  /** Whether the sidebar is user-resizable (`resizable`). */
  async isResizable(): Promise<boolean> {
    return (await this.host()).hasClass('resizable');
  }

  /** The sidebar resize handle (role separator), or null when it is not shown. */
  async getSidebarHandle(): Promise<TestElement | null> {
    return this.locatorForOptional(':scope > .sidebar-handle')();
  }

  /** The handle's aria-valuenow: the sidebar's share of the view, 0–100; null without a handle. */
  async getSidebarHandleValue(): Promise<number | null> {
    const handle = await this.getSidebarHandle();
    return handle ? Number(await handle.getAttribute('aria-valuenow')) : null;
  }

  /** Presses a key on the sidebar resize handle, e.g. TestKey.RIGHT_ARROW, with optional modifiers. */
  async pressSidebarHandleKey(key: TestKey, modifiers: { control?: boolean } = {}): Promise<void> {
    const handle = await this.getSidebarHandle();
    if (!handle) throw Error('The sidebar resize handle is not shown.');
    return handle.sendKeys(modifiers, key);
  }

  async isSidebarShown(): Promise<boolean> {
    return (await this.host()).hasClass('show-sidebar');
  }

  /** Whether the content is inert (the sidebar overlays it). */
  async isContentInert(): Promise<boolean> {
    return (await (await this.content()).getAttribute('inert')) !== null;
  }

  async isSidebarInert(): Promise<boolean> {
    return (await (await this.sidebar()).getAttribute('inert')) !== null;
  }

  /** Clicks the dimmed content next to the overlaid sidebar. */
  async clickShield(): Promise<void> {
    return (await this.shield()).click();
  }

  async pressEscape(): Promise<void> {
    return (await this.sidebar()).sendKeys(TestKey.ESCAPE);
  }
}
