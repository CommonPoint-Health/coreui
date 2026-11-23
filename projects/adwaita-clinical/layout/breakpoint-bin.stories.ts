// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { AdwBreakpoint } from 'adwaita-clinical';
import { AdwActionRow, AdwBoxedList } from 'adwaita-clinical/list';
import { AdwBreakpointBin } from './breakpoint-bin';

const meta: Meta<AdwBreakpointBin> = {
  title: 'Containers/Breakpoint Bin',
  component: AdwBreakpointBin,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwBreakpointBin, AdwBreakpoint, AdwBoxedList, AdwActionRow] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/layout`. `adw-breakpoint-bin` (AdwBreakpointBin) makes the ' +
          '`adwBreakpoint` directives inside it follow its own size instead of the window: a panel, card or ' +
          'dialog can change its layout where it is placed. Conditions use libadwaita\'s syntax ' +
          '(`max-width: 500px`, `min-aspect-ratio: 4/3`, `and` / `or`, units px, pt, sp). Only one breakpoint ' +
          'applies at a time, the last matching one: `currentBreakpoint`, also as `data-ac-breakpoint` on the ' +
          'bin. `adwBreakpoint` has `apply` / `unapply` outputs (long form, `<ng-template [adwBreakpoint]>`). ' +
          'Give the bin its size from its container: it has no minimum size of its own. `matches(condition)` ' +
          'checks one condition. Names from `ADW_BREAKPOINTS` work as conditions (`small` = `max-width: 400sp`, ' +
          '`medium` = `max-width: 550sp`). The bin is also a CSS container named `adw-breakpoint-bin`: in Sass, ' +
          '`@include adw.breakpoint(small, $in: bin) { … }` styles its contents by its width, and ' +
          '`adw.breakpoint(\'max-width: 550sp\')` by the window\'s (decision 0039). Harness: `AdwBreakpointBinHarness` in `adwaita-clinical/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwBreakpointBin>;

const bin = (width: number) => `
  <adw-breakpoint-bin style="inline-size: ${width}px; max-inline-size: 100%; outline: 1px dashed currentColor">
    <div style="padding: 12px">
      <ng-template [adwBreakpoint]="'max-width: 400px'" [adwBreakpointElse]="wide${width}">
        <adw-boxed-list aria-label="Vitals, ${width}px">
          <adw-action-row title="Heart rate" subtitle="72 bpm" />
          <adw-action-row title="Blood pressure" subtitle="118/76 mmHg" />
        </adw-boxed-list>
      </ng-template>
      <ng-template #wide${width}>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">
          <adw-boxed-list aria-label="Heart rate, ${width}px"><adw-action-row title="Heart rate" subtitle="72 bpm" /></adw-boxed-list>
          <adw-boxed-list aria-label="Blood pressure, ${width}px"><adw-action-row title="Blood pressure" subtitle="118/76 mmHg" /></adw-boxed-list>
        </div>
      </ng-template>
    </div>
  </adw-breakpoint-bin>`;

/** The same content in a 360px and a 600px bin: a stacked list in the narrow one, two columns in the wide one. */
export const Widths: Story = {
  render: () => ({
    template: `<div class="background" style="display: grid; gap: 24px; padding: 24px">${bin(360)}${bin(600)}</div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect([...canvasElement.querySelectorAll('.adw-breakpoint-bin')].map((b) => b.getAttribute('data-ac-breakpoint'))).toEqual([
        'max-width: 400px',
        null,
      ]),
    );
  },
};

/**
 * Styles alone: `.ac-story-vitals` has two columns, one with `@include adw.breakpoint(small, $in: bin)`
 * (a container query on the bin). No `adwBreakpoint` directive here.
 */
export const StylesFollowTheBin: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding: 24px">
        @for (width of [360, 600]; track width) {
          <adw-breakpoint-bin [style.inline-size.px]="width" style="max-inline-size: 100%; outline: 1px dashed currentColor">
            <div class="ac-story-vitals" style="padding: 12px">
              <adw-boxed-list [attr.aria-label]="'Heart rate, ' + width + 'px'"><adw-action-row title="Heart rate" subtitle="72 bpm" /></adw-boxed-list>
              <adw-boxed-list [attr.aria-label]="'Blood pressure, ' + width + 'px'"><adw-action-row title="Blood pressure" subtitle="118/76 mmHg" /></adw-boxed-list>
            </div>
          </adw-breakpoint-bin>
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
