// SPDX-License-Identifier: LGPL-3.0-or-later
import { signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwBadge } from './badge';
import { AdwIndicatorBin } from './indicator-bin';

const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<AdwBadge> = {
  title: 'Controls/Badge',
  component: AdwBadge,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwBadge, AdwIndicatorBin, AdwButton, AdwIcon, AdwBoxedList, AdwActionRow, AdwRowSuffix] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/badge`. `adw-badge` is an inline status label: `variant` (neutral, ' +
          'accent, success, warning, error) and an optional `iconName`; text in the standalone colour (AA). ' +
          '`adw-indicator-bin` (AdwIndicatorBin) puts a dot or a number on the top end corner of any content: ' +
          '`badgeNumber` (above `max`, default 999, as `max+`), `needsAttention` (the dot, or an accent-coloured ' +
          'number). Its description ("Has a badge: 12.") is linked to the first focusable element inside; ' +
          'icon-only buttons still need an `aria-label`. Harnesses: `adwaita-clinical/badge/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBadge>;

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px">
        <div style="${row}">
          <adw-badge>Draft</adw-badge>
          <adw-badge variant="accent">New</adw-badge>
          <adw-badge variant="success">Signed</adw-badge>
          <adw-badge variant="warning">Pending</adw-badge>
          <adw-badge variant="error">Failed</adw-badge>
          <adw-badge variant="urgent">Urgent</adw-badge>
          <adw-badge variant="critical">Critical</adw-badge>
        </div>
        <div style="${row}">
          <adw-badge variant="success" iconName="circle-check-symbolic">Verified</adw-badge>
          <adw-badge variant="warning" iconName="task-due-symbolic">Due today</adw-badge>
          <adw-badge variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</adw-badge>
        </div>
      </div>`,
  }),
};

export const InRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 32rem">
        <adw-boxed-list>
          <adw-action-row title="Potassium, serum" subtitle="Resulted 09:42" activatable>
            <adw-badge adwRowSuffix variant="critical">Critical</adw-badge>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
          <adw-action-row title="Hemoglobin A1c" subtitle="Resulted 08:10" activatable>
            <adw-badge adwRowSuffix variant="warning">High</adw-badge>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
          <adw-action-row title="Lipid panel" subtitle="Resulted yesterday" activatable>
            <adw-badge adwRowSuffix>Normal</adw-badge>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const IndicatorBin: Story = {
  render: () => ({
    props: { count: signal(12) },
    template: `
      <div class="background" style="padding: 24px; ${row}; gap: 28px">
        <adw-indicator-bin [badgeNumber]="count()" [max]="99" [needsAttention]="count() > 0">
          <button adw-button><adw-icon name="inbox-symbolic" /> In basket</button>
        </adw-indicator-bin>
        <adw-indicator-bin needsAttention>
          <button adw-button flat aria-label="Notifications"><adw-icon name="bell-symbolic" /></button>
        </adw-indicator-bin>
        <adw-indicator-bin [badgeNumber]="120" [max]="99" needsAttention>
          <button adw-button aria-label="Messages"><adw-icon name="mail-unread-symbolic" /></button>
        </adw-indicator-bin>
        <adw-indicator-bin [badgeNumber]="3">
          <button adw-button circular aria-label="Results"><adw-icon name="checklist-symbolic" /></button>
        </adw-indicator-bin>
        <span style="${row}; gap: 6px">
          <button adw-button (click)="count.set(count() + 1)">Add one</button>
          <button adw-button (click)="count.set(0)">Clear</button>
        </span>
      </div>`,
  }),
};
