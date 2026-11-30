// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiHeaderBar, CpuiHeaderBarTitle } from 'commonpoint-health-coreui/header-bar';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiBottomBar, CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiInlineViewSwitcher, CpuiStackSwitcher, CpuiViewSwitcher, CpuiViewSwitcherBar, CpuiViewSwitcherSidebar } from './switchers';
import { CpuiViewStack, CpuiViewStackPage, CpuiViewStackPageContent } from './view-stack';

const pages = (extra = '') => `
  <cpui-view-stack #stack ${extra}>
    <cpui-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
      <cpui-status-page iconName="go-home-symbolic" title="Summary" compact />
    </cpui-view-stack-page>
    <cpui-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="3">
      <cpui-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
    </cpui-view-stack-page>
    <cpui-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
      <cpui-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
    </cpui-view-stack-page>
    <cpui-view-stack-page name="messages" title="Messages" iconName="mail-unread-symbolic" [badgeNumber]="1200" needsAttention>
      <ng-template cpuiViewStackPageContent>
        <cpui-status-page iconName="mail-unread-symbolic" title="Messages" description="Created when first shown" compact />
      </ng-template>
    </cpui-view-stack-page>
  </cpui-view-stack>`;

const meta: Meta<CpuiViewStack> = {
  title: 'Navigation/View Stack',
  component: CpuiViewStack,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiViewStack,
        CpuiViewStackPage,
        CpuiViewStackPageContent,
        CpuiViewSwitcher,
        CpuiViewSwitcherBar,
        CpuiInlineViewSwitcher,
        CpuiStackSwitcher,
        CpuiViewSwitcherSidebar,
        CpuiStatusPage,
        CpuiHeaderBar,
        CpuiHeaderBarTitle,
        CpuiToolbarView,
        CpuiTopBar,
        CpuiBottomBar,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/view-stack`. `cpui-view-stack [(activePage)]` holds ' +
          '`cpui-view-stack-page`s (`name`, `title`, `iconName`, `badgeNumber`, `needsAttention`, `visible`, ' +
          '`startsSection` / `sectionTitle`, `link`) as tab panels; hidden pages keep their state (inert), or put content in ' +
          '`<ng-template cpuiViewStackPageContent>` to create it when first shown. `enableTransitions`: 200ms crossfade. ' +
          '`hhomogeneous` / `vhomogeneous` (both on by default, as GTK): the stack takes its largest page\'s width / ' +
          'height, so switching does not move what is around it; lazy content counts once created. ' +
          'Switchers take `[stack]`: `cpui-view-switcher` (tablist; `policy` `wide` / `narrow`; the header bar title ' +
          'widget), `cpui-view-switcher-bar` (bottom bar, `revealed`, needs two pages), `cpui-inline-view-switcher` ' +
          '(toggle group look; `displayMode` `labels` / `icons` / `both`, `flat`, `round`, `homogeneous`) and ' +
          '`cpui-view-switcher-sidebar` (an `cpui-sidebar`; `mode`, `filter`, `aria-label`, `activated`). Tabs: one tab stop; ' +
          'arrows / Home / End move and switch (mirrored in RTL). Badges are described ("Has a badge: 3."). ' +
          'Router-aware: pages with `link` follow the active route and switching navigates. Label every tab list. ' +
          'Harnesses: `commonpoint-health-coreui/view-stack/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiViewStack>;

export const Switcher: Story = {
  render: () => ({
    template: `
      <cpui-toolbar-view class="background" topBarStyle="raised" style="block-size: 420px">
        <!-- The switcher as the header bar's title widget (cpui-view-switcher demo); strict centring keeps it centred. -->
        <cpui-header-bar cpuiTopBar centeringPolicy="strict">
          <cpui-view-switcher cpuiHeaderBarTitle [stack]="stack" policy="wide" aria-label="Chart" />
        </cpui-header-bar>
        ${pages('enableTransitions')}
      </cpui-toolbar-view>`,
  }),
};

export const Narrow: Story = {
  name: 'Switcher bar',
  render: () => ({
    template: `
      <cpui-toolbar-view class="background" topBarStyle="raised" bottomBarStyle="raised"
                        style="inline-size: 360px; block-size: 520px">
        <cpui-header-bar cpuiTopBar title="Chart" />
        ${pages()}
        <cpui-view-switcher-bar cpuiBottomBar [stack]="stack" revealed aria-label="Chart" />
      </cpui-toolbar-view>`,
  }),
};

export const Policies: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding: 16px; justify-items: start">
        <cpui-view-switcher [stack]="stack" policy="wide" aria-label="Wide" />
        <cpui-view-switcher [stack]="stack" policy="narrow" aria-label="Narrow" />
        <div hidden>${pages()}</div>
      </div>`,
  }),
};

export const Inline: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding: 16px; justify-items: start">
        <cpui-inline-view-switcher [stack]="stack" aria-label="Labels" />
        <cpui-inline-view-switcher [stack]="stack" displayMode="icons" aria-label="Icons" />
        <cpui-inline-view-switcher [stack]="stack" displayMode="both" aria-label="Both" />
        <cpui-inline-view-switcher [stack]="stack" round aria-label="Round" />
        <cpui-inline-view-switcher [stack]="stack" flat aria-label="Flat" />
        <div class="card" style="inline-size: 420px; block-size: 200px; display: flex">${pages('style="flex: 1 1 auto"')}</div>
      </div>`,
  }),
};

/**
 * GTK's stack switcher: linked buttons with the page's icon (its title as the name and tooltip) or its
 * title; a dot marks a page that needs attention. Text buttons are at least 100px wide.
 */
export const StackSwitcher: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding: 16px; justify-items: start">
        <cpui-stack-switcher [stack]="stack" aria-label="Sections" />
        <cpui-stack-switcher [stack]="text" aria-label="Text sections" />
        <div class="card" style="inline-size: 420px; block-size: 280px; display: flex">${pages('style="flex: 1 1 auto"')}</div>
        <cpui-view-stack #text style="display: none">
          <cpui-view-stack-page name="vitals" title="Vitals">Vitals</cpui-view-stack-page>
          <cpui-view-stack-page name="notes" title="Notes" needsAttention>Notes</cpui-view-stack-page>
        </cpui-view-stack>
      </div>`,
  }),
};

export const Sidebar: Story = {
  name: 'Switcher sidebar',
  render: () => ({
    template: `
      <div class="background" style="display: flex; block-size: 420px">
        <div class="sidebar-pane" style="display: flex; flex-direction: column; inline-size: 240px">
          <cpui-view-switcher-sidebar [stack]="stack" aria-label="Chart" />
        </div>
        ${pages('style="flex: 1 1 auto"')}
      </div>`,
  }),
};

const sizedPages = (extra: string) => `
  <cpui-view-stack #stack ${extra} class="card" style="justify-self: start">
    <cpui-view-stack-page name="short" title="Short">
      <p class="body" style="margin: 12px">One line.</p>
    </cpui-view-stack-page>
    <cpui-view-stack-page name="long" title="Long">
      <p class="body" style="margin: 12px">A longer page, with more lines of text</p>
      <p class="body" style="margin: 12px">that make it wider and taller</p>
      <p class="body" style="margin: 12px">than the short page.</p>
    </cpui-view-stack-page>
  </cpui-view-stack>`;

/** CpuiViewStack:hhomogeneous / vhomogeneous: the default stack keeps the long page's size on the short page. */
export const Homogeneous: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 16px; justify-items: start">
        <span class="heading">Homogeneous (default)</span>
        <cpui-inline-view-switcher [stack]="stack" aria-label="Homogeneous" />
        ${sizedPages('')}
        <span class="heading">Not homogeneous</span>
        <cpui-inline-view-switcher [stack]="other" aria-label="Not homogeneous" />
        ${sizedPages('[hhomogeneous]="false" [vhomogeneous]="false"').replace('#stack', '#other')}
        <span class="heading">Vertically homogeneous only</span>
        <cpui-inline-view-switcher [stack]="third" aria-label="Vertically homogeneous" />
        ${sizedPages('[hhomogeneous]="false"').replace('#stack', '#third')}
      </div>`,
  }),
};
