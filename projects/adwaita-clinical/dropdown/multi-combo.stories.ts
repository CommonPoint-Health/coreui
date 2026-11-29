// SPDX-License-Identifier: LGPL-3.0-or-later
import { signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwMultiCombo } from './multi-combo';
import { AdwOption, AdwOptionSection } from './option';

const TEAM = [
  ['kim', 'Dr. Kim'],
  ['osei', 'Dr. Osei'],
  ['patel', 'Dr. Patel'],
  ['nguyen', 'Dr. Nguyen'],
  ['rao', 'Nurse Rao'],
  ['lopez', 'Pharmacist Lopez'],
  ['berg', 'Social worker Berg'],
];

const meta: Meta<AdwMultiCombo> = {
  title: 'Controls/Multi Combo',
  component: AdwMultiCombo,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwMultiCombo, AdwOption, AdwOptionSection] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dropdown`. `adw-multi-combo` is the dropdown’s autocomplete field with a ' +
          'multi-select list (`aria-multiselectable`) and the chosen values as removable `adw-chip`s (decision ' +
          '0060). Typing filters (`searchMatchMode`, default prefix) and marks the match; Enter or a click ' +
          'toggles, clears the typed text and keeps the list open; Backspace in an empty field removes the last chip; the left arrow at ' +
          'the start of the field moves into the chips. Without focus, chips past two lines fold into "+n". ' +
          '`[(value)]` (array) or forms; `inputId`, `aria-label`, `loading`, `noMatchesText`, `searchChanged`. ' +
          'An option’s `iconName` shows in the list and on its chip (pools vs people). ' +
          'Harness: `AdwMultiComboHarness` in `adwaita-clinical/dropdown/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwMultiCombo>;

export const Interactive: Story = {
  render: () => ({
    props: { team: TEAM, value: signal(['kim']) },
    template: `
      <div class="background" style="display: grid; gap: 6px; padding: 24px; padding-block-end: 320px; max-inline-size: 26rem">
        <label class="heading" for="mc-team">Care team</label>
        <adw-multi-combo inputId="mc-team" [(value)]="value" placeholder="Add clinicians">
          <adw-option-section title="Physicians">
            @for (m of team.slice(0, 4); track m[0]) {
              <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
            }
          </adw-option-section>
          <adw-option-section title="Care staff">
            @for (m of team.slice(4); track m[0]) {
              <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
            }
          </adw-option-section>
        </adw-multi-combo>
        <p class="dim">value = {{ value().join(', ') || '[]' }}</p>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    props: { team: TEAM },
    template: `
      <div class="background" style="display: grid; grid-template-columns: max-content minmax(0, 22rem); gap: 12px 18px; align-items: center; padding: 24px">
        <label for="mc-readonly">Read-only</label>
        <adw-multi-combo inputId="mc-readonly" readonly [value]="['kim', 'rao']">
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
        <label for="mc-disabled">Disabled</label>
        <adw-multi-combo inputId="mc-disabled" disabled [value]="['osei']">
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
        <label for="mc-invalid">Invalid</label>
        <adw-multi-combo inputId="mc-invalid" invalid placeholder="Add clinicians">
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
      </div>`,
  }),
};

export const Recipients: Story = {
  render: () => ({
    props: { team: TEAM, value: signal(['kim', 'pool-lab']) },
    template: `
      <div class="background" style="display: grid; gap: 6px; padding: 24px; padding-block-end: 320px; max-inline-size: 26rem">
        <label class="heading" for="mc-to">To</label>
        <adw-multi-combo inputId="mc-to" [(value)]="value" placeholder="Add recipients">
          <adw-option-section title="Pools">
            <adw-option value="pool-lab" iconName="group-symbolic">Lab results pool</adw-option>
            <adw-option value="pool-pharmacy" iconName="group-symbolic">Pharmacy pool</adw-option>
          </adw-option-section>
          <adw-option-section title="People">
            @for (m of team; track m[0]) {
              <adw-option [value]="m[0]" iconName="person-symbolic">{{ m[1] }}</adw-option>
            }
          </adw-option-section>
        </adw-multi-combo>
      </div>`,
  }),
};

export const ClosedWithOverflow: Story = {
  render: () => ({
    props: { team: TEAM, value: TEAM.map((m) => m[0]) },
    template: `
      <div class="background" style="display: grid; gap: 18px; padding: 24px; inline-size: 18rem">
        <adw-multi-combo aria-label="Care team" [value]="value">
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
        <adw-multi-combo aria-label="Care team, empty" placeholder="Add clinicians">
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
        <adw-multi-combo aria-label="Care team, disabled" [value]="['kim', 'osei']" disabled>
          @for (m of team; track m[0]) {
            <adw-option [value]="m[0]">{{ m[1] }}</adw-option>
          }
        </adw-multi-combo>
      </div>`,
  }),
};
