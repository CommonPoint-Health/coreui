// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiCheck } from 'commonpoint-health-coreui/check';
import { CpuiDropdown, CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiEntry, CpuiEntryWrapper, CpuiTextArea } from 'commonpoint-health-coreui/entry';
import { CpuiActionRow, CpuiBoxedList, CpuiComboRow, CpuiEntryRow } from 'commonpoint-health-coreui/list';
import { CpuiFieldset } from './fieldset';
import { CpuiFormField } from './form-field';
import { CpuiValidationSummary } from './validation-summary';

const atLeastOne: ValidatorFn = (group) =>
  Object.values((group as FormGroup).controls).some((c) => c.value) ? null : { atLeastOne: true };

const imports = [
  ReactiveFormsModule,
  CpuiFormField,
  CpuiFieldset,
  CpuiValidationSummary,
  CpuiEntry,
  CpuiEntryWrapper,
  CpuiTextArea,
  CpuiDropdown,
  CpuiOption,
  CpuiCheck,
  CpuiButton,
  CpuiBoxedList,
  CpuiActionRow,
  CpuiComboRow,
  CpuiEntryRow,
];

/** Fields with their errors revealed on render, for screenshots of every state. */
@Component({
  selector: 'cpui-story-field-states',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 16px">
      <cpui-form-field label="Default" description="Help text"><input cpui-entry [formControl]="plain" /></cpui-form-field>
      <cpui-form-field label="Error" [messages]="{ minlength: 'Enter all 10 digits' }">
        <input cpui-entry inputmode="tel" [formControl]="phone" />
      </cpui-form-field>
      <cpui-form-field label="Read only" description="MRN can’t be changed here"><input cpui-entry readonly [formControl]="mrn" /></cpui-form-field>
      <cpui-form-field label="Disabled" description="Locked while the visit is open"><input cpui-entry [formControl]="locked" /></cpui-form-field>
    </div>
  `,
})
class FieldStates {
  protected readonly plain = new FormControl('Rosa');
  protected readonly phone = new FormControl('(206) 555-01', Validators.minLength(14));
  protected readonly mrn = new FormControl('100482');
  protected readonly locked = new FormControl({ value: 'Rosa', disabled: true });

  constructor() {
    afterNextRender(() => this.phone.markAsTouched());
  }
}

/** The validation summary's interactive form. */
@Component({
  selector: 'cpui-story-summary-form',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="0" style="display: grid; gap: 16px; max-inline-size: 30rem">
      <cpui-validation-summary />
      <cpui-form-field label="Phone number" [messages]="{ minlength: 'Phone number isn’t complete' }">
        <input cpui-entry inputmode="tel" formControlName="phone" />
      </cpui-form-field>
      <cpui-form-field label="Preferred pharmacy">
        <cpui-dropdown formControlName="pharmacy" placeholder="Choose a pharmacy">
          <cpui-option value="w">Walgreens, Broadway E</cpui-option>
          <cpui-option value="c">CVS, Pike St</cpui-option>
        </cpui-dropdown>
      </cpui-form-field>
      <cpui-form-field label="Emergency contact relationship"><input cpui-entry formControlName="relationship" /></cpui-form-field>
      <cpui-form-field label="Preferred name" optional><input cpui-entry formControlName="name" /></cpui-form-field>
      <div style="display: flex; gap: 12px; justify-content: flex-end">
        <button cpui-button type="button" (click)="form.reset()">Reset</button>
        <button cpui-button variant="suggested" type="submit">Save</button>
      </div>
    </form>
  `,
})
class SummaryForm {
  protected readonly form = new FormGroup({
    phone: new FormControl('', [Validators.required, Validators.minLength(10)]),
    pharmacy: new FormControl<string | null>(null, Validators.required),
    relationship: new FormControl('', Validators.required),
    name: new FormControl(''),
  });
}

/** A fieldset whose group error shows on render. */
@Component({
  selector: 'cpui-story-contact-fieldset',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset cpui-fieldset legend="Contact preferences" description="Choose at least one." required [formGroup]="prefs"
              [error]="prefs.errors?.['atLeastOne'] ? 'Choose at least one way to be contacted' : null">
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" cpui-check formControlName="sms" /> Text message</label>
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" cpui-check formControlName="phone" /> Phone call</label>
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" cpui-check formControlName="portal" /> Patient portal</label>
    </fieldset>
  `,
})
class ContactFieldset {
  protected readonly prefs = new FormGroup(
    { sms: new FormControl(false), phone: new FormControl(false), portal: new FormControl(false) },
    atLeastOne,
  );
}

const meta: Meta<CpuiFormField> = {
  title: 'Controls/Form Field',
  component: CpuiFormField,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...imports, FieldStates, SummaryForm, ContactFieldset] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/form-field` (decision 0061). `cpui-form-field` wraps any control with an ' +
          'Angular form control: `label` (linked with `for` or `aria-labelledby`), `description`, `required` (also from ' +
          '`Validators.required`; shows `*` and sets `aria-required`) or `optional`, `messages` per error key ' +
          '(defaults for the built-in validators), `error`, `counter` ("n / max" from `maxlength`), ' +
          '`layout="inline"` (stacks below 30rem). The error replaces the description after the control is left or the ' +
          'form submitted. `fieldset[cpui-fieldset]`: native fieldset with `legend`, `description`, group `error` ' +
          '(both linked with `aria-describedby`); native `disabled`. `cpui-validation-summary` at the top of a ' +
          'form lists its fields’ errors after a failed submit and takes focus. Harnesses: ' +
          '`commonpoint-health-coreui/form-field/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiFormField>;

export const Fields: Story = {
  render: () => ({
    props: {
      name: new FormControl('Rosa'),
      phone: new FormControl('', [Validators.required, Validators.minLength(10)]),
      email: new FormControl('', Validators.email),
      pharmacy: new FormControl<string | null>('w', Validators.required),
      note: new FormControl(''),
      height: new FormControl('165'),
      weight: new FormControl('72.4'),
    },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 24px; max-inline-size: 48rem">
        <div class="card" style="padding: 16px">
          <cpui-form-field label="Preferred name" description="Shown on the wristband and after-visit summary">
            <input cpui-entry [formControl]="name" />
          </cpui-form-field>
        </div>
        <div class="card" style="padding: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 16px">
          <cpui-form-field label="Phone number" description="Mobile preferred, for appointment texts" [messages]="{ minlength: 'Enter all 10 digits' }">
            <input cpui-entry inputmode="tel" [formControl]="phone" />
          </cpui-form-field>
          <cpui-form-field label="Email" optional description="For portal invitations">
            <input cpui-entry type="email" placeholder="name@example.com" [formControl]="email" />
          </cpui-form-field>
          <cpui-form-field label="Preferred pharmacy" description="Prescriptions are sent here">
            <cpui-dropdown [formControl]="pharmacy">
              <cpui-option value="w">Walgreens, Broadway E</cpui-option>
              <cpui-option value="c">CVS, Pike St</cpui-option>
            </cpui-dropdown>
          </cpui-form-field>
          <cpui-form-field label="Note to front desk" counter description="Visible to front desk staff only">
            <textarea cpui-text-area rows="3" maxlength="200" [formControl]="note"></textarea>
          </cpui-form-field>
        </div>
        <div class="card" style="padding: 16px; display: grid; gap: 12px">
          <cpui-form-field label="Height" layout="inline">
            <cpui-entry-wrapper><input cpui-entry inputmode="decimal" [formControl]="height" /><span cpuiEntryEnd class="dimmed">cm</span></cpui-entry-wrapper>
          </cpui-form-field>
          <cpui-form-field label="Weight" layout="inline">
            <cpui-entry-wrapper><input cpui-entry inputmode="decimal" [formControl]="weight" /><span cpuiEntryEnd class="dimmed">kg</span></cpui-entry-wrapper>
          </cpui-form-field>
        </div>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px; max-inline-size: 48rem"><div class="card" style="padding: 16px"><cpui-story-field-states /></div></div>`,
  }),
};

export const Fieldsets: Story = {
  render: () => ({
    props: { language: new FormControl('es') },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 24px; max-inline-size: 36rem">
        <fieldset cpui-fieldset legend="Contact details" description="How the clinic reaches the patient.">
          <cpui-form-field label="Preferred name"><input cpui-entry value="Rosa" /></cpui-form-field>
          <cpui-form-field label="Phone number"><input cpui-entry inputmode="tel" /></cpui-form-field>
        </fieldset>
        <cpui-story-contact-fieldset />
        <fieldset cpui-fieldset legend="Visit reminders" description="Sent by the scheduling system.">
          <cpui-boxed-list>
            <cpui-combo-row title="Reminder 2 days before" [formControl]="language">
              <cpui-option value="es">Text message</cpui-option>
              <cpui-option value="en">Email</cpui-option>
            </cpui-combo-row>
            <cpui-action-row title="Reminder on the day" subtitle="Text message" />
          </cpui-boxed-list>
        </fieldset>
        <fieldset cpui-fieldset legend="Insurance" disabled>
          <cpui-form-field label="Payer"><input cpui-entry value="Premera" /></cpui-form-field>
          <cpui-form-field label="Member ID"><input cpui-entry value="XK2290114" /></cpui-form-field>
        </fieldset>
      </div>`,
  }),
};

export const ValidationSummary: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px"><cpui-story-summary-form /></div>`,
  }),
};
