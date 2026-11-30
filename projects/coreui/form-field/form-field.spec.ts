// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiEntry } from 'commonpoint-health-coreui/entry';
import { CpuiTimeEntry } from 'commonpoint-health-coreui/time-entry';
import { CpuiTagEntry } from 'commonpoint-health-coreui/chip';
import { CpuiDropdown, CpuiMultiCombo, CpuiOption } from 'commonpoint-health-coreui/dropdown';
import { CpuiFieldset } from './fieldset';
import { CpuiFormField } from './form-field';
import { CpuiValidationSummary } from './validation-summary';
import { CpuiFieldsetHarness, CpuiFormFieldHarness, CpuiValidationSummaryHarness } from './testing/form-field-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CpuiFormField, CpuiFieldset, CpuiValidationSummary, CpuiEntry, CpuiDropdown, CpuiOption],
  template: `
    <form [formGroup]="form" (ngSubmit)="saved = true">
      <cpui-validation-summary />
      <cpui-form-field label="Phone number" description="Mobile preferred" [messages]="{ minlength: 'Enter all 10 digits' }">
        <input cpui-entry formControlName="phone" />
      </cpui-form-field>
      <cpui-form-field label="Email" optional>
        <input cpui-entry type="email" formControlName="email" />
      </cpui-form-field>
      <cpui-form-field label="Pharmacy">
        <cpui-dropdown formControlName="pharmacy">
          <cpui-option value="w">Walgreens</cpui-option>
        </cpui-dropdown>
      </cpui-form-field>
      <cpui-form-field label="Note" counter>
        <input cpui-entry maxlength="20" formControlName="note" />
      </cpui-form-field>
      <fieldset cpui-fieldset legend="Contact" description="Choose at least one." [error]="groupError">
        <label><input type="checkbox" /> Text message</label>
      </fieldset>
      <button type="submit">Save</button>
    </form>
  `,
})
class Host {
  saved = false;
  groupError: string | null = 'Choose at least one way to be contacted';
  readonly form = new FormGroup({
    phone: new FormControl('', [Validators.required, Validators.minLength(10)]),
    email: new FormControl('', Validators.email),
    pharmacy: new FormControl<string | null>(null, Validators.required),
    note: new FormControl('hello'),
  });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiFormField, CpuiTagEntry, CpuiMultiCombo, CpuiOption],
  template: `
    <cpui-form-field label="Allergies"><cpui-tag-entry [value]="['latex', 'penicillin']" /></cpui-form-field>
    <cpui-form-field label="Care team">
      <cpui-multi-combo [value]="['kim']">
        <cpui-option value="kim">Dr. Kim</cpui-option>
        <cpui-option value="osei">Dr. Osei</cpui-option>
      </cpui-multi-combo>
    </cpui-form-field>
  `,
})
class ChipsHost {}

describe('CpuiFormField', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, loader, el };
  }

  it('labels the control and describes it with the description', async () => {
    const { loader, el } = setup();
    const phone = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Phone number' }));
    const input = el.querySelector('input[formcontrolname="phone"]') as HTMLInputElement;
    expect(await phone.getLabelFor()).toBe(input.id);
    expect(await phone.isRequired()).toBe(true);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(await phone.getDescription()).toBe('Mobile preferred');
    const descriptionId = el.querySelector('.message.description')?.id;
    expect(input.getAttribute('aria-describedby')).toContain(descriptionId);
    const email = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Email' }));
    expect(await email.isOptional()).toBe(true);
  });

  it('labels a dropdown through its combobox button', async () => {
    const { loader, el } = setup();
    const field = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Pharmacy' }));
    const button = el.querySelector('cpui-dropdown button[role="combobox"]') as HTMLElement;
    expect(await field.getLabelFor()).toBe(button.id);
    expect(button.getAttribute('aria-required')).toBe('true');
  });

  it('labels the text input of a tag entry or multi combo, not a chip before it', async () => {
    const fixture = TestBed.createComponent(ChipsHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const tags = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Allergies' }));
    const tagInput = el.querySelector('cpui-tag-entry input') as HTMLInputElement;
    expect(el.querySelectorAll('cpui-tag-entry .cpui-chip').length).toBe(2);
    expect(await tags.getLabelFor()).toBe(tagInput.id);
    const team = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Care team' }));
    const combo = el.querySelector('cpui-multi-combo [role="combobox"]') as HTMLElement;
    expect(el.querySelectorAll('cpui-multi-combo .cpui-chip').length).toBeGreaterThan(0);
    expect(await team.getLabelFor()).toBe(combo.id);
  });

  it('shows the error after the control is left, and clears it when valid', async () => {
    const { loader, host, fixture, el } = setup();
    const phone = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Phone number' }));
    const input = el.querySelector('input[formcontrolname="phone"]') as HTMLInputElement;
    host.form.controls.phone.setValue('20655501');
    expect(await phone.getError()).toBeNull();
    host.form.controls.phone.markAsTouched();
    fixture.detectChanges();
    expect(await phone.getError()).toBe('Enter all 10 digits');
    expect(await phone.getDescription()).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(el.querySelector('.message.error')?.id);
    host.form.controls.phone.setValue('2065550123');
    fixture.detectChanges();
    expect(await phone.getError()).toBeNull();
  });

  it('counts characters against maxlength', async () => {
    const { loader } = setup();
    const note = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Note' }));
    expect(await note.getCounter()).toBe('5 / 20');
  });

  it('dims with a disabled control', async () => {
    const { loader, host, fixture } = setup();
    host.form.controls.email.disable();
    fixture.detectChanges();
    const email = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Email' }));
    expect(await email.isDisabled()).toBe(true);
  });
});

describe('CpuiFieldset', () => {
  it('links its description and group error', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const set = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiFieldsetHarness);
    expect(await set.getLegend()).toBe('Contact');
    expect(await set.getError()).toBe('Choose at least one way to be contacted');
    const ids = (await set.getDescribedBy())?.split(' ') ?? [];
    expect(ids.length).toBe(2);
  });
});

describe('CpuiValidationSummary', () => {
  it('appears on a failed submit, focuses itself and links to the fields', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const summary = await loader.getHarness(CpuiValidationSummaryHarness);
    expect(await summary.isShown()).toBe(false);
    (fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await summary.isShown()).toBe(true);
    expect(await summary.isFocused()).toBe(true);
    expect(await summary.getHeading()).toBe('2 fields need attention');
    expect(await summary.getItems()).toEqual(['Phone number is required', 'Pharmacy is required']);
    await summary.followItem(1);
    const button = fixture.nativeElement.querySelector('cpui-dropdown button[role="combobox"]') as HTMLElement;
    expect(document.activeElement).toBe(button);
    const phone = await loader.getHarness(CpuiFormFieldHarness.with({ label: 'Phone number' }));
    expect(await phone.getError()).toBe('Phone number is required');
  });

  it('updates as fields are fixed and says when all are complete', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const summary = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiValidationSummaryHarness);
    (fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    host.form.controls.phone.setValue('2065550');
    fixture.detectChanges();
    expect(await summary.getItems()).toEqual(['Phone number: Enter all 10 digits', 'Pharmacy is required']);
    host.form.controls.phone.setValue('2065550123');
    host.form.controls.pharmacy.setValue('w');
    fixture.detectChanges();
    expect(await summary.getHeading()).toBe('All fields are complete');
  });
});

describe('CpuiFormField override without Angular forms (decision 0070)', () => {
  @Component({
    imports: [CpuiFormField, CpuiTimeEntry],
    template: `
      <cpui-form-field label="Start time">
        <cpui-time-entry allowOverride [unavailable]="lunch" [(value)]="time" />
      </cpui-form-field>`,
  })
  class ValueHost {
    readonly lunch = [{ start: 720, end: 780 }];
    readonly time = signal<number | null>(735);
  }

  it('offers the override for a control bound with [(value)]', async () => {
    const fixture = TestBed.createComponent(ValueHost);
    fixture.detectChanges();
    const field = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiFormFieldHarness);
    expect(await field.getError()).toMatch(/is unavailable$/);
    expect(await field.canOverride()).toBe(true);
    await field.override();
    expect(await field.getError()).toBeNull();
    expect(await field.getOverrideWarning()).toMatch(/^Overriding: .* is unavailable$/);
  });
});
