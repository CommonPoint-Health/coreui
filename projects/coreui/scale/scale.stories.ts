// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CpuiScale, CpuiScaleWrapper, ScaleMark } from './scale';

const grid = 'padding: 16px; display: grid; gap: 16px; grid-template-columns: max-content minmax(0, 18rem); align-items: center';

const painMarks: ScaleMark[] = [
  { value: 0, label: '0' },
  { value: 5, label: '5' },
  { value: 10, label: '10' },
];
const tickMarks: ScaleMark[] = [0, 25, 50, 75, 100].map((value) => ({ value, position: 'before' }));

/** A touched control over its maximum, so the scale shows as invalid on render. */
function overLimit(): FormControl<number> {
  const control = new FormControl(90, { nonNullable: true, validators: Validators.max(80) });
  control.markAsTouched();
  return control;
}

const meta: Meta<CpuiScale> = {
  title: 'Controls/Scale',
  component: CpuiScale,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiScale, CpuiScaleWrapper, ReactiveFormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/scale`. `input[type=range][cpui-scale]` keeps the native slider (role, ' +
          "arrows / Page / Home / End, Angular's range accessor, decision 0008); `min`, `max`, `step`, `orientation`, " +
          '`[(value)]`. `cpui-scale-wrapper` adds GTK marks (`{ value, label?, position: before | after }`) and a value ' +
          'label (`drawValue`, `valuePosition`, `digits`, formatted for `LOCALE_ID`), both visual only. ' +
          '`fillLevel` + `showFillLevel` draw a second fill up to a value (e.g. how much has loaded); the slider ' +
          'stops there unless `restrictToFillLevel` is off. `hasOrigin` (on) draws the highlight from the minimum. ' +
          'Harnesses: `commonpoint-health-coreui/scale/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiScale>;

export const Horizontal: Story = {
  render: () => ({
    props: { overLimit: overLimit() },
    template: `
      <div class="background" style="${grid}">
        <label for="sc1">Volume</label><input type="range" cpui-scale id="sc1" [value]="40" />
        <label for="sc2">Minimum</label><input type="range" cpui-scale id="sc2" [value]="0" />
        <label for="sc3">Maximum</label><input type="range" cpui-scale id="sc3" [value]="100" />
        <label for="sc4">Disabled</label><input type="range" cpui-scale id="sc4" [value]="60" disabled />
        <label for="sc5">Over the limit</label><input type="range" cpui-scale id="sc5" [formControl]="overLimit" />
      </div>`,
  }),
};

export const MarksAndValue: Story = {
  render: () => ({
    props: { painMarks, tickMarks },
    template: `
      <div class="background" style="${grid}">
        <label for="m1">Pain score</label>
        <cpui-scale-wrapper [marks]="painMarks">
          <input type="range" cpui-scale id="m1" [min]="0" [max]="10" [value]="3" />
        </cpui-scale-wrapper>
        <label for="m2">Ticks above</label>
        <cpui-scale-wrapper [marks]="tickMarks">
          <input type="range" cpui-scale id="m2" [value]="75" />
        </cpui-scale-wrapper>
        <label for="m3">Value on top</label>
        <cpui-scale-wrapper drawValue [digits]="0">
          <input type="range" cpui-scale id="m3" [value]="64" />
        </cpui-scale-wrapper>
        <label for="m4">Value at end</label>
        <cpui-scale-wrapper drawValue valuePosition="end" [digits]="1">
          <input type="range" cpui-scale id="m4" [min]="35" [max]="42" [step]="0.1" [value]="37.2" />
        </cpui-scale-wrapper>
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    props: { tickMarks, painMarks },
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 32px; block-size: 12rem">
        <input type="range" cpui-scale orientation="vertical" aria-label="Level" [value]="70" />
        <cpui-scale-wrapper [marks]="painMarks" style="block-size: 100%">
          <input type="range" cpui-scale orientation="vertical" aria-label="Pain" [min]="0" [max]="10" [value]="5" />
        </cpui-scale-wrapper>
        <cpui-scale-wrapper drawValue valuePosition="bottom" [digits]="0" style="block-size: 100%">
          <input type="range" cpui-scale orientation="vertical" aria-label="Gain" [value]="30" />
        </cpui-scale-wrapper>
      </div>`,
  }),
};

export const FillLevelAndOrigin: Story = {
  name: 'Fill level and origin',
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <label for="sf1">Playback</label><input type="range" cpui-scale id="sf1" [max]="60" [value]="15" [fillLevel]="40" showFillLevel />
        <label for="sf2">Unrestricted</label><input type="range" cpui-scale id="sf2" [max]="60" [value]="50" [fillLevel]="25" showFillLevel [restrictToFillLevel]="false" />
        <label for="sf3">No origin</label><input type="range" cpui-scale id="sf3" [value]="40" [hasOrigin]="false" />
        <label for="sf4">Disabled</label><input type="range" cpui-scale id="sf4" [max]="60" [value]="15" [fillLevel]="40" showFillLevel disabled />
      </div>`,
  }),
};
