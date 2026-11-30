// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiWrapBox, type WrapBoxJustify } from './wrap-box';
import { CpuiWrapBoxHarness } from './testing/wrap-box-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiWrapBox],
  template: `
    <cpui-wrap-box
      [childSpacing]="spacing()"
      childSpacingUnit="sp"
      [lineSpacing]="6"
      [justify]="justify()"
      [justifyLastLine]="lastLine()"
      [align]="align()"
      [packDirection]="reverse() ? 'end-to-start' : 'start-to-end'"
      [wrapReverse]="reverse()"
      [lineHomogeneous]="homogeneous()"
      [orientation]="vertical() ? 'vertical' : 'horizontal'"
    >
      <span>One</span><span>Two</span><span>Three</span>
    </cpui-wrap-box>
  `,
})
class Host {
  readonly spacing = signal(12);
  readonly justify = signal<WrapBoxJustify>('none');
  readonly lastLine = signal(false);
  readonly align = signal(0);
  readonly reverse = signal(false);
  readonly homogeneous = signal(false);
  readonly vertical = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const box = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiWrapBoxHarness);
  return { fixture, host: fixture.componentInstance, box };
}

describe('CpuiWrapBox', () => {
  it('turns the spacings into CSS lengths in their units', async () => {
    const { host, box } = await setup();
    expect(await box.getSpacing()).toEqual({ child: 'calc(12 * 1rem / 16)', line: '6px' });
    host.spacing.set(4);
    expect((await box.getSpacing()).child).toBe('calc(4 * 1rem / 16)');
  });

  it('reflects justify, justify-last-line and orientation', async () => {
    const { host, box } = await setup();
    expect(await box.getJustify()).toBe('none');
    expect(await box.getOrientation()).toBe('horizontal');
    host.justify.set('fill');
    host.lastLine.set(true);
    expect(await box.getJustify()).toBe('fill');
    expect(await box.isJustifyLastLine()).toBe(true);
    host.justify.set('spread');
    host.vertical.set(true);
    expect(await box.getJustify()).toBe('spread');
    expect(await box.getOrientation()).toBe('vertical');
  });

  it('rounds align to start, centre or end', async () => {
    const { host, box } = await setup();
    expect(await box.getAlign()).toBe('start');
    host.align.set(0.5);
    expect(await box.getAlign()).toBe('center');
    host.align.set(0.8);
    expect(await box.getAlign()).toBe('end');
  });

  it('reverses packing and wrapping', async () => {
    const { host, box } = await setup();
    expect(await box.getPackDirection()).toBe('start-to-end');
    expect(await box.isWrapReverse()).toBe(false);
    host.reverse.set(true);
    expect(await box.getPackDirection()).toBe('end-to-start');
    expect(await box.isWrapReverse()).toBe(true);
  });

  it('marks homogeneous lines', async () => {
    const { host, box } = await setup();
    expect(await box.isLineHomogeneous()).toBe(false);
    host.homogeneous.set(true);
    expect(await box.isLineHomogeneous()).toBe(true);
  });
});
