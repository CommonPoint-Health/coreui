// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiCalendar } from './calendar';

// Fixed dates: screenshots must not change with the real today.
const props = {
  value: new Date(2026, 10, 18),
  today: new Date(2026, 10, 15),
  marked: [new Date(2026, 10, 3), new Date(2026, 10, 24)],
  min: new Date(2026, 10, 5),
  range: { start: new Date(2026, 11, 8), end: new Date(2026, 11, 18) },
  rangeToday: new Date(2026, 10, 24),
  // Weekends and the clinic's holidays (decision 0051: ranges of whole days, both ends inclusive).
  closed: [
    ...Array.from({ length: 10 }, (_, i) => {
      const sat = new Date(2026, 11, 5 + i * 7);
      return { start: sat, end: new Date(2026, 11, 6 + i * 7) };
    }),
    { start: new Date(2026, 11, 24), end: new Date(2026, 11, 25), reason: 'the clinic is closed for the holiday' },
    { start: new Date(2027, 0, 1), end: new Date(2027, 0, 1) },
  ],
};

const meta: Meta<CpuiCalendar> = {
  title: 'Controls/Calendar',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiCalendar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/calendar`. `<cpui-calendar [(value)]>` (a `Date`, local day): month and year ' +
          'steppers, Intl weekday and month names, the locale\'s first day of the week (`weekStart` to override), ' +
          '`min` / `max`, `unavailable` (ranges of whole days: drawn disabled and struck through, reachable by arrows, ' +
          'not choosable), `selectionMode="range"` with `[(range)]` (two clicks; `rangeStart` emits the first), `months` ' +
          '(side by side), `markedDays` (dates or a function), `showWeekNumbers` (ISO), `showHeading` / `showDayNames` ' +
          '(on by default; off, they are hidden from sight but still name the grid for screen readers), `today` (pass the facility\'s ' +
          'today when its time zone is not the browser\'s). Keys as the APG date picker grid. Angular forms. ' +
          'Harness: `commonpoint-health-coreui/calendar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiCalendar>;

export const Default: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><cpui-calendar [value]="value" [today]="today" [markedDays]="marked" /></div>`,
  }),
};

export const WeekNumbersAndMin: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><cpui-calendar [value]="value" [today]="today" [min]="min" showWeekNumbers /></div>`,
  }),
};

export const Disabled: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><cpui-calendar [value]="value" [today]="today" disabled /></div>`,
  }),
};

export const NoHeadingOrDayNames: Story = {
  name: 'No heading or day names',
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><cpui-calendar [value]="value" [today]="today" [markedDays]="marked" [showHeading]="false" [showDayNames]="false" /></div>`,
  }),
};

export const Range: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><cpui-calendar selectionMode="range" months="2" [range]="range" [today]="rangeToday" [unavailable]="closed" [weekStart]="0" /></div>`,
  }),
};

export const Unavailable: Story = {
  render: () => ({
    props: { ...props, value: new Date(2026, 11, 9) },
    template: `<div class="background" style="padding: 24px"><cpui-calendar [value]="value" [today]="rangeToday" [min]="rangeToday" [unavailable]="closed" /></div>`,
  }),
};
