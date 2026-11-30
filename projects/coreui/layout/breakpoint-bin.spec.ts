// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiBreakpoint } from 'commonpoint-health-coreui';
import { CpuiBreakpointBin } from './breakpoint-bin';
import { CpuiBreakpointBinHarness } from './testing/breakpoint-bin-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBreakpointBin, CpuiBreakpoint],
  template: `
    <cpui-breakpoint-bin>
      <ng-template [cpuiBreakpoint]="'max-width: 600px'" [cpuiBreakpointElse]="wide"
                   (apply)="log.push('apply 600')" (unapply)="log.push('unapply 600')">
        <p id="medium"><button id="medium-button">Medium</button></p>
      </ng-template>
      <ng-template #wide><p id="wide">wide</p></ng-template>
      <ng-template [cpuiBreakpoint]="narrowCondition()" (apply)="log.push('apply narrow')" (unapply)="log.push('unapply narrow')">
        <p id="narrow">narrow</p>
      </ng-template>
      <button id="kept">Kept</button>
    </cpui-breakpoint-bin>
  `,
})
class Host {
  readonly bin = viewChild.required(CpuiBreakpointBin);
  readonly narrowCondition = signal('max-width: 300pt');
  readonly log: string[] = [];
}

describe('CpuiBreakpointBin', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const resize = async (width: number, height = 300) => {
      fixture.componentInstance.bin().resize(width, height);
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const harness = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiBreakpointBinHarness);
    return { fixture, el, resize, harness };
  }

  it('applies nothing until measured, then checks conditions against its size', async () => {
    const { el, resize, harness } = await setup();
    expect(await harness.getCurrentBreakpoint()).toBeNull();
    expect(el.querySelector('#wide')).not.toBeNull();
    await resize(800);
    expect(el.querySelector('#wide')).not.toBeNull();
    expect(el.querySelector('#medium')).toBeNull();
    await resize(600); // bounds are inclusive
    expect(await harness.getCurrentBreakpoint()).toBe('max-width: 600px');
    expect(el.querySelector('#medium')).not.toBeNull();
    expect(el.querySelector('#wide')).toBeNull();
  });

  it('applies only the last matching breakpoint, with apply / unapply around the change', async () => {
    const { fixture, el, resize, harness } = await setup();
    const log = fixture.componentInstance.log;
    await resize(500);
    expect(log).toEqual(['apply 600']);
    await resize(400); // 300pt = 400px: both match, the later one wins
    expect(await harness.getCurrentBreakpoint()).toBe('max-width: 300pt');
    expect(el.querySelector('#narrow')).not.toBeNull();
    expect(el.querySelector('#medium')).toBeNull();
    expect(el.querySelector('#wide')).not.toBeNull(); // the first breakpoint's else template
    expect(log).toEqual(['apply 600', 'unapply 600', 'apply narrow']);
    await resize(900);
    expect(log.at(-1)).toBe('unapply narrow');
  });

  it('follows condition changes', async () => {
    const { fixture, resize, harness } = await setup();
    await resize(700);
    expect(await harness.getCurrentBreakpoint()).toBeNull();
    fixture.componentInstance.narrowCondition.set('min-width: 650px');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await harness.getCurrentBreakpoint()).toBe('min-width: 650px');
  });

  it('keeps focus on an element that stays', async () => {
    const { el, resize } = await setup();
    await resize(800);
    const kept = el.querySelector('#kept') as HTMLButtonElement;
    kept.focus();
    await resize(500);
    expect(document.activeElement).toBe(kept);
  });

  it('matches() checks one condition against the size', async () => {
    const { fixture, resize } = await setup();
    const tall = fixture.componentInstance.bin().matches('min-height: 400px and min-aspect-ratio: 1/1');
    expect(tall()).toBe(false);
    await resize(500, 450);
    expect(tall()).toBe(true);
    await resize(400, 450);
    expect(tall()).toBe(false);
  });
});
