// SPDX-License-Identifier: LGPL-3.0-or-later
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiSpinButton } from './spin-button';

const grid = 'padding: 16px; display: grid; gap: 12px; grid-template-columns: max-content max-content; align-items: center';

function invalid(): FormControl<number | null> {
  const control = new FormControl<number | null>(null, Validators.required);
  control.markAsTouched();
  return control;
}

const meta: Meta<CpuiSpinButton> = {
  title: 'Controls/Spin Button',
  component: CpuiSpinButton,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiSpinButton, ReactiveFormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/spin-button`. `cpui-spin-button` (APG Spinbutton): value `number | null` ' +
          'via `[(value)]` or Angular forms; `min`, `max`, `step`, `page` (default 10 steps), `digits`, `wrap` ' +
          '(emits `wrapped`), `snapToTicks`, `orientation`, `disabled`. ↑/↓ step, Page Up/Down page, Ctrl+Home/End ' +
          'go to the limits; typed text applies on Enter or blur. Numbers follow the app `LOCALE_ID`. Label it ' +
          'with `<label for>` + `inputId`, `aria-label` or `aria-labelledby`. Invalid controls show the red ' +
          '`.error` style. `parse` / `format` replace the number text (GtkSpinButton input / output), e.g. times; ' +
          'the formatted text is the `aria-valuetext`. Harness: `commonpoint-health-coreui/spin-button/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiSpinButton>;

export const States: Story = {
  render: () => ({
    props: { invalid: invalid() },
    template: `
      <div class="background" style="${grid}">
        <label for="sb1">Quantity</label>
        <cpui-spin-button inputId="sb1" [min]="0" [max]="100" [value]="50" />
        <label for="sb2">Dose (mg)</label>
        <cpui-spin-button inputId="sb2" [min]="0" [max]="500" [step]="2.5" [digits]="1" [value]="12.5" />
        <label for="sb3">At maximum</label>
        <cpui-spin-button inputId="sb3" [min]="0" [max]="10" [value]="10" />
        <label for="sb4">Required</label>
        <cpui-spin-button inputId="sb4" [min]="0" [max]="10" [formControl]="invalid" />
        <label for="sb5">Disabled</label>
        <cpui-spin-button inputId="sb5" [min]="0" [max]="10" [value]="4" disabled />
        <label for="sb6">Read-only</label>
        <cpui-spin-button inputId="sb6" [min]="0" [max]="10" [value]="4" readonly />
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 8px; align-items: center">
        <cpui-spin-button orientation="vertical" aria-label="Hours" [min]="0" [max]="23" wrap [value]="9" />
        <span class="title-2" aria-hidden="true">:</span>
        <cpui-spin-button orientation="vertical" aria-label="Minutes" [min]="0" [max]="59" wrap [value]="30" />
      </div>`,
  }),
};

export const Interactive: Story = {
  render: () => ({
    props: { value: 5 },
    template: `
      <div class="background" style="${grid}">
        <label for="sbi">Repeat every (days)</label>
        <cpui-spin-button inputId="sbi" [min]="1" [max]="365" [(value)]="value" />
        <span>Value</span><span class="dimmed">{{ value }}</span>
      </div>`,
  }),
};

/** Minutes since midnight shown as "HH:MM". */
function parseTime(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(t);
  if (!m) return NaN;
  const h = Number(m[1]), min = Number(m[2] ?? 0);
  return h < 24 && min < 60 ? h * 60 + min : NaN;
}
function formatTime(v: number): string {
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
}
/** Minutes shown as a duration, "1 h 30 min"; also accepts plain minutes. */
function parseDuration(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  const m = /^(?:(\d+)\s*h)?\s*(?:(\d+)\s*min)?$/.exec(t);
  if (m && (m[1] || m[2])) return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
  return undefined; // plain numbers: the default parsing
}
function formatDuration(v: number): string {
  const h = Math.floor(v / 60), min = v % 60;
  return h ? (min ? `${h} h ${min} min` : `${h} h`) : `${min} min`;
}

/** `parse` / `format` (GtkSpinButton input / output): a time of day and a duration, both in minutes. */
export const CustomText: Story = {
  render: () => ({
    props: { parseTime, formatTime, parseDuration, formatDuration, time: 510, duration: 90 },
    template: `
      <div class="background" style="${grid}">
        <label for="sbt">Start time</label>
        <cpui-spin-button inputId="sbt" [min]="0" [max]="1425" [step]="15" wrap
                         [parse]="parseTime" [format]="formatTime" [(value)]="time" />
        <label for="sbd">Infusion duration</label>
        <cpui-spin-button inputId="sbd" [min]="5" [max]="720" [step]="5"
                         [parse]="parseDuration" [format]="formatDuration" [(value)]="duration" />
        <span>Values (minutes)</span><span class="dimmed">{{ time }}, {{ duration }}</span>
      </div>`,
  }),
};
