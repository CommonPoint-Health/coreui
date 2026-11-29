// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButtonContent } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwToggle, AdwToggleGroup } from './toggle-group';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';

const icons = (label: string, extra = '') => `
  <adw-toggle-group aria-label="${label}" active="grid" ${extra}>
    <button adw-toggle name="grid" aria-label="Grid"><adw-icon name="view-grid-symbolic" /></button>
    <button adw-toggle name="list" aria-label="List"><adw-icon name="view-list-symbolic" /></button>
    <button adw-toggle name="search" aria-label="Search"><adw-icon name="system-search-symbolic" /></button>
  </adw-toggle-group>`;

const labels = (label: string, extra = '') => `
  <adw-toggle-group aria-label="${label}" active="week" ${extra}>
    <button adw-toggle name="day">Day</button>
    <button adw-toggle name="week">Week</button>
    <button adw-toggle name="month">Month</button>
    <button adw-toggle name="year">Year</button>
  </adw-toggle-group>`;

const meta: Meta<AdwToggleGroup> = {
  title: 'Controls/Toggle Group',
  component: AdwToggleGroup,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwToggleGroup, AdwToggle, AdwIcon, AdwButtonContent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/toggle-group`. `adw-toggle-group` (role `radiogroup`) holds ' +
          '`button[adw-toggle]` options (role `radio`), each with a `name`. The group value is the active ' +
          'toggle\'s name: `[(active)]` or Angular forms; invalid controls set `aria-invalid`. One tab stop; ' +
          'arrow keys move and activate (mirrored in RTL). Inputs: `orientation`, `homogeneous`, `flat`, `round`, ' +
          '`osd`, `disabled`; toggles also take `disabled`. Toggle content is text, `<adw-icon>` (add an ' +
          '`aria-label`) or `<adw-button-content>`. Label the group. Harnesses: ' +
          '`adwaita-clinical/toggle-group/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwToggleGroup>;

export const Content: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        ${icons('Icons')}
        ${labels('Labels')}
        <adw-toggle-group aria-label="Icons and labels" active="chart">
          <button adw-toggle name="chart"><adw-button-content iconName="view-grid-symbolic" label="Chart" /></button>
          <button adw-toggle name="notes"><adw-button-content iconName="view-list-symbolic" label="Notes" /></button>
        </adw-toggle-group>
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
        <adw-toggle-group aria-label="Nothing active">
          <button adw-toggle name="a">First</button>
          <button adw-toggle name="b">Second</button>
          <button adw-toggle name="c">Third</button>
        </adw-toggle-group>
        <adw-toggle-group aria-label="One disabled" active="a">
          <button adw-toggle name="a">Enabled</button>
          <button adw-toggle name="b" disabled>Disabled</button>
          <button adw-toggle name="c">Enabled</button>
        </adw-toggle-group>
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
        <adw-toggle-group aria-labelledby="range-label" [(active)]="range">
          <button adw-toggle name="day">Day</button>
          <button adw-toggle name="week">Week</button>
          <button adw-toggle name="month">Month</button>
        </adw-toggle-group>
        <span class="dimmed">Active: {{ range }}</span>
      </div>`,
  }),
};
