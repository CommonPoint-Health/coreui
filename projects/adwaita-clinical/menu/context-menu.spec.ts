// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwContextMenu, isContextMenuKey } from './context-menu';
import { AdwMenuItem, AdwPopoverMenu } from './popover-menu';
import { AdwContextMenuHarness } from './testing/context-menu-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwContextMenu, AdwPopoverMenu, AdwMenuItem],
  template: `
    <button id="target" [adwContextMenu]="withMenu() ? menu : null" adwContextMenuContext="item-1"
            (menuOpened)="opened.push($event)" (menuClosed)="closed = closed + 1">Item</button>
    <adw-popover-menu #menu aria-label="Item">
      <button adw-menu-item>Customize</button>
    </adw-popover-menu>
  `,
})
class Host {
  readonly withMenu = signal(true);
  readonly menu = viewChild.required(AdwPopoverMenu);
  opened: unknown[] = [];
  closed = 0;
}

describe('AdwContextMenu', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, target: () => loader.getHarness(AdwContextMenuHarness) };
  }

  it('opens on a right click with its context, and reports closing', async () => {
    const { fixture, host, target } = setup();
    const harness = await target();
    await harness.openContextMenu('mouse');
    expect(host.menu().isOpen()).toBe(true);
    expect(host.opened).toEqual(['item-1']);
    host.menu().close();
    fixture.detectChanges();
    expect(host.closed).toBe(1);
  });

  it('opens on Shift+F10 with the first item focused', async () => {
    const { host, target } = setup();
    await (await target()).openContextMenu('keyboard');
    await new Promise((r) => setTimeout(r, 20));
    expect(host.menu().isOpen()).toBe(true);
    expect(document.activeElement?.textContent?.trim()).toBe('Customize');
  });

  it('leaves the browser menu alone without a menu', () => {
    const { fixture, host } = setup();
    host.withMenu.set(false);
    fixture.detectChanges();
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    fixture.nativeElement.querySelector('#target').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('knows GTK’s menu keys', () => {
    expect(isContextMenuKey(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true }))).toBe(true);
    expect(isContextMenuKey(new KeyboardEvent('keydown', { key: 'ContextMenu' }))).toBe(true);
    expect(isContextMenuKey(new KeyboardEvent('keydown', { key: 'F10' }))).toBe(false);
    expect(isContextMenuKey(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, ctrlKey: true }))).toBe(false);
  });
});
