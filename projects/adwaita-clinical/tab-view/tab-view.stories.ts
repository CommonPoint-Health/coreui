// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwTabBar, AdwTabBarEnd, AdwTabBarStart, AdwTabPage, AdwTabView } from './tab-view';

interface Chart {
  id: string;
  title: string;
  pinned?: boolean;
  loading?: boolean;
  attention?: boolean;
}

const CHARTS: Chart[] = [
  { id: 'inbox', title: 'Inbox', pinned: true },
  { id: 'ada', title: 'Ada Lovelace' },
  { id: 'ben', title: 'Benjamin Franklin-Montgomery', attention: true },
  { id: 'cy', title: 'Cy Young', loading: true },
];

let next = 1;

const view = (extraBar = '') => `
  <div class="background" style="display: flex; flex-direction: column; block-size: 380px">
    <adw-tab-bar [view]="view" label="Open charts" ${extraBar}>
      <button adw-button flat adwTabBarEnd aria-label="New Tab" title="New Tab" (click)="charts = add(charts)">
        <adw-icon name="list-add-symbolic" />
      </button>
    </adw-tab-bar>
    <adw-tab-view #view [(selected)]="selected" (closePage)="charts = remove(charts, $event.name())" style="flex: 1 1 auto">
      @for (chart of charts; track chart.id) {
        <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [loading]="!!chart.loading"
                      [needsAttention]="!!chart.attention" [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
          <adw-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
        </adw-tab-page>
      }
    </adw-tab-view>
  </div>`;

const props = () => ({
  charts: CHARTS,
  selected: 'ada',
  remove: (charts: Chart[], id: string) => charts.filter((c) => c.id !== id),
  add: (charts: Chart[]) => [...charts, { id: `new-${next}`, title: `New chart ${next++}` }],
});

const meta: Meta<AdwTabView> = {
  title: 'Navigation/Tab View',
  component: AdwTabView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({ imports: [AdwTabView, AdwTabPage, AdwTabBar, AdwTabBarStart, AdwTabBarEnd, AdwButton, AdwIcon, AdwStatusPage] }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/tab-view`. `adw-tab-view [(selected)]` holds `adw-tab-page`s (`name`, ' +
          '`title`, `tooltip`, `iconName`, `loading`, `needsAttention`, `pinned`; tab panels that keep their state ' +
          'while hidden). `adw-tab-bar [view]` shows the tabs (`label`, `autohide`, `expandTabs`, `inverted`, ' +
          '`inline`; `[adwTabBarStart]` / `[adwTabBarEnd]` actions). The app owns the pages: closing a tab (close ' +
          'button, Delete / Backspace, middle click) emits `closePage` and the page\'s `closeRequest`; remove the page ' +
          'to close it. When the selected page goes, its neighbour is selected. Tabs: one tab stop, arrows / Home / ' +
          'End move focus, Enter / Space select (mirrored in RTL); Ctrl+Page Up / Down, Ctrl+Home / End and Alt+1…9 ' +
          'switch from anywhere in the view. Pinned tabs come first, icon only, not closable. Basic port: no overview, ' +
          'thumbnails, tab grid or drag and drop. Harnesses: `adwaita-clinical/tab-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwTabView>;

export const Tabs: Story = {
  render: () => ({ props: props(), template: view() }),
};

export const FixedWidth: Story = {
  name: 'Fixed-width tabs',
  render: () => ({ props: props(), template: view('[expandTabs]="false"') }),
};

export const Inverted: Story = {
  render: () => ({ props: props(), template: view('inverted') }),
};

export const Inline: Story = {
  render: () => ({
    props: props(),
    template: `<div class="card" style="margin: 16px; overflow: hidden">${view('inline')}</div>`,
  }),
};

export const Autohide: Story = {
  render: () => ({
    props: { ...props(), charts: [{ id: 'ada', title: 'Ada Lovelace' }] },
    template: `
      <p style="margin: 16px; display: flex; gap: 12px; align-items: center">
        <button adw-button (click)="charts = add(charts)">Open Another Chart</button>
        <span class="dimmed">The bar shows once there are two tabs.</span>
      </p>
      ${view('autohide')}`,
  }),
};
