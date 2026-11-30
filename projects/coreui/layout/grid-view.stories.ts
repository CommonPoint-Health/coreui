// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiGridView, CpuiGridViewItem } from './grid-view';

interface Bed {
  id: number;
  label: string;
  patient: string | null;
}

const NAMES = ['Okafor, I.', 'Lindqvist, S.', 'Haddad, R.', 'Moreau, É.', 'Tanaka, H.', null, 'Novak, P.'];
const BEDS: Bed[] = Array.from({ length: 1000 }, (_, i) => ({
  id: i + 1,
  label: `Bed ${i + 1}`,
  patient: NAMES[i % NAMES.length]!,
}));

const ITEM = `
  <ng-template cpuiGridViewItem let-bed [cpuiGridViewItemOf]="beds">
    <div style="display: grid; justify-items: center; gap: 4px; padding-block: 12px; text-align: center">
      <cpui-icon [name]="bed.patient ? 'person-symbolic' : 'list-add-symbolic'" style="--cpui-icon-size: 32px" />
      <span class="heading">{{ bed.label }}</span>
      <span class="caption">{{ bed.patient ?? 'Free' }}</span>
    </div>
  </ng-template>`;

const meta: Meta<CpuiGridView<Bed>> = {
  title: 'Containers/Grid view',
  component: CpuiGridView,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiGridView, CpuiGridViewItem, CpuiIcon] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/layout`. `cpui-grid-view` (GtkGridView) shows `[items]` through an ' +
          '`ng-template cpuiGridViewItem` (context: the item, `index`, `selected`) and renders only the rows in ' +
          'view (CDK virtual scrolling); give it a height. Columns: as many as fit `minColumnWidth` (120), ' +
          'between `minColumns` (1) and `maxColumns` (7); `columnSpacing` / `rowSpacing` (px). Rows are as ' +
          'tall as the tallest rendered item, or `itemHeight`. `selectionMode` none / single / multiple with ' +
          '`[(selection)]`; `itemActivated` (Enter, double click; `singleClickActivate`: a click, and hover selects). APG Grid: one tab stop, arrows (mirrored in ' +
          'RTL), Home / End, Ctrl+Home / End, Page Up / Down; `aria-rowcount` gives the full size. `loading` ' +
          'shows placeholder tiles (`loadingRows`, default 3) and makes the grid `aria-busy`. For a few ' +
          'items that need no virtual scrolling, `cpui-flow-box homogeneous` has the same look. Harnesses: ' +
          '`commonpoint-health-coreui/layout/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiGridView<Bed>>;

/** A thousand beds; only the rows in view exist. Arrow keys move; Ctrl+End goes to the last bed. */
export const VirtualScrolling: Story = {
  name: 'Virtual scrolling',
  render: () => ({
    props: { beds: BEDS },
    template: `
      <div class="background" style="padding: 16px">
        <cpui-grid-view class="card" [items]="beds" [minColumnWidth]="140" aria-label="Beds" style="block-size: 360px">
          ${ITEM}
        </cpui-grid-view>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const grid = canvasElement.querySelector('[role="grid"]')!;
    await waitFor(() => expect(grid.getAttribute('aria-rowcount')).not.toBe('0'));
    expect(canvasElement.querySelectorAll('.cpui-grid-view-child').length).toBeLessThan(200);
    canvasElement.querySelector<HTMLElement>('.cpui-grid-view-child[tabindex="0"]')!.focus();
    const viewport = canvasElement.querySelector<HTMLElement>('cdk-virtual-scroll-viewport')!;
    // Rows are measured: let the font settle first (OpenDyslexic loads late).
    await document.fonts.ready;
    const timeout = 3000;
    await userEvent.keyboard('{Control>}{End}{/Control}');
    await waitFor(() => expect(document.activeElement?.getAttribute('data-cpui-index')).toBe('999'), { timeout });
    expect(viewport.scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    await waitFor(() => expect(document.activeElement?.getAttribute('data-cpui-index')).toBe('0'), { timeout });
    await waitFor(() => expect(viewport.scrollTop).toBe(0), { timeout });
  },
};

/** Single selection follows focus; multiple selection with Ctrl / Shift clicks, Space and Ctrl+A. */
export const Selection: Story = {
  render: () => ({
    props: { beds: BEDS.slice(0, 60), one: [BEDS[3]], many: [BEDS[0], BEDS[1]] },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px; grid-template-columns: 1fr 1fr">
        <cpui-grid-view class="card" [items]="beds" selectionMode="single" [(selection)]="one" [columnSpacing]="6"
                       [rowSpacing]="6" aria-label="Pick a bed" style="block-size: 320px">
          ${ITEM}
        </cpui-grid-view>
        <cpui-grid-view class="card" [items]="beds" selectionMode="multiple" [(selection)]="many" [columnSpacing]="6"
                       [rowSpacing]="6" aria-label="Pick beds" style="block-size: 320px">
          ${ITEM}
        </cpui-grid-view>
      </div>`,
  }),
};

/** `loading` (decision 0066): placeholder tiles in the grid's columns while the items load; the grid is busy. */
export const Loading: Story = {
  render: () => ({
    props: { beds: BEDS.slice(0, 24) },
    template: `
      <div class="background" style="padding: 16px">
        <cpui-grid-view class="card" [items]="beds" [minColumnWidth]="140" [itemHeight]="96" [columnSpacing]="6"
                       [rowSpacing]="6" loading aria-label="Beds" style="block-size: 320px">
          ${ITEM}
        </cpui-grid-view>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[role="grid"]')!.getAttribute('aria-busy')).toBe('true');
    expect(canvasElement.querySelectorAll('.cpui-grid-view-placeholders .cpui-skeleton').length).toBeGreaterThan(0);
  },
};
