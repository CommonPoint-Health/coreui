// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness } from '@angular/cdk/testing';
import { AdwDropdownHarness } from 'adwaita-clinical/dropdown/testing';

/** Harness for `adw-paginator`. */
export class AdwPaginatorHarness extends ComponentHarness {
  static hostSelector = '.adw-paginator';

  private readonly previous = this.locatorFor('.adw-paginator-previous');
  private readonly next = this.locatorFor('.adw-paginator-next');
  private readonly pageButtons = this.locatorForAll('.adw-paginator-page, .adw-paginator-gap');
  private readonly current = this.locatorForOptional('[aria-current="page"]');
  private readonly status = this.locatorForOptional('.adw-paginator-status');
  private readonly rangeEl = this.locatorForOptional('.adw-paginator-range');
  private readonly sizeDropdown = this.locatorForOptional(AdwDropdownHarness);

  /** The current page number. */
  async getPage(): Promise<number> {
    const current = await this.current();
    if (current) return Number((await current.text()).replace(/\D/g, ''));
    const status = (await (await this.status())?.text()) ?? '';
    return Number(status.match(/\d+/)?.[0] ?? NaN);
  }

  /** The page buttons and gaps as shown ("1", "…", "12"). Empty in the compact layout. */
  async getPageItems(): Promise<string[]> {
    return Promise.all((await this.pageButtons()).map((b) => b.text()));
  }

  /** The range label ("26–50 of 312"), or null in the compact layout. */
  async getRangeLabel(): Promise<string | null> {
    return (await (await this.rangeEl())?.text()) ?? null;
  }

  async goToPreviousPage(): Promise<void> {
    return (await this.previous()).click();
  }

  async goToNextPage(): Promise<void> {
    return (await this.next()).click();
  }

  async isPreviousDisabled(): Promise<boolean> {
    return (await this.previous()).getProperty<boolean>('disabled');
  }

  async isNextDisabled(): Promise<boolean> {
    return (await this.next()).getProperty<boolean>('disabled');
  }

  /** Clicks a page button by number. */
  async goToPage(page: number): Promise<void> {
    for (const b of await this.locatorForAll('.adw-paginator-page')()) {
      if (Number((await b.text()).replace(/\D/g, '')) === page) return b.click();
    }
    throw new Error(`Page ${page} is not shown`);
  }

  /** The rows-per-page dropdown, or null when it is hidden. */
  async getPageSizeDropdown(): Promise<AdwDropdownHarness | null> {
    return this.sizeDropdown();
  }
}
