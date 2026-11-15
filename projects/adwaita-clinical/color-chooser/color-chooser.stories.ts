// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwColorButton } from './color-button';
import { AdwColorChooser } from './color-chooser';

const meta: Meta<AdwColorChooser> = {
  title: 'Controls/Color chooser',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwColorChooser, AdwColorButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/color-chooser`. `adw-color-chooser [(value)]` (hex): GTK\'s 45-colour palette ' +
          'and custom colours as radio groups, "+" to add a custom colour in the editor (saturation / value plane, ' +
          'hue and alpha sliders, hex entry). `useAlpha`, `[(customColors)]`, `[(editing)]`. ' +
          '`button[adw-color-button]` shows the colour and opens the chooser in a dialog (Cancel / Select). ' +
          'Angular forms. Harness: `adwaita-clinical/color-chooser/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwColorChooser>;

export const Palette: Story = {
  render: () => ({
    props: { custom: ['#2190a4', '#e5a50a80'] },
    template: `<div class="background" style="padding: 24px"><adw-color-chooser value="#3584e4" [customColors]="custom" /></div>`,
  }),
};

export const Editor: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px"><adw-color-chooser value="#c061cb" [editing]="true" /></div>`,
  }),
};

export const Buttons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 12px; align-items: center; padding: 24px">
        <button adw-color-button aria-label="Tag colour" value="#3584e4"></button>
        <button adw-color-button aria-label="Light tag" value="#ffffff"></button>
        <button adw-color-button aria-label="Flat" flat value="#e01b24"></button>
        <button adw-color-button aria-label="Disabled" disabled value="#33d17a"></button>
      </div>`,
  }),
};
