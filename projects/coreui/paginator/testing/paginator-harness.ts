// SPDX-License-Identifier: LGPL-3.0-or-later
import { ComponentHarness } from '@angular/cdk/testing';
import { CpuiDropdownHarness } from 'commonpoint-health-coreui/dropdown/testing';

/** Harness for `cpui-paginator`. */
export class CpuiPaginatorHarness extends ComponentHarness {
  static hostSelector = '.cpui-paginator';

  private readonly previous = this.locatorFor('.cpui-paginator-previous');
  private readonly next = this.locatorFor('.cpui-paginator-next');
  private readonly pageButtons = this.locatorForAll('.cpui-paginator-page, .cpui-paginator-gap');
  private readonly current = this.locatorForOptional('[aria-current="page"]');
  private readonly status = this.locatorForOptional('.cpui-paginator-status');
  private readonly rangeEl = this.locatorForOptional('.cpui-paginator-range');
  private readonly sizeDropdown = this.locatorForOptional(CpuiDropdownHarness);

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
    for (const b of await this.locatorForAll('.cpui-paginator-page')()) {
      if (Number((await b.text()).replace(/\D/g, '')) === page) return b.click();
    }
    throw new Error(`Page ${page} is not shown`);
  }

  /** The rows-per-page dropdown, or null when it is hidden. */
  async getPageSizeDropdown(): Promise<CpuiDropdownHarness | null> {
    return this.sizeDropdown();
  }
}
