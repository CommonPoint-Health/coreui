// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwTimeEntry } from 'adwaita-clinical/time-entry';
import { AdwTagEntry } from 'adwaita-clinical/chip';
import { AdwDropdown, AdwMultiCombo, AdwOption } from 'adwaita-clinical/dropdown';
import { AdwFieldset } from './fieldset';
import { AdwFormField } from './form-field';
import { AdwValidationSummary } from './validation-summary';
import { AdwFieldsetHarness, AdwFormFieldHarness, AdwValidationSummaryHarness } from './testing/form-field-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, AdwFormField, AdwFieldset, AdwValidationSummary, AdwEntry, AdwDropdown, AdwOption],
  template: `
    <form [formGroup]="form" (ngSubmit)="saved = true">
      <adw-validation-summary />
      <adw-form-field label="Phone number" description="Mobile preferred" [messages]="{ minlength: 'Enter all 10 digits' }">
        <input adw-entry formControlName="phone" />
      </adw-form-field>
      <adw-form-field label="Email" optional>
        <input adw-entry type="email" formControlName="email" />
      </adw-form-field>
      <adw-form-field label="Pharmacy">
        <adw-dropdown formControlName="pharmacy">
          <adw-option value="w">Walgreens</adw-option>
        </adw-dropdown>
      </adw-form-field>
      <adw-form-field label="Note" counter>
        <input adw-entry maxlength="20" formControlName="note" />
      </adw-form-field>
      <fieldset adw-fieldset legend="Contact" description="Choose at least one." [error]="groupError">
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
  imports: [AdwFormField, AdwTagEntry, AdwMultiCombo, AdwOption],
  template: `
    <adw-form-field label="Allergies"><adw-tag-entry [value]="['latex', 'penicillin']" /></adw-form-field>
    <adw-form-field label="Care team">
      <adw-multi-combo [value]="['kim']">
        <adw-option value="kim">Dr. Kim</adw-option>
        <adw-option value="osei">Dr. Osei</adw-option>
      </adw-multi-combo>
    </adw-form-field>
  `,
})
class ChipsHost {}

describe('AdwFormField', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, loader, el };
  }

  it('labels the control and describes it with the description', async () => {
    const { loader, el } = setup();
    const phone = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Phone number' }));
    const input = el.querySelector('input[formcontrolname="phone"]') as HTMLInputElement;
    expect(await phone.getLabelFor()).toBe(input.id);
    expect(await phone.isRequired()).toBe(true);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(await phone.getDescription()).toBe('Mobile preferred');
    const descriptionId = el.querySelector('.message.description')?.id;
    expect(input.getAttribute('aria-describedby')).toContain(descriptionId);
    const email = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Email' }));
    expect(await email.isOptional()).toBe(true);
  });

  it('labels a dropdown through its combobox button', async () => {
    const { loader, el } = setup();
    const field = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Pharmacy' }));
    const button = el.querySelector('adw-dropdown button[role="combobox"]') as HTMLElement;
    expect(await field.getLabelFor()).toBe(button.id);
    expect(button.getAttribute('aria-required')).toBe('true');
  });

  it('labels the text input of a tag entry or multi combo, not a chip before it', async () => {
    const fixture = TestBed.createComponent(ChipsHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const tags = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Allergies' }));
    const tagInput = el.querySelector('adw-tag-entry input') as HTMLInputElement;
    expect(el.querySelectorAll('adw-tag-entry .adw-chip').length).toBe(2);
    expect(await tags.getLabelFor()).toBe(tagInput.id);
    const team = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Care team' }));
    const combo = el.querySelector('adw-multi-combo [role="combobox"]') as HTMLElement;
    expect(el.querySelectorAll('adw-multi-combo .adw-chip').length).toBeGreaterThan(0);
    expect(await team.getLabelFor()).toBe(combo.id);
  });

  it('shows the error after the control is left, and clears it when valid', async () => {
    const { loader, host, fixture, el } = setup();
    const phone = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Phone number' }));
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
    const note = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Note' }));
    expect(await note.getCounter()).toBe('5 / 20');
  });

  it('dims with a disabled control', async () => {
    const { loader, host, fixture } = setup();
    host.form.controls.email.disable();
    fixture.detectChanges();
    const email = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Email' }));
    expect(await email.isDisabled()).toBe(true);
  });
});

describe('AdwFieldset', () => {
  it('links its description and group error', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const set = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwFieldsetHarness);
    expect(await set.getLegend()).toBe('Contact');
    expect(await set.getError()).toBe('Choose at least one way to be contacted');
    const ids = (await set.getDescribedBy())?.split(' ') ?? [];
    expect(ids.length).toBe(2);
  });
});

describe('AdwValidationSummary', () => {
  it('appears on a failed submit, focuses itself and links to the fields', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const summary = await loader.getHarness(AdwValidationSummaryHarness);
    expect(await summary.isShown()).toBe(false);
    (fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await summary.isShown()).toBe(true);
    expect(await summary.isFocused()).toBe(true);
    expect(await summary.getHeading()).toBe('2 fields need attention');
    expect(await summary.getItems()).toEqual(['Phone number is required', 'Pharmacy is required']);
    await summary.followItem(1);
    const button = fixture.nativeElement.querySelector('adw-dropdown button[role="combobox"]') as HTMLElement;
    expect(document.activeElement).toBe(button);
    const phone = await loader.getHarness(AdwFormFieldHarness.with({ label: 'Phone number' }));
    expect(await phone.getError()).toBe('Phone number is required');
  });

  it('updates as fields are fixed and says when all are complete', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const summary = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwValidationSummaryHarness);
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

describe('AdwFormField override without Angular forms (decision 0070)', () => {
  @Component({
    imports: [AdwFormField, AdwTimeEntry],
    template: `
      <adw-form-field label="Start time">
        <adw-time-entry allowOverride [unavailable]="lunch" [(value)]="time" />
      </adw-form-field>`,
  })
  class ValueHost {
    readonly lunch = [{ start: 720, end: 780 }];
    readonly time = signal<number | null>(735);
  }

  it('offers the override for a control bound with [(value)]', async () => {
    const fixture = TestBed.createComponent(ValueHost);
    fixture.detectChanges();
    const field = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwFormFieldHarness);
    expect(await field.getError()).toMatch(/is unavailable$/);
    expect(await field.canOverride()).toBe(true);
    await field.override();
    expect(await field.getError()).toBeNull();
    expect(await field.getOverrideWarning()).toMatch(/^Overriding: .* is unavailable$/);
  });
});
