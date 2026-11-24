// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwCalendar } from './calendar';

// Fixed dates: screenshots must not change with the real today.
const props = {
  value: new Date(2026, 10, 18),
  today: new Date(2026, 10, 15),
  marked: [new Date(2026, 10, 3), new Date(2026, 10, 24)],
  min: new Date(2026, 10, 5),
};

const meta: Meta<AdwCalendar> = {
  title: 'Controls/Calendar',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwCalendar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/calendar`. `<adw-calendar [(value)]>` (a `Date`, local day): month and year ' +
          'steppers, Intl weekday and month names, the locale\'s first day of the week (`weekStart` to override), ' +
          '`min` / `max`, `markedDays` (dates or a function), `showWeekNumbers` (ISO), `showHeading` / `showDayNames` ' +
          '(on by default; off, they are hidden from sight but still name the grid for screen readers), `today` (pass the facility\'s ' +
          'today when its time zone is not the browser\'s). Keys as the APG date picker grid. Angular forms. ' +
          'Harness: `adwaita-clinical/calendar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwCalendar>;

export const Default: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><adw-calendar [value]="value" [today]="today" [markedDays]="marked" /></div>`,
  }),
};

export const WeekNumbersAndMin: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><adw-calendar [value]="value" [today]="today" [min]="min" showWeekNumbers /></div>`,
  }),
};

export const Disabled: Story = {
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><adw-calendar [value]="value" [today]="today" disabled /></div>`,
  }),
};

export const NoHeadingOrDayNames: Story = {
  name: 'No heading or day names',
  render: () => ({
    props,
    template: `<div class="background" style="padding: 24px"><adw-calendar [value]="value" [today]="today" [markedDays]="marked" [showHeading]="false" [showDayNames]="false" /></div>`,
  }),
};
