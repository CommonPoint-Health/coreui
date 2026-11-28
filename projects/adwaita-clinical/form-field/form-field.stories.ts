// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwCheck } from 'adwaita-clinical/check';
import { AdwDropdown, AdwOption } from 'adwaita-clinical/dropdown';
import { AdwEntry, AdwEntryWrapper, AdwTextArea } from 'adwaita-clinical/entry';
import { AdwActionRow, AdwBoxedList, AdwComboRow, AdwEntryRow } from 'adwaita-clinical/list';
import { AdwFieldset } from './fieldset';
import { AdwFormField } from './form-field';
import { AdwValidationSummary } from './validation-summary';

const atLeastOne: ValidatorFn = (group) =>
  Object.values((group as FormGroup).controls).some((c) => c.value) ? null : { atLeastOne: true };

const imports = [
  ReactiveFormsModule,
  AdwFormField,
  AdwFieldset,
  AdwValidationSummary,
  AdwEntry,
  AdwEntryWrapper,
  AdwTextArea,
  AdwDropdown,
  AdwOption,
  AdwCheck,
  AdwButton,
  AdwBoxedList,
  AdwActionRow,
  AdwComboRow,
  AdwEntryRow,
];

/** Fields with their errors revealed on render, for screenshots of every state. */
@Component({
  selector: 'adw-story-field-states',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 16px">
      <adw-form-field label="Default" description="Help text"><input adw-entry [formControl]="plain" /></adw-form-field>
      <adw-form-field label="Error" [messages]="{ minlength: 'Enter all 10 digits' }">
        <input adw-entry inputmode="tel" [formControl]="phone" />
      </adw-form-field>
      <adw-form-field label="Read only" description="MRN can’t be changed here"><input adw-entry readonly [formControl]="mrn" /></adw-form-field>
      <adw-form-field label="Disabled" description="Locked while the visit is open"><input adw-entry [formControl]="locked" /></adw-form-field>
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
  selector: 'adw-story-summary-form',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form" (ngSubmit)="0" style="display: grid; gap: 16px; max-inline-size: 30rem">
      <adw-validation-summary />
      <adw-form-field label="Phone number" [messages]="{ minlength: 'Phone number isn’t complete' }">
        <input adw-entry inputmode="tel" formControlName="phone" />
      </adw-form-field>
      <adw-form-field label="Preferred pharmacy">
        <adw-dropdown formControlName="pharmacy" placeholder="Choose a pharmacy">
          <adw-option value="w">Walgreens, Broadway E</adw-option>
          <adw-option value="c">CVS, Pike St</adw-option>
        </adw-dropdown>
      </adw-form-field>
      <adw-form-field label="Emergency contact relationship"><input adw-entry formControlName="relationship" /></adw-form-field>
      <adw-form-field label="Preferred name" optional><input adw-entry formControlName="name" /></adw-form-field>
      <div style="display: flex; gap: 12px; justify-content: flex-end">
        <button adw-button type="button" (click)="form.reset()">Reset</button>
        <button adw-button variant="suggested" type="submit">Save</button>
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
  selector: 'adw-story-contact-fieldset',
  imports,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset adw-fieldset legend="Contact preferences" description="Choose at least one." required [formGroup]="prefs"
              [error]="prefs.errors?.['atLeastOne'] ? 'Choose at least one way to be contacted' : null">
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" adw-check formControlName="sms" /> Text message</label>
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" adw-check formControlName="phone" /> Phone call</label>
      <label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" adw-check formControlName="portal" /> Patient portal</label>
    </fieldset>
  `,
})
class ContactFieldset {
  protected readonly prefs = new FormGroup(
    { sms: new FormControl(false), phone: new FormControl(false), portal: new FormControl(false) },
    atLeastOne,
  );
}

const meta: Meta<AdwFormField> = {
  title: 'Controls/Form Field',
  component: AdwFormField,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [...imports, FieldStates, SummaryForm, ContactFieldset] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/form-field` (decision 0061). `adw-form-field` wraps any control with an ' +
          'Angular form control: `label` (linked with `for` or `aria-labelledby`), `description`, `required` (also from ' +
          '`Validators.required`; shows `*` and sets `aria-required`) or `optional`, `messages` per error key ' +
          '(defaults for the built-in validators), `error`, `counter` ("n / max" from `maxlength`), ' +
          '`layout="inline"` (stacks below 30rem). The error replaces the description after the control is left or the ' +
          'form submitted. `fieldset[adw-fieldset]`: native fieldset with `legend`, `description`, group `error` ' +
          '(both linked with `aria-describedby`); native `disabled`. `adw-validation-summary` at the top of a ' +
          'form lists its fields’ errors after a failed submit and takes focus. Harnesses: ' +
          '`adwaita-clinical/form-field/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwFormField>;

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
          <adw-form-field label="Preferred name" description="Shown on the wristband and after-visit summary">
            <input adw-entry [formControl]="name" />
          </adw-form-field>
        </div>
        <div class="card" style="padding: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 16px">
          <adw-form-field label="Phone number" description="Mobile preferred, for appointment texts" [messages]="{ minlength: 'Enter all 10 digits' }">
            <input adw-entry inputmode="tel" [formControl]="phone" />
          </adw-form-field>
          <adw-form-field label="Email" optional description="For portal invitations">
            <input adw-entry type="email" placeholder="name@example.com" [formControl]="email" />
          </adw-form-field>
          <adw-form-field label="Preferred pharmacy" description="Prescriptions are sent here">
            <adw-dropdown [formControl]="pharmacy">
              <adw-option value="w">Walgreens, Broadway E</adw-option>
              <adw-option value="c">CVS, Pike St</adw-option>
            </adw-dropdown>
          </adw-form-field>
          <adw-form-field label="Note to front desk" counter description="Visible to front desk staff only">
            <textarea adw-text-area rows="3" maxlength="200" [formControl]="note"></textarea>
          </adw-form-field>
        </div>
        <div class="card" style="padding: 16px; display: grid; gap: 12px">
          <adw-form-field label="Height" layout="inline">
            <adw-entry-wrapper><input adw-entry inputmode="decimal" [formControl]="height" /><span adwEntryEnd class="dimmed">cm</span></adw-entry-wrapper>
          </adw-form-field>
          <adw-form-field label="Weight" layout="inline">
            <adw-entry-wrapper><input adw-entry inputmode="decimal" [formControl]="weight" /><span adwEntryEnd class="dimmed">kg</span></adw-entry-wrapper>
          </adw-form-field>
        </div>
      </div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px; max-inline-size: 48rem"><div class="card" style="padding: 16px"><adw-story-field-states /></div></div>`,
  }),
};

export const Fieldsets: Story = {
  render: () => ({
    props: { language: new FormControl('es') },
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 24px; max-inline-size: 36rem">
        <fieldset adw-fieldset legend="Contact details" description="How the clinic reaches the patient.">
          <adw-form-field label="Preferred name"><input adw-entry value="Rosa" /></adw-form-field>
          <adw-form-field label="Phone number"><input adw-entry inputmode="tel" /></adw-form-field>
        </fieldset>
        <adw-story-contact-fieldset />
        <fieldset adw-fieldset legend="Visit reminders" description="Sent by the scheduling system.">
          <adw-boxed-list>
            <adw-combo-row title="Reminder 2 days before" [formControl]="language">
              <adw-option value="es">Text message</adw-option>
              <adw-option value="en">Email</adw-option>
            </adw-combo-row>
            <adw-action-row title="Reminder on the day" subtitle="Text message" />
          </adw-boxed-list>
        </fieldset>
        <fieldset adw-fieldset legend="Insurance" disabled>
          <adw-form-field label="Payer"><input adw-entry value="Premera" /></adw-form-field>
          <adw-form-field label="Member ID"><input adw-entry value="XK2290114" /></adw-form-field>
        </fieldset>
      </div>`,
  }),
};

export const ValidationSummary: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px"><adw-story-summary-form /></div>`,
  }),
};
