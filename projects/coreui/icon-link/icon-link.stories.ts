// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiIconLink } from './icon-link';

const row = 'display: flex; flex-wrap: wrap; gap: 24px; align-items: center';

const meta: Meta<CpuiIconLink> = {
  title: 'Controls/Icon Link',
  component: CpuiIconLink,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiIconLink] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/icon-link`. `a[cpui-icon-link]`: a native link with an icon ' +
          '(GtkLinkButton plus an icon). `iconName`, `iconPosition` (start, end), `external` (new tab, ' +
          '`external-link-symbolic` after the label and "(opens in a new tab)" for assistive technology), ' +
          '`visited`, `disabled`. Only the label is underlined. Harness: `commonpoint-health-coreui/icon-link/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiIconLink>;

export const LeadingIcon: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a cpui-icon-link iconName="document-open-symbolic" href="#summary">Discharge summary</a>
        <a cpui-icon-link iconName="calendar-symbolic" href="#appointment">Next appointment</a>
        <a cpui-icon-link iconName="people-symbolic" href="#team">Care team</a>
      </div>`,
  }),
};

export const External: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a cpui-icon-link external href="https://example.org/labs">Lab portal</a>
        <a cpui-icon-link external href="https://example.org/reference">Clinical reference</a>
      </div>`,
  }),
};

export const InRunningText: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px">
        <p class="body" style="margin: 0; max-inline-size: 60ch">
          Review the <a cpui-icon-link iconName="document-open-symbolic" href="#letter">prior authorization letter</a>
          before scheduling. Coverage rules are on the <a cpui-icon-link external href="https://example.org/payer">payer's website</a>.
        </p>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a cpui-icon-link iconName="document-open-symbolic" href="#default">Default</a>
        <a cpui-icon-link iconName="document-open-symbolic" href="#visited" visited>Visited</a>
        <a cpui-icon-link iconName="document-open-symbolic" href="#disabled" disabled>Disabled</a>
      </div>`,
  }),
};
