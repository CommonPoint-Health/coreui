// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiAvatar } from 'commonpoint-health-coreui/avatar';
import { CpuiChip } from './chip';
import { CpuiChipSet } from './chip-set';
import { CpuiTagEntry } from './tag-entry';

const card = 'class="card" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center"';
const heading = 'class="heading" style="margin: 16px 0 6px"';

@Component({
  selector: 'cpui-story-removable-chips',
  imports: [CpuiChip, CpuiChipSet, CpuiAvatar],
  template: `
    <cpui-chip-set aria-label="Allergies">
      @for (a of allergies(); track a) {
        <cpui-chip removable (removed)="drop(a)">{{ a }}</cpui-chip>
      }
      @if (clinician()) {
        <cpui-chip removable (removed)="clinician.set(false)">
          <cpui-avatar text="Dana Kim" [size]="20" showInitials />Dr. Kim
        </cpui-chip>
      }
    </cpui-chip-set>
  `,
})
class RemovableDemo {
  readonly allergies = signal(['Penicillin', 'Latex']);
  readonly clinician = signal(true);
  drop(a: string): void {
    this.allergies.update((list) => list.filter((x) => x !== a));
  }
}

const meta: Meta<CpuiChip> = {
  title: 'Controls/Chip',
  component: CpuiChip,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [CpuiChip, CpuiChipSet, CpuiTagEntry, CpuiAvatar, RemovableDemo] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/chip`. `cpui-chip` is a static pill; `removable` adds a 24 px remove ' +
          'button ("Remove …"), also reached with Delete / Backspace, and emits `(removed)`. `button[cpui-chip]` is ' +
          'a toggle with `[(selected)]`. `invalid`, `disabled`, `iconName`; a projected `cpui-avatar` (size 20) ' +
          'sits before the label. `cpui-chip-set` gives the chips one tab stop and arrow keys; `selectionMode` ' +
          '`multiple` (toolbar of toggles, value array), `single` (radio group) or `none`; `[(value)]` or forms. ' +
          '`cpui-tag-entry` is an entry that turns text into chips (Enter or comma), value `string[]`. ' +
          'Harnesses: `commonpoint-health-coreui/chip/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiChip>;

export const Chips: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; max-inline-size: 48rem">
        <div ${heading}>Static</div>
        <div ${card}>
          <cpui-chip>Hypertension</cpui-chip>
          <cpui-chip>Type 2 diabetes</cpui-chip>
          <cpui-chip iconName="calendar-scheduled-symbolic">Follow-up 2 wk</cpui-chip>
        </div>
        <div ${heading}>Removable</div>
        <div ${card}><cpui-story-removable-chips /></div>
        <div ${heading}>Toggle (filter)</div>
        <div ${card}>
          <button cpui-chip selected>Today</button>
          <button cpui-chip>Unsigned</button>
          <button cpui-chip>My patients</button>
        </div>
        <div ${heading}>States</div>
        <div ${card}>
          <cpui-chip>Default</cpui-chip>
          <button cpui-chip selected>Selected</button>
          <cpui-chip invalid iconName="dialog-error-symbolic">Invalid</cpui-chip>
          <button cpui-chip disabled>Disabled</button>
          <cpui-chip removable disabled>Disabled removable</cpui-chip>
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
          <cpui-chip-set selectionMode="multiple" [(value)]="filters" aria-labelledby="filters-label">
            <button cpui-chip value="today">Today</button>
            <button cpui-chip value="unsigned">Unsigned</button>
            <button cpui-chip value="mine">My patients</button>
            <button cpui-chip value="abnormal">Abnormal results</button>
            <button cpui-chip value="refills">Refill requests</button>
          </cpui-chip-set>
        </div>
        <div ${heading} id="range-label">Single-select</div>
        <div class="card" style="padding: 16px">
          <cpui-chip-set selectionMode="single" [(value)]="range" aria-labelledby="range-label">
            <button cpui-chip value="24h">24 h</button>
            <button cpui-chip value="7d">7 days</button>
            <button cpui-chip value="30d">30 days</button>
            <button cpui-chip value="1y">1 year</button>
          </cpui-chip-set>
        </div>
        <div ${heading}>Wrapping</div>
        <div class="card" style="padding: 16px; max-inline-size: 22rem">
          <cpui-chip-set aria-label="Care team specialties">
            <cpui-chip>Cardiology</cpui-chip>
            <cpui-chip>Endocrinology</cpui-chip>
            <cpui-chip>Nephrology</cpui-chip>
            <cpui-chip>Primary care</cpui-chip>
            <cpui-chip>Pharmacy</cpui-chip>
            <cpui-chip>Social work</cpui-chip>
          </cpui-chip-set>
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
          <cpui-tag-entry inputId="tags" [(value)]="tags" [normalize]="lower" aria-describedby="tags-hint" />
          <span class="caption dim" id="tags-hint">Press Enter or comma to add</span>
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Empty</span>
          <cpui-tag-entry aria-label="Empty tags" placeholder="Add a tag" />
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Disabled</span>
          <cpui-tag-entry aria-label="Signed tags" [value]="['signed', 'final']" disabled />
        </div>
        <div style="display: grid; gap: 6px">
          <span class="heading">Read-only</span>
          <cpui-tag-entry aria-label="Reviewed tags" [value]="['reviewed', 'final']" readonly />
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
          <cpui-chip variant="success" iconName="circle-check-symbolic">Verified</cpui-chip>
          <cpui-chip variant="warning" iconName="dialog-warning-symbolic">Pending review</cpui-chip>
          <cpui-chip variant="error" removable>Unknown code</cpui-chip>
          <cpui-chip variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</cpui-chip>
          <cpui-chip variant="critical" iconName="dialog-error-symbolic" removable>Potassium 6.8</cpui-chip>
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap">
          <button cpui-chip variant="urgent">Urgent</button>
          <button cpui-chip variant="urgent" [selected]="true">Urgent</button>
          <button cpui-chip variant="critical">Critical</button>
          <button cpui-chip variant="critical" [selected]="true">Critical</button>
        </div>
      </div>`,
  }),
};
