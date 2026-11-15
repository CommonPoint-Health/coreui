// SPDX-License-Identifier: LGPL-3.0-or-later
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwSpinButton } from './spin-button';

const grid = 'padding: 16px; display: grid; gap: 12px; grid-template-columns: max-content max-content; align-items: center';

function invalid(): FormControl<number | null> {
  const control = new FormControl<number | null>(null, Validators.required);
  control.markAsTouched();
  return control;
}

const meta: Meta<AdwSpinButton> = {
  title: 'Controls/Spin Button',
  component: AdwSpinButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwSpinButton, ReactiveFormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/spin-button`. `adw-spin-button` (APG Spinbutton): value `number | null` ' +
          'via `[(value)]` or Angular forms; `min`, `max`, `step`, `page` (default 10 steps), `digits`, `wrap` ' +
          '(emits `wrapped`), `snapToTicks`, `vertical`, `disabled`. ↑/↓ step, Page Up/Down page, Ctrl+Home/End ' +
          'go to the limits; typed text applies on Enter or blur. Numbers follow the app `LOCALE_ID`. Label it ' +
          'with `<label for>` + `inputId`, `aria-label` or `aria-labelledby`. Invalid controls show the red ' +
          '`.error` style. Harness: `adwaita-clinical/spin-button/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwSpinButton>;

export const States: Story = {
  render: () => ({
    props: { invalid: invalid() },
    template: `
      <div class="background" style="${grid}">
        <label for="sb1">Quantity</label>
        <adw-spin-button inputId="sb1" [min]="0" [max]="100" [value]="50" />
        <label for="sb2">Dose (mg)</label>
        <adw-spin-button inputId="sb2" [min]="0" [max]="500" [step]="2.5" [digits]="1" [value]="12.5" />
        <label for="sb3">At maximum</label>
        <adw-spin-button inputId="sb3" [min]="0" [max]="10" [value]="10" />
        <label for="sb4">Required</label>
        <adw-spin-button inputId="sb4" [min]="0" [max]="10" [formControl]="invalid" />
        <label for="sb5">Disabled</label>
        <adw-spin-button inputId="sb5" [min]="0" [max]="10" [value]="4" disabled />
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 8px; align-items: center">
        <adw-spin-button vertical aria-label="Hours" [min]="0" [max]="23" wrap [value]="9" />
        <span class="title-2" aria-hidden="true">:</span>
        <adw-spin-button vertical aria-label="Minutes" [min]="0" [max]="59" wrap [value]="30" />
      </div>`,
  }),
};

export const Interactive: Story = {
  render: () => ({
    props: { value: 5 },
    template: `
      <div class="background" style="${grid}">
        <label for="sbi">Repeat every (days)</label>
        <adw-spin-button inputId="sbi" [min]="1" [max]="365" [(value)]="value" />
        <span>Value</span><span class="dimmed">{{ value }}</span>
      </div>`,
  }),
};
