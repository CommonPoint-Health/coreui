// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwOverlaySplitView, AdwSplitContent, AdwSplitSidebar } from 'adwaita-clinical/navigation';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwBreakpointBin } from './breakpoint-bin';
import { AdwLayout, AdwLayoutChild, AdwLayoutSlot, AdwMultiLayoutView } from './multi-layout-view';

const meta: Meta<AdwMultiLayoutView> = {
  title: 'Containers/Multi-layout view',
  component: AdwMultiLayoutView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        AdwMultiLayoutView,
        AdwLayout,
        AdwLayoutSlot,
        AdwLayoutChild,
        AdwBreakpointBin,
        AdwOverlaySplitView,
        AdwSplitSidebar,
        AdwSplitContent,
        AdwToolbarView,
        AdwTopBar,
        AdwBottomBar,
        AdwHeaderBar,
        AdwToggleGroup,
        AdwToggle,
        AdwButton,
        AdwEntry,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/layout`. `adw-multi-layout-view` (AdwMultiLayoutView) switches between ' +
          'layouts (`<ng-template adwLayout="name">`) that place the same children (`<ng-template ' +
          'adwLayoutChild="id">`) in `<adw-layout-slot slotId="id">`s. `[(layoutName)]` picks the layout (the ' +
          'first when unset), e.g. from a breakpoint bin\'s size. Children are created once and moved between ' +
          'slots, so their state and focus survive a switch (decision 0035). Harness: ' +
          '`adwaita-clinical/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwMultiLayoutView>;

// adw-multi-layout-demo-dialog.ui: a sidebar beside the content when wide, in a bottom bar when narrow.
const layouts = `
  <ng-template adwLayout="wide">
    <adw-overlay-split-view style="block-size: 100%">
      <adw-toolbar-view adwSplitSidebar>
        <adw-header-bar adwTopBar [showTitle]="false" />
        <adw-layout-slot slotId="sidebar" />
      </adw-toolbar-view>
      <adw-toolbar-view adwSplitContent>
        <adw-header-bar adwTopBar [showTitle]="false" />
        <adw-layout-slot slotId="content" />
      </adw-toolbar-view>
    </adw-overlay-split-view>
  </ng-template>
  <ng-template adwLayout="narrow">
    <adw-toolbar-view bottomBarStyle="raised" style="block-size: 100%">
      <adw-header-bar adwTopBar [showTitle]="false" />
      <adw-layout-slot slotId="content" />
      <div adwBottomBar style="min-block-size: 100px"><adw-layout-slot slotId="sidebar" /></div>
    </adw-toolbar-view>
  </ng-template>
  <ng-template adwLayoutChild="sidebar">
    <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px">
      <span class="title-1">Sidebar</span>
      <input adw-entry aria-label="Filter" placeholder="Filter" />
    </div>
  </ng-template>
  <ng-template adwLayoutChild="content">
    <div style="display: grid; place-items: center; block-size: 100%"><span class="title-1">Content</span></div>
  </ng-template>`;

/** Switch the layout with the toggle group; the filter field keeps what was typed. */
export const Switching: Story = {
  render: () => ({
    props: { layout: 'wide' },
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 12px">
        <adw-toggle-group aria-label="Layout" [(active)]="layout">
          <button adw-toggle name="wide">Wide</button>
          <button adw-toggle name="narrow">Narrow</button>
        </adw-toggle-group>
        <div class="view" style="block-size: 360px; outline: 1px solid var(--border-color)">
          <adw-multi-layout-view [(layoutName)]="layout">${layouts}</adw-multi-layout-view>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const filter = canvasElement.querySelector<HTMLInputElement>('input[aria-label="Filter"]')!;
    await userEvent.type(filter, 'ward');
    await userEvent.click([...canvasElement.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Narrow')!);
    await waitFor(() => expect(canvasElement.querySelector('[adwBottomBar] input')).toBe(filter));
    await expect(filter.value).toBe('ward');
    await userEvent.click([...canvasElement.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Wide')!);
    await waitFor(() => expect(canvasElement.querySelector('[adwSplitSidebar] input')).toBe(filter));
  },
};

/** The layout follows a breakpoint bin's width (narrow at 500px and below); drag the corner to resize it. */
export const FollowsBreakpointBin: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 12px">
        <div style="resize: horizontal; overflow: hidden; inline-size: 700px; min-inline-size: 240px; max-inline-size: 100%">
          <adw-breakpoint-bin #bin="adwBreakpointBin" class="view" style="block-size: 360px">
            <adw-multi-layout-view [layoutName]="(bin.size()?.width ?? 1000) <= 500 ? 'narrow' : 'wide'">
              ${layouts}
            </adw-multi-layout-view>
          </adw-breakpoint-bin>
        </div>
      </div>`,
  }),
};
