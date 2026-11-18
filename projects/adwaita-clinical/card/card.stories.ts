// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwMenuButton, AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwCard } from './card';
import { AdwFrame } from './frame';
import { AdwSeparator } from './separator';

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: stretch';
const cardBody = 'display: grid; gap: 3px; padding: 12px; inline-size: 14em';

const meta: Meta<AdwCard> = {
  title: 'Containers/Card',
  component: AdwCard,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwCard, AdwFrame, AdwSeparator, AdwIcon, AdwMenuButton, AdwPopoverMenu, AdwMenuSection, AdwMenuItem] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/card`. A static card is the global `.card` class on any element. ' +
          '`button[adw-card]` / `a[adw-card]` is an activatable card (libadwaita `button.card`): the whole ' +
          'card is one control, so it holds no other interactive content. Inputs: `osd`, `disabled`, `type`, `[(active)]` (a toggle card, `aria-pressed`; libadwaita `button.card:checked`). A menu button with the `card` class is a card that opens a menu. ' +
          '`adw-frame` draws a border with an optional `label` (a named group; `labelAlign`); `.frame` is a ' +
          'plain border. `hr[adw-separator]` is a 1px line (`orientation`, `spacer`). ' +
          'Harnesses: `adwaita-clinical/card/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwCard>;

export const Cards: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <div class="card" style="${cardBody}">
            <span class="heading">Static card</span>
            <span class="dimmed">The .card class on a div</span>
          </div>
          <button adw-card>
            <div style="${cardBody}">
              <span class="heading">Lab results</span>
              <span class="dimmed">3 new since yesterday</span>
            </div>
          </button>
          <a adw-card href="#orders">
            <div style="${cardBody}">
              <span class="heading">Orders</span>
              <span class="dimmed">A link card</span>
            </div>
          </a>
          <button adw-card disabled>
            <div style="${cardBody}">
              <span class="heading">Imaging</span>
              <span class="dimmed">Disabled</span>
            </div>
          </button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <div class="card" style="${cardBody}"><span class="heading">Static on OSD</span></div>
          <button adw-card>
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
          <button adw-card [(active)]="a">
            <div style="${cardBody}"><span class="heading">Pinned</span><span class="dimmed">Pressed</span></div>
          </button>
          <button adw-card [(active)]="b">
            <div style="${cardBody}"><span class="heading">Not pinned</span><span class="dimmed">Not pressed</span></div>
          </button>
          <button adw-card [active]="true" disabled>
            <div style="${cardBody}"><span class="heading">Locked</span><span class="dimmed">Pressed, disabled</span></div>
          </button>
          <button adw-menu-button class="card" [menu]="m">
            <div style="${cardBody}"><span class="heading">Ward 4B</span><span class="dimmed">A menu button card</span></div>
          </button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <button adw-card [(active)]="c">
            <div style="${cardBody}"><span class="heading">Pressed on OSD</span></div>
          </button>
        </div>
        <adw-popover-menu #m aria-label="Wards">
          <adw-menu-section>
            <button adw-menu-item>Ward 4A</button>
            <button adw-menu-item>Ward 4B</button>
          </adw-menu-section>
        </adw-popover-menu>
      </div>`,
  }),
};

export const Frame: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <adw-frame label="Allergies" style="inline-size: 20em">
          <p class="body" style="margin: 12px">Penicillin, latex</p>
        </adw-frame>
        <adw-frame label="Centred label" labelAlign="center" style="inline-size: 20em">
          <p class="body" style="margin: 12px">labelAlign="center"</p>
        </adw-frame>
        <adw-frame style="inline-size: 20em">
          <p class="body" style="margin: 12px">No label</p>
        </adw-frame>
        <div class="frame" style="padding: 12px; inline-size: 20em"><span class="body">.frame class</span></div>
      </div>`,
  }),
};

export const Separator: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}; justify-items: stretch; max-inline-size: 24em">
        <span class="body">Above a horizontal separator</span>
        <hr adw-separator />
        <span class="body">Below it</span>
        <div style="display: flex; gap: 12px; align-items: center; min-block-size: 34px">
          <span class="body">Start</span>
          <hr adw-separator orientation="vertical" />
          <span class="body">Middle</span>
          <hr adw-separator orientation="vertical" spacer />
          <span class="body">After a spacer</span>
        </div>
      </div>`,
  }),
};
