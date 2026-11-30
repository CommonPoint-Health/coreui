// SPDX-License-Identifier: LGPL-3.0-or-later
//
// The Phase 2a form widgets: form fields and the validation summary, date and
// time entries, chips and tag entry, the multi combo and autocomplete, and the
// file drop zone. Each is bound through a signal and, at the end, through one
// FormGroup, so ControlValueAccessor, disabled and aria-invalid can be checked.
import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import type { CpuiDateRange } from 'commonpoint-health-coreui/calendar';
import { CpuiCheck } from 'commonpoint-health-coreui/check';
import { CpuiChip, CpuiChipSet, CpuiTagEntry } from 'commonpoint-health-coreui/chip';
import { CpuiDateEntry, CpuiDateRangeEntry, CpuiDateTimeEntry, type CpuiDateOverride } from 'commonpoint-health-coreui/date-entry';
import { CpuiDropdown, CpuiMultiCombo, CpuiOption, CpuiOptionSection } from 'commonpoint-health-coreui/dropdown';
import { CpuiEntry } from 'commonpoint-health-coreui/entry';
import { CpuiFileDropZone, formatFileSize, type CpuiFileRejection } from 'commonpoint-health-coreui/file-drop';
import { CpuiFieldset, CpuiFormField, CpuiValidationSummary } from 'commonpoint-health-coreui/form-field';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiActionRow, CpuiBoxedList, CpuiRowSuffix } from 'commonpoint-health-coreui/list';
import { CpuiTimeEntry, type CpuiTimeOverride, type CpuiTimeRange } from 'commonpoint-health-coreui/time-entry';

const atLeastOne: ValidatorFn = (group) =>
  Object.values((group as FormGroup).controls).some((c) => c.value) ? null : { atLeastOne: true };

/** Today at midnight, plus `days`. */
function day(days: number): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** Weekends for the next six months: the clinic is closed. */
function weekends(): CpuiDateRange[] {
  const out: CpuiDateRange[] = [];
  const start = day(0);
  const saturday = new Date(start.getFullYear(), start.getMonth(), start.getDate() + ((6 - start.getDay() + 7) % 7));
  for (let d = saturday; d < day(183); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)) {
    out.push({ start: d, end: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), reason: 'the clinic is closed on weekends' });
  }
  return out;
}

const TEAM: readonly (readonly [string, string, string])[] = [
  ['kim', 'Dr. Dana Kim', 'Physicians'],
  ['osei', 'Dr. Kwame Osei', 'Physicians'],
  ['patel', 'Dr. Priya Patel', 'Physicians'],
  ['nguyen', 'Linh Nguyen, RN', 'Care staff'],
  ['garcia', 'Marco Garcia, RN', 'Care staff'],
  ['smith', 'Jo Smith, PharmD', 'Care staff'],
  ['pool-lab', 'Lab results pool', 'Pools'],
  ['pool-pharmacy', 'Pharmacy pool', 'Pools'],
];

@Component({
  selector: 'demo-forms-page',
  imports: [
    CpuiActionRow,
    CpuiBoxedList,
    CpuiButton,
    CpuiCheck,
    CpuiChip,
    CpuiChipSet,
    CpuiDateEntry,
    CpuiDateRangeEntry,
    CpuiDateTimeEntry,
    CpuiDropdown,
    CpuiEntry,
    CpuiFieldset,
    CpuiFileDropZone,
    CpuiFormField,
    CpuiIcon,
    CpuiMultiCombo,
    CpuiOption,
    CpuiOptionSection,
    CpuiRowSuffix,
    CpuiTagEntry,
    CpuiTimeEntry,
    CpuiValidationSummary,
    JsonPipe,
    ReactiveFormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="fm-fields">
        <h2 class="title-4" id="fm-fields">Form fields</h2>
        <p class="dimmed">Label, hint, required/optional marker, error message and character counter around any control.</p>
        <div class="demo-columns">
          <cpui-form-field label="Given name" description="As on the patient's ID"><input cpui-entry [formControl]="plain" /></cpui-form-field>
          <cpui-form-field label="Phone number" required [messages]="{ minlength: 'Enter all 10 digits' }">
            <input cpui-entry inputmode="tel" [formControl]="phone" />
          </cpui-form-field>
          <cpui-form-field label="Preferred name" optional><input cpui-entry [formControl]="nickname" /></cpui-form-field>
          <cpui-form-field label="MRN" readonly description="Can't be changed here"><input cpui-entry readonly [formControl]="mrn" /></cpui-form-field>
          <cpui-form-field label="Visit" description="Locked while the visit is open"><input cpui-entry [formControl]="locked" /></cpui-form-field>
          <cpui-form-field label="Note to front desk" counter description="Visible to front desk staff only">
            <input cpui-entry maxlength="80" [formControl]="note" />
          </cpui-form-field>
          <cpui-form-field label="Glucose" description="High: above 7.8 mmol/L"><input cpui-entry value="11.2" variant="warning" /></cpui-form-field>
          <cpui-form-field label="Potassium" description="Critical: above 6.0 mmol/L">
            <input cpui-entry value="6.8" variant="critical" />
          </cpui-form-field>
          <cpui-form-field label="Triage" description="Urgent: seen within 30 minutes">
            <cpui-dropdown variant="urgent" [value]="'3'">
              <cpui-option value="1">Resuscitation</cpui-option>
              <cpui-option value="2">Emergent</cpui-option>
              <cpui-option value="3">Urgent</cpui-option>
            </cpui-dropdown>
          </cpui-form-field>
          <cpui-form-field class="demo-wide" label="Inline layout" layout="inline" description="Label beside the control on wide screens">
            <input cpui-entry [formControl]="inline" />
          </cpui-form-field>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fm-summary">
        <h2 class="title-4" id="fm-summary">Validation summary and fieldset</h2>
        <p class="dimmed">Submit with empty fields: the summary appears, takes focus and links to each field.</p>
        <form class="demo-form" [formGroup]="contact" (ngSubmit)="0">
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
          <fieldset cpui-fieldset legend="Contact preferences" description="Choose at least one." required formGroupName="prefs"
                    [error]="contact.controls.prefs.errors?.['atLeastOne'] && contact.controls.prefs.touched ? 'Choose at least one way to be contacted' : null">
            <label class="demo-row"><input type="checkbox" cpui-check formControlName="sms" /> Text message</label>
            <label class="demo-row"><input type="checkbox" cpui-check formControlName="call" /> Phone call</label>
            <label class="demo-row"><input type="checkbox" cpui-check formControlName="portal" /> Patient portal</label>
          </fieldset>
          <div class="demo-row demo-end">
            <button cpui-button type="button" (click)="contact.reset()">Reset</button>
            <button cpui-button variant="suggested" type="submit" (click)="contact.markAllAsTouched()">Save</button>
          </div>
        </form>
      </section>

      <section class="demo-section" aria-labelledby="fm-dates">
        <h2 class="title-4" id="fm-dates">Date and time entries</h2>
        <p class="dimmed">Type, use the arrow keys on a segment, or open the calendar / time list. Weekends are unavailable.</p>
        <div class="demo-columns">
          <cpui-form-field label="Appointment date" description="Weekdays in the next six months">
            <cpui-date-entry [min]="today" [max]="maxDate" [unavailable]="closed" [(value)]="date" />
          </cpui-form-field>
          <cpui-form-field label="Leave of absence" description="Can't start or end on a weekend">
            <cpui-date-range-entry [months]="2" [unavailable]="closed" [(value)]="leave" />
          </cpui-form-field>
          <cpui-form-field label="Procedure start" description="Facility time (America/Los_Angeles)">
            <cpui-date-time-entry timeZone="America/Los_Angeles" facilityTimeZone="America/Los_Angeles" [step]="15" [(value)]="procedure" />
          </cpui-form-field>
          <cpui-form-field label="Same instant, patient's time" description="America/New_York">
            <cpui-date-time-entry timeZone="America/New_York" facilityTimeZone="America/Los_Angeles" [step]="15" [(value)]="procedure" />
          </cpui-form-field>
          <cpui-form-field label="Clinic start time" description="15-minute steps; closed 18:00–07:00">
            <cpui-time-entry [step]="15" [unavailable]="nights" [(value)]="start" />
          </cpui-form-field>
          <cpui-form-field label="24-hour clock"><cpui-time-entry hourCycle="24" [(value)]="start" /></cpui-form-field>
          <cpui-form-field label="Add-on appointment" description="Override allowed: weekends can be booked, and are flagged">
            <cpui-date-entry allowOverride [min]="today" [unavailable]="closed" [(value)]="addOn" (overrideChanged)="addOnOverride.set($event)" />
          </cpui-form-field>
          <cpui-form-field label="After-hours start" description="Override allowed: closed hours can be booked, and are flagged">
            <cpui-time-entry allowOverride [step]="15" [unavailable]="nights" [(value)]="afterHours" (overrideChanged)="afterHoursOverride.set($event)" />
          </cpui-form-field>
        </div>
        <pre class="demo-state" aria-label="Date and time values">date: {{ date()?.toDateString() ?? '–' }}
leave: {{ leave() ? leave()!.start.toDateString() + ' – ' + leave()!.end.toDateString() : '–' }}
procedure (UTC): {{ procedure()?.toISOString() ?? '–' }}
start: {{ start() === null ? '–' : start() + ' min after midnight' }}
add-on: {{ addOn()?.toDateString() ?? '–' }} · overridden: {{ addOnOverride()?.message ?? 'no' }}
after hours: {{ afterHours() ?? '–' }} · overridden: {{ afterHoursOverride()?.message ?? 'no' }}</pre>
      </section>

      <section class="demo-section" aria-labelledby="fm-chips">
        <h2 class="title-4" id="fm-chips">Chips and tag entry</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <span>Static, removable and states</span>
            <cpui-chip-set aria-label="Problems">
              <cpui-chip iconName="calendar-symbolic">Follow-up 2 wk</cpui-chip>
              @for (p of problems(); track p) {
                <cpui-chip removable (removed)="removeProblem(p)">{{ p }}</cpui-chip>
              }
              <cpui-chip invalid iconName="dialog-error-symbolic">Invalid</cpui-chip>
              <cpui-chip variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</cpui-chip>
              <cpui-chip variant="critical" iconName="dialog-error-symbolic">Potassium 6.8</cpui-chip>
              <button cpui-chip disabled>Disabled</button>
            </cpui-chip-set>
            <button cpui-button flat type="button" (click)="problems.set(initialProblems)">Restore</button>
          </div>
          <div class="demo-field">
            <span id="fm-filters">Filters (multiple selection)</span>
            <cpui-chip-set selectionMode="multiple" aria-labelledby="fm-filters" [(value)]="filters">
              <button cpui-chip value="today">Today</button>
              <button cpui-chip value="unsigned">Unsigned</button>
              <button cpui-chip value="mine">My patients</button>
              <button cpui-chip value="abnormal">Abnormal results</button>
            </cpui-chip-set>
            <span class="caption dimmed">{{ filters() | json }}</span>
          </div>
          <div class="demo-field">
            <span id="fm-range">Time range (single selection)</span>
            <cpui-chip-set selectionMode="single" aria-labelledby="fm-range" [(value)]="period">
              <button cpui-chip value="24h">24 h</button>
              <button cpui-chip value="7d">7 days</button>
              <button cpui-chip value="30d">30 days</button>
            </cpui-chip-set>
            <span class="caption dimmed">{{ period() }}</span>
          </div>
          <cpui-form-field label="Allergies" description="Enter or comma adds a tag; Backspace removes the last">
            <cpui-tag-entry placeholder="Add an allergy" [(value)]="allergies" />
          </cpui-form-field>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fm-combo">
        <h2 class="title-4" id="fm-combo">Multi combo and autocomplete</h2>
        <div class="demo-columns">
          <cpui-form-field label="Care team">
            <cpui-multi-combo placeholder="Add clinicians" [(value)]="team">
              @for (group of ['Physicians', 'Care staff', 'Pools']; track group) {
                <cpui-option-section [title]="group">
                  @for (m of teamIn(group); track m[0]) {
                    <cpui-option [value]="m[0]" [iconName]="m[2] === 'Pools' ? 'group-symbolic' : null">{{ m[1] }}</cpui-option>
                  }
                </cpui-option-section>
              }
            </cpui-multi-combo>
          </cpui-form-field>
          <cpui-form-field label="Medication" description="Type to filter">
            <cpui-dropdown autocomplete [(value)]="drug">
              @for (d of drugs; track d) {
                <cpui-option [value]="d">{{ d }}</cpui-option>
              }
            </cpui-dropdown>
          </cpui-form-field>
        </div>
        <p class="caption dimmed">Team: {{ team().join(', ') || '–' }} · Medication: {{ drug() ?? '–' }}</p>
      </section>

      <section class="demo-section" aria-labelledby="fm-files">
        <h2 class="title-4" id="fm-files">File drop zone</h2>
        <cpui-file-drop-zone title="Drop scanned documents here" description="PDF, JPEG or PNG, up to 5 MB each"
                            accept=".pdf,.jpg,.jpeg,.png" [maxSize]="5e6" [(value)]="files"
                            (rejected)="rejections.set($event)" />
        @if (files().length || rejections().length) {
          <cpui-boxed-list>
            @for (file of files(); track file) {
              <cpui-action-row [title]="file.name" [subtitle]="size(file.size)" iconName="paper-sheet-symbolic">
                <button cpui-button flat cpuiRowSuffix [attr.aria-label]="'Remove ' + file.name" (click)="removeFile(file)">
                  <cpui-icon name="user-trash-symbolic" />
                </button>
              </cpui-action-row>
            }
            @for (r of rejections(); track r.file) {
              <cpui-action-row [title]="r.file.name" [subtitle]="r.message" iconName="dialog-error-symbolic" />
            }
          </cpui-boxed-list>
        }
        <cpui-boxed-list>
          <cpui-action-row title="Insurance card" subtitle="Compact drop zone in a row">
            <cpui-file-drop-zone cpuiRowSuffix compact title="Insurance card" accept="image/*,.pdf" [multiple]="false" />
          </cpui-action-row>
        </cpui-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="fm-forms">
        <h2 class="title-4" id="fm-forms">Angular forms (ControlValueAccessor)</h2>
        <p class="dimmed">
          The same widgets driven by a FormGroup. Required controls show aria-invalid once touched. Toggle
          "Disable all" to check that disabled state comes through from forms.
        </p>
        <form class="demo-columns" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
          <cpui-form-field label="Date" required><cpui-date-entry formControlName="date" /></cpui-form-field>
          <cpui-form-field label="Date range" required><cpui-date-range-entry formControlName="range" /></cpui-form-field>
          <cpui-form-field label="Date and time" required>
            <cpui-date-time-entry timeZone="America/Chicago" formControlName="dateTime" />
          </cpui-form-field>
          <cpui-form-field label="Time" required><cpui-time-entry formControlName="time" /></cpui-form-field>
          <cpui-form-field label="Tags"><cpui-tag-entry formControlName="tags" /></cpui-form-field>
          <div class="demo-field">
            <span id="fm-f-chips">Chip set</span>
            <cpui-chip-set selectionMode="multiple" aria-labelledby="fm-f-chips" formControlName="chips">
              <button cpui-chip value="a">Alpha</button>
              <button cpui-chip value="b">Beta</button>
              <button cpui-chip value="c">Gamma</button>
            </cpui-chip-set>
          </div>
          <cpui-form-field label="Care team" required>
            <cpui-multi-combo formControlName="team">
              @for (m of teamList; track m[0]) {
                <cpui-option [value]="m[0]" [iconName]="m[2] === 'Pools' ? 'group-symbolic' : null">{{ m[1] }}</cpui-option>
              }
            </cpui-multi-combo>
          </cpui-form-field>
          <div class="demo-field demo-wide">
            <span>Attachments</span>
            <cpui-file-drop-zone compact formControlName="files" />
          </div>
          <div class="demo-row demo-wide">
            <button cpui-button variant="suggested" type="submit">Submit</button>
            <button cpui-button type="button" (click)="form.markAllAsTouched()">Mark All Touched</button>
            <button cpui-button type="button" (click)="toggleDisabled()">{{ form.disabled ? 'Enable All' : 'Disable All' }}</button>
            <button cpui-button flat type="button" (click)="form.reset()">Reset</button>
          </div>
        </form>
        <pre class="demo-state" aria-label="Form state">status: {{ status() }}
{{ formValue() | json }}</pre>
      </section>
    </div>
  `,
  styles: `
    .demo-wide {
      grid-column: 1 / -1;
    }
    .demo-form {
      display: grid;
      gap: 16px;
      max-inline-size: 32rem;
    }
    .demo-end {
      justify-content: flex-end;
    }
  `,
})
export class FormsPage {
  private readonly locale = inject(LOCALE_ID);

  // Form fields
  protected readonly plain = new FormControl('Rosa');
  protected readonly phone = new FormControl('(206) 555-01', [Validators.required, Validators.minLength(14)]);
  protected readonly nickname = new FormControl('');
  protected readonly mrn = new FormControl('100482');
  protected readonly locked = new FormControl({ value: '2026-11-24 office visit', disabled: true });
  protected readonly note = new FormControl('Patient prefers afternoon calls');
  protected readonly inline = new FormControl('');

  // Validation summary
  protected readonly contact = new FormGroup({
    phone: new FormControl('', [Validators.required, Validators.minLength(10)]),
    pharmacy: new FormControl<string | null>(null, Validators.required),
    prefs: new FormGroup(
      { sms: new FormControl(false), call: new FormControl(false), portal: new FormControl(false) },
      atLeastOne,
    ),
  });

  // Dates and times
  protected readonly today = day(0);
  protected readonly maxDate = day(183);
  protected readonly closed = weekends();
  protected readonly nights: CpuiTimeRange[] = [{ start: 18 * 60, end: 7 * 60, reason: 'the clinic is closed' }];
  protected readonly date = signal<Date | null>(null);
  protected readonly leave = signal<CpuiDateRange | null>(null);
  protected readonly procedure = signal<Date | null>(new Date());
  protected readonly start = signal<number | null>(9 * 60 + 30);
  protected readonly addOn = signal<Date | null>(null);
  protected readonly addOnOverride = signal<CpuiDateOverride | null>(null);
  protected readonly afterHours = signal<number | null>(19 * 60);
  protected readonly afterHoursOverride = signal<CpuiTimeOverride | null>(null);

  // Chips
  protected readonly initialProblems = ['Hypertension', 'Type 2 diabetes', 'Asthma'];
  protected readonly problems = signal(this.initialProblems);
  protected readonly filters = signal<unknown>(['today']);
  protected readonly period = signal<unknown>('7d');
  protected readonly allergies = signal<string[]>(['penicillin', 'latex']);

  // Combos
  protected readonly teamList = TEAM;
  protected readonly team = signal<string[]>(['kim']);
  protected readonly drug = signal<string | null>(null);
  protected readonly drugs = [
    'Amoxicillin', 'Atorvastatin', 'Enoxaparin', 'Furosemide', 'Heparin', 'Insulin glargine',
    'Lisinopril', 'Metformin', 'Metoprolol', 'Morphine', 'Omeprazole', 'Paracetamol', 'Warfarin',
  ];

  // Files
  protected readonly files = signal<File[]>([]);
  protected readonly rejections = signal<CpuiFileRejection[]>([]);

  // Angular forms
  protected readonly form = new FormGroup({
    date: new FormControl<Date | null>(null, Validators.required),
    range: new FormControl<CpuiDateRange | null>(null, Validators.required),
    dateTime: new FormControl<Date | null>(null, Validators.required),
    time: new FormControl<number | null>(null, Validators.required),
    tags: new FormControl<string[]>([], { nonNullable: true }),
    chips: new FormControl<unknown>(['a']),
    team: new FormControl<string[]>([], { nonNullable: true, validators: [Validators.required] }),
    files: new FormControl<File[]>([], { nonNullable: true }),
  });
  protected readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  protected readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  constructor() {
    this.phone.markAsTouched();
  }

  protected teamIn(group: string): (readonly [string, string, string])[] {
    return TEAM.filter((m) => m[2] === group);
  }

  protected removeProblem(p: string): void {
    this.problems.update((list) => list.filter((x) => x !== p));
  }

  protected removeFile(file: File): void {
    this.files.update((list) => list.filter((f) => f !== file));
  }

  protected size(bytes: number): string {
    return formatFileSize(bytes, this.locale);
  }

  protected toggleDisabled(): void {
    if (this.form.disabled) this.form.enable();
    else this.form.disable();
  }
}
