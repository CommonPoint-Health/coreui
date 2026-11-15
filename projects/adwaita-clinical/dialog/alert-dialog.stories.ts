// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwAlertDialog, AdwAlertExtraChild, type AlertResponse } from './alert-dialog';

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
  selector: 'adw-alert-demo',
  imports: [AdwAlertDialog, AdwAlertExtraChild, AdwButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button adw-button (click)="open.set(true)">Ask</button>
    <adw-alert-dialog [heading]="heading()" [body]="body()" [responses]="responses()" defaultResponse="cancel"
                      closeResponse="cancel" [preferWideLayout]="wide()" [(open)]="open" (response)="last.set($event)">
      @if (extra()) {
        <ng-template adwAlertExtraChild>
          <label style="display: flex; gap: 8px; justify-content: center"><input type="checkbox" /> Don't ask again</label>
        </ng-template>
      }
    </adw-alert-dialog>
    <p class="dimmed">Last response: {{ last() }}</p>
  `,
})
class AlertDemo {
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

const meta: Meta<AdwAlertDialog> = {
  title: 'Overlays/Alert dialog',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AlertDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dialog`. `AdwAlertDialogService.choose({ heading, body, responses, ' +
          'defaultResponse, closeResponse, preferWideLayout, extraChild })` resolves with the chosen response id ' +
          '(`open()` returns the dialog ref). Or `<adw-alert-dialog [(open)] (response)>` with an optional ' +
          '`ng-template adwAlertExtraChild`. Responses: `{ id, label, appearance: default | suggested | destructive, ' +
          'enabled }`, side by side, stacked (first at the bottom) when they do not fit. Role alertdialog, named by ' +
          'the heading, described by the body; the default response has focus; Escape gives the close response.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwAlertDialog>;

export const Default: Story = {
  render: () => ({ template: `<div class="background" style="block-size: 100vh; padding: 12px"><adw-alert-demo /></div>` }),
};

export const StackedResponses: Story = {
  render: () => ({
    props: { responses: LONG },
    template: `<div class="background" style="block-size: 100vh; padding: 12px">
      <adw-alert-demo heading="Sign the discharge summary?" body="Once signed it is sent to the GP and cannot be edited." [responses]="responses" />
    </div>`,
  }),
};

export const WideWithExtraChild: Story = {
  render: () => ({
    props: { responses: WIDE },
    template: `<div class="background" style="block-size: 100vh; padding: 12px">
      <adw-alert-demo heading="Sign the discharge summary?" body="Once signed it is sent to the GP." [responses]="responses" [wide]="true" [extra]="true" />
    </div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({ template: `<div class="background" style="padding: 24px"><adw-alert-demo [startOpen]="false" /></div>` }),
};
