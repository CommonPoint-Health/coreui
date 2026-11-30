// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, input, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import type { CpuiDateRange } from 'commonpoint-health-coreui/calendar';
import { CpuiFormField } from 'commonpoint-health-coreui/form-field';
import type { CpuiTimeRange } from 'commonpoint-health-coreui/time-entry';
import { CpuiDateEntry } from './date-entry';
import { CpuiDateRangeEntry } from './date-range-entry';
import { CpuiDateTimeEntry, type CpuiDateTimeRange } from './date-time-entry';

// Fixed dates: screenshots must not change with the real today.
const TODAY = new Date(2026, 10, 24);
const MIN = new Date(2026, 10, 24);
const MAX = new Date(2027, 5, 30);

/** Weekends from November 2026 to June 2027, and the clinic's holidays. */
function closedDays(): CpuiDateRange[] {
  const out: CpuiDateRange[] = [];
  for (let d = new Date(2026, 10, 7); d < MAX; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) {
    out.push({ start: d, end: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), reason: 'the clinic is closed on weekends' });
  }
  out.push({ start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), reason: 'the clinic is closed for the holiday' });
  out.push({ start: new Date(2027, 0, 1), end: new Date(2027, 0, 1), reason: 'the clinic is closed for the holiday' });
  return out;
}
const CLOSED = closedDays();
/** The clinic is closed 6:00 PM–7:00 AM. */
const NIGHTS: CpuiTimeRange[] = [{ start: 18 * 60, end: 7 * 60, reason: 'the clinic is closed' }];
/** 9 December 2026, 1:00–3:00 PM in Los Angeles (UTC−8). */
const SURGERY: CpuiDateTimeRange[] = [
  { start: new Date(Date.UTC(2026, 11, 9, 21)), end: new Date(Date.UTC(2026, 11, 9, 23)), reason: 'provider in surgery' },
];

const imports = [CpuiDateEntry, CpuiDateRangeEntry, CpuiDateTimeEntry, CpuiFormField, ReactiveFormsModule];

/** Entries whose errors show on render, for screenshots of every state. */
@Component({
  selector: 'cpui-story-date-states',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 24px">
      <cpui-form-field label="Empty"><cpui-date-entry [formControl]="empty" /></cpui-form-field>
      <cpui-form-field label="Unavailable value typed">
        <cpui-date-entry [min]="min" [unavailable]="closed" [formControl]="holiday" />
      </cpui-form-field>
      <cpui-form-field label="Before minimum"><cpui-date-entry [min]="min" [formControl]="early" /></cpui-form-field>
      <cpui-form-field label="Disabled"><cpui-date-entry [formControl]="locked" /></cpui-form-field>
      <cpui-form-field label="Read-only"><cpui-date-entry readonly [formControl]="signed" /></cpui-form-field>
      <cpui-form-field label="Range: end before start"><cpui-date-range-entry [formControl]="backwards" /></cpui-form-field>
      <cpui-form-field label="Range: disabled"><cpui-date-range-entry [formControl]="lockedRange" /></cpui-form-field>
      <cpui-form-field label="Range: read-only"><cpui-date-range-entry readonly [formControl]="signedRange" /></cpui-form-field>
      <cpui-form-field label="Date and time: disabled">
        <cpui-date-time-entry timeZone="America/Los_Angeles" [formControl]="lockedStart" />
      </cpui-form-field>
      <cpui-form-field label="Date and time: read-only">
        <cpui-date-time-entry timeZone="America/Los_Angeles" readonly [formControl]="signedStart" />
      </cpui-form-field>
    </div>
  `,
})
class DateStates {
  protected readonly min = MIN;
  protected readonly closed = CLOSED;
  protected readonly empty = new FormControl<Date | null>(null);
  protected readonly holiday = new FormControl<Date | null>(new Date(2026, 11, 25));
  protected readonly early = new FormControl<Date | null>(new Date(2026, 10, 2));
  protected readonly locked = new FormControl<Date | null>({ value: new Date(2026, 11, 9), disabled: true });
  protected readonly backwards = new FormControl<CpuiDateRange | null>({ start: new Date(2026, 11, 18), end: new Date(2026, 11, 8) });
  protected readonly signed = new FormControl<Date | null>(new Date(2026, 11, 9));
  protected readonly lockedRange = new FormControl<CpuiDateRange | null>({
    value: { start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) },
    disabled: true,
  });
  protected readonly signedRange = new FormControl<CpuiDateRange | null>({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) });
  protected readonly lockedStart = new FormControl<Date | null>({ value: new Date(Date.UTC(2026, 11, 9, 18)), disabled: true });
  protected readonly signedStart = new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 9, 18)));

  constructor() {
    afterNextRender(() => [this.holiday, this.early, this.backwards].forEach((c) => c.markAsTouched()));
  }
}

/** A date entry or date range entry with its calendar open on render. */
@Component({
  selector: 'cpui-story-date-calendar-open',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (range()) {
      <cpui-date-range-entry aria-label="Leave of absence" [today]="today" [unavailable]="closed" [value]="leave" />
    } @else {
      <cpui-date-entry aria-label="Appointment date" [today]="today" [min]="min" [max]="max" [unavailable]="closed" [value]="date" />
    }
  `,
})
class DateCalendarOpen {
  readonly range = input(false);
  protected readonly today = TODAY;
  protected readonly min = MIN;
  protected readonly max = MAX;
  protected readonly closed = CLOSED;
  protected readonly date = new Date(2026, 11, 9);
  protected readonly leave: CpuiDateRange = { start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) };
  private readonly single = viewChild(CpuiDateEntry);
  private readonly multi = viewChild(CpuiDateRangeEntry);

  constructor() {
    afterNextRender(() => (this.single() ?? this.multi())?.openCalendar());
  }
}

const meta: Meta<CpuiDateEntry> = {
  title: 'Controls/Date Entry',
  component: CpuiDateEntry,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...imports, DateStates, DateCalendarOpen] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/date-entry` (decision 0065). `cpui-date-entry`: a date typed in the locale\'s ' +
          'numeric form (any separator, or ISO; read on leaving the entry or Enter) or chosen in a calendar popover ' +
          '(the button or Alt+Down; APG Date Picker Dialog). Value: a `Date` at local midnight. `min`, `max`, ' +
          '`unavailable` (`CpuiDateRange[]`, whole days, optional `reason`): drawn in the calendar, and a typed date ' +
          'outside them is kept and invalid (`cpuiDateParse`, `cpuiDateMin`, `cpuiDateMax`, `cpuiDateUnavailable`, each ' +
          'with a `message` that `cpui-form-field` shows). `cpui-date-range-entry`: two dates and a two-month range ' +
          'calendar, value `CpuiDateRange`; ends may not be unavailable, the range may span such days ' +
          '(`cpuiDateRangeOrder`, `cpuiDateRangeIncomplete`). `cpui-date-time-entry`: a date entry and a time entry ' +
          '(`datetime-local`), value a `Date`; `timeZone` (IANA, `@date-fns/tz`) with its abbreviation, ' +
          '`facilityTimeZone` (warning colour and the facility time when it differs), `unavailable` ' +
          '(`CpuiDateTimeRange[]`, end exclusive), `unavailableDates`, `unavailableTimes`. Angular forms. Harnesses: ' +
          '`commonpoint-health-coreui/date-entry/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiDateEntry>;

export const Interactive: Story = {
  render: () => ({
    props: { closed: CLOSED, min: MIN, max: MAX, today: TODAY, date: new FormControl<Date | null>(new Date(2026, 11, 9)) },
    template: `
      <div class="background" style="padding: 24px 24px 360px; max-inline-size: 24rem">
        <cpui-form-field label="Appointment date" description="Weekdays only">
          <cpui-date-entry [min]="min" [max]="max" [today]="today" [unavailable]="closed" [formControl]="date" />
        </cpui-form-field>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px; max-inline-size: 52rem"><cpui-story-date-states /></div>`,
  }),
};

export const CalendarOpen: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 360px"><cpui-story-date-calendar-open /></div>`,
  }),
};

export const DateRange: Story = {
  render: () => ({
    props: {
      closed: CLOSED,
      today: TODAY,
      leave: new FormControl<CpuiDateRange | null>({ start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) }),
    },
    template: `
      <div class="background" style="padding: 24px 24px 360px; max-inline-size: 32rem">
        <cpui-form-field label="Leave of absence" description="A range may span weekends and holidays, but can't start or end on one">
          <cpui-date-range-entry [today]="today" [unavailable]="closed" [formControl]="leave" />
        </cpui-form-field>
      </div>`,
  }),
};

export const DateRangeCalendarOpen: Story = {
  name: 'Date range, calendar open',
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 380px"><cpui-story-date-calendar-open [range]="true" /></div>`,
  }),
};

export const DateTime: Story = {
  name: 'Date and time',
  render: () => ({
    props: {
      closed: CLOSED,
      nights: NIGHTS,
      surgery: SURGERY,
      today: TODAY,
      start: new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 9, 18))),
      remote: new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 10, 16, 45))),
    },
    template: `
      <div class="background" style="padding: 24px 24px 360px; display: grid; gap: 24px; max-inline-size: 36rem">
        <cpui-form-field label="Procedure start" description="Facility time (America/Los_Angeles)">
          <cpui-date-time-entry timeZone="America/Los_Angeles" facilityTimeZone="America/Los_Angeles" [step]="15"
                               [today]="today" [unavailableDates]="closed" [unavailableTimes]="nights" [unavailable]="surgery"
                               [formControl]="start" />
        </cpui-form-field>
        <cpui-form-field label="Patient's local time">
          <cpui-date-time-entry timeZone="America/New_York" facilityTimeZone="America/Los_Angeles" [step]="15"
                               [today]="today" [formControl]="remote" />
        </cpui-form-field>
      </div>`,
  }),
};

/**
 * `allowOverride` (decision 0070): unavailable days, times and ranges can be chosen anyway. The
 * entry turns `warning` (yellow), describes the override to screen readers, and reports it through
 * `override()` and `(overrideChanged)` so the app can send it with the value. `min` / `max` stay hard.
 */
export const Override: Story = {
  render: () => ({
    props: {
      closed: CLOSED,
      nights: NIGHTS,
      surgery: SURGERY,
      today: TODAY,
      date: new FormControl<Date | null>(new Date(2026, 11, 25)),
      leave: new FormControl<CpuiDateRange | null>({ start: new Date(2026, 11, 7), end: new Date(2026, 11, 12) }),
      start: new FormControl<Date | null>(new Date(Date.UTC(2026, 11, 9, 21, 30))),
    },
    template: `
      <div class="background" style="padding: 24px 24px 360px; display: grid; gap: 24px; max-inline-size: 36rem">
        <cpui-form-field label="Appointment date" description="Unavailable days can be booked as an override">
          <cpui-date-entry allowOverride [today]="today" [unavailable]="closed" [formControl]="date" #d="cpuiDateEntry" />
        </cpui-form-field>
        <p>Overridden: {{ d.overridden() ? d.override()!.message : 'no' }}</p>
        <cpui-form-field label="Leave of absence">
          <cpui-date-range-entry allowOverride [today]="today" [unavailable]="closed" [formControl]="leave" />
        </cpui-form-field>
        <cpui-form-field label="Procedure start" description="Facility time (America/Los_Angeles)">
          <cpui-date-time-entry allowOverride timeZone="America/Los_Angeles" facilityTimeZone="America/Los_Angeles" [step]="15"
                               [today]="today" [unavailableDates]="closed" [unavailableTimes]="nights" [unavailable]="surgery"
                               [formControl]="start" />
        </cpui-form-field>
      </div>`,
  }),
};
