// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwAlertDialog, AdwAlertDialogService, AdwAlertExtraChild, type AlertResponse } from './alert-dialog';
import { AdwDialogHarness } from './testing/dialog-harness';

@Component({
  imports: [AdwAlertDialog, AdwAlertExtraChild],
  template: `
    <adw-alert-dialog heading="Discard changes?" body="The unsaved changes will be lost." [responses]="responses"
                      defaultResponse="cancel" closeResponse="cancel" [(open)]="open" (response)="chosen = $event">
      <ng-template adwAlertExtraChild><label><input type="checkbox" id="remember" /> Remember</label></ng-template>
    </adw-alert-dialog>
  `,
})
class Host {
  readonly open = signal(false);
  chosen = '';
  readonly responses: AlertResponse[] = [
    { id: 'cancel', label: 'Cancel' },
    { id: 'discard', label: 'Discard', appearance: 'destructive' },
    { id: 'save', label: 'Save', appearance: 'suggested', enabled: false },
  ];
}

const settle = () => new Promise((r) => setTimeout(r, 30));

describe('AdwAlertDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is an alertdialog named by the heading and described by the body, with the responses', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await settle();
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(AdwDialogHarness);
    const host = await dialog.host();
    expect(await dialog.getRole()).toBe('alertdialog');
    expect(document.getElementById((await host.getAttribute('aria-labelledby'))!)!.textContent).toBe('Discard changes?');
    expect(document.getElementById((await host.getAttribute('aria-describedby'))!)!.textContent).toContain('will be lost');
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.response-area > button')];
    expect(buttons.map((b) => b.textContent!.trim())).toEqual(['Cancel', 'Discard', 'Save']);
    expect(buttons[1].classList).toContain('destructive-action');
    expect(buttons[2].disabled).toBe(true);
    expect(document.querySelector('#remember')).not.toBeNull();
  });

  it('reports the chosen response, and the close response for Escape', async () => {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    host.open.set(true);
    fixture.detectChanges();
    await settle();
    (document.querySelector('button[data-response="discard"]') as HTMLElement).click();
    await settle();
    fixture.detectChanges();
    expect(host.chosen).toBe('discard');
    expect(host.open()).toBe(false);
    host.open.set(true);
    fixture.detectChanges();
    await settle();
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(AdwDialogHarness);
    await dialog.pressEscape();
    await settle();
    expect(host.chosen).toBe('cancel');
  });

  it('choose() resolves with the response', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const choice = TestBed.inject(AdwAlertDialogService).choose({
      heading: 'Sign order?',
      responses: [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Sign', appearance: 'suggested' }],
    });
    fixture.detectChanges();
    await settle();
    (document.querySelector('button[data-response="yes"]') as HTMLElement).click();
    expect(await choice).toBe('yes');
  });
});
