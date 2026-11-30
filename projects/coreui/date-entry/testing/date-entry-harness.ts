// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';
import { CpuiCalendarHarness } from 'commonpoint-health-coreui/calendar/testing';
import { CpuiTimeEntryHarness } from 'commonpoint-health-coreui/time-entry/testing';

export interface DateEntryHarnessFilters extends BaseHarnessFilters {}

/** Types `text` into an input in place of its text, then leaves it (as a person does). */
async function retype(input: TestElement, text: string): Promise<void> {
  await input.clear();
  if (text) await input.sendKeys(text);
  await input.dispatchEvent('change');
  await input.blur();
}

/** A field with a calendar popover. */
abstract class CalendarFieldHarness extends ComponentHarness {
  private readonly documentRoot = this.documentRootLocatorFactory();

  /** The calendar of the popover `button` opens, found in the document (popovers are overlays). */
  protected async calendarFrom(button: TestElement): Promise<CpuiCalendarHarness> {
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
    return this.documentRoot.locatorFor(CpuiCalendarHarness.with({ selector: '.cpui-popover .cpui-calendar' }))();
  }

  /** Whether the value overrides an unavailable day or time (decision 0070). */
  async isOverridden(): Promise<boolean> {
    return (await this.host()).hasClass('overridden');
  }

  /** The override's description read to screen readers ("Overridden: …"), or null. */
  async getOverrideDescription(): Promise<string | null> {
    const el = await this.locatorForOptional('[id*="-override"]')();
    return el ? (await el.text()).trim() : null;
  }
}

/** Harness for `cpui-date-entry`. */
export class CpuiDateEntryHarness extends CalendarFieldHarness {
  static hostSelector = '.cpui-date-entry';

  private readonly input = this.locatorFor('.date-field > input');
  private readonly button = this.locatorFor('.date-field > button');

  static with(options: DateEntryHarnessFilters = {}): HarnessPredicate<CpuiDateEntryHarness> {
    return new HarnessPredicate(CpuiDateEntryHarness, options);
  }

  async getText(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  async getPlaceholder(): Promise<string> {
    return (await (await this.input()).getAttribute('placeholder')) ?? '';
  }

  /** Types a date and leaves the entry, so it is read. */
  async setText(text: string): Promise<void> {
    return retype(await this.input(), text);
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.input()).getProperty<boolean>('disabled');
  }

  async isCalendarOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  /** Opens the calendar (with the button) and returns its harness. */
  async openCalendar(): Promise<CpuiCalendarHarness> {
    return this.calendarFrom(await this.button());
  }

  /** Presses Escape in the open calendar. */
  async closeCalendar(): Promise<void> {
    const cal = await this.openCalendar();
    await cal.pressKey(TestKey.ESCAPE);
  }
}

/** Harness for `cpui-date-range-entry`. */
export class CpuiDateRangeEntryHarness extends CalendarFieldHarness {
  static hostSelector = '.cpui-date-range-entry';

  private readonly inputs = this.locatorForAll('.date-range-field > input');
  private readonly button = this.locatorFor('.date-range-field > button');

  static with(options: DateEntryHarnessFilters = {}): HarnessPredicate<CpuiDateRangeEntryHarness> {
    return new HarnessPredicate(CpuiDateRangeEntryHarness, options);
  }

  async getStartText(): Promise<string> {
    return (await this.inputs())[0]!.getProperty<string>('value');
  }

  async getEndText(): Promise<string> {
    return (await this.inputs())[1]!.getProperty<string>('value');
  }

  async setStartText(text: string): Promise<void> {
    return retype((await this.inputs())[0]!, text);
  }

  async setEndText(text: string): Promise<void> {
    return retype((await this.inputs())[1]!, text);
  }

  /** Whether the start / end input is marked invalid. */
  async getInvalidEnds(): Promise<{ start: boolean; end: boolean }> {
    const [start, end] = await this.inputs();
    return {
      start: (await start!.getAttribute('aria-invalid')) === 'true',
      end: (await end!.getAttribute('aria-invalid')) === 'true',
    };
  }

  async isCalendarOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async openCalendar(): Promise<CpuiCalendarHarness> {
    return this.calendarFrom(await this.button());
  }
}

/** Harness for `cpui-date-time-entry`. */
export class CpuiDateTimeEntryHarness extends ComponentHarness {
  static hostSelector = '.cpui-date-time-entry';

  /** The date part. */
  readonly getDateEntry = this.locatorFor(CpuiDateEntryHarness);
  /** The time part. */
  readonly getTimeEntry = this.locatorFor(CpuiTimeEntryHarness);
  private readonly zone = this.locatorForOptional('.date-time-group > .cpui-badge');
  private readonly facility = this.locatorForOptional('.facility-time');

  static with(options: DateEntryHarnessFilters = {}): HarnessPredicate<CpuiDateTimeEntryHarness> {
    return new HarnessPredicate(CpuiDateTimeEntryHarness, options);
  }

  /** The zone's abbreviation shown beside the time ("PST"), or null. */
  async getZone(): Promise<string | null> {
    const z = await this.zone();
    return z ? (await z.text()).trim() : null;
  }

  /** Whether the zone is drawn as differing from the facility's. */
  async isZoneDifferent(): Promise<boolean> {
    const z = await this.zone();
    return !!z && (await z.hasClass('warning'));
  }

  /** Whether the value overrides an unavailable day, time or range (decision 0070). */
  async isOverridden(): Promise<boolean> {
    return (await this.host()).hasClass('overridden');
  }

  /** The time in the facility's zone ("8:45 AM facility time"), or null. */
  async getFacilityTime(): Promise<string | null> {
    const f = await this.facility();
    return f ? (await f.text()).trim() : null;
  }
}
