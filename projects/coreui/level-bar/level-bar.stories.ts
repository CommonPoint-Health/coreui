// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiLevelBar } from './level-bar';

const grid = 'padding: 16px; display: grid; gap: 16px; grid-template-columns: max-content minmax(0, 18rem); align-items: center';

const meta: Meta<CpuiLevelBar> = {
  title: 'Controls/Level Bar',
  component: CpuiLevelBar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiLevelBar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/level-bar`. `cpui-level-bar` (role `meter`): `value`, `min` (0), `max` (1), ' +
          '`mode` (`continuous` / `discrete`: one block per unit), `inverted`, `orientation`, `offsets` (default ' +
          '`{ low: 0.25, high: 0.75, full: 1 }`). The fill takes the first offset at or above the value: `low` ' +
          'is drawn in the warning colour, `high` in the accent colour, `full` in the success colour. Label it. ' +
          'Harness: `commonpoint-health-coreui/level-bar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiLevelBar>;

export const Continuous: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <span id="lb0">Empty</span><cpui-level-bar aria-labelledby="lb0" [value]="0" />
        <span id="lb1">Low (0.2)</span><cpui-level-bar aria-labelledby="lb1" [value]="0.2" />
        <span id="lb2">High (0.6)</span><cpui-level-bar aria-labelledby="lb2" [value]="0.6" />
        <span id="lb3">Full (1)</span><cpui-level-bar aria-labelledby="lb3" [value]="1" />
        <span id="lb4">Inverted</span><cpui-level-bar aria-labelledby="lb4" [value]="0.6" inverted />
      </div>`,
  }),
};

export const Discrete: Story = {
  render: () => ({
    props: { offsets: { low: 3, high: 7, full: 10 } },
    template: `
      <div class="background" style="${grid}">
        <span id="ld1">Pain 2 / 10</span>
        <cpui-level-bar aria-labelledby="ld1" mode="discrete" [min]="0" [max]="10" [value]="2" [offsets]="offsets" />
        <span id="ld2">Pain 7 / 10</span>
        <cpui-level-bar aria-labelledby="ld2" mode="discrete" [min]="0" [max]="10" [value]="7" [offsets]="offsets" />
        <span id="ld3">Battery 5 / 5</span>
        <cpui-level-bar aria-labelledby="ld3" mode="discrete" [min]="0" [max]="5" [value]="5" [offsets]="{ low: 1, high: 4, full: 5 }" />
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px; block-size: 10rem">
        <cpui-level-bar orientation="vertical" aria-label="Level, from the top" [value]="0.6" />
        <cpui-level-bar orientation="vertical" inverted aria-label="Level, from the bottom" [value]="0.6" />
        <cpui-level-bar orientation="vertical" inverted mode="discrete" aria-label="Signal" [min]="0" [max]="4" [value]="3" [offsets]="{ low: 1, high: 3, full: 4 }" />
      </div>`,
  }),
};

/** `variant` (decision 0068) colours the whole fill with one status, over the offsets' colours. */
export const Status: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        @for (v of ['success', 'warning', 'error', 'urgent', 'critical']; track v) {
          <span [id]="'ls-' + v">{{ v }}</span>
          <cpui-level-bar [attr.aria-labelledby]="'ls-' + v" [value]="0.6" [variant]="$any(v)" />
        }
        <span id="ls-discrete">Pain 9 / 10, critical</span>
        <cpui-level-bar aria-labelledby="ls-discrete" mode="discrete" [min]="0" [max]="10" [value]="9" variant="critical" />
      </div>`,
  }),
};
