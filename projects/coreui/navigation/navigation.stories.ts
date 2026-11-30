// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiHeaderBar, CpuiHeaderBarStart } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiSidebar, CpuiSidebarItem, CpuiSidebarSection } from 'commonpoint-health-coreui/sidebar';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
import { CpuiNavigationPage, CpuiNavigationPageContent } from './navigation-page';
import { CpuiNavigationSplitView } from './navigation-split-view';
import { CpuiNavigationView } from './navigation-view';
import { CpuiOverlaySplitView } from './overlay-split-view';
import { CpuiSplitContent, CpuiSplitSidebar } from './split-view-base';

// A page's toolbar view: its header bar shows the page's title and, while the
// page can go back, the back button (the page provides both to header bars in it).
const bars = `<cpui-toolbar-view style="flex: 1 1 auto; min-block-size: 0"><cpui-header-bar cpuiTopBar />`;

const frame = 'display: flex; flex-direction: column; block-size: 460px; border: 1px solid var(--border-color, transparent)';

const meta: Meta<CpuiNavigationView> = {
  title: 'Navigation/Navigation',
  component: CpuiNavigationView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiNavigationView,
        CpuiNavigationPage,
        CpuiNavigationPageContent,
        CpuiNavigationSplitView,
        CpuiOverlaySplitView,
        CpuiSplitSidebar,
        CpuiSplitContent,
        CpuiButton,
        CpuiIcon,
        CpuiBoxedList,
        CpuiActionRow,
        CpuiRowSuffix,
        CpuiSidebar,
        CpuiSidebarSection,
        CpuiSidebarItem,
        CpuiStatusPage,
        CpuiHeaderBar,
        CpuiHeaderBarStart,
        CpuiToolbarView,
        CpuiTopBar,
        CpuiTooltip,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/navigation`. `cpui-navigation-view` holds `cpui-navigation-page`s (`title`, ' +
          '`tag`, `canPop`, `link`; content in `ng-template cpuiNavigationPageContent` is created on push and destroyed ' +
          'on pop). The first page is the root; `push(tag)`, `pop()`, `popToTag()`, `replace(tags)`, ' +
          '`[(navigationStack)]` (tags), `pushed` / `popped` / `replaced`, `popOnEscape`, `animateTransitions`. Pages ' +
          'emit `showing` / `hiding` as a switch starts and `shown` / `hidden` after it. Escape, Alt+Left (Alt+Right ' +
          'in RTL), the Back key and mouse button pop; `nextPage` (a tag) is what Alt+Right (Alt+Left in RTL), the ' +
          'Forward key and mouse button push (`pushNext()`). Focus moves into the new page and back on pop. Pages with ' +
          '`link`s follow the router (the stack is the pages whose links are active; the Back / Forward keys and mouse ' +
          'buttons are left to the browser history). `cpui-navigation-split-view`: an ' +
          '`cpui-navigation-page cpuiSplitSidebar` and one `cpuiSplitContent`, side by side (`sidebarWidthFraction`, ' +
          '`minSidebarWidth`, `maxSidebarWidth` in sp, `sidebarPosition`) or, `collapsed` / at `collapseAt` (a ' +
          'breakpoint condition), one at a time with `[(showContent)]`. `cpui-overlay-split-view`: any `cpuiSplitSidebar` ' +
          '/ `cpuiSplitContent`; `[(showSidebar)]`, `pinSidebar`; collapsed, the sidebar slides over the inert, dimmed ' +
          'content (click it or press Escape to hide). Both split views take `resizable` (off by default; not in libadwaita, ' +
          'decision 0049): side by side the user drags the sidebar\'s edge or focuses it (a separator whose value is ' +
          'the sidebar\'s share in percent) and uses the arrows (1px, Ctrl / Page Up / Down 75px, mirrored in RTL), ' +
          'Home / End (minimum / maximum width) and Escape (back to the width on focus); `[(sidebarWidth)]` (sp, null: ' +
          'from the fraction) holds the result, kept between the min / max widths. Header bars on a page show its title and, while it can go back, a ' +
          'back button (tooltip: the previous page\'s title). Harnesses: `commonpoint-health-coreui/navigation/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiNavigationView>;

export const NavigationView: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <cpui-navigation-view #nav style="flex: 1 1 auto">
          <cpui-navigation-page #list title="Patients" tag="list">
            ${bars}
            <div style="padding: 12px; overflow: auto">
              <cpui-boxed-list>
                <cpui-action-row title="Ada Lovelace" subtitle="MRN 1001" activatable (activated)="nav.push('chart')">
                  <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                </cpui-action-row>
                <cpui-action-row title="Ben Franklin" subtitle="MRN 1002" activatable (activated)="nav.push('chart')">
                  <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                </cpui-action-row>
              </cpui-boxed-list>
            </div>
          </cpui-toolbar-view></cpui-navigation-page>
          <cpui-navigation-page #chart title="Chart" tag="chart">
            ${bars}
            <div style="padding: 12px">
              <cpui-boxed-list>
                <cpui-action-row title="Results" activatable (activated)="nav.push('results')">
                  <cpui-icon cpuiRowSuffix name="go-next-symbolic" />
                </cpui-action-row>
              </cpui-boxed-list>
            </div>
          </cpui-toolbar-view></cpui-navigation-page>
          <cpui-navigation-page #results title="Results" tag="results">
            <cpui-header-bar />
            <ng-template cpuiNavigationPageContent>
              <cpui-status-page iconName="beaker-symbolic" title="Results" description="Created when pushed" compact />
            </ng-template>
          </cpui-navigation-page>
        </cpui-navigation-view>
      </div>`,
  }),
};

export const Pushed: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <cpui-navigation-view [navigationStack]="['list', 'chart']" style="flex: 1 1 auto">
          <cpui-navigation-page #list title="Patients" tag="list">${bars}</cpui-toolbar-view></cpui-navigation-page>
          <cpui-navigation-page #chart title="Ada Lovelace" tag="chart">
            ${bars}
            <cpui-status-page iconName="person-symbolic" title="Ada Lovelace" description="MRN 1001" compact />
          </cpui-toolbar-view></cpui-navigation-page>
        </cpui-navigation-view>
      </div>`,
  }),
};

/**
 * Going forward (CpuiNavigationView::get-next-page): the app keeps a forward history from
 * `popped` and gives its last page as `nextPage`; Alt+Right, the Forward key or mouse button
 * (or the header button here) push it, and `pushed` drops it again.
 */
export const Forward: Story = {
  render: () => ({
    props: { forward: ['chart'] },
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <cpui-navigation-view #nav [navigationStack]="['list']" [nextPage]="forward.at(-1) ?? null" style="flex: 1 1 auto"
                             (popped)="forward = forward.concat($event.tag())"
                             (pushed)="forward = forward.at(-1) === $event.tag() ? forward.slice(0, -1) : []">
          <cpui-navigation-page title="Patients" tag="list">
            <cpui-toolbar-view style="flex: 1 1 auto; min-block-size: 0">
              <cpui-header-bar cpuiTopBar>
                <button cpui-button cpuiHeaderBarStart aria-label="Forward" cpuiTooltip="Forward (Alt+Right)"
                        [disabled]="!forward.length" (click)="nav.pushNext()"><cpui-icon name="go-next-symbolic" /></button>
              </cpui-header-bar>
              <cpui-status-page iconName="go-next-symbolic" title="Patients"
                               description="Alt+Right or the Forward mouse button goes forward to the page you came back from"
                               compact />
            </cpui-toolbar-view>
          </cpui-navigation-page>
          <cpui-navigation-page title="Ada Lovelace" tag="chart">
            ${bars}
            <cpui-status-page iconName="person-symbolic" title="Ada Lovelace" description="MRN 1001" compact />
          </cpui-toolbar-view></cpui-navigation-page>
        </cpui-navigation-view>
      </div>`,
  }),
};

const splitItems = `
  <cpui-sidebar-section>
    <cpui-sidebar-item title="Summary" iconName="go-home-symbolic" />
    <cpui-sidebar-item title="Results" iconName="beaker-symbolic" />
    <cpui-sidebar-item title="Orders" iconName="pill-symbolic" />
  </cpui-sidebar-section>`;

const split = (attrs: string) => `
  <div class="background" style="${frame}">
    <cpui-navigation-split-view ${attrs} style="flex: 1 1 auto">
      <cpui-navigation-page #side cpuiSplitSidebar title="Chart">
        ${bars}
        <cpui-sidebar aria-label="Chart" [mode]="splitView.isCollapsed() ? 'page' : 'sidebar'" [(selected)]="selected"
                     (activated)="showContent = true" style="flex: 1 1 auto">${splitItems}</cpui-sidebar>
      </cpui-toolbar-view></cpui-navigation-page>
      <cpui-navigation-page #content cpuiSplitContent [title]="titles[selected] ?? 'Summary'">
        ${bars}
        <cpui-status-page iconName="go-home-symbolic" [title]="titles[selected] ?? 'Summary'" compact />
      </cpui-toolbar-view></cpui-navigation-page>
    </cpui-navigation-split-view>
  </div>`;

const splitProps = { selected: 0, showContent: false, titles: ['Summary', 'Results', 'Orders'] };

export const SplitView: Story = {
  name: 'Navigation split view',
  render: () => ({
    props: splitProps,
    template: split('#splitView="cpuiNavigationSplitView" [(showContent)]="showContent"'),
  }),
};

export const SplitViewResizable: Story = {
  name: 'Navigation split view, resizable',
  render: () => ({
    props: { ...splitProps, sidebarWidth: null },
    template: split(
      '#splitView="cpuiNavigationSplitView" resizable [(sidebarWidth)]="sidebarWidth" [maxSidebarWidth]="360" [(showContent)]="showContent"',
    ),
  }),
};

export const SplitViewCollapsed: Story = {
  name: 'Navigation split view, collapsed',
  render: () => ({
    props: { ...splitProps, showContent: false },
    template: `<div style="inline-size: 360px">${split(
      '#splitView="cpuiNavigationSplitView" collapsed [(showContent)]="showContent"',
    )}</div>`,
  }),
};

export const SplitViewCollapsedContent: Story = {
  name: 'Navigation split view, collapsed, content',
  render: () => ({
    props: { ...splitProps, selected: 1, showContent: true },
    template: `<div style="inline-size: 360px">${split(
      '#splitView="cpuiNavigationSplitView" collapsed [(showContent)]="showContent"',
    )}</div>`,
  }),
};

const overlay = (attrs: string, width = '') => `
  <div class="background" style="${frame}; ${width}">
    <cpui-overlay-split-view #ov="cpuiOverlaySplitView" ${attrs} style="flex: 1 1 auto">
      <nav cpuiSplitSidebar aria-label="Outline" style="display: flex; flex-direction: column">
        <cpui-sidebar aria-label="Outline" [selected]="0" (activated)="showSidebar = ov.isCollapsed() ? false : showSidebar">
          <cpui-sidebar-section>
            <cpui-sidebar-item title="History" />
            <cpui-sidebar-item title="Examination" />
            <cpui-sidebar-item title="Plan" />
          </cpui-sidebar-section>
        </cpui-sidebar>
      </nav>
      <main cpuiSplitContent style="display: flex; flex-direction: column">
        <cpui-header-bar title="Note">
          <button cpui-button cpuiHeaderBarStart [attr.aria-pressed]="showSidebar" aria-label="Show Outline"
                  cpuiTooltip="Show Outline" (click)="showSidebar = !showSidebar"><cpui-icon name="sidebar-left-symbolic" /></button>
        </cpui-header-bar>
        <cpui-status-page iconName="text-symbolic" title="Progress Note" compact />
      </main>
    </cpui-overlay-split-view>
  </div>`;

export const OverlaySplitView: Story = {
  name: 'Overlay split view',
  render: () => ({ props: { showSidebar: true }, template: overlay('[(showSidebar)]="showSidebar"') }),
};

export const OverlaySplitViewHidden: Story = {
  name: 'Overlay split view, sidebar hidden',
  render: () => ({ props: { showSidebar: false }, template: overlay('[(showSidebar)]="showSidebar"') }),
};

export const OverlaySplitViewCollapsed: Story = {
  name: 'Overlay split view, collapsed',
  render: () => ({
    props: { showSidebar: true },
    template: overlay('collapsed pinSidebar [(showSidebar)]="showSidebar"', 'inline-size: 640px'),
  }),
};

export const OverlaySplitViewEnd: Story = {
  name: 'Overlay split view, sidebar at the end',
  render: () => ({ props: { showSidebar: true }, template: overlay('sidebarPosition="end" [(showSidebar)]="showSidebar"') }),
};

export const OverlaySplitViewResizable: Story = {
  name: 'Overlay split view, resizable',
  render: () => ({
    props: { showSidebar: true, sidebarWidth: 240 },
    template: overlay('resizable [(sidebarWidth)]="sidebarWidth" [(showSidebar)]="showSidebar"'),
  }),
};

export const OverlaySplitViewResizableEnd: Story = {
  name: 'Overlay split view, resizable, sidebar at the end',
  render: () => ({
    props: { showSidebar: true, sidebarWidth: null },
    template: overlay('resizable sidebarPosition="end" [(sidebarWidth)]="sidebarWidth" [(showSidebar)]="showSidebar"'),
  }),
};
