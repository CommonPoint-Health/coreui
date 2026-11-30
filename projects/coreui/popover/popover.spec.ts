// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiPopover, CpuiPopoverContent, CpuiPopoverTrigger, popoverSide } from './popover';
import { CpuiPopoverHarness } from './testing/popover-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiPopover, CpuiPopoverTrigger, CpuiPopoverContent],
  template: `
    <button id="a" [cpuiPopoverTrigger]="pa">Details</button>
    <cpui-popover #pa aria-label="Details" [hasArrow]="arrow()" [(open)]="open">
      <p>Last dose 08:00</p>
      <button id="inner">Edit</button>
    </cpui-popover>

    <button id="b" [cpuiPopoverTrigger]="pb">Pinned</button>
    <cpui-popover #pb aria-label="Pinned" [autohide]="false">
      <ng-template cpuiPopoverContent><button id="lazy">Lazy</button></ng-template>
    </cpui-popover>

    <button id="outside">Outside</button>
  `,
})
class Host {
  readonly arrow = signal(true);
  readonly open = signal(false);
}

describe('CpuiPopover', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('opens from its trigger as a named dialog and reflects the state on the trigger', async () => {
    const { fixture, host, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    const trigger = fixture.nativeElement.querySelector('#a') as HTMLElement;
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await pop.open();
    expect(await pop.isOpen()).toBe(true);
    expect(host.open()).toBe(true);
    expect(await pop.getRole()).toBe('dialog');
    expect(await pop.getText()).toContain('Last dose 08:00');
    const box = await pop.box();
    expect(await box!.getAttribute('aria-label')).toBe('Details');
    expect(await pop.getSide()).toBe('below');
    await pop.close();
    expect(await pop.isOpen()).toBe(false);
    expect(host.open()).toBe(false);
  });

  it('moves focus in on open and back to the trigger on Escape (autohide)', async () => {
    const { loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    expect((document.activeElement as HTMLElement).id).toBe('inner');
    await pop.pressEscape();
    expect(await pop.isOpen()).toBe(false);
    expect((document.activeElement as HTMLElement).id).toBe('a');
  });

  it('wraps Tab and Shift+Tab inside an autohide popover, with no focus-trap anchors', async () => {
    const { loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    const inner = document.getElementById('inner') as HTMLElement;
    const box = inner.closest('.cpui-popover') as HTMLElement;
    expect(box.querySelector('[aria-hidden="true"][tabindex]')).toBeNull();
    const tab = (shiftKey: boolean) => {
      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(event);
      return event.defaultPrevented;
    };
    // The only tabbable control is both first and last: Tab and Shift+Tab stay on it.
    expect(tab(false)).toBe(true);
    expect(document.activeElement).toBe(inner);
    expect(tab(true)).toBe(true);
    expect(document.activeElement).toBe(inner);
    // From the box itself (nothing tabbable focused), Tab goes to the first control and Shift+Tab to the last.
    box.tabIndex = -1;
    box.focus();
    expect(tab(false)).toBe(true);
    expect(document.activeElement).toBe(inner);
    box.focus();
    expect(tab(true)).toBe(true);
    expect(document.activeElement).toBe(inner);
  });

  it('closes on a click outside, but not on a click on its trigger (which toggles it)', async () => {
    const { fixture, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    const outside = fixture.nativeElement.querySelector('#outside') as HTMLElement;
    outside.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(false);
  });

  it('closes when keyboard focus leaves it (autohide)', async () => {
    const { fixture, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    (fixture.nativeElement.querySelector('#outside') as HTMLElement).focus();
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(false);
  });

  it('stays open when a press on its trigger moves focus elsewhere, so the click closes it (WebKit)', async () => {
    const { fixture, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    const trigger = fixture.nativeElement.querySelector('#a') as HTMLElement;
    // WebKit does not focus a pressed button: focus leaves for the page instead.
    trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, buttons: 1, detail: 1 }));
    trigger.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, buttons: 1 }));
    (fixture.nativeElement.querySelector('#outside') as HTMLElement).focus();
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(true);
    trigger.click();
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(false);
  });

  it('without autohide stays open on outside clicks, does not take focus, and creates lazy content', async () => {
    const { fixture, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#b' }));
    expect(document.querySelector('#lazy')).toBeNull();
    await pop.open();
    expect(document.querySelector('#lazy')).not.toBeNull();
    expect(await pop.hasFocusInside()).toBe(false);
    const outside = fixture.nativeElement.querySelector('#outside') as HTMLElement;
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    outside.focus();
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(true);
    await pop.close();
    expect(document.querySelector('#lazy')).toBeNull();
  });

  it('opens and closes through [(open)] once it has an anchor', async () => {
    const { fixture, host, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    host.open.set(true);
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(true);
    host.open.set(false);
    fixture.detectChanges();
    expect(await pop.isOpen()).toBe(false);
  });

  it('draws the arrow only with hasArrow', async () => {
    const { fixture, host, loader } = setup();
    const pop = await loader.getHarness(CpuiPopoverHarness.with({ selector: '#a' }));
    await pop.open();
    expect(document.querySelector('.cpui-popover-arrow')).not.toBeNull();
    await pop.close();
    host.arrow.set(false);
    fixture.detectChanges();
    await pop.open();
    expect(document.querySelector('.cpui-popover-arrow')).toBeNull();
    expect(document.querySelector('.cpui-popover.has-arrow')).toBeNull();
  });

  it('maps CDK connection pairs to sides', () => {
    const pair = (originX: string, originY: string, overlayX: string, overlayY: string) =>
      ({ originX, originY, overlayX, overlayY }) as Parameters<typeof popoverSide>[0];
    expect(popoverSide(pair('center', 'bottom', 'center', 'top'))).toBe('below');
    expect(popoverSide(pair('center', 'top', 'center', 'bottom'))).toBe('above');
    expect(popoverSide(pair('end', 'center', 'start', 'center'))).toBe('end');
    expect(popoverSide(pair('start', 'center', 'end', 'center'))).toBe('start');
  });
});
