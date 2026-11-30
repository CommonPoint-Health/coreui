// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiSwitch } from './switch';
import { CpuiSwitchHarness } from './testing/switch-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSwitch, ReactiveFormsModule],
  template: `
    <label for="wifi">Wi-Fi</label>
    <button cpui-switch id="wifi" [(active)]="wifi" [disabled]="disabled()"></button>
    <button cpui-switch aria-label="Bluetooth" [formControl]="bluetooth"></button>
    <button cpui-switch aria-label="Consent" [formControl]="consent"></button>
    <button cpui-switch aria-label="Share" [(active)]="share" [state]="saved()" (stateSet)="requests.push($event)"></button>
  `,
})
class Host {
  readonly wifi = signal(false);
  readonly disabled = signal(false);
  readonly bluetooth = new FormControl(true, { nonNullable: true });
  readonly consent = new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue });
  readonly share = signal(false);
  readonly saved = signal<boolean | undefined>(false);
  readonly requests: boolean[] = [];
}

describe('CpuiSwitch', () => {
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
    for (const icon of el.querySelectorAll('.cpui-icon')) expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('toggles on click and through the model', async () => {
    const { host, loader } = setup();
    const wifi = await loader.getHarness(CpuiSwitchHarness.with({ selector: '#wifi' }));
    await wifi.toggle();
    expect(await wifi.isActive()).toBe(true);
    expect(host.wifi()).toBe(true);
    host.wifi.set(false);
    expect(await wifi.isActive()).toBe(false);
  });

  it('does not toggle while disabled', async () => {
    const { host, loader } = setup();
    host.disabled.set(true);
    const wifi = await loader.getHarness(CpuiSwitchHarness.with({ selector: '#wifi', disabled: true }));
    await wifi.toggle();
    expect(await wifi.isActive()).toBe(false);
  });

  it('works as a form control', async () => {
    const { host, loader } = setup();
    const bt = await loader.getHarness(CpuiSwitchHarness.with({ label: 'Bluetooth' }));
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
    const consent = await loader.getHarness(CpuiSwitchHarness.with({ label: 'Consent' }));
    expect(await consent.isInvalid()).toBe(false);
    await consent.focus();
    await consent.blur();
    expect(await consent.isInvalid()).toBe(true);
    await consent.toggle();
    expect(await consent.isInvalid()).toBe(false);
  });

  it('follows active with its state unless state is bound', async () => {
    const { loader } = setup();
    const wifi = await loader.getHarness(CpuiSwitchHarness.with({ selector: '#wifi' }));
    expect(await wifi.getState()).toBe(false);
    await wifi.toggle();
    expect(await wifi.getState()).toBe(true);
  });

  it('keeps a delayed state until the app sets it (GtkSwitch::state-set)', async () => {
    const { host, loader } = setup();
    const share = await loader.getHarness(CpuiSwitchHarness.with({ label: 'Share' }));
    await share.toggle();
    // The slider moves at once; the trough waits for the save.
    expect(await share.isActive()).toBe(true);
    expect(await share.getState()).toBe(false);
    expect(host.requests).toEqual([true]);
    host.saved.set(true);
    expect(await share.getState()).toBe(true);
    // A failed save: the app puts the switch back.
    await share.toggle();
    expect(host.requests).toEqual([true, false]);
    expect(await share.getState()).toBe(true);
    host.share.set(true);
    expect(await share.isActive()).toBe(true);
    // Unbinding the state makes it follow active again.
    host.saved.set(undefined);
    host.share.set(false);
    expect(await share.getState()).toBe(false);
  });

  it('emits stateSet only for the user, not for writes from code', async () => {
    const { host, fixture } = setup();
    host.share.set(true);
    fixture.detectChanges();
    expect(host.requests).toEqual([]);
  });
});
