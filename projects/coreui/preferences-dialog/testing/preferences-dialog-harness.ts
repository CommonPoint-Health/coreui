// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiActionRowHarness } from 'commonpoint-health-coreui/list/testing';
import { CpuiPreferencesPageHarness } from 'commonpoint-health-coreui/preferences/testing';

export interface PreferencesDialogHarnessFilters extends BaseHarnessFilters {
  /** The dialog's title (its accessible name). */
  title?: string | RegExp;
}

/** A search result: the row's title, and its page and group. */
export interface PreferencesSearchResult {
  title: string;
  location: string;
}

/**
 * Harness for an open `cpui-preferences-dialog`. It lives in the CDK overlay
 * container: load it with `TestbedHarnessEnvironment.documentRootLoader`.
 */
export class CpuiPreferencesDialogHarness extends ComponentHarness {
  static hostSelector = '.cpui-dialog-host:has(.cpui-preferences-dialog)';

  private readonly searchButton = this.locatorForOptional('.cpui-toolbar-view.root .search-button');
  private readonly searchField = this.locatorForOptional('.cpui-toolbar-view.root .search input');
  private readonly tabLabels = this.locatorForAll('.cpui-view-switcher [role="tab"] .label');
  private readonly visiblePanel = this.locatorForOptional('.cpui-toolbar-view.pages .cpui-view-stack-page:not([hidden])');
  private readonly switcherBar = this.locatorForOptional('.cpui-toolbar-view.pages .cpui-view-switcher-bar');
  private readonly topSwitcher = this.locatorForOptional('.cpui-toolbar-view.root .cpui-header-bar .cpui-view-switcher');
  private readonly results = this.locatorForAll(CpuiActionRowHarness.with({ ancestor: '.search-results' }));
  private readonly noResults = this.locatorForOptional('.no-results');

  static with(options: PreferencesDialogHarnessFilters = {}): HarnessPredicate<CpuiPreferencesDialogHarness> {
    return new HarnessPredicate(CpuiPreferencesDialogHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.host()).getAttribute('aria-label')) ?? '';
  }

  /** The pages' titles, in order. */
  async getPageTitles(): Promise<string[]> {
    const pages = await this.locatorForAll('.cpui-toolbar-view.pages .cpui-view-stack-page')();
    return Promise.all(pages.map(async (p) => (await p.getAttribute('aria-label')) ?? ''));
  }

  /** The shown page. */
  async getVisiblePage(): Promise<CpuiPreferencesPageHarness | null> {
    const panel = await this.visiblePanel();
    if (!panel) return null;
    return this.locatorForOptional(CpuiPreferencesPageHarness.with({ ancestor: '.cpui-view-stack-page:not([hidden])' }))();
  }

  /** Shows the page with this title through a view switcher (the header bar's or the bottom bar's). */
  async selectPage(title: string): Promise<void> {
    const labels = await this.tabLabels();
    const texts = await Promise.all(labels.map((l) => l.text()));
    const label = labels[texts.indexOf(title)];
    if (!label) throw new Error(`cpui-preferences-dialog: no view switcher tab "${title}".`);
    await label.click();
  }

  /** Whether the view switcher is in the header bar (wide) rather than in the bottom bar (narrow). */
  async hasHeaderSwitcher(): Promise<boolean> {
    return !!(await this.topSwitcher());
  }

  /** Whether the bottom view switcher bar is shown. */
  async isSwitcherBarRevealed(): Promise<boolean> {
    const bar = await this.switcherBar();
    return !!bar && !(await bar.getProperty<boolean>('hidden'));
  }

  /** Whether the search button is there (`searchEnabled`). */
  async isSearchEnabled(): Promise<boolean> {
    return !!(await this.searchButton());
  }

  async isSearchActive(): Promise<boolean> {
    return !!(await this.searchField());
  }

  /** Opens the search with its button, if it is closed. */
  async openSearch(): Promise<void> {
    if (await this.isSearchActive()) return;
    const button = await this.searchButton();
    if (!button) throw new Error('cpui-preferences-dialog: search is not enabled.');
    await button.click();
  }

  /** Opens the search and types `text` into it (replacing what was there). */
  async search(text: string): Promise<void> {
    await this.openSearch();
    const field = await this.searchField();
    await field!.clear();
    if (text) await field!.sendKeys(text);
    // CpuiSearchEntry waits 150 ms (GtkSearchEntry:search-delay).
    await new Promise((r) => setTimeout(r, 200));
    await this.forceStabilize();
  }

  /** Presses Escape in the search field. */
  async closeSearch(): Promise<void> {
    const field = await this.searchField();
    await field?.sendKeys(TestKey.ESCAPE);
  }

  /** The search results as shown. */
  async getResults(): Promise<PreferencesSearchResult[]> {
    const rows = await this.results();
    return Promise.all(rows.map(async (r) => ({ title: await r.getTitle(), location: await r.getSubtitle() })));
  }

  /** Whether the search shows "No Results Found". */
  async hasNoResults(): Promise<boolean> {
    return !!(await this.noResults());
  }

  /** Activates the search result at this index. */
  async activateResult(index: number): Promise<void> {
    const row = (await this.results())[index];
    if (!row) throw new Error(`cpui-preferences-dialog: no search result ${index}.`);
    await row.click();
  }
}
