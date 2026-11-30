// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { CpuiSwitch } from './switch';

/**
 * A setting saved to a server (GtkSwitch delayed state): the slider moves at
 * once, the trough follows when the save is done. A failing save puts the
 * switch back.
 */
@Component({
  selector: 'cpui-switch-delayed-demo',
  imports: [CpuiSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
      <label [for]="switchId()" class="body">{{ label() }}</label>
      <button cpui-switch [id]="switchId()" [(active)]="active" [state]="saved()" (stateSet)="save($event)"></button>
      <span class="dimmed" aria-live="polite">{{ status() }}</span>
    </div>
  `,
})
class SwitchDelayedDemo {
  readonly switchId = input.required<string>();
  readonly label = input.required<string>();
  readonly fail = input(false);
  readonly delay = input(1500);
  protected readonly active = signal(false);
  protected readonly saved = signal(false);
  protected readonly status = signal('Saved');
  private pending: ReturnType<typeof setTimeout> | undefined;

  protected save(on: boolean): void {
    clearTimeout(this.pending);
    this.status.set('Saving…');
    this.pending = setTimeout(() => {
      if (this.fail()) {
        this.active.set(this.saved());
        this.status.set('Could not save');
      } else {
        this.saved.set(on);
        this.status.set('Saved');
      }
    }, this.delay());
  }
}

const grid = 'padding: 16px; display: grid; gap: 16px; justify-items: start';
const row = 'display: flex; flex-wrap: wrap; gap: 12px; align-items: center';

const meta: Meta<CpuiSwitch> = {
  title: 'Controls/Switch',
  component: CpuiSwitch,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiSwitch, SwitchDelayedDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/switch`. `button[cpui-switch]` is a native button with ' +
          '`role="switch"` and `aria-checked` (APG Switch); Space, Enter and clicks toggle it. ' +
          '`[(active)]` or Angular forms (boolean). Name it with `<label for>`, `aria-label` or ' +
          '`aria-labelledby`. The on/off shapes show in high contrast and forced colors. ' +
          'Harness: `commonpoint-health-coreui/switch/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiSwitch>;

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button cpui-switch aria-label="Off"></button>
          <button cpui-switch [active]="true" aria-label="On"></button>
          <button cpui-switch disabled aria-label="Off, disabled"></button>
          <button cpui-switch [active]="true" disabled aria-label="On, disabled"></button>
          <button cpui-switch invalid aria-label="Off, invalid"></button>
        </div>
        <div style="${row}">
          <button cpui-switch [active]="true" [state]="false" aria-label="Turning on"></button>
          <button cpui-switch [state]="true" aria-label="Turning off"></button>
        </div>
        <div style="${row}">
          <label for="sw-alerts" class="body">Critical result alerts</label>
          <button cpui-switch id="sw-alerts" [active]="true"></button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <button cpui-switch aria-label="Off on OSD"></button>
          <button cpui-switch [active]="true" aria-label="On on OSD"></button>
        </div>
      </div>`,
  }),
};

export const Interactive: Story = {
  render: () => ({
    props: { on: false },
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <label for="sw-i" class="body">Night mode</label>
          <button cpui-switch id="sw-i" [(active)]="on"></button>
          <span class="dimmed">{{ on ? 'On' : 'Off' }}</span>
        </div>
      </div>`,
  }),
};

export const DelayedState: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <cpui-switch-delayed-demo switchId="sw-share" label="Share with care team" [delay]="300" />
        <cpui-switch-delayed-demo switchId="sw-fail" label="Sync to server (fails)" [fail]="true" [delay]="300" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const share = canvas.getByRole('switch', { name: 'Share with care team' });
    share.click();
    await waitFor(() => expect(share.getAttribute('aria-checked')).toBe('true'));
    expect(share.getAttribute('data-cpui-state')).toBe('off');
    await waitFor(() => expect(share.getAttribute('data-cpui-state')).toBe('on'));
    const fail = canvas.getByRole('switch', { name: 'Sync to server (fails)' });
    fail.click();
    await waitFor(() => expect(fail.getAttribute('aria-checked')).toBe('true'));
    await waitFor(() => expect(fail.getAttribute('aria-checked')).toBe('false'));
    expect(fail.getAttribute('data-cpui-state')).toBe('off');
  },
};
