// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiCheck } from './check';
import { CpuiCheckHarness } from './testing/check-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCheck, ReactiveFormsModule],
  template: `
    <label><input type="checkbox" cpui-check id="consent" [formControl]="consent" /> Consent given</label>
    <label><input type="checkbox" cpui-check id="mixed" [indeterminate]="mixed()" selectionMode /> All results</label>
    <div role="radiogroup" aria-label="Route">
      <label><input type="radio" cpui-check name="route" value="oral" [formControl]="route" /> Oral</label>
      <label><input type="radio" cpui-check name="route" value="iv" [formControl]="route" /> IV</label>
    </div>
  `,
})
class Host {
  readonly consent = new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue });
  readonly route = new FormControl('oral', { nonNullable: true });
  readonly mixed = signal(true);
}

describe('CpuiCheck', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('keeps the native input', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('#consent') as HTMLInputElement;
    expect(el.type).toBe('checkbox');
    expect(el.labels?.[0]?.textContent?.trim()).toBe('Consent given');
    expect(el.classList.contains('cpui-check')).toBe(true);
  });

  it('binds check boxes through Angular forms and reflects aria-invalid once touched', async () => {
    const { host, loader } = setup();
    const consent = await loader.getHarness(CpuiCheckHarness.with({ selector: '#consent' }));
    expect(await consent.isChecked()).toBe(false);
    expect(await consent.isInvalid()).toBe(false);
    await consent.focus();
    await consent.blur();
    expect(await consent.isInvalid()).toBe(true);
    await consent.check();
    expect(host.consent.value).toBe(true);
    expect(await consent.isInvalid()).toBe(false);
    host.consent.setValue(false);
    expect(await consent.isChecked()).toBe(false);
    host.consent.disable();
    expect(await consent.isDisabled()).toBe(true);
  });

  it('binds radio groups through Angular forms', async () => {
    const { host, loader } = setup();
    const iv = await loader.getHarness(CpuiCheckHarness.with({ type: 'radio', value: 'iv' }));
    const oral = await loader.getHarness(CpuiCheckHarness.with({ type: 'radio', value: 'oral' }));
    expect(await oral.isChecked()).toBe(true);
    await iv.check();
    expect(host.route.value).toBe('iv');
    expect(await oral.isChecked()).toBe(false);
  });

  it('reflects indeterminate and selection mode', async () => {
    const { host, loader } = setup();
    const mixed = await loader.getHarness(CpuiCheckHarness.with({ selector: '#mixed' }));
    expect(await mixed.isIndeterminate()).toBe(true);
    expect(await mixed.isSelectionMode()).toBe(true);
    host.mixed.set(false);
    expect(await mixed.isIndeterminate()).toBe(false);
  });
});
