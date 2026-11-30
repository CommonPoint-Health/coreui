// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiActionRow, CpuiListBox } from 'commonpoint-health-coreui/list';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiPaned, CpuiPanedEnd, CpuiPanedStart } from './paned';

const meta: Meta<CpuiPaned> = {
  title: 'Layout/Paned',
  component: CpuiPaned,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiPaned, CpuiPanedStart, CpuiPanedEnd, CpuiListBox, CpuiActionRow, CpuiStatusPage] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/paned`. `cpui-paned` (GtkPaned; APG Window Splitter): `cpuiPanedStart` / ' +
          '`cpuiPanedEnd` children and a divider (role separator, `aria-valuenow` = the start pane’s share in %, ' +
          '`aria-controls` the start pane, named by `aria-label` or "Resize Panes"). `[(position)]` (px, null: from the ' +
          'children’s minimum sizes), `orientation`, `wideHandle`, `resizeStartChild` / `resizeEndChild`, ' +
          '`shrinkStartChild` / `shrinkEndChild`; `minPosition` / `maxPosition` signals. Drag the divider, or focus ' +
          'it: arrows 1px, Ctrl+arrows / Page Up / Down 75px (mirrored in RTL), Home / End, Escape restores; F8 in ' +
          'a child jumps to it, Enter / Space / Escape go back. Harness: `commonpoint-health-coreui/paned/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiPaned>;

const patients = ['Ana Lima', 'Ben Okafor', 'Chen Wei', 'Dana Ruiz', 'Eli Novak'];

export const Horizontal: Story = {
  render: () => ({
    props: { patients },
    template: `
      <div class="background" style="padding: 16px">
        <cpui-paned [position]="240" [shrinkStartChild]="false" aria-label="Resize patient list"
                   style="block-size: 320px; border: 1px solid var(--border-color)">
          <cpui-list-box cpuiPanedStart selectionMode="single" aria-label="Patients" style="overflow: auto">
            @for (p of patients; track p) {
              <cpui-action-row [title]="p" subtitle="Ward 4B" />
            }
          </cpui-list-box>
          <cpui-status-page cpuiPanedEnd class="view" compact iconName="person-symbolic" title="Ana Lima"
                           description="Admitted 3 days ago · Cardiology" />
        </cpui-paned>
      </div>`,
  }),
};

/** Stacked panes, and a 5px (wide) divider. */
export const VerticalAndWide: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px">
        <cpui-paned orientation="vertical" style="block-size: 300px; border: 1px solid var(--border-color)">
          <div cpuiPanedStart class="view" style="padding: 12px">Order details</div>
          <div cpuiPanedEnd style="padding: 12px">Comments</div>
        </cpui-paned>
        <cpui-paned wideHandle [position]="140" style="block-size: 300px; border: 1px solid var(--border-color)">
          <div cpuiPanedStart style="padding: 12px">Notes</div>
          <div cpuiPanedEnd class="view" style="padding: 12px">Preview</div>
        </cpui-paned>
      </div>`,
  }),
};

/** Keyboard: arrows, Ctrl+arrows, Home / End and Escape on the divider (checked in the play function). */
export const Keyboard: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 16px">
        <cpui-paned [position]="200" style="block-size: 200px; inline-size: 600px; border: 1px solid var(--border-color)">
          <div cpuiPanedStart style="padding: 12px"><button>In the start pane</button></div>
          <div cpuiPanedEnd style="padding: 12px">End</div>
        </cpui-paned>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const handle = canvasElement.querySelector<HTMLElement>('.cpui-paned > .separator')!;
    const start = canvasElement.querySelector<HTMLElement>('.cpui-paned > .start-child')!;
    const width = () => Math.round(start.getBoundingClientRect().width);
    const rtl = getComputedStyle(handle).direction === 'rtl';
    const forward = rtl ? '{ArrowLeft}' : '{ArrowRight}';
    await waitFor(() => expect(width()).toBe(200));
    handle.focus();
    await userEvent.keyboard(forward);
    await waitFor(() => expect(width()).toBe(201));
    await userEvent.keyboard(`{Control>}${forward}{/Control}`);
    await waitFor(() => expect(width()).toBe(276));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(width()).toBe(200));
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(width()).toBe(0));
    await expect(handle.getAttribute('aria-valuenow')).toBe('0');
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(handle.getAttribute('aria-valuenow')).toBe('100'));
    // F8 from a child jumps to the divider; Enter goes back.
    await userEvent.keyboard('{Escape}');
    const button = canvasElement.querySelector('button')!;
    button.focus();
    await userEvent.keyboard('{F8}');
    await expect(document.activeElement).toBe(handle);
    await userEvent.keyboard('{Enter}');
    await expect(document.activeElement).toBe(button);
  },
};
