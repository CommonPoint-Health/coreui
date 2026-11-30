// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CpuiFormField } from 'commonpoint-health-coreui/form-field';
import { CpuiFormFieldHarness } from 'commonpoint-health-coreui/form-field/testing';
import type { CpuiDateRange } from 'commonpoint-health-coreui/calendar';
import { CpuiDateEntry } from './date-entry';
import { datePlaceholder, formatDate, parseDate, type CpuiDateOverride } from './date-format';
import { CpuiDateRangeEntry } from './date-range-entry';
import { CpuiDateTimeEntry, instantOf, wallClock, type CpuiDateTimeOverride, type CpuiDateTimeRange } from './date-time-entry';
import { CpuiDateEntryHarness, CpuiDateRangeEntryHarness, CpuiDateTimeEntryHarness } from './testing/date-entry-harness';

const HOLIDAYS: CpuiDateRange[] = [
  { start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), reason: 'the clinic is closed for the holiday' },
  { start: new Date(2026, 11, 12), end: new Date(2026, 11, 13) },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDateEntry, ReactiveFormsModule],
  template: `<cpui-date-entry aria-label="Appointment date" [min]="min" [unavailable]="holidays" [today]="today" [formControl]="date" />`,
})
class DateHost {
  readonly min = new Date(2026, 10, 24);
  readonly today = new Date(2026, 10, 24);
  readonly holidays = HOLIDAYS;
  readonly date = new FormControl<Date | null>(new Date(2026, 11, 9));
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDateRangeEntry],
  template: `<cpui-date-range-entry aria-label="Leave" [unavailable]="holidays" [today]="today" [(value)]="range" [invalid]="invalid()" />`,
})
class RangeHost {
  readonly invalid = signal(false);
  readonly today = new Date(2026, 11, 1);
  readonly holidays = HOLIDAYS;
  readonly range = signal<CpuiDateRange | null>({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiDateTimeEntry, ReactiveFormsModule],
  template: `
    <cpui-date-time-entry aria-label="Procedure start" [timeZone]="zone()" facilityTimeZone="America/Los_Angeles"
                         [unavailable]="surgery" [unavailableDates]="holidays" [formControl]="start" [invalid]="invalid()" />
  `,
})
class DateTimeHost {
  readonly invalid = signal(false);
  readonly zone = signal('America/Los_Angeles');
  readonly holidays = HOLIDAYS;
  // 9 December 2026, 13:00–15:00 in Los Angeles (UTC−8).
  readonly surgery: CpuiDateTimeRange[] = [
    { start: new Date(Date.UTC(2026, 11, 9, 21)), end: new Date(Date.UTC(2026, 11, 9, 23)), reason: 'provider in surgery' },
  ];
  readonly start = new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 9, 18))); // 10:00 in Los Angeles
}

function setup<T>(type: new () => T, locale = 'en-US') {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
}

describe('date format', () => {
  it('reads and writes the locale numeric date', () => {
    expect(datePlaceholder('en-US')).toBe('MM/DD/YYYY');
    expect(datePlaceholder('de')).toBe('DD.MM.YYYY');
    expect(formatDate(new Date(2026, 11, 9), 'en-US')).toBe('12/09/2026');
    expect(parseDate('12/9/2026', 'en-US')).toEqual(new Date(2026, 11, 9));
    expect(parseDate('9.12.26', 'de')).toEqual(new Date(2026, 11, 9));
    expect(parseDate('2026-12-09', 'en-GB')).toEqual(new Date(2026, 11, 9));
    expect(parseDate('٠٩/١٢/٢٠٢٦', 'en-GB')).toEqual(new Date(2026, 11, 9));
    expect(parseDate('02/30/2026', 'en-US')).toBeNull();
    expect(parseDate('soon', 'en-US')).toBeNull();
  });
});

describe('CpuiDateEntry', () => {
  it('shows the value in the locale pattern and reads typed dates', async () => {
    const { host, loader } = setup(DateHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    expect(await entry.getText()).toBe('12/09/2026');
    expect(await entry.getPlaceholder()).toBe('MM/DD/YYYY');
    await entry.setText('12/10/2026');
    expect(host.date.value).toEqual(new Date(2026, 11, 10));
    await entry.setText('');
    expect(host.date.value).toBeNull();
    expect(host.date.valid).toBe(true);
  });

  it('keeps text that is no date and reports it', async () => {
    const { host, loader } = setup(DateHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    await entry.setText('12/40/2026');
    expect(host.date.value).toBeNull();
    expect(await entry.getText()).toBe('12/40/2026');
    expect(host.date.errors?.['cpuiDateParse'].message).toBe('Enter a date as MM/DD/YYYY');
    expect(await entry.isInvalid()).toBe(true);
  });

  it('keeps an unavailable or too early date and makes it invalid', async () => {
    const { host, loader } = setup(DateHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    await entry.setText('12/25/2026');
    expect(host.date.value).toEqual(new Date(2026, 11, 25));
    expect(host.date.errors?.['cpuiDateUnavailable'].message).toBe('Dec 25 is unavailable; the clinic is closed for the holiday');
    await entry.setText('11/02/2026');
    expect(host.date.errors?.['cpuiDateMin'].message).toBe('Choose a date on or after Nov 24, 2026');
    await entry.setText('12/12/2026');
    expect(host.date.errors?.['cpuiDateUnavailable'].message).toBe('Dec 12 is unavailable');
  });

  it('opens the calendar on the value, chooses a day and closes', async () => {
    const { host, loader } = setup(DateHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    const calendar = await entry.openCalendar();
    expect(await entry.isCalendarOpen()).toBe(true);
    expect(await calendar.getHeading()).toBe('December 2026');
    expect(await calendar.getFocusDay()).toBe('Wednesday, December 9, 2026');
    expect(await calendar.getUnavailableDays()).toContain('Friday, December 25, 2026');
    await calendar.pressKey(TestKey.RIGHT_ARROW);
    await calendar.pressKey(TestKey.ENTER);
    expect(host.date.value).toEqual(new Date(2026, 11, 10));
    expect(await entry.isCalendarOpen()).toBe(false);
    expect(await entry.getText()).toBe('12/10/2026');
  });

  it('follows disabled from forms', async () => {
    const { host, fixture, loader } = setup(DateHost);
    host.date.disable();
    fixture.detectChanges();
    expect(await (await loader.getHarness(CpuiDateEntryHarness)).isDisabled()).toBe(true);
  });
});

describe('CpuiDateRangeEntry', () => {
  it('shows both ends and reads typed ends', async () => {
    const { host, loader } = setup(RangeHost);
    const entry = await loader.getHarness(CpuiDateRangeEntryHarness);
    expect(await entry.getStartText()).toBe('12/08/2026');
    expect(await entry.getEndText()).toBe('12/18/2026');
    await entry.setEndText('12/22/2026');
    expect(host.range()).toEqual({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 22) });
  });

  it('reports an end before the start, and an unavailable end', async () => {
    const { fixture, host, loader } = setup(RangeHost);
    const entry = await loader.getHarness(CpuiDateRangeEntryHarness);
    const component = fixture.debugElement.children[0]!.componentInstance as CpuiDateRangeEntry;
    await entry.setStartText('12/18/2026');
    await entry.setEndText('12/08/2026');
    expect(component.errors()?.cpuiDateRangeOrder?.message).toBe('The end date is before the start date');
    expect(await entry.getInvalidEnds()).toEqual({ start: true, end: true });
    await entry.setStartText('12/08/2026');
    await entry.setEndText('12/25/2026');
    expect(component.errors()?.cpuiDateUnavailable?.message).toContain('Dec 25 is unavailable');
    expect(await entry.getInvalidEnds()).toEqual({ start: false, end: true });
    // A range may span unavailable days (12 and 13 December) when neither end is one.
    await entry.setEndText('12/18/2026');
    expect(component.errors()).toBeNull();
    expect(host.range()?.end).toEqual(new Date(2026, 11, 18));
  });

  it('marks both ends with invalid', async () => {
    const { host, fixture, loader } = setup(RangeHost);
    const range = await loader.getHarness(CpuiDateRangeEntryHarness);
    expect(await range.getInvalidEnds()).toEqual({ start: false, end: false });
    host.invalid.set(true);
    fixture.detectChanges();
    expect(await range.getInvalidEnds()).toEqual({ start: true, end: true });
  });

  it('chooses a range in the two-month calendar', async () => {
    const { host, loader } = setup(RangeHost);
    const entry = await loader.getHarness(CpuiDateRangeEntryHarness);
    const calendar = await entry.openCalendar();
    expect(await calendar.getHeadings()).toEqual(['December 2026', 'January 2027']);
    await calendar.selectDay(28);
    expect(await entry.getStartText()).toBe('12/28/2026');
    expect(await entry.getEndText()).toBe('');
    await calendar.selectDay(4, 1);
    expect(host.range()).toEqual({ start: new Date(2026, 11, 28), end: new Date(2027, 0, 4) });
    expect(await entry.isCalendarOpen()).toBe(false);
  });
});

describe('CpuiDateTimeEntry', () => {
  it('converts between wall clock and instants in a zone', () => {
    const instant = instantOf(new Date(2026, 11, 9), 13 * 60, 'America/New_York');
    expect(instant.toISOString()).toBe('2026-12-09T18:00:00.000Z');
    const wall = wallClock(instant, 'America/Los_Angeles');
    expect(wall.day).toEqual(new Date(2026, 11, 9));
    expect(wall.minutes).toBe(10 * 60);
  });

  it('shows the date and time in the zone, with its abbreviation', async () => {
    const { loader } = setup(DateTimeHost);
    const entry = await loader.getHarness(CpuiDateTimeEntryHarness);
    expect(await (await entry.getDateEntry()).getText()).toBe('12/09/2026');
    expect(await (await entry.getTimeEntry()).getSegmentTexts()).toEqual(['10', '00', 'AM']);
    expect(await entry.getZone()).toBe('PST');
    expect(await entry.isZoneDifferent()).toBe(false);
    expect(await entry.getFacilityTime()).toBeNull();
  });

  it('sets the instant from the parts and checks unavailable date-times', async () => {
    const { host, loader } = setup(DateTimeHost);
    const entry = await loader.getHarness(CpuiDateTimeEntryHarness);
    const time = await entry.getTimeEntry();
    await time.pressKeys('period', TestKey.UP_ARROW); // 10:00 PM
    await time.typeInto('hour', '1'); // 1:00 PM… the 1 may be the start of 10–12
    await time.pressKeys('minute', TestKey.UP_ARROW); // 1:01 PM
    expect(host.start.value?.toISOString()).toBe('2026-12-09T21:01:00.000Z');
    expect(host.start.errors?.['cpuiDateTimeUnavailable'].message).toMatch(/^Dec 9, 1:00\s*–\s*3:00\sPM is unavailable; provider in surgery$/);
    await time.typeInto('hour', '03');
    expect(host.start.valid).toBe(true);
  });

  it('marks the zone and shows facility time when the zone differs', async () => {
    const { fixture, host, loader } = setup(DateTimeHost);
    host.zone.set('America/New_York');
    fixture.detectChanges();
    const entry = await loader.getHarness(CpuiDateTimeEntryHarness);
    expect(await entry.getZone()).toBe('EST');
    expect(await entry.isZoneDifferent()).toBe(true);
    expect(await entry.getFacilityTime()).toMatch(/^10:00\sAM facility time$/);
    // The same instant, shown in New York.
    expect(await (await entry.getTimeEntry()).getSegmentTexts()).toEqual(['01', '00', 'PM']);
  });

  it('marks the time with invalid', async () => {
    const { host, fixture, loader } = setup(DateTimeHost);
    const time = await (await loader.getHarness(CpuiDateTimeEntryHarness)).getTimeEntry();
    expect(await time.isInvalid()).toBe(false);
    host.invalid.set(true);
    fixture.detectChanges();
    expect(await time.isInvalid()).toBe(true);
  });

  it('is incomplete with a date and no time', async () => {
    const { host, loader } = setup(DateTimeHost);
    const entry = await loader.getHarness(CpuiDateTimeEntryHarness);
    await (await entry.getTimeEntry()).pressKeys('minute', TestKey.BACKSPACE);
    expect(host.start.value).toBeNull();
    expect(host.start.errors?.['cpuiDateTimeIncomplete'].message).toBe('Enter a time');
  });
});

describe('overrides (decision 0070)', () => {
  @Component({
    imports: [CpuiDateEntry, ReactiveFormsModule],
    template: `<cpui-date-entry aria-label="Appointment date" allowOverride [min]="min" [unavailable]="holidays" [today]="today"
                               [formControl]="date" (overrideChanged)="overrides.push($event)" />`,
  })
  class OverrideHost {
    readonly min = new Date(2026, 10, 24);
    readonly today = new Date(2026, 10, 24);
    readonly holidays = HOLIDAYS;
    readonly date = new FormControl<Date | null>(new Date(2026, 11, 9));
    readonly overrides: (CpuiDateOverride | null)[] = [];
  }

  @Component({
    imports: [CpuiDateEntry, CpuiFormField, ReactiveFormsModule],
    template: `
      <cpui-form-field label="Appointment date">
        <cpui-date-entry allowOverride [unavailable]="holidays" [formControl]="date" />
      </cpui-form-field>`,
  })
  class FieldHost {
    readonly holidays = HOLIDAYS;
    readonly date = new FormControl<Date | null>(null);
  }

  function entryOf(fixture: ComponentFixture<unknown>) {
    return fixture.debugElement.query(By.directive(CpuiDateEntry)).componentInstance as CpuiDateEntry;
  }

  it('starts as an error; a confirmed override is valid, a warning, and reported', async () => {
    const { fixture, host, loader } = setup(OverrideHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    const component = entryOf(fixture);
    await entry.setText('12/25/2026');
    expect(host.date.errors?.['cpuiDateUnavailable'].message).toBe('Dec 25 is unavailable; the clinic is closed for the holiday');
    expect(await entry.isInvalid()).toBe(true);
    expect(await entry.isOverridden()).toBe(false);
    expect(component.overrideNeeded()).toBe('Dec 25 is unavailable; the clinic is closed for the holiday');
    expect(host.overrides).toEqual([]);

    component.confirmOverride();
    fixture.detectChanges();
    expect(host.date.valid).toBe(true);
    expect(await entry.isInvalid()).toBe(false);
    expect(await entry.isOverridden()).toBe(true);
    expect(component.overrideNeeded()).toBeNull();
    expect(await entry.getOverrideDescription()).toBe('Overriding: Dec 25 is unavailable; the clinic is closed for the holiday');
    const field = fixture.nativeElement.querySelector('.date-field') as HTMLElement;
    expect(field.classList.contains('warning')).toBe(true);
    expect(host.overrides.at(-1)?.message).toBe('Dec 25 is unavailable; the clinic is closed for the holiday');

    // Another unavailable day needs its own confirmation.
    await entry.setText('12/12/2026');
    expect(host.date.errors?.['cpuiDateUnavailable']).toBeTruthy();
    expect(await entry.isOverridden()).toBe(false);
    expect(host.overrides.at(-1)).toBeNull();
    // min stays a hard limit.
    await entry.setText('11/02/2026');
    expect(host.date.errors?.['cpuiDateMin']).toBeTruthy();
    expect(component.overrideNeeded()).toBeNull();
  });

  it('lets the calendar choose an unavailable day, named unavailable', async () => {
    const { host, loader } = setup(OverrideHost);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    const calendar = await entry.openCalendar();
    expect(await calendar.getUnavailableDays()).toContain('Friday, December 25, 2026, unavailable: the clinic is closed for the holiday');
    await calendar.selectDay(25);
    expect(host.date.value).toEqual(new Date(2026, 11, 25));
    expect(host.date.errors?.['cpuiDateUnavailable']).toBeTruthy();
  });

  it('offers the override in the form field, then shows it as a warning with undo', async () => {
    const { fixture, host, loader } = setup(FieldHost);
    const field = await loader.getHarness(CpuiFormFieldHarness);
    const entry = await loader.getHarness(CpuiDateEntryHarness);
    await entry.setText('12/25/2026');
    expect(await field.getError()).toBe('Dec 25 is unavailable; the clinic is closed for the holiday');
    expect(await field.canOverride()).toBe(true);

    await field.override();
    expect(host.date.valid).toBe(true);
    expect(await field.getError()).toBeNull();
    expect(await field.getOverrideWarning()).toBe('Overriding: Dec 25 is unavailable; the clinic is closed for the holiday');
    expect(await entry.isOverridden()).toBe(true);
    // The field describes the override; the entry adds no description of its own.
    expect(await entry.getOverrideDescription()).toBeNull();
    const input = fixture.nativeElement.querySelector('.date-field input') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')).toMatch(/cpui-form-field-warning-/);
    expect(document.activeElement).toBe(input);

    await field.undoOverride();
    expect(host.date.errors?.['cpuiDateUnavailable']).toBeTruthy();
    expect(await field.canOverride()).toBe(true);
  });

  it('overrides either end of a range once confirmed', async () => {
    @Component({
      imports: [CpuiDateRangeEntry],
      template: `<cpui-date-range-entry aria-label="Leave" allowOverride [unavailable]="holidays" [(value)]="range" />`,
    })
    class RangeOverrideHost {
      readonly holidays = HOLIDAYS;
      readonly range = signal<CpuiDateRange | null>({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 25) });
    }
    const { fixture, loader } = setup(RangeOverrideHost);
    const entry = await loader.getHarness(CpuiDateRangeEntryHarness);
    const component = fixture.debugElement.query(By.directive(CpuiDateRangeEntry)).componentInstance as CpuiDateRangeEntry;
    expect(component.errors()?.cpuiDateUnavailable).toBeTruthy();
    expect(component.overrideNeeded()).toContain('Dec 25 is unavailable');
    component.confirmOverride();
    expect(component.errors()).toBeNull();
    expect(component.override()?.start).toBeNull();
    expect(component.override()?.end?.message).toContain('Dec 25 is unavailable');
    expect(await entry.isOverridden()).toBe(true);
  });

  it('overrides an unavailable date-time range once confirmed', async () => {
    @Component({
      imports: [CpuiDateTimeEntry, ReactiveFormsModule],
      template: `<cpui-date-time-entry aria-label="Procedure start" timeZone="America/Los_Angeles" allowOverride
                                      [unavailable]="surgery" [formControl]="start" (overrideChanged)="last = $event" />`,
    })
    class DateTimeOverrideHost {
      readonly surgery = new DateTimeHost().surgery;
      readonly start = new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 9, 21, 30))); // 1:30 PM, in surgery
      last: CpuiDateTimeOverride | null = null;
    }
    const { fixture, host, loader } = setup(DateTimeOverrideHost);
    const entry = await loader.getHarness(CpuiDateTimeEntryHarness);
    const component = fixture.debugElement.query(By.directive(CpuiDateTimeEntry)).componentInstance as CpuiDateTimeEntry;
    expect(host.start.valid).toBe(false);
    expect(component.overrideNeeded()).toMatch(/provider in surgery$/);
    component.confirmOverride();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.start.valid).toBe(true);
    expect(await entry.isOverridden()).toBe(true);
    expect(host.last?.range?.message).toMatch(/provider in surgery$/);
  });
});
