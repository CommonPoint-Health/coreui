// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwPopover, AdwPopoverContent, AdwPopoverTrigger, type PopoverPosition } from './popover';

/** A trigger and its popover, opened on render (without taking focus) for screenshots. */
@Component({
  selector: 'adw-popover-shown',
  imports: [AdwPopover, AdwPopoverTrigger, AdwButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #trigger adw-button [adwPopoverTrigger]="pop">{{ label() }}</button>
    <adw-popover #pop [position]="position()" [hasArrow]="hasArrow()" [osd]="osd()" [aria-label]="label()">
      <ng-content />
    </adw-popover>
  `,
})
class PopoverShown {
  readonly label = input('Details');
  readonly position = input<PopoverPosition>('below');
  readonly hasArrow = input(true);
  readonly osd = input(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly pop = viewChild.required(AdwPopover);
  constructor() {
    afterNextRender(() => this.pop().show(this.trigger().nativeElement, 'none'));
  }
}

const meta: Meta<AdwPopover> = {
  title: 'Overlays/Popover',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({ imports: [AdwPopover, AdwPopoverTrigger, AdwPopoverContent, AdwButton, AdwIcon, AdwSwitch, PopoverShown] }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/popover`. `<adw-popover #p aria-label="…">…</adw-popover>` opened by ' +
          '`[adwPopoverTrigger]="p"` on a button (sets `aria-haspopup`, `aria-expanded`, `aria-controls`), or with ' +
          '`p.show(anchor)`. A non-modal dialog with an arrow pointing at the anchor (GtkPopover). `position`: ' +
          'below (default), above, start, end; flipped when there is no room and pushed into the viewport. ' +
          '`hasArrow`, `osd`, `[(open)]`, `closed`. With `autohide` (default) it takes focus, and a click ' +
          'outside, Escape or focus leaving closes it and returns focus to the anchor. `autohide=false` keeps ' +
          'it open. Lazy content: `<ng-template adwPopoverContent>`. Harness: `adwaita-clinical/popover/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwPopover>;

export const Positions: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 140px 40px; padding: 120px 180px; justify-items: center">
        <adw-popover-shown label="Below" position="below"><p class="body" style="margin: 0">Last dose 08:00</p></adw-popover-shown>
        <adw-popover-shown label="Above" position="above"><p class="body" style="margin: 0">Next dose 14:00</p></adw-popover-shown>
        <adw-popover-shown label="Start" position="start"><p class="body" style="margin: 0">Before</p></adw-popover-shown>
        <adw-popover-shown label="End" position="end"><p class="body" style="margin: 0">After</p></adw-popover-shown>
      </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 220px; padding: 24px 24px 200px">
        <adw-popover-shown label="No arrow" [hasArrow]="false">
          <div style="display: grid; gap: 6px">
            <span class="heading">Allergies</span>
            <span class="body">Penicillin, latex</span>
          </div>
        </adw-popover-shown>
        <adw-popover-shown label="OSD" [osd]="true">
          <span class="body">Shown over media</span>
        </adw-popover-shown>
      </div>`,
  }),
};

export const PushedIntoView: Story = {
  // The trigger sits at the edge: the box is pushed in, the arrow still points at the trigger.
  render: () => ({
    template: `
      <div class="background" style="padding: 12px 4px 160px">
        <adw-popover-shown label="Edge">
          <p class="body" style="margin: 0; max-inline-size: 30ch">The box is pushed into the viewport; the arrow keeps pointing at the button.</p>
        </adw-popover-shown>
      </div>`,
  }),
};

export const Interactive: Story = {
  // Focus and clicks: nothing is open on load.
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 48px; display: flex; gap: 12px; justify-content: center">
        <button adw-button [adwPopoverTrigger]="info">Details</button>
        <adw-popover #info aria-labelledby="info-title">
          <div style="display: grid; gap: 12px; padding: 6px">
            <span id="info-title" class="heading">Notifications</span>
            <label style="display: flex; gap: 12px; align-items: center; justify-content: space-between">
              <span>Critical results</span>
              <button adw-switch role="switch" [active]="true" aria-label="Critical results"></button>
            </label>
            <button adw-button variant="suggested">Save</button>
          </div>
        </adw-popover>

        <button adw-button [adwPopoverTrigger]="pinned">Pinned (no autohide)</button>
        <adw-popover #pinned aria-label="Pinned" [autohide]="false">
          <ng-template adwPopoverContent>
            <div style="display: grid; gap: 6px; padding: 6px">
              <span class="body">Stays open until closed.</span>
              <button adw-button (click)="pinned.hide()">Close</button>
            </div>
          </ng-template>
        </adw-popover>
      </div>`,
  }),
};
