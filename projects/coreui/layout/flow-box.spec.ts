// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { ListSelectionMode } from 'commonpoint-health-coreui/list';
import { CpuiFlowBox, CpuiFlowBoxChild } from './flow-box';
import { CpuiFlowBoxHarness } from './testing/flow-box-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiFlowBox, CpuiFlowBoxChild, ReactiveFormsModule],
  template: `
    <cpui-flow-box [selectionMode]="mode()" [formControl]="bed" homogeneous [maxChildrenPerLine]="3"
                  [columnSpacing]="6" style="display: grid; inline-size: 300px" aria-label="Beds">
      @for (b of beds; track b) {
        <cpui-flow-box-child [value]="b">Bed {{ b }}</cpui-flow-box-child>
      }
    </cpui-flow-box>
    <cpui-flow-box>
      <cpui-flow-box-child activatable (activated)="opened = opened + 1">Open</cpui-flow-box-child>
    </cpui-flow-box>
  `,
})
class Host {
  readonly mode = signal<ListSelectionMode>('single');
  readonly bed = new FormControl<unknown>(null, Validators.required);
  readonly beds = [1, 2, 3, 4, 5];
  opened = 0;
}

describe('CpuiFlowBox', () => {
  function setup(mode: ListSelectionMode = 'single') {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.mode.set(mode);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a listbox of options when selectable, a list otherwise', async () => {
    const { loader } = setup();
    const [box, plain] = await loader.getAllHarnesses(CpuiFlowBoxHarness);
    expect(await box.getRole()).toBe('listbox');
    expect(await box.isHomogeneous()).toBe(true);
    expect(await plain.getRole()).toBe('list');
    const children = await box.getChildren();
    expect(children.length).toBe(5);
    expect(await children[0].getRole()).toBe('option');
  });

  it('selects on click and follows forms', async () => {
    const { host, loader } = setup();
    const box = (await loader.getAllHarnesses(CpuiFlowBoxHarness))[0];
    const children = await box.getChildren();
    await children[2].click();
    expect(host.bed.value).toBe(3);
    host.bed.setValue(5);
    expect(await box.getSelectedTexts()).toEqual(['Bed 5']);
  });

  it('takes invalid and disabled from its form control', async () => {
    const { host, loader } = setup();
    const box = (await loader.getAllHarnesses(CpuiFlowBoxHarness))[0]!;
    expect(await box.isInvalid()).toBe(false);
    host.bed.markAsTouched();
    expect(await box.isInvalid()).toBe(true);
    host.bed.disable();
    const children = await box.getChildren();
    expect(await children[0]!.isDisabled()).toBe(true);
    await children[0]!.click();
    expect(host.bed.value).toBeNull();
  });

  // Up / Down go by layout (the nearest child in the next line); the unit tests
  // have no layout, so the Keyboard story's play function covers them in Chromium.
  it('Left / Right move in reading order; selection follows', async () => {
    const { host, fixture, loader } = setup();
    const children = await (await loader.getAllHarnesses(CpuiFlowBoxHarness))[0].getChildren();
    await children[0].click();
    await children[0].press(TestKey.RIGHT_ARROW);
    expect(host.bed.value).toBe(2);
    await children[1].press(TestKey.END);
    expect(host.bed.value).toBe(5);
    await children[4].press(TestKey.LEFT_ARROW);
    expect(host.bed.value).toBe(4);
    expect(fixture.nativeElement.querySelector('cpui-flow-box').style.getPropertyValue('--cpui-flow-box-max-per-line')).toBe('3');
  });

  it('an activatable child in a plain flow box emits activated', async () => {
    const { host, loader } = setup();
    const plain = (await loader.getAllHarnesses(CpuiFlowBoxHarness))[1];
    const [child] = await plain.getChildren();
    expect(await child.hasActivator()).toBe(true);
    await child.click();
    expect(host.opened).toBe(1);
  });
});
