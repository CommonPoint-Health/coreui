// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';

export interface NavigationPageHarnessFilters extends BaseHarnessFilters {
  /** The page's title (its accessible name). */
  title?: string | RegExp;
}

/** Harness for `adw-navigation-page`. */
export class AdwNavigationPageHarness extends ComponentHarness {
  static hostSelector = '.adw-navigation-page';

  static with(options: NavigationPageHarnessFilters = {}): HarnessPredicate<AdwNavigationPageHarness> {
    return new HarnessPredicate(AdwNavigationPageHarness, options).addOption('title', options.title, (h, title) =>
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
  async getPages(filters: NavigationPageHarnessFilters = {}): Promise<AdwNavigationPageHarness[]> {
    return this.locatorForAll(AdwNavigationPageHarness.with(filters))();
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

/** Harness for `adw-navigation-view`. */
export class AdwNavigationViewHarness extends NavigationContainerHarness {
  static hostSelector = '.adw-navigation-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwNavigationViewHarness> {
    return new HarnessPredicate(AdwNavigationViewHarness, options);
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

/** Harness for `adw-navigation-split-view`. */
export class AdwNavigationSplitViewHarness extends NavigationContainerHarness {
  static hostSelector = '.adw-navigation-split-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwNavigationSplitViewHarness> {
    return new HarnessPredicate(AdwNavigationSplitViewHarness, options);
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

/** Harness for `adw-overlay-split-view`. */
export class AdwOverlaySplitViewHarness extends ComponentHarness {
  static hostSelector = '.adw-overlay-split-view';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwOverlaySplitViewHarness> {
    return new HarnessPredicate(AdwOverlaySplitViewHarness, options);
  }

  private readonly shield = this.locatorFor('.shield');
  private readonly sidebar = this.locatorFor('.adw-split-sidebar');
  private readonly content = this.locatorFor('.adw-split-content');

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
