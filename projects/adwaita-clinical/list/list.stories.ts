// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwCheck } from 'adwaita-clinical/check';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwActionRow, AdwRowBody, AdwRowPrefix, AdwRowSuffix } from './action-row';
import { AdwBoxedList, AdwListBox } from './list';
import { AdwActivatableWidget } from './list-base';
import { AdwListBoxRow } from './row';

const page = 'padding: 16px; display: grid; gap: 24px; max-inline-size: 36em';
const label = 'class="heading" style="margin: 0 0 6px"';

const meta: Meta<AdwBoxedList> = {
  title: 'Lists/Boxed list',
  component: AdwBoxedList,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        AdwBoxedList,
        AdwListBox,
        AdwListBoxRow,
        AdwActionRow,
        AdwRowPrefix,
        AdwRowSuffix,
        AdwRowBody,
        AdwActivatableWidget,
        AdwSwitch,
        AdwCheck,
        AdwButton,
        AdwIcon,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/list`. `adw-boxed-list` (`.boxed-list`, `separate` → ' +
          '`.boxed-list-separate`) and `adw-list-box` (plain list: `separators`, `richList`) hold rows: ' +
          '`adw-action-row` (title, subtitle, icon, `adwRowPrefix` / `adwRowSuffix` / `adwRowBody` content) or ' +
          '`adw-list-box-row` (any content). `selectionMode="none"` (default) is a `list`; rows may hold ' +
          'controls; `activatable` rows get an activator (`activated`, or a link with `href`); ' +
          '`adwActivatableWidget` makes a click on the row click that control. Up / Down / Home / End move ' +
          'between activatable rows. `single` / `browse` / `multiple` make an APG listbox with `[(value)]` or ' +
          'Angular forms; options hold no controls. Harnesses: `adwaita-clinical/list/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBoxedList>;

export const BoxedList: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label}>Boxed list</h2>
          <adw-boxed-list>
            <adw-action-row title="Lab results" subtitle="3 new since yesterday" activatable>
              <adw-icon adwRowSuffix name="go-next-symbolic" />
            </adw-action-row>
            <adw-action-row title="Notify on critical results" subtitle="Also when the chart is closed">
              <button adw-switch adwRowSuffix adwActivatableWidget [active]="true"></button>
            </adw-action-row>
            <adw-action-row title="Include inactive orders">
              <input type="checkbox" adw-check adwRowPrefix adwActivatableWidget />
            </adw-action-row>
            <adw-action-row title="Care team" subtitle="4 members">
              <button adw-button flat adwRowSuffix>Edit</button>
            </adw-action-row>
            <adw-action-row title="Discharge summary" subtitle="Not available yet" activatable disabled />
          </adw-boxed-list>
        </div>
        <div>
          <h2 ${label}>Separate</h2>
          <adw-boxed-list separate>
            <adw-action-row title="Morning round" subtitle="Ward 4B" activatable />
            <adw-action-row title="Afternoon round" subtitle="Ward 2A" activatable />
          </adw-boxed-list>
        </div>
        <div class="osd" style="padding: 12px; border-radius: 12px">
          <adw-boxed-list>
            <adw-action-row title="On an OSD surface" activatable />
            <adw-action-row title="Second row" activatable />
          </adw-boxed-list>
        </div>
      </div>`,
  }),
};

export const ActionRows: Story = {
  render: () => ({
    template: `
      <div class="background" style="${page}">
        <adw-boxed-list>
          <adw-action-row title="Title only" />
          <adw-action-row title="Title and subtitle" subtitle="The subtitle is smaller and dimmed" />
          <adw-action-row title="With an icon" subtitle="iconName" iconName="heart-symbolic" />
          <adw-action-row title="Link row" subtitle='href="#"' href="#" activatable>
            <adw-icon adwRowSuffix name="go-next-symbolic" />
          </adw-action-row>
          <adw-action-row title="A long title that is cut off after one line because titleLines is set to one"
                          titleLines="1"
                          subtitle="A long subtitle that wraps onto several lines, as GTK wraps labels by word and character, until subtitleLines cuts it off after the second line"
                          subtitleLines="2" />
          <adw-action-row title="Medical record number" subtitle="0042-7781-55" property monospace subtitleSelectable />
          <adw-action-row title="Attending" subtitle="Dr. Imani Okafor" property />
          <adw-action-row title="With a body" subtitle="Content below the title">
            <p adwRowBody class="body" style="margin: 0">
              The body spans the row under the header (AdwActionRow:body).
            </p>
          </adw-action-row>
        </adw-boxed-list>
      </div>`,
  }),
};

export const Selection: Story = {
  render: () => ({
    props: { ward: 'b', wards: ['a', 'c'] },
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label} id="sel-single">Single (selection follows focus)</h2>
          <adw-boxed-list selectionMode="single" [(value)]="ward" aria-labelledby="sel-single">
            <adw-action-row value="a" title="Ward 4A" subtitle="Cardiology" />
            <adw-action-row value="b" title="Ward 4B" subtitle="Cardiology" />
            <adw-action-row value="c" title="Ward 2A" subtitle="Closed" disabled />
            <adw-action-row value="d" title="Ward 2B" subtitle="Oncology" />
          </adw-boxed-list>
        </div>
        <div>
          <h2 ${label} id="sel-multi">Multiple (Ctrl / Shift, Space toggles)</h2>
          <adw-boxed-list selectionMode="multiple" separate [(value)]="wards" aria-labelledby="sel-multi">
            <adw-action-row value="a" title="Ward 4A" />
            <adw-action-row value="b" title="Ward 4B" />
            <adw-action-row value="c" title="Ward 2A" />
          </adw-boxed-list>
        </div>
      </div>`,
  }),
};

export const PlainList: Story = {
  render: () => ({
    props: { unit: 'icu' },
    template: `
      <div class="background" style="${page}">
        <div>
          <h2 ${label}>Separators</h2>
          <adw-list-box separators>
            <adw-action-row title="Heart rate" subtitle="72 bpm" property />
            <adw-action-row title="Blood pressure" subtitle="118 / 76 mmHg" property />
            <adw-action-row title="SpO₂" subtitle="98 %" property />
          </adw-list-box>
        </div>
        <div>
          <h2 ${label} id="plain-unit">Rich list, single selection</h2>
          <adw-list-box richList selectionMode="browse" [(value)]="unit" aria-labelledby="plain-unit">
            <adw-list-box-row value="icu">Intensive care</adw-list-box-row>
            <adw-list-box-row value="ed">Emergency department</adw-list-box-row>
            <adw-list-box-row value="ped">Paediatrics</adw-list-box-row>
          </adw-list-box>
        </div>
      </div>`,
  }),
};
