// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwPopover } from 'adwaita-clinical/popover';
import { AdwMenuButton } from './menu-button';
import { AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from './popover-menu';
import { AdwMenuButtonHarness } from './testing/menu-button-harness';

@Component({
  imports: [AdwMenuButton, AdwPopoverMenu, AdwMenuItem, AdwMenuSection, AdwPopover],
  template: `
    <button id="main" adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main" primary></button>
    <adw-popover-menu #main aria-label="Main menu">
      <button adw-menu-item accel="Ctrl+N" (activated)="log('new')">New Window</button>
      <button adw-menu-item disabled (activated)="log('disabled')">Print</button>
      <adw-menu-section label="View">
        <button adw-menu-item-check [(checked)]="grid">Show Grid</button>
        <button adw-menu-item [submenu]="zoom">Zoom</button>
      </adw-menu-section>
      <adw-menu-section>
        <button adw-menu-item-radio [(checked)]="small">Small</button>
        <button adw-menu-item-radio [(checked)]="large">Large</button>
      </adw-menu-section>
      <button adw-menu-item (activated)="log('about')">About</button>
    </adw-popover-menu>
    <adw-popover-menu #zoom label="Zoom">
      <button adw-menu-item (activated)="log('in')">Zoom In</button>
      <button adw-menu-item (activated)="log('out')">Zoom Out</button>
    </adw-popover-menu>

    <button id="sort" adw-menu-button label="Sort" [menu]="sort" [disabled]="sortDisabled()"></button>
    <adw-popover-menu #sort aria-label="Sort">
      <button adw-menu-item>Name</button>
    </adw-popover-menu>

    <button id="info" adw-menu-button iconName="info-outline-symbolic" aria-label="Info" [popover]="info"></button>
    <adw-popover #info aria-label="Info"><button id="inside">OK</button></adw-popover>
  `,
})
class Host {
  readonly grid = signal(false);
  readonly small = signal(true);
  readonly large = signal(false);
  readonly sortDisabled = signal(false);
  readonly events: string[] = [];
  log(e: string): void {
    this.events.push(e);
  }
}

describe('AdwMenuButton / AdwPopoverMenu', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const button = (id: string) => loader.getHarness(AdwMenuButtonHarness.with({ selector: `#${id}` }));
    return { fixture, host: fixture.componentInstance, button };
  }

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is a menu button with the popup state on it', async () => {
    const { fixture, button } = setup();
    const main = await button('main');
    const el = fixture.nativeElement.querySelector('#main') as HTMLElement;
    expect(el.getAttribute('aria-haspopup')).toBe('menu');
    expect(el.getAttribute('aria-expanded')).toBe('false');
    expect(el.getAttribute('aria-keyshortcuts')).toBe('F10');
    expect(el.classList).toContain('image-button');
    await main.open();
    expect(await main.isOpen()).toBe(true);
    expect(el.getAttribute('aria-controls')).toBe(await (await (await main.getMenu())!.host()).getAttribute('id'));
    expect(el.hasAttribute('data-ac-open')).toBe(true);
    await main.close();
    expect(await main.isOpen()).toBe(false);
  });

  it('shows the label and the arrow on a text menu button', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('#sort') as HTMLElement;
    expect(el.textContent).toContain('Sort');
    expect(el.querySelector('adw-icon.arrow')).not.toBeNull();
    expect(el.classList).toContain('text-button');
    expect(el.classList).toContain('arrow-button');
  });

  it('gives the items menu roles, states and accelerators', async () => {
    const { button } = setup();
    const main = await button('main');
    await main.open();
    const menu = (await main.getMenu())!;
    expect(await menu.getLabel()).toBe('Main menu');
    expect(await menu.getSectionTitles()).toEqual(['View']);
    const items = await menu.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual([
      'New Window', 'Print', 'Show Grid', 'Zoom', 'Small', 'Large', 'About',
    ]);
    expect(await Promise.all(items.map((i) => i.getRole()))).toEqual([
      'menuitem', 'menuitem', 'menuitemcheckbox', 'menuitem', 'menuitemradio', 'menuitemradio', 'menuitem',
    ]);
    expect(await items[0].getAccel()).toBe('Ctrl+N');
    expect(await items[1].isDisabled()).toBe(true);
    expect(await items[3].hasSubmenu()).toBe(true);
    expect(await items[4].isChecked()).toBe(true);
  });

  it('opens on Down with the first item focused and on Up with the last', async () => {
    const { button } = setup();
    const main = await button('main');
    await main.pressKey(TestKey.DOWN_ARROW);
    let menu = (await main.getMenu())!;
    expect(await (await menu.getFocusedItem())!.getText()).toBe('New Window');
    await menu.pressKey(TestKey.ESCAPE);
    expect(await main.isOpen()).toBe(false);
    expect(await main.isFocused()).toBe(true);
    await main.pressKey(TestKey.UP_ARROW);
    menu = (await main.getMenu())!;
    expect(await (await menu.getFocusedItem())!.getText()).toBe('About');
  });

  it('moves with arrows, Home / End and typeahead, including disabled items', async () => {
    const { button } = setup();
    const main = await button('main');
    await main.pressKey(TestKey.DOWN_ARROW);
    const menu = (await main.getMenu())!;
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('Print');
    await menu.pressKey(TestKey.END);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('About');
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('New Window');
    await menu.pressKey('z');
    await new Promise((r) => setTimeout(r, 250));
    expect(await (await menu.getFocusedItem())!.getText()).toBe('Zoom');
  });

  it('activates an item, emits and closes; disabled items do nothing', async () => {
    const { host, button } = setup();
    const main = await button('main');
    await main.open();
    let menu = (await main.getMenu())!;
    await (await menu.getItems({ text: 'Print' }))[0].click();
    expect(host.events).toEqual([]);
    expect(await main.isOpen()).toBe(true);
    await (await menu.getItems({ text: 'New Window' }))[0].click();
    expect(host.events).toEqual(['new']);
    expect(await main.isOpen()).toBe(false);
    await main.open();
    menu = (await main.getMenu())!;
    await (await menu.getItems({ text: 'Show Grid' }))[0].click();
    expect(host.grid()).toBe(true);
  });

  it('keeps radios exclusive within their section', async () => {
    const { host, button } = setup();
    const main = await button('main');
    await main.open();
    const menu = (await main.getMenu())!;
    await (await menu.getItems({ text: 'Large' }))[0].click();
    expect(host.large()).toBe(true);
    expect(host.small()).toBe(false);
  });

  it('slides a submenu in, with a back item, and back again', async () => {
    const { host, button } = setup();
    const main = await button('main');
    await main.pressKey(TestKey.DOWN_ARROW);
    let menu = (await main.getMenu())!;
    await menu.pressKey(TestKey.END); // About
    await menu.pressKey(TestKey.UP_ARROW); // Large
    await menu.pressKey(TestKey.UP_ARROW); // Small
    await menu.pressKey(TestKey.UP_ARROW); // Zoom
    await menu.pressKey(TestKey.RIGHT_ARROW);
    menu = (await main.getMenu())!;
    expect(await menu.isSubmenu()).toBe(true);
    expect(await menu.getLabel()).toBe('Zoom');
    const items = await menu.getItems();
    expect(await items[0].isBackItem()).toBe(true);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('Zoom');
    expect(await (await menu.getFocusedItem())!.isBackItem()).toBe(true);
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('Zoom In');
    await menu.pressKey(TestKey.LEFT_ARROW);
    menu = (await main.getMenu())!;
    expect(await menu.isSubmenu()).toBe(false);
    expect(await (await menu.getFocusedItem())!.getText()).toBe('Zoom');
    // Synthetic Enter does not click a native button in tests; a click does the same.
    await (await menu.getFocusedItem())!.click();
    menu = (await main.getMenu())!;
    await (await menu.getItems({ text: 'Zoom Out' }))[0].click();
    expect(host.events).toEqual(['out']);
    expect(await main.isOpen()).toBe(false);
  });

  it('opens with F10 when primary', async () => {
    const { fixture, button } = setup();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await (await button('main')).isOpen()).toBe(true);
    expect(await (await button('sort')).isOpen()).toBe(false);
  });

  it('does not open when disabled', async () => {
    const { fixture, host, button } = setup();
    host.sortDisabled.set(true);
    fixture.detectChanges();
    const sort = await button('sort');
    await sort.pressKey(TestKey.DOWN_ARROW);
    expect(await sort.isOpen()).toBe(false);
  });

  it('opens a popover as a dialog', async () => {
    const { fixture, button } = setup();
    const info = await button('info');
    const el = fixture.nativeElement.querySelector('#info') as HTMLElement;
    expect(el.getAttribute('aria-haspopup')).toBe('dialog');
    await info.pressKey(TestKey.ENTER);
    await (await info.host()).click();
    expect(await info.isOpen()).toBe(true);
    expect((document.activeElement as HTMLElement).id).toBe('inside');
  });
});
