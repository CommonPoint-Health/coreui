// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwSwitch } from './switch';
import { AdwSwitchHarness } from './testing/switch-harness';

@Component({
  imports: [AdwSwitch, ReactiveFormsModule],
  template: `
    <label for="wifi">Wi-Fi</label>
    <button adw-switch id="wifi" [(active)]="wifi" [disabled]="disabled()"></button>
    <button adw-switch aria-label="Bluetooth" [formControl]="bluetooth"></button>
    <button adw-switch aria-label="Consent" [formControl]="consent"></button>
  `,
})
class Host {
  readonly wifi = signal(false);
  readonly disabled = signal(false);
  readonly bluetooth = new FormControl(true, { nonNullable: true });
  readonly consent = new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue });
}

describe('AdwSwitch', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a native button with the switch role, labelled by its <label>', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('#wifi') as HTMLButtonElement;
    expect(el.getAttribute('role')).toBe('switch');
    expect(el.type).toBe('button');
    expect(el.labels?.[0]?.textContent).toBe('Wi-Fi');
    expect(el.getAttribute('aria-checked')).toBe('false');
    // The on/off shapes are decorative.
    for (const icon of el.querySelectorAll('.adw-icon')) expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('toggles on click and through the model', async () => {
    const { host, loader } = setup();
    const wifi = await loader.getHarness(AdwSwitchHarness.with({ selector: '#wifi' }));
    await wifi.toggle();
    expect(await wifi.isActive()).toBe(true);
    expect(host.wifi()).toBe(true);
    host.wifi.set(false);
    expect(await wifi.isActive()).toBe(false);
  });

  it('does not toggle while disabled', async () => {
    const { host, loader } = setup();
    host.disabled.set(true);
    const wifi = await loader.getHarness(AdwSwitchHarness.with({ selector: '#wifi', disabled: true }));
    await wifi.toggle();
    expect(await wifi.isActive()).toBe(false);
  });

  it('works as a form control', async () => {
    const { host, loader } = setup();
    const bt = await loader.getHarness(AdwSwitchHarness.with({ label: 'Bluetooth' }));
    expect(await bt.isActive()).toBe(true);
    await bt.toggle();
    expect(host.bluetooth.value).toBe(false);
    expect(host.bluetooth.dirty).toBe(true);
    await bt.blur();
    expect(host.bluetooth.touched).toBe(true);
    host.bluetooth.disable();
    expect(await bt.isDisabled()).toBe(true);
    host.bluetooth.enable();
    host.bluetooth.setValue(true);
    expect(await bt.isActive()).toBe(true);
  });

  it('sets aria-invalid once an invalid control is touched', async () => {
    const { loader } = setup();
    const consent = await loader.getHarness(AdwSwitchHarness.with({ label: 'Consent' }));
    expect(await consent.isInvalid()).toBe(false);
    await consent.focus();
    await consent.blur();
    expect(await consent.isInvalid()).toBe(true);
    await consent.toggle();
    expect(await consent.isInvalid()).toBe(false);
  });
});
