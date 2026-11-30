// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiWrapBox } from './wrap-box';

const meta: Meta<CpuiWrapBox> = {
  title: 'Containers/Wrap box',
  component: CpuiWrapBox,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiWrapBox, CpuiButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-wrap-box` (CpuiWrapBox) wraps its children into lines like ' +
          'words: `childSpacing` / `lineSpacing` (+ `…Unit` px | pt | sp), `justify` none | fill | spread with ' +
          '`justifyLastLine`, `align` (0 start, 0.5 centre, 1 end), `packDirection` start-to-end | end-to-start, ' +
          '`wrapReverse`, `wrapPolicy` natural | minimum, `lineHomogeneous`, `naturalLineLength` (+ unit) and ' +
          '`orientation`. Flexbox does the layout (decision 0034): `align` rounds to start, centre or end, and an ' +
          'unjustified last line packs at its start. Harness: `commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiWrapBox>;

const tags = ['Allergies', 'Medications', 'Problems', 'Vitals', 'Immunizations', 'Lab results', 'Notes', 'Orders'];
const buttons = `@for (t of tags; track t) { <button cpui-button>{{ t }}</button> }`;
const frame = 'outline: 1px dashed currentColor; outline-offset: 2px; inline-size: 380px; max-inline-size: 100%';

/** The justify modes in a 380px box, with and without the last line. */
export const Justify: Story = {
  render: () => ({
    props: { tags },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        @for (j of ['none', 'fill', 'spread']; track j) {
          <section>
            <h2 class="heading" style="margin: 0 0 6px">justify {{ j }}</h2>
            <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" [justify]="$any(j)" style="${frame}">${buttons}</cpui-wrap-box>
          </section>
        }
        <section>
          <h2 class="heading" style="margin: 0 0 6px">justify fill, justifyLastLine</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" justify="fill" justifyLastLine style="${frame}">${buttons}</cpui-wrap-box>
        </section>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const boxes = [...canvasElement.querySelectorAll<HTMLElement>('cpui-wrap-box')];
    const fill = boxes[1]!;
    const first = fill.children[0]!.getBoundingClientRect();
    const box = fill.getBoundingClientRect();
    // A full fill line reaches both edges.
    await waitFor(() => expect(Math.round(first.left)).toBe(Math.round(box.left)));
    const firstLine = [...fill.children].filter((c) => c.getBoundingClientRect().top === first.top);
    await expect(Math.round(firstLine.at(-1)!.getBoundingClientRect().right)).toBe(Math.round(box.right));
  },
};

/** Alignment of unjustified lines, end-to-start packing and reversed wrapping. */
export const AlignAndDirection: Story = {
  render: () => ({
    props: { tags },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        <section>
          <h2 class="heading" style="margin: 0 0 6px">align 0.5</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" [align]="0.5" style="${frame}">${buttons}</cpui-wrap-box>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">align 1</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" [align]="1" style="${frame}">${buttons}</cpui-wrap-box>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">packDirection end-to-start</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" packDirection="end-to-start" style="${frame}">${buttons}</cpui-wrap-box>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">wrapReverse</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" wrapReverse style="${frame}">${buttons}</cpui-wrap-box>
        </section>
      </div>`,
  }),
};

/** Equal lines (a two-line child makes every line as tall), and the minimum wrap policy. */
export const LinesAndPolicy: Story = {
  render: () => ({
    props: { tags },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        <section>
          <h2 class="heading" style="margin: 0 0 6px">lineHomogeneous</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" lineHomogeneous style="${frame}">
            <button cpui-button>Blood<br />pressure</button>
            ${buttons}
          </cpui-wrap-box>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">wrapPolicy minimum (children shrink before wrapping)</h2>
          <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" wrapPolicy="minimum" style="${frame}">
            <div class="card" style="padding: 6px 12px">Ward 4B, bed 12, cardiology</div>
            <div class="card" style="padding: 6px 12px">Admitted 14 November, attending Dr Okafor</div>
          </cpui-wrap-box>
        </section>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>('cpui-wrap-box')!;
    await waitFor(() => {
      const heights = [...box.children].map((c) => Math.round(c.getBoundingClientRect().height));
      expect(new Set(heights).size).toBe(1);
    });
  },
};

/** A vertical box (columns, 140px high) and a box sized to its content with naturalLineLength. */
export const VerticalAndNaturalLength: Story = {
  render: () => ({
    props: { tags },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 16px">
        <section>
          <h2 class="heading" style="margin: 0 0 6px">orientation vertical</h2>
          <cpui-wrap-box orientation="vertical" [childSpacing]="6" [lineSpacing]="6"
                        style="block-size: 140px; outline: 1px dashed currentColor; outline-offset: 2px">${buttons}</cpui-wrap-box>
        </section>
        <section>
          <h2 class="heading" style="margin: 0 0 6px">naturalLineLength 240, in an inline-block</h2>
          <div style="display: inline-block; outline: 1px dashed currentColor; outline-offset: 2px">
            <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" [naturalLineLength]="240">${buttons}</cpui-wrap-box>
          </div>
        </section>
      </div>`,
  }),
};
