// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  type TestElement,
} from '@angular/cdk/testing';

export interface WindowTitleHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-window-title`. */
export class CpuiWindowTitleHarness extends ComponentHarness {
  static hostSelector = '.cpui-window-title';

  private readonly titleEl = this.locatorForOptional('.box > .title');
  private readonly subtitleEl = this.locatorForOptional('.box > .subtitle');

  static with(options: WindowTitleHarnessFilters = {}): HarnessPredicate<CpuiWindowTitleHarness> {
    return new HarnessPredicate(CpuiWindowTitleHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The title, or '' when hidden. */
  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  /** The subtitle, or '' when hidden. */
  async getSubtitle(): Promise<string> {
    return (await (await this.subtitleEl())?.text()) ?? '';
  }
}

export interface HeaderBarHarnessFilters extends BaseHarnessFilters {
  /** The title shown: the default title or the window title's. */
  title?: string | RegExp;
}

/** Harness for `cpui-header-bar`. */
export class CpuiHeaderBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-header-bar';

  private readonly defaultTitle = this.locatorForOptional('.box > .center > .title');
  private readonly windowTitle = this.locatorForOptional(CpuiWindowTitleHarness);

  static with(options: HeaderBarHarnessFilters = {}): HarnessPredicate<CpuiHeaderBarHarness> {
    return new HarnessPredicate(CpuiHeaderBarHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The default title, else the window title's title; '' when none is shown. */
  async getTitle(): Promise<string> {
    const label = await this.defaultTitle();
    if (label) return label.text();
    return (await (await this.windowTitle())?.getTitle()) ?? '';
  }

  /** The window title, if one is used as the title widget. */
  async getWindowTitle(): Promise<CpuiWindowTitleHarness | null> {
    return this.windowTitle();
  }

  /** The back button a navigation page gives the header bar, if shown. */
  async getBackButton(): Promise<TestElement | null> {
    return this.locatorForOptional('.box > .start > button.back')();
  }

  /** Elements on the start side (back button and title buttons included). */
  async getStartItems(): Promise<TestElement[]> {
    return this.locatorForAll('.box > .start > *')();
  }

  /** Elements on the end side (title buttons included). */
  async getEndItems(): Promise<TestElement[]> {
    return this.locatorForAll('.box > .end > *')();
  }

  async getCenteringPolicy(): Promise<'loose' | 'strict'> {
    return (await (await this.host()).hasClass('strict')) ? 'strict' : 'loose';
  }

  /** The accessible name's source text (aria-labelledby), or null. */
  async getAccessibleName(): Promise<string | null> {
    const host = await this.host();
    const id = await host.getAttribute('aria-labelledby');
    if (!id) return null;
    const el = await this.locatorForOptional(`#${id}`)();
    return (await el?.text()) ?? null;
  }
}
