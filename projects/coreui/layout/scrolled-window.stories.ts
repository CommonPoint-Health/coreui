// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiScrolledWindow } from './scrolled-window';

const meta: Meta<CpuiScrolledWindow> = {
  title: 'Containers/Scrolled window',
  component: CpuiScrolledWindow,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiScrolledWindow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `[cpuiScrolledWindow]` makes a scroll container with ' +
          "libadwaita's undershoot shades (`undershoot`: `top`, `bottom`, `start`, `end`, mirrored in RTL): a " +
          'shadow at each chosen edge while content is scrolled past it, drawn by CSS alone. The fill is ' +
          '`--cpui-undershoot-bg` (the view colour by default). The `.cpui-scrolled-window.undershoot-*` classes ' +
          'work without the directive. Harness: `CpuiScrolledWindowHarness` in `commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiScrolledWindow>;

const notes = Array.from({ length: 14 }, (_, i) => `Observation ${i + 1}: pulse 72, BP 118/76, SpO₂ 98 %`);
const box = 'block-size: 160px; inline-size: 300px; border: 1px solid var(--border-color); border-radius: 12px';

/** Scrolled to the middle, so the top and bottom shades both show; the second one scrolls sideways. */
export const Undershoot: Story = {
  render: () => ({
    props: { notes },
    template: `
      <div class="background" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 24px; align-items: start">
        <div cpuiScrolledWindow undershoot="top bottom" tabindex="0" aria-label="Observations" style="${box}">
          @for (n of notes; track n) { <p class="body" style="margin: 0; padding: 6px 12px">{{ n }}</p> }
        </div>
        <div cpuiScrolledWindow undershoot="start end" tabindex="0" aria-label="Timeline" style="${box}; block-size: auto">
          <p class="body" style="margin: 0; padding: 12px; white-space: nowrap">
            08:00 Admitted · 09:15 Bloods taken · 10:30 Chest X-ray · 12:00 Reviewed by registrar · 14:45 Transferred to Ward 4B
          </p>
        </div>
      </div>`,
  }),
  // Scroll once the content exists, so both shades of each box show.
  play: async ({ canvasElement }) => {
    const [vertical, horizontal] = canvasElement.querySelectorAll<HTMLElement>('.cpui-scrolled-window');
    vertical!.scrollTop = 120;
    horizontal!.scrollLeft = 200;
  },
};
