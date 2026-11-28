// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwIconLink } from './icon-link';

const row = 'display: flex; flex-wrap: wrap; gap: 24px; align-items: center';

const meta: Meta<AdwIconLink> = {
  title: 'Controls/Icon Link',
  component: AdwIconLink,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwIconLink] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/icon-link`. `a[adw-icon-link]`: a native link with an icon ' +
          '(GtkLinkButton plus an icon). `iconName`, `iconPosition` (start, end), `external` (new tab, ' +
          '`external-link-symbolic` after the label and "(opens in a new tab)" for assistive technology), ' +
          '`visited`, `disabled`. Only the label is underlined. Harness: `adwaita-clinical/icon-link/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwIconLink>;

export const LeadingIcon: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a adw-icon-link iconName="document-open-symbolic" href="#summary">Discharge summary</a>
        <a adw-icon-link iconName="calendar-symbolic" href="#appointment">Next appointment</a>
        <a adw-icon-link iconName="people-symbolic" href="#team">Care team</a>
      </div>`,
  }),
};

export const External: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a adw-icon-link external href="https://example.org/labs">Lab portal</a>
        <a adw-icon-link external href="https://example.org/reference">Clinical reference</a>
      </div>`,
  }),
};

export const InRunningText: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px">
        <p class="body" style="margin: 0; max-inline-size: 60ch">
          Review the <a adw-icon-link iconName="document-open-symbolic" href="#letter">prior authorization letter</a>
          before scheduling. Coverage rules are on the <a adw-icon-link external href="https://example.org/payer">payer's website</a>.
        </p>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; ${row}">
        <a adw-icon-link iconName="document-open-symbolic" href="#default">Default</a>
        <a adw-icon-link iconName="document-open-symbolic" href="#visited" visited>Visited</a>
        <a adw-icon-link iconName="document-open-symbolic" href="#disabled" disabled>Disabled</a>
      </div>`,
  }),
};
