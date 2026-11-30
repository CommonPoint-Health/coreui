// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiAlertDialog, CpuiAlertDialogService, CpuiAlertExtraChild, type AlertResponse } from './alert-dialog';
import { CpuiDialogHarness } from './testing/dialog-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiAlertDialog, CpuiAlertExtraChild],
  template: `
    <cpui-alert-dialog heading="Discard changes?" body="The unsaved changes will be lost." [responses]="responses()"
                      defaultResponse="cancel" closeResponse="cancel" [(open)]="open" (response)="chosen = $event">
      <ng-template cpuiAlertExtraChild><label><input type="checkbox" id="remember" /> Remember</label></ng-template>
    </cpui-alert-dialog>
  `,
})
class Host {
  readonly open = signal(false);
  chosen = '';
  readonly responses = signal<AlertResponse[]>([
    { id: 'cancel', label: 'Cancel' },
    { id: 'discard', label: 'Discard', appearance: 'destructive' },
    { id: 'save', label: 'Save', appearance: 'suggested', enabled: false },
  ]);
}

const settle = () => new Promise((r) => setTimeout(r, 30));

describe('CpuiAlertDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('is an alertdialog named by the heading and described by the body, with the responses', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await settle();
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(CpuiDialogHarness);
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
    (document.querySelector('button[data-cpui-response="discard"]') as HTMLElement).click();
    await settle();
    fixture.detectChanges();
    expect(host.chosen).toBe('discard');
    expect(host.open()).toBe(false);
    host.open.set(true);
    fixture.detectChanges();
    await settle();
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(CpuiDialogHarness);
    await dialog.pressEscape();
    await settle();
    expect(host.chosen).toBe('cancel');
  });

  it('updates responses while open: the ref (set_response_enabled / _label) and the responses input', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const ref = TestBed.inject(CpuiAlertDialogService).open({
      heading: 'Sign order?',
      responses: [{ id: 'cancel', label: 'Cancel' }, { id: 'sign', label: 'Sign', appearance: 'suggested', enabled: false }],
    });
    fixture.detectChanges();
    await settle();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await root.getHarness(CpuiDialogHarness);
    expect(await dialog.getResponses()).toEqual([
      { id: 'cancel', label: 'Cancel', enabled: true },
      { id: 'sign', label: 'Sign', enabled: false },
    ]);
    expect(ref.getResponseEnabled('sign')).toBe(false);
    ref.setResponseEnabled('sign', true);
    ref.setResponseLabel('sign', 'Sign and Send');
    ref.setResponseAppearance('cancel', 'destructive');
    expect(await dialog.getResponses()).toEqual([
      { id: 'cancel', label: 'Cancel', enabled: true },
      { id: 'sign', label: 'Sign and Send', enabled: true },
    ]);
    expect(document.querySelector('button[data-cpui-response="cancel"]')!.classList).toContain('destructive-action');
    expect(ref.getResponseLabel('sign')).toBe('Sign and Send');
    expect(() => ref.setResponseEnabled('missing', false)).toThrowError(/CpuiAlertDialogRef: no response "missing"/);
    let result: string | undefined;
    ref.closed.subscribe((r) => (result = r));
    await dialog.chooseResponse('sign');
    await settle();
    expect(result).toBe('sign');

    // The declarative alert follows its responses input while open.
    const host = fixture.componentInstance;
    host.open.set(true);
    fixture.detectChanges();
    await settle();
    host.responses.update((list) => list.map((r) => (r.id === 'save' ? { ...r, enabled: true, label: 'Save Draft' } : r)));
    fixture.detectChanges();
    const alert = await root.getHarness(CpuiDialogHarness);
    expect((await alert.getResponses())[2]).toEqual({ id: 'save', label: 'Save Draft', enabled: true });
  });

  it('choose() resolves with the response', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const choice = TestBed.inject(CpuiAlertDialogService).choose({
      heading: 'Sign order?',
      responses: [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Sign', appearance: 'suggested' }],
    });
    fixture.detectChanges();
    await settle();
    (document.querySelector('button[data-cpui-response="yes"]') as HTMLElement).click();
    expect(await choice).toBe('yes');
  });
});
