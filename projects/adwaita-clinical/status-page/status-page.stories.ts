// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwStatusPage } from './status-page';

const frame = 'display: flex; flex-direction: column; block-size: 560px';

const meta: Meta<AdwStatusPage> = {
  title: 'Containers/Status page',
  component: AdwStatusPage,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwStatusPage, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/status-page`. `adw-status-page` (AdwStatusPage): `iconName`, `title` ' +
          '(a heading, `headingLevel`), `description`, content below; `compact`, `spinner`. Centred, clamped ' +
          'to 400px, scrolls when it does not fit. Harness: `adwaita-clinical/status-page/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwStatusPage>;

export const Default: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}">
        <adw-status-page iconName="patient-search-symbolic" title="No Patients Found"
                         description="Try a different name or medical record number." style="flex: 1">
          <button adw-button pill variant="suggested" style="align-self: center">New Search</button>
        </adw-status-page>
      </div>`,
  }),
};

export const CompactAndSpinner: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; grid-template-columns: 1fr 1fr; block-size: 360px">
        <adw-status-page iconName="patient-search-symbolic" title="No Results" compact
                         description="Nothing matches the filter." />
        <adw-status-page spinner title="Loading Results" description="This can take a moment." />
      </div>`,
  }),
};
