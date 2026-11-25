// SPDX-License-Identifier: LGPL-3.0-or-later
//
// libadwaita's named colours (styles/tokens/_colors.generated.scss) as
// surfaces with their foreground colour, the palette, and the brand colours
// (styles/_brand.scss; Storybook configures demo ones in .storybook/storybook.scss).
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

const BRAND = [
  { name: 'demo-navy', source: '#1f3a5f' },
  { name: 'demo-sun', source: '#f2b705' },
  { name: 'demo-sky', source: '#4a90d9' },
];

/**
 * `$brand-colors` (decision 0052). Each colour as configured, then `.brand-<name>-bg`,
 * `.brand-<name>-fg-light` and `.brand-<name>-fg-dark` (text on light and dark backgrounds), each changed as little as
 * possible to reach WCAG AA (darkened or lightened; darkened on a tie).
 */
export const Brand: Story = {
  render: () => ({
    props: { colors: BRAND },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 16px">
        @for (c of colors; track c.name) {
          <div style="display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); align-items: stretch">
            <div class="card" style="padding: 12px; display: flex; gap: 12px; align-items: center">
              <div role="img" [attr.aria-label]="c.name + ' as configured'" [style.background-color]="c.source"
                   style="inline-size: 2rem; block-size: 2rem; border-radius: 6px; flex: none"></div>
              <div><div class="heading">{{ c.name }}</div><code class="monospace caption">{{ c.source }}</code></div>
            </div>
            <div [class]="'card brand-' + c.name + '-bg'" style="padding: 12px">
              <div class="heading">Fill</div>
              <code class="monospace caption">.brand-{{ c.name }}-bg</code>
            </div>
            <div style="padding: 12px; border-radius: 12px; color-scheme: light; background: var(--window-bg-color)">
              <div [class]="'heading brand-' + c.name + '-fg-light'">Text on light</div>
              <code [class]="'monospace caption brand-' + c.name + '-fg-light'">.brand-{{ c.name }}-fg-light</code>
            </div>
            <div style="padding: 12px; border-radius: 12px; color-scheme: dark; background: var(--window-bg-color)">
              <div [class]="'heading brand-' + c.name + '-fg-dark'">Text on dark</div>
              <code [class]="'monospace caption brand-' + c.name + '-fg-dark'">.brand-{{ c.name }}-fg-dark</code>
            </div>
          </div>
        }
      </div>
    `,
  }),
};
