// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, input, viewChild } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiPopover, CpuiPopoverContent, CpuiPopoverTrigger, type PopoverPosition } from './popover';

/** A trigger and its popover, opened on render (without taking focus) for screenshots. */
@Component({
  selector: 'cpui-popover-shown',
  imports: [CpuiPopover, CpuiPopoverTrigger, CpuiButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #trigger cpui-button [cpuiPopoverTrigger]="pop">{{ label() }}</button>
    <cpui-popover #pop [position]="position()" [hasArrow]="hasArrow()" [osd]="osd()" [aria-label]="label()">
      <ng-content />
    </cpui-popover>
  `,
})
class PopoverShown {
  readonly label = input('Details');
  readonly position = input<PopoverPosition>('below');
  readonly hasArrow = input(true);
  readonly osd = input(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly pop = viewChild.required(CpuiPopover);
  constructor() {
    afterNextRender(() => this.pop().show(this.trigger().nativeElement, 'none'));
  }
}

const meta: Meta<CpuiPopover> = {
  title: 'Overlays/Popover',
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({ imports: [CpuiPopover, CpuiPopoverTrigger, CpuiPopoverContent, CpuiButton, CpuiIcon, CpuiSwitch, PopoverShown] }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/popover`. `<cpui-popover #p aria-label="…">…</cpui-popover>` opened by ' +
          '`[cpuiPopoverTrigger]="p"` on a button (sets `aria-haspopup`, `aria-expanded`, `aria-controls`), or with ' +
          '`p.show(anchor)`. A non-modal dialog with an arrow pointing at the anchor (GtkPopover). `position`: ' +
          'below (default), above, start, end; flipped when there is no room and pushed into the viewport. ' +
          '`hasArrow`, `osd`, `[(open)]`, `closed`. With `autohide` (default) it takes focus, and a click ' +
          'outside, Escape or focus leaving closes it and returns focus to the anchor. `autohide=false` keeps ' +
          'it open. Lazy content: `<ng-template cpuiPopoverContent>`. Harness: `commonpoint-health-coreui/popover/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiPopover>;

export const Positions: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 140px 40px; padding: 120px 180px; justify-items: center">
        <cpui-popover-shown label="Below" position="below"><p class="body" style="margin: 0">Last dose 08:00</p></cpui-popover-shown>
        <cpui-popover-shown label="Above" position="above"><p class="body" style="margin: 0">Next dose 14:00</p></cpui-popover-shown>
        <cpui-popover-shown label="Start" position="start"><p class="body" style="margin: 0">Before</p></cpui-popover-shown>
        <cpui-popover-shown label="End" position="end"><p class="body" style="margin: 0">After</p></cpui-popover-shown>
      </div>`,
  }),
};

export const Variants: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: flex; gap: 220px; padding: 24px 24px 200px">
        <cpui-popover-shown label="No arrow" [hasArrow]="false">
          <div style="display: grid; gap: 6px">
            <span class="heading">Allergies</span>
            <span class="body">Penicillin, latex</span>
          </div>
        </cpui-popover-shown>
        <cpui-popover-shown label="OSD" [osd]="true">
          <span class="body">Shown over media</span>
        </cpui-popover-shown>
      </div>`,
  }),
};

export const PushedIntoView: Story = {
  // The trigger sits at the edge: the box is pushed in, the arrow still points at the trigger.
  render: () => ({
    template: `
      <div class="background" style="padding: 12px 4px 160px">
        <cpui-popover-shown label="Edge">
          <p class="body" style="margin: 0; max-inline-size: 30ch">The box is pushed into the viewport; the arrow keeps pointing at the button.</p>
        </cpui-popover-shown>
      </div>`,
  }),
};

export const Interactive: Story = {
  // Focus and clicks: nothing is open on load.
  tags: ['no-visual'],
  render: () => ({
    template: `
      <div class="background" style="padding: 48px; display: flex; gap: 12px; justify-content: center">
        <button cpui-button [cpuiPopoverTrigger]="info">Details</button>
        <cpui-popover #info aria-labelledby="info-title">
          <div style="display: grid; gap: 12px; padding: 6px">
            <span id="info-title" class="heading">Notifications</span>
            <label style="display: flex; gap: 12px; align-items: center; justify-content: space-between">
              <span>Critical results</span>
              <button cpui-switch role="switch" [active]="true" aria-label="Critical results"></button>
            </label>
            <button cpui-button variant="suggested">Save</button>
          </div>
        </cpui-popover>

        <button cpui-button [cpuiPopoverTrigger]="pinned">Pinned (no autohide)</button>
        <cpui-popover #pinned aria-label="Pinned" [autohide]="false">
          <ng-template cpuiPopoverContent>
            <div style="display: grid; gap: 6px; padding: 6px">
              <span class="body">Stays open until closed.</span>
              <button cpui-button (click)="pinned.hide()">Close</button>
            </div>
          </ng-template>
        </cpui-popover>
      </div>`,
  }),
};
