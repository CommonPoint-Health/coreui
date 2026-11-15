// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, viewChildren } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwTooltip } from './tooltip';

/** Opens its tooltips on render, for screenshots. */
@Component({
  selector: 'adw-tooltip-shown',
  imports: [AdwTooltip, AdwButton, AdwIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="background" style="padding: 16px 16px 120px 120px; display: grid; gap: 80px; justify-items: start">
      <button adw-button flat aria-label="Print" adwTooltip="Print the discharge summary">
        <adw-icon name="printer-symbolic" />
      </button>
      <button
        adw-button
        adwTooltip="Results from outside facilities are imported overnight and may be up to 24 hours old. Check the source for anything newer."
      >
        Outside results
      </button>
    </div>
  `,
})
class TooltipShown {
  private readonly tips = viewChildren(AdwTooltip);
  constructor() {
    afterNextRender(() => this.tips().forEach((t) => t.show()));
  }
}

const meta: Meta<AdwTooltip> = {
  title: 'Controls/Tooltip',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwTooltip, AdwButton, AdwIcon, TooltipShown] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/tooltip`. `[adwTooltip]="text"` on any element: shows after 500 ms of ' +
          "hover (60 ms while moving between tooltips, GTK's browse mode) or at once on keyboard focus; stays " +
          'while hovered; Escape hides it. Below the element, flipped above when there is no room ' +
          '(`adwTooltipPosition`: below, above, start, end). Screen readers get the text as a description. ' +
          '`adwTooltipDisabled`, `adwTooltipShowDelay`. Harness: `adwaita-clinical/tooltip/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwTooltip>;

export const Shown: Story = {
  render: () => ({ template: `<adw-tooltip-shown />` }),
};

export const Interactive: Story = {
  // Hover and focus: nothing is open on load.
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 48px; display: flex; gap: 12px; justify-content: center">
        <button adw-button flat aria-label="Back" adwTooltip="Back"><adw-icon name="go-previous-symbolic" /></button>
        <button adw-button flat aria-label="Forward" adwTooltip="Forward"><adw-icon name="go-next-symbolic" /></button>
        <button adw-button flat aria-label="Print" adwTooltip="Print the summary"><adw-icon name="printer-symbolic" /></button>
        <button adw-button adwTooltip="Shown above" adwTooltipPosition="above">Above</button>
        <button adw-button adwTooltip="Shown at the end" adwTooltipPosition="end">End</button>
      </div>`,
  }),
};
