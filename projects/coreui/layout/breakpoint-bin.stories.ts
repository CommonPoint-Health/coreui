// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { CpuiBreakpoint } from 'commonpoint-health-coreui';
import { CpuiActionRow, CpuiBoxedList } from 'commonpoint-health-coreui/list';
import { CpuiBreakpointBin } from './breakpoint-bin';

const meta: Meta<CpuiBreakpointBin> = {
  title: 'Containers/Breakpoint Bin',
  component: CpuiBreakpointBin,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiBreakpointBin, CpuiBreakpoint, CpuiBoxedList, CpuiActionRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-breakpoint-bin` (CpuiBreakpointBin) makes the ' +
          '`cpuiBreakpoint` directives inside it follow its own size instead of the window: a panel, card or ' +
          'dialog can change its layout where it is placed. Conditions use libadwaita\'s syntax ' +
          '(`max-width: 500px`, `min-aspect-ratio: 4/3`, `and` / `or`, units px, pt, sp). Only one breakpoint ' +
          'applies at a time, the last matching one: `currentBreakpoint`, also as `data-cpui-breakpoint` on the ' +
          'bin. `cpuiBreakpoint` has `apply` / `unapply` outputs (long form, `<ng-template [cpuiBreakpoint]>`). ' +
          'Give the bin its size from its container: it has no minimum size of its own. `matches(condition)` ' +
          'checks one condition. Names from `CPUI_BREAKPOINTS` work as conditions (`small` = `max-width: 400sp`, ' +
          '`medium` = `max-width: 550sp`). The bin is also a CSS container named `cpui-breakpoint-bin`: in Sass, ' +
          '`@include cpui.breakpoint(small, $in: bin) { … }` styles its contents by its width, and ' +
          '`cpui.breakpoint(\'max-width: 550sp\')` by the window\'s (decision 0039). Harness: `CpuiBreakpointBinHarness` in `commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiBreakpointBin>;

const bin = (width: number) => `
  <cpui-breakpoint-bin style="inline-size: ${width}px; max-inline-size: 100%; outline: 1px dashed currentColor">
    <div style="padding: 12px">
      <ng-template [cpuiBreakpoint]="'max-width: 400px'" [cpuiBreakpointElse]="wide${width}">
        <cpui-boxed-list aria-label="Vitals, ${width}px">
          <cpui-action-row title="Heart rate" subtitle="72 bpm" />
          <cpui-action-row title="Blood pressure" subtitle="118/76 mmHg" />
        </cpui-boxed-list>
      </ng-template>
      <ng-template #wide${width}>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">
          <cpui-boxed-list aria-label="Heart rate, ${width}px"><cpui-action-row title="Heart rate" subtitle="72 bpm" /></cpui-boxed-list>
          <cpui-boxed-list aria-label="Blood pressure, ${width}px"><cpui-action-row title="Blood pressure" subtitle="118/76 mmHg" /></cpui-boxed-list>
        </div>
      </ng-template>
    </div>
  </cpui-breakpoint-bin>`;

/** The same content in a 360px and a 600px bin: a stacked list in the narrow one, two columns in the wide one. */
export const Widths: Story = {
  render: () => ({
    template: `<div class="background" style="display: grid; gap: 24px; padding: 24px">${bin(360)}${bin(600)}</div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect([...canvasElement.querySelectorAll('.cpui-breakpoint-bin')].map((b) => b.getAttribute('data-cpui-breakpoint'))).toEqual([
        'max-width: 400px',
        null,
      ]),
    );
  },
};

/**
 * Styles alone: `.ac-story-vitals` has two columns, one with `@include cpui.breakpoint(small, $in: bin)`
 * (a container query on the bin). No `cpuiBreakpoint` directive here.
 */
export const StylesFollowTheBin: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding: 24px">
        @for (width of [360, 600]; track width) {
          <cpui-breakpoint-bin [style.inline-size.px]="width" style="max-inline-size: 100%; outline: 1px dashed currentColor">
            <div class="ac-story-vitals" style="padding: 12px">
              <cpui-boxed-list [attr.aria-label]="'Heart rate, ' + width + 'px'"><cpui-action-row title="Heart rate" subtitle="72 bpm" /></cpui-boxed-list>
              <cpui-boxed-list [attr.aria-label]="'Blood pressure, ' + width + 'px'"><cpui-action-row title="Blood pressure" subtitle="118/76 mmHg" /></cpui-boxed-list>
            </div>
          </cpui-breakpoint-bin>
        }
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    // One column where the bin is 400px wide or less (`small`, 400sp at the default text size).
    const grids = [...canvasElement.querySelectorAll<HTMLElement>('.ac-story-vitals')];
    // The rule lives in the Storybook stylesheet, which the story test runner does not load.
    if (getComputedStyle(grids[0]!).display !== 'grid') return;
    await waitFor(() => {
      for (const g of grids) {
        const expected = g.parentElement!.clientWidth <= 400 ? 1 : 2;
        expect(getComputedStyle(g).gridTemplateColumns.split(' ').length).toBe(expected);
      }
    });
    await expect(getComputedStyle(grids[0]!).gridTemplateColumns.split(' ').length).toBe(1);
  },
};

/** Drag the corner to resize the bin; the layout follows the bin, not the window. */
export const Resizable: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 24px">
        <div style="resize: horizontal; overflow: hidden; inline-size: 600px; min-inline-size: 200px; max-inline-size: 100%">
          ${bin(0).replace('inline-size: 0px; ', '')}
        </div>
      </div>`,
  }),
};
