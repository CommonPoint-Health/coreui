// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwProgressBar } from './progress-bar';

const grid = 'padding: 16px; display: grid; gap: 16px; grid-template-columns: max-content minmax(0, 18rem); align-items: center';

const meta: Meta<AdwProgressBar> = {
  title: 'Controls/Progress Bar',
  component: AdwProgressBar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwProgressBar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/progress-bar`. `adw-progress-bar` (role `progressbar`): `fraction` (0–1), ' +
          '`indeterminate` (GTK activity mode; still under reduced motion; sets `aria-busy`), `showText` with the ' +
          'percentage or `text`, `inverted`, `vertical`, `osd` (thin, no trough). Label it. ' +
          'Harness: `adwaita-clinical/progress-bar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwProgressBar>;

export const Horizontal: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <span id="pb0">Not started</span><adw-progress-bar aria-labelledby="pb0" [fraction]="0" />
        <span id="pb1">42 %</span><adw-progress-bar aria-labelledby="pb1" [fraction]="0.42" />
        <span id="pb2">Done</span><adw-progress-bar aria-labelledby="pb2" [fraction]="1" />
        <span id="pb3">With text</span><adw-progress-bar aria-labelledby="pb3" [fraction]="0.42" showText />
        <span id="pb4">Custom text</span><adw-progress-bar aria-labelledby="pb4" [fraction]="0.43" showText text="3 of 7 files" />
        <span id="pb5">Inverted</span><adw-progress-bar aria-labelledby="pb5" [fraction]="0.42" inverted />
        <span id="pb6">Indeterminate</span><adw-progress-bar aria-labelledby="pb6" indeterminate />
        <span id="pb7">OSD</span><adw-progress-bar aria-labelledby="pb7" osd [fraction]="0.6" />
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px">
        <adw-progress-bar vertical aria-label="Fill" [fraction]="0.6" />
        <adw-progress-bar vertical inverted aria-label="Fill from the bottom" [fraction]="0.6" />
        <adw-progress-bar vertical showText aria-label="With text" [fraction]="0.25" />
        <adw-progress-bar vertical indeterminate aria-label="Working" />
      </div>`,
  }),
};
