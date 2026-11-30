// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiExpander, CpuiExpanderLabel } from './expander';

const grid = 'padding: 16px; display: grid; gap: 16px; max-inline-size: 30em';

const meta: Meta<CpuiExpander> = {
  title: 'Containers/Expander',
  component: CpuiExpander,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiExpander, CpuiExpanderLabel] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/expander`. `cpui-expander` (GtkExpander; APG Disclosure): a title ' +
          'button with `aria-expanded` and the pan arrow, `label` or `[cpuiExpanderLabel]` content, ' +
          '`[(expanded)]`, `disabled`. Harness: `commonpoint-health-coreui/expander/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiExpander>;

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <cpui-expander label="Collapsed">
          <p class="body">Hidden content</p>
        </cpui-expander>
        <cpui-expander label="Expanded" [expanded]="true">
          <p class="body" style="margin: 6px 0 0 16px">Penicillin (rash, 2019); latex (contact dermatitis).</p>
        </cpui-expander>
        <cpui-expander [expanded]="true">
          <span cpuiExpanderLabel class="heading">Rich label</span>
          <p class="body" style="margin: 6px 0 0 16px">The label can be any content.</p>
        </cpui-expander>
        <cpui-expander label="Disabled" disabled>
          <p class="body">Hidden content</p>
        </cpui-expander>
      </div>`,
  }),
};
