// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiHeaderBar, CpuiHeaderBarEnd } from 'commonpoint-health-coreui/header-bar';
import { CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTabButton, CpuiTabOverview } from './tab-overview';
import { CpuiTabPage, CpuiTabView } from './tab-view';

interface Chart {
  id: string;
  title: string;
  mrn: string;
  pinned?: boolean;
  attention?: boolean;
  indicator?: 'bell-no-symbolic' | 'padlock-closed-symbolic';
}

const CHARTS: Chart[] = [
  { id: 'inbox', title: 'Inbox', mrn: '', pinned: true },
  { id: 'ada', title: 'Ada Lovelace', mrn: 'MRN 0042-7781' },
  { id: 'ben', title: 'Benjamin Franklin-Montgomery', mrn: 'MRN 0042-1170', attention: true },
  { id: 'cy', title: 'Cy Young', mrn: 'MRN 0042-5530' },
  { id: 'dee', title: 'Dee Okafor', mrn: 'MRN 0042-0901' },
];

let next = 1;

const props = (open = false, charts = CHARTS) => ({
  open,
  charts,
  selected: 'ada',
  remove: (list: Chart[], id: string) => list.filter((c) => c.id !== id),
  add: (list: Chart[]) => [...list, { id: `new-${next}`, title: `New chart ${next}`, mrn: `MRN 0099-00${next++}` }],
});

const app = (attrs = '') => `
  <cpui-popover-menu #menu>
    <cpui-menu-section><button cpui-menu-item>Reopen Closed Chart</button></cpui-menu-section>
  </cpui-popover-menu>
  <cpui-tab-overview #overview [view]="view" [(open)]="open" enableNewTab [secondaryMenu]="menu"
                    (createTab)="charts = add(charts)" class="background" style="block-size: 480px" ${attrs}>
    <cpui-toolbar-view>
      <cpui-header-bar cpuiTopBar title="Charts">
        <button cpui-tab-button cpuiHeaderBarEnd [view]="view" [overview]="overview"></button>
      </cpui-header-bar>
      <cpui-tab-view #view [(selected)]="selected" (closePage)="charts = remove(charts, $event.name())" style="block-size: 100%">
        @for (chart of charts; track chart.id) {
          <cpui-tab-page [name]="chart.id" [title]="chart.title" [keyword]="chart.mrn" [pinned]="!!chart.pinned"
                        [needsAttention]="!!chart.attention" [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'"
                        [indicatorIcon]="chart.indicator ?? null" indicatorTooltip="Alerts muted">
            <cpui-status-page [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'" [title]="chart.title"
                             [description]="chart.mrn || 'Messages'" />
          </cpui-tab-page>
        }
      </cpui-tab-view>
    </cpui-toolbar-view>
  </cpui-tab-overview>`;

const meta: Meta<CpuiTabOverview> = {
  title: 'Navigation/Tab Overview',
  component: CpuiTabOverview,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiTabOverview,
        CpuiTabButton,
        CpuiTabView,
        CpuiTabPage,
        CpuiToolbarView,
        CpuiTopBar,
        CpuiHeaderBar,
        CpuiHeaderBarEnd,
        CpuiStatusPage,
        CpuiPopoverMenu,
        CpuiMenuSection,
        CpuiMenuItem,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/tab-view`. `cpui-tab-overview` (CpuiTabOverview) wraps the part of the app ' +
          'with an `cpui-tab-view` and covers it, when `[(open)]`, with a grid of thumbnails of the pages, for small ' +
          'screens without a tab bar: `view`, `title`, `searchEnabled` (title, tooltip and the page\'s `keyword`), ' +
          '`enableNewTab` with `(createTab)`, `secondaryMenu`, `inverted`. Thumbnails are static copies of the pages ' +
          'taken when it opens (decision 0037). Keys: arrows (mirrored in RTL), Home / End, Enter shows the page, ' +
          'Delete or Backspace closes it, Ctrl / ⌘+F or typing searches, Escape closes the search, then the overview. ' +
          '`button[cpui-tab-button]` (CpuiTabButton) `[view] [overview]` shows the number of pages (an infinity icon ' +
          'from 100) with a dot when another page needs attention, and opens the overview. Harnesses: ' +
          '`commonpoint-health-coreui/tab-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiTabOverview>;

/** Closed: the tab button in the header bar counts the pages; its dot marks a page that needs attention. */
export const Closed: Story = {
  render: () => ({ props: props(), template: app() }),
};

/** Open, with the pinned Inbox above the charts; opened from the tab button. */
export const Open: Story = {
  render: () => ({ props: props(), template: app() }),
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector<HTMLElement>('.cpui-tab-button')!);
    await waitFor(() => expect(canvasElement.querySelectorAll('.tab-thumbnail').length).toBe(5));
    await waitFor(() => expect(canvasElement.querySelectorAll('.cpui-tab-snapshot').length).toBe(5));
    await expect(canvasElement.querySelector('.thumbnail-card[aria-current="page"]')).toBe(document.activeElement);
  },
};

/** Searching by MRN: the page's `keyword` is searched as well as its title. */
export const Search: Story = {
  render: () => ({ props: props(true), template: app() }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.tab-thumbnail').length).toBe(5));
    await userEvent.keyboard('{Control>}f{/Control}');
    const input = canvasElement.querySelector<HTMLInputElement>('.overview .cpui-search-bar input')!;
    await waitFor(() => expect(input).toBe(document.activeElement));
    await userEvent.type(input, '1170');
    await waitFor(() => expect(canvasElement.querySelectorAll('.tab-thumbnail').length).toBe(1));
  },
};

/** No match: "No Tabs Found". */
export const NoResults: Story = {
  render: () => ({ props: props(true), template: app() }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.tab-thumbnail').length).toBe(5));
    await userEvent.keyboard('{Control>}f{/Control}');
    const input = canvasElement.querySelector<HTMLInputElement>('.overview .cpui-search-bar input')!;
    await userEvent.type(input, 'zzz');
    await waitFor(() => expect(canvasElement.querySelector('.overview .cpui-status-page')).not.toBeNull());
  },
};

/** No pages: "No Open Tabs" and the new tab button. */
export const Empty: Story = {
  render: () => ({ props: props(true, []), template: app() }),
};

/** Inverted: close buttons at the start of the thumbnails. */
export const Inverted: Story = {
  render: () => ({ props: props(true), template: app('inverted') }),
};

/** Tab buttons with 3, 15 and 120 pages (the infinity icon), and one with a page that needs attention. */
export const TabButtons: Story = {
  render: () => ({
    props: {
      counts: [3, 15, 120],
      pages: (n: number) => Array.from({ length: n }, (_, i) => i),
    },
    template: `
      <div class="background" style="display: flex; gap: 12px; padding: 12px; align-items: center">
        @for (n of counts; track n) {
          <button cpui-tab-button [view]="v"></button>
          <cpui-tab-view #v hidden>
            @for (i of pages(n); track i) {
              <cpui-tab-page [name]="'p' + i" [title]="'Page ' + i" [needsAttention]="n === 3 && i === 2" />
            }
          </cpui-tab-view>
        }
      </div>`,
  }),
};

export const Indicators: Story = {
  render: () => ({
    props: props(true, [
      { ...CHARTS[0]!, indicator: 'bell-no-symbolic' },
      { ...CHARTS[1]!, indicator: 'bell-no-symbolic' },
      ...CHARTS.slice(2),
    ]),
    template: app(),
  }),
};
