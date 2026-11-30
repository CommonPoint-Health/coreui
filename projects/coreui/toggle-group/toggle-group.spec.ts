// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiButtonContent } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiToggle, CpuiToggleGroup } from './toggle-group';
import { CpuiToggleGroupHarness, CpuiToggleHarness } from './testing/toggle-group-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiToggle, CpuiToggleGroup, CpuiIcon, CpuiButtonContent, ReactiveFormsModule, Dir],
  template: `
    <div [dir]="dir()">
      <cpui-toggle-group aria-label="View" [(active)]="view" [disabled]="groupDisabled()">
        <button cpui-toggle name="grid" aria-label="Grid"><cpui-icon name="view-grid-symbolic" /></button>
        <button cpui-toggle name="list" [disabled]="listDisabled()" aria-label="List"><cpui-icon name="view-list-symbolic" /></button>
        <button cpui-toggle name="table"><cpui-button-content iconName="view-list-symbolic" label="Table" /></button>
        <button cpui-toggle name="text">Text</button>
      </cpui-toggle-group>
    </div>
    <cpui-toggle-group aria-label="Priority" [formControl]="priority">
      <button cpui-toggle name="low">Low</button>
      <button cpui-toggle name="high">High</button>
    </cpui-toggle-group>
  `,
})
class Host {
  readonly view = signal<string | null>('list');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly listDisabled = signal(false);
  readonly groupDisabled = signal(false);
  readonly priority = new FormControl<string | null>(null, Validators.required);
}

describe('CpuiToggleGroup', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, loader };
  }
  const view = (loader: ReturnType<typeof setup>['loader']) =>
    loader.getHarness(CpuiToggleGroupHarness.with({ label: 'View' }));

  it('exposes a radio group of radios', async () => {
    const { fixture } = setup();
    const group = fixture.nativeElement.querySelector('cpui-toggle-group') as HTMLElement;
    expect(group.getAttribute('role')).toBe('radiogroup');
    const toggles = group.querySelectorAll('button');
    expect([...toggles].map((t) => t.getAttribute('role'))).toEqual(['radio', 'radio', 'radio', 'radio']);
    expect([...toggles].map((t) => t.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false']);
  });

  it('sets the content classes like GTK', async () => {
    const { loader } = setup();
    const toggles = await (await view(loader)).getToggles();
    const classes = await Promise.all(toggles.map(async (t) => (await t.host()).getAttribute('class')));
    expect(classes[0]).toContain('image-button');
    expect(classes[2]).toContain('image-text-button');
    expect(classes[3]).toContain('text-button');
  });

  it('activates on click and updates the model', async () => {
    const { host, loader } = setup();
    const group = await view(loader);
    await group.select('Grid');
    expect(host.view()).toBe('grid');
    expect(await group.getActiveLabel()).toBe('Grid');
    host.view.set('text');
    expect(await group.getActiveLabel()).toBe('Text');
  });

  it('keeps one tab stop: the active toggle, else the first enabled', async () => {
    const { host, loader } = setup();
    const group = await view(loader);
    const stops = async () => Promise.all((await group.getToggles()).map((t) => t.isTabStop()));
    expect(await stops()).toEqual([false, true, false, false]);
    host.view.set(null);
    expect(await stops()).toEqual([true, false, false, false]);
  });

  it('moves and activates with the arrow keys, skipping disabled toggles and wrapping', async () => {
    const { host, loader } = setup();
    host.listDisabled.set(true);
    host.view.set('grid');
    const [grid, , table, text] = await (await view(loader)).getToggles();
    await grid!.focus();
    await grid!.press('right');
    expect(host.view()).toBe('table');
    expect(await table!.isFocused()).toBe(true);
    await table!.press('down');
    expect(host.view()).toBe('text');
    await text!.press('right');
    expect(host.view()).toBe('grid');
    await grid!.press('up');
    expect(host.view()).toBe('text');
  });

  it('mirrors left and right in RTL', async () => {
    const { host, loader } = setup();
    host.dir.set('rtl');
    host.view.set('grid');
    const [grid] = await (await view(loader)).getToggles();
    await grid!.press('left');
    expect(host.view()).toBe('list');
  });

  it('disables the whole group', async () => {
    const { host, loader } = setup();
    host.groupDisabled.set(true);
    const group = await view(loader);
    expect(await group.isDisabled()).toBe(true);
    expect((await group.getToggles({ disabled: true })).length).toBe(4);
    await group.select('Grid');
    expect(host.view()).toBe('list');
  });

  it('works as a form control and reflects aria-invalid', async () => {
    const { host, loader } = setup();
    const group = await loader.getHarness(CpuiToggleGroupHarness.with({ label: 'Priority' }));
    const [low] = await group.getToggles();
    await low!.focus();
    await (await low!.host()).blur();
    expect(host.priority.touched).toBe(true);
    expect(await group.isInvalid()).toBe(true);
    await group.select('High');
    expect(host.priority.value).toBe('high');
    expect(await group.isInvalid()).toBe(false);
    host.priority.setValue('low');
    expect(await group.getActiveLabel()).toBe('Low');
    host.priority.disable();
    expect(await group.isDisabled()).toBe(true);
  });
});

describe('CpuiToggleHarness', () => {
  it('filters by label and state', async () => {
    const fixture = TestBed.createComponent(Host);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    expect((await loader.getAllHarnesses(CpuiToggleHarness.with({ checked: true }))).length).toBe(1);
    expect(await (await loader.getHarness(CpuiToggleHarness.with({ label: 'Text' }))).isChecked()).toBe(false);
  });
});
