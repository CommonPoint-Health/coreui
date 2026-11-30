// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface CalendarHarnessFilters extends BaseHarnessFilters {}

/** Harness for `cpui-calendar`. */
export class CpuiCalendarHarness extends ComponentHarness {
  static hostSelector = '.cpui-calendar';

  private readonly headingEl = this.locatorFor(':scope > h2');

  static with(options: CalendarHarnessFilters = {}): HarnessPredicate<CpuiCalendarHarness> {
    return new HarnessPredicate(CpuiCalendarHarness, options);
  }

  /** Whether the bound form control shows as invalid (`aria-invalid`). */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('disabled');
  }

  /** The shown month and year ("November 2026"). */
  async getHeading(): Promise<string> {
    return (await (await this.headingEl()).text()).trim();
  }

  /** The weekday column names, long form. */
  async getDayNames(): Promise<string[]> {
    const ths = await this.locatorForAll('thead .day-name')();
    return Promise.all(ths.map(async (t) => (await t.getAttribute('abbr')) ?? ''));
  }

  /** The selected cell's full date name, or null. */
  async getSelected(): Promise<string | null> {
    const td = await this.locatorForOptional('td[aria-selected="true"]')();
    return (await td?.getAttribute('aria-label')) ?? null;
  }

  /** Every month heading shown ("December 2026"), for several months side by side. */
  async getHeadings(): Promise<string[]> {
    const hs = await this.locatorForAll(':scope > h2, .month-title')();
    return Promise.all(hs.map(async (h) => (await h.text()).trim()));
  }

  /** The full date names of every selected cell (a range selects its ends and the days between). */
  async getSelectedDays(): Promise<string[]> {
    const tds = await this.locatorForAll('td[aria-selected="true"]')();
    return Promise.all(tds.map(async (t) => (await t.getAttribute('aria-label')) ?? ''));
  }

  /** The full date names of the unavailable cells shown. */
  async getUnavailableDays(): Promise<string[]> {
    const tds = await this.locatorForAll('td.unavailable')();
    return Promise.all(tds.map(async (t) => (await t.getAttribute('aria-label')) ?? ''));
  }

  /** The cell with the tab stop: its full date name. */
  async getFocusDay(): Promise<string | null> {
    const td = await this.locatorForOptional('td[tabindex="0"]')();
    return (await td?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the day of the shown month with this number (`month`: which one, when several are shown). */
  async selectDay(day: number, month = 0): Promise<void> {
    const grids = await this.locatorForAll('table.grid')();
    const grid = grids[month];
    if (!grid) throw new Error(`No month ${month} shown.`);
    const tds = await this.locatorForAll('td.day-number:not(.other-month)')();
    for (const td of tds) {
      if ((await td.text()).trim() !== String(day)) continue;
      // Match the cell to its grid through the grid's heading.
      const label = await td.getAttribute('aria-label');
      const heading = (await this.getHeadings())[month] ?? '';
      if (!label || heading.split(' ').every((part) => label.includes(part))) return td.click();
    }
    throw new Error(`No day ${day} in the shown month.`);
  }

  /** Sends a key to the cell with the tab stop. */
  async pressKey(key: TestKey, modifiers: { shift?: boolean } = {}): Promise<void> {
    return (await this.locatorFor('td[tabindex="0"]')()).sendKeys(modifiers, key);
  }

  /** Clicks a header arrow: `previous-month`, `next-month`, `previous-year`, `next-year`. */
  async step(which: 'previous-month' | 'next-month' | 'previous-year' | 'next-year'): Promise<void> {
    const buttons = await this.locatorForAll('.header > button')();
    const i = ['previous-month', 'next-month', 'previous-year', 'next-year'].indexOf(which);
    return buttons[i]!.click();
  }
}
