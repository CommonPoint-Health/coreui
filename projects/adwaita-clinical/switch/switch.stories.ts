// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwSwitch } from './switch';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<AdwSwitch> = {
  title: 'Controls/Switch',
  component: AdwSwitch,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwSwitch] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/switch`. `button[adw-switch]` is a native button with ' +
          '`role="switch"` and `aria-checked` (APG Switch); Space, Enter and clicks toggle it. ' +
          '`[(active)]` or Angular forms (boolean). Name it with `<label for>`, `aria-label` or ' +
          '`aria-labelledby`. The on/off shapes show in high contrast and forced colors. ' +
          'Harness: `adwaita-clinical/switch/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwSwitch>;

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-switch aria-label="Off"></button>
          <button adw-switch [active]="true" aria-label="On"></button>
          <button adw-switch disabled aria-label="Off, disabled"></button>
          <button adw-switch [active]="true" disabled aria-label="On, disabled"></button>
        </div>
        <div style="${row}">
          <label for="sw-alerts" class="body">Critical result alerts</label>
          <button adw-switch id="sw-alerts" [active]="true"></button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <button adw-switch aria-label="Off on OSD"></button>
          <button adw-switch [active]="true" aria-label="On on OSD"></button>
        </div>
      </div>`,
  }),
};

export const Interactive: Story = {
  render: () => ({
    props: { on: false },
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <label for="sw-i" class="body">Night mode</label>
          <button adw-switch id="sw-i" [(active)]="on"></button>
          <span class="dimmed">{{ on ? 'On' : 'Off' }}</span>
        </div>
      </div>`,
  }),
};
