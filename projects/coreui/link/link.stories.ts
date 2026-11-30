// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiLink } from './link';

const grid = 'padding: 16px; display: grid; gap: 16px';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<CpuiLink> = {
  title: 'Controls/Link',
  component: CpuiLink,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiLink, CpuiButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/link`. `a[cpui-link]` is an inline link; with `standalone` it gets a ' +
          "button's box (GtkLinkButton) to line up with buttons. `button[cpui-link]` is an action that looks " +
          'like a link and keeps the button role; set `visited` yourself. `disabled` on `<a>` sets ' +
          '`aria-disabled` and blocks activation. Harness: `commonpoint-health-coreui/link/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiLink>;

export const Inline: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <p class="body" style="margin: 0; max-inline-size: 40rem">
          Results from the last visit are in the <a cpui-link href="#chart">patient chart</a>.
          Older results are on the <a cpui-link href="#archive" visited>archive page</a> (visited).
          The <a cpui-link href="#x" disabled>import page</a> is unavailable.
        </p>
      </div>`,
  }),
};

export const Standalone: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button cpui-button>Button</button>
          <a cpui-link standalone href="#help">Standalone link</a>
          <button cpui-link>Link-styled button</button>
          <button cpui-link visited>Visited</button>
          <button cpui-link disabled>Disabled</button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <a cpui-link standalone href="#osd">Link on OSD</a>
          <a cpui-link standalone href="#osd2" visited>Visited on OSD</a>
        </div>
      </div>`,
  }),
};
