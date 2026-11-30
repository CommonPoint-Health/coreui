// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { CpuiMenuBar, CpuiMenuBarItem } from './menu-bar';
import { CpuiMenuBarHarness } from './testing/menu-bar-harness';
import { CpuiMenuItem, CpuiPopoverMenu } from './popover-menu';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiMenuBar, CpuiMenuBarItem, CpuiPopoverMenu, CpuiMenuItem],
  template: `
    <cpui-menu-bar aria-label="Application">
      <button cpui-menu-bar-item id="file" [menu]="file">File</button>
      <button cpui-menu-bar-item id="edit" [menu]="edit">Edit</button>
    </cpui-menu-bar>
    <cpui-popover-menu #file aria-label="File">
      <button cpui-menu-item id="new">New</button>
      <button cpui-menu-item id="recent-item" [submenu]="recent">Recent</button>
    </cpui-popover-menu>
    <cpui-popover-menu #recent label="Recent"><button cpui-menu-item id="one">one.txt</button></cpui-popover-menu>
    <cpui-popover-menu #edit aria-label="Edit"><button cpui-menu-item id="copy">Copy</button></cpui-popover-menu>
  `,
})
class Host {}

const CODES: Record<string, number> = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Enter: 13 };
// The CDK key managers read keyCode.
const key = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode: CODES[key], bubbles: true, cancelable: true } as KeyboardEventInit));
const active = () => (document.activeElement as HTMLElement | null)?.id;

describe('CpuiMenuBar', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  async function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    return { f, el, settle: async () => (f.detectChanges(), await f.whenStable()) };
  }

  it('is a menubar with one tab stop and arrow keys between items', async () => {
    const { f } = await setup();
    const bar = await TestbedHarnessEnvironment.loader(f).getHarness(CpuiMenuBarHarness);
    const [file, edit] = await bar.getItems();
    expect(await (await bar.host()).getAttribute('role')).toBe('menubar');
    expect(await (await file!.host()).getAttribute('role')).toBe('menuitem');
    expect([await file!.isTabStop(), await edit!.isTabStop()]).toEqual([true, false]);
    await file!.press('right');
    expect(await edit!.isFocused()).toBe(true);
    expect([await file!.isTabStop(), await edit!.isTabStop()]).toEqual([false, true]);
    await edit!.press('right');
    expect(await file!.isFocused()).toBe(true); // wraps
    await file!.press('down');
    expect(await file!.isOpen()).toBe(true);
    expect(active()).toBe('new');
  });

  it('opens a menu with Down, moves to the next menu with Right, and closes with Escape', async () => {
    const { el, settle } = await setup();
    const file = el.querySelector<HTMLElement>('#file')!;
    file.focus();
    key(file, 'ArrowDown');
    await settle();
    expect(file.getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe('new');
    key(document.activeElement!, 'ArrowRight');
    await settle();
    expect(file.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('#edit')!.getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe('copy');
    key(document.activeElement!, 'Escape');
    await settle();
    expect(el.querySelector('#edit')!.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens submenus to the side and closes one level with Left', async () => {
    const { el, settle } = await setup();
    const file = el.querySelector<HTMLElement>('#file')!;
    file.focus();
    key(file, 'ArrowDown');
    await settle();
    key(document.activeElement!, 'ArrowDown'); // Recent
    await settle();
    key(document.activeElement!, 'ArrowRight');
    await settle();
    expect(active()).toBe('one');
    expect(document.querySelectorAll('.cpui-popover').length).toBe(2);
    expect(document.querySelector('.cpui-menu-item.title')).toBeNull(); // no back item when nested
    key(document.activeElement!, 'ArrowLeft');
    await settle();
    expect(active()).toBe('recent-item');
    expect(document.querySelectorAll('.cpui-popover').length).toBe(1);
  });
});
