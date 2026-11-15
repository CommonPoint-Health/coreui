// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface CalendarHarnessFilters extends BaseHarnessFilters {}

/** Harness for `adw-calendar`. */
export class AdwCalendarHarness extends ComponentHarness {
  static hostSelector = '.adw-calendar';

  private readonly headingEl = this.locatorFor('.header > h2');

  static with(options: CalendarHarnessFilters = {}): HarnessPredicate<AdwCalendarHarness> {
    return new HarnessPredicate(AdwCalendarHarness, options);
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

  /** The cell with the tab stop: its full date name. */
  async getFocusDay(): Promise<string | null> {
    const td = await this.locatorForOptional('td[tabindex="0"]')();
    return (await td?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the day of the shown month with this number. */
  async selectDay(day: number): Promise<void> {
    for (const td of await this.locatorForAll('td.day-number:not(.other-month)')()) {
      if ((await td.text()).trim() === String(day)) return td.click();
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
