// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwFormField } from 'adwaita-clinical/form-field';
import { AdwTimeEntry } from './time-entry';
import type { AdwTimeRange } from './time-range';

/** Lunch, and the clinic closed overnight (wraps past midnight). */
const unavailable: AdwTimeRange[] = [
  { start: 12 * 60, end: 13 * 60 },
  { start: 18 * 60, end: 7 * 60, reason: 'the clinic is closed' },
];

/** A time entry with its list open on render, for screenshots. */
@Component({
  selector: 'adw-story-time-list-shown',
  imports: [AdwTimeEntry],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<adw-time-entry aria-label="Start time" [step]="15" [min]="360" [max]="1260" [unavailable]="unavailable" [value]="570" />`,
})
class TimeListShown {
  protected readonly unavailable = unavailable;
  private readonly entry = viewChild.required(AdwTimeEntry);

  constructor() {
    afterNextRender(() => this.entry().openList());
  }
}

const meta: Meta<AdwTimeEntry> = {
  title: 'Controls/Time Entry',
  component: AdwTimeEntry,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwTimeEntry, AdwFormField, ReactiveFormsModule, TimeListShown] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/time-entry` (decision 0064). `adw-time-entry`: a time of day in hour, minute ' +
          'and AM / PM segments, each an APG spin button (Up / Down, Home / End, digits, A / P, Backspace; Left / Right ' +
          'between segments). Value: minutes since midnight, or null. 12- or 24-hour, segment order and digits from ' +
          'the locale (Intl); `hourCycle` overrides. `step` (minutes), `listStep` for the clock button\'s list. `min`, ' +
          '`max` and `unavailable` (`AdwTimeRange`: minutes, end exclusive, may wrap past midnight, optional `reason`) ' +
          'make a value invalid (`adwTimeMin`, `adwTimeMax`, `adwTimeUnavailable`, each with a `message`, shown by ' +
          '`adw-form-field`); unavailable times stay in the list, disabled, reachable by arrows. Angular forms. ' +
          'Harness: `adwaita-clinical/time-entry/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwTimeEntry>;

export const Interactive: Story = {
  render: () => ({
    props: { unavailable, start: new FormControl<number | null>(9 * 60 + 30) },
    template: `
      <div class="background" style="padding: 24px; max-inline-size: 24rem">
        <adw-form-field label="Start time" description="Weekday clinic hours">
          <adw-time-entry [step]="15" [unavailable]="unavailable" [formControl]="start" />
        </adw-form-field>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    props: {
      unavailable,
      lunch: new FormControl<number | null>(12 * 60 + 15),
      afternoon: new FormControl<number | null>(14 * 60 + 30),
      empty: new FormControl<number | null>(null),
      locked: new FormControl<number | null>({ value: 9 * 60 + 30, disabled: true }),
      signed: new FormControl<number | null>(8 * 60 + 45),
    },
    template: `
      <div class="background" style="padding: 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 24px; max-inline-size: 48rem">
        <adw-form-field label="24-hour clock"><adw-time-entry hourCycle="24" [formControl]="afternoon" /></adw-form-field>
        <adw-form-field label="Unavailable"><adw-time-entry [unavailable]="unavailable" [formControl]="lunch" /></adw-form-field>
        <adw-form-field label="Empty"><adw-time-entry [formControl]="empty" /></adw-form-field>
        <adw-form-field label="Disabled"><adw-time-entry [formControl]="locked" /></adw-form-field>
        <adw-form-field label="Read-only"><adw-time-entry readonly [formControl]="signed" /></adw-form-field>
      </div>`,
  }),
};

export const ListOpen: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 300px"><adw-story-time-list-shown /></div>`,
  }),
};

/**
 * `allowOverride` (decision 0070): unavailable times can be typed or picked from the list anyway;
 * the entry turns `warning` and reports the override (`override()`, `(overrideChanged)`).
 */
export const Override: Story = {
  render: () => ({
    props: { unavailable, lunch: new FormControl<number | null>(12 * 60 + 15) },
    template: `
      <div class="background" style="padding: 24px; max-inline-size: 24rem">
        <adw-form-field label="Start time" description="Unavailable times can be booked as an override">
          <adw-time-entry allowOverride [step]="15" [unavailable]="unavailable" [formControl]="lunch" />
        </adw-form-field>
      </div>`,
  }),
};
