// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import {
  CpuiSidebar,
  CpuiSidebarItem,
  CpuiSidebarItemSuffix,
  CpuiSidebarPlaceholder,
  CpuiSidebarPrefix,
  CpuiSidebarSection,
} from './sidebar';

const items = `
  <cpui-sidebar-section>
    <cpui-sidebar-item title="Summary" iconName="go-home-symbolic" />
    <cpui-sidebar-item title="Results" iconName="beaker-symbolic">
      <ng-template cpuiSidebarItemSuffix><span class="dimmed">3</span></ng-template>
    </cpui-sidebar-item>
    <cpui-sidebar-item title="Messages" iconName="mail-unread-symbolic" />
  </cpui-sidebar-section>
  <cpui-sidebar-section title="Orders">
    <cpui-sidebar-item title="Medications" iconName="pill-symbolic" subtitle="2 pending signature" />
    <cpui-sidebar-item title="Imaging" iconName="folder-symbolic" tooltip="No imaging orders" disabled />
    <cpui-sidebar-item title="Consults" iconName="stethoscope-symbolic" />
  </cpui-sidebar-section>
  <cpui-sidebar-section>
    <cpui-sidebar-item title="Care team" iconName="people-symbolic" />
    <cpui-sidebar-item title="Appointments" iconName="calendar-symbolic" />
  </cpui-sidebar-section>`;

const pane = 'display: flex; flex-direction: column; inline-size: 260px; block-size: 520px';

const meta: Meta<CpuiSidebar> = {
  title: 'Navigation/Sidebar',
  component: CpuiSidebar,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiSidebar,
        CpuiSidebarSection,
        CpuiSidebarItem,
        CpuiSidebarItemSuffix,
        CpuiSidebarPrefix,
        CpuiSidebarPlaceholder,
        CpuiSearchEntry,
        CpuiEntry,
        CpuiStatusPage,
        CpuiPopoverMenu,
        CpuiMenuItem,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/sidebar`. `cpui-sidebar` holds `cpui-sidebar-section`s (`title`) of ' +
          '`cpui-sidebar-item`s (`title`, `subtitle`, `iconName`, `tooltip`, `disabled`, `visible`, `titleLines`, ' +
          '`subtitleLines`; `ng-template cpuiSidebarItemPrefix` / `cpuiSidebarItemSuffix` for extra content). Items are ' +
          'data: the sidebar builds the rows. `[(selected)]` is the index among all items (-1 = none); `activated` ' +
          'emits the index on click / Enter / Space. `mode`: `sidebar` (a listbox named by `aria-label`: one tab stop, ' +
          'arrows / Home / End move and select) or `page` (boxed lists of activatable rows, for a collapsed split ' +
          'view). `filter` (item → boolean) with an `[cpuiSidebarPlaceholder]` shown when nothing is left; ' +
          '`[cpuiSidebarPrefix]` / `[cpuiSidebarSuffix]` content. Put it in a `.sidebar-pane` for the sidebar colours. ' +
          'The `.navigation-sidebar` class is the styling hook. Drag and drop (decision 0040): `dropTypes` ' +
          '(`DataTransfer` types such as `text/uri-list` or `Files`) and `dropEffect` make every item a drop target; ' +
          '`dropped` emits `{ index, dataTransfer, types, effect }`. Any drag resting on an item for 500 ms selects and ' +
          'activates it, unless the item sets `[dragMotionActivate]="false"`. Context menu: `menu` (or a section\'s ' +
          '`menu`, which wins) takes an `cpui-popover-menu`; a right click, long press, Shift+F10 or the Menu key ' +
          'opens it under the item; `setupMenu` emits the item, then null when it closes, and `menuItem` holds it. ' +
          'Harnesses: `commonpoint-health-coreui/sidebar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiSidebar>;

export const Sidebar: Story = {
  render: () => ({
    props: { selected: 0, activated: -1 },
    template: `
      <div class="background" style="display: flex; gap: 16px; padding: 16px; align-items: start">
        <div class="sidebar-pane" style="${pane}">
          <cpui-sidebar aria-label="Chart" [(selected)]="selected" (activated)="activated = $event">${items}</cpui-sidebar>
        </div>
        <span class="dimmed">Selected: {{ selected }} · activated: {{ activated }}</span>
      </div>`,
  }),
};

export const PageMode: Story = {
  render: () => ({
    props: { selected: 1 },
    template: `
      <div class="background" style="display: flex; flex-direction: column; block-size: 600px">
        <cpui-sidebar mode="page" [(selected)]="selected" style="flex: 1 1 auto">${items}</cpui-sidebar>
      </div>`,
  }),
};

export const Search: Story = {
  render: () => ({
    props: {
      query: 'med',
      filterFor: (query: string) => (item: CpuiSidebarItem) => item.title().toLowerCase().includes(query.toLowerCase()),
    },
    template: `
      <div class="background" style="display: flex; gap: 16px; padding: 16px">
        <div class="sidebar-pane" style="${pane}">
          <cpui-sidebar aria-label="Chart" [selected]="3" [filter]="filterFor(query)">
            <cpui-search-entry cpuiSidebarPrefix>
              <input cpui-entry type="search" aria-label="Search sections" [value]="query" (input)="query = $any($event.target).value" />
            </cpui-search-entry>
            ${items}
            <cpui-status-page cpuiSidebarPlaceholder compact iconName="edit-find-symbolic" title="No Results" />
          </cpui-sidebar>
        </div>
        <div class="sidebar-pane" style="${pane}">
          <cpui-sidebar aria-label="Empty" [filter]="filterFor('zzz')">
            ${items}
            <cpui-status-page cpuiSidebarPlaceholder compact iconName="edit-find-symbolic" title="No Results" />
          </cpui-sidebar>
        </div>
      </div>`,
  }),
};

export const Panes: Story = {
  name: 'Sidebar panes',
  render: () => ({
    template: `
      <div class="background" style="display: flex; block-size: 360px">
        <div class="sidebar-pane" style="${pane}; block-size: auto">
          <cpui-sidebar aria-label="Chart" [selected]="0">${items}</cpui-sidebar>
        </div>
        <div class="content-pane" style="display: flex; flex: 1 1 auto">
          <div class="sidebar-pane" style="${pane}; block-size: auto; inline-size: 220px">
            <cpui-sidebar aria-label="Results" [selected]="1">
              <cpui-sidebar-section>
                <cpui-sidebar-item title="Chemistry" />
                <cpui-sidebar-item title="Haematology" />
                <cpui-sidebar-item title="Microbiology" />
              </cpui-sidebar-section>
            </cpui-sidebar>
          </div>
          <div style="flex: 1 1 auto; padding: 24px" class="view"><h2 class="title-2" style="margin: 0">Haematology</h2></div>
        </div>
      </div>`,
  }),
};

export const DropTargets: Story = {
  render: () => ({
    props: { selected: 0, last: 'Drag the text below onto a folder.' },
    template: `
      <div class="background" style="display: flex; gap: 16px; padding: 16px; align-items: start">
        <div class="sidebar-pane" style="${pane}">
          <cpui-sidebar aria-label="Folders" [dropTypes]="['text/plain']" dropEffect="move" [(selected)]="selected"
                       (dropped)="last = 'Moved “' + $event.dataTransfer.getData('text/plain') + '” to item ' + $event.index">
            <cpui-sidebar-section>
              <cpui-sidebar-item title="Inbox" iconName="mail-unread-symbolic" />
              <cpui-sidebar-item title="Results" iconName="beaker-symbolic" />
              <cpui-sidebar-item title="Archive" iconName="folder-symbolic" [dragMotionActivate]="false" />
            </cpui-sidebar-section>
          </cpui-sidebar>
        </div>
        <div style="display: grid; gap: 12px">
          <span class="card" draggable="true" style="padding: 12px" (dragstart)="$event.dataTransfer.setData('text/plain', 'CBC panel')">CBC panel</span>
          <span class="dimmed" role="status">{{ last }}</span>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const rows = () => [...canvasElement.querySelectorAll<HTMLElement>('[role="option"]')];
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', 'CBC panel');
    const results = rows()[1]!;
    results.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
    results.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(results.hasAttribute('data-cpui-drop-active')).toBe(true));
    // Resting on the item selects it (drag-motion-activate).
    await waitFor(() => expect(rows()[1]!.getAttribute('aria-selected')).toBe('true'), { timeout: 2000 });
    results.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')!.textContent).toContain('to item 1'));
  },
};

export const ContextMenu: Story = {
  name: 'Context menu',
  render: () => ({
    props: { selected: 0, last: '' },
    template: `
      <div class="background" style="display: flex; gap: 16px; padding: 16px; align-items: start">
        <div class="sidebar-pane" style="${pane}">
          <cpui-sidebar #sidebar aria-label="Chart" [(selected)]="selected" [menu]="itemMenu">${items}</cpui-sidebar>
        </div>
        <span class="dimmed">Right-click an item, or press Shift+F10. Last: {{ last || '–' }}</span>
        <cpui-popover-menu #itemMenu aria-label="Item">
          <button cpui-menu-item (activated)="last = 'Open ' + sidebar.menuItem()?.title()">Open in New Window</button>
          <button cpui-menu-item (activated)="last = 'Pin ' + sidebar.menuItem()?.title()">Pin to Top</button>
        </cpui-popover-menu>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('.navigation-sidebar .row:nth-of-type(2)')!;
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
    await waitFor(() => expect(row.classList.contains('has-open-popup')).toBe(true));
    await waitFor(() => expect(document.querySelector('.cpui-popover-menu [cpui-menu-item]')).not.toBeNull());
    document.querySelector<HTMLButtonElement>('.cpui-popover-menu [cpui-menu-item]')!.click();
    await waitFor(() => expect(canvasElement.textContent).toContain('Open Results'));
  },
};
