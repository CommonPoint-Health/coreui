// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiEntry } from 'commonpoint-health-coreui/entry';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiOverlaySplitView, CpuiSplitContent, CpuiSplitSidebar } from 'commonpoint-health-coreui/navigation';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';
import { CpuiBottomBar, CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiBreakpointBin } from './breakpoint-bin';
import { CpuiLayout, CpuiLayoutChild, CpuiLayoutSlot, CpuiMultiLayoutView } from './multi-layout-view';

const meta: Meta<CpuiMultiLayoutView> = {
  title: 'Containers/Multi-layout view',
  component: CpuiMultiLayoutView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiMultiLayoutView,
        CpuiLayout,
        CpuiLayoutSlot,
        CpuiLayoutChild,
        CpuiBreakpointBin,
        CpuiOverlaySplitView,
        CpuiSplitSidebar,
        CpuiSplitContent,
        CpuiToolbarView,
        CpuiTopBar,
        CpuiBottomBar,
        CpuiHeaderBar,
        CpuiToggleGroup,
        CpuiToggle,
        CpuiButton,
        CpuiEntry,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-multi-layout-view` (CpuiMultiLayoutView) switches between ' +
          'layouts (`<ng-template cpuiLayout="name">`) that place the same children (`<ng-template ' +
          'cpuiLayoutChild="id">`) in `<cpui-layout-slot slotId="id">`s. `[(layoutName)]` picks the layout (the ' +
          'first when unset), e.g. from a breakpoint bin\'s size. Children are created once and moved between ' +
          'slots, so their state and focus survive a switch (decision 0035). Harness: ' +
          '`commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiMultiLayoutView>;

// adw-multi-layout-demo-dialog.ui: a sidebar beside the content when wide, in a bottom bar when narrow.
const layouts = `
  <ng-template cpuiLayout="wide">
    <cpui-overlay-split-view style="block-size: 100%">
      <cpui-toolbar-view cpuiSplitSidebar>
        <cpui-header-bar cpuiTopBar [showTitle]="false" />
        <cpui-layout-slot slotId="sidebar" />
      </cpui-toolbar-view>
      <cpui-toolbar-view cpuiSplitContent>
        <cpui-header-bar cpuiTopBar [showTitle]="false" />
        <cpui-layout-slot slotId="content" />
      </cpui-toolbar-view>
    </cpui-overlay-split-view>
  </ng-template>
  <ng-template cpuiLayout="narrow">
    <cpui-toolbar-view bottomBarStyle="raised" style="block-size: 100%">
      <cpui-header-bar cpuiTopBar [showTitle]="false" />
      <cpui-layout-slot slotId="content" />
      <div cpuiBottomBar style="min-block-size: 100px"><cpui-layout-slot slotId="sidebar" /></div>
    </cpui-toolbar-view>
  </ng-template>
  <ng-template cpuiLayoutChild="sidebar">
    <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px">
      <span class="title-1">Sidebar</span>
      <input cpui-entry aria-label="Filter" placeholder="Filter" />
    </div>
  </ng-template>
  <ng-template cpuiLayoutChild="content">
    <div style="display: grid; place-items: center; block-size: 100%"><span class="title-1">Content</span></div>
  </ng-template>`;

/** Switch the layout with the toggle group; the filter field keeps what was typed. */
export const Switching: Story = {
  render: () => ({
    props: { layout: 'wide' },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px">
        <cpui-toggle-group aria-label="Layout" [(active)]="layout">
          <button cpui-toggle name="wide">Wide</button>
          <button cpui-toggle name="narrow">Narrow</button>
        </cpui-toggle-group>
        <div class="view" style="block-size: 360px; outline: 1px solid var(--border-color)">
          <cpui-multi-layout-view [(layoutName)]="layout">${layouts}</cpui-multi-layout-view>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const filter = canvasElement.querySelector<HTMLInputElement>('input[aria-label="Filter"]')!;
    await userEvent.type(filter, 'ward');
    await userEvent.click([...canvasElement.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Narrow')!);
    await waitFor(() => expect(canvasElement.querySelector('[cpuiBottomBar] input')).toBe(filter));
    await expect(filter.value).toBe('ward');
    await userEvent.click([...canvasElement.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Wide')!);
    await waitFor(() => expect(canvasElement.querySelector('[cpuiSplitSidebar] input')).toBe(filter));
  },
};

/** The layout follows a breakpoint bin's width (narrow at 500px and below); drag the corner to resize it. */
export const FollowsBreakpointBin: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 12px">
        <div style="resize: horizontal; overflow: hidden; inline-size: 700px; min-inline-size: 240px; max-inline-size: 100%">
          <cpui-breakpoint-bin #bin="cpuiBreakpointBin" class="view" style="block-size: 360px">
            <cpui-multi-layout-view [layoutName]="(bin.size()?.width ?? 1000) <= 500 ? 'narrow' : 'wide'">
              ${layouts}
            </cpui-multi-layout-view>
          </cpui-breakpoint-bin>
        </div>
      </div>`,
  }),
};
