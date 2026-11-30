// SPDX-License-Identifier: LGPL-3.0-or-later
import { signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiBadge } from './badge';
import { CpuiIndicatorBin } from './indicator-bin';

const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<CpuiBadge> = {
  title: 'Controls/Badge',
  component: CpuiBadge,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiBadge, CpuiIndicatorBin, CpuiButton, CpuiIcon, CpuiBoxedList, CpuiActionRow, CpuiRowSuffix] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/badge`. `cpui-badge` is an inline status label: `variant` (neutral, ' +
          'accent, success, warning, error) and an optional `iconName`; text in the standalone colour (AA). ' +
          '`cpui-indicator-bin` (CpuiIndicatorBin) puts a dot or a number on the top end corner of any content: ' +
          '`badgeNumber` (above `max`, default 999, as `max+`), `needsAttention` (the dot, or an accent-coloured ' +
          'number). Its description ("Has a badge: 12.") is linked to the first focusable element inside; ' +
          'icon-only buttons still need an `aria-label`. Harnesses: `commonpoint-health-coreui/badge/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiBadge>;

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px">
        <div style="${row}">
          <cpui-badge>Draft</cpui-badge>
          <cpui-badge variant="accent">New</cpui-badge>
          <cpui-badge variant="success">Signed</cpui-badge>
          <cpui-badge variant="warning">Pending</cpui-badge>
          <cpui-badge variant="error">Failed</cpui-badge>
          <cpui-badge variant="urgent">Urgent</cpui-badge>
          <cpui-badge variant="critical">Critical</cpui-badge>
        </div>
        <div style="${row}">
          <cpui-badge variant="success" iconName="circle-check-symbolic">Verified</cpui-badge>
          <cpui-badge variant="warning" iconName="task-due-symbolic">Due today</cpui-badge>
          <cpui-badge variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</cpui-badge>
        </div>
      </div>`,
  }),
};

export const InRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 32rem">
        <cpui-boxed-list>
          <cpui-action-row title="Potassium, serum" subtitle="Resulted 09:42" activatable>
            <cpui-badge cpuiRowSuffix variant="critical">Critical</cpui-badge>
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
          <cpui-action-row title="Hemoglobin A1c" subtitle="Resulted 08:10" activatable>
            <cpui-badge cpuiRowSuffix variant="warning">High</cpui-badge>
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
          <cpui-action-row title="Lipid panel" subtitle="Resulted yesterday" activatable>
            <cpui-badge cpuiRowSuffix>Normal</cpui-badge>
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
        </cpui-boxed-list>
      </div>`,
  }),
};

export const IndicatorBin: Story = {
  render: () => ({
    props: { count: signal(12) },
    template: `
      <div class="background" style="padding: 24px; ${row}; gap: 28px">
        <cpui-indicator-bin [badgeNumber]="count()" [max]="99" [needsAttention]="count() > 0">
          <button cpui-button><cpui-icon name="inbox-symbolic" /> In basket</button>
        </cpui-indicator-bin>
        <cpui-indicator-bin needsAttention>
          <button cpui-button flat aria-label="Notifications"><cpui-icon name="bell-symbolic" /></button>
        </cpui-indicator-bin>
        <cpui-indicator-bin [badgeNumber]="120" [max]="99" needsAttention>
          <button cpui-button aria-label="Messages"><cpui-icon name="mail-unread-symbolic" /></button>
        </cpui-indicator-bin>
        <cpui-indicator-bin [badgeNumber]="3">
          <button cpui-button circular aria-label="Results"><cpui-icon name="checklist-symbolic" /></button>
        </cpui-indicator-bin>
        <span style="${row}; gap: 6px">
          <button cpui-button (click)="count.set(count() + 1)">Add one</button>
          <button cpui-button (click)="count.set(0)">Clear</button>
        </span>
      </div>`,
  }),
};
