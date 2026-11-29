// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import {
  AdwActionRow,
  AdwButtonRow,
  AdwEntryRow,
  AdwExpanderRow,
  AdwRowSuffix,
  AdwSpinRow,
  AdwSwitchRow,
} from 'adwaita-clinical/list';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwHeaderSuffix, AdwPreferencesGroup } from './preferences-group';
import { AdwPreferencesPage } from './preferences-page';

const meta: Meta<AdwPreferencesPage> = {
  title: 'Lists/Preferences',
  component: AdwPreferencesPage,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        AdwPreferencesPage,
        AdwPreferencesGroup,
        AdwHeaderSuffix,
        AdwActionRow,
        AdwButtonRow,
        AdwEntryRow,
        AdwExpanderRow,
        AdwRowSuffix,
        AdwSpinRow,
        AdwSwitchRow,
        AdwButton,
        AdwIcon,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/preferences`. `adw-preferences-page` scrolls and clamps its groups ' +
          'to 600px (`title` names it, `description` shows at the top, `descriptionCentered`, an ' +
          '`[adwPageBanner]` above). `adw-preferences-group` (`title`, `description`, `[adwHeaderSuffix]`, ' +
          '`separateRows`) takes rows directly and shows them as a boxed list. ' +
          'Harnesses: `adwaita-clinical/preferences/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwPreferencesPage>;

export const Page: Story = {
  render: () => ({
    template: `
      <adw-preferences-page class="background" title="Alerts" description="Changes apply to all your devices."
                            style="block-size: 600px">
        <adw-preferences-group title="Notifications" description="How you are alerted to new results">
          <button adw-button flat adwHeaderSuffix>Reset</button>
          <adw-switch-row title="Critical results" subtitle="Also when the chart is closed" [active]="true" />
          <adw-switch-row title="Routine results" />
          <adw-spin-row title="Repeat every" subtitle="minutes" [min]="1" [max]="60" [value]="5" />
        </adw-preferences-group>
        <adw-preferences-group title="Contact">
          <adw-entry-row title="Pager number" />
          <adw-expander-row title="Escalation" subtitle="When nobody acknowledges">
            <adw-action-row title="Charge nurse" subtitle="After 10 minutes" property />
            <adw-action-row title="Attending" subtitle="After 20 minutes" property />
          </adw-expander-row>
        </adw-preferences-group>
        <adw-preferences-group title="Separate rows" [separateRows]="true">
          <adw-action-row title="Export settings" activatable>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
          <adw-button-row title="Restore Defaults" variant="destructive" />
        </adw-preferences-group>
      </adw-preferences-page>`,
  }),
};
