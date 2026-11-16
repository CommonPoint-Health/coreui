// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwStatusPage, AdwStatusPageImage } from './status-page';

const frame = 'display: flex; flex-direction: column; block-size: 560px';

const meta: Meta<AdwStatusPage> = {
  title: 'Containers/Status page',
  component: AdwStatusPage,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwStatusPage, AdwStatusPageImage, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/status-page`. `adw-status-page` (AdwStatusPage): `iconName`, `title` ' +
          '(a heading, `headingLevel`), `description`, content below; `compact`, `spinner`. Centred, clamped ' +
          'to 400px, scrolls when it does not fit. An element marked `adwStatusPageImage` (an `<img>`, `<svg>`, ' +
          '`<picture>`) replaces the icon (AdwStatusPage:paintable), scaled into its square. Harness: `adwaita-clinical/status-page/testing`.',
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

/** An illustration in place of the icon (AdwStatusPage:paintable): drawn in currentColor, so it is dimmed like the icon. */
export const Image: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}">
        <adw-status-page title="No Pending Orders" description="Orders waiting for verification appear here." style="flex: 1">
          <svg adwStatusPageImage viewBox="0 0 128 128" aria-hidden="true">
            <rect x="28" y="16" width="72" height="100" rx="10" fill="none" stroke="currentColor" stroke-width="6" />
            <rect x="46" y="8" width="36" height="18" rx="6" fill="currentColor" />
            <path d="M44 66 l14 14 l28 -30" fill="none" stroke="currentColor" stroke-width="8"
                  stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </adw-status-page>
      </div>`,
  }),
};
