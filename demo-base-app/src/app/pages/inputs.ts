// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Every input widget, each bound both ways: through a signal ([(value)] /
// [(active)]) and through Angular forms, so ControlValueAccessor, disabled
// from forms and aria-invalid can be checked side by side.
import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiCalendar, type CpuiDateRange } from 'commonpoint-health-coreui/calendar';
import { CpuiCheck } from 'commonpoint-health-coreui/check';
import { CpuiColorButton, CpuiColorChooser } from 'commonpoint-health-coreui/color-chooser';
import { CpuiDropdown, CpuiOption, CpuiOptionSection } from 'commonpoint-health-coreui/dropdown';
import {
  CpuiEditableLabel,
  CpuiEntry,
  CpuiEntryIcon,
  CpuiEntryWrapper,
  CpuiPasswordEntry,
  CpuiSearchEntry,
  CpuiTextArea,
} from 'commonpoint-health-coreui/entry';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiScale, CpuiScaleWrapper, type ScaleMark } from 'commonpoint-health-coreui/scale';
import { CpuiSpinButton } from 'commonpoint-health-coreui/spin-button';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';

@Component({
  selector: 'demo-inputs-page',
  imports: [
    CpuiButton,
    CpuiCalendar,
    CpuiCheck,
    CpuiColorButton,
    CpuiColorChooser,
    CpuiDropdown,
    CpuiEditableLabel,
    CpuiEntry,
    CpuiEntryIcon,
    CpuiEntryWrapper,
    CpuiIcon,
    CpuiOption,
    CpuiOptionSection,
    CpuiPasswordEntry,
    CpuiScale,
    CpuiScaleWrapper,
    CpuiSearchEntry,
    CpuiSpinButton,
    CpuiSwitch,
    CpuiTextArea,
    CpuiToggle,
    CpuiToggleGroup,
    JsonPipe,
    ReactiveFormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="in-text">
        <h2 class="title-4" id="in-text">Text entry</h2>
        <div class="demo-columns">
          <label class="demo-field">
            <span>Plain entry</span>
            <input cpui-entry [value]="text()" (input)="text.set(value($event))" placeholder="Type here" />
          </label>
          <label class="demo-field">
            <span>Flat entry</span>
            <input cpui-entry flat placeholder="No box" />
          </label>
          <div class="demo-field">
            <label for="in-wrapped">Entry with icons and progress</label>
            <cpui-entry-wrapper [progress]="progress()">
              <cpui-icon cpuiEntryStart name="person-symbolic" />
              <input cpui-entry id="in-wrapped" placeholder="Patient name" [value]="text()" (input)="text.set(value($event))" />
              <button cpuiEntryIcon cpuiEntryEnd aria-label="Clear" (click)="text.set('')"><cpui-icon name="edit-clear-symbolic" /></button>
            </cpui-entry-wrapper>
            <button cpui-button type="button" (click)="simulateUpload()" [disabled]="uploading()">Simulate upload</button>
          </div>
          <div class="demo-field">
            <label for="in-password">Password entry</label>
            <cpui-password-entry>
              <input cpui-entry id="in-password" type="password" autocomplete="new-password" />
            </cpui-password-entry>
          </div>
          <div class="demo-field">
            <span id="in-search-label">Search entry (debounced)</span>
            <cpui-search-entry (searchChanged)="searched($event)">
              <input cpui-entry type="search" aria-labelledby="in-search-label" placeholder="Search orders" />
            </cpui-search-entry>
            <span class="caption dimmed">Last search: {{ search() || '–' }}</span>
          </div>
          <div class="demo-field">
            <span>Editable label</span>
            <cpui-editable-label label="Room" [(text)]="room" />
          </div>
          <label class="demo-field demo-wide">
            <span>Text area</span>
            <textarea cpui-text-area rows="3" placeholder="Clinical note"></textarea>
          </label>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="in-choice">
        <h2 class="title-4" id="in-choice">Choices</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <span>Check boxes</span>
            <label class="demo-row"><input type="checkbox" cpui-check [checked]="true" /> Allergies reviewed</label>
            <label class="demo-row"><input type="checkbox" cpui-check [indeterminate]="true" /> Some orders signed</label>
            <label class="demo-row"><input type="checkbox" cpui-check disabled /> Disabled</label>
            <label class="demo-row"><input type="checkbox" cpui-check selectionMode /> Selection mode</label>
          </div>
          <div class="demo-field" role="radiogroup" aria-labelledby="in-radio-label">
            <span id="in-radio-label">Radio buttons</span>
            @for (option of ['Oral', 'Intravenous', 'Subcutaneous']; track option) {
              <label class="demo-row">
                <input type="radio" cpui-check name="route" [value]="option" [checked]="route() === option" (change)="pick(option)" />
                {{ option }}
              </label>
            }
          </div>
          <div class="demo-field">
            <span id="in-switch-label">Switches</span>
            <div class="demo-row">
              <button cpui-switch aria-labelledby="in-switch-label" [(active)]="switchOn"></button>
              <span>{{ switchOn() ? 'On' : 'Off' }}</span>
              <button cpui-switch aria-label="Disabled switch" disabled [active]="true"></button>
            </div>
          </div>
          <div class="demo-field">
            <label for="in-dropdown">Dropdown</label>
            <cpui-dropdown buttonId="in-dropdown" [(value)]="ward">
              <cpui-option-section title="Cardiology">
                <cpui-option value="4a">Ward 4A</cpui-option>
                <cpui-option value="4b">Ward 4B</cpui-option>
              </cpui-option-section>
              <cpui-option-section title="Oncology">
                <cpui-option value="2b">Ward 2B</cpui-option>
                <cpui-option value="2c" disabled>Ward 2C (closed)</cpui-option>
              </cpui-option-section>
            </cpui-dropdown>
          </div>
          <div class="demo-field">
            <label for="in-dropdown-search">Dropdown with search</label>
            <cpui-dropdown buttonId="in-dropdown-search" searchEnabled searchMatchMode="substring" [(value)]="drug">
              @for (d of drugs; track d) {
                <cpui-option [value]="d">{{ d }}</cpui-option>
              }
            </cpui-dropdown>
          </div>
          <div class="demo-field">
            <span id="in-toggle-label">Toggle group</span>
            <cpui-toggle-group aria-labelledby="in-toggle-label" homogeneous [(active)]="priority">
              <button cpui-toggle name="routine">Routine</button>
              <button cpui-toggle name="urgent">Urgent</button>
              <button cpui-toggle name="stat">STAT</button>
            </cpui-toggle-group>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="in-num">
        <h2 class="title-4" id="in-num">Numbers</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <label for="in-spin">Spin button (mg, step 50)</label>
            <cpui-spin-button inputId="in-spin" [min]="0" [max]="1000" [step]="50" [(value)]="dose" />
          </div>
          <div class="demo-field">
            <label for="in-spin-temp">Spin button, 1 decimal (°C)</label>
            <cpui-spin-button inputId="in-spin-temp" [min]="34" [max]="42" [step]="0.1" [digits]="1" [(value)]="temperature" />
          </div>
          <div class="demo-field">
            <label for="in-spin-time">Spin button, formatted (minutes as h:mm)</label>
            <cpui-spin-button inputId="in-spin-time" [min]="0" [max]="1440" [step]="15" wrap [(value)]="minutes" [format]="formatTime" [parse]="parseTime" />
          </div>
          <div class="demo-field">
            <label for="in-scale">Native scale</label>
            <input id="in-scale" type="range" cpui-scale [min]="0" [max]="10" [step]="1" [(value)]="pain" />
            <span class="caption dimmed">Pain score {{ pain() }}</span>
          </div>
          <div class="demo-field demo-wide">
            <span id="in-scale-marks">Scale with marks and value</span>
            <cpui-scale-wrapper [marks]="marks" drawValue [digits]="0">
              <input type="range" cpui-scale aria-labelledby="in-scale-marks" [min]="0" [max]="100" [step]="5" [(value)]="volume" />
            </cpui-scale-wrapper>
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="in-pickers">
        <h2 class="title-4" id="in-pickers">Date and colour</h2>
        <div class="demo-columns">
          <div class="demo-field">
            <span>Calendar</span>
            <cpui-calendar showWeekNumbers [(value)]="date" [markedDays]="marked" />
            <span class="caption dimmed">Selected: {{ date()?.toLocaleDateString() ?? '–' }}</span>
          </div>
          <div class="demo-field demo-wide">
            <span>Range calendar (two months, weekends unavailable)</span>
            <cpui-calendar selectionMode="range" [months]="2" [unavailable]="weekends" [(range)]="stay" />
            <span class="caption dimmed">Range: {{ stay() ? stay()!.start.toLocaleDateString() + ' – ' + stay()!.end.toLocaleDateString() : '–' }}</span>
          </div>
          <div class="demo-field">
            <span>Colour button</span>
            <div class="demo-row">
              <button cpui-color-button aria-label="Label colour" [(value)]="color"></button>
              <span class="numeric">{{ color() }}</span>
            </div>
          </div>
          <div class="demo-field demo-wide">
            <span>Colour chooser (bound to the same value)</span>
            <cpui-color-chooser [(value)]="color" />
          </div>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="in-forms">
        <h2 class="title-4" id="in-forms">Angular forms (ControlValueAccessor)</h2>
        <p class="dimmed">
          The same widgets driven by a FormGroup. Required controls show aria-invalid once touched. Toggle
          "Disable all" to check that disabled state comes through from forms.
        </p>
        <form class="demo-columns" [formGroup]="form" (ngSubmit)="submit()">
          <label class="demo-field">
            <span>Name (required)</span>
            <input cpui-entry formControlName="name" />
          </label>
          <div class="demo-field">
            <label for="f-dose">Dose (required, 1–500)</label>
            <cpui-spin-button inputId="f-dose" formControlName="dose" [min]="0" [max]="1000" />
          </div>
          <div class="demo-field">
            <label for="f-ward">Ward (required)</label>
            <cpui-dropdown buttonId="f-ward" formControlName="ward">
              <cpui-option value="4a">Ward 4A</cpui-option>
              <cpui-option value="4b">Ward 4B</cpui-option>
            </cpui-dropdown>
          </div>
          <div class="demo-field">
            <span id="f-priority">Priority</span>
            <cpui-toggle-group aria-labelledby="f-priority" formControlName="priority">
              <button cpui-toggle name="routine">Routine</button>
              <button cpui-toggle name="urgent">Urgent</button>
            </cpui-toggle-group>
          </div>
          <div class="demo-field">
            <span id="f-consent">Consent (required)</span>
            <button cpui-switch aria-labelledby="f-consent" formControlName="consent"></button>
          </div>
          <label class="demo-row">
            <input type="checkbox" cpui-check formControlName="reviewed" /> Reviewed
          </label>
          <div class="demo-field">
            <span>Date (required)</span>
            <cpui-calendar formControlName="date" />
          </div>
          <div class="demo-field">
            <span>Room (editable label)</span>
            <cpui-editable-label label="Room" formControlName="room" />
            <span>Colour</span>
            <div class="demo-row">
              <button cpui-color-button aria-label="Form colour" formControlName="color"></button>
            </div>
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
  `,
})
export class InputsPage {

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.uploadTimer));
  }

  /** Fills the entry's progress bar over two seconds, then clears it. */
  protected simulateUpload(): void {
    this.uploading.set(true);
    this.progress.set(0);
    clearInterval(this.uploadTimer);
    this.uploadTimer = setInterval(() => {
      const next = Math.min(1, this.progress() + 0.05);
      this.progress.set(next);
      if (next < 1) return;
      clearInterval(this.uploadTimer);
      this.uploadTimer = setTimeout(() => {
        this.progress.set(0);
        this.uploading.set(false);
      }, 600);
    }, 100);
  }

  protected readonly text = signal('');
  /** The wrapped entry's progress bar, driven by "Simulate upload". */
  protected readonly progress = signal(0);
  protected readonly uploading = signal(false);
  private uploadTimer: ReturnType<typeof setInterval> | undefined;
  protected readonly search = signal('');
  protected readonly room = signal('4B-12');
  protected readonly route = signal('Oral');
  protected readonly switchOn = signal(true);
  protected readonly ward = signal<string | null>('4b');
  protected readonly drug = signal<string | null>(null);
  protected readonly priority = signal<string | null>('routine');
  protected readonly dose = signal<number | null>(250);
  protected readonly temperature = signal<number | null>(37);
  protected readonly minutes = signal<number | null>(510);
  protected readonly pain = signal(3);
  protected readonly volume = signal(40);
  protected readonly date = signal<Date | null>(new Date());
  protected readonly color = signal('#3584e4');

  protected readonly drugs = [
    'Amoxicillin', 'Atorvastatin', 'Enoxaparin', 'Furosemide', 'Heparin', 'Insulin glargine',
    'Lisinopril', 'Metformin', 'Metoprolol', 'Morphine', 'Omeprazole', 'Paracetamol', 'Warfarin',
  ];
  protected readonly marks: ScaleMark[] = [
    { value: 0, label: '0', position: 'after' },
    { value: 50, label: '50', position: 'after' },
    { value: 100, label: '100', position: 'after' },
  ];
  protected readonly stay = signal<CpuiDateRange | null>(null);
  /** Every weekend from four weeks ago to six months ahead. */
  protected readonly weekends: CpuiDateRange[] = (() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28 + ((6 - now.getDay() + 7) % 7));
    return Array.from({ length: 30 }, (_, i) => {
      const sat = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * 7);
      return { start: sat, end: new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1), reason: 'the clinic is closed on weekends' };
    });
  })();
  protected readonly marked = (d: Date) => d.getDate() === 1 || d.getDate() === 15;

  protected readonly formatTime = (v: number) =>
    `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}`;
  protected readonly parseTime = (text: string) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    dose: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(500)]),
    ward: new FormControl<string | null>(null, Validators.required),
    priority: new FormControl<string | null>('routine'),
    consent: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    reviewed: new FormControl(false, { nonNullable: true }),
    date: new FormControl<Date | null>(null, Validators.required),
    room: new FormControl('Unassigned', { nonNullable: true }),
    color: new FormControl('#2ec27e', { nonNullable: true }),
  });
  protected readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  protected readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected searched(query: string): void {
    this.search.set(query);
  }

  protected pick(route: string): void {
    this.route.set(route);
  }

  protected toggleDisabled(): void {
    if (this.form.disabled) this.form.enable();
    else this.form.disable();
  }

  protected submit(): void {
    this.form.markAllAsTouched();
  }
}
