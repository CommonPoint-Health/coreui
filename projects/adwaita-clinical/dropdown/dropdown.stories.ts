// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { AdwDropdown } from './dropdown';
import { AdwOption, AdwOptionSection } from './option';

const ROUTES = ['Oral', 'Intravenous', 'Intramuscular', 'Subcutaneous', 'Topical', 'Inhaled', 'Rectal', 'Sublingual'];

/** A dropdown opened on render (focus stays on the button) for screenshots. */
@Component({
  selector: 'adw-dropdown-shown',
  imports: [AdwDropdown, AdwOption, AdwOptionSection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-dropdown aria-label="Route" [value]="'Intravenous'" [searchEnabled]="search()" [flat]="flat()">
      @if (sections()) {
        <adw-option-section title="Enteral">
          @for (r of enteral; track r) {
            <adw-option [value]="r">{{ r }}</adw-option>
          }
        </adw-option-section>
        <adw-option-section title="Parenteral">
          @for (r of parenteral; track r) {
            <adw-option [value]="r" [disabled]="r === 'Intramuscular'">{{ r }}</adw-option>
          }
        </adw-option-section>
      } @else {
        @for (r of routes; track r) {
          <adw-option [value]="r" [disabled]="r === 'Intramuscular'">{{ r }}</adw-option>
        }
      }
    </adw-dropdown>
  `,
})
class DropdownShown {
  readonly search = input(false);
  readonly flat = input(false);
  readonly sections = input(false);
  protected readonly routes = ROUTES;
  protected readonly enteral = ['Oral', 'Sublingual', 'Rectal'];
  protected readonly parenteral = ['Intravenous', 'Intramuscular', 'Subcutaneous'];
  private readonly dropdown = viewChild.required(AdwDropdown);
  constructor() {
    afterNextRender(() => this.dropdown().open());
  }
}

const MEDICATIONS = {
  recent: ['Amlodipine 5 mg tablet', 'Metformin 500 mg tablet'],
  formulary: [
    'Amlodipine 10 mg tablet',
    'Amlodipine and benazepril',
    'Atorvastatin 20 mg tablet',
    'Lisinopril 10 mg tablet',
    'Metoprolol 25 mg tablet',
  ],
};

/** An autocomplete with `text` typed on render, so screenshots show the open, filtered list. */
@Component({
  selector: 'adw-autocomplete-shown',
  imports: [AdwDropdown, AdwOption, AdwOptionSection, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <adw-dropdown aria-label="Medication" autocomplete [formControl]="control" [loading]="loading()"
                  noMatchesText="No medications match" style="inline-size: 20rem">
      @if (!loading()) {
        <adw-option-section title="Recent">
          @for (m of meds.recent; track m) {
            <adw-option [value]="m">{{ m }}</adw-option>
          }
        </adw-option-section>
        <adw-option-section title="Formulary">
          @for (m of meds.formulary; track m) {
            <adw-option [value]="m">{{ m }}</adw-option>
          }
        </adw-option-section>
      }
    </adw-dropdown>
  `,
})
class AutocompleteShown {
  readonly text = input('');
  readonly loading = input(false);
  readonly invalid = input(false);
  protected readonly meds = MEDICATIONS;
  protected readonly control = new FormControl<string | null>(null);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => {
      const field = this.el.querySelector('input') as HTMLInputElement;
      if (!this.text()) return;
      field.focus();
      field.value = this.text();
      field.dispatchEvent(new Event('input'));
      if (this.invalid()) {
        // An event rather than blur(): the story frame may not have focus, and then no blur fires.
        field.dispatchEvent(new FocusEvent('blur'));
        this.control.markAsTouched();
      }
    });
  }
}

/** Options loaded for the typed text after a delay, as from a server. */
@Component({
  selector: 'adw-autocomplete-async',
  imports: [AdwDropdown, AdwOption],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label for="ac-patient" class="heading">Patient</label>
    <adw-dropdown buttonId="ac-patient" autocomplete searchMatchMode="none" [loading]="loading()"
                  (searchChanged)="find($event)" [(value)]="value" style="inline-size: 20rem">
      @for (p of results(); track p) {
        <adw-option [value]="p">{{ p }}</adw-option>
      }
    </adw-dropdown>
    <p class="dim">value = {{ value() ?? 'null' }}</p>
  `,
})
class AutocompleteAsync {
  private static readonly PATIENTS = ['Jane Smith', 'John Smithers', 'Asmita Rao', 'Dana Kim', 'Kofi Osei', 'Priya Patel'];
  protected readonly loading = signal(false);
  protected readonly results = signal<string[]>([]);
  protected readonly value = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected find(text: string): void {
    clearTimeout(this.timer);
    this.loading.set(!!text.trim());
    this.results.set([]);
    if (!text.trim()) return;
    this.timer = setTimeout(() => {
      const t = text.trim().toLocaleLowerCase();
      this.results.set(AutocompleteAsync.PATIENTS.filter((p) => p.toLocaleLowerCase().includes(t)));
      this.loading.set(false);
    }, 600);
  }
}

const meta: Meta<AdwDropdown> = {
  title: 'Controls/Dropdown',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwDropdown, AdwOption, DropdownShown, AutocompleteShown, AutocompleteAsync] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dropdown`. `<adw-dropdown [(value)]>` with `<adw-option [value]>` children ' +
          '(GtkDropDown; APG Select-only Combobox). The button keeps focus; arrows, Home / End, Page Up / Down and ' +
          'typing move, Enter / Space / Tab choose, Escape closes. The popup lines up with the button and is at ' +
          'least as wide. `searchEnabled` (+ `searchMatchMode`: prefix, substring, exact), `flat`, `placeholder` ' +
          '("(None)"), `compareWith`, `disabled`, `invalid`; `buttonId` for `<label for>`, or `aria-label` / ' +
          '`aria-labelledby`. `adw-option-section [title]` groups options under a header (GtkDropDown:header-factory; ' +
          'role group), in `adw-combo-row` too; a search hides sections it empties. Angular forms. ' +
          '`autocomplete` makes it a text field that filters as you type (APG Combobox, list autocomplete; ' +
          'decision 0053): `loading`, `noMatchesText`, `searchChanged`, `searchMatchMode="none"` for app-side ' +
          'filtering; unmatched text fails validation with `adwUnmatched`. ' +
          'Harness: `adwaita-clinical/dropdown/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwDropdown>;

export const Open: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 360px"><adw-dropdown-shown /></div>`,
  }),
};

export const OpenWithSearch: Story = {
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 400px"><adw-dropdown-shown [search]="true" /></div>`,
  }),
};

export const OpenWithSections: Story = {
  name: 'Open, with sections',
  render: () => ({
    template: `<div class="background" style="padding: 24px 24px 360px"><adw-dropdown-shown [sections]="true" /></div>`,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; grid-template-columns: max-content max-content; gap: 12px 18px; align-items: center; padding: 24px">
        <label for="dd-default">Default</label>
        <adw-dropdown buttonId="dd-default" value="mg">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-none">Nothing selected</label>
        <adw-dropdown buttonId="dd-none">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-flat">Flat</label>
        <adw-dropdown buttonId="dd-flat" flat value="ml">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-disabled">Disabled</label>
        <adw-dropdown buttonId="dd-disabled" disabled value="mg">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-readonly">Read-only</label>
        <adw-dropdown buttonId="dd-readonly" readonly value="ml">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-invalid">Invalid</label>
        <adw-dropdown buttonId="dd-invalid" invalid placeholder="Choose a unit">
          <adw-option value="mg">mg</adw-option><adw-option value="ml">mL</adw-option>
        </adw-dropdown>
        <label for="dd-long">Long label</label>
        <div style="inline-size: 160px">
          <adw-dropdown buttonId="dd-long" value="a">
            <adw-option value="a">Paracetamol 500 mg tablets, two every six hours</adw-option>
          </adw-dropdown>
        </div>
      </div>`,
  }),
};

export const Interactive: Story = {
  tags: ['no-visual'],
  render: () => ({
    props: { routes: ROUTES },
    template: `
      <div class="background" style="display: flex; gap: 12px; align-items: center; padding: 24px">
        <label for="dd-route">Route</label>
        <adw-dropdown buttonId="dd-route" value="Oral">
          @for (r of routes; track r) {
            <adw-option [value]="r">{{ r }}</adw-option>
          }
        </adw-dropdown>
        <adw-dropdown aria-label="Ward" searchEnabled searchMatchMode="substring">
          <adw-option value="1">Cardiology</adw-option>
          <adw-option value="2">Neurology</adw-option>
          <adw-option value="3">Oncology</adw-option>
          <adw-option value="4">Paediatrics</adw-option>
        </adw-dropdown>
      </div>`,
  }),
};

/**
 * `autocomplete` turns the button into a text field (APG Combobox, list autocomplete): typing filters
 * the options and marks the match in bold, focus stays in the field (`aria-activedescendant`), Enter
 * picks, Escape closes and then clears. Text that names no option fails validation (`adwUnmatched`).
 * `loading` shows "Searching…"; `searchChanged` and `searchMatchMode="none"` let an app load options.
 */
export const Autocomplete: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 280px; padding: 24px; align-content: start">
        <adw-autocomplete-shown text="Amlo" />
      </div>`,
  }),
};

export const AutocompleteStates: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; gap: 120px; padding: 24px; align-content: start">
        <adw-autocomplete-shown text="xyzzy" />
      </div>`,
  }),
};

export const AutocompleteLoading: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; padding: 24px; padding-block-end: 120px">
        <adw-autocomplete-shown text="Amlo" [loading]="true" />
      </div>`,
  }),
};

export const AutocompleteInvalid: Story = {
  render: () => ({
    template: `
      <div class="background" style="display: grid; padding: 24px">
        <adw-autocomplete-shown text="Aspirin" [invalid]="true" />
      </div>`,
  }),
};

export const AutocompleteAsyncSource: Story = {
  tags: ['no-visual'],
  render: () => ({
    template: `<div class="background" style="display: grid; gap: 6px; padding: 24px; padding-block-end: 240px"><adw-autocomplete-async /></div>`,
  }),
};

/** `variant` (decision 0068) colours the dropdown like an entry; a failed validation shows `error`. */
export const Status: Story = {
  render: () => ({
    template: `
      <div class="background" style="padding: 24px; display: grid; gap: 12px; max-inline-size: 18rem">
        @for (v of ['success', 'warning', 'error', 'urgent', 'critical']; track v) {
          <adw-dropdown [aria-label]="'Triage, ' + v" [variant]="$any(v)" [value]="'2'">
            <adw-option value="1">Resuscitation</adw-option>
            <adw-option value="2">Emergent</adw-option>
          </adw-dropdown>
        }
      </div>`,
  }),
};
