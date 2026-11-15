// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwInlineViewSwitcher, AdwViewSwitcher, AdwViewSwitcherBar, AdwViewSwitcherSidebar } from './switchers';
import { AdwViewStack, AdwViewStackPage, AdwViewStackPageContent } from './view-stack';

const pages = (extra = '') => `
  <adw-view-stack #stack ${extra}>
    <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">
      <adw-status-page iconName="go-home-symbolic" title="Summary" compact />
    </adw-view-stack-page>
    <adw-view-stack-page name="results" title="Results" iconName="beaker-symbolic" [badgeNumber]="3">
      <adw-status-page iconName="beaker-symbolic" title="Results" description="3 new results" compact />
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

// A plain header standing in for a header bar (the header bar is not used here).
const header = (title: string) =>
  `<header style="display: flex; justify-content: center; padding: 6px; background: var(--headerbar-bg-color);
     color: var(--headerbar-fg-color); box-shadow: inset 0 -1px var(--headerbar-shade-color)">${title}</header>`;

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
        AdwViewSwitcherSidebar,
        AdwStatusPage,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/view-stack`. `adw-view-stack [(visibleChildName)]` holds ' +
          '`adw-view-stack-page`s (`name`, `title`, `iconName`, `badgeNumber`, `needsAttention`, `visible`, ' +
          '`startsSection` / `sectionTitle`, `link`) as tab panels; hidden pages keep their state, or put content in ' +
          '`<ng-template adwViewStackPageContent>` to create it when first shown. `enableTransitions`: 200ms crossfade. ' +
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
      <div class="background" style="display: flex; flex-direction: column; block-size: 420px">
        <header style="display: flex; justify-content: center; padding: 6px; background: var(--headerbar-bg-color);
                       color: var(--headerbar-fg-color); box-shadow: inset 0 -1px var(--headerbar-shade-color)">
          <adw-view-switcher [stack]="stack" policy="wide" aria-label="Chart" />
        </header>
        ${pages('enableTransitions style="flex: 1 1 auto"')}
      </div>`,
  }),
};

export const Narrow: Story = {
  name: 'Switcher bar',
  render: () => ({
    template: `
      <div class="background" style="display: flex; flex-direction: column; inline-size: 360px; block-size: 520px">
        ${header('<span class="heading" style="padding: 6px">Chart</span>')}
        ${pages('style="flex: 1 1 auto"')}
        <adw-view-switcher-bar [stack]="stack" reveal aria-label="Chart" />
      </div>`,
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
