// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiMenuButton, CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiCard } from './card';
import { CpuiFrame } from './frame';
import { CpuiSeparator } from './separator';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: stretch';
const cardBody = 'display: grid; gap: 3px; padding: 12px; inline-size: 14em';

const meta: Meta<CpuiCard> = {
  title: 'Containers/Card',
  component: CpuiCard,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiCard, CpuiFrame, CpuiSeparator, CpuiIcon, CpuiMenuButton, CpuiPopoverMenu, CpuiMenuSection, CpuiMenuItem] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/card`. A static card is the global `.card` class on any element. ' +
          '`button[cpui-card]` / `a[cpui-card]` is an activatable card (libadwaita `button.card`): the whole ' +
          'card is one control, so it holds no other interactive content. Inputs: `osd`, `disabled`, `type`, `[(active)]` (a toggle card, `aria-pressed`; libadwaita `button.card:checked`). A menu button with the `card` class is a card that opens a menu. ' +
          '`cpui-frame` draws a border with an optional `label` (a named group; `labelAlign`); `.frame` is a ' +
          'plain border. `hr[cpui-separator]` is a 1px line (`orientation`, `spacer`). ' +
          'Harnesses: `commonpoint-health-coreui/card/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiCard>;

export const Cards: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <div class="card" style="${cardBody}">
            <span class="heading">Static card</span>
            <span class="dimmed">The .card class on a div</span>
          </div>
          <button cpui-card>
            <div style="${cardBody}">
              <span class="heading">Lab results</span>
              <span class="dimmed">3 new since yesterday</span>
            </div>
          </button>
          <a cpui-card href="#orders">
            <div style="${cardBody}">
              <span class="heading">Orders</span>
              <span class="dimmed">A link card</span>
            </div>
          </a>
          <button cpui-card disabled>
            <div style="${cardBody}">
              <span class="heading">Imaging</span>
              <span class="dimmed">Disabled</span>
            </div>
          </button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <div class="card" style="${cardBody}"><span class="heading">Static on OSD</span></div>
          <button cpui-card>
            <div style="${cardBody}"><span class="heading">Activatable on OSD</span></div>
          </button>
        </div>
      </div>`,
  }),
};

/** Toggle cards (`[(active)]`) pressed and not, on the window and on OSD, and a menu button card. */
export const ToggleCards: Story = {
  render: () => ({
    props: { a: true, b: false, c: true },
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button cpui-card [(active)]="a">
            <div style="${cardBody}"><span class="heading">Pinned</span><span class="dimmed">Pressed</span></div>
          </button>
          <button cpui-card [(active)]="b">
            <div style="${cardBody}"><span class="heading">Not pinned</span><span class="dimmed">Not pressed</span></div>
          </button>
          <button cpui-card [active]="true" disabled>
            <div style="${cardBody}"><span class="heading">Locked</span><span class="dimmed">Pressed, disabled</span></div>
          </button>
          <button cpui-menu-button class="card" [menu]="m">
            <div style="${cardBody}"><span class="heading">Ward 4B</span><span class="dimmed">A menu button card</span></div>
          </button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <button cpui-card [(active)]="c">
            <div style="${cardBody}"><span class="heading">Pressed on OSD</span></div>
          </button>
        </div>
        <cpui-popover-menu #m aria-label="Wards">
          <cpui-menu-section>
            <button cpui-menu-item>Ward 4A</button>
            <button cpui-menu-item>Ward 4B</button>
          </cpui-menu-section>
        </cpui-popover-menu>
      </div>`,
  }),
};

export const Frame: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <cpui-frame label="Allergies" style="inline-size: 20em">
          <p class="body" style="margin: 12px">Penicillin, latex</p>
        </cpui-frame>
        <cpui-frame label="Centred label" labelAlign="center" style="inline-size: 20em">
          <p class="body" style="margin: 12px">labelAlign="center"</p>
        </cpui-frame>
        <cpui-frame style="inline-size: 20em">
          <p class="body" style="margin: 12px">No label</p>
        </cpui-frame>
        <div class="frame" style="padding: 12px; inline-size: 20em"><span class="body">.frame class</span></div>
      </div>`,
  }),
};

export const Separator: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}; justify-items: stretch; max-inline-size: 24em">
        <span class="body">Above a horizontal separator</span>
        <hr cpui-separator />
        <span class="body">Below it</span>
        <div style="display: flex; gap: 12px; align-items: center; min-block-size: 34px">
          <span class="body">Start</span>
          <hr cpui-separator orientation="vertical" />
          <span class="body">Middle</span>
          <hr cpui-separator orientation="vertical" spacer />
          <span class="body">After a spacer</span>
        </div>
      </div>`,
  }),
};
