// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiPopover } from 'commonpoint-health-coreui/popover';
import { CpuiMenuButton } from './menu-button';
import { CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from './popover-menu';
import { CpuiMenuButtonHarness } from './testing/menu-button-harness';
import { CpuiMenuSectionHarness } from './testing/menu-section-harness';
import { CpuiPopoverMenuHarness } from './testing/popover-menu-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiMenuButton, CpuiPopoverMenu, CpuiMenuItem, CpuiMenuSection, CpuiPopover],
  template: `
    <button id="main" cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main" primary></button>
    <cpui-popover-menu #main aria-label="Main menu">
      <button cpui-menu-item accel="Ctrl+N" (activated)="log('new')">New Window</button>
      <button cpui-menu-item disabled (activated)="log('disabled')">Print</button>
      <cpui-menu-section label="View">
        <button cpui-menu-item-check [(checked)]="grid">Show Grid</button>
        <button cpui-menu-item [submenu]="zoom">Zoom</button>
      </cpui-menu-section>
      <cpui-menu-section>
        <button cpui-menu-item-radio [(checked)]="small">Small</button>
        <button cpui-menu-item-radio [(checked)]="large">Large</button>
      </cpui-menu-section>
      <button cpui-menu-item (activated)="log('about')">About</button>
    </cpui-popover-menu>
    <cpui-popover-menu #zoom label="Zoom">
      <button cpui-menu-item (activated)="log('in')">Zoom In</button>
      <button cpui-menu-item (activated)="log('out')">Zoom Out</button>
    </cpui-popover-menu>

    <button id="sort" cpui-menu-button label="Sort" [menu]="sort" [disabled]="sortDisabled()" [(active)]="sortActive"></button>
    <cpui-popover-menu #sort aria-label="Sort">
      <button cpui-menu-item>Name</button>
    </cpui-popover-menu>

    <button id="info" cpui-menu-button iconName="info-outline-symbolic" aria-label="Info" [popover]="info"></button>
    <cpui-popover #info aria-label="Info"><button id="inside">OK</button></cpui-popover>
  `,
})
class Host {
  readonly grid = signal(false);
  readonly small = signal(true);
  readonly large = signal(false);
  readonly sortDisabled = signal(false);
  readonly sortActive = signal(false);
  readonly events: string[] = [];
  log(e: string): void {
    this.events.push(e);
  }
}

describe('CpuiMenuButton / CpuiPopoverMenu', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const button = (id: string) => loader.getHarness(CpuiMenuButtonHarness.with({ selector: `#${id}` }));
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
    expect(el.hasAttribute('data-cpui-open')).toBe(true);
    await main.close();
    expect(await main.isOpen()).toBe(false);
  });

  it('shows the label and the arrow on a text menu button', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('#sort') as HTMLElement;
    expect(el.textContent).toContain('Sort');
    expect(el.querySelector('cpui-icon.arrow')).not.toBeNull();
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

  it('reports the popup state through [(active)]', async () => {
    const { fixture, host, button } = setup();
    const sort = await button('sort');
    await sort.open();
    expect(host.sortActive()).toBe(true);
    await (await (await sort.getMenu())!.getItems({ text: 'Name' }))[0].click();
    fixture.detectChanges();
    expect(await sort.isOpen()).toBe(false);
    expect(host.sortActive()).toBe(false);
  });

  it('opens and closes from code through active, with focus in the menu and back on the button', async () => {
    const { fixture, host, button } = setup();
    const sort = await button('sort');
    host.sortActive.set(true);
    fixture.detectChanges();
    expect(await sort.isOpen()).toBe(true);
    const focused = await (await sort.getMenu())!.getFocusedItem();
    expect(await focused?.getText()).toBe('Name');
    host.sortActive.set(false);
    fixture.detectChanges();
    expect(await sort.isOpen()).toBe(false);
    expect(await sort.isFocused()).toBe(true);
  });

  it('keeps active false when a disabled button is opened from code', async () => {
    const { fixture, host, button } = setup();
    host.sortDisabled.set(true);
    fixture.detectChanges();
    host.sortActive.set(true);
    fixture.detectChanges();
    expect(await (await button('sort')).isOpen()).toBe(false);
    expect(host.sortActive()).toBe(false);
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

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiMenuButton, CpuiPopoverMenu, CpuiMenuItem, CpuiMenuSection],
  template: `
    <button id="edit" cpui-menu-button iconName="open-menu-symbolic" aria-label="Edit menu" [menu]="edit"></button>
    <cpui-popover-menu #edit aria-label="Edit menu">
      <cpui-menu-section displayHint="circular-buttons">
        <button cpui-menu-item-radio iconName="sun-with-moon-symbolic" [(checked)]="system">Follow System</button>
        <button cpui-menu-item-radio iconName="sun-symbolic" [(checked)]="light">Light</button>
        <button cpui-menu-item-radio iconName="moon-symbolic" [(checked)]="dark">Dark</button>
      </cpui-menu-section>
      <button cpui-menu-item>New Note</button>
      <cpui-menu-section label="Edit" displayHint="inline-buttons">
        <button cpui-menu-item iconName="edit-cut-symbolic" (activated)="log('cut')">Cut</button>
        <button cpui-menu-item iconName="edit-copy-symbolic" (activated)="log('copy')">Copy</button>
        <button cpui-menu-item iconName="edit-paste-symbolic" disabled>Paste</button>
      </cpui-menu-section>
      <button cpui-menu-item>About</button>
    </cpui-popover-menu>
  `,
})
class RowsHost {
  readonly system = signal(true);
  readonly light = signal(false);
  readonly dark = signal(false);
  readonly events: string[] = [];
  log(e: string): void {
    this.events.push(e);
  }
}

describe('CpuiMenuSection display hints', () => {
  async function setup() {
    const fixture = TestBed.createComponent(RowsHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const button = await loader.getHarness(CpuiMenuButtonHarness);
    return { fixture, host: fixture.componentInstance, button };
  }
  const focused = async (menu: CpuiPopoverMenuHarness) => (await menu.getFocusedItem())?.getText();

  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows row items as icon buttons named and titled by their labels', async () => {
    const { fixture, button } = await setup();
    await button.open();
    fixture.detectChanges();
    const menu = (await button.getMenu())!;
    expect(await menu.getSectionTitles()).toEqual(['Edit']);
    const items = await menu.getItems();
    expect(await Promise.all(items.map((i) => i.getDisplayHint()))).toEqual([
      'circular-buttons', 'circular-buttons', 'circular-buttons', null, 'inline-buttons', 'inline-buttons',
      'inline-buttons', null,
    ]);
    const cut = (await menu.getItems({ text: 'Cut' }))[0]!;
    expect(await cut.isIconOnly()).toBe(true);
    expect(await cut.getIconName()).toBe('edit-cut-symbolic');
    expect(await cut.getTooltip()).toBe('Cut');
    expect(await cut.getRole()).toBe('menuitem');
    expect(await (await menu.getItems({ text: 'New Note' }))[0]!.getTooltip()).toBeNull();
    const light = (await menu.getItems({ text: 'Light' }))[0]!;
    expect(await light.getRole()).toBe('menuitemradio');
    expect(await (await light.host()).hasClass('circular')).toBe(true);
    // The inline label names the section's group.
    const edit = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(CpuiMenuSectionHarness.with({ label: 'Edit' }));
    expect(await edit.isLabelled()).toBe(true);
    expect(await Promise.all((await edit.getItems()).map((i) => i.getTooltip()))).toEqual(['Cut', 'Copy', 'Paste']);
    expect(document.querySelector('.items.inline-buttons .indicator')).toBeNull();
  });

  it('moves between lines with Up / Down and along a row with Left / Right', async () => {
    const { button } = await setup();
    await button.pressKey(TestKey.DOWN_ARROW);
    const menu = (await button.getMenu())!;
    expect(await focused(menu)).toBe('Follow System');
    await menu.pressKey(TestKey.RIGHT_ARROW);
    expect(await focused(menu)).toBe('Light');
    await menu.pressKey(TestKey.RIGHT_ARROW);
    expect(await focused(menu)).toBe('Dark');
    await menu.pressKey(TestKey.RIGHT_ARROW); // end of the row: stays
    expect(await focused(menu)).toBe('Dark');
    await menu.pressKey(TestKey.LEFT_ARROW);
    expect(await focused(menu)).toBe('Light');
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await focused(menu)).toBe('New Note');
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await focused(menu)).toBe('Cut');
    await menu.pressKey(TestKey.RIGHT_ARROW);
    await menu.pressKey(TestKey.RIGHT_ARROW);
    expect(await focused(menu)).toBe('Paste'); // disabled, still focusable
    await menu.pressKey(TestKey.DOWN_ARROW);
    expect(await focused(menu)).toBe('About');
    await menu.pressKey(TestKey.DOWN_ARROW); // wraps
    expect(await focused(menu)).toBe('Follow System');
    await menu.pressKey(TestKey.UP_ARROW);
    expect(await focused(menu)).toBe('About');
    await menu.pressKey(TestKey.UP_ARROW);
    expect(await focused(menu)).toBe('Cut');
    await menu.pressKey(TestKey.END);
    expect(await focused(menu)).toBe('About');
    await menu.pressKey(TestKey.HOME);
    expect(await focused(menu)).toBe('Follow System');
  });

  it('activates row buttons; radios stay exclusive within the row', async () => {
    const { host, button } = await setup();
    await button.open();
    let menu = (await button.getMenu())!;
    await (await menu.getItems({ text: 'Paste' }))[0]!.click();
    expect(await button.isOpen()).toBe(true);
    await (await menu.getItems({ text: 'Copy' }))[0]!.click();
    expect(host.events).toEqual(['copy']);
    expect(await button.isOpen()).toBe(false);
    await button.open();
    menu = (await button.getMenu())!;
    await (await menu.getItems({ text: 'Dark' }))[0]!.click();
    expect(host.dark()).toBe(true);
    expect(host.system()).toBe(false);
  });
});
