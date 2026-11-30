// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiSwitchHarness } from 'commonpoint-health-coreui/switch/testing';
import { CpuiActionRow, CpuiRowBody, CpuiRowSuffix } from './action-row';
import { CpuiBoxedList, CpuiListBox } from './list';
import { CpuiActivatableWidget, ListSelectionMode } from './list-base';
import { CpuiListBoxRow } from './row';
import { CpuiActionRowHarness } from './testing/action-row-harness';
import { CpuiListBoxHarness } from './testing/list-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBoxedList, CpuiActionRow, CpuiRowSuffix, CpuiRowBody, CpuiActivatableWidget, CpuiSwitch],
  template: `
    <cpui-boxed-list>
      <cpui-action-row title="Results" subtitle="3 new" activatable (activated)="opened = opened + 1" />
      <cpui-action-row title="Orders" activatable href="#orders" />
      <cpui-action-row title="Notify" subtitle="On critical results">
        <button cpui-switch cpuiRowSuffix cpuiActivatableWidget [(active)]="notify"></button>
      </cpui-action-row>
      <cpui-action-row title="Static" />
      <cpui-action-row title="Locked" activatable [disabled]="true" (activated)="opened = opened + 100" />
      <cpui-action-row title="Notes" property subtitle="None">
        <p cpuiRowBody>Body text</p>
      </cpui-action-row>
    </cpui-boxed-list>
  `,
})
class PlainHost {
  opened = 0;
  readonly notify = signal(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiListBox, CpuiListBoxRow, ReactiveFormsModule],
  template: `
    <cpui-list-box [selectionMode]="mode()" [formControl]="ward" aria-label="Ward" [activateOnSingleClick]="single()">
      <cpui-list-box-row value="a">Ward A</cpui-list-box-row>
      <cpui-list-box-row value="b" (activated)="activated.push('b')">Ward B</cpui-list-box-row>
      <cpui-list-box-row value="c" [disabled]="true">Ward C</cpui-list-box-row>
      <cpui-list-box-row value="d">Ward D</cpui-list-box-row>
    </cpui-list-box>
  `,
})
class SelectHost {
  readonly mode = signal<ListSelectionMode>('single');
  readonly ward = new FormControl<unknown>(null, Validators.required);
  readonly single = signal(true);
  readonly activated: string[] = [];
}

describe('list entry point', () => {
  describe('plain boxed list', () => {
    function setup() {
      const fixture = TestBed.createComponent(PlainHost);
      fixture.detectChanges();
      return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
    }

    it('is a list of listitems', async () => {
      const { loader } = setup();
      const list = await loader.getHarness(CpuiListBoxHarness);
      expect(await list.getRole()).toBe('list');
      expect(await list.isBoxed()).toBe(true);
      for (const row of await list.getActionRows()) expect(await row.getRole()).toBe('listitem');
    });

    it('labels the activator with the title and describes it with the subtitle', async () => {
      const { fixture } = setup();
      const row = fixture.nativeElement.querySelector('cpui-action-row') as HTMLElement;
      const activator = row.querySelector('.cpui-row-activator') as HTMLButtonElement;
      expect(activator.tagName).toBe('BUTTON');
      expect(document.getElementById(activator.getAttribute('aria-labelledby')!)?.textContent).toBe('Results');
      expect(document.getElementById(activator.getAttribute('aria-describedby')!)?.textContent).toBe('3 new');
    });

    it('emits activated from the activator; a link activator navigates', async () => {
      const { host, fixture, loader } = setup();
      await (await loader.getHarness(CpuiActionRowHarness.with({ title: 'Results' }))).click();
      expect(host.opened).toBe(1);
      const link = fixture.nativeElement.querySelectorAll('cpui-action-row')[1].querySelector('.cpui-row-activator');
      expect(link.tagName).toBe('A');
      expect(link.getAttribute('href')).toBe('#orders');
    });

    it('a disabled row does not activate', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Locked' }));
      expect(await row.isDisabled()).toBe(true);
      expect(await row.isActivatable()).toBe(false);
      await row.click();
      expect(host.opened).toBe(0);
    });

    it('clicking the row clicks its activatable widget, which the row labels', async () => {
      const { host, fixture, loader } = setup();
      const row = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Notify' }));
      expect(await row.isActivatable()).toBe(true);
      expect(await row.hasActivator()).toBe(false);
      const title = fixture.nativeElement.querySelectorAll('cpui-action-row')[2].querySelector('.header > .title > .title');
      title.click();
      expect(host.notify()).toBe(true);
      const sw = await row.getHarnessInRow(CpuiSwitchHarness);
      await sw.toggle(); // a click on the widget itself toggles once
      expect(host.notify()).toBe(false);
      const el = fixture.nativeElement.querySelector('.cpui-switch') as HTMLElement;
      expect(document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent).toBe('Notify');
      expect(document.getElementById(el.getAttribute('aria-describedby')!)?.textContent).toBe('On critical results');
    });

    it('a static row is not activatable; a body sets has-body; property rows', async () => {
      const { loader } = setup();
      const s = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Static' }));
      expect(await s.isActivatable()).toBe(false);
      expect(await s.hasActivator()).toBe(false);
      const notes = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Notes' }));
      expect(await notes.hasBody()).toBe(true);
      expect(await notes.isProperty()).toBe(true);
    });

    it('Up / Down / Home / End move between activators and widgets', async () => {
      const { fixture, loader } = setup();
      const results = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Results' }));
      await results.focus();
      await results.press(TestKey.DOWN_ARROW);
      expect(await (await loader.getHarness(CpuiActionRowHarness.with({ title: 'Orders' }))).isFocused()).toBe(true);
      const orders = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Orders' }));
      await orders.press(TestKey.DOWN_ARROW);
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.cpui-switch'));
      await orders.press(TestKey.END); // disabled and static rows have no stop: the switch is last
      expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.cpui-switch'));
      await orders.press(TestKey.HOME);
      expect(await results.isFocused()).toBe(true);
    });
  });

  describe('selectable list', () => {
    function setup(mode: ListSelectionMode = 'single') {
      const fixture = TestBed.createComponent(SelectHost);
      fixture.componentInstance.mode.set(mode);
      fixture.detectChanges();
      return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
    }

    it('is a listbox of options with a roving tab stop', async () => {
      const { fixture, loader } = setup();
      const list = await loader.getHarness(CpuiListBoxHarness);
      expect(await list.getRole()).toBe('listbox');
      const rows = await list.getRows();
      expect(await rows[0].getRole()).toBe('option');
      const tabindex = [...fixture.nativeElement.querySelectorAll('cpui-list-box-row')].map((r: Element) =>
        r.getAttribute('tabindex'),
      );
      expect(tabindex).toEqual(['0', '-1', '-1', '-1']);
      expect(fixture.nativeElement.querySelectorAll('cpui-list-box-row')[2].getAttribute('aria-disabled')).toBe('true');
    });

    it('single: click selects, selection follows the arrows, skipping disabled rows', async () => {
      const { host, loader } = setup();
      const list = await loader.getHarness(CpuiListBoxHarness);
      const rows = await list.getRows();
      await rows[1].click();
      expect(host.ward.value).toBe('b');
      expect(await rows[1].isSelected()).toBe(true);
      await rows[1].press(TestKey.DOWN_ARROW);
      expect(await rows[3].isFocused()).toBe(true);
      expect(host.ward.value).toBe('d');
      await rows[3].press(TestKey.HOME);
      expect(host.ward.value).toBe('a');
      await rows[0].press(' ', { control: true });
      expect(host.ward.value).toBeNull();
    });

    it('activates on a single click by default, on a double click without activate-on-single-click', async () => {
      const { fixture, host } = setup();
      const row = fixture.nativeElement.querySelectorAll('cpui-list-box-row')[1] as HTMLElement;
      row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      expect(host.ward.value).toBe('b');
      expect(host.activated).toEqual(['b']);
      // The second click of a double click does not activate again.
      row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
      row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
      expect(host.activated).toEqual(['b']);
      host.single.set(false);
      fixture.detectChanges();
      row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      expect(host.activated).toEqual(['b']);
      row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
      expect(host.activated).toEqual(['b', 'b']);
    });

    it('browse: Ctrl+click does not deselect', async () => {
      const { host, loader } = setup('browse');
      const rows = await (await loader.getHarness(CpuiListBoxHarness)).getRows();
      await rows[0].click();
      await rows[0].click({ control: true });
      expect(host.ward.value).toBe('a');
    });

    it('multiple: click replaces, Ctrl+click and Space toggle, Shift extends, Ctrl+A selects all', async () => {
      const { host, loader } = setup('multiple');
      const list = await loader.getHarness(CpuiListBoxHarness);
      expect(await list.isMultiselectable()).toBe(true);
      const rows = await list.getRows();
      await rows[0].click();
      await rows[1].click({ control: true });
      expect(host.ward.value).toEqual(['a', 'b']);
      await rows[1].press(' ');
      expect(host.ward.value).toEqual(['a']);
      // The anchor is the last toggled row (b); the range skips the disabled row.
      await rows[3].click({ shift: true });
      expect(host.ward.value).toEqual(['b', 'd']);
      await rows[3].click();
      await rows[3].press('a', { control: true });
      expect(host.ward.value).toEqual(['a', 'b', 'd']);
      expect(await list.getSelectedRowTexts()).toEqual(['Ward A', 'Ward B', 'Ward D']);
    });

    it('works with forms: value, disabled, aria-invalid', async () => {
      const { host, loader } = setup();
      const list = await loader.getHarness(CpuiListBoxHarness);
      host.ward.setValue('d');
      const rows = await list.getRows();
      expect(await rows[3].isSelected()).toBe(true);
      host.ward.setValue(null);
      host.ward.markAsTouched();
      expect(await list.isInvalid()).toBe(true);
      host.ward.disable();
      await rows[0].click();
      expect(host.ward.value).toBeNull();
      expect(await rows[0].isDisabled()).toBe(true);
    });
  });
});
