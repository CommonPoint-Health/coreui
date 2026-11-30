// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiHeaderBar, CpuiHeaderBarEnd } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiClamp } from 'commonpoint-health-coreui/layout';
import { CpuiActionRow, CpuiBoxedList } from 'commonpoint-health-coreui/list';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiBottomSheet, CpuiBottomSheetBar, CpuiBottomSheetSheet } from './bottom-sheet';

const IMPORTS = [
  CpuiBottomSheet,
  CpuiBottomSheetSheet,
  CpuiBottomSheetBar,
  CpuiToolbarView,
  CpuiTopBar,
  CpuiHeaderBar,
  CpuiHeaderBarEnd,
  CpuiButton,
  CpuiIcon,
  CpuiClamp,
  CpuiBoxedList,
  CpuiActionRow,
];

const meta: Meta<CpuiBottomSheet> = {
  title: 'Layout/Bottom sheet',
  component: CpuiBottomSheet,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: IMPORTS })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/bottom-sheet`. `cpui-bottom-sheet` (CpuiBottomSheet): content, a sheet ' +
          '(`cpuiBottomSheetSheet`) that slides up over it and an optional bottom bar (`cpuiBottomSheetBar`) that ' +
          'stands in for the closed sheet and opens it when clicked. `[(open)]`, `fullWidth`, `align` (0 start … ' +
          '1 end), `showDragHandle` (drag it down to close; header bars in the sheet hide their title), `modal` ' +
          '(dims the content, makes it inert; the open sheet is a modal dialog named by `aria-label`), `canOpen`, ' +
          '`canClose` (`closeAttempt`), `revealBottomBars`; `sheetHeight` / `bottomBarHeight` signals. Escape and ' +
          'the dimming close it; focus moves into the sheet and back. Give it a size. Harness: ' +
          '`commonpoint-health-coreui/bottom-sheet/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiBottomSheet>;

const orders = ['Heparin 5000 units SC', 'Metoprolol 25 mg PO', 'CBC with differential'];

const sheet = `
  <cpui-toolbar-view cpuiBottomSheetSheet>
    <cpui-header-bar cpuiTopBar title="Orders to Sign">
      <button cpui-button cpuiHeaderBarEnd variant="suggested">Sign All</button>
    </cpui-header-bar>
    <cpui-clamp style="padding: 6px 12px 24px">
      <cpui-boxed-list aria-label="Orders">
        @for (o of orders; track o) {
          <cpui-action-row [title]="o" subtitle="Ordered today" />
        }
      </cpui-boxed-list>
    </cpui-clamp>
  </cpui-toolbar-view>`;

const content = `
  <div style="padding: 18px 24px">
    <h2 class="title-2" style="margin: 0">Ana Lima</h2>
    <p class="body dimmed" style="margin: 6px 0 0">Ward 4B · Bed 12</p>
  </div>`;

const bar = `
  <div cpuiBottomSheetBar style="display: flex; align-items: center; gap: 12px; padding: 12px 18px">
    <span class="heading" style="flex: 1">3 orders to sign</span>
    <button cpui-button circular aria-label="Dismiss"><cpui-icon name="window-close-symbolic" /></button>
  </div>`;

/** Closed: the bottom bar; clicking it opens the sheet. */
export const BottomBar: Story = {
  render: () => ({
    props: { orders, open: false },
    template: `
      <cpui-bottom-sheet class="background" style="block-size: 480px" [(open)]="open">
        ${content}
        ${sheet}
        ${bar}
      </cpui-bottom-sheet>`,
  }),
};

/** Open, modal: the content is dimmed; Escape, the dimming or dragging the handle down closes it. */
export const Open: Story = {
  render: () => ({
    props: { orders, open: true },
    template: `
      <cpui-bottom-sheet class="background" style="block-size: 480px" [(open)]="open">
        ${content}
        ${sheet}
        ${bar}
      </cpui-bottom-sheet>`,
  }),
};

/** Not full width: as wide as its content, at the start, centre (default) or end. Non-modal, no drag handle. */
export const Aligned: Story = {
  render: () => ({
    props: { aligns: [0, 0.5, 1] },
    template: `
      <div style="display: grid; gap: 12px">
        @for (a of aligns; track a) {
          <cpui-bottom-sheet class="background" style="block-size: 190px" [fullWidth]="false" [align]="a"
                            [modal]="false" [showDragHandle]="false" [open]="true" aria-label="Vitals">
            <div><p class="body" style="margin: 12px 18px">align {{ a }}</p></div>
            <div cpuiBottomSheetSheet style="padding: 18px 24px">
              <span class="heading">Heart rate 72 bpm</span>
            </div>
          </cpui-bottom-sheet>
        }
      </div>`,
  }),
};

/** Keyboard and focus: the bar opens the sheet, focus moves in; Escape closes it and focus returns. */
export const Keyboard: Story = {
  tags: ['no-visual'],
  render: BottomBar.render,
  play: async ({ canvasElement }) => {
    const barButton = canvasElement.querySelector<HTMLElement>('.bottom-bar-button')!;
    const sheetEl = canvasElement.querySelector<HTMLElement>('.cpui-bottom-sheet > .sheet')!;
    barButton.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(sheetEl.getAttribute('role')).toBe('dialog'));
    await waitFor(() => expect(sheetEl.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(sheetEl.getAttribute('role')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(barButton));
  },
};

/** Sends a one-finger touch to `el` (Chromium's TouchEvent). */
function touchAt(el: Element, type: string, x: number, y: number): void {
  const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  el.dispatchEvent(
    new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] }),
  );
}

/** Touch: a swipe down anywhere on the open sheet (not only the handle) closes it (adw-bottom-sheet.c). */
export const TouchSwipe: Story = {
  name: 'Touch swipe',
  tags: ['no-visual'],
  render: BottomBar.render,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('.bottom-bar-button')!.click();
    const sheetEl = canvasElement.querySelector<HTMLElement>('.cpui-bottom-sheet > .sheet')!;
    await waitFor(() => expect(sheetEl.getAttribute('role')).toBe('dialog'));
    await Promise.all(sheetEl.getAnimations().map((a) => a.finished));
    const row = sheetEl.querySelector('.cpui-action-row')!;
    const { left, top } = row.getBoundingClientRect();
    const height = sheetEl.getBoundingClientRect().height;
    touchAt(row, 'touchstart', left + 8, top + 8);
    for (let i = 1; i <= 6; i++) {
      touchAt(row, 'touchmove', left + 8, top + 8 + (height * 0.6 * i) / 6);
      await new Promise((r) => setTimeout(r, 40));
    }
    touchAt(row, 'touchend', left + 8, top + 8);
    await waitFor(() => expect(sheetEl.getAttribute('role')).toBeNull());
  },
};
