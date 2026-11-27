// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwHeaderBar, AdwHeaderBarStart } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwSidebar, AdwSidebarItem, AdwSidebarSection } from 'adwaita-clinical/sidebar';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { AdwNavigationPage, AdwNavigationPageContent } from './navigation-page';
import { AdwNavigationSplitView } from './navigation-split-view';
import { AdwNavigationView } from './navigation-view';
import { AdwOverlaySplitView } from './overlay-split-view';
import { AdwSplitContent, AdwSplitSidebar } from './split-view-base';

// A page's toolbar view: its header bar shows the page's title and, while the
// page can go back, the back button (the page provides both to header bars in it).
const bars = `<adw-toolbar-view style="flex: 1 1 auto; min-block-size: 0"><adw-header-bar adwTopBar />`;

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
        AdwHeaderBar,
        AdwHeaderBarStart,
        AdwToolbarView,
        AdwTopBar,
        AdwTooltip,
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
          '`[(navigationStack)]` (tags), `pushed` / `popped` / `replaced`, `popOnEscape`, `animateTransitions`. Pages ' +
          'emit `showing` / `hiding` as a switch starts and `shown` / `hidden` after it. Escape, Alt+Left (Alt+Right ' +
          'in RTL), the Back key and mouse button pop; `nextPage` (a tag) is what Alt+Right (Alt+Left in RTL), the ' +
          'Forward key and mouse button push (`pushNext()`). Focus moves into the new page and back on pop. Pages with ' +
          '`link`s follow the router (the stack is the pages whose links are active; the Back / Forward keys and mouse ' +
          'buttons are left to the browser history). `adw-navigation-split-view`: an ' +
          '`adw-navigation-page adwSplitSidebar` and one `adwSplitContent`, side by side (`sidebarWidthFraction`, ' +
          '`minSidebarWidth`, `maxSidebarWidth` in sp, `sidebarPosition`) or, `collapsed` / at `collapseAt` (a ' +
          'breakpoint condition), one at a time with `[(showContent)]`. `adw-overlay-split-view`: any `adwSplitSidebar` ' +
          '/ `adwSplitContent`; `[(showSidebar)]`, `pinSidebar`; collapsed, the sidebar slides over the inert, dimmed ' +
          'content (click it or press Escape to hide). Both split views take `resizable` (off by default; not in libadwaita, ' +
          'decision 0049): side by side the user drags the sidebar\'s edge or focuses it (a separator whose value is ' +
          'the sidebar\'s share in percent) and uses the arrows (1px, Ctrl / Page Up / Down 75px, mirrored in RTL), ' +
          'Home / End (minimum / maximum width) and Escape (back to the width on focus); `[(sidebarWidth)]` (sp, null: ' +
          'from the fraction) holds the result, kept between the min / max widths. Header bars on a page show its title and, while it can go back, a ' +
          'back button (tooltip: the previous page\'s title). Harnesses: `adwaita-clinical/navigation/testing`.',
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
            ${bars}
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
          </adw-toolbar-view></adw-navigation-page>
          <adw-navigation-page #chart title="Chart" tag="chart">
            ${bars}
            <div style="padding: 12px">
              <adw-boxed-list>
                <adw-action-row title="Results" activatable (activated)="nav.push('results')">
                  <adw-icon adwRowSuffix name="go-next-symbolic" />
                </adw-action-row>
              </adw-boxed-list>
            </div>
          </adw-toolbar-view></adw-navigation-page>
          <adw-navigation-page #results title="Results" tag="results">
            <adw-header-bar />
            <ng-template adwNavigationPageContent>
              <adw-status-page iconName="results-multiple-symbolic" title="Results" description="Created when pushed" compact />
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
          <adw-navigation-page #list title="Patients" tag="list">${bars}</adw-toolbar-view></adw-navigation-page>
          <adw-navigation-page #chart title="Ada Lovelace" tag="chart">
            ${bars}
            <adw-status-page iconName="person-symbolic" title="Ada Lovelace" description="MRN 1001" compact />
          </adw-toolbar-view></adw-navigation-page>
        </adw-navigation-view>
      </div>`,
  }),
};

/**
 * Going forward (AdwNavigationView::get-next-page): the app keeps a forward history from
 * `popped` and gives its last page as `nextPage`; Alt+Right, the Forward key or mouse button
 * (or the header button here) push it, and `pushed` drops it again.
 */
export const Forward: Story = {
  render: () => ({
    props: { forward: ['chart'] },
    template: `
      <div class="background" style="${frame}; inline-size: 420px">
        <adw-navigation-view #nav [navigationStack]="['list']" [nextPage]="forward.at(-1) ?? null" style="flex: 1 1 auto"
                             (popped)="forward = forward.concat($event.tag())"
                             (pushed)="forward = forward.at(-1) === $event.tag() ? forward.slice(0, -1) : []">
          <adw-navigation-page title="Patients" tag="list">
            <adw-toolbar-view style="flex: 1 1 auto; min-block-size: 0">
              <adw-header-bar adwTopBar>
                <button adw-button adwHeaderBarStart aria-label="Forward" adwTooltip="Forward (Alt+Right)"
                        [disabled]="!forward.length" (click)="nav.pushNext()"><adw-icon name="go-next-symbolic" /></button>
              </adw-header-bar>
              <adw-status-page iconName="go-next-symbolic" title="Patients"
                               description="Alt+Right or the Forward mouse button goes forward to the page you came back from"
                               compact />
            </adw-toolbar-view>
          </adw-navigation-page>
          <adw-navigation-page title="Ada Lovelace" tag="chart">
            ${bars}
            <adw-status-page iconName="person-symbolic" title="Ada Lovelace" description="MRN 1001" compact />
          </adw-toolbar-view></adw-navigation-page>
        </adw-navigation-view>
      </div>`,
  }),
};

const splitItems = `
  <adw-sidebar-section>
    <adw-sidebar-item title="Summary" iconName="go-home-symbolic" />
    <adw-sidebar-item title="Results" iconName="results-multiple-symbolic" />
    <adw-sidebar-item title="Orders" iconName="pill-symbolic" />
  </adw-sidebar-section>`;

const split = (attrs: string) => `
  <div class="background" style="${frame}">
    <adw-navigation-split-view ${attrs} style="flex: 1 1 auto">
      <adw-navigation-page #side adwSplitSidebar title="Chart">
        ${bars}
        <adw-sidebar label="Chart" [mode]="splitView.isCollapsed() ? 'page' : 'sidebar'" [(selected)]="selected"
                     (activated)="showContent = true" style="flex: 1 1 auto">${splitItems}</adw-sidebar>
      </adw-toolbar-view></adw-navigation-page>
      <adw-navigation-page #content adwSplitContent [title]="titles[selected] ?? 'Summary'">
        ${bars}
        <adw-status-page iconName="go-home-symbolic" [title]="titles[selected] ?? 'Summary'" compact />
      </adw-toolbar-view></adw-navigation-page>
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

export const SplitViewResizable: Story = {
  name: 'Navigation split view, resizable',
  render: () => ({
    props: { ...splitProps, sidebarWidth: null },
    template: split(
      '#splitView="adwNavigationSplitView" resizable [(sidebarWidth)]="sidebarWidth" [maxSidebarWidth]="360" [(showContent)]="showContent"',
    ),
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
        <adw-header-bar title="Note">
          <button adw-button adwHeaderBarStart [attr.aria-pressed]="showSidebar" aria-label="Show Outline"
                  adwTooltip="Show Outline" (click)="showSidebar = !showSidebar"><adw-icon name="sidebar-left-symbolic" /></button>
        </adw-header-bar>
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
