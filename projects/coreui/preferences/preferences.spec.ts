// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiActionRow, CpuiExpanderRow, CpuiSwitchRow } from 'commonpoint-health-coreui/list';
import { CpuiHeaderSuffix, CpuiPreferencesGroup } from './preferences-group';
import { CpuiPreferencesPage } from './preferences-page';
import { CpuiPreferencesGroupHarness, CpuiPreferencesPageHarness } from './testing/preferences-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiPreferencesPage, CpuiPreferencesGroup, CpuiHeaderSuffix, CpuiActionRow, CpuiSwitchRow, CpuiExpanderRow],
  template: `
    <cpui-preferences-page title="Alerts" description="Changes apply to all your devices.">
      <cpui-preferences-group title="Notifications" description="How you are alerted">
        <button cpuiHeaderSuffix>Reset</button>
        <cpui-switch-row title="Critical results" />
        <cpui-action-row title="Sound" activatable />
        <cpui-expander-row title="More" [expanded]="true">
          <cpui-action-row title="Nested" activatable />
        </cpui-expander-row>
      </cpui-preferences-group>
      <cpui-preferences-group title="Empty" [separateRows]="separate()" />
    </cpui-preferences-page>
  `,
})
class Host {
  readonly separate = signal(true);
}

describe('preferences entry point', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('the page is named by its title and described by its description', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(CpuiPreferencesPageHarness);
    expect(await page.getTitle()).toBe('Alerts');
    expect(await page.getDescription()).toBe('Changes apply to all your devices.');
    const el = fixture.nativeElement.querySelector('cpui-preferences-page') as HTMLElement;
    expect(document.getElementById(el.getAttribute('aria-describedby')!)?.textContent?.trim()).toBe(
      'Changes apply to all your devices.',
    );
    expect((await page.getGroups()).length).toBe(2);
  });

  it('a group is a named, described group whose rows form a list', async () => {
    const { fixture, loader } = setup();
    const group = await loader.getHarness(CpuiPreferencesGroupHarness.with({ title: 'Notifications' }));
    expect(await group.getDescription()).toBe('How you are alerted');
    const el = fixture.nativeElement.querySelector('cpui-preferences-group') as HTMLElement;
    expect(el.getAttribute('role')).toBe('group');
    expect(document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent).toBe('Notifications');
    const list = el.querySelector('.cpui-list') as HTMLElement;
    expect(list.getAttribute('role')).toBe('list');
    expect(list.classList).toContain('boxed-list');
    const rows = await group.getRows();
    expect(await rows[0].getRole()).toBe('listitem');
  });

  it('hides the list without rows; separateRows', async () => {
    const { fixture, loader } = setup();
    const group = await loader.getHarness(CpuiPreferencesGroupHarness.with({ title: 'Empty' }));
    expect(await group.hasSeparateRows()).toBe(true);
    const list = fixture.nativeElement.querySelectorAll('cpui-preferences-group')[1].querySelector('.cpui-list');
    expect(list.hidden).toBe(true);
  });

  it('arrow keys move between the group rows, not into nested rows', async () => {
    const { fixture } = setup();
    const activators = fixture.nativeElement.querySelectorAll('.cpui-row-activator') as NodeListOf<HTMLElement>;
    // Sound row, the expander header, then the nested row.
    activators[0].focus();
    activators[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(activators[1]);
    activators[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(activators[0]);
    activators[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement?.closest('cpui-switch-row')).not.toBeNull();
    // Down from the expander header does not enter its nested rows (they are another list).
    activators[1].focus();
    activators[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(activators[1]);
  });
});
