// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  TestKey,
  type TestElement,
} from '@angular/cdk/testing';

type Style = 'flat' | 'raised' | 'raised-border';

async function barStyle(bar: TestElement): Promise<Style> {
  if (!(await bar.hasClass('raised'))) return 'flat';
  return (await bar.hasClass('border')) ? 'raised-border' : 'raised';
}

/** Harness for `adw-toolbar-view`. */
export class AdwToolbarViewHarness extends ComponentHarness {
  static hostSelector = '.adw-toolbar-view';

  private readonly topBar = this.locatorFor(':scope > .top-bar');
  private readonly bottomBar = this.locatorFor(':scope > .bottom-bar');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwToolbarViewHarness> {
    return new HarnessPredicate(AdwToolbarViewHarness, options);
  }

  async getTopBarStyle(): Promise<Style> {
    return barStyle(await this.topBar());
  }

  async getBottomBarStyle(): Promise<Style> {
    return barStyle(await this.bottomBar());
  }

  async areTopBarsRevealed(): Promise<boolean> {
    return (await this.topBar()).hasClass('revealed');
  }

  async areBottomBarsRevealed(): Promise<boolean> {
    return (await this.bottomBar()).hasClass('revealed');
  }

  /** The top bars (elements marked adwTopBar). */
  async getTopBars(): Promise<TestElement[]> {
    return this.locatorForAll(':scope > .top-bar > .revealer-child > .box > *')();
  }

  /** The bottom bars (elements marked adwBottomBar). */
  async getBottomBars(): Promise<TestElement[]> {
    return this.locatorForAll(':scope > .bottom-bar > .revealer-child > .box > *')();
  }

  /** The content area (it scrolls). */
  async getContent(): Promise<TestElement> {
    return this.locatorFor(':scope > .content')();
  }
}

/** Harness for `adw-toolbar`. */
export class AdwToolbarHarness extends ComponentHarness {
  static hostSelector = '.adw-toolbar';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwToolbarHarness> {
    return new HarnessPredicate(AdwToolbarHarness, options);
  }

  async isOsd(): Promise<boolean> {
    return (await this.host()).hasClass('osd');
  }

  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }
}

/** Harness for `adw-action-bar`. */
export class AdwActionBarHarness extends ComponentHarness {
  static hostSelector = '.adw-action-bar';

  private readonly revealer = this.locatorFor('.revealer');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwActionBarHarness> {
    return new HarnessPredicate(AdwActionBarHarness, options);
  }

  async isRevealed(): Promise<boolean> {
    return (await this.revealer()).hasClass('revealed');
  }

  async getStartItems(): Promise<TestElement[]> {
    return this.locatorForAll('.box > .start > *')();
  }

  async getCenterItems(): Promise<TestElement[]> {
    return this.locatorForAll('.box > .center > *')();
  }

  async getEndItems(): Promise<TestElement[]> {
    return this.locatorForAll('.box > .end > *')();
  }
}

/** Harness for `adw-search-bar`. */
export class AdwSearchBarHarness extends ComponentHarness {
  static hostSelector = '.adw-search-bar';

  private readonly revealer = this.locatorFor('.revealer');
  private readonly closeButton = this.locatorForOptional('.box > .close');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwSearchBarHarness> {
    return new HarnessPredicate(AdwSearchBarHarness, options);
  }

  /** Whether the search mode is on (the bar is shown). */
  async isSearchModeEnabled(): Promise<boolean> {
    return (await this.revealer()).hasClass('revealed');
  }

  async hasCloseButton(): Promise<boolean> {
    return (await this.closeButton()) !== null;
  }

  async close(): Promise<void> {
    const button = await this.closeButton();
    if (!button) throw Error('The search bar has no close button.');
    return button.click();
  }

  /** Presses Escape inside the bar (closes it). */
  async pressEscape(): Promise<void> {
    const field = await this.locatorForOptional('.center input, .center textarea')();
    return (field ?? (await this.host())).sendKeys(TestKey.ESCAPE);
  }
}
