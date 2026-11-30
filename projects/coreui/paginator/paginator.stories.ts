// SPDX-License-Identifier: LGPL-3.0-or-later
import { signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiPaginator } from './paginator';

const card = 'padding: 16px';

const meta: Meta<CpuiPaginator> = {
  title: 'Navigation/Paginator',
  component: CpuiPaginator,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiPaginator] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/paginator`. `cpui-paginator`: `[(page)]` (from 1), `[(pageSize)]`, ' +
          '`length`, `pageSizeOptions`, `compact` (previous, "Page n of m", next). Page buttons in a `nav` ' +
          '("Pages") with `aria-current="page"`; page changes are announced; changing the page size keeps the ' +
          'first row in view. `pageItems()` is exported for custom layouts. Harness: ' +
          '`commonpoint-health-coreui/paginator/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiPaginator>;

export const Full: Story = {
  render: () => ({
    props: { page: signal(2), size: signal(25) },
    template: `
      <div class="background" style="padding: 16px 16px 240px">
        <div class="card" style="${card}"><cpui-paginator [length]="312" [(page)]="page" [(pageSize)]="size" /></div>
      </div>`,
  }),
};

export const Compact: Story = {
  render: () => ({
    props: { page: signal(4) },
    template: `
      <div class="background" style="padding: 16px">
        <div class="card" style="${card}; max-inline-size: 22rem"><cpui-paginator compact [length]="312" [(page)]="page" /></div>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 16px">
        <div class="card" style="${card}"><cpui-paginator aria-label="Results, first page" [length]="312" [page]="1" /></div>
        <div class="card" style="${card}"><cpui-paginator aria-label="Results, last page" [length]="62" [page]="3" /></div>
      </div>`,
  }),
};
