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
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwLinked } from 'adwaita-clinical/linked';
import { AdwMenuButton, AdwMenuItem, AdwMenuSection, AdwPopoverMenu, AdwSplitButton } from 'adwaita-clinical/menu';
import {
  ADW_HEADER_BAR_CONTEXT,
  AdwHeaderBar,
  AdwHeaderBarEnd,
  AdwHeaderBarStart,
  AdwHeaderBarTitle,
} from './header-bar';
import { AdwWindowTitle } from './window-title';

/**
 * A container that gives its header bars a title, a back button and a close
 * button through ADW_HEADER_BAR_CONTEXT, as a navigation page or dialog will.
 */
@Component({
  selector: 'adw-header-bar-context-demo',
  imports: [AdwButton, AdwIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: ADW_HEADER_BAR_CONTEXT,
      useFactory: () => {
        const demo = inject(HeaderBarContextDemo);
        return { title: demo.pageTitle, backButton: demo.back, endTitleButtons: demo.close };
      },
    },
  ],
  template: `
    <ng-template #back>
      <button adw-button aria-label="Back"><adw-icon name="go-previous-symbolic" /></button>
    </ng-template>
    <ng-template #close>
      <button adw-button circular aria-label="Close"><adw-icon name="window-close-symbolic" /></button>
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
  AdwSplitButton,
  AdwHeaderBar,
  AdwHeaderBarStart,
  AdwHeaderBarEnd,
  AdwHeaderBarTitle,
  AdwWindowTitle,
  AdwButton,
  AdwIcon,
  AdwLinked,
  AdwMenuButton,
  AdwPopoverMenu,
  AdwMenuItem,
  AdwMenuSection,
  AdwEntry,
  AdwSearchEntry,
  HeaderBarContextDemo,
];

const meta: Meta<AdwHeaderBar> = {
  title: 'Layout/Header bar',
  component: AdwHeaderBar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: IMPORTS })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/header-bar`. `adw-header-bar` (AdwHeaderBar; role group, named by its ' +
          'title): content marked `adwHeaderBarStart` / `adwHeaderBarEnd`, the title from `title` (or the ' +
          'container’s), replaced by an `adw-window-title` (`title`, `subtitle`, `headingLevel`) or any ' +
          'element marked `adwHeaderBarTitle`. `showTitle`, `centeringPolicy` loose | strict, `headingLevel`. ' +
          'Image buttons, menu buttons and dropdowns in it are flat (libadwaita’s toolbar style) unless raised, ' +
          'suggested, destructive or linked. No window controls: containers provide a title, a back button and ' +
          'title buttons through `ADW_HEADER_BAR_CONTEXT` (`showBackButton`, `showStartTitleButtons`, ' +
          '`showEndTitleButtons`). Inside an `adw-toolbar-view` it is flat. Harnesses: ' +
          '`adwaita-clinical/header-bar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwHeaderBar>;

const menu = `
  <adw-popover-menu #main aria-label="Main menu">
    <adw-menu-section>
      <button adw-menu-item>Preferences</button>
      <button adw-menu-item>Keyboard Shortcuts</button>
    </adw-menu-section>
  </adw-popover-menu>`;

export const Default: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <adw-header-bar title="Orders">
          <button adw-button adwHeaderBarStart aria-label="New Order"><adw-icon name="list-add-symbolic" /></button>
          <button adw-menu-button adwHeaderBarEnd iconName="open-menu-symbolic" aria-label="Main Menu" [menu]="main"></button>
        </adw-header-bar>
        <adw-header-bar>
          <adw-window-title title="Results" subtitle="Ward 4B · 12 patients" />
          <button adw-button adwHeaderBarStart aria-label="Sidebar"><adw-icon name="sidebar-left-symbolic" /></button>
          <button adw-button adwHeaderBarEnd variant="suggested">Sign</button>
          <button adw-button adwHeaderBarEnd aria-label="Search"><adw-icon name="edit-find-symbolic" /></button>
        </adw-header-bar>
        <adw-header-bar>
          <adw-search-entry adwHeaderBarTitle style="inline-size: 280px">
            <input adw-entry type="search" placeholder="Search patients" aria-label="Search patients" />
          </adw-search-entry>
          <div adwLinked adwHeaderBarStart>
            <button adw-button aria-label="Previous"><adw-icon name="go-previous-symbolic" /></button>
            <button adw-button aria-label="Next"><adw-icon name="go-next-symbolic" /></button>
          </div>
          <button adw-button adwHeaderBarEnd raised aria-label="Copy"><adw-icon name="edit-copy-symbolic" /></button>
          <button adw-button adwHeaderBarEnd aria-label="Delete" disabled><adw-icon name="edit-delete-symbolic" /></button>
        </adw-header-bar>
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
        <adw-header-bar title="Notes">
          <adw-split-button adwHeaderBarStart label="Print" [menu]="main" />
          <adw-split-button adwHeaderBarStart iconName="document-save-symbolic" aria-label="Save" [menu]="main" />
          <adw-split-button adwHeaderBarEnd class="raised" label="Raised" [menu]="main" />
          <adw-split-button adwHeaderBarEnd variant="suggested" label="Sign" [menu]="main" />
          <adw-split-button adwHeaderBarEnd label="Disabled" disabled [menu]="main" />
        </adw-header-bar>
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
          <adw-header-bar [centeringPolicy]="policy" title="Chart: Jane Doe, Ward 4B, Bed 12, Cardiology">
            <button adw-button adwHeaderBarStart aria-label="New"><adw-icon name="list-add-symbolic" /></button>
            <button adw-button adwHeaderBarEnd variant="suggested">Sign Orders</button>
          </adw-header-bar>
        }
      </div>`,
  }),
};

/** A container's title, back button and close button (ADW_HEADER_BAR_CONTEXT), as navigation pages and dialogs give them. */
export const FromContainer: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 24px; padding-block: 16px">
        <adw-header-bar-context-demo>
          <adw-header-bar>
            <button adw-button adwHeaderBarEnd aria-label="Search"><adw-icon name="edit-find-symbolic" /></button>
          </adw-header-bar>
        </adw-header-bar-context-demo>
        <adw-header-bar-context-demo pageTitle="Medications">
          <adw-header-bar [showBackButton]="false" [showEndTitleButtons]="false" />
        </adw-header-bar-context-demo>
      </div>`,
  }),
};
