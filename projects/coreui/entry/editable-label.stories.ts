// SPDX-License-Identifier: LGPL-3.0-or-later
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CpuiEditableLabel } from './editable-label';

const meta: Meta<CpuiEditableLabel> = {
  title: 'Controls/Editable Label',
  component: CpuiEditableLabel,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiEditableLabel, ReactiveFormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/entry`. `<cpui-editable-label label="Room" [(text)]="room">` shows text ' +
          'that turns into a text field (GtkEditableLabel): click it or press Enter / Space to edit, Enter keeps ' +
          'the text, Escape restores it, leaving the field keeps it. `[(editing)]`, `startEditing()`, ' +
          '`stopEditing(commit)`, `(changed)`; `disabled`; `readonly` (a focusable read-only text box named by `label`); a form control (value = text, written when editing ends, ' +
          '`aria-invalid` from the control). Not editing, it is a button named "label: text"; editing, the field ' +
          'is named by `label`. Harness: `CpuiEditableLabelHarness` from `commonpoint-health-coreui/entry/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiEditableLabel>;

const frame = (inner: string) =>
  `<div class="background" style="display: grid; grid-template-columns: max-content minmax(0, 16em); gap: 12px 24px; align-items: center; padding: 24px">${inner}</div>`;

export const States: Story = {
  render: () => ({
    props: { invalidControl: (() => {
      const c = new FormControl('Too long a name', { nonNullable: true, validators: Validators.maxLength(8) });
      c.markAsTouched();
      return c;
    })() },
    template: frame(`
      <span>Label</span><cpui-editable-label label="Room" text="4B" />
      <span>Editing</span><cpui-editable-label label="Bed" text="Window side" [editing]="true" />
      <span>Empty</span><cpui-editable-label label="Alias" />
      <span>Disabled</span><cpui-editable-label label="Ward" text="Cardiology" disabled />
      <span>Invalid</span><cpui-editable-label label="Short name" [formControl]="invalidControl" />
      <span>Long</span><cpui-editable-label label="Note" text="Patient prefers to be addressed by their middle name during rounds" />
    `),
  }),
};

export const Readonly: Story = {
  render: () => ({
    template: frame(`
      <span>Read-only</span><cpui-editable-label label="Room" text="4B" readonly />
      <span>Long</span><cpui-editable-label label="Note" readonly text="Patient prefers to be addressed by their middle name during rounds" />
    `),
  }),
};

export const Editing: Story = {
  tags: ['no-visual'],
  render: () => ({ template: frame(`<span>Room</span><cpui-editable-label label="Room" text="4B" />`) }),
  play: async ({ canvasElement }) => {
    const label = canvasElement.querySelector<HTMLElement>('.cpui-editable-label')!;
    label.focus();
    await userEvent.keyboard('{Enter}');
    const field = await waitFor(() => {
      const f = label.querySelector('input');
      expect(f).not.toBeNull();
      return f!;
    });
    await waitFor(() => expect(document.activeElement).toBe(field));
    await userEvent.keyboard('5C{Enter}');
    await waitFor(() => expect(label.textContent?.trim()).toBe('5C'));
    await waitFor(() => expect(document.activeElement).toBe(label));
    await userEvent.keyboard('{Enter}x{Escape}');
    await waitFor(() => expect(label.textContent?.trim()).toBe('5C'));
  },
};
