// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  ChangeDetectionStrategy,
  Component,
  type TemplateRef,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiLinked } from 'commonpoint-health-coreui/linked';
import { CpuiMenuButton, CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu, CpuiSplitButton } from 'commonpoint-health-coreui/menu';
import {
  CPUI_HEADER_BAR_CONTEXT,
  CpuiHeaderBar,
  CpuiHeaderBarEnd,
  CpuiHeaderBarStart,
  CpuiHeaderBarTitle,
} from './header-bar';
import { CpuiWindowTitle } from './window-title';

/**
 * A container that gives its header bars a title, a back button and a close
 * button through CPUI_HEADER_BAR_CONTEXT, as a navigation page or dialog will.
 */
@Component({
  selector: 'cpui-header-bar-context-demo',
  imports: [CpuiButton, CpuiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: CPUI_HEADER_BAR_CONTEXT,
      useFactory: () => {
        const demo = inject(HeaderBarContextDemo);
        return { title: demo.pageTitle, backButton: demo.back, endTitleButtons: demo.close };
      },
    },
  ],
  template: `
    <ng-template #back>
      <button cpui-button aria-label="Back"><cpui-icon name="go-previous-symbolic" /></button>
    </ng-template>
    <ng-template #close>
      <button cpui-button circular aria-label="Close"><cpui-icon name="window-close-symbolic" /></button>
    </ng-template>
    <ng-content />
  `,
})
class HeaderBarContextDemo {
  readonly pageTitle = input('Patient Summary');
  private readonly backTpl = viewChild<TemplateRef<unknown>>('back');
  private readonly closeTpl = viewChild<TemplateRef<unknown>>('close');
  readonly back = computed(() => this.backTpl() ?? null);
  readonly close = computed(() => this.closeTpl() ?? null);
}

const IMPORTS = [
  CpuiSplitButton,
  CpuiHeaderBar,
  CpuiHeaderBarStart,
  CpuiHeaderBarEnd,
  CpuiHeaderBarTitle,
  CpuiWindowTitle,
  CpuiButton,
  CpuiIcon,
  CpuiLinked,
  CpuiMenuButton,
  CpuiPopoverMenu,
  CpuiMenuItem,
  CpuiMenuSection,
  CpuiEntry,
  CpuiSearchEntry,
  HeaderBarContextDemo,
];

const meta: Meta<CpuiHeaderBar> = {
  title: 'Layout/Header bar',
  component: CpuiHeaderBar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: IMPORTS })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/header-bar`. `cpui-header-bar` (CpuiHeaderBar; role group, named by its ' +
          'title): content marked `cpuiHeaderBarStart` / `cpuiHeaderBarEnd`, the title from `title` (or the ' +
          'container’s), replaced by an `cpui-window-title` (`title`, `subtitle`, `headingLevel`) or any ' +
          'element marked `cpuiHeaderBarTitle`. `showTitle`, `centeringPolicy` loose | strict, `headingLevel`. ' +
          'Image buttons, menu buttons and dropdowns in it are flat (libadwaita’s toolbar style) unless raised, ' +
          'suggested, destructive or linked. No window controls: containers provide a title, a back button and ' +
          'title buttons through `CPUI_HEADER_BAR_CONTEXT` (`showBackButton`, `showStartTitleButtons`, ' +
          '`showEndTitleButtons`). Inside an `cpui-toolbar-view` it is flat. Harnesses: ' +
          '`commonpoint-health-coreui/header-bar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiHeaderBar>;

const menu = `
  <cpui-popover-menu #main aria-label="Main menu">
    <cpui-menu-section>
      <button cpui-menu-item>Preferences</button>
      <button cpui-menu-item>Keyboard Shortcuts</button>
    </cpui-menu-section>
  </cpui-popover-menu>`;

export const Default: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <cpui-header-bar title="Orders">
          <button cpui-button cpuiHeaderBarStart aria-label="New Order"><cpui-icon name="list-add-symbolic" /></button>
          <button cpui-menu-button cpuiHeaderBarEnd iconName="open-menu-symbolic" aria-label="Main Menu" [menu]="main"></button>
        </cpui-header-bar>
        <cpui-header-bar>
          <cpui-window-title title="Results" subtitle="Ward 4B · 12 patients" />
          <button cpui-button cpuiHeaderBarStart aria-label="Sidebar"><cpui-icon name="sidebar-left-symbolic" /></button>
          <button cpui-button cpuiHeaderBarEnd variant="suggested">Sign</button>
          <button cpui-button cpuiHeaderBarEnd aria-label="Search"><cpui-icon name="edit-find-symbolic" /></button>
        </cpui-header-bar>
        <cpui-header-bar>
          <cpui-search-entry cpuiHeaderBarTitle style="inline-size: 280px">
            <input cpui-entry type="search" placeholder="Search patients" aria-label="Search patients" />
          </cpui-search-entry>
          <div cpuiLinked cpuiHeaderBarStart>
            <button cpui-button aria-label="Previous"><cpui-icon name="go-previous-symbolic" /></button>
            <button cpui-button aria-label="Next"><cpui-icon name="go-next-symbolic" /></button>
          </div>
          <button cpui-button cpuiHeaderBarEnd raised aria-label="Copy"><cpui-icon name="edit-copy-symbolic" /></button>
          <button cpui-button cpuiHeaderBarEnd aria-label="Delete" disabled><cpui-icon name="edit-delete-symbolic" /></button>
        </cpui-header-bar>
      </div>
      ${menu}`,
  }),
};

/**
 * Split buttons in a header bar are flat (libadwaita `_toolbars.scss` L64–66) unless raised, suggested,
 * destructive or opaque.
 */
export const SplitButtons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <cpui-header-bar title="Notes">
          <cpui-split-button cpuiHeaderBarStart label="Print" [menu]="main" />
          <cpui-split-button cpuiHeaderBarStart iconName="document-save-symbolic" aria-label="Save" [menu]="main" />
          <cpui-split-button cpuiHeaderBarEnd class="raised" label="Raised" [menu]="main" />
          <cpui-split-button cpuiHeaderBarEnd variant="suggested" label="Sign" [menu]="main" />
          <cpui-split-button cpuiHeaderBarEnd label="Disabled" disabled [menu]="main" />
        </cpui-header-bar>
      </div>
      ${menu}`,
  }),
};

/**
 * The same bar, 560px wide. Loose centring keeps the title whole and lets it shift towards the
 * narrower side; strict keeps it centred, giving both sides the wider one's width, and ellipsizes it.
 */
export const Centering: Story = {
  render: () => ({
    props: { policies: ['loose', 'strict'] },
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px; max-inline-size: 560px">
        @for (policy of policies; track policy) {
          <cpui-header-bar [centeringPolicy]="policy" title="Chart: Jane Doe, Ward 4B, Bed 12, Cardiology">
            <button cpui-button cpuiHeaderBarStart aria-label="New"><cpui-icon name="list-add-symbolic" /></button>
            <button cpui-button cpuiHeaderBarEnd variant="suggested">Sign Orders</button>
          </cpui-header-bar>
        }
      </div>`,
  }),
};

/** A container's title, back button and close button (CPUI_HEADER_BAR_CONTEXT), as navigation pages and dialogs give them. */
export const FromContainer: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <cpui-header-bar-context-demo>
          <cpui-header-bar>
            <button cpui-button cpuiHeaderBarEnd aria-label="Search"><cpui-icon name="edit-find-symbolic" /></button>
          </cpui-header-bar>
        </cpui-header-bar-context-demo>
        <cpui-header-bar-context-demo pageTitle="Medications">
          <cpui-header-bar [showBackButton]="false" [showEndTitleButtons]="false" />
        </cpui-header-bar-context-demo>
      </div>`,
  }),
};
