// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { type StatusVariant } from 'adwaita-clinical';
import { AdwDropdown } from './dropdown';
import { AdwOption, AdwOptionSection } from './option';
import { AdwDropdownHarness } from './testing/dropdown-harness';
import { AdwOptionSectionHarness } from './testing/option-section-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwDropdown, AdwOption, ReactiveFormsModule],
  template: `
    <label for="route">Route</label>
    <adw-dropdown id="a" buttonId="route" [(value)]="route">
      <adw-option value="po">Oral</adw-option>
      <adw-option value="iv">Intravenous</adw-option>
      <adw-option value="im" disabled>Intramuscular</adw-option>
      <adw-option value="sc">Subcutaneous</adw-option>
      <adw-option value="top">Topical</adw-option>
    </adw-dropdown>

    <adw-dropdown id="b" aria-label="Unit" [formControl]="unit">
      <adw-option value="mg">mg</adw-option>
      <adw-option value="ml">mL</adw-option>
    </adw-dropdown>

    <adw-dropdown id="c" aria-label="Ward" searchEnabled searchMatchMode="substring" [(value)]="ward">
      <adw-option value="1">Cardiology</adw-option>
      <adw-option value="2">Neurology</adw-option>
      <adw-option value="3">Oncology</adw-option>
    </adw-dropdown>

    <adw-dropdown id="d" aria-label="Site" readonly [(value)]="site">
      <adw-option value="arm">Arm</adw-option>
      <adw-option value="leg">Leg</adw-option>
    </adw-dropdown>
  `,
})
class Host {
  readonly site = signal<string | null>('arm');
  readonly route = signal<string | null>('iv');
  readonly ward = signal<string | null>(null);
  readonly unit = new FormControl<string | null>(null, Validators.required);
}

describe('AdwDropdown', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const dropdown = (id: string) => loader.getHarness(AdwDropdownHarness.with({ selector: `#${id}` }));
    return { fixture, host: fixture.componentInstance, dropdown };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is a select-only combobox showing the selected option', async () => {
    const { fixture, dropdown } = setup();
    const a = await dropdown('a');
    const button = fixture.nativeElement.querySelector('#route') as HTMLElement;
    expect(button.getAttribute('role')).toBe('combobox');
    expect(button.getAttribute('aria-haspopup')).toBe('listbox');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(await a.getValueText()).toBe('Intravenous');
    expect(await (await dropdown('c')).getValueText()).toBe('(None)');
  });

  it('readonly: shows the value, stays closed and keys change nothing', async () => {
    const { host, dropdown } = setup();
    const d = await dropdown('d');
    expect(await d.isReadonly()).toBe(true);
    expect(await d.isDisabled()).toBe(false);
    await d.open();
    expect(await d.isOpen()).toBe(false);
    await d.pressKey(TestKey.DOWN_ARROW);
    await d.pressKey('l');
    expect(await d.isOpen()).toBe(false);
    expect(host.site()).toBe('arm');
  });

  it('opens a listbox with the selected option checked and active', async () => {
    const { fixture, dropdown } = setup();
    const a = await dropdown('a');
    await a.open();
    expect(await a.isOpen()).toBe(true);
    const options = await a.getOptions();
    expect(options.length).toBe(5);
    expect(await options[1].isSelected()).toBe(true);
    expect(await options[1].isActive()).toBe(true);
    expect(await a.getActiveDescendant()).toBe(await options[1].getId());
    expect(await options[2].isDisabled()).toBe(true);
    const list = document.querySelector('.adw-popover [role=listbox]') as HTMLElement;
    expect(list.getAttribute('aria-labelledby')).toBe('route');
    void fixture;
  });

  it('chooses with a click and closes', async () => {
    const { host, dropdown } = setup();
    const a = await dropdown('a');
    await a.selectOption({ text: 'Topical' });
    expect(host.route()).toBe('top');
    expect(await a.isOpen()).toBe(false);
    expect(await a.getValueText()).toBe('Topical');
  });

  it('moves with keys, skipping disabled options, and chooses with Enter', async () => {
    const { host, dropdown } = setup();
    const a = await dropdown('a');
    await a.focus();
    await a.pressKey(TestKey.DOWN_ARROW); // opens on the selected option
    expect(await a.isOpen()).toBe(true);
    await a.pressKey(TestKey.DOWN_ARROW); // skips Intramuscular
    const options = await a.getOptions();
    expect(await a.getActiveDescendant()).toBe(await options[3].getId());
    await a.pressKey(TestKey.END);
    expect(await a.getActiveDescendant()).toBe(await options[4].getId());
    await a.pressKey(TestKey.HOME);
    await a.pressKey(TestKey.ENTER);
    expect(host.route()).toBe('po');
    expect(await a.isOpen()).toBe(false);
  });

  it('closes on Escape without choosing', async () => {
    const { host, dropdown } = setup();
    const a = await dropdown('a');
    await a.focus();
    await a.pressKey(TestKey.DOWN_ARROW);
    await a.pressKey(TestKey.DOWN_ARROW);
    await a.pressKey(TestKey.ESCAPE);
    expect(await a.isOpen()).toBe(false);
    expect(host.route()).toBe('iv');
  });

  it('works with Angular forms and shows invalid once touched', async () => {
    const { fixture, host, dropdown } = setup();
    const b = await dropdown('b');
    expect(await b.isInvalid()).toBe(false);
    host.unit.markAsTouched();
    fixture.detectChanges();
    expect(await b.isInvalid()).toBe(true);
    await b.selectOption({ text: 'mL' });
    expect(host.unit.value).toBe('ml');
    expect(await b.isInvalid()).toBe(false);
    host.unit.setValue('mg');
    fixture.detectChanges();
    expect(await b.getValueText()).toBe('mg');
    host.unit.disable();
    fixture.detectChanges();
    expect(await b.isDisabled()).toBe(true);
  });

  it('filters with the search entry, which takes focus', async () => {
    const { host, dropdown } = setup();
    const c = await dropdown('c');
    await c.open();
    await c.search('olog');
    const visible = [];
    for (const o of await c.getOptions()) if (!(await o.isHidden())) visible.push(await o.getText());
    expect(visible).toEqual(['Cardiology', 'Neurology', 'Oncology']);
    await c.search('onc');
    const options = await c.getOptions();
    expect(await options[0].isHidden()).toBe(true);
    expect(await options[2].isHidden()).toBe(false);
    expect(await c.getActiveDescendant()).toBe(await options[2].getId());
    await c.pressKey(TestKey.ENTER);
    expect(host.ward()).toBe('3');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwDropdown, AdwOption, AdwOptionSection],
  template: `
    <adw-dropdown aria-label="Ward" searchEnabled searchMatchMode="substring" [(value)]="ward">
      <adw-option-section title="Medicine">
        <adw-option value="card">Cardiology</adw-option>
        <adw-option value="neuro">Neurology</adw-option>
      </adw-option-section>
      <adw-option-section title="Surgery">
        <adw-option value="ortho">Orthopaedics</adw-option>
        <adw-option value="onc">Surgical oncology</adw-option>
      </adw-option-section>
    </adw-dropdown>
  `,
})
class SectionHost {
  readonly ward = signal<string | null>('neuro');
}

describe('AdwDropdown sections', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('groups options under headers, moves across sections and hides emptied ones', async () => {
    const fixture = TestBed.createComponent(SectionHost);
    fixture.detectChanges();
    const d = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwDropdownHarness);
    await d.open();
    expect(await d.getSectionTitles()).toEqual(['Medicine', 'Surgery']);
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const medicine = await root.getHarness(AdwOptionSectionHarness.with({ title: 'Medicine' }));
    const group = await medicine.host();
    expect(await group.getAttribute('role')).toBe('group');
    expect(document.getElementById((await group.getAttribute('aria-labelledby'))!)?.textContent).toBe('Medicine');
    expect((await medicine.getOptions()).length).toBe(2);
    // The keys go from Neurology to the next section's first option.
    await d.pressKey(TestKey.DOWN_ARROW);
    const options = await d.getOptions();
    expect(await d.getActiveDescendant()).toBe(await options[2]!.getId());
    await d.search('ortho');
    expect(await d.getSectionTitles()).toEqual(['Surgery']);
    expect(await medicine.isHidden()).toBe(true);
    await d.pressKey(TestKey.ENTER);
    expect(fixture.componentInstance.ward()).toBe('ortho');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwDropdown, AdwOption, AdwOptionSection, ReactiveFormsModule],
  template: `
    <adw-dropdown id="med" aria-label="Medication" autocomplete [formControl]="med" (searchChanged)="typed.set($event)">
      <adw-option-section title="Recent">
        <adw-option value="amlo5">Amlodipine 5 mg tablet</adw-option>
      </adw-option-section>
      <adw-option-section title="Formulary">
        <adw-option value="amlo10">Amlodipine 10 mg tablet</adw-option>
        <adw-option value="amlobz">Amlodipine and benazepril</adw-option>
        <adw-option value="atorva">Atorvastatin 20 mg tablet</adw-option>
      </adw-option-section>
    </adw-dropdown>
    <adw-dropdown id="async" aria-label="Patient" autocomplete searchMatchMode="none" [loading]="loading()">
      @for (p of patients(); track p) {
        <adw-option [value]="p">{{ p }}</adw-option>
      }
    </adw-dropdown>
  `,
})
class AutocompleteHost {
  readonly med = new FormControl<string | null>(null);
  readonly typed = signal('');
  readonly loading = signal(false);
  readonly patients = signal<string[]>([]);
}

describe('AdwDropdown autocomplete', () => {
  function setup() {
    const fixture = TestBed.createComponent(AutocompleteHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const dropdown = (id: string) => loader.getHarness(AdwDropdownHarness.with({ selector: `#${id}` }));
    return { fixture, host: fixture.componentInstance, dropdown };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is an editable combobox with list autocomplete', async () => {
    const { fixture } = setup();
    const input = fixture.nativeElement.querySelector('#med input') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('#med button.combo')).toBeNull();
  });

  it('filters as you type, marks the match, keeps focus and picks with Enter', async () => {
    const { host, dropdown } = setup();
    const med = await dropdown('med');
    await med.type('amlo');
    expect(host.typed()).toBe('amlo');
    expect(await med.isOpen()).toBe(true);
    expect(await med.isFocused()).toBe(true);
    const shown = await med.getOptions();
    const visible = [];
    for (const o of shown) if (!(await o.isHidden())) visible.push(o);
    expect(visible.length).toBe(3);
    expect(await visible[0].getMatchedText()).toBe('Amlo');
    expect(await med.getActiveDescendant()).toBe(await visible[0].getId());
    await med.pressKey(TestKey.DOWN_ARROW);
    await med.pressKey(TestKey.ENTER);
    expect(host.med.value).toBe('amlo10');
    expect(await med.getValueText()).toBe('Amlodipine 10 mg tablet');
    expect(await med.isOpen()).toBe(false);
  });

  it('shows a row when nothing matches', async () => {
    const { dropdown } = setup();
    const med = await dropdown('med');
    await med.type('xyzzy');
    expect(await med.getStatusText()).toBe('No results for "xyzzy"');
  });

  it('chooses typed text that names an option, and fails validation otherwise', async () => {
    const { host, dropdown } = setup();
    const med = await dropdown('med');
    await med.type('atorvastatin 20 mg tablet');
    await med.blur();
    expect(host.med.value).toBe('atorva');
    expect(await med.getValueText()).toBe('Atorvastatin 20 mg tablet');
    await med.type('aspirin');
    await med.blur();
    expect(host.med.value).toBeNull();
    expect(host.med.errors).toEqual({ adwUnmatched: { text: 'aspirin' } });
    expect(await med.isInvalid()).toBe(true);
    expect(await med.getValueText()).toBe('aspirin');
  });

  it('clears the field with Escape when the list is closed', async () => {
    const { dropdown } = setup();
    const med = await dropdown('med');
    await med.type('amlo');
    await med.pressKey(TestKey.ESCAPE);
    expect(await med.isOpen()).toBe(false);
    expect(await med.getValueText()).toBe('amlo');
    await med.pressKey(TestKey.ESCAPE);
    expect(await med.getValueText()).toBe('');
  });

  it('shows "Searching…" while an app loads options, without filtering them', async () => {
    const { host, fixture, dropdown } = setup();
    const patient = await dropdown('async');
    host.loading.set(true);
    await patient.type('smi');
    expect(await patient.getStatusText()).toBe('Searching…');
    host.patients.set(['Jane Smith', 'Asmita Rao']);
    host.loading.set(false);
    fixture.detectChanges();
    const options = await patient.getOptions();
    expect(await Promise.all(options.map((o) => o.isHidden()))).toEqual([false, false]);
    expect(await options[1].getMatchedText()).toBe('smi');
  });
});

describe('AdwDropdown variant', () => {
  @Component({
    imports: [AdwDropdown, AdwOption, ReactiveFormsModule],
    template: `
      <adw-dropdown aria-label="Triage" [variant]="variant()" [formControl]="triage">
        <adw-option value="1">Resuscitation</adw-option>
        <adw-option value="2">Emergent</adw-option>
      </adw-dropdown>
      <adw-dropdown aria-label="Search" autocomplete variant="warning">
        <adw-option value="a">A</adw-option>
      </adw-dropdown>
    `,
  })
  class StatusHost {
    readonly variant = signal<StatusVariant | null>('critical');
    readonly triage = new FormControl<string | null>(null, Validators.required);
  }

  it('shows a status on the button and the autocomplete field; validation wins', async () => {
    const fixture = TestBed.createComponent(StatusHost);
    fixture.detectChanges();
    const [button, field] = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(AdwDropdownHarness);
    expect(await button.getVariant()).toBe('critical');
    expect(await field.getVariant()).toBe('warning');
    fixture.componentInstance.triage.markAsTouched();
    fixture.detectChanges();
    expect(await button.getVariant()).toBe('error');
  });
});
