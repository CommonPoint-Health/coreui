// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwExpander, AdwExpanderLabel } from './expander';

const grid = 'padding: 16px; display: grid; gap: 16px; max-inline-size: 30em';

const meta: Meta<AdwExpander> = {
  title: 'Containers/Expander',
  component: AdwExpander,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwExpander, AdwExpanderLabel] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/expander`. `adw-expander` (GtkExpander; APG Disclosure): a title ' +
          'button with `aria-expanded` and the pan arrow, `label` or `[adwExpanderLabel]` content, ' +
          '`[(expanded)]`, `disabled`. Harness: `adwaita-clinical/expander/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwExpander>;

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <adw-expander label="Collapsed">
          <p class="body">Hidden content</p>
        </adw-expander>
        <adw-expander label="Expanded" [expanded]="true">
          <p class="body" style="margin: 6px 0 0 16px">Penicillin (rash, 2019); latex (contact dermatitis).</p>
        </adw-expander>
        <adw-expander [expanded]="true">
          <span adwExpanderLabel class="heading">Rich label</span>
          <p class="body" style="margin: 6px 0 0 16px">The label can be any content.</p>
        </adw-expander>
        <adw-expander label="Disabled" disabled>
          <p class="body">Hidden content</p>
        </adw-expander>
      </div>`,
  }),
};
