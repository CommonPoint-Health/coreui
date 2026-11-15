// SPDX-License-Identifier: LGPL-3.0-or-later
//
// libadwaita's named colours (styles/tokens/_colors.generated.scss) as
// surfaces with their foreground colour, plus the palette.
import type { Meta, StoryObj } from '@storybook/angular-vite';

const meta: Meta = {
  title: 'Foundations/Colors',
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj;

const SURFACES = [
  'window', 'view', 'headerbar', 'sidebar', 'secondary-sidebar', 'card', 'dialog', 'popover',
  'thumbnail', 'overview', 'accent', 'destructive', 'success', 'warning', 'error',
];

const STANDALONE = ['accent', 'destructive', 'success', 'warning', 'error'];

export const Surfaces: Story = {
  render: () => ({
    props: { surfaces: SURFACES },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr))">
        @for (s of surfaces; track s) {
          <div class="card" [style.background-color]="'var(--' + s + '-bg-color)'" [style.color]="'var(--' + s + '-fg-color)'"
               style="padding: 12px; min-block-size: 4rem">
            <div class="heading">{{ s }}</div>
            <code class="monospace caption">--{{ s }}-bg-color</code>
          </div>
        }
      </div>
    `,
  }),
};

export const Standalone: Story = {
  render: () => ({
    props: { colors: STANDALONE },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 8px">
        @for (c of colors; track c) {
          <div class="heading" [style.color]="'var(--' + c + '-color)'">--{{ c }}-color: text and icons on window and view backgrounds</div>
        }
      </div>
    `,
  }),
};

const PALETTE = ['blue', 'green', 'yellow', 'orange', 'red', 'purple', 'brown', 'light', 'dark'];

export const Palette: Story = {
  render: () => ({
    props: { hues: PALETTE, steps: [1, 2, 3, 4, 5] },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 4px">
        @for (h of hues; track h) {
          <div style="display: grid; grid-template-columns: 6rem repeat(5, 1fr); gap: 4px; align-items: center">
            <span class="caption-heading">{{ h }}</span>
            @for (n of steps; track n) {
              <div role="img" [attr.aria-label]="'--' + h + '-' + n"
                   [style.background-color]="'var(--' + h + '-' + n + ')'" style="block-size: 2rem; border-radius: 6px"></div>
            }
          </div>
        }
      </div>
    `,
  }),
};
