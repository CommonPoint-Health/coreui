// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwAvatar } from './avatar';

const NAMES = [
  'Ada Lovelace', 'Grace Hopper', 'Mary Seacole', 'Florence Nightingale', 'Elizabeth Blackwell', 'Virginia Apgar',
  'Rosalind Franklin', 'Dorothy Hodgkin', 'Tu Youyou', 'Gertrude Elion', 'Rita Levi-Montalcini', 'Barbara McClintock',
  'Chien-Shiung Wu', 'Zoë Ångström',
];

const meta: Meta<AdwAvatar> = {
  title: 'Controls/Avatar',
  component: AdwAvatar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwAvatar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/avatar`. `adw-avatar`: `src` image, else initials (`showInitials`), else ' +
          '`iconName` (default adw-avatar-default-symbolic). `text` picks one of the 14 libadwaita colours with ' +
          "libadwaita's own hash (`avatarColorIndex`), gives the initials and the name \"Avatar of …\" (`label` " +
          'overrides); without text the avatar is decorative and gray. `size` in px; under 25 px the text is ' +
          'white. Harness: `adwaita-clinical/avatar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwAvatar>;

export const Colours: Story = {
  render: () => ({
    props: { names: NAMES },
    template: `
      <div class="background" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 12px">
        @for (name of names; track name) { <adw-avatar [text]="name" showInitials [size]="48" /> }
      </div>`,
  }),
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 16px; align-items: center">
        <adw-avatar text="Ada Lovelace" showInitials [size]="16" />
        <adw-avatar text="Ada Lovelace" showInitials [size]="24" />
        <adw-avatar text="Ada Lovelace" showInitials [size]="32" />
        <adw-avatar text="Ada Lovelace" showInitials [size]="64" />
        <adw-avatar text="Ada Lovelace" showInitials [size]="128" />
      </div>`,
  }),
};

export const Fallbacks: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 16px; align-items: center">
        <adw-avatar text="Grace Hopper" [size]="64" />
        <adw-avatar text="Grace Hopper" iconName="staff-symbolic" [size]="64" />
        <adw-avatar [size]="64" />
        <adw-avatar text="Broken image" showInitials src="data:image/png;base64,broken" [size]="64" />
      </div>`,
  }),
};
