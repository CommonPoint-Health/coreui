// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwHeaderBar, AdwHeaderBarEnd } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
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
    moduleMetadata({
      imports: [
        AdwTabView,
        AdwTabPage,
        AdwTabBar,
        AdwTabBarStart,
        AdwTabBarEnd,
        AdwButton,
        AdwIcon,
        AdwStatusPage,
        AdwHeaderBar,
        AdwHeaderBarEnd,
        AdwToolbarView,
        AdwTopBar,
        AdwPopoverMenu,
        AdwMenuSection,
        AdwMenuItem,
      ],
    }),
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
          'switch from anywhere in the view. Pinned tabs come first, icon only, not closable. `closeOtherPages()`, ' +
          '`closePagesBefore()` / `closePagesAfter()` ask to close several (never pinned ones). `reorderPage()`, ' +
          '`reorderBackward()` / `reorderForward()` / `reorderFirst()` / `reorderLast()` keep pinned pages first and ' +
          'emit `pageReordered` with the new `order` for the app to apply. Context menu: `[menuModel]` takes an ' +
          '`adw-popover-menu`; a right click, Shift+F10 or the Menu key opens it under the tab; `setupMenu` and ' +
          '`menuPage()` give the page. Basic port: no overview, thumbnails, tab grid or drag and drop. Harnesses: ' +
          '`adwaita-clinical/tab-view/testing`.',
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

// The libadwaita demo's Tab View page: header bar and tab bar as the top bars of a
// raised toolbar view; the tab bar is inline there and both shrink (collapse-spacing).
export const InToolbarView: Story = {
  name: 'In a toolbar view',
  render: () => ({
    props: props(),
    template: `
      <adw-toolbar-view class="background" topBarStyle="raised" style="block-size: 380px">
        <adw-header-bar adwTopBar title="Charts">
          <button adw-button adwHeaderBarEnd aria-label="New Tab" title="New Tab" (click)="charts = add(charts)">
            <adw-icon name="list-add-symbolic" />
          </button>
        </adw-header-bar>
        <adw-tab-bar adwTopBar [view]="view" label="Open charts" />
        <adw-tab-view #view [(selected)]="selected" (closePage)="charts = remove(charts, $event.name())">
          @for (chart of charts; track chart.id) {
            <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned"
                          [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
              <adw-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
            </adw-tab-page>
          }
        </adw-tab-view>
      </adw-toolbar-view>`,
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

/**
 * The libadwaita demo's tab menu (AdwTabView:menu-model, ::setup-menu): right-click a tab or press
 * Shift+F10 on it. The items act on `menuPage()`; moving applies `pageReordered`'s order.
 */
export const ContextMenu: Story = {
  name: 'Context menu and reordering',
  render: () => ({
    props: {
      ...props(),
      sortBy: (charts: Chart[], order: readonly string[]) =>
        [...charts].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
    },
    template: `
      <div class="background" style="display: flex; flex-direction: column; block-size: 380px">
        <adw-tab-bar [view]="view" label="Open charts" />
        <adw-tab-view #view [(selected)]="selected" [menuModel]="tabMenu" style="flex: 1 1 auto"
                      (closePage)="charts = remove(charts, $event.name())"
                      (pageReordered)="charts = sortBy(charts, $event.order)">
          @for (chart of charts; track chart.id) {
            <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned"
                          [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
              <adw-status-page iconName="person-symbolic" [title]="chart.title"
                               description="Right-click the tab, or press Shift+F10 on it" compact />
            </adw-tab-page>
          }
        </adw-tab-view>
      </div>
      <adw-popover-menu #tabMenu aria-label="Tab">
        <adw-menu-section>
          <button adw-menu-item (activated)="view.reorderBackward(view.menuPage()!)">Move Back</button>
          <button adw-menu-item (activated)="view.reorderForward(view.menuPage()!)">Move Forward</button>
        </adw-menu-section>
        <adw-menu-section>
          <button adw-menu-item (activated)="view.closeOtherPages(view.menuPage()!)">Close Other Tabs</button>
          <button adw-menu-item (activated)="view.closePagesBefore(view.menuPage()!)">Close Tabs Before</button>
          <button adw-menu-item (activated)="view.closePagesAfter(view.menuPage()!)">Close Tabs After</button>
        </adw-menu-section>
        <adw-menu-section>
          <button adw-menu-item [disabled]="!!view.menuPage()?.pinned()" (activated)="view.close(view.menuPage()!)">Close</button>
        </adw-menu-section>
      </adw-popover-menu>`,
  }),
};
