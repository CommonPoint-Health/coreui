// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwSpinner } from './spinner';

const meta: Meta<AdwSpinner> = {
  title: 'Controls/Spinner',
  component: AdwSpinner,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwSpinner, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          "Import from `adwaita-clinical/spinner`. `adw-spinner`: libadwaita's arc animation (1.2 s per turn, " +
          'the arc growing and shrinking on its 1.59 s cycle), in the text colour. `size` 16–64 px (or ' +
          '`--ac-spinner-size`); a busy `progressbar` named `aria-label` ("Loading"); `decorative` hides it from ' +
          "assistive technology. Under reduced motion it shows libadwaita's resting frame. " +
          'Harness: `adwaita-clinical/spinner/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwSpinner>;

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px; align-items: center">
        <adw-spinner />
        <adw-spinner [size]="24" />
        <adw-spinner [size]="32" />
        <adw-spinner [size]="48" />
        <adw-spinner [size]="64" />
        <span class="accent"><adw-spinner [size]="32" aria-label="Loading, accent colour" /></span>
      </div>`,
  }),
};

export const InContext: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px; justify-items: start">
        <button adw-button disabled><adw-spinner decorative /> &nbsp;Saving…</button>
        <p class="body" style="margin: 0; display: flex; gap: 8px; align-items: center">
          <adw-spinner aria-label="Loading results" /> Loading results
        </p>
      </div>`,
  }),
};
