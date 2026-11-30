// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiHeaderBar, CpuiHeaderBarEnd } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTabBar, CpuiTabBarEnd, CpuiTabBarStart, CpuiTabPage, CpuiTabView } from './tab-view';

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
    <cpui-tab-bar [view]="view" aria-label="Open charts" ${extraBar}>
      <button cpui-button flat cpuiTabBarEnd aria-label="New Tab" title="New Tab" (click)="charts = add(charts)">
        <cpui-icon name="list-add-symbolic" />
      </button>
    </cpui-tab-bar>
    <cpui-tab-view #view [(selected)]="selected" (closePage)="charts = remove(charts, $event.name())" style="flex: 1 1 auto">
      @for (chart of charts; track chart.id) {
        <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [loading]="!!chart.loading"
                      [needsAttention]="!!chart.attention" [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
          <cpui-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
        </cpui-tab-page>
      }
    </cpui-tab-view>
  </div>`;

const props = () => ({
  charts: CHARTS,
  selected: 'ada',
  remove: (charts: Chart[], id: string) => charts.filter((c) => c.id !== id),
  add: (charts: Chart[]) => [...charts, { id: `new-${next}`, title: `New chart ${next++}` }],
});

const meta: Meta<CpuiTabView> = {
  title: 'Navigation/Tab View',
  component: CpuiTabView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiTabView,
        CpuiTabPage,
        CpuiTabBar,
        CpuiTabBarStart,
        CpuiTabBarEnd,
        CpuiButton,
        CpuiIcon,
        CpuiStatusPage,
        CpuiHeaderBar,
        CpuiHeaderBarEnd,
        CpuiToolbarView,
        CpuiTopBar,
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
          'Import from `commonpoint-health-coreui/tab-view`. `cpui-tab-view [(selected)]` holds `cpui-tab-page`s (`name`, ' +
          '`title`, `tooltip`, `iconName`, `loading`, `needsAttention`, `pinned`, `indicatorIcon` / ' +
          '`indicatorTooltip` / `indicatorActivatable`; tab panels that keep their state ' +
          'while hidden). `cpui-tab-bar [view]` shows the tabs (`aria-label`, `autohide`, `expandTabs`, `inverted`, ' +
          '`inline`; `[cpuiTabBarStart]` / `[cpuiTabBarEnd]` actions). The app owns the pages: closing a tab (close ' +
          'button, Delete / Backspace, middle click) emits `closePage` and the page\'s `closeRequest`; remove the page ' +
          'to close it. When the selected page goes, its neighbour is selected. Tabs: one tab stop, arrows / Home / ' +
          'End move focus, Enter / Space select (mirrored in RTL); Ctrl+Page Up / Down, Ctrl+Home / End and Alt+1…9 ' +
          'switch from anywhere in the view. Pinned tabs come first, icon only, not closable. `closeOtherPages()`, ' +
          '`closePagesBefore()` / `closePagesAfter()` ask to close several (never pinned ones). `reorderPage()`, ' +
          '`reorderBackward()` / `reorderForward()` / `reorderFirst()` / `reorderLast()` keep pinned pages first and ' +
          'emit `pageReordered` with the new `order` for the app to apply. Context menu: `[menu]` takes an ' +
          '`cpui-popover-menu`; a right click, Shift+F10 or the Menu key opens it under the tab; `setupMenu` and ' +
          '`menuPage()` give the page. Drag and drop (decision 0040): drag a tab to reorder it (pinned tabs among ' +
          'pinned ones) or onto another tab bar on the page, which emits `pageTransferred` on the target view ' +
          '(`transferPage()` does the same from a menu); Shift+arrows / Page Up / Down / Home / End on a tab and ' +
          'Ctrl+Shift+Page Up / Down / Home / End in the view move the tab without dragging. `extraDropTypes` and ' +
          '`extraDrop` take content dropped on a tab; a drag resting on a tab selects it. Indicator: an icon at the ' +
          'tab\'s start (in place of a pinned tab\'s icon); its tooltip is also the tab\'s description; clicking an ' +
          'activatable one emits the view\'s `indicatorActivated`. As in GTK it is not a tab stop, so offer its action ' +
          'elsewhere too (e.g. the context menu). The overview is ' +
          '`cpui-tab-overview` (Tab Overview stories). Harnesses: ' +
          '`commonpoint-health-coreui/tab-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiTabView>;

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
      <cpui-toolbar-view class="background" topBarStyle="raised" style="block-size: 380px">
        <cpui-header-bar cpuiTopBar title="Charts">
          <button cpui-button cpuiHeaderBarEnd aria-label="New Tab" title="New Tab" (click)="charts = add(charts)">
            <cpui-icon name="list-add-symbolic" />
          </button>
        </cpui-header-bar>
        <cpui-tab-bar cpuiTopBar [view]="view" aria-label="Open charts" />
        <cpui-tab-view #view [(selected)]="selected" (closePage)="charts = remove(charts, $event.name())">
          @for (chart of charts; track chart.id) {
            <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned"
                          [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
              <cpui-status-page iconName="person-symbolic" [title]="chart.title" description="Patient chart" compact />
            </cpui-tab-page>
          }
        </cpui-tab-view>
      </cpui-toolbar-view>`,
  }),
};

export const Autohide: Story = {
  render: () => ({
    props: { ...props(), charts: [{ id: 'ada', title: 'Ada Lovelace' }] },
    template: `
      <p style="margin: 16px; display: flex; gap: 12px; align-items: center">
        <button cpui-button (click)="charts = add(charts)">Open Another Chart</button>
        <span class="dimmed">The bar shows once there are two tabs.</span>
      </p>
      ${view('autohide')}`,
  }),
};

/**
 * The libadwaita demo's tab menu (CpuiTabView:menu-model, ::setup-menu): right-click a tab or press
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
        <cpui-tab-bar [view]="view" aria-label="Open charts" />
        <cpui-tab-view #view [(selected)]="selected" [menu]="tabMenu" style="flex: 1 1 auto"
                      (closePage)="charts = remove(charts, $event.name())"
                      (pageReordered)="charts = sortBy(charts, $event.order)">
          @for (chart of charts; track chart.id) {
            <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned"
                          [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
              <cpui-status-page iconName="person-symbolic" [title]="chart.title"
                               description="Right-click the tab, or press Shift+F10 on it" compact />
            </cpui-tab-page>
          }
        </cpui-tab-view>
      </div>
      <cpui-popover-menu #tabMenu aria-label="Tab">
        <cpui-menu-section>
          <button cpui-menu-item (activated)="view.reorderBackward(view.menuPage()!)">Move Back</button>
          <button cpui-menu-item (activated)="view.reorderForward(view.menuPage()!)">Move Forward</button>
        </cpui-menu-section>
        <cpui-menu-section>
          <button cpui-menu-item (activated)="view.closeOtherPages(view.menuPage()!)">Close Other Tabs</button>
          <button cpui-menu-item (activated)="view.closePagesBefore(view.menuPage()!)">Close Tabs Before</button>
          <button cpui-menu-item (activated)="view.closePagesAfter(view.menuPage()!)">Close Tabs After</button>
        </cpui-menu-section>
        <cpui-menu-section>
          <button cpui-menu-item [disabled]="!!view.menuPage()?.pinned()" (activated)="view.close(view.menuPage()!)">Close</button>
        </cpui-menu-section>
      </cpui-popover-menu>`,
  }),
};

const sortBy = (charts: Chart[], order: readonly string[]) =>
  [...charts].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

/**
 * Two tab views: drag a tab to reorder it or onto the other bar (decision 0040). Without dragging:
 * Shift+arrows on a tab, Ctrl+Shift+Page Up / Down in the view, or the tab menu's "Move to Other Group".
 */
export const DragAndDrop: Story = {
  name: 'Drag and drop',
  render: () => ({
    props: {
      groups: {
        left: [{ id: 'inbox', title: 'Inbox', pinned: true }, ...CHARTS.slice(1, 3)],
        right: [CHARTS[3]!, { id: 'dee', title: 'Dee Kay' }],
      } as Record<'left' | 'right', Chart[]>,
      selectedLeft: 'ada',
      selectedRight: 'cy',
      sortBy,
      transfer(groups: Record<'left' | 'right', Chart[]>, from: 'left' | 'right', id: string, position: number) {
        const to = from === 'left' ? 'right' : 'left';
        const item = groups[from].find((c) => c.id === id)!;
        const target = [...groups[to]];
        target.splice(position, 0, item);
        return { ...groups, [from]: groups[from].filter((c) => c !== item), [to]: target };
      },
      other(side: 'left' | 'right') {
        return side === 'left' ? 'right' : 'left';
      },
    },
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px">
        @for (side of ['left', 'right']; track side) {
          <div class="card" style="display: flex; flex-direction: column; min-block-size: 300px; overflow: hidden">
            <cpui-tab-bar [view]="tv" [aria-label]="side === 'left' ? 'First group' : 'Second group'" inline />
            <cpui-tab-view #tv [attr.data-side]="side" [menu]="menu" style="flex: 1 1 auto"
                          [selected]="side === 'left' ? selectedLeft : selectedRight"
                          (selectedChange)="side === 'left' ? (selectedLeft = $event) : (selectedRight = $event)"
                          (pageReordered)="groups = { left: side === 'left' ? sortBy(groups.left, $event.order) : groups.left,
                                                       right: side === 'right' ? sortBy(groups.right, $event.order) : groups.right }"
                          (pageTransferred)="groups = transfer(groups, other(side), $event.page.name(), $event.position)">
              @for (chart of groups[side]; track chart.id) {
                <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned"
                              [iconName]="chart.pinned ? 'mail-unread-symbolic' : 'person-symbolic'">
                  <cpui-status-page iconName="person-symbolic" [title]="chart.title" compact
                                   description="Drag the tab, or press Shift+Left / Right on it" />
                </cpui-tab-page>
              }
            </cpui-tab-view>
            <cpui-popover-menu #menu aria-label="Tab">
              <button cpui-menu-item (activated)="tv.reorderBackward(tv.menuPage()!)">Move Back</button>
              <button cpui-menu-item (activated)="tv.reorderForward(tv.menuPage()!)">Move Forward</button>
              <button cpui-menu-item class="move-other" [disabled]="!!tv.menuPage()?.pinned() || groups[side].length < 2"
                      (activated)="groups = transfer(groups, side, tv.menuPage()!.name(), groups[other(side)].length)">
                Move to Other Group
              </button>
            </cpui-popover-menu>
          </div>
        }
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const titles = (bar: number) =>
      [...canvasElement.querySelectorAll('.cpui-tab-bar')[bar]!.querySelectorAll('.tab .tab-title')].map((t) =>
        t.textContent?.trim(),
      );
    const ada = [...canvasElement.querySelectorAll<HTMLElement>('.tab')].find((t) => t.textContent?.includes('Ada'))!;
    ada.focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await waitFor(() => expect(titles(0)).toEqual(['Benjamin Franklin-Montgomery', 'Ada Lovelace']));
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Ada'));
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await waitFor(() => expect(titles(0)).toEqual(['Ada Lovelace', 'Benjamin Franklin-Montgomery']));
  },
};
const indicatorView = (extraBar = '') => `
  <div class="background" style="display: flex; flex-direction: column; block-size: 240px">
    <cpui-tab-bar [view]="view" aria-label="Open charts" ${extraBar} />
    <cpui-tab-view #view [(selected)]="selected" (indicatorActivated)="muted = toggle(muted, $event.name())" style="flex: 1 1 auto">
      <cpui-tab-page name="inbox" title="Inbox" pinned iconName="mail-unread-symbolic"
                    [indicatorIcon]="muted.includes('inbox') ? 'bell-no-symbolic' : null" indicatorTooltip="Alerts muted" indicatorActivatable>
        <cpui-status-page iconName="mail-unread-symbolic" title="Inbox" compact />
      </cpui-tab-page>
      <cpui-tab-page name="ada" title="Ada Lovelace" iconName="person-symbolic"
                    [indicatorIcon]="muted.includes('ada') ? 'bell-no-symbolic' : 'bell-symbolic'"
                    [indicatorTooltip]="muted.includes('ada') ? 'Alerts muted' : 'Alerts on'" indicatorActivatable>
        <cpui-status-page iconName="person-symbolic" title="Ada Lovelace" description="Click the bell to mute alerts" compact />
      </cpui-tab-page>
      <cpui-tab-page name="ben" title="Benjamin Franklin-Montgomery" iconName="person-symbolic"
                    indicatorIcon="padlock-closed-symbolic" indicatorTooltip="Restricted chart">
        <cpui-status-page iconName="person-symbolic" title="Benjamin Franklin-Montgomery" compact />
      </cpui-tab-page>
    </cpui-tab-view>
  </div>`;

const indicatorProps = () => ({
  selected: 'ada',
  muted: ['inbox'],
  toggle: (muted: string[], id: string) => (muted.includes(id) ? muted.filter((m) => m !== id) : [...muted, id]),
});

export const Indicators: Story = {
  render: () => ({ props: indicatorProps(), template: indicatorView() }),
  play: async ({ canvasElement }) => {
    const tab = canvasElement.querySelectorAll<HTMLElement>('.tab')[1]!;
    await userEvent.click(tab.querySelector<HTMLElement>('.tab-indicator')!);
    await waitFor(() => expect(tab.querySelector('.tab-indicator')!.getAttribute('title')).toBe('Alerts muted'));
    await userEvent.click(tab.querySelector<HTMLElement>('.tab-indicator')!);
    await waitFor(() => expect(tab.querySelector('.tab-indicator')!.getAttribute('title')).toBe('Alerts on'));
  },
};

export const IndicatorsInverted: Story = {
  name: 'Indicators, inverted',
  render: () => ({ props: indicatorProps(), template: indicatorView('inverted') }),
};
