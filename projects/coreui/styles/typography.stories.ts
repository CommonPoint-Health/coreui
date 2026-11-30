// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Typography and state utility classes from styles/_utilities.scss
// (adw: widgets/_labels.scss).
import type { Meta, StoryObj } from '@storybook/angular-vite';

const meta: Meta = {
  title: 'Foundations/Typography',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Global utility classes, the same names as libadwaita\'s style classes. ' +
          'Emitted by `@include cpui.core` in the `cpui.utilities` layer.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

const sample = 'The quick brown fox jumps over the lazy dog';

export const Styles: Story = {
  render: () => ({
    props: { sample },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 12px; max-inline-size: 60ch">
        <div class="title-1">Title 1 · {{ sample }}</div>
        <div class="title-2">Title 2 · {{ sample }}</div>
        <div class="title-3">Title 3 · {{ sample }}</div>
        <div class="title-4">Title 4 · {{ sample }}</div>
        <div class="heading">Heading · {{ sample }}</div>
        <p class="body" style="margin: 0">Body · {{ sample }}. Body text uses a 140% line height so longer paragraphs stay readable.</p>
        <div class="caption-heading">Caption heading · {{ sample }}</div>
        <div class="caption">Caption · {{ sample }}</div>
        <div class="monospace">Monospace · MRN 0042-7781 · {{ sample }}</div>
        <div class="numeric">Numeric · 1111.11 / 8888.88</div>
        <div class="document">Document · {{ sample }}</div>
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 12px">
        <div>Default text</div>
        <div class="dimmed">Dimmed text</div>
        <div class="accent heading">Accent</div>
        <div class="success heading">Success</div>
        <div class="warning heading">Warning</div>
        <div class="error heading">Error</div>
      </div>
    `,
  }),
};
