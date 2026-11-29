// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwOption, AdwOptionSection } from 'adwaita-clinical/dropdown';
import { AdwComboRow } from './combo-row';
import { AdwBoxedList } from './list';
import { AdwSwitchRow } from './switch-row';
import { AdwComboRowHarness } from './testing/combo-row-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwComboRow, AdwOption, AdwOptionSection, AdwBoxedList, AdwSwitchRow, ReactiveFormsModule],
  template: `
    <adw-boxed-list>
      <adw-switch-row title="Before" />
      <adw-combo-row id="route" title="Route" subtitle="How it is given" [(value)]="route">
        <adw-option value="po">Oral</adw-option>
        <adw-option value="iv">Intravenous</adw-option>
        <adw-option value="sc">Subcutaneous</adw-option>
      </adw-combo-row>
      <adw-combo-row id="unit" title="Unit" useSubtitle [formControl]="unit">
        <adw-option value="mg">mg</adw-option>
        <adw-option value="ml">mL</adw-option>
      </adw-combo-row>
      <adw-combo-row id="locked" title="Form" readonly [(value)]="form">
        <adw-option value="tab">Tablet</adw-option>
        <adw-option value="cap">Capsule</adw-option>
      </adw-combo-row>
      <adw-combo-row id="single" title="Ward">
        <adw-option value="1">Cardiology</adw-option>
      </adw-combo-row>
      <adw-combo-row id="sections" title="Site">
        <adw-option-section title="Upper limb"><adw-option value="la">Left arm</adw-option></adw-option-section>
        <adw-option-section title="Lower limb"><adw-option value="lt">Left thigh</adw-option></adw-option-section>
      </adw-combo-row>
    </adw-boxed-list>
  `,
})
class Host {
  readonly route = signal<string | null>('po');
  readonly unit = new FormControl<string | null>(null, Validators.required);
  readonly form = signal<string | null>('tab');
}

describe('AdwComboRow', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const row = (id: string) => loader.getHarness(AdwComboRowHarness.with({ selector: `#${id}` }));
    return { fixture, host: fixture.componentInstance, row };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is a combobox named by the title, showing the selected option at the end', async () => {
    const { fixture, row } = setup();
    const route = await row('route');
    const trigger = fixture.nativeElement.querySelector('#route .adw-row-activator') as HTMLElement;
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(document.getElementById(trigger.getAttribute('aria-labelledby')!)!.textContent).toBe('Route');
    expect(document.getElementById(trigger.getAttribute('aria-describedby')!)!.textContent).toBe('How it is given');
    expect(trigger.textContent!.trim()).toBe('Oral');
    expect(await route.getValueText()).toBe('Oral');
  });

  it('readonly: shows the value, can be focused, and the list stays closed', async () => {
    const { host, row } = setup();
    const locked = await row('locked');
    expect(await locked.isReadonly()).toBe(true);
    expect(await locked.getValueText()).toBe('Tablet');
    await locked.open();
    expect(await locked.isOpen()).toBe(false);
    await locked.focus();
    await locked.pressKey(TestKey.DOWN_ARROW, { alt: true });
    await locked.pressKey(TestKey.ENTER);
    expect(await locked.isOpen()).toBe(false);
    expect(host.form()).toBe('tab');
    expect(await (await row('route')).isReadonly()).toBe(false);
  });

  it('opens a list pointing at the arrow and chooses with a click', async () => {
    const { host, row } = setup();
    const route = await row('route');
    await route.open();
    expect(await route.isOpen()).toBe(true);
    expect(document.querySelector('.adw-popover.has-arrow')).not.toBeNull();
    const options = await route.getOptions();
    expect(await options[0].isSelected()).toBe(true);
    await options[2].click();
    expect(host.route()).toBe('sc');
    expect(await route.isOpen()).toBe(false);
    expect(await route.getValueText()).toBe('Subcutaneous');
  });

  it('leaves Up / Down to the list while closed; Alt+Down opens, keys choose', async () => {
    const { host, row } = setup();
    const route = await row('route');
    await route.focus();
    await route.pressKey(TestKey.DOWN_ARROW);
    expect(await route.isOpen()).toBe(false);
    expect(await route.isFocused()).toBe(false); // moved to the next row
    await route.focus();
    await route.pressKey(TestKey.DOWN_ARROW, { alt: true });
    expect(await route.isOpen()).toBe(true);
    await route.pressKey(TestKey.DOWN_ARROW);
    await route.pressKey(TestKey.ENTER);
    expect(host.route()).toBe('iv');
    expect(await route.isOpen()).toBe(false);
    expect(await route.isFocused()).toBe(true);
  });

  it('shows the value as the subtitle with useSubtitle and works with forms', async () => {
    const { fixture, host, row } = setup();
    const unit = await row('unit');
    expect(await unit.getSubtitle()).toBe('');
    host.unit.markAsTouched();
    fixture.detectChanges();
    expect(await unit.isInvalid()).toBe(true);
    await unit.selectOption({ text: 'mL' });
    expect(host.unit.value).toBe('ml');
    expect(await unit.getSubtitle()).toBe('mL');
    expect(await unit.getValueText()).toBe('');
    expect(await unit.isInvalid()).toBe(false);
  });

  it('follows control.disable(): disabled and does not open', async () => {
    const { host, row } = setup();
    const unit = await row('unit');
    host.unit.disable();
    expect(await unit.isDisabled()).toBe(true);
    await unit.open();
    expect(await unit.isOpen()).toBe(false);
  });

  it('does not open with a single option and hides the arrow', async () => {
    const { fixture, row } = setup();
    const single = await row('single');
    await single.open();
    expect(await single.isOpen()).toBe(false);
    expect((fixture.nativeElement.querySelector('#single .arrow-box') as HTMLElement).hidden).toBe(true);
  });

  it('shows option sections with headers (header-factory)', async () => {
    const { row } = setup();
    const sections = await row('sections');
    await sections.open();
    expect(await sections.getSectionTitles()).toEqual(['Upper limb', 'Lower limb']);
    expect((await sections.getOptions()).length).toBe(2);
  });
});
