// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwActionRow } from './action-row';
import { AdwButtonRow } from './button-row';
import { AdwEntryRow, AdwPasswordEntryRow } from './entry-row';
import { AdwExpanderRow } from './expander-row';
import { AdwBoxedList } from './list';
import { AdwSpinRow } from './spin-row';
import { AdwSwitchRow } from './switch-row';
import { AdwActionRowHarness } from './testing/action-row-harness';
import {
  AdwButtonRowHarness,
  AdwEntryRowHarness,
  AdwExpanderRowHarness,
  AdwSpinRowHarness,
  AdwSwitchRowHarness,
} from './testing/rows-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdwBoxedList,
    AdwActionRow,
    AdwButtonRow,
    AdwSwitchRow,
    AdwEntryRow,
    AdwPasswordEntryRow,
    AdwSpinRow,
    AdwExpanderRow,
    ReactiveFormsModule,
  ],
  template: `
    <adw-boxed-list>
      <adw-button-row title="Add Allergy" startIconName="list-add-symbolic" (activated)="added = added + 1" />
      <adw-button-row title="Remove" variant="destructive" [disabled]="true" (activated)="added = added + 100" />
      <adw-switch-row title="Notify" subtitle="On critical results" [formControl]="notify" />
      <adw-entry-row title="Preferred name" [formControl]="name" />
      <adw-entry-row title="Room" showApplyButton [(text)]="room" (apply)="applied = applied + 1"
                     (entryActivated)="activated = activated + 1" />
      <adw-password-entry-row title="Password" />
      <adw-spin-row title="Dose" subtitle="mg" [min]="0" [max]="20" [step]="5" [formControl]="dose" />
      <adw-expander-row title="Vitals" [(expanded)]="open">
        <adw-action-row title="Heart rate" subtitle="72" property />
        <adw-action-row title="Temperature" subtitle="36.8" property />
      </adw-expander-row>
      <adw-expander-row title="Reminders" showEnableSwitch [(enableExpansion)]="reminders">
        <adw-action-row title="Daily" />
      </adw-expander-row>
      <adw-entry-row title="MRN" readonly [(text)]="mrn" />
      <adw-spin-row title="Weight" readonly [(value)]="weight" />
    </adw-boxed-list>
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

  describe('AdwButtonRow', () => {
    it('is always activatable through a button named by its title', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(AdwButtonRowHarness.with({ title: 'Add Allergy' }));
      expect(await row.getRole()).toBe('listitem');
      expect(await row.isActivatable()).toBe(true);
      await row.click();
      expect(host.added).toBe(1);
      const button = fixture.nativeElement.querySelector('adw-button-row .adw-row-activator') as HTMLButtonElement;
      expect(document.getElementById(button.getAttribute('aria-labelledby')!)?.textContent).toBe('Add Allergy');
    });

    it('has variants and does not activate while disabled', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(AdwButtonRowHarness.with({ title: 'Remove' }));
      expect(await row.getVariant()).toBe('destructive');
      await row.click();
      expect(host.added).toBe(0);
    });
  });

  describe('AdwSwitchRow', () => {
    it('toggles from a click on the row; the switch is named by the title', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(AdwSwitchRowHarness.with({ title: 'Notify' }));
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
      const row = await loader.getHarness(AdwSwitchRowHarness.with({ title: 'Notify' }));
      const sw = await row.getSwitch();
      host.notify.markAsTouched();
      fixture.detectChanges();
      expect(await sw.isInvalid()).toBe(true);
      host.notify.disable();
      expect(await sw.isDisabled()).toBe(true);
      const el = fixture.nativeElement.querySelector('adw-switch-row .adw-switch') as HTMLElement;
      expect(document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent).toBe('Notify');
    });
  });

  describe('AdwEntryRow', () => {
    it('labels the field with the title, which floats while there is text or focus', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(AdwEntryRowHarness.with({ title: 'Preferred name' }));
      const input = fixture.nativeElement.querySelector('adw-entry-row input') as HTMLInputElement;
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
      const row = await loader.getHarness(AdwEntryRowHarness.with({ title: 'Preferred name' }));
      (fixture.nativeElement.querySelector('adw-entry-row') as HTMLElement).click();
      expect(await row.isFocused()).toBe(true);
    });

    it('shows the apply button after a change; Enter applies, else activates', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(AdwEntryRowHarness.with({ title: 'Room' }));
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
      const row = await loader.getHarness(AdwEntryRowHarness.with({ title: 'MRN' }));
      expect(await row.isReadonly()).toBe(true);
      expect(await row.getText()).toBe('100234');
      expect(fixture.nativeElement.querySelector('adw-entry-row:last-of-type .edit-icon.disabled')).not.toBeNull();
      const editable = await loader.getHarness(AdwEntryRowHarness.with({ title: 'Preferred name' }));
      expect(await editable.isReadonly()).toBe(false);
    });

    it('password row: hidden text, peek toggle', async () => {
      const { fixture, loader } = setup();
      const row = await loader.getHarness(AdwEntryRowHarness.with({ title: 'Password' }));
      expect(await row.getType()).toBe('password');
      await row.togglePeek();
      expect(await row.getType()).toBe('text');
      const peek = fixture.nativeElement.querySelector('.adw-entry-row-peek') as HTMLElement;
      expect(peek.getAttribute('aria-pressed')).toBe('true');
      expect(await row.isFocused()).toBe(true);
    });
  });

  describe('AdwSpinRow', () => {
    it('forwards value, limits and forms to its spin button, named by the title', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(AdwSpinRowHarness.with({ title: 'Dose' }));
      const spin = await row.getSpinButton();
      expect(await row.getValue()).toBe(10);
      await spin.increase();
      expect(host.dose.value).toBe(15);
      await spin.press('up');
      await spin.press('up');
      expect(host.dose.value).toBe(20);
      const text = fixture.nativeElement.querySelector('adw-spin-row [role=spinbutton]') as HTMLElement;
      expect(document.getElementById(text.getAttribute('aria-labelledby')!)?.textContent).toBe('Dose');
      expect(document.getElementById(text.getAttribute('aria-describedby')!)?.textContent).toBe('mg');
      expect(await row.isFocusedRow()).toBe(true);
      host.dose.disable();
      expect(await spin.isDisabled()).toBe(true);
    });

    it('readonly: keys and buttons leave the value', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(AdwSpinRowHarness.with({ title: 'Weight' }));
      expect(await row.isReadonly()).toBe(true);
      const spin = await row.getSpinButton();
      await spin.press('up');
      expect(host.weight()).toBe(70);
      expect(await spin.canIncrease()).toBe(false);
    });

    it('shows the touched control failing validation on its spin button', async () => {
      const { host, loader } = setup();
      const spin = await (await loader.getHarness(AdwSpinRowHarness.with({ title: 'Dose' }))).getSpinButton();
      host.dose.addValidators(Validators.max(5));
      host.dose.updateValueAndValidity();
      expect(await spin.isInvalid()).toBe(false);
      host.dose.markAsTouched();
      expect(await spin.isInvalid()).toBe(true);
    });
  });

  describe('AdwExpanderRow', () => {
    it('is a disclosure button controlling a nested list', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(AdwExpanderRowHarness.with({ title: 'Vitals' }));
      expect(await row.isExpanded()).toBe(false);
      await row.toggle();
      expect(await row.isExpanded()).toBe(true);
      expect(host.open()).toBe(true);
      const button = fixture.nativeElement.querySelector('adw-expander-row .adw-row-activator') as HTMLElement;
      const nested = document.getElementById(button.getAttribute('aria-controls')!)!;
      expect(nested.getAttribute('role')).toBe('list');
      const rows = await row.getNestedRows();
      expect(rows.length).toBe(2);
      expect(await rows[0].getRole()).toBe('listitem');
    });

    it('nested rows belong to the nested list, not the outer one', async () => {
      const { loader } = setup();
      const nested = await loader.getHarness(AdwActionRowHarness.with({ title: 'Heart rate' }));
      expect(await nested.getRole()).toBe('listitem');
    });

    it('the enable switch turns expansion on and off', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(AdwExpanderRowHarness.with({ title: 'Reminders' }));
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
      const header = fixture.nativeElement.querySelector('adw-expander-row .adw-row-activator') as HTMLElement;
      header.focus();
      header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      const second = fixture.nativeElement.querySelectorAll('adw-expander-row')[1].querySelector('.adw-row-activator');
      expect(document.activeElement).toBe(second);
    });
  });
});
