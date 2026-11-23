// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwFadingLabel } from './fading-label';

const meta: Meta<AdwFadingLabel> = {
  title: 'Layout/Fading label',
  component: AdwFadingLabel,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwFadingLabel] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/layout`. `adw-fading-label` (AdwFadingLabel) shows `label` on one line and ' +
          'fades it out over 18px where it does not fit, instead of an ellipsis. `align` (0–1) places the text: 0 ' +
          'keeps the start in view, 1 the end, between both edges fade. Its direction follows the text ' +
          '(`dir="auto"`). The whole text stays in the DOM and is the tooltip while cut (decision 0038). Harness: ' +
          '`adwaita-clinical/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwFadingLabel>;

const NAME = 'Benjamin Franklin-Montgomery, Cardiology Ward 4';

/** `align` 0, 0.5 and 1 on a cut label, then a label that fits (no fade), beside an ellipsis. */
export const Align: Story = {
  render: () => ({
    props: { name: NAME },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px; inline-size: 220px">
        <adw-fading-label [label]="name" />
        <adw-fading-label [label]="name" [align]="0.5" />
        <adw-fading-label [label]="name" [align]="1" />
        <adw-fading-label label="Ada Lovelace" [align]="0.5" />
        <span [title]="name" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ name }}</span>
      </div>`,
  }),
};

/** Right-to-left text fades at its own end whatever the page direction; neutral text follows the page. */
export const RightToLeftText: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px; inline-size: 220px">
        <adw-fading-label label="بنيامين فرانكلين مونتغمري، جناح أمراض القلب الرابع، الطابق الثاني" />
        <adw-fading-label label="0042-7781 · 0042-1170 · 0042-5530 · 0042-0901" />
      </div>`,
  }),
};

/** As tab titles fade in libadwaita: a heading-weight label in a narrow box. */
export const InAHeading: Story = {
  render: () => ({
    props: { name: NAME },
    template: `
      <div class="background" style="padding: 12px; inline-size: 180px">
        <adw-fading-label class="heading" [label]="name" />
      </div>`,
  }),
};
