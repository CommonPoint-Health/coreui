// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwSidebar, AdwSidebarItem, AdwSidebarSection } from 'adwaita-clinical/sidebar';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwNavigationPage, AdwNavigationPageContent } from './navigation-page';
import { AdwNavigationSplitView } from './navigation-split-view';
import { AdwNavigationView } from './navigation-view';
import { AdwOverlaySplitView } from './overlay-split-view';
import { AdwSplitContent, AdwSplitSidebar } from './split-view-base';

// A plain header standing in for AdwHeaderBar (not used here): it reads the
// page it is in, which is what the header bar will do (convergence hook).
const header = (page: string, extra = '') => `
  <div style="display: flex; align-items: center; gap: 6px; min-block-size: var(--ac-headerbar-min-height);
                 padding-inline: 6px; box-sizing: border-box; box-shadow: inset 0 -1px var(--headerbar-shade-color)">
    @if (${page}.canGoBack()) {
      <button adw-button flat aria-label="Back" title="Back" (click)="${page}.goBack()"><adw-icon name="go-previous-symbolic" /></button>
    }
    ${extra}
    <h2 class="heading" style="flex: 1 1 auto; margin: 0; text-align: center">{{ ${page}.title() }}</h2>
  </div>`;

const frame = 'display: flex; flex-direction: column; block-size: 460px; border: 1px solid var(--border-color, transparent)';

const meta: Meta<AdwNavigationView> = {
  title: 'Navigation/Navigation',
  component: AdwNavigationView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        AdwNavigationView,
        AdwNavigationPage,
        AdwNavigationPageContent,
        AdwNavigationSplitView,
        AdwOverlaySplitView,
        AdwSplitSidebar,
        AdwSplitContent,
        AdwButton,
        AdwIcon,
        AdwBoxedList,
        AdwActionRow,
        AdwRowSuffix,
        AdwSidebar,
        AdwSidebarSection,
        AdwSidebarItem,
        AdwStatusPage,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/navigation`. `adw-navigation-view` holds `adw-navigation-page`s (`title`, ' +
          '`tag`, `canPop`, `link`; content in `ng-template adwNavigationPageContent` is created on push and destroyed ' +
          'on pop). The first page is the root; `push(tag)`, `pop()`, `popToTag()`, `replace(tags)`, ' +
          '`[(navigationStack)]` (tags), `pushed` / `popped`, `popOnEscape`, `animateTransitions`. Escape, Alt+Left ' +
          '(Alt+Right in RTL) and the browser Back key pop; focus moves into the new page and back on pop. Pages with ' +
          '`link`s follow the router (the stack is the pages whose links are active). `adw-navigation-split-view`: an ' +
          '`adw-navigation-page adwSplitSidebar` and one `adwSplitContent`, side by side (`sidebarWidthFraction`, ' +
          '`minSidebarWidth`, `maxSidebarWidth` in sp, `sidebarPosition`) or, `collapsed` / at `collapseAt` (a ' +
          'breakpoint condition), one at a time with `[(showContent)]`. `adw-overlay-split-view`: any `adwSplitSidebar` ' +
          '/ `adwSplitContent`; `[(showSidebar)]`, `pinSidebar`; collapsed, the sidebar slides over the inert, dimmed ' +
          'content (click it or press Escape to hide). A header bar on a page reads its `title()`, `canGoBack()` and ' +
          '`goBack()`. Harnesses: `adwaita-clinical/navigation/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwNavigationView>;

export const NavigationView: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <adw-navigation-view #nav style="flex: 1 1 auto">
          <adw-navigation-page #list title="Patients" tag="list">
            ${header('list')}
            <div style="padding: 12px; overflow: auto">
              <adw-boxed-list>
                <adw-action-row title="Ada Lovelace" subtitle="MRN 1001" activatable (activated)="nav.push('chart')">
                  <adw-icon adwRowSuffix name="go-next-symbolic" />
                </adw-action-row>
                <adw-action-row title="Ben Franklin" subtitle="MRN 1002" activatable (activated)="nav.push('chart')">
                  <adw-icon adwRowSuffix name="go-next-symbolic" />
                </adw-action-row>
              </adw-boxed-list>
            </div>
          </adw-navigation-page>
          <adw-navigation-page #chart title="Chart" tag="chart">
            ${header('chart')}
            <div style="padding: 12px">
              <adw-boxed-list>
                <adw-action-row title="Results" activatable (activated)="nav.push('results')">
                  <adw-icon adwRowSuffix name="go-next-symbolic" />
                </adw-action-row>
              </adw-boxed-list>
            </div>
          </adw-navigation-page>
          <adw-navigation-page #results title="Results" tag="results">
            ${header('results')}
            <ng-template adwNavigationPageContent>
              <adw-status-page iconName="beaker-symbolic" title="Results" description="Created when pushed" compact />
            </ng-template>
          </adw-navigation-page>
        </adw-navigation-view>
      </div>`,
  }),
};

export const Pushed: Story = {
  render: () => ({
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <adw-navigation-view [navigationStack]="['list', 'chart']" style="flex: 1 1 auto">
          <adw-navigation-page #list title="Patients" tag="list">${header('list')}</adw-navigation-page>
          <adw-navigation-page #chart title="Ada Lovelace" tag="chart">
            ${header('chart')}
            <adw-status-page iconName="person-symbolic" title="Ada Lovelace" description="MRN 1001" compact />
          </adw-navigation-page>
        </adw-navigation-view>
      </div>`,
  }),
};



const splitItems = `
  <adw-sidebar-section>
    <adw-sidebar-item title="Summary" iconName="go-home-symbolic" />
    <adw-sidebar-item title="Results" iconName="beaker-symbolic" />
    <adw-sidebar-item title="Orders" iconName="pill-symbolic" />
  </adw-sidebar-section>`;

const split = (attrs: string) => `
  <div class="background" style="${frame}">
    <adw-navigation-split-view ${attrs} style="flex: 1 1 auto">
      <adw-navigation-page #side adwSplitSidebar title="Chart">
        ${header('side')}
        <adw-sidebar label="Chart" [mode]="splitView.isCollapsed() ? 'page' : 'sidebar'" [(selected)]="selected"
                     (activated)="showContent = true" style="flex: 1 1 auto">${splitItems}</adw-sidebar>
      </adw-navigation-page>
      <adw-navigation-page #content adwSplitContent [title]="titles[selected] ?? 'Summary'">
        ${header('content')}
        <adw-status-page iconName="go-home-symbolic" [title]="titles[selected] ?? 'Summary'" compact />
      </adw-navigation-page>
    </adw-navigation-split-view>
  </div>`;

const splitProps = { selected: 0, showContent: false, titles: ['Summary', 'Results', 'Orders'] };

export const SplitView: Story = {
  name: 'Navigation split view',
  render: () => ({
    props: splitProps,
    template: split('#splitView="adwNavigationSplitView" [(showContent)]="showContent"'),
  }),
};

export const SplitViewCollapsed: Story = {
  name: 'Navigation split view, collapsed',
  render: () => ({
    props: { ...splitProps, showContent: false },
    template: `<div style="inline-size: 360px">${split(
      '#splitView="adwNavigationSplitView" collapsed [(showContent)]="showContent"',
    )}</div>`,
  }),
};

export const SplitViewCollapsedContent: Story = {
  name: 'Navigation split view, collapsed, content',
  render: () => ({
    props: { ...splitProps, selected: 1, showContent: true },
    template: `<div style="inline-size: 360px">${split(
      '#splitView="adwNavigationSplitView" collapsed [(showContent)]="showContent"',
    )}</div>`,
  }),
};

const overlay = (attrs: string, width = '') => `
  <div class="background" style="${frame}; ${width}">
    <adw-overlay-split-view #ov="adwOverlaySplitView" ${attrs} style="flex: 1 1 auto">
      <nav adwSplitSidebar aria-label="Outline" style="display: flex; flex-direction: column">
        <adw-sidebar label="Outline" [selected]="0" (activated)="showSidebar = ov.isCollapsed() ? false : showSidebar">
          <adw-sidebar-section>
            <adw-sidebar-item title="History" />
            <adw-sidebar-item title="Examination" />
            <adw-sidebar-item title="Plan" />
          </adw-sidebar-section>
        </adw-sidebar>
      </nav>
      <main adwSplitContent style="display: flex; flex-direction: column">
        <div style="display: flex; align-items: center; gap: 6px; min-block-size: var(--ac-headerbar-min-height);
                       padding-inline: 6px; box-shadow: inset 0 -1px var(--headerbar-shade-color)">
          <button adw-button flat [attr.aria-pressed]="showSidebar" aria-label="Show Outline" title="Show Outline"
                  (click)="showSidebar = !showSidebar"><adw-icon name="sidebar-left-symbolic" /></button>
          <h2 class="heading" style="margin: 0 auto">Note</h2>
        </div>
        <adw-status-page iconName="text-symbolic" title="Progress Note" compact />
      </main>
    </adw-overlay-split-view>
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
