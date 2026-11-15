// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwBottomSheet, AdwBottomSheetBar, AdwBottomSheetSheet } from './bottom-sheet';
import { AdwBottomSheetHarness } from './testing/bottom-sheet-harness';

@Component({
  imports: [AdwBottomSheet, AdwBottomSheetSheet, AdwBottomSheetBar, AdwHeaderBar],
  template: `
    <adw-bottom-sheet [(open)]="open" [modal]="modal()" [canClose]="canClose()" [showDragHandle]="handle()"
                      label="Orders" (closeAttempt)="attempts = attempts + 1">
      <main><button id="content-button">Content</button><adw-header-bar id="content-bar" title="Main" /></main>
      <div adwBottomSheetSheet>
        <adw-header-bar id="sheet-bar" title="Sheet" />
        <button id="sheet-button">Sign</button>
      </div>
      <div adwBottomSheetBar>3 orders to sign</div>
    </adw-bottom-sheet>
  `,
})
class Host {
  readonly open = signal(false);
  readonly modal = signal(true);
  readonly canClose = signal(true);
  readonly handle = signal(true);
  attempts = 0;
}

describe('AdwBottomSheet', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.autoDetectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows the bottom bar while closed; clicking it opens the sheet (a modal dialog)', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(AdwBottomSheetHarness);
    expect(await sheet.isOpen()).toBe(false);
    expect(await sheet.isBottomBarShown()).toBe(true);
    const el = fixture.nativeElement as HTMLElement;
    const barButton = el.querySelector('.bottom-bar-button')!;
    expect(barButton.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(barButton.getAttribute('aria-labelledby')!)?.textContent).toBe('3 orders to sign');
    expect(el.querySelector('.sheet')!.getAttribute('role')).toBeNull();
    expect(el.querySelector('.sheet-page')!.hasAttribute('inert')).toBe(true);

    await sheet.clickBottomBar();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(await sheet.isContentBlocked()).toBe(true);
    const sheetEl = el.querySelector('.sheet')!;
    expect(sheetEl.getAttribute('role')).toBe('dialog');
    expect(sheetEl.getAttribute('aria-modal')).toBe('true');
    expect(sheetEl.getAttribute('aria-label')).toBe('Orders');
    expect(el.querySelector('.content')!.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.sheet-page')!.hasAttribute('inert')).toBe(false);
  });

  it('closes on Escape and on the dimming; focus moves in and back', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(AdwBottomSheetHarness);
    const contentButton = fixture.nativeElement.querySelector('#content-button') as HTMLElement;
    contentButton.focus();
    host.open.set(true);
    await fixture.whenStable();
    expect(document.activeElement?.id).toBe('sheet-button');
    await sheet.pressEscape();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(contentButton);
    host.open.set(true);
    await fixture.whenStable();
    await sheet.clickDimming();
    expect(host.open()).toBe(false);
  });

  it('reports close attempts when it cannot close; non-modal leaves the content usable', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(AdwBottomSheetHarness);
    host.canClose.set(false);
    host.open.set(true);
    await sheet.pressEscape();
    expect(host.open()).toBe(true);
    expect(host.attempts).toBe(1);
    host.modal.set(false);
    expect(await sheet.isContentBlocked()).toBe(false);
    expect(fixture.nativeElement.querySelector('.content').hasAttribute('inert')).toBe(false);
    expect(fixture.nativeElement.querySelector('.sheet').getAttribute('aria-modal')).toBeNull();
  });

  it('header bars in the sheet hide their title while the drag handle shows', async () => {
    const { fixture, host, loader } = setup();
    const sheet = await loader.getHarness(AdwBottomSheetHarness);
    host.open.set(true);
    const el = fixture.nativeElement as HTMLElement;
    expect(await sheet.hasDragHandle()).toBe(true);
    expect(el.querySelector('#sheet-bar .title')).toBeNull();
    expect(el.querySelector('#content-bar .title')?.textContent).toBe('Main');
    host.handle.set(false);
    fixture.detectChanges();
    expect(el.querySelector('#sheet-bar .title')?.textContent).toBe('Sheet');
    expect(el.querySelector('.drag-handle')).toBeNull();
  });
});
