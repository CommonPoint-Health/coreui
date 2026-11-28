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
import { AdwButton } from 'adwaita-clinical/button';
import type { AdwDateRange } from 'adwaita-clinical/calendar';
import { AdwCheck } from 'adwaita-clinical/check';
import { AdwChip, AdwChipSet, AdwTagEntry } from 'adwaita-clinical/chip';
import { AdwDateEntry, AdwDateRangeEntry, AdwDateTimeEntry, type AdwDateOverride } from 'adwaita-clinical/date-entry';
import { AdwDropdown, AdwMultiCombo, AdwOption, AdwOptionSection } from 'adwaita-clinical/dropdown';
import { AdwEntry } from 'adwaita-clinical/entry';
import { AdwFileDropZone, formatFileSize, type AdwFileRejection } from 'adwaita-clinical/file-drop';
import { AdwFieldset, AdwFormField, AdwValidationSummary } from 'adwaita-clinical/form-field';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRow, AdwBoxedList, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwTimeEntry, type AdwTimeOverride, type AdwTimeRange } from 'adwaita-clinical/time-entry';

const atLeastOne: ValidatorFn = (group) =>
  Object.values((group as FormGroup).controls).some((c) => c.value) ? null : { atLeastOne: true };

/** Today at midnight, plus `days`. */
function day(days: number): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** Weekends for the next six months: the clinic is closed. */
function weekends(): AdwDateRange[] {
  const out: AdwDateRange[] = [];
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
    AdwActionRow,
    AdwBoxedList,
    AdwButton,
    AdwCheck,
    AdwChip,
    AdwChipSet,
    AdwDateEntry,
    AdwDateRangeEntry,
    AdwDateTimeEntry,
    AdwDropdown,
    AdwEntry,
    AdwFieldset,
    AdwFileDropZone,
    AdwFormField,
    AdwIcon,
    AdwMultiCombo,
    AdwOption,
    AdwOptionSection,
    AdwRowSuffix,
    AdwTagEntry,
    AdwTimeEntry,
    AdwValidationSummary,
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
          <adw-form-field label="Given name" description="As on the patient's ID"><input adw-entry [formControl]="plain" /></adw-form-field>
          <adw-form-field label="Phone number" required [messages]="{ minlength: 'Enter all 10 digits' }">
            <input adw-entry inputmode="tel" [formControl]="phone" />
          </adw-form-field>
          <adw-form-field label="Preferred name" optional><input adw-entry [formControl]="nickname" /></adw-form-field>
          <adw-form-field label="MRN" readonly description="Can't be changed here"><input adw-entry readonly [formControl]="mrn" /></adw-form-field>
          <adw-form-field label="Visit" description="Locked while the visit is open"><input adw-entry [formControl]="locked" /></adw-form-field>
          <adw-form-field label="Note to front desk" counter description="Visible to front desk staff only">
            <input adw-entry maxlength="80" [formControl]="note" />
          </adw-form-field>
          <adw-form-field label="Glucose" description="High: above 7.8 mmol/L"><input adw-entry value="11.2" variant="warning" /></adw-form-field>
          <adw-form-field label="Potassium" description="Critical: above 6.0 mmol/L">
            <input adw-entry value="6.8" variant="critical" />
          </adw-form-field>
          <adw-form-field label="Triage" description="Urgent: seen within 30 minutes">
            <adw-dropdown variant="urgent" [value]="'3'">
              <adw-option value="1">Resuscitation</adw-option>
              <adw-option value="2">Emergent</adw-option>
              <adw-option value="3">Urgent</adw-option>
            </adw-dropdown>
          </adw-form-field>
          <adw-form-field class="demo-wide" label="Inline layout" layout="inline" description="Label beside the control on wide screens">
            <input adw-entry [formControl]="inline" />
          </adw-form-field>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fm-summary">
        <h2 class="title-4" id="fm-summary">Validation summary and fieldset</h2>
        <p class="dimmed">Submit with empty fields: the summary appears, takes focus and links to each field.</p>
        <form class="demo-form" [formGroup]="contact" (ngSubmit)="0">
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
          <fieldset adw-fieldset legend="Contact preferences" description="Choose at least one." required formGroupName="prefs"
                    [error]="contact.controls.prefs.errors?.['atLeastOne'] && contact.controls.prefs.touched ? 'Choose at least one way to be contacted' : null">
            <label class="demo-row"><input type="checkbox" adw-check formControlName="sms" /> Text message</label>
            <label class="demo-row"><input type="checkbox" adw-check formControlName="call" /> Phone call</label>
            <label class="demo-row"><input type="checkbox" adw-check formControlName="portal" /> Patient portal</label>
          </fieldset>
          <div class="demo-row demo-end">
            <button adw-button type="button" (click)="contact.reset()">Reset</button>
            <button adw-button variant="suggested" type="submit" (click)="contact.markAllAsTouched()">Save</button>
          </div>
        </form>
      </section>

      <section class="demo-section" aria-labelledby="fm-dates">
        <h2 class="title-4" id="fm-dates">Date and time entries</h2>
        <p class="dimmed">Type, use the arrow keys on a segment, or open the calendar / time list. Weekends are unavailable.</p>
        <div class="demo-columns">
          <adw-form-field label="Appointment date" description="Weekdays in the next six months">
            <adw-date-entry [min]="today" [max]="maxDate" [unavailable]="closed" [(value)]="date" />
          </adw-form-field>
          <adw-form-field label="Leave of absence" description="Can't start or end on a weekend">
            <adw-date-range-entry [months]="2" [unavailable]="closed" [(value)]="leave" />
          </adw-form-field>
          <adw-form-field label="Procedure start" description="Facility time (America/Los_Angeles)">
            <adw-date-time-entry timeZone="America/Los_Angeles" facilityTimeZone="America/Los_Angeles" [step]="15" [(value)]="procedure" />
          </adw-form-field>
          <adw-form-field label="Same instant, patient's time" description="America/New_York">
            <adw-date-time-entry timeZone="America/New_York" facilityTimeZone="America/Los_Angeles" [step]="15" [(value)]="procedure" />
          </adw-form-field>
          <adw-form-field label="Clinic start time" description="15-minute steps; closed 18:00–07:00">
            <adw-time-entry [step]="15" [unavailable]="nights" [(value)]="start" />
          </adw-form-field>
          <adw-form-field label="24-hour clock"><adw-time-entry hourCycle="24" [(value)]="start" /></adw-form-field>
          <adw-form-field label="Add-on appointment" description="Override allowed: weekends can be booked, and are flagged">
            <adw-date-entry allowOverride [min]="today" [unavailable]="closed" [(value)]="addOn" (overrideChanged)="addOnOverride.set($event)" />
          </adw-form-field>
          <adw-form-field label="After-hours start" description="Override allowed: closed hours can be booked, and are flagged">
            <adw-time-entry allowOverride [step]="15" [unavailable]="nights" [(value)]="afterHours" (overrideChanged)="afterHoursOverride.set($event)" />
          </adw-form-field>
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
            <adw-chip-set aria-label="Problems">
              <adw-chip iconName="calendar-symbolic">Follow-up 2 wk</adw-chip>
              @for (p of problems(); track p) {
                <adw-chip removable (removed)="removeProblem(p)">{{ p }}</adw-chip>
              }
              <adw-chip invalid iconName="dialog-error-symbolic">Invalid</adw-chip>
              <adw-chip variant="urgent" iconName="alarm-clock-symbolic">Due in 1 hour</adw-chip>
              <adw-chip variant="critical" iconName="dialog-error-symbolic">Potassium 6.8</adw-chip>
              <button adw-chip disabled>Disabled</button>
            </adw-chip-set>
            <button adw-button flat type="button" (click)="problems.set(initialProblems)">Restore</button>
          </div>
          <div class="demo-field">
            <span id="fm-filters">Filters (multiple selection)</span>
            <adw-chip-set selectionMode="multiple" aria-labelledby="fm-filters" [(value)]="filters">
              <button adw-chip value="today">Today</button>
              <button adw-chip value="unsigned">Unsigned</button>
              <button adw-chip value="mine">My patients</button>
              <button adw-chip value="abnormal">Abnormal results</button>
            </adw-chip-set>
            <span class="caption dimmed">{{ filters() | json }}</span>
          </div>
          <div class="demo-field">
            <span id="fm-range">Time range (single selection)</span>
            <adw-chip-set selectionMode="single" aria-labelledby="fm-range" [(value)]="period">
              <button adw-chip value="24h">24 h</button>
              <button adw-chip value="7d">7 days</button>
              <button adw-chip value="30d">30 days</button>
            </adw-chip-set>
            <span class="caption dimmed">{{ period() }}</span>
          </div>
          <adw-form-field label="Allergies" description="Enter or comma adds a tag; Backspace removes the last">
            <adw-tag-entry placeholder="Add an allergy" [(value)]="allergies" />
          </adw-form-field>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="fm-combo">
        <h2 class="title-4" id="fm-combo">Multi combo and autocomplete</h2>
        <div class="demo-columns">
          <adw-form-field label="Care team">
            <adw-multi-combo placeholder="Add clinicians" [(value)]="team">
              @for (group of ['Physicians', 'Care staff', 'Pools']; track group) {
                <adw-option-section [title]="group">
                  @for (m of teamIn(group); track m[0]) {
                    <adw-option [value]="m[0]" [iconName]="m[2] === 'Pools' ? 'group-symbolic' : null">{{ m[1] }}</adw-option>
                  }
                </adw-option-section>
              }
            </adw-multi-combo>
          </adw-form-field>
          <adw-form-field label="Medication" description="Type to filter">
            <adw-dropdown autocomplete [(value)]="drug">
              @for (d of drugs; track d) {
                <adw-option [value]="d">{{ d }}</adw-option>
              }
            </adw-dropdown>
          </adw-form-field>
        </div>
        <p class="caption dimmed">Team: {{ team().join(', ') || '–' }} · Medication: {{ drug() ?? '–' }}</p>
      </section>

      <section class="demo-section" aria-labelledby="fm-files">
        <h2 class="title-4" id="fm-files">File drop zone</h2>
        <adw-file-drop-zone title="Drop scanned documents here" description="PDF, JPEG or PNG, up to 5 MB each"
                            accept=".pdf,.jpg,.jpeg,.png" [maxSize]="5e6" [(value)]="files"
                            (rejected)="rejections.set($event)" />
        @if (files().length || rejections().length) {
          <adw-boxed-list>
            @for (file of files(); track file) {
              <adw-action-row [title]="file.name" [subtitle]="size(file.size)" iconName="paper-sheet-symbolic">
                <button adw-button flat adwRowSuffix [attr.aria-label]="'Remove ' + file.name" (click)="removeFile(file)">
                  <adw-icon name="user-trash-symbolic" />
                </button>
              </adw-action-row>
            }
            @for (r of rejections(); track r.file) {
              <adw-action-row [title]="r.file.name" [subtitle]="r.message" iconName="dialog-error-symbolic" />
            }
          </adw-boxed-list>
        }
        <adw-boxed-list>
          <adw-action-row title="Insurance card" subtitle="Compact drop zone in a row">
            <adw-file-drop-zone adwRowSuffix compact title="Insurance card" accept="image/*,.pdf" [multiple]="false" />
          </adw-action-row>
        </adw-boxed-list>
      </section>

      <section class="demo-section" aria-labelledby="fm-forms">
        <h2 class="title-4" id="fm-forms">Angular forms (ControlValueAccessor)</h2>
        <p class="dimmed">
          The same widgets driven by a FormGroup. Required controls show aria-invalid once touched. Toggle
          "Disable all" to check that disabled state comes through from forms.
        </p>
        <form class="demo-columns" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
          <adw-form-field label="Date" required><adw-date-entry formControlName="date" /></adw-form-field>
          <adw-form-field label="Date range" required><adw-date-range-entry formControlName="range" /></adw-form-field>
          <adw-form-field label="Date and time" required>
            <adw-date-time-entry timeZone="America/Chicago" formControlName="dateTime" />
          </adw-form-field>
          <adw-form-field label="Time" required><adw-time-entry formControlName="time" /></adw-form-field>
          <adw-form-field label="Tags"><adw-tag-entry formControlName="tags" /></adw-form-field>
          <div class="demo-field">
            <span id="fm-f-chips">Chip set</span>
            <adw-chip-set selectionMode="multiple" aria-labelledby="fm-f-chips" formControlName="chips">
              <button adw-chip value="a">Alpha</button>
              <button adw-chip value="b">Beta</button>
              <button adw-chip value="c">Gamma</button>
            </adw-chip-set>
          </div>
          <adw-form-field label="Care team" required>
            <adw-multi-combo formControlName="team">
              @for (m of teamList; track m[0]) {
                <adw-option [value]="m[0]" [iconName]="m[2] === 'Pools' ? 'group-symbolic' : null">{{ m[1] }}</adw-option>
              }
            </adw-multi-combo>
          </adw-form-field>
          <div class="demo-field demo-wide">
            <span>Attachments</span>
            <adw-file-drop-zone compact formControlName="files" />
          </div>
          <div class="demo-row demo-wide">
            <button adw-button variant="suggested" type="submit">Submit</button>
            <button adw-button type="button" (click)="form.markAllAsTouched()">Mark All Touched</button>
            <button adw-button type="button" (click)="toggleDisabled()">{{ form.disabled ? 'Enable All' : 'Disable All' }}</button>
            <button adw-button flat type="button" (click)="form.reset()">Reset</button>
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
  protected readonly nights: AdwTimeRange[] = [{ start: 18 * 60, end: 7 * 60, reason: 'the clinic is closed' }];
  protected readonly date = signal<Date | null>(null);
  protected readonly leave = signal<AdwDateRange | null>(null);
  protected readonly procedure = signal<Date | null>(new Date());
  protected readonly start = signal<number | null>(9 * 60 + 30);
  protected readonly addOn = signal<Date | null>(null);
  protected readonly addOnOverride = signal<AdwDateOverride | null>(null);
  protected readonly afterHours = signal<number | null>(19 * 60);
  protected readonly afterHoursOverride = signal<AdwTimeOverride | null>(null);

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
  protected readonly rejections = signal<AdwFileRejection[]>([]);

  // Angular forms
  protected readonly form = new FormGroup({
    date: new FormControl<Date | null>(null, Validators.required),
    range: new FormControl<AdwDateRange | null>(null, Validators.required),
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
