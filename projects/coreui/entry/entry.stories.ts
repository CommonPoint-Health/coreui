// SPDX-License-Identifier: LGPL-3.0-or-later
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiLinked } from 'commonpoint-health-coreui/linked';
import { CpuiEntry, CpuiTextArea } from './entry';
import { CpuiEntryIcon, CpuiEntryWrapper } from './entry-wrapper';
import { CpuiPasswordEntry } from './password-entry';
import { CpuiSearchEntry } from './search-entry';

const grid = 'padding: 16px; display: grid; gap: 12px; grid-template-columns: minmax(8rem, max-content) minmax(0, 20rem); align-items: center';

/** A required control that is already touched, so it shows the error state. */
function invalid(): FormControl<string> {
  const control = new FormControl('', { nonNullable: true, validators: Validators.required });
  control.markAsTouched();
  return control;
}

const meta: Meta<CpuiEntry> = {
  title: 'Controls/Entry',
  component: CpuiEntry,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CpuiEntry, CpuiTextArea, CpuiEntryWrapper, CpuiEntryIcon, CpuiPasswordEntry, CpuiSearchEntry,
        CpuiIcon, CpuiButton, CpuiLinked, ReactiveFormsModule,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/entry`. `input[cpui-entry]` and `textarea[cpui-text-area]` style the ' +
          "native element; Angular's own value accessors bind them (decision 0008). An invalid control that " +
          'was touched or changed gets `aria-invalid` and the red `.error` style. `flat` drops the box. ' +
          '`cpui-entry-wrapper` wraps an `input[cpui-entry]` with `cpuiEntryStart` / `cpuiEntryEnd` content (icons, ' +
          '`button[cpuiEntryIcon]`) and an optional `progress` (0–1). `cpui-password-entry` adds a peek toggle ' +
          'and a Caps Lock indicator; `cpui-search-entry` adds a search icon, a clear button, Escape to clear, ' +
          'a debounced `searchChanged` (`searchDelay`, 150 ms), `stopSearch`, `nextMatch` / `previousMatch` ' +
          '(Ctrl+G / Shift+Ctrl+G, ⌘ on Apple systems) and `searchStarted` (a search bar\'s key capture ' +
          'typed into it). Every entry needs a ' +
          'label. Harnesses: `commonpoint-health-coreui/entry/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiEntry>;

export const Entries: Story = {
  render: () => ({
    props: { invalidControl: invalid() },
    template: `
      <div class="background" style="${grid}">
        <label for="e1">Name</label><input cpui-entry id="e1" value="Ada Lovelace" />
        <label for="e2">Placeholder</label><input cpui-entry id="e2" placeholder="Medical record number" />
        <label for="e3">Disabled</label><input cpui-entry id="e3" value="Read only here" disabled />
        <label for="e4">Invalid</label><input cpui-entry id="e4" placeholder="Required" [formControl]="invalidControl" />
        <label for="e5">Flat</label><input cpui-entry id="e5" flat value="Flat entry" />
        <label for="e6">Linked</label>
        <div cpuiLinked>
          <input cpui-entry id="e6" placeholder="Dose" />
          <button cpui-button>mg</button>
        </div>
      </div>`,
  }),
};

export const IconsAndProgress: Story = {
  render: () => ({
    template: `
      <div class="background" style="${grid}">
        <label for="w1">Location</label>
        <cpui-entry-wrapper>
          <cpui-icon cpuiEntryStart name="mark-location-symbolic" />
          <input cpui-entry id="w1" value="Ward 4B" />
        </cpui-entry-wrapper>
        <label for="w2">Copy</label>
        <cpui-entry-wrapper>
          <input cpui-entry id="w2" value="MRN-0042-17" />
          <button cpuiEntryIcon cpuiEntryEnd aria-label="Copy"><cpui-icon name="edit-copy-symbolic" /></button>
        </cpui-entry-wrapper>
        <label for="w3">Upload</label>
        <cpui-entry-wrapper [progress]="0.6">
          <input cpui-entry id="w3" value="scan-2026-11-14.pdf" />
        </cpui-entry-wrapper>
        <label for="w4">Disabled</label>
        <cpui-entry-wrapper>
          <cpui-icon cpuiEntryStart name="mark-location-symbolic" />
          <input cpui-entry id="w4" value="Ward 4B" disabled />
        </cpui-entry-wrapper>
      </div>`,
  }),
};

export const Password: Story = {
  render: () => ({
    props: { invalidControl: invalid() },
    template: `
      <div class="background" style="${grid}">
        <label for="p1">Password</label>
        <cpui-password-entry><input cpui-entry type="password" id="p1" value="correct horse" autocomplete="off" /></cpui-password-entry>
        <label for="p2">Required</label>
        <cpui-password-entry><input cpui-entry type="password" id="p2" autocomplete="off" [formControl]="invalidControl" /></cpui-password-entry>
        <label for="p3">No peek button</label>
        <cpui-password-entry [showPeekIcon]="false"><input cpui-entry type="password" id="p3" value="secret" autocomplete="off" /></cpui-password-entry>
      </div>`,
  }),
};

export const Search: Story = {
  render: () => ({
    props: { last: '' },
    template: `
      <div class="background" style="${grid}">
        <label for="s1">Search</label>
        <cpui-search-entry (searchChanged)="last = $event">
          <input cpui-entry type="search" id="s1" placeholder="Search patients" />
        </cpui-search-entry>
        <label for="s2">With text</label>
        <cpui-search-entry>
          <input cpui-entry type="search" id="s2" value="Jones" />
        </cpui-search-entry>
        <span>searchChanged</span><span class="dimmed">“{{ last }}”</span>
      </div>`,
  }),
};

export const TextArea: Story = {
  render: () => ({
    props: { invalidControl: invalid() },
    template: `
      <div class="background" style="${grid}; align-items: start">
        <label for="t1">Note</label>
        <textarea cpui-text-area id="t1" rows="3">Patient reports mild pain after the procedure; reassess in four hours.</textarea>
        <label for="t2">Placeholder</label>
        <textarea cpui-text-area id="t2" rows="2" placeholder="Add a comment"></textarea>
        <label for="t3">Invalid</label>
        <textarea cpui-text-area id="t3" rows="2" [formControl]="invalidControl"></textarea>
        <label for="t4">Disabled</label>
        <textarea cpui-text-area id="t4" rows="2" disabled>Signed note</textarea>
        <label for="t5">Inline, in a card</label>
        <div class="card" style="padding: 6px">
          <textarea cpui-text-area id="t5" inline rows="2">Text on the card's own fill (textview.inline)</textarea>
        </div>
      </div>`,
  }),
};

/**
 * `variant` (decision 0068) colours an entry's text and focus ring, as libadwaita's `.warning` or
 * `.success` on an entry; a failed validation shows `error` instead. Say what the colour means in
 * the hint.
 */
export const Status: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 12px; max-inline-size: 22rem">
        <label for="es-ok">Sodium (normal)</label>
        <input cpui-entry id="es-ok" value="140" variant="success" />
        <label for="es-warn">Glucose (high)</label>
        <input cpui-entry id="es-warn" value="11.2" variant="warning" />
        <label for="es-urgent">Lactate (urgent)</label>
        <cpui-entry-wrapper><input cpui-entry id="es-urgent" value="3.1" variant="urgent" /></cpui-entry-wrapper>
        <label for="es-crit">Potassium (critical)</label>
        <cpui-entry-wrapper><input cpui-entry id="es-crit" value="6.8" variant="critical" /></cpui-entry-wrapper>
        <label for="es-err">Hemoglobin (invalid)</label>
        <input cpui-entry id="es-err" value="abc" variant="error" />
      </div>`,
  }),
};
