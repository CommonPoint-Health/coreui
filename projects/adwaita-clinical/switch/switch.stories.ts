// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { AdwSwitch } from './switch';

/**
 * A setting saved to a server (GtkSwitch delayed state): the slider moves at
 * once, the trough follows when the save is done. A failing save puts the
 * switch back.
 */
@Component({
  selector: 'adw-switch-delayed-demo',
  imports: [AdwSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
      <label [for]="switchId()" class="body">{{ label() }}</label>
      <button adw-switch [id]="switchId()" [(active)]="active" [state]="saved()" (stateSet)="save($event)"></button>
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

const meta: Meta<AdwSwitch> = {
  title: 'Controls/Switch',
  component: AdwSwitch,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwSwitch, SwitchDelayedDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/switch`. `button[adw-switch]` is a native button with ' +
          '`role="switch"` and `aria-checked` (APG Switch); Space, Enter and clicks toggle it. ' +
          '`[(active)]` or Angular forms (boolean). Name it with `<label for>`, `aria-label` or ' +
          '`aria-labelledby`. The on/off shapes show in high contrast and forced colors. ' +
          'Harness: `adwaita-clinical/switch/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwSwitch>;

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <div style="${row}">
          <button adw-switch aria-label="Off"></button>
          <button adw-switch [active]="true" aria-label="On"></button>
          <button adw-switch disabled aria-label="Off, disabled"></button>
          <button adw-switch [active]="true" disabled aria-label="On, disabled"></button>
          <button adw-switch invalid aria-label="Off, invalid"></button>
        </div>
        <div style="${row}">
          <button adw-switch [active]="true" [state]="false" aria-label="Turning on"></button>
          <button adw-switch [state]="true" aria-label="Turning off"></button>
        </div>
        <div style="${row}">
          <label for="sw-alerts" class="body">Critical result alerts</label>
          <button adw-switch id="sw-alerts" [active]="true"></button>
        </div>
        <div class="osd" style="${row}; padding: 12px; border-radius: 12px">
          <button adw-switch aria-label="Off on OSD"></button>
          <button adw-switch [active]="true" aria-label="On on OSD"></button>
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
          <button adw-switch id="sw-i" [(active)]="on"></button>
          <span class="dimmed">{{ on ? 'On' : 'Off' }}</span>
        </div>
      </div>`,
  }),
};

export const DelayedState: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <adw-switch-delayed-demo switchId="sw-share" label="Share with care team" [delay]="300" />
        <adw-switch-delayed-demo switchId="sw-fail" label="Sync to server (fails)" [fail]="true" [delay]="300" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const share = canvas.getByRole('switch', { name: 'Share with care team' });
    share.click();
    await waitFor(() => expect(share.getAttribute('aria-checked')).toBe('true'));
    expect(share.getAttribute('data-ac-state')).toBe('off');
    await waitFor(() => expect(share.getAttribute('data-ac-state')).toBe('on'));
    const fail = canvas.getByRole('switch', { name: 'Sync to server (fails)' });
    fail.click();
    await waitFor(() => expect(fail.getAttribute('aria-checked')).toBe('true'));
    await waitFor(() => expect(fail.getAttribute('aria-checked')).toBe('false'));
    expect(fail.getAttribute('data-ac-state')).toBe('off');
  },
};
