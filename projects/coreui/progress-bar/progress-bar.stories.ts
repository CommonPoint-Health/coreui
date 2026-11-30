// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { Component, OnDestroy, signal, viewChild } from '@angular/core';
import { CpuiButton, CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CpuiProgressBar } from './progress-bar';

const grid = 'padding: 16px; display: grid; gap: 16px; grid-template-columns: max-content minmax(0, 18rem); align-items: center';

const meta: Meta<CpuiProgressBar> = {
  title: 'Controls/Progress Bar',
  component: CpuiProgressBar,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiProgressBar] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/progress-bar`. `cpui-progress-bar` (role `progressbar`): `fraction` (0–1), ' +
          '`indeterminate` (GTK activity mode; still under reduced motion; sets `aria-busy`), `pulse()` with ' +
          '`pulseStep` (stepped activity mode: one step per call, bouncing at the ends; left when `fraction` ' +
          'changes), `showText` with the ' +
          'percentage or `text`, `inverted`, `orientation`, `osd` (thin, no trough). Label it. ' +
          'Harness: `commonpoint-health-coreui/progress-bar/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiProgressBar>;

export const Horizontal: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <span id="pb0">Not started</span><cpui-progress-bar aria-labelledby="pb0" [fraction]="0" />
        <span id="pb1">42 %</span><cpui-progress-bar aria-labelledby="pb1" [fraction]="0.42" />
        <span id="pb2">Done</span><cpui-progress-bar aria-labelledby="pb2" [fraction]="1" />
        <span id="pb3">With text</span><cpui-progress-bar aria-labelledby="pb3" [fraction]="0.42" showText />
        <span id="pb4">Custom text</span><cpui-progress-bar aria-labelledby="pb4" [fraction]="0.43" showText text="3 of 7 files" />
        <span id="pb5">Inverted</span><cpui-progress-bar aria-labelledby="pb5" [fraction]="0.42" inverted />
        <span id="pb6">Indeterminate</span><cpui-progress-bar aria-labelledby="pb6" indeterminate />
        <span id="pb7">OSD</span><cpui-progress-bar aria-labelledby="pb7" osd [fraction]="0.6" />
      </div>`,
  }),
};

export const Vertical: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: flex; gap: 24px">
        <cpui-progress-bar orientation="vertical" aria-label="Fill" [fraction]="0.6" />
        <cpui-progress-bar orientation="vertical" inverted aria-label="Fill from the bottom" [fraction]="0.6" />
        <cpui-progress-bar orientation="vertical" showText aria-label="With text" [fraction]="0.25" />
        <cpui-progress-bar orientation="vertical" indeterminate aria-label="Working" />
      </div>`,
  }),
};

@Component({
  selector: 'cpui-pulse-demo',
  imports: [CpuiProgressBar, CpuiButton, CpuiToggleButton],
  template: `
    <div class="background" style="padding: 16px; display: grid; gap: 12px; max-inline-size: 28rem">
      <span id="pulse-label">Syncing chart… <span class="dimmed">{{ count() }} pulses</span></span>
      <cpui-progress-bar #bar aria-labelledby="pulse-label" [pulseStep]="step()" />
      <div style="display: flex; gap: 6px; flex-wrap: wrap">
        <button cpui-button (click)="pulseOnce()">pulse()</button>
        <button cpui-toggle-button [active]="running()" (activeChange)="toggle()">Pulse every 400 ms</button>
      </div>
      <span style="display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px">
        <span>pulse()</span><cpui-progress-bar aria-label="Stepped example" [pulseStep]="0.2" #stepped />
        <span>indeterminate</span><cpui-progress-bar aria-label="Indeterminate example" indeterminate />
        <span>determinate 64 %</span><cpui-progress-bar aria-label="Determinate example" [fraction]="0.64" />
      </span>
    </div>
  `,
})
class PulseDemo implements OnDestroy {
  private readonly bar = viewChild.required<CpuiProgressBar>('bar');
  private readonly stepped = viewChild.required<CpuiProgressBar>('stepped');
  protected readonly count = signal(0);
  protected readonly step = signal(0.1);
  protected readonly running = signal(false);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    queueMicrotask(() => {
      for (let i = 0; i < 3; i++) this.stepped().pulse();
    });
  }

  protected pulseOnce(): void {
    this.bar().pulse();
    this.count.update((n) => n + 1);
  }

  protected toggle(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
      this.running.set(false);
      return;
    }
    this.running.set(true);
    this.timer = setInterval(() => this.pulseOnce(), 400);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}

export const Pulse: Story = {
  decorators: [moduleMetadata({ imports: [PulseDemo] })],
  render: () => ({ template: `<cpui-pulse-demo />` }),
};

/** `variant` (decision 0068) colours the fill with a status colour. */
export const Status: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        @for (v of ['success', 'warning', 'error', 'urgent', 'critical']; track v) {
          <span [id]="'ps-' + v">{{ v }}</span>
          <cpui-progress-bar [attr.aria-labelledby]="'ps-' + v" [fraction]="0.6" [variant]="$any(v)" />
        }
      </div>`,
  }),
};
