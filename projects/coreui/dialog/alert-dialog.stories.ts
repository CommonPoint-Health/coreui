// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, type OnInit, computed, input, signal } from '@angular/core';
import { expect, waitFor } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiAlertDialog, CpuiAlertExtraChild, type AlertResponse } from './alert-dialog';

const DISCARD: AlertResponse[] = [
  { id: 'cancel', label: 'Cancel' },
  { id: 'discard', label: 'Discard', appearance: 'destructive' },
];
const WIDE: AlertResponse[] = [
  { id: 'cancel', label: 'Cancel' },
  { id: 'later', label: 'Sign later' },
  { id: 'sign', label: 'Sign and send', appearance: 'suggested' },
];
const LONG: AlertResponse[] = [
  { id: 'cancel', label: 'Cancel' },
  { id: 'later', label: 'Remind me tomorrow' },
  { id: 'sign', label: 'Sign and send now', appearance: 'suggested' },
];

@Component({
  selector: 'cpui-alert-demo',
  imports: [CpuiAlertDialog, CpuiAlertExtraChild, CpuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button cpui-button (click)="open.set(true)">Ask</button>
    <cpui-alert-dialog [heading]="heading()" [body]="body()" [responses]="responses()" defaultResponse="cancel"
                      closeResponse="cancel" [preferWideLayout]="wide()" [(open)]="open" (response)="last.set($event)">
      @if (extra()) {
        <ng-template cpuiAlertExtraChild>
          <label style="display: flex; gap: 8px; justify-content: center"><input type="checkbox" /> Don't ask again</label>
        </ng-template>
      }
    </cpui-alert-dialog>
    <p class="dimmed">Last response: {{ last() }}</p>
  `,
})
class AlertDemo implements OnInit {
  readonly heading = input('Discard changes?');
  readonly body = input('The unsaved changes to this order will be lost.');
  readonly responses = input<AlertResponse[]>(DISCARD);
  readonly wide = input(false);
  readonly extra = input(false);
  readonly startOpen = input(true);
  protected readonly open = signal(false);
  protected readonly last = signal('');
  ngOnInit(): void {
    this.open.set(this.startOpen());
  }
}

/** Responses that change while the alert is open (adw_alert_dialog_set_response_enabled / _label). */
@Component({
  selector: 'cpui-alert-live-demo',
  imports: [CpuiAlertDialog, CpuiAlertExtraChild],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cpui-alert-dialog heading="Sign the medication order?" body="Check the dose before you sign." [responses]="responses()"
                      defaultResponse="cancel" closeResponse="cancel" [(open)]="open">
      <ng-template cpuiAlertExtraChild>
        <label style="display: flex; gap: 8px; justify-content: center">
          <input type="checkbox" class="reviewed" [checked]="reviewed()" (change)="reviewed.set(!reviewed())" />
          I have checked the dose
        </label>
      </ng-template>
    </cpui-alert-dialog>
  `,
})
class AlertLiveDemo {
  protected readonly open = signal(true);
  protected readonly reviewed = signal(false);
  protected readonly responses = computed<AlertResponse[]>(() => [
    { id: 'cancel', label: 'Cancel' },
    { id: 'sign', label: this.reviewed() ? 'Sign Order' : 'Check the Dose First', appearance: 'suggested', enabled: this.reviewed() },
  ]);
}

const meta: Meta<CpuiAlertDialog> = {
  title: 'Overlays/Alert dialog',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AlertDemo, AlertLiveDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/dialog`. `CpuiAlertDialogService.choose({ heading, body, responses, ' +
          'defaultResponse, closeResponse, preferWideLayout, extraChild })` resolves with the chosen response id ' +
          '(`open()` returns the dialog ref). Or `<cpui-alert-dialog [(open)] (response)>` with an optional ' +
          '`ng-template cpuiAlertExtraChild`. Responses: `{ id, label, appearance: default | suggested | destructive, ' +
          'enabled }`, side by side, stacked (first at the bottom) when they do not fit. Role alertdialog, named by ' +
          'the heading, described by the body; the default response has focus; Escape gives the close response. ' +
          'Responses change while open: the `responses` input, or `CpuiAlertDialogRef.setResponseEnabled()` / ' +
          '`setResponseLabel()` / `setResponseAppearance()` on the ref `open()` returns.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiAlertDialog>;

export const Default: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh; padding: 12px"><cpui-alert-demo /></div>` }),
};

export const StackedResponses: Story = {
  render: () => ({
    props: { responses: LONG },
    template: `<div class="background" style="block-size: 100vh; padding: 12px">
      <cpui-alert-demo heading="Sign the discharge summary?" body="Once signed it is sent to the GP and cannot be edited." [responses]="responses" />
    </div>`,
  }),
};

export const WideWithExtraChild: Story = {
  render: () => ({
    props: { responses: WIDE },
    template: `<div class="background" style="block-size: 100vh; padding: 12px">
      <cpui-alert-demo heading="Sign the discharge summary?" body="Once signed it is sent to the GP." [responses]="responses" [wide]="true" [extra]="true" />
    </div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><cpui-alert-demo [startOpen]="false" /></div>` }),
};

/** A response enabled and relabelled while the alert is open (the `responses` input follows a signal). */
export const ResponsesChangeWhileOpen: Story = {
  name: 'Responses change while open',
  render: () => ({ template: `<div class="background" style="block-size: 100vh; padding: 12px"><cpui-alert-live-demo /></div>` }),
  play: async () => {
    const sign = await waitFor(() => {
      const el = document.querySelector<HTMLButtonElement>('button[data-cpui-response="sign"]');
      expect(el).not.toBeNull();
      return el!;
    });
    expect(sign.disabled).toBe(true);
    document.querySelector<HTMLInputElement>('input.reviewed')!.click();
    await waitFor(() => expect(sign.disabled).toBe(false));
    expect(sign.textContent?.trim()).toBe('Sign Order');
    document.querySelector<HTMLInputElement>('input.reviewed')!.click();
    await waitFor(() => expect(sign.disabled).toBe(true));
  },
};
