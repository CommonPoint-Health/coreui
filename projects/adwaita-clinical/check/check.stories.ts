// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwCheck } from './check';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const col = 'display: grid; gap: 2px';
const lbl = 'display: flex; align-items: center; gap: 4px';

const meta: Meta<AdwCheck> = {
  title: 'Controls/Check',
  component: AdwCheck,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwCheck] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/check`. `input[type=checkbox][adw-check]` and ' +
          '`input[type=radio][adw-check]` keep the native input: labels, keyboard, form submission and ' +
          "Angular's own checkbox / radio value accessors (decision 0008). `indeterminate` shows the mixed " +
          'state on check boxes; `selectionMode` is the round variant for selecting items. Invalid form ' +
          'controls get `aria-invalid`. Group radios in a `role="radiogroup"` with a label. ' +
          'Harness: `adwaita-clinical/check/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwCheck>;

export const Checkboxes: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${col}">
          <label style="${lbl}"><input type="checkbox" adw-check /> Unchecked</label>
          <label style="${lbl}"><input type="checkbox" adw-check checked /> Checked</label>
          <label style="${lbl}"><input type="checkbox" adw-check [indeterminate]="true" /> Indeterminate</label>
          <label style="${lbl}"><input type="checkbox" adw-check disabled /> Unchecked, disabled</label>
          <label style="${lbl}"><input type="checkbox" adw-check checked disabled /> Checked, disabled</label>
          <label style="${lbl}"><input type="checkbox" adw-check [indeterminate]="true" disabled /> Indeterminate, disabled</label>
        </div>
      </div>`,
  }),
};

export const Radios: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div role="radiogroup" aria-labelledby="route-label" style="${col}">
          <span id="route-label" class="heading">Route</span>
          <label style="${lbl}"><input type="radio" adw-check name="route" value="oral" checked /> Oral</label>
          <label style="${lbl}"><input type="radio" adw-check name="route" value="iv" /> Intravenous</label>
          <label style="${lbl}"><input type="radio" adw-check name="route" value="im" disabled /> Intramuscular (disabled)</label>
        </div>
        <div role="radiogroup" aria-label="Disabled group" style="${col}">
          <label style="${lbl}"><input type="radio" adw-check name="d" checked disabled /> Checked, disabled</label>
        </div>
      </div>`,
  }),
};

export const SelectionMode: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="display: flex; gap: 8px; align-items: center">
          <input type="checkbox" adw-check selectionMode aria-label="Select result 1" />
          <input type="checkbox" adw-check selectionMode checked aria-label="Select result 2" />
          <input type="checkbox" adw-check selectionMode [indeterminate]="true" aria-label="Select all" />
          <input type="radio" adw-check selectionMode name="sm" aria-label="Option A" />
          <input type="radio" adw-check selectionMode name="sm" checked aria-label="Option B" />
        </div>
      </div>`,
  }),
};
