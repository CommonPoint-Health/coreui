// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButtonContent } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiToggle, CpuiToggleGroup } from './toggle-group';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';

const icons = (label: string, extra = '') => `
  <cpui-toggle-group aria-label="${label}" active="grid" ${extra}>
    <button cpui-toggle name="grid" aria-label="Grid"><cpui-icon name="view-grid-symbolic" /></button>
    <button cpui-toggle name="list" aria-label="List"><cpui-icon name="view-list-symbolic" /></button>
    <button cpui-toggle name="search" aria-label="Search"><cpui-icon name="system-search-symbolic" /></button>
  </cpui-toggle-group>`;

const labels = (label: string, extra = '') => `
  <cpui-toggle-group aria-label="${label}" active="week" ${extra}>
    <button cpui-toggle name="day">Day</button>
    <button cpui-toggle name="week">Week</button>
    <button cpui-toggle name="month">Month</button>
    <button cpui-toggle name="year">Year</button>
  </cpui-toggle-group>`;

const meta: Meta<CpuiToggleGroup> = {
  title: 'Controls/Toggle Group',
  component: CpuiToggleGroup,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiToggleGroup, CpuiToggle, CpuiIcon, CpuiButtonContent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/toggle-group`. `cpui-toggle-group` (role `radiogroup`) holds ' +
          '`button[cpui-toggle]` options (role `radio`), each with a `name`. The group value is the active ' +
          'toggle\'s name: `[(active)]` or Angular forms; invalid controls set `aria-invalid`. One tab stop; ' +
          'arrow keys move and activate (mirrored in RTL). Inputs: `orientation`, `homogeneous`, `flat`, `round`, ' +
          '`osd`, `disabled`; toggles also take `disabled`. Toggle content is text, `<cpui-icon>` (add an ' +
          '`aria-label`) or `<cpui-button-content>`. Label the group. Harnesses: ' +
          '`commonpoint-health-coreui/toggle-group/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiToggleGroup>;

export const Content: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        ${icons('Icons')}
        ${labels('Labels')}
        <cpui-toggle-group aria-label="Icons and labels" active="chart">
          <button cpui-toggle name="chart"><cpui-button-content iconName="view-grid-symbolic" label="Chart" /></button>
          <button cpui-toggle name="notes"><cpui-button-content iconName="view-list-symbolic" label="Notes" /></button>
        </cpui-toggle-group>
        <div style="inline-size: 24rem; display: grid">${labels('Homogeneous', 'homogeneous')}</div>
      </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        ${labels('Round', 'round')}
        ${labels('Flat', 'flat')}
        ${icons('Flat icons', 'flat')}
        ${icons('Vertical', 'orientation="vertical"')}
        <div class="osd" style="padding: 12px; border-radius: 12px; display: grid; gap: 12px; justify-items: start">
          ${labels('On OSD')}
          ${icons('Flat on OSD', 'flat')}
        </div>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <cpui-toggle-group aria-label="Nothing active">
          <button cpui-toggle name="a">First</button>
          <button cpui-toggle name="b">Second</button>
          <button cpui-toggle name="c">Third</button>
        </cpui-toggle-group>
        <cpui-toggle-group aria-label="One disabled" active="a">
          <button cpui-toggle name="a">Enabled</button>
          <button cpui-toggle name="b" disabled>Disabled</button>
          <button cpui-toggle name="c">Enabled</button>
        </cpui-toggle-group>
        ${labels('Disabled group', 'disabled')}
        ${labels('Disabled flat group', 'flat disabled')}
      </div>`,
  }),
};

export const Interactive: Story = {
  render: () => ({
    props: { range: 'week' },
    template: `
      <div class="background" style="${grid}">
        <span id="range-label" class="heading">Range</span>
        <cpui-toggle-group aria-labelledby="range-label" [(active)]="range">
          <button cpui-toggle name="day">Day</button>
          <button cpui-toggle name="week">Week</button>
          <button cpui-toggle name="month">Month</button>
        </cpui-toggle-group>
        <span class="dimmed">Active: {{ range }}</span>
      </div>`,
  }),
};
