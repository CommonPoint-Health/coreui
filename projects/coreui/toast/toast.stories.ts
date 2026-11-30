// SPDX-License-Identifier: LGPL-3.0-or-later
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  afterNextRender,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiToast, CpuiToastOverlay, CpuiToastService, type ToastTitleContext, type ToastVariant } from './toast';

/** An overlay with one toast that stays (timeout 0), for screenshots. */
@Component({
  selector: 'cpui-toast-shown',
  imports: [CpuiToastOverlay, CpuiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-toast-overlay class="background" style="display: block; block-size: 160px; border: 1px dashed var(--border-color)">
      <p class="body" style="margin: 12px">Page content</p>
    </cpui-toast-overlay>
    <!-- A custom title (CpuiToast:custom-title): an icon and text with a bold name. -->
    <ng-template #signed>
      <cpui-icon name="object-select-symbolic" style="margin-inline-end: 6px" />
      <span>Signed by <strong>Dr. Ada Lovelace</strong></span>
    </ng-template>
  `,
})
class ToastShown {
  readonly title = input('Order signed');
  readonly buttonLabel = input<string | undefined>(undefined);
  /** Show the custom title template instead of the title. */
  readonly custom = input(false);
  readonly variant = input<ToastVariant>('default');
  private readonly overlay = viewChild.required(CpuiToastOverlay);
  private readonly signed = viewChild.required<TemplateRef<ToastTitleContext>>('signed');
  constructor() {
    afterNextRender(() =>
      this.overlay().add(
        new CpuiToast({
          title: this.title(),
          customTitle: this.custom() ? this.signed() : undefined,
          buttonLabel: this.buttonLabel(),
          variant: this.variant(),
          timeout: 0,
        }),
      ),
    );
  }
}

@Component({
  selector: 'cpui-toast-playground',
  imports: [CpuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; gap: 12px; flex-wrap: wrap">
      <button cpui-button (click)="toasts.add({ title: 'Order signed' })">Toast</button>
      <button cpui-button (click)="toasts.add({ title: 'Order deleted', buttonLabel: 'Undo' })">With button</button>
      <button cpui-button (click)="toasts.add({ title: 'Lab result critical', priority: 'high', variant: 'critical', buttonLabel: 'View' })">High priority</button>
      <button cpui-button (click)="toasts.add({ title: 'Order signed', variant: 'success' })">Success</button>
      <button cpui-button (click)="toasts.add({ title: 'Sepsis screen positive', variant: 'urgent' })">Urgent</button>
    </div>
  `,
})
class ToastPlayground {
  protected readonly toasts = inject(CpuiToastService);
}

const meta: Meta<CpuiToastOverlay> = {
  title: 'Overlays/Toast',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [ToastShown, ToastPlayground, CpuiToastOverlay] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/toast`. `CpuiToastService.add({ title, buttonLabel, timeout, priority, variant })` ' +
          'or `{ customTitle }`, an `ng-template` (context: the toast) shown instead of the title ' +
          '(CpuiToast:custom-title; its text is announced) and ' +
          'returns an `CpuiToast` (`dismiss()`, `dismissed`, `buttonClicked`). Toasts show in the latest ' +
          '`cpui-toast-overlay`, or at the bottom of the page. One at a time; others queue, high priority first. ' +
          'Timeout 5 s (0 = until dismissed), paused while hovered, focused or pressed. Escape dismisses. Each ' +
          'toast is announced to screen readers. `variant` (decision 0068): `success`, `warning`, `error`, ' +
          '`urgent` (orange) or `critical` (pink) fill the toast with the status colour and add an icon whose ' +
          'name is read first; error, urgent and critical are announced assertively. Harness: ' +
          '`commonpoint-health-coreui/toast/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiToastOverlay>;

export const Shown: Story = {
  render: () => ({ template: `<div style="padding: 16px"><cpui-toast-shown /></div>` }),
};

export const WithButton: Story = {
  render: () => ({ template: `<div style="padding: 16px"><cpui-toast-shown title="Order deleted" buttonLabel="Undo" /></div>` }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 8px; padding: 16px">
        <cpui-toast-shown variant="success" title="Order signed and sent to pharmacy" />
        <cpui-toast-shown variant="warning" title="Dose is above the usual range" buttonLabel="Review" />
        <cpui-toast-shown variant="error" title="Order could not be saved" buttonLabel="Retry" />
        <cpui-toast-shown variant="urgent" title="Lab result needs review within 1 hour" buttonLabel="View" />
        <cpui-toast-shown variant="critical" title="Critical result: potassium 6.8 mmol/L" buttonLabel="View" />
      </div>`,
  }),
};

export const CustomTitle: Story = {
  render: () => ({ template: `<div style="padding: 16px"><cpui-toast-shown [custom]="true" buttonLabel="Undo" /></div>` }),
};

export const LongTitle: Story = {
  render: () => ({
    template: `<div style="padding: 16px; max-inline-size: 360px"><cpui-toast-shown title="Results from outside facilities were imported and need review" buttonLabel="Review" /></div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `<cpui-toast-overlay class="background" style="display: block; block-size: 300px; padding: 24px"><cpui-toast-playground /></cpui-toast-overlay>`,
  }),
};
