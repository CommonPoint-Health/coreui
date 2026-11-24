// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Scenario: a patient intake form as a Phase 2 clinical screen would build it,
// only from Phase 1 widgets. Every row is a form control in one FormGroup,
// with validation, a dynamic allergy list (FormArray), an error summary, a
// guard against leaving with unsaved changes and a confirmation toast.
import { DOCUMENT, JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { map, merge } from 'rxjs';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwCalendar } from 'adwaita-clinical/calendar';
import { AdwAlertDialogService } from 'adwaita-clinical/dialog';
import { AdwOption } from 'adwaita-clinical/dropdown';
import { AdwExpander } from 'adwaita-clinical/expander';
import { AdwIcon } from 'adwaita-clinical/icon';
import {
  AdwActionRow,
  AdwButtonRow,
  AdwComboRow,
  AdwEntryRow,
  AdwRowSuffix,
  AdwSpinRow,
  AdwSwitchRow,
} from 'adwaita-clinical/list';
import { AdwHeaderSuffix, AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { AdwTextArea } from 'adwaita-clinical/entry';
import { AdwToastService } from 'adwaita-clinical/toast';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { EventLog } from '../shared/event-log';

/** A date in the past (or today). */
function notInFuture(control: AbstractControl<Date | null>): ValidationErrors | null {
  const v = control.value;
  return v && v.getTime() > Date.now() ? { future: true } : null;
}

/** A medical record number: 4 groups of digits, 0042-7781-55 style, or 6–10 digits. */
const MRN_PATTERN = /^(\d{4}-\d{4}-\d{2}|\d{6,10})$/;

function allergyGroup(substance = '', severe = false) {
  return new FormGroup({
    substance: new FormControl(substance, { nonNullable: true, validators: [Validators.required] }),
    severe: new FormControl(severe, { nonNullable: true }),
  });
}

@Component({
  selector: 'demo-intake-page',
  imports: [
    AdwActionRow,
    AdwButton,
    AdwButtonRow,
    AdwCalendar,
    AdwComboRow,
    AdwEntryRow,
    AdwExpander,
    AdwHeaderSuffix,
    AdwIcon,
    AdwOption,
    AdwPreferencesGroup,
    AdwRowSuffix,
    AdwSpinRow,
    AdwSwitchRow,
    AdwTextArea,
    AdwToggle,
    AdwToggleGroup,
    JsonPipe,
    ReactiveFormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="demo-page" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (submitted() && form.invalid) {
        <div class="card demo-errors" role="alert" tabindex="-1">
          <h2 class="heading"><adw-icon name="dialog-warning-symbolic" /> {{ errors().length }} field(s) need attention</h2>
          <ul>
            @for (e of errors(); track e) {
              <li>{{ e }}</li>
            }
          </ul>
        </div>
      }

      <adw-preferences-group title="Patient" description="Fields marked required are checked on submit">
        <adw-entry-row title="Family name (required)" formControlName="familyName" autocomplete="family-name" />
        <adw-entry-row title="Given name (required)" formControlName="givenName" autocomplete="given-name" />
        <adw-entry-row title="Medical record number (required)" formControlName="mrn" monospace />
        <adw-combo-row title="Sex" formControlName="sex">
          <adw-option value="female">Female</adw-option>
          <adw-option value="male">Male</adw-option>
          <adw-option value="other">Other</adw-option>
          <adw-option value="unknown">Unknown</adw-option>
        </adw-combo-row>
        <adw-action-row title="Date of birth (required)" [subtitle]="dobText()">
          <button adw-button adwRowSuffix flat type="button" (click)="showDob.set(!showDob())" [attr.aria-expanded]="showDob()">
            {{ showDob() ? 'Done' : 'Choose' }}
          </button>
        </adw-action-row>
      </adw-preferences-group>
      @if (showDob()) {
        <adw-calendar formControlName="dob" [max]="today" class="demo-calendar" />
      }

      <adw-preferences-group title="Admission">
        <adw-combo-row title="Ward (required)" enableSearch formControlName="ward">
          <adw-option value="4a">Ward 4A · Cardiology</adw-option>
          <adw-option value="4b">Ward 4B · Cardiology</adw-option>
          <adw-option value="2b">Ward 2B · Oncology</adw-option>
          <adw-option value="icu">Intensive care</adw-option>
        </adw-combo-row>
        <adw-action-row title="Priority">
          <adw-toggle-group adwRowSuffix aria-label="Priority" formControlName="priority">
            <button adw-toggle name="elective">Elective</button>
            <button adw-toggle name="urgent">Urgent</button>
            <button adw-toggle name="emergency">Emergency</button>
          </adw-toggle-group>
        </adw-action-row>
        <adw-spin-row title="Weight" subtitle="kg (1–400)" [min]="0" [max]="500" [step]="0.5" [digits]="1" formControlName="weight" />
        <adw-spin-row title="Height" subtitle="cm (30–250)" [min]="0" [max]="300" formControlName="height" />
        <adw-action-row title="Body mass index" [subtitle]="bmi()" property />
        <adw-switch-row title="Interpreter needed" formControlName="interpreter" />
        <adw-switch-row title="Consent to treatment (required)" subtitle="Signed by the patient or guardian" formControlName="consent" />
      </adw-preferences-group>

      <adw-preferences-group title="Allergies" [description]="allergies.length ? '' : 'No known allergies'" formArrayName="allergies">
        <button adw-button adwHeaderSuffix flat type="button" (click)="addAllergy()">
          <adw-icon name="list-add-symbolic" /> Add
        </button>
        @for (group of allergies.controls; track group; let i = $index) {
          <ng-container [formGroupName]="i">
            <adw-entry-row [title]="'Allergy ' + (i + 1) + ' (required)'" formControlName="substance" />
            <adw-switch-row title="Severe reaction" formControlName="severe" />
            <adw-button-row title="Remove Allergy" variant="destructive" (activated)="removeAllergy(i)" />
          </ng-container>
        }
      </adw-preferences-group>

      <div class="demo-section">
        <label class="heading" for="intake-notes">Notes</label>
        <textarea adw-text-area id="intake-notes" rows="4" formControlName="notes" placeholder="Presenting complaint, history"></textarea>
      </div>

      <div class="demo-row demo-actions">
        <button adw-button flat type="button" (click)="discard()" [disabled]="form.pristine">Discard Changes</button>
        <button adw-button type="button" (click)="fillExample()">Fill Example</button>
        <button adw-button variant="suggested" type="submit">Admit Patient</button>
      </div>

      <adw-expander label="Form state (for testing)">
        <pre class="demo-state">status: {{ status() }} · dirty: {{ form.dirty }} · touched: {{ form.touched }}
{{ value() | json }}</pre>
      </adw-expander>
    </form>
  `,
  styles: `
    .demo-errors { padding: 12px 18px; color: var(--error-color); }
    .demo-errors h2 { display: flex; gap: 6px; align-items: center; margin: 0; }
    .demo-errors ul { margin: 6px 0 0; padding-inline-start: 1.5em; }
    .demo-calendar { justify-self: center; }
    .demo-actions { justify-content: end; }
  `,
})
export class IntakePage {
  private readonly log = inject(EventLog);
  private readonly toasts = inject(AdwToastService);
  private readonly alerts = inject(AdwAlertDialogService);
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  protected readonly today = new Date();
  protected readonly showDob = signal(false);
  protected readonly submitted = signal(false);

  protected readonly form = new FormGroup({
    familyName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    givenName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    mrn: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(MRN_PATTERN)] }),
    sex: new FormControl<string | null>(null),
    dob: new FormControl<Date | null>(null, [Validators.required, notInFuture]),
    ward: new FormControl<string | null>(null, Validators.required),
    priority: new FormControl<string | null>('elective'),
    weight: new FormControl<number | null>(null, [Validators.min(1), Validators.max(400)]),
    height: new FormControl<number | null>(null, [Validators.min(30), Validators.max(250)]),
    interpreter: new FormControl(false, { nonNullable: true }),
    consent: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    allergies: new FormArray([allergyGroup('Penicillin', true)]),
    notes: new FormControl('', { nonNullable: true }),
  });

  protected get allergies(): FormArray<ReturnType<typeof allergyGroup>> {
    return this.form.controls.allergies;
  }

  private readonly changes = toSignal(
    merge(this.form.valueChanges, this.form.statusChanges).pipe(map(() => ({}))),
    { initialValue: {} },
  );
  protected readonly value = computed(() => (this.changes(), this.form.getRawValue()));
  protected readonly status = computed(() => (this.changes(), this.form.status));

  protected readonly dobText = computed(() => {
    const dob = this.value().dob;
    if (!dob) return 'Not set';
    const years = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000));
    return `${new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(dob)} · ${years} years`;
  });

  protected readonly bmi = computed(() => {
    const { weight, height } = this.value();
    if (!weight || !height) return 'Enter weight and height';
    return (weight / (height / 100) ** 2).toFixed(1);
  });

  protected readonly errors = computed(() => {
    this.changes();
    const c = this.form.controls;
    const out: string[] = [];
    if (c.familyName.invalid) out.push('Family name is required.');
    if (c.givenName.invalid) out.push('Given name is required.');
    if (c.mrn.hasError('required')) out.push('Medical record number is required.');
    else if (c.mrn.hasError('pattern')) out.push('Medical record number must look like 0042-7781-55.');
    if (c.dob.hasError('required')) out.push('Date of birth is required.');
    if (c.dob.hasError('future')) out.push('Date of birth cannot be in the future.');
    if (c.ward.invalid) out.push('Choose a ward.');
    if (c.weight.invalid) out.push('Weight must be between 1 and 400 kg.');
    if (c.height.invalid) out.push('Height must be between 30 and 250 cm.');
    if (c.consent.invalid) out.push('Consent to treatment is required.');
    this.allergies.controls.forEach((g, i) => g.invalid && out.push(`Allergy ${i + 1} needs a substance.`));
    return out;
  });

  protected addAllergy(): void {
    this.allergies.push(allergyGroup());
    this.form.markAsDirty();
  }

  protected removeAllergy(i: number): void {
    this.allergies.removeAt(i);
    this.form.markAsDirty();
  }

  protected fillExample(): void {
    this.form.patchValue({
      familyName: 'Lovelace',
      givenName: 'Ada',
      mrn: '0042-7781-55',
      sex: 'female',
      dob: new Date(1990, 11, 10),
      ward: '4b',
      priority: 'urgent',
      weight: 62.5,
      height: 168,
      consent: true,
      notes: 'Chest pain on exertion for two days.',
    });
    this.form.markAsDirty();
  }

  protected async discard(): Promise<void> {
    const response = await this.alerts.choose({
      heading: 'Discard Changes?',
      body: 'Everything entered on this form will be lost.',
      responses: [
        { id: 'keep', label: 'Keep Editing' },
        { id: 'discard', label: 'Discard', appearance: 'destructive' },
      ],
      defaultResponse: 'keep',
      closeResponse: 'keep',
    });
    if (response !== 'discard') return;
    this.form.reset();
    this.allergies.clear();
    this.submitted.set(false);
    this.log.log('Patient Intake', 'form discarded');
  }

  protected submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    this.log.log('Patient Intake', `submit (${this.form.status})`);
    if (this.form.invalid) {
      // The summary renders on the next change detection: focus it then.
      afterNextRender(() => this.doc.querySelector<HTMLElement>('.demo-errors')?.focus(), { injector: this.injector });
      return;
    }
    const { givenName, familyName } = this.form.getRawValue();
    const toast = this.toasts.add({ title: `${givenName} ${familyName} admitted`, buttonLabel: 'Undo' });
    toast.buttonClicked.subscribe(() => {
      this.form.markAsDirty();
      this.log.log('Patient Intake', 'admission undone');
    });
    this.form.markAsPristine();
  }
}
