// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiCheck } from './check';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const col = 'display: grid; gap: 2px';
const lbl = 'display: flex; align-items: center; gap: 4px';

const meta: Meta<CpuiCheck> = {
  title: 'Controls/Check',
  component: CpuiCheck,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiCheck] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/check`. `input[type=checkbox][cpui-check]` and ' +
          '`input[type=radio][cpui-check]` keep the native input: labels, keyboard, form submission and ' +
          "Angular's own checkbox / radio value accessors (decision 0008). `indeterminate` shows the mixed " +
          'state on check boxes; `selectionMode` is the round variant for selecting items. Invalid form ' +
          'controls get `aria-invalid`. Group radios in a `role="radiogroup"` with a label. ' +
          'Harness: `commonpoint-health-coreui/check/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiCheck>;

export const Checkboxes: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${col}">
          <label style="${lbl}"><input type="checkbox" cpui-check /> Unchecked</label>
          <label style="${lbl}"><input type="checkbox" cpui-check checked /> Checked</label>
          <label style="${lbl}"><input type="checkbox" cpui-check [indeterminate]="true" /> Indeterminate</label>
          <label style="${lbl}"><input type="checkbox" cpui-check disabled /> Unchecked, disabled</label>
          <label style="${lbl}"><input type="checkbox" cpui-check checked disabled /> Checked, disabled</label>
          <label style="${lbl}"><input type="checkbox" cpui-check [indeterminate]="true" disabled /> Indeterminate, disabled</label>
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
          <label style="${lbl}"><input type="radio" cpui-check name="route" value="oral" checked /> Oral</label>
          <label style="${lbl}"><input type="radio" cpui-check name="route" value="iv" /> Intravenous</label>
          <label style="${lbl}"><input type="radio" cpui-check name="route" value="im" disabled /> Intramuscular (disabled)</label>
        </div>
        <div role="radiogroup" aria-label="Disabled group" style="${col}">
          <label style="${lbl}"><input type="radio" cpui-check name="d" checked disabled /> Checked, disabled</label>
        </div>
      </div>`,
  }),
};

export const SelectionMode: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="display: flex; gap: 8px; align-items: center">
          <input type="checkbox" cpui-check selectionMode aria-label="Select result 1" />
          <input type="checkbox" cpui-check selectionMode checked aria-label="Select result 2" />
          <input type="checkbox" cpui-check selectionMode [indeterminate]="true" aria-label="Select all" />
          <input type="radio" cpui-check selectionMode name="sm" aria-label="Option A" />
          <input type="radio" cpui-check selectionMode name="sm" checked aria-label="Option B" />
        </div>
      </div>`,
  }),
};
