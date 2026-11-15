// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, inject, input, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwToast, AdwToastOverlay, AdwToastService } from './toast';

/** An overlay with one toast that stays (timeout 0), for screenshots. */
@Component({
  selector: 'adw-toast-shown',
  imports: [AdwToastOverlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-toast-overlay class="background" style="display: block; block-size: 160px; border: 1px dashed var(--border-color)">
      <p class="body" style="margin: 12px">Page content</p>
    </adw-toast-overlay>
  `,
})
class ToastShown {
  readonly title = input('Order signed');
  readonly buttonLabel = input<string | undefined>(undefined);
  private readonly overlay = viewChild.required(AdwToastOverlay);
  constructor() {
    afterNextRender(() =>
      this.overlay().add(new AdwToast({ title: this.title(), buttonLabel: this.buttonLabel(), timeout: 0 })),
    );
  }
}

@Component({
  selector: 'adw-toast-playground',
  imports: [AdwButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; gap: 12px; flex-wrap: wrap">
      <button adw-button (click)="toasts.add({ title: 'Order signed' })">Toast</button>
      <button adw-button (click)="toasts.add({ title: 'Order deleted', buttonLabel: 'Undo' })">With button</button>
      <button adw-button (click)="toasts.add({ title: 'Lab result critical', priority: 'high' })">High priority</button>
    </div>
  `,
})
class ToastPlayground {
  protected readonly toasts = inject(AdwToastService);
}

const meta: Meta<AdwToastOverlay> = {
  title: 'Overlays/Toast',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [ToastShown, ToastPlayground, AdwToastOverlay] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/toast`. `AdwToastService.add({ title, buttonLabel, timeout, priority })` ' +
          'returns an `AdwToast` (`dismiss()`, `dismissed`, `buttonClicked`). Toasts show in the latest ' +
          '`adw-toast-overlay`, or at the bottom of the page. One at a time; others queue, high priority first. ' +
          'Timeout 5 s (0 = until dismissed), paused while hovered, focused or pressed. Escape dismisses. Each ' +
          'toast is announced to screen readers. Harness: `adwaita-clinical/toast/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwToastOverlay>;

export const Shown: Story = {
  render: () => ({ template: `<div style="padding: 16px"><adw-toast-shown /></div>` }),
};

export const WithButton: Story = {
  render: () => ({ template: `<div style="padding: 16px"><adw-toast-shown title="Order deleted" buttonLabel="Undo" /></div>` }),
};

export const LongTitle: Story = {
  render: () => ({
    template: `<div style="padding: 16px; max-inline-size: 360px"><adw-toast-shown title="Results from outside facilities were imported and need review" buttonLabel="Review" /></div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `<adw-toast-overlay class="background" style="display: block; block-size: 300px; padding: 24px"><adw-toast-playground /></adw-toast-overlay>`,
  }),
};
