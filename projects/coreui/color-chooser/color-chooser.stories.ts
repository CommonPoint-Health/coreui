// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiColorButton } from './color-button';
import { CpuiColorChooser } from './color-chooser';

const meta: Meta<CpuiColorChooser> = {
  title: 'Controls/Color chooser',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiColorChooser, CpuiColorButton] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/color-chooser`. `cpui-color-chooser [(value)]` (hex): GTK\'s 45-colour palette ' +
          'and custom colours as radio groups, "+" to add a custom colour in the editor (saturation / value plane, ' +
          'hue and alpha sliders, hex entry). `useAlpha`, `[(customColors)]`, `[(editing)]`. ' +
          '`button[cpui-color-button]` shows the colour and opens the chooser in a dialog (Cancel / Select). ' +
          'Colours that are not opaque are drawn over a checkerboard. Every swatch has a "Customize" context menu ' +
          '(right click, Shift+F10, the Menu key; Enter or Space on the selected swatch does the same) that opens the ' +
          'editor on its colour: a custom colour is edited in place, a palette colour becomes a new custom colour. ' +
          'Swatches can be dragged (as `application/x-color` and hex `text/plain`) and dropped on a custom swatch, ' +
          'which takes the colour; Customize is the way to do that without dragging (decision 0040). ' +
          'Angular forms. Harness: `commonpoint-health-coreui/color-chooser/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiColorChooser>;

export const Palette: Story = {
  render: () => ({
    props: { custom: ['#2190a4', '#e5a50a80'] },
    template: `<div class="background" style="padding: 24px"><cpui-color-chooser value="#3584e4" [customColors]="custom" /></div>`,
  }),
};

export const Disabled: Story = {
  render: () => ({
    props: { custom: ['#2190a4'] },
    template: `<div class="background" style="padding: 24px"><cpui-color-chooser value="#3584e4" [customColors]="custom" disabled /></div>`,
  }),
};

export const Editor: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px"><cpui-color-chooser value="#c061cb" [editing]="true" /></div>`,
  }),
};

export const Buttons: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 12px; align-items: center; padding: 24px">
        <button cpui-color-button aria-label="Tag colour" value="#3584e4"></button>
        <button cpui-color-button aria-label="Light tag" value="#ffffff"></button>
        <button cpui-color-button aria-label="Flat" flat value="#e01b24"></button>
        <button cpui-color-button aria-label="Disabled" disabled value="#33d17a"></button>
      </div>`,
  }),
};

export const Translucent: Story = {
  render: () => ({
    props: { custom: ['#e5a50a80', '#3584e433', '#c061cbcc', '#2190a4'] },
    template: `
      <div class="background" style="display: grid; gap: 24px; padding: 24px">
        <cpui-color-chooser value="#e5a50a80" [customColors]="custom" />
        <cpui-color-chooser value="#3584e433" [editing]="true" />
        <div style="display: flex; gap: 12px">
          <button cpui-color-button aria-label="Translucent tag" value="#e01b2466"></button>
        </div>
      </div>`,
  }),
};

export const Customize: Story = {
  render: () => ({
    props: { custom: ['#2190a4'], value: '#9141ac' },
    template: `<div class="background" style="padding: 24px">
      <cpui-color-chooser [(value)]="value" [(customColors)]="custom" />
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    const purple = canvasElement.querySelector<HTMLElement>('[aria-label="Color: Purple"]')!;
    purple.focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    const item = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('.cpui-popover-menu .cpui-menu-item');
      expect(found?.textContent).toContain('Customize');
      return found!;
    });
    await userEvent.click(item);
    await waitFor(() => expect(canvasElement.querySelector('.editor')).not.toBeNull());
    await waitFor(() => expect(document.activeElement?.classList.contains('plane')).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvasElement.querySelectorAll('.custom-swatches > button').length).toBe(2));
  },
};

export const Drag: Story = {
  render: () => ({
    props: { custom: ['#2190a4', '#e5a50a', '#26a269'] },
    template: `<div class="background" style="padding: 24px">
      <cpui-color-chooser value="#3584e4" [(customColors)]="custom" />
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    const source = canvasElement.querySelector<HTMLElement>('[aria-label="Color: Red"]')!;
    const target = () => canvasElement.querySelectorAll<HTMLElement>('.custom-swatches > button')[1]!;
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer }));
    target().dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer }));
    target().dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer }));
    await waitFor(() => expect(target().hasAttribute('data-cpui-drop-active')).toBe(true));
    target().dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
    source.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer }));
    await waitFor(() => expect(target().getAttribute('aria-label')).toContain('Custom color 2'));
    await waitFor(() => expect(target().style.backgroundColor).toBe('rgb(224, 27, 36)'));
  },
};
