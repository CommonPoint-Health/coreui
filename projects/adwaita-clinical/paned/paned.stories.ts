// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AdwActionRow, AdwListBox } from 'adwaita-clinical/list';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwPaned, AdwPanedEnd, AdwPanedStart } from './paned';

const meta: Meta<AdwPaned> = {
  title: 'Layout/Paned',
  component: AdwPaned,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwPaned, AdwPanedStart, AdwPanedEnd, AdwListBox, AdwActionRow, AdwStatusPage] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/paned`. `adw-paned` (GtkPaned; APG Window Splitter): `adwPanedStart` / ' +
          '`adwPanedEnd` children and a divider (role separator, `aria-valuenow` = the start pane’s share in %, ' +
          '`aria-controls` the start pane, named by `aria-label` or "Resize Panes"). `[(position)]` (px, null: from the ' +
          'children’s minimum sizes), `orientation`, `wideHandle`, `resizeStartChild` / `resizeEndChild`, ' +
          '`shrinkStartChild` / `shrinkEndChild`; `minPosition` / `maxPosition` signals. Drag the divider, or focus ' +
          'it: arrows 1px, Ctrl+arrows / Page Up / Down 75px (mirrored in RTL), Home / End, Escape restores; F8 in ' +
          'a child jumps to it, Enter / Space / Escape go back. Harness: `adwaita-clinical/paned/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwPaned>;

const patients = ['Ana Lima', 'Ben Okafor', 'Chen Wei', 'Dana Ruiz', 'Eli Novak'];

export const Horizontal: Story = {
  render: () => ({
    props: { patients },
    template: `
      <div class="background" style="padding: 16px">
        <adw-paned [position]="240" [shrinkStartChild]="false" aria-label="Resize patient list"
                   style="block-size: 320px; border: 1px solid var(--border-color)">
          <adw-list-box adwPanedStart selectionMode="single" aria-label="Patients" style="overflow: auto">
            @for (p of patients; track p) {
              <adw-action-row [title]="p" subtitle="Ward 4B" />
            }
          </adw-list-box>
          <adw-status-page adwPanedEnd class="view" compact iconName="person-symbolic" title="Ana Lima"
                           description="Admitted 3 days ago · Cardiology" />
        </adw-paned>
      </div>`,
  }),
};

/** Stacked panes, and a 5px (wide) divider. */
export const VerticalAndWide: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px">
        <adw-paned orientation="vertical" style="block-size: 300px; border: 1px solid var(--border-color)">
          <div adwPanedStart class="view" style="padding: 12px">Order details</div>
          <div adwPanedEnd style="padding: 12px">Comments</div>
        </adw-paned>
        <adw-paned wideHandle [position]="140" style="block-size: 300px; border: 1px solid var(--border-color)">
          <div adwPanedStart style="padding: 12px">Notes</div>
          <div adwPanedEnd class="view" style="padding: 12px">Preview</div>
        </adw-paned>
      </div>`,
  }),
};

/** Keyboard: arrows, Ctrl+arrows, Home / End and Escape on the divider (checked in the play function). */
export const Keyboard: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 16px">
        <adw-paned [position]="200" style="block-size: 200px; inline-size: 600px; border: 1px solid var(--border-color)">
          <div adwPanedStart style="padding: 12px"><button>In the start pane</button></div>
          <div adwPanedEnd style="padding: 12px">End</div>
        </adw-paned>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const handle = canvasElement.querySelector<HTMLElement>('.adw-paned > .separator')!;
    const start = canvasElement.querySelector<HTMLElement>('.adw-paned > .start-child')!;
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
