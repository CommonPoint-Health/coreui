// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AdwButton, AdwToggleButton } from 'adwaita-clinical/button';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwHeaderBar, AdwHeaderBarEnd, AdwHeaderBarStart, AdwWindowTitle } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwClamp } from 'adwaita-clinical/layout';
import { AdwActionRow, AdwBoxedList } from 'adwaita-clinical/list';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwActionBar, AdwActionBarEnd, AdwActionBarStart } from './action-bar';
import { AdwSearchBar } from './search-bar';
import { AdwToolbar } from './toolbar';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from './toolbar-view';

const IMPORTS = [
  AdwToolbarView,
  AdwTopBar,
  AdwBottomBar,
  AdwToolbar,
  AdwActionBar,
  AdwActionBarStart,
  AdwActionBarEnd,
  AdwSearchBar,
  AdwHeaderBar,
  AdwHeaderBarStart,
  AdwHeaderBarEnd,
  AdwWindowTitle,
  AdwButton,
  AdwToggleButton,
  AdwIcon,
  AdwEntry,
  AdwSearchEntry,
  AdwClamp,
  AdwBoxedList,
  AdwActionRow,
  AdwStatusPage,
];

const meta: Meta<AdwToolbarView> = {
  title: 'Layout/Toolbar view',
  component: AdwToolbarView,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: IMPORTS })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/toolbar-view`. `adw-toolbar-view` (AdwToolbarView; role group): elements ' +
          'marked `adwTopBar` / `adwBottomBar` stack above and below the content, which scrolls. `topBarStyle` / ' +
          '`bottomBarStyle` flat (a shadow once content scrolls under it) | raised | raised-border, ' +
          '`revealTopBars` / `revealBottomBars` (slide), `extendContentToTopEdge` / `…BottomEdge`, and the ' +
          '`topBarHeight` / `bottomBarHeight` signals. Bars inside are flat; stacked bars are tighter. ' +
          '`--ac-toolbar-view-bg` is the page colour the undershoot is drawn over (default the window’s). ' +
          'Also here: `adw-toolbar` (`.toolbar`, `osd`, `aria-label`), `adw-action-bar` (GtkActionBar: ' +
          '`adwActionBarStart` / `adwActionBarEnd` / centre, `revealed`) and `adw-search-bar` (GtkSearchBar, ' +
          'role search: `[(searchModeEnabled)]`, `showCloseButton`, `keyCaptureWidget`; Escape closes, the field ' +
          'is focused on open and cleared on close). Harnesses: `adwaita-clinical/toolbar-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwToolbarView>;

const patients = ['Ana Lima', 'Ben Okafor', 'Chen Wei', 'Dana Ruiz', 'Eli Novak', 'Fay Moreau', 'Gus Berg', 'Hana Sato', 'Ivo Petrov', 'Jo Klein'];

const list = `
  <adw-clamp style="padding: 24px 12px">
    <adw-boxed-list aria-label="Patients">
      @for (p of patients; track p) {
        <adw-action-row [title]="p" subtitle="Ward 4B" />
      }
    </adw-boxed-list>
  </adw-clamp>`;

/** Flat bars over scrolling content: the shadow (undershoot) shows once the list is scrolled. */
export const Flat: Story = {
  render: () => ({
    props: { patients },
    template: `
      <div class="background" style="block-size: 440px; display: grid">
        <adw-toolbar-view>
          <adw-header-bar adwTopBar title="Patients">
            <button adw-button adwHeaderBarStart aria-label="Search"><adw-icon name="edit-find-symbolic" /></button>
            <button adw-button adwHeaderBarEnd aria-label="Main Menu"><adw-icon name="open-menu-symbolic" /></button>
          </adw-header-bar>
          ${list}
          <adw-action-bar adwBottomBar>
            <button adw-button adwActionBarStart>Select All</button>
            <button adw-button adwActionBarEnd variant="suggested">Admit</button>
          </adw-action-bar>
        </adw-toolbar-view>
      </div>`,
  }),
};

/** The same, scrolled: the shadows under the top bar and above the bottom bar. */
export const FlatScrolled: Story = {
  ...Flat,
  play: async ({ canvasElement }) => {
    const content = canvasElement.querySelector<HTMLElement>('.adw-toolbar-view > .content')!;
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
          <adw-toolbar-view topBarStyle="raised" bottomBarStyle="raised">
            <adw-header-bar adwTopBar title="Raised" />
            ${list}
            <adw-toolbar adwBottomBar>
              <button adw-button aria-label="Add"><adw-icon name="list-add-symbolic" /></button>
              <button adw-button aria-label="Remove"><adw-icon name="list-remove-symbolic" /></button>
            </adw-toolbar>
          </adw-toolbar-view>
        </div>
        <div style="block-size: 360px; display: grid">
          <adw-toolbar-view topBarStyle="raised-border" bottomBarStyle="raised-border">
            <adw-header-bar adwTopBar title="Raised Border" />
            ${list}
            <adw-toolbar adwBottomBar>
              <button adw-button aria-label="Add"><adw-icon name="list-add-symbolic" /></button>
              <button adw-button aria-label="Remove"><adw-icon name="list-remove-symbolic" /></button>
            </adw-toolbar>
          </adw-toolbar-view>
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
        <adw-toolbar-view>
          <adw-header-bar adwTopBar title="Orders">
            <button adw-toggle-button adwHeaderBarEnd aria-label="Search" [(active)]="searching">
              <adw-icon name="edit-find-symbolic" />
            </button>
          </adw-header-bar>
          <adw-search-bar adwTopBar showCloseButton [(searchModeEnabled)]="searching" [keyCaptureWidget]="page">
            <adw-search-entry style="inline-size: 320px">
              <input adw-entry type="search" aria-label="Search orders" placeholder="Search orders" />
            </adw-search-entry>
          </adw-search-bar>
          <adw-status-page iconName="edit-find-symbolic" title="No Results" description="Try a different medication or order number." />
        </adw-toolbar-view>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('adw-search-bar')!;
    const input = bar.querySelector('input')!;
    const toggle = canvasElement.querySelector<HTMLElement>('[adw-toggle-button]')!;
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
        <adw-action-bar>
          <button adw-button adwActionBarStart aria-label="Previous"><adw-icon name="go-previous-symbolic" /></button>
          <button adw-button adwActionBarStart aria-label="Next"><adw-icon name="go-next-symbolic" /></button>
          <span class="dimmed">3 of 12 results</span>
          <button adw-button adwActionBarEnd variant="destructive">Discontinue</button>
        </adw-action-bar>
        <adw-search-bar [searchModeEnabled]="true" showCloseButton>
          <adw-search-entry style="inline-size: 320px">
            <input adw-entry type="search" aria-label="Search notes" placeholder="Search notes" />
          </adw-search-entry>
        </adw-search-bar>
        <adw-toolbar aria-label="Formatting">
          <button adw-button aria-label="Copy"><adw-icon name="edit-copy-symbolic" /></button>
          <button adw-button aria-label="Paste"><adw-icon name="edit-paste-symbolic" /></button>
          <button adw-button>Insert Template</button>
        </adw-toolbar>
        <div style="display: grid; place-items: center; padding: 24px; background-color: var(--accent-bg-color)">
          <adw-toolbar osd aria-label="Image">
            <button adw-button aria-label="Zoom Out"><adw-icon name="loupe-minus-symbolic" /></button>
            <button adw-button aria-label="Zoom In"><adw-icon name="loupe-plus-symbolic" /></button>
          </adw-toolbar>
        </div>
      </div>`,
  }),
};
