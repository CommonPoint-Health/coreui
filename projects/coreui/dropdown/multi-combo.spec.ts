// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiMultiCombo } from './multi-combo';
import { CpuiOption } from './option';
import { CpuiMultiComboHarness } from './testing/multi-combo-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiMultiCombo, CpuiOption, ReactiveFormsModule],
  template: `
    <cpui-multi-combo aria-label="Care team" [formControl]="team" [readonly]="readonly()">
      <cpui-option value="kim">Dr. Kim</cpui-option>
      <cpui-option value="osei">Dr. Osei</cpui-option>
      <cpui-option value="patel">Dr. Patel</cpui-option>
      <cpui-option value="rao">Nurse Rao</cpui-option>
      <cpui-option value="lab" iconName="people-symbolic">Lab results pool</cpui-option>
    </cpui-multi-combo>
  `,
})
class Host {
  readonly team = new FormControl<string[]>(['kim'], { nonNullable: true });
  readonly readonly = signal(false);
}

describe('CpuiMultiCombo', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, combo: () => loader.getHarness(CpuiMultiComboHarness) };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows the chosen values as chips and lists options as multi-selectable', async () => {
    const { combo } = setup();
    const c = await combo();
    expect(await c.getChipLabels()).toEqual(['Dr. Kim']);
    await c.focus();
    await c.pressKey(TestKey.DOWN_ARROW);
    expect(await c.isOpen()).toBe(true);
    expect(await c.isMultiselectable()).toBe(true);
    const options = await c.getOptions();
    expect(await options[0].isSelected()).toBe(true);
    expect(await options[1].isSelected()).toBe(false);
  });

  it('readonly: keeps the chips, stays closed and removes nothing', async () => {
    const { fixture, host, combo } = setup();
    host.readonly.set(true);
    fixture.detectChanges();
    const c = await combo();
    expect(await c.isReadonly()).toBe(true);
    expect(await (await c.getChips())[0].isRemovable()).toBe(false);
    await c.focus();
    await c.pressKey(TestKey.DOWN_ARROW);
    await c.pressKey(TestKey.BACKSPACE);
    expect(await c.isOpen()).toBe(false);
    expect(host.team.value).toEqual(['kim']);
  });

  it('toggles the active option with Enter and keeps the list open', async () => {
    const { host, combo } = setup();
    const c = await combo();
    await c.focus();
    await c.type('dr');
    expect(await c.isOpen()).toBe(true);
    await c.pressKey(TestKey.DOWN_ARROW);
    await c.pressKey(TestKey.ENTER);
    expect(host.team.value).toEqual(['kim', 'osei']);
    expect(await c.isOpen()).toBe(true);
    await c.pressKey(TestKey.UP_ARROW);
    await c.pressKey(TestKey.ENTER);
    expect(host.team.value).toEqual(['osei']);
    expect(await c.getChipLabels()).toEqual(['Dr. Osei']);
  });

  it('toggles with a click', async () => {
    const { host, combo } = setup();
    const c = await combo();
    await c.focus();
    await c.pressKey(TestKey.DOWN_ARROW);
    const options = await c.getOptions();
    await options[3].click();
    expect(host.team.value).toEqual(['kim', 'rao']);
    expect(await c.isOpen()).toBe(true);
  });

  it('removes the last chip with Backspace in an empty field, and a chip by its button', async () => {
    const { host, combo } = setup();
    host.team.setValue(['kim', 'osei', 'patel']);
    const c = await combo();
    await c.focus();
    await c.pressKey(TestKey.BACKSPACE);
    expect(host.team.value).toEqual(['kim', 'osei']);
    const [kim] = await c.getChips();
    expect(await kim.getRemoveLabel()).toBe('Remove Dr. Kim');
    await kim.remove();
    expect(host.team.value).toEqual(['osei']);
  });

  it('drops typed text when focus leaves', async () => {
    const { combo } = setup();
    const c = await combo();
    await c.focus();
    await c.type('pat');
    await c.blur();
    expect(await c.getText()).toBe('');
    expect(await c.isOpen()).toBe(false);
  });

  it('follows the form control disabled state', async () => {
    const { host, combo } = setup();
    host.team.disable();
    expect(await (await combo()).isDisabled()).toBe(true);
  });

  it('is invalid once the touched control fails validation', async () => {
    const { host, combo } = setup();
    host.team.addValidators(Validators.required);
    host.team.setValue([]);
    const c = await combo();
    expect(await c.isInvalid()).toBe(false);
    host.team.markAsTouched();
    expect(await c.isInvalid()).toBe(true);
    host.team.setValue(['osei']);
    expect(await c.isInvalid()).toBe(false);
  });

  it('clears the typed text after choosing an option, and keeps the list open', async () => {
    const { host, combo } = setup();
    const c = await combo();
    await c.focus();
    await c.type('dr. o');
    await c.pressKey(TestKey.ENTER);
    expect(host.team.value).toEqual(['kim', 'osei']);
    expect(await c.getText()).toBe('');
    expect(await c.isOpen()).toBe(true);
    expect((await c.getOptions()).length).toBe(5);
  });

  it("shows an option's icon on its chip", async () => {
    const { host, combo } = setup();
    host.team.setValue(['kim', 'lab']);
    const chips = await (await combo()).getChips();
    expect(await chips[0].getIconName()).toBeNull();
    expect(await chips[1].getIconName()).toBe('people-symbolic');
  });
});
