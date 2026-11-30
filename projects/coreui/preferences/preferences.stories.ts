// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import {
  CpuiActionRow,
  CpuiButtonRow,
  CpuiEntryRow,
  CpuiExpanderRow,
  CpuiRowSuffix,
  CpuiSpinRow,
  CpuiSwitchRow,
} from 'commonpoint-health-coreui/list';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiHeaderSuffix, CpuiPreferencesGroup } from './preferences-group';
import { CpuiPreferencesPage } from './preferences-page';

const meta: Meta<CpuiPreferencesPage> = {
  title: 'Lists/Preferences',
  component: CpuiPreferencesPage,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiPreferencesPage,
        CpuiPreferencesGroup,
        CpuiHeaderSuffix,
        CpuiActionRow,
        CpuiButtonRow,
        CpuiEntryRow,
        CpuiExpanderRow,
        CpuiRowSuffix,
        CpuiSpinRow,
        CpuiSwitchRow,
        CpuiButton,
        CpuiIcon,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/preferences`. `cpui-preferences-page` scrolls and clamps its groups ' +
          'to 600px (`title` names it, `description` shows at the top, `descriptionCentered`, an ' +
          '`[cpuiPageBanner]` above). `cpui-preferences-group` (`title`, `description`, `[cpuiHeaderSuffix]`, ' +
          '`separateRows`) takes rows directly and shows them as a boxed list. ' +
          'Harnesses: `commonpoint-health-coreui/preferences/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiPreferencesPage>;

export const Page: Story = {
  render: () => ({
    template: `
      <cpui-preferences-page class="background" title="Alerts" description="Changes apply to all your devices."
                            style="block-size: 600px">
        <cpui-preferences-group title="Notifications" description="How you are alerted to new results">
          <button cpui-button flat cpuiHeaderSuffix>Reset</button>
          <cpui-switch-row title="Critical results" subtitle="Also when the chart is closed" [active]="true" />
          <cpui-switch-row title="Routine results" />
          <cpui-spin-row title="Repeat every" subtitle="minutes" [min]="1" [max]="60" [value]="5" />
        </cpui-preferences-group>
        <cpui-preferences-group title="Contact">
          <cpui-entry-row title="Pager number" />
          <cpui-expander-row title="Escalation" subtitle="When nobody acknowledges">
            <cpui-action-row title="Charge nurse" subtitle="After 10 minutes" property />
            <cpui-action-row title="Attending" subtitle="After 20 minutes" property />
          </cpui-expander-row>
        </cpui-preferences-group>
        <cpui-preferences-group title="Separate rows" [separateRows]="true">
          <cpui-action-row title="Export settings" activatable>
            <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
          </cpui-action-row>
          <cpui-button-row title="Restore Defaults" variant="destructive" />
        </cpui-preferences-group>
      </cpui-preferences-page>`,
  }),
};
