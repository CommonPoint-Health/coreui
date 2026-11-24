// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, afterNextRender, input, viewChild } from '@angular/core';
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
    <adw-dropdown aria-label="Route" [value]="'Intravenous'" [enableSearch]="search()" [flat]="flat()">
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

const meta: Meta<AdwDropdown> = {
  title: 'Controls/Dropdown',
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [AdwDropdown, AdwOption, DropdownShown] })],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/dropdown`. `<adw-dropdown [(value)]>` with `<adw-option [value]>` children ' +
          '(GtkDropDown; APG Select-only Combobox). The button keeps focus; arrows, Home / End, Page Up / Down and ' +
          'typing move, Enter / Space / Tab choose, Escape closes. The popup lines up with the button and is at ' +
          'least as wide. `enableSearch` (+ `searchMatchMode`: prefix, substring, exact), `flat`, `placeholder` ' +
          '("(None)"), `compareWith`, `disabled`, `invalid`; `buttonId` for `<label for>`, or `aria-label` / ' +
          '`aria-labelledby`. `adw-option-section [title]` groups options under a header (GtkDropDown:header-factory; ' +
          'role group), in `adw-combo-row` too; a search hides sections it empties. Angular forms. ' +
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
        <adw-dropdown aria-label="Ward" enableSearch searchMatchMode="substring">
          <adw-option value="1">Cardiology</adw-option>
          <adw-option value="2">Neurology</adw-option>
          <adw-option value="3">Oncology</adw-option>
          <adw-option value="4">Paediatrics</adw-option>
        </adw-dropdown>
      </div>`,
  }),
};
