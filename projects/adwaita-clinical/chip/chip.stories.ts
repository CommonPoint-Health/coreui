// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwAvatar } from 'adwaita-clinical/avatar';
import { AdwChip } from './chip';
import { AdwChipSet } from './chip-set';
import { AdwTagEntry } from './tag-entry';

const card = 'class="card" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center"';
const heading = 'class="heading" style="margin: 16px 0 6px"';

@Component({
  selector: 'adw-story-removable-chips',
  imports: [AdwChip, AdwChipSet, AdwAvatar],
  template: `
    <adw-chip-set aria-label="Allergies">
      @for (a of allergies(); track a) {
        <adw-chip removable (removed)="drop(a)">{{ a }}</adw-chip>
      }
      @if (clinician()) {
        <adw-chip removable (removed)="clinician.set(false)">
          <adw-avatar text="Dana Kim" [size]="20" showInitials />Dr. Kim
        </adw-chip>
      }
    </adw-chip-set>
  `,
})
class RemovableDemo {
  readonly allergies = signal(['Penicillin', 'Latex']);
  readonly clinician = signal(true);
  drop(a: string): void {
    this.allergies.update((list) => list.filter((x) => x !== a));
  }
}

const meta: Meta<AdwChip> = {
  title: 'Controls/Chip',
  component: AdwChip,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwChip, AdwChipSet, AdwTagEntry, AdwAvatar, RemovableDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/chip`. `adw-chip` is a static pill; `removable` adds a 24 px remove ' +
          'button ("Remove …"), also reached with Delete / Backspace, and emits `(removed)`. `button[adw-chip]` is ' +
          'a toggle with `[(selected)]`. `invalid`, `disabled`, `iconName`; a projected `adw-avatar` (size 20) ' +
          'sits before the label. `adw-chip-set` gives the chips one tab stop and arrow keys; `selectionMode` ' +
          '`multiple` (toolbar of toggles, value array), `single` (radio group) or `none`; `[(value)]` or forms. ' +
          '`adw-tag-entry` is an entry that turns text into chips (Enter or comma), value `string[]`. ' +
          'Harnesses: `adwaita-clinical/chip/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwChip>;

export const Chips: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 48rem">
        <div ${heading}>Static</div>
        <div ${card}>
          <adw-chip>Hypertension</adw-chip>
          <adw-chip>Type 2 diabetes</adw-chip>
          <adw-chip iconName="calendar-scheduled-symbolic">Follow-up 2 wk</adw-chip>
        </div>
        <div ${heading}>Removable</div>
        <div ${card}><adw-story-removable-chips /></div>
        <div ${heading}>Toggle (filter)</div>
        <div ${card}>
          <button adw-chip selected>Today</button>
          <button adw-chip>Unsigned</button>
          <button adw-chip>My patients</button>
        </div>
        <div ${heading}>States</div>
        <div ${card}>
          <adw-chip>Default</adw-chip>
          <button adw-chip selected>Selected</button>
          <adw-chip invalid iconName="dialog-error-symbolic">Invalid</adw-chip>
          <button adw-chip disabled>Disabled</button>
          <adw-chip removable disabled>Disabled removable</adw-chip>
        </div>
      </div>`,
  }),
};

export const ChipSets: Story = {
  render: () => ({
    props: { filters: signal(['today']), range: signal('7d') },
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 48rem">
        <div ${heading} id="filters-label">Multi-select filters</div>
        <div class="card" style="padding: 16px">
          <adw-chip-set selectionMode="multiple" [(value)]="filters" aria-labelledby="filters-label">
            <button adw-chip value="today">Today</button>
            <button adw-chip value="unsigned">Unsigned</button>
            <button adw-chip value="mine">My patients</button>
            <button adw-chip value="abnormal">Abnormal results</button>
            <button adw-chip value="refills">Refill requests</button>
          </adw-chip-set>
        </div>
        <div ${heading} id="range-label">Single-select</div>
        <div class="card" style="padding: 16px">
          <adw-chip-set selectionMode="single" [(value)]="range" aria-labelledby="range-label">
            <button adw-chip value="24h">24 h</button>
            <button adw-chip value="7d">7 days</button>
            <button adw-chip value="30d">30 days</button>
            <button adw-chip value="1y">1 year</button>
          </adw-chip-set>
        </div>
        <div ${heading}>Wrapping</div>
        <div class="card" style="padding: 16px; max-inline-size: 22rem">
          <adw-chip-set aria-label="Care team specialties">
            <adw-chip>Cardiology</adw-chip>
            <adw-chip>Endocrinology</adw-chip>
            <adw-chip>Nephrology</adw-chip>
            <adw-chip>Primary care</adw-chip>
            <adw-chip>Pharmacy</adw-chip>
            <adw-chip>Social work</adw-chip>
          </adw-chip-set>
        </div>
        <p class="dim">Filters: {{ filters().join(', ') || 'none' }} · Range: {{ range() }}</p>
      </div>`,
  }),
};

export const TagEntry: Story = {
  render: () => ({
    props: {
      tags: signal(['hypertension']),
      lower: (text: string) => text.trim().toLocaleLowerCase(),
    },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 18px; max-inline-size: 28rem">
        <div style="display: grid; gap: 6px">
          <label class="heading" for="tags">Encounter tags</label>
          <adw-tag-entry inputId="tags" [(value)]="tags" [normalize]="lower" aria-describedby="tags-hint" />
          <span class="caption dim" id="tags-hint">Press Enter or comma to add</span>
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Empty</span>
          <adw-tag-entry aria-label="Empty tags" placeholder="Add a tag" />
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Disabled</span>
          <adw-tag-entry aria-label="Signed tags" [value]="['signed', 'final']" disabled />
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Read-only</span>
          <adw-tag-entry aria-label="Reviewed tags" [value]="['reviewed', 'final']" readonly />
        </div>
      </div>`,
  }),
};

/**
 * `variant` (decision 0068) tints a chip with a status colour; a selected toggle chip takes the
 * status fill. `invalid` shows `error` whatever the variant. Pair the colour with wording or an icon.
 */
export const Status: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 12px">
        <div style="display: flex; gap: 6px; flex-wrap: wrap">
          <adw-chip variant="success" iconName="circle-check-symbolic">Verified</adw-chip>
          <adw-chip variant="warning" iconName="dialog-warning-symbolic">Pending review</adw-chip>
          <adw-chip variant="error" removable>Unknown code</adw-chip>
          <adw-chip variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</adw-chip>
          <adw-chip variant="critical" iconName="dialog-error-symbolic" removable>Potassium 6.8</adw-chip>
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap">
          <button adw-chip variant="urgent">Urgent</button>
          <button adw-chip variant="urgent" [selected]="true">Urgent</button>
          <button adw-chip variant="critical">Critical</button>
          <button adw-chip variant="critical" [selected]="true">Critical</button>
        </div>
      </div>`,
  }),
};
