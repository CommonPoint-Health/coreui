// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwLink } from './link';

const grid = 'padding: 16px; display: grid; gap: 16px';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<AdwLink> = {
  title: 'Controls/Link',
  component: AdwLink,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwLink, AdwButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/link`. `a[adw-link]` is an inline link; with `standalone` it gets a ' +
          "button's box (GtkLinkButton) to line up with buttons. `button[adw-link]` is an action that looks " +
          'like a link and keeps the button role; set `visited` yourself. `disabled` on `<a>` sets ' +
          '`aria-disabled` and blocks activation. Harness: `adwaita-clinical/link/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwLink>;

export const Inline: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <p class="body" style="margin: 0; max-inline-size: 40rem">
          Results from the last visit are in the <a adw-link href="#chart">patient chart</a>.
          Older results are on the <a adw-link href="#archive" visited>archive page</a> (visited).
          The <a adw-link href="#x" disabled>import page</a> is unavailable.
        </p>
      </div>`,
  }),
};

export const Standalone: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-button>Button</button>
          <a adw-link standalone href="#help">Standalone link</a>
          <button adw-link>Link-styled button</button>
          <button adw-link visited>Visited</button>
          <button adw-link disabled>Disabled</button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <a adw-link standalone href="#osd">Link on OSD</a>
          <a adw-link standalone href="#osd2" visited>Visited on OSD</a>
        </div>
      </div>`,
  }),
};
