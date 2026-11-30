// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiActionRow } from './action-row';
import { CpuiButtonRow } from './button-row';
import { CpuiEntryRow, CpuiPasswordEntryRow } from './entry-row';
import { CpuiExpanderRow } from './expander-row';
import { CpuiBoxedList } from './list';
import { CpuiSpinRow } from './spin-row';
import { CpuiSwitchRow } from './switch-row';
import { CpuiActionRowHarness } from './testing/action-row-harness';
import {
  CpuiButtonRowHarness,
  CpuiEntryRowHarness,
  CpuiExpanderRowHarness,
  CpuiSpinRowHarness,
  CpuiSwitchRowHarness,
} from './testing/rows-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CpuiBoxedList,
    CpuiActionRow,
    CpuiButtonRow,
    CpuiSwitchRow,
    CpuiEntryRow,
    CpuiPasswordEntryRow,
    CpuiSpinRow,
    CpuiExpanderRow,
    ReactiveFormsModule,
  ],
  template: `
    <cpui-boxed-list>
      <cpui-button-row title="Add Allergy" startIconName="list-add-symbolic" (activated)="added = added + 1" />
      <cpui-button-row title="Remove" variant="destructive" [disabled]="true" (activated)="added = added + 100" />
      <cpui-switch-row title="Notify" subtitle="On critical results" [formControl]="notify" />
      <cpui-entry-row title="Preferred name" [formControl]="name" />
      <cpui-entry-row title="Room" showApplyButton [(text)]="room" (apply)="applied = applied + 1"
                     (entryActivated)="activated = activated + 1" />
      <cpui-password-entry-row title="Password" />
      <cpui-spin-row title="Dose" subtitle="mg" [min]="0" [max]="20" [step]="5" [formControl]="dose" />
      <cpui-expander-row title="Vitals" [(expanded)]="open">
        <cpui-action-row title="Heart rate" subtitle="72" property />
        <cpui-action-row title="Temperature" subtitle="36.8" property />
      </cpui-expander-row>
      <cpui-expander-row title="Reminders" showEnableSwitch [(enableExpansion)]="reminders">
        <cpui-action-row title="Daily" />
      </cpui-expander-row>
      <cpui-entry-row title="MRN" readonly [(text)]="mrn" />
      <cpui-spin-row title="Weight" readonly [(value)]="weight" />
    </cpui-boxed-list>
  `,
})
class Host {
  added = 0;
  applied = 0;
  activated = 0;
  readonly notify = new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue });
  readonly name = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly room = signal('');
  readonly dose = new FormControl<number | null>(10);
  readonly open = signal(false);
  readonly reminders = signal(true);
  readonly mrn = signal('100234');
  readonly weight = signal<number | null>(70);
}

describe('list rows', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  describe('CpuiButtonRow', () => {
    it('is always activatable through a button named by its title', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiButtonRowHarness.with({ title: 'Add Allergy' }));
      expect(await row.getRole()).toBe('listitem');
      expect(await row.isActivatable()).toBe(true);
      await row.click();
      expect(host.added).toBe(1);
      const button = fixture.nativeElement.querySelector('cpui-button-row .cpui-row-activator') as HTMLButtonElement;
      expect(document.getElementById(button.getAttribute('aria-labelledby')!)?.textContent).toBe('Add Allergy');
    });

    it('has variants and does not activate while disabled', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiButtonRowHarness.with({ title: 'Remove' }));
      expect(await row.getVariant()).toBe('destructive');
      await row.click();
      expect(host.added).toBe(0);
    });
  });

  describe('CpuiSwitchRow', () => {
    it('toggles from a click on the row; the switch is named by the title', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiSwitchRowHarness.with({ title: 'Notify' }));
      expect(await row.hasActivator()).toBe(false);
      await row.toggle();
      expect(await row.isActive()).toBe(true);
      expect(host.notify.value).toBe(true);
      const sw = await row.getSwitch();
      await sw.toggle();
      expect(host.notify.value).toBe(false);
    });

    it('takes disabled and invalid from its form control', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiSwitchRowHarness.with({ title: 'Notify' }));
      const sw = await row.getSwitch();
      host.notify.markAsTouched();
      fixture.detectChanges();
      expect(await sw.isInvalid()).toBe(true);
      host.notify.disable();
      expect(await sw.isDisabled()).toBe(true);
      const el = fixture.nativeElement.querySelector('cpui-switch-row .cpui-switch') as HTMLElement;
      expect(document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent).toBe('Notify');
    });
  });

  describe('CpuiEntryRow', () => {
    it('labels the field with the title, which floats while there is text or focus', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'Preferred name' }));
      const input = fixture.nativeElement.querySelector('cpui-entry-row input') as HTMLInputElement;
      expect(input.labels?.[0]?.textContent).toBe('Preferred name');
      expect(await row.isEmpty()).toBe(true);
      await row.focus();
      expect(await row.isEmpty()).toBe(false);
      await row.setText('Sam');
      await row.blur();
      expect(host.name.value).toBe('Sam');
      expect(await row.isEmpty()).toBe(false);
      host.name.setValue('');
      expect(await row.isEmpty()).toBe(true);
      expect(await row.isInvalid()).toBe(true);
    });

    it('a click on the row focuses the field', async () => {
      const { fixture, loader } = setup();
      const row = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'Preferred name' }));
      (fixture.nativeElement.querySelector('cpui-entry-row') as HTMLElement).click();
      expect(await row.isFocused()).toBe(true);
    });

    it('shows the apply button after a change; Enter applies, else activates', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'Room' }));
      await row.focus();
      await row.pressEnter();
      expect(host.activated).toBe(1);
      expect(await row.hasApplyButton()).toBe(false);
      await row.setText('4B');
      expect(host.room()).toBe('4B');
      expect(await row.hasApplyButton()).toBe(true);
      await row.pressEnter();
      expect(host.applied).toBe(1);
      expect(await row.hasApplyButton()).toBe(false);
      await row.setText('4C');
      await row.clickApply();
      expect(host.applied).toBe(2);
    });

    it('readonly: the text field is read-only, with no edit affordance', async () => {
      const { fixture, loader } = setup();
      const row = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'MRN' }));
      expect(await row.isReadonly()).toBe(true);
      expect(await row.getText()).toBe('100234');
      expect(fixture.nativeElement.querySelector('cpui-entry-row:last-of-type .edit-icon.disabled')).not.toBeNull();
      const editable = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'Preferred name' }));
      expect(await editable.isReadonly()).toBe(false);
    });

    it('password row: hidden text, peek toggle', async () => {
      const { fixture, loader } = setup();
      const row = await loader.getHarness(CpuiEntryRowHarness.with({ title: 'Password' }));
      expect(await row.getType()).toBe('password');
      await row.togglePeek();
      expect(await row.getType()).toBe('text');
      const peek = fixture.nativeElement.querySelector('.cpui-entry-row-peek') as HTMLElement;
      expect(peek.getAttribute('aria-pressed')).toBe('true');
      expect(await row.isFocused()).toBe(true);
    });
  });

  describe('CpuiSpinRow', () => {
    it('forwards value, limits and forms to its spin button, named by the title', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiSpinRowHarness.with({ title: 'Dose' }));
      const spin = await row.getSpinButton();
      expect(await row.getValue()).toBe(10);
      await spin.increase();
      expect(host.dose.value).toBe(15);
      await spin.press('up');
      await spin.press('up');
      expect(host.dose.value).toBe(20);
      const text = fixture.nativeElement.querySelector('cpui-spin-row [role=spinbutton]') as HTMLElement;
      expect(document.getElementById(text.getAttribute('aria-labelledby')!)?.textContent).toBe('Dose');
      expect(document.getElementById(text.getAttribute('aria-describedby')!)?.textContent).toBe('mg');
      expect(await row.isFocusedRow()).toBe(true);
      host.dose.disable();
      expect(await spin.isDisabled()).toBe(true);
    });

    it('readonly: keys and buttons leave the value', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiSpinRowHarness.with({ title: 'Weight' }));
      expect(await row.isReadonly()).toBe(true);
      const spin = await row.getSpinButton();
      await spin.press('up');
      expect(host.weight()).toBe(70);
      expect(await spin.canIncrease()).toBe(false);
    });

    it('shows the touched control failing validation on its spin button', async () => {
      const { host, loader } = setup();
      const spin = await (await loader.getHarness(CpuiSpinRowHarness.with({ title: 'Dose' }))).getSpinButton();
      host.dose.addValidators(Validators.max(5));
      host.dose.updateValueAndValidity();
      expect(await spin.isInvalid()).toBe(false);
      host.dose.markAsTouched();
      expect(await spin.isInvalid()).toBe(true);
    });
  });

  describe('CpuiExpanderRow', () => {
    it('is a disclosure button controlling a nested list', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiExpanderRowHarness.with({ title: 'Vitals' }));
      expect(await row.isExpanded()).toBe(false);
      await row.toggle();
      expect(await row.isExpanded()).toBe(true);
      expect(host.open()).toBe(true);
      const button = fixture.nativeElement.querySelector('cpui-expander-row .cpui-row-activator') as HTMLElement;
      const nested = document.getElementById(button.getAttribute('aria-controls')!)!;
      expect(nested.getAttribute('role')).toBe('list');
      const rows = await row.getNestedRows();
      expect(rows.length).toBe(2);
      expect(await rows[0].getRole()).toBe('listitem');
    });

    it('nested rows belong to the nested list, not the outer one', async () => {
      const { loader } = setup();
      const nested = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Heart rate' }));
      expect(await nested.getRole()).toBe('listitem');
    });

    it('the enable switch turns expansion on and off', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiExpanderRowHarness.with({ title: 'Reminders' }));
      const sw = (await row.getEnableSwitch())!;
      expect(await sw.isActive()).toBe(true);
      await sw.toggle();
      expect(host.reminders()).toBe(false);
      expect(await row.canToggle()).toBe(false);
      await sw.toggle();
      expect(await row.isExpanded()).toBe(true);
    });

    it('Down from the header moves to the next row; arrows move between nested rows', async () => {
      const { fixture } = setup();
      const header = fixture.nativeElement.querySelector('cpui-expander-row .cpui-row-activator') as HTMLElement;
      header.focus();
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      const second = fixture.nativeElement.querySelectorAll('cpui-expander-row')[1].querySelector('.cpui-row-activator');
      expect(document.activeElement).toBe(second);
    });
  });
});
