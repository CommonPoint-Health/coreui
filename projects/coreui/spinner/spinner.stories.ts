// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiSpinner } from './spinner';

const meta: Meta<CpuiSpinner> = {
  title: 'Controls/Spinner',
  component: CpuiSpinner,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiSpinner, CpuiButton] })],
  parameters: {
    docs: {
      description: {
        component:
          "Import from `commonpoint-health-coreui/spinner`. `cpui-spinner`: libadwaita's arc animation (1.2 s per turn, " +
          'the arc growing and shrinking on its 1.59 s cycle), in the text colour. `size` 16–64 px (or ' +
          '`--cpui-spinner-size`); a busy `progressbar` named `aria-label` ("Loading"); `decorative` hides it from ' +
          "assistive technology. Under reduced motion it shows libadwaita's resting frame. " +
          'Harness: `commonpoint-health-coreui/spinner/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiSpinner>;

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px; align-items: center">
        <cpui-spinner />
        <cpui-spinner [size]="24" />
        <cpui-spinner [size]="32" />
        <cpui-spinner [size]="48" />
        <cpui-spinner [size]="64" />
        <span class="accent"><cpui-spinner [size]="32" aria-label="Loading, accent colour" /></span>
      </div>`,
  }),
};

export const InContext: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px; justify-items: start">
        <button cpui-button disabled><cpui-spinner decorative /> &nbsp;Saving…</button>
        <p class="body" style="margin: 0; display: flex; gap: 8px; align-items: center">
          <cpui-spinner aria-label="Loading results" /> Loading results
        </p>
      </div>`,
  }),
};
