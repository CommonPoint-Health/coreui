// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiMenuItem, CpuiPopoverMenu } from './popover-menu';
import { CpuiSplitButton } from './split-button';
import { CpuiSplitButtonHarness } from './testing/split-button-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSplitButton, CpuiPopoverMenu, CpuiMenuItem],
  template: `
    <cpui-split-button id="sign" label="Sign" [menu]="m" [disabled]="off()" [flat]="flat()" (clicked)="clicks = clicks + 1" />
    <cpui-split-button id="print" iconName="printer-symbolic" aria-label="Print" variant="suggested" [menu]="m" />
    <cpui-popover-menu #m aria-label="Sign options">
      <button cpui-menu-item>Sign and close</button>
    </cpui-popover-menu>
  `,
})
class Host {
  clicks = 0;
  readonly off = signal(false);
  readonly flat = signal(false);
}

describe('CpuiSplitButton', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, loader };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is a group whose main button is named by the label and whose dropdown says "More Options"', async () => {
    const { fixture, loader } = setup();
    const el = fixture.nativeElement.querySelector('#sign') as HTMLElement;
    expect(el.getAttribute('role')).toBe('group');
    const labelId = el.getAttribute('aria-labelledby')!;
    expect(el.querySelector(`#${labelId}`)!.textContent!.trim()).toBe('Sign');
    expect(el.classList).toContain('text-button');
    const split = await loader.getHarness(CpuiSplitButtonHarness.with({ label: 'Sign' }));
    const dropdown = await split.getDropdown();
    expect(await (await dropdown.host()).getAttribute('aria-label')).toBe('More Options');
    expect(await (await dropdown.host()).getAttribute('aria-haspopup')).toBe('menu');
  });

  it('emits clicked from the main button and opens the menu from the dropdown', async () => {
    const { host, loader } = setup();
    const split = await loader.getHarness(CpuiSplitButtonHarness.with({ selector: '#sign' }));
    await split.click();
    expect(host.clicks).toBe(1);
    const dropdown = await split.getDropdown();
    await dropdown.open();
    expect(await dropdown.isOpen()).toBe(true);
    expect(await (await dropdown.getMenu())!.getLabel()).toBe('Sign options');
    expect(host.clicks).toBe(1);
  });

  it('names an icon split button by its aria-label and passes the variant on', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('#print') as HTMLElement;
    expect(el.getAttribute('aria-label')).toBe('Print');
    expect(el.querySelector('.main')!.getAttribute('aria-label')).toBe('Print');
    expect(el.classList).toContain('suggested-action');
    expect(el.classList).toContain('image-button');
    expect(el.querySelector('.main')!.classList).toContain('opaque');
  });

  it('disables both halves', async () => {
    const { fixture, host, loader } = setup();
    host.off.set(true);
    fixture.detectChanges();
    const split = await loader.getHarness(CpuiSplitButtonHarness.with({ selector: '#sign' }));
    expect(await split.isDisabled()).toBe(true);
    expect(await (await split.getDropdown()).isDisabled()).toBe(true);
  });
});
