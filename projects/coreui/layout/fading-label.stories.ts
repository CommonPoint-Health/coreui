// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiFadingLabel } from './fading-label';

const meta: Meta<CpuiFadingLabel> = {
  title: 'Layout/Fading label',
  component: CpuiFadingLabel,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiFadingLabel] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-fading-label` (CpuiFadingLabel) shows `label` on one line and ' +
          'fades it out over 18px where it does not fit, instead of an ellipsis. `align` (0–1) places the text: 0 ' +
          'keeps the start in view, 1 the end, between both edges fade. Its direction follows the text ' +
          '(`dir="auto"`). The whole text stays in the DOM and is the tooltip while cut (decision 0038). Harness: ' +
          '`commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiFadingLabel>;

const NAME = 'Benjamin Franklin-Montgomery, Cardiology Ward 4';

/** `align` 0, 0.5 and 1 on a cut label, then a label that fits (no fade), beside an ellipsis. */
export const Align: Story = {
  render: () => ({
    props: { name: NAME },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px; inline-size: 220px">
        <cpui-fading-label [label]="name" />
        <cpui-fading-label [label]="name" [align]="0.5" />
        <cpui-fading-label [label]="name" [align]="1" />
        <cpui-fading-label label="Ada Lovelace" [align]="0.5" />
        <span [title]="name" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ name }}</span>
      </div>`,
  }),
};

/** Right-to-left text fades at its own end whatever the page direction; neutral text follows the page. */
export const RightToLeftText: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px; inline-size: 220px">
        <cpui-fading-label label="بنيامين فرانكلين مونتغمري، جناح أمراض القلب الرابع، الطابق الثاني" />
        <cpui-fading-label label="0042-7781 · 0042-1170 · 0042-5530 · 0042-0901" />
      </div>`,
  }),
};

/** As tab titles fade in libadwaita: a heading-weight label in a narrow box. */
export const InAHeading: Story = {
  render: () => ({
    props: { name: NAME },
    template: `
      <div class="background" style="padding: 12px; inline-size: 180px">
        <cpui-fading-label class="heading" [label]="name" />
      </div>`,
  }),
};
