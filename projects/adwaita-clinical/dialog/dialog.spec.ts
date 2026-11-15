// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, inject, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { ADW_DIALOG_DATA, AdwDialog, AdwDialogClose, AdwDialogDefault, AdwDialogRef, AdwDialogService } from './dialog';
import { AdwHeaderBar } from 'adwaita-clinical/header-bar';
import { AdwHeaderBarHarness } from 'adwaita-clinical/header-bar/testing';
import { AdwDialogHarness } from './testing/dialog-harness';

@Component({
  imports: [AdwDialogClose],
  template: `
    <p>Patient: {{ data.name }}</p>
    <input id="first" />
    <button id="ok" [adwDialogClose]="'ok'">OK</button>
  `,
})
class Content {
  readonly data = inject(ADW_DIALOG_DATA) as { name: string };
  readonly ref = inject(AdwDialogRef);
}

@Component({
  imports: [AdwDialog, AdwDialogClose, AdwDialogDefault, AdwHeaderBar],
  template: `
    <button id="opener" (click)="open.set(true)">Open</button>
    <adw-dialog title="Edit allergy" [(open)]="open" [canClose]="canClose()" (closeAttempt)="attempts = attempts + 1" (closed)="result = $event">
      <adw-header-bar />
      <input id="name" />
      <button id="save" adwDialogDefault [adwDialogClose]="'saved'">Save</button>
    </adw-dialog>
  `,
})
class Host {
  readonly open = signal(false);
  readonly canClose = signal(true);
  attempts = 0;
  result: unknown;
}

const settle = () => new Promise((r) => setTimeout(r, 20));

describe('AdwDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('opens a component as a modal dialog with data, focus inside, and a result', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const service = TestBed.inject(AdwDialogService);
    const ref = service.open<string>(Content, { title: 'Details', data: { name: 'Ada' } });
    fixture.detectChanges();
    await fixture.whenStable();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await root.getHarness(AdwDialogHarness.with({ title: 'Details' }));
    expect(await dialog.getRole()).toBe('dialog');
    expect(await (await dialog.host()).getAttribute('aria-modal')).toBe('true');
    expect(await dialog.getText()).toContain('Patient: Ada');
    await settle();
    // Focus is in the dialog (the first tabbable in a browser with layout).
    expect(document.activeElement?.closest('.adw-dialog-host')).not.toBeNull();
    let result: string | undefined;
    ref.closed.subscribe((r) => (result = r));
    (document.querySelector('#ok') as HTMLElement).click();
    await settle();
    expect(result).toBe('ok');
    expect(document.querySelector('.adw-dialog-host')).toBeNull();
  });

  it('closes on Escape and the dimming, or emits closeAttempt when it cannot close', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    host.canClose.set(false);
    host.open.set(true);
    fixture.detectChanges();
    let dialog = await root.getHarness(AdwDialogHarness);
    await dialog.pressEscape();
    await dialog.clickDimming();
    expect(host.attempts).toBe(2);
    expect(host.open()).toBe(true);
    host.canClose.set(true);
    fixture.detectChanges();
    dialog = await root.getHarness(AdwDialogHarness);
    await dialog.pressEscape();
    await settle();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
    expect(await root.getAllHarnesses(AdwDialogHarness)).toEqual([]);
  });

  it('gives header bars in it its title and a close button that respects canClose (decision 0019)', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    host.canClose.set(false);
    host.open.set(true);
    fixture.detectChanges();
    const bar = await root.getHarness(AdwHeaderBarHarness);
    expect(await bar.getTitle()).toBe('Edit allergy');
    const [close] = await bar.getEndItems();
    expect(await close!.getAttribute('aria-label')).toBe('Close');
    await close!.click();
    expect(host.attempts).toBe(1);
    expect(host.open()).toBe(true);
    host.canClose.set(true);
    fixture.detectChanges();
    await close!.click();
    await settle();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
  });

  it('clicks the default button on Enter in a text field and reports its result', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    fixture.detectChanges();
    host.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = document.querySelector('#name') as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();
    fixture.detectChanges();
    expect(host.result).toBe('saved');
    expect(host.open()).toBe(false);
  });
});
