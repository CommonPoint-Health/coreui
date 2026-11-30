// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiButton, CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiHeaderBar, CpuiHeaderBarEnd, CpuiHeaderBarStart, CpuiWindowTitle } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiClamp } from 'commonpoint-health-coreui/layout';
import { CpuiActionRow, CpuiBoxedList } from 'commonpoint-health-coreui/list';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiActionBar, CpuiActionBarEnd, CpuiActionBarStart } from './action-bar';
import { CpuiSearchBar } from './search-bar';
import { CpuiToolbar } from './toolbar';
import { CpuiBottomBar, CpuiToolbarView, CpuiTopBar } from './toolbar-view';

const IMPORTS = [
  CpuiToolbarView,
  CpuiTopBar,
  CpuiBottomBar,
  CpuiToolbar,
  CpuiActionBar,
  CpuiActionBarStart,
  CpuiActionBarEnd,
  CpuiSearchBar,
  CpuiHeaderBar,
  CpuiHeaderBarStart,
  CpuiHeaderBarEnd,
  CpuiWindowTitle,
  CpuiButton,
  CpuiToggleButton,
  CpuiIcon,
  CpuiEntry,
  CpuiSearchEntry,
  CpuiClamp,
  CpuiBoxedList,
  CpuiActionRow,
  CpuiStatusPage,
];

const meta: Meta<CpuiToolbarView> = {
  title: 'Layout/Toolbar view',
  component: CpuiToolbarView,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: IMPORTS })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/toolbar-view`. `cpui-toolbar-view` (CpuiToolbarView; role group): elements ' +
          'marked `cpuiTopBar` / `cpuiBottomBar` stack above and below the content, which scrolls. `topBarStyle` / ' +
          '`bottomBarStyle` flat (a shadow once content scrolls under it) | raised | raised-border, ' +
          '`revealTopBars` / `revealBottomBars` (slide), `extendContentToTopEdge` / `…BottomEdge`, and the ' +
          '`topBarHeight` / `bottomBarHeight` signals. Bars inside are flat; stacked bars are tighter. ' +
          '`--cpui-toolbar-view-bg` is the page colour the undershoot is drawn over (default the window’s). ' +
          'Also here: `cpui-toolbar` (`.toolbar`, `osd`, `aria-label`), `cpui-action-bar` (GtkActionBar: ' +
          '`cpuiActionBarStart` / `cpuiActionBarEnd` / centre, `revealed`) and `cpui-search-bar` (GtkSearchBar, ' +
          'role search: `[(searchModeEnabled)]`, `showCloseButton`, `keyCaptureWidget`; Escape closes, the field ' +
          'is focused on open and cleared on close). Harnesses: `commonpoint-health-coreui/toolbar-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiToolbarView>;

const patients = ['Ana Lima', 'Ben Okafor', 'Chen Wei', 'Dana Ruiz', 'Eli Novak', 'Fay Moreau', 'Gus Berg', 'Hana Sato', 'Ivo Petrov', 'Jo Klein'];

const list = `
  <cpui-clamp style="padding: 24px 12px">
    <cpui-boxed-list aria-label="Patients">
      @for (p of patients; track p) {
        <cpui-action-row [title]="p" subtitle="Ward 4B" />
      }
    </cpui-boxed-list>
  </cpui-clamp>`;

/** Flat bars over scrolling content: the shadow (undershoot) shows once the list is scrolled. */
export const Flat: Story = {
  render: () => ({
    props: { patients },
    template: `
      <div class="background" style="block-size: 440px; display: grid">
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar title="Patients">
            <button cpui-button cpuiHeaderBarStart aria-label="Search"><cpui-icon name="edit-find-symbolic" /></button>
            <button cpui-button cpuiHeaderBarEnd aria-label="Main Menu"><cpui-icon name="open-menu-symbolic" /></button>
          </cpui-header-bar>
          ${list}
          <cpui-action-bar cpuiBottomBar>
            <button cpui-button cpuiActionBarStart>Select All</button>
            <button cpui-button cpuiActionBarEnd variant="suggested">Admit</button>
          </cpui-action-bar>
        </cpui-toolbar-view>
      </div>`,
  }),
};

/** The same, scrolled: the shadows under the top bar and above the bottom bar. */
export const FlatScrolled: Story = {
  ...Flat,
  play: async ({ canvasElement }) => {
    const content = canvasElement.querySelector<HTMLElement>('.cpui-toolbar-view > .content')!;
    content.scrollTop = 120;
    await waitFor(() => expect(content.scrollTop).toBe(120));
  },
};

/** Raised and raised-border bar areas: a background and a shadow or border, whether scrolled or not. */
export const Raised: Story = {
  render: () => ({
    props: { patients },
    template: `
      <div class="background" style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 16px">
        <div style="block-size: 360px; display: grid">
          <cpui-toolbar-view topBarStyle="raised" bottomBarStyle="raised">
            <cpui-header-bar cpuiTopBar title="Raised" />
            ${list}
            <cpui-toolbar cpuiBottomBar>
              <button cpui-button aria-label="Add"><cpui-icon name="list-add-symbolic" /></button>
              <button cpui-button aria-label="Remove"><cpui-icon name="list-remove-symbolic" /></button>
            </cpui-toolbar>
          </cpui-toolbar-view>
        </div>
        <div style="block-size: 360px; display: grid">
          <cpui-toolbar-view topBarStyle="raised-border" bottomBarStyle="raised-border">
            <cpui-header-bar cpuiTopBar title="Raised Border" />
            ${list}
            <cpui-toolbar cpuiBottomBar>
              <button cpui-button aria-label="Add"><cpui-icon name="list-add-symbolic" /></button>
              <button cpui-button aria-label="Remove"><cpui-icon name="list-remove-symbolic" /></button>
            </cpui-toolbar>
          </cpui-toolbar-view>
        </div>
      </div>`,
  }),
};

/**
 * A search bar under the header bar (two top bars: tighter spacing), opened by the search toggle, by
 * typing in the page (key capture) or closed by Escape; a status page as content.
 */
export const SearchBar: Story = {
  render: () => ({
    props: { searching: true },
    template: `
      <div class="background" style="block-size: 420px; display: grid" #page tabindex="-1">
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar title="Orders">
            <button cpui-toggle-button cpuiHeaderBarEnd aria-label="Search" [(active)]="searching">
              <cpui-icon name="edit-find-symbolic" />
            </button>
          </cpui-header-bar>
          <cpui-search-bar cpuiTopBar showCloseButton [(searchModeEnabled)]="searching" [keyCaptureWidget]="page">
            <cpui-search-entry style="inline-size: 320px">
              <input cpui-entry type="search" aria-label="Search orders" placeholder="Search orders" />
            </cpui-search-entry>
          </cpui-search-bar>
          <cpui-status-page iconName="edit-find-symbolic" title="No Results" description="Try a different medication or order number." />
        </cpui-toolbar-view>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('cpui-search-bar')!;
    const input = bar.querySelector('input')!;
    const toggle = canvasElement.querySelector<HTMLElement>('[cpui-toggle-button]')!;
    // Escape closes, clears and gives focus back.
    await userEvent.click(input);
    await userEvent.type(input, 'heparin');
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(toggle.getAttribute('aria-pressed')).toBe('false'));
    await expect(input.value).toBe('');
    // Typing in the page opens it and types into the field.
    canvasElement.querySelector<HTMLElement>('[tabindex="-1"]')!.focus();
    await userEvent.keyboard('w');
    await waitFor(() => expect(toggle.getAttribute('aria-pressed')).toBe('true'));
    await waitFor(() => expect(input.value).toBe('w'));
  },
};

/** Action bars and toolbars on their own (outside a toolbar view: their own background and rule). */
export const Bars: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <cpui-action-bar>
          <button cpui-button cpuiActionBarStart aria-label="Previous"><cpui-icon name="go-previous-symbolic" /></button>
          <button cpui-button cpuiActionBarStart aria-label="Next"><cpui-icon name="go-next-symbolic" /></button>
          <span class="dimmed">3 of 12 results</span>
          <button cpui-button cpuiActionBarEnd variant="destructive">Discontinue</button>
        </cpui-action-bar>
        <cpui-search-bar [searchModeEnabled]="true" showCloseButton>
          <cpui-search-entry style="inline-size: 320px">
            <input cpui-entry type="search" aria-label="Search notes" placeholder="Search notes" />
          </cpui-search-entry>
        </cpui-search-bar>
        <cpui-toolbar aria-label="Formatting">
          <button cpui-button aria-label="Copy"><cpui-icon name="edit-copy-symbolic" /></button>
          <button cpui-button aria-label="Paste"><cpui-icon name="edit-paste-symbolic" /></button>
          <button cpui-button>Insert Template</button>
        </cpui-toolbar>
        <div style="display: grid; place-items: center; padding: 24px; background-color: var(--accent-bg-color)">
          <cpui-toolbar osd aria-label="Image">
            <button cpui-button aria-label="Zoom Out"><cpui-icon name="loupe-minus-symbolic" /></button>
            <button cpui-button aria-label="Zoom In"><cpui-icon name="loupe-plus-symbolic" /></button>
          </cpui-toolbar>
        </div>
      </div>`,
  }),
};
