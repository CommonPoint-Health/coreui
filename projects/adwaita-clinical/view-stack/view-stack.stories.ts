// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwHeaderBar, AdwHeaderBarTitle } from 'adwaita-clinical/header-bar';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwInlineViewSwitcher, AdwStackSwitcher, AdwViewSwitcher, AdwViewSwitcherBar, AdwViewSwitcherSidebar } from './switchers';
import { AdwViewStack, AdwViewStackPage, AdwViewStackPageContent } from './view-stack';

const pages = (extra = '') => `
  <adw-view-stack #stack ${extra}>
    <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
      <adw-status-page iconName="go-home-symbolic" title="Summary" compact />
    </adw-view-stack-page>
    <adw-view-stack-page name="results" title="Results" iconName="results-multiple-symbolic" [badgeNumber]="3">
      <adw-status-page iconName="results-multiple-symbolic" title="Results" description="3 new results" compact />
    </adw-view-stack-page>
    <adw-view-stack-page name="orders" title="Orders" iconName="pill-symbolic" needsAttention>
      <adw-status-page iconName="pill-symbolic" title="Orders" description="Awaiting signature" compact />
    </adw-view-stack-page>
    <adw-view-stack-page name="messages" title="Messages" iconName="mail-unread-symbolic" [badgeNumber]="1200" needsAttention>
      <ng-template adwViewStackPageContent>
        <adw-status-page iconName="mail-unread-symbolic" title="Messages" description="Created when first shown" compact />
      </ng-template>
    </adw-view-stack-page>
  </adw-view-stack>`;

const meta: Meta<AdwViewStack> = {
  title: 'Navigation/View Stack',
  component: AdwViewStack,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        AdwViewStack,
        AdwViewStackPage,
        AdwViewStackPageContent,
        AdwViewSwitcher,
        AdwViewSwitcherBar,
        AdwInlineViewSwitcher,
        AdwStackSwitcher,
        AdwViewSwitcherSidebar,
        AdwStatusPage,
        AdwHeaderBar,
        AdwHeaderBarTitle,
        AdwToolbarView,
        AdwTopBar,
        AdwBottomBar,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/view-stack`. `adw-view-stack [(activePage)]` holds ' +
          '`adw-view-stack-page`s (`name`, `title`, `iconName`, `badgeNumber`, `needsAttention`, `visible`, ' +
          '`startsSection` / `sectionTitle`, `link`) as tab panels; hidden pages keep their state (inert), or put content in ' +
          '`<ng-template adwViewStackPageContent>` to create it when first shown. `enableTransitions`: 200ms crossfade. ' +
          '`hhomogeneous` / `vhomogeneous` (both on by default, as GTK): the stack takes its largest page\'s width / ' +
          'height, so switching does not move what is around it; lazy content counts once created. ' +
          'Switchers take `[stack]`: `adw-view-switcher` (tablist; `policy` `wide` / `narrow`; the header bar title ' +
          'widget), `adw-view-switcher-bar` (bottom bar, `reveal`, needs two pages), `adw-inline-view-switcher` ' +
          '(toggle group look; `displayMode` `labels` / `icons` / `both`, `flat`, `round`, `homogeneous`) and ' +
          '`adw-view-switcher-sidebar` (an `adw-sidebar`; `mode`, `filter`, `label`, `activated`). Tabs: one tab stop; ' +
          'arrows / Home / End move and switch (mirrored in RTL). Badges are described ("Has a badge: 3."). ' +
          'Router-aware: pages with `link` follow the active route and switching navigates. Label every tab list. ' +
          'Harnesses: `adwaita-clinical/view-stack/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwViewStack>;

export const Switcher: Story = {
  render: () => ({
    template: `
      <adw-toolbar-view class="background" topBarStyle="raised" style="block-size: 420px">
        <!-- The switcher as the header bar's title widget (adw-view-switcher demo); strict centring keeps it centred. -->
        <adw-header-bar adwTopBar centeringPolicy="strict">
          <adw-view-switcher adwHeaderBarTitle [stack]="stack" policy="wide" aria-label="Chart" />
        </adw-header-bar>
        ${pages('enableTransitions')}
      </adw-toolbar-view>`,
  }),
};

export const Narrow: Story = {
  name: 'Switcher bar',
  render: () => ({
    template: `
      <adw-toolbar-view class="background" topBarStyle="raised" bottomBarStyle="raised"
                        style="inline-size: 360px; block-size: 520px">
        <adw-header-bar adwTopBar title="Chart" />
        ${pages()}
        <adw-view-switcher-bar adwBottomBar [stack]="stack" reveal aria-label="Chart" />
      </adw-toolbar-view>`,
  }),
};

export const Policies: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding: 16px; justify-items: start">
        <adw-view-switcher [stack]="stack" policy="wide" aria-label="Wide" />
        <adw-view-switcher [stack]="stack" policy="narrow" aria-label="Narrow" />
        <div hidden>${pages()}</div>
      </div>`,
  }),
};

export const Inline: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 16px; padding: 16px; justify-items: start">
        <adw-inline-view-switcher [stack]="stack" aria-label="Labels" />
        <adw-inline-view-switcher [stack]="stack" displayMode="icons" aria-label="Icons" />
        <adw-inline-view-switcher [stack]="stack" displayMode="both" aria-label="Both" />
        <adw-inline-view-switcher [stack]="stack" round aria-label="Round" />
        <adw-inline-view-switcher [stack]="stack" flat aria-label="Flat" />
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
        <adw-stack-switcher [stack]="stack" aria-label="Sections" />
        <adw-stack-switcher [stack]="text" aria-label="Text sections" />
        <div class="card" style="inline-size: 420px; block-size: 280px; display: flex">${pages('style="flex: 1 1 auto"')}</div>
        <adw-view-stack #text style="display: none">
          <adw-view-stack-page name="vitals" title="Vitals">Vitals</adw-view-stack-page>
          <adw-view-stack-page name="notes" title="Notes" needsAttention>Notes</adw-view-stack-page>
        </adw-view-stack>
      </div>`,
  }),
};

export const Sidebar: Story = {
  name: 'Switcher sidebar',
  render: () => ({
    template: `
      <div class="background" style="display: flex; block-size: 420px">
        <div class="sidebar-pane" style="display: flex; flex-direction: column; inline-size: 240px">
          <adw-view-switcher-sidebar [stack]="stack" label="Chart" />
        </div>
        ${pages('style="flex: 1 1 auto"')}
      </div>`,
  }),
};

const sizedPages = (extra: string) => `
  <adw-view-stack #stack ${extra} class="card" style="justify-self: start">
    <adw-view-stack-page name="short" title="Short">
      <p class="body" style="margin: 12px">One line.</p>
    </adw-view-stack-page>
    <adw-view-stack-page name="long" title="Long">
      <p class="body" style="margin: 12px">A longer page, with more lines of text</p>
      <p class="body" style="margin: 12px">that make it wider and taller</p>
      <p class="body" style="margin: 12px">than the short page.</p>
    </adw-view-stack-page>
  </adw-view-stack>`;

/** AdwViewStack:hhomogeneous / vhomogeneous: the default stack keeps the long page's size on the short page. */
export const Homogeneous: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 12px; padding: 16px; justify-items: start">
        <span class="heading">Homogeneous (default)</span>
        <adw-inline-view-switcher [stack]="stack" aria-label="Homogeneous" />
        ${sizedPages('')}
        <span class="heading">Not homogeneous</span>
        <adw-inline-view-switcher [stack]="other" aria-label="Not homogeneous" />
        ${sizedPages('[hhomogeneous]="false" [vhomogeneous]="false"').replace('#stack', '#other')}
        <span class="heading">Vertically homogeneous only</span>
        <adw-inline-view-switcher [stack]="third" aria-label="Vertically homogeneous" />
        ${sizedPages('[hhomogeneous]="false"').replace('#stack', '#third')}
      </div>`,
  }),
};
