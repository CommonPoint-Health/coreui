// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { CpuiActionRow, CpuiBoxedList } from 'commonpoint-health-coreui/list';
import { CpuiClamp } from './clamp';

const meta: Meta<CpuiClamp> = {
  title: 'Containers/Clamp',
  component: CpuiClamp,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiClamp, CpuiBoxedList, CpuiActionRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-clamp` (CpuiClamp) limits its children to `maximumSize` ' +
          '(600) and centres them; below `tighteningThreshold` (400) they take the whole width, and between ' +
          'the two the margins grow gradually (ease-out-cubic, as adw-clamp-layout.c): the maximum is reached ' +
          'once the clamp is threshold + 3 × (maximum − threshold) wide. `unit` px | pt | sp (default sp: ' +
          'follows the text size), `orientation` horizontal | vertical. Children get `.small`, `.medium` or ' +
          '`.large` for their room; `sizeClass` reads it. Harness: `commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiClamp>;

const rows = `
  <cpui-boxed-list aria-label="Vitals">
    <cpui-action-row title="Heart rate" subtitle="72 bpm" />
    <cpui-action-row title="Blood pressure" subtitle="118/76 mmHg" />
  </cpui-boxed-list>`;
const frame = 'max-inline-size: 100%; outline: 1px dashed currentColor; outline-offset: -1px';

/** A 400 / 300 clamp in containers of three widths: small (all of it), medium (easing) and large (400). */
export const Widths: Story = {
  render: () => ({
    props: { widths: [280, 450, 700] },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        @for (w of widths; track w) {
          <section>
            <h2 class="heading" style="margin: 0 0 6px">Container {{ w }}px</h2>
            <div style="${frame}" [style.inline-size.px]="w">
              <cpui-clamp [maximumSize]="400" [tighteningThreshold]="300">${rows}</cpui-clamp>
            </div>
          </section>
        }
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const children = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('cpui-clamp')].map((c) => c.firstElementChild as HTMLElement);
    await waitFor(() => expect(children()[2]!.classList).toContain('large'));
    await expect(children()[0]!.classList).toContain('small');
    await expect(children()[1]!.classList).toContain('medium');
    // 450px: progress 150 / 300 → 300 + 100 × (1 − 0.5³) = 387px.
    await expect(Math.round(children()[1]!.getBoundingClientRect().width)).toBe(387);
    await expect(Math.round(children()[2]!.getBoundingClientRect().width)).toBe(400);
  },
};

/** The defaults (600 / 400) across the page, and a clamp of the height. */
export const DefaultsAndVertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        <section>
          <h2 class="heading" style="margin: 0 0 6px">Defaults: maximumSize 600, tighteningThreshold 400</h2>
          <cpui-clamp>${rows}</cpui-clamp>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">Vertical, at most 80px high, in a 160px box</h2>
          <cpui-clamp orientation="vertical" unit="px" [maximumSize]="80" [tighteningThreshold]="40"
                     style="block-size: 160px; ${frame}">
            <div class="card" style="display: grid; place-items: center">Clamped height</div>
          </cpui-clamp>
        </section>
      </div>`,
  }),
};
