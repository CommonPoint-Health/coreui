// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, viewChildren } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiTooltip } from './tooltip';

/** Opens its tooltips on render, for screenshots. */
@Component({
  selector: 'cpui-tooltip-shown',
  imports: [CpuiTooltip, CpuiButton, CpuiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="background" style="padding: 16px 16px 120px 120px; display: grid; gap: 80px; justify-items: start">
      <button cpui-button flat aria-label="Print" cpuiTooltip="Print the discharge summary">
        <cpui-icon name="printer-symbolic" />
      </button>
      <button
        cpui-button
        cpuiTooltip="Results from outside facilities are imported overnight and may be up to 24 hours old. Check the source for anything newer."
      >
        Outside results
      </button>
    </div>
  `,
})
class TooltipShown {
  private readonly tips = viewChildren(CpuiTooltip);
  constructor() {
    afterNextRender(() => this.tips().forEach((t) => t.show()));
  }
}

const meta: Meta<CpuiTooltip> = {
  title: 'Controls/Tooltip',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiTooltip, CpuiButton, CpuiIcon, TooltipShown] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/tooltip`. `[cpuiTooltip]="text"` on any element: shows after 500 ms of ' +
          "hover (60 ms while moving between tooltips, GTK's browse mode) or at once on keyboard focus; stays " +
          'while hovered; Escape hides it. Below the element, flipped above when there is no room ' +
          '(`cpuiTooltipPosition`: below, above, start, end). Screen readers get the text as a description. ' +
          '`cpuiTooltipDisabled`, `cpuiTooltipShowDelay`. Harness: `commonpoint-health-coreui/tooltip/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiTooltip>;

export const Shown: Story = {
  render: () => ({ template: `<cpui-tooltip-shown />` }),
};

export const Interactive: Story = {
  // Hover and focus: nothing is open on load.
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 48px; display: flex; gap: 12px; justify-content: center">
        <button cpui-button flat aria-label="Back" cpuiTooltip="Back"><cpui-icon name="go-previous-symbolic" /></button>
        <button cpui-button flat aria-label="Forward" cpuiTooltip="Forward"><cpui-icon name="go-next-symbolic" /></button>
        <button cpui-button flat aria-label="Print" cpuiTooltip="Print the summary"><cpui-icon name="printer-symbolic" /></button>
        <button cpui-button cpuiTooltip="Shown above" cpuiTooltipPosition="above">Above</button>
        <button cpui-button cpuiTooltip="Shown at the end" cpuiTooltipPosition="end">End</button>
      </div>`,
  }),
};
