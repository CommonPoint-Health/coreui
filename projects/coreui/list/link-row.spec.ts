// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiActionRow } from './action-row';
import { CpuiExpanderRow } from './expander-row';
import { CpuiLinkRow } from './link-row';
import { CpuiBoxedList, CpuiListBox } from './list';
import { CpuiListHeader } from './list-header';
import { CpuiSpinRow } from './spin-row';
import { CpuiActionRowHarness } from './testing/action-row-harness';
import { CpuiLinkRowHarness, CpuiListHeaderHarness } from './testing/link-row-harness';
import { CpuiListBoxHarness } from './testing/list-harness';
import { CpuiSpinRowHarness } from './testing/rows-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBoxedList, CpuiListBox, CpuiActionRow, CpuiExpanderRow, CpuiLinkRow, CpuiListHeader, CpuiSpinRow, ReactiveFormsModule],
  template: `
    <cpui-boxed-list>
      <cpui-link-row title="Dosing guideline" subtitle="Formulary" uri="https://example.org/dosing%20guide"
                    [(visited)]="visited" (activateLink)="onLink($event)" />
      <cpui-link-row title="Pharmacy" uri="mailto:pharmacy@example.org" />
      <cpui-link-row title="Off" uri="https://example.org" disabled />
      <cpui-action-row title="MRN 0012345" titleSelectable subtitle="Ward 3" subtitleSelectable />
      <cpui-expander-row title="Allergies" titleSelectable />
      <cpui-spin-row title="Start" [min]="0" [max]="1439" [step]="30" [parse]="parse" [format]="format" [formControl]="start" />
    </cpui-boxed-list>
    <cpui-list-box id="plain">
      <cpui-list-header headingLevel="3">Morning</cpui-list-header>
      <cpui-action-row title="Paracetamol" activatable />
      <cpui-list-header>Evening</cpui-list-header>
      <cpui-action-row title="Enoxaparin" activatable />
    </cpui-list-box>
    <cpui-list-box id="select" selectionMode="single">
      <cpui-list-header headingLevel="3">Wards</cpui-list-header>
      <cpui-action-row title="Ward 1" />
    </cpui-list-box>
  `,
})
class Host {
  readonly visited = signal(false);
  handle = false;
  links = 0;
  readonly start = new FormControl<number | null>(480);
  readonly parse = (t: string) => {
    const m = /^(\d+):(\d\d)$/.exec(t.trim());
    return m ? +m[1]! * 60 + +m[2]! : NaN;
  };
  readonly format = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
  onLink(event: Event): void {
    this.links++;
    if (this.handle) event.preventDefault();
  }
}

describe('D1 list additions', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  describe('CpuiLinkRow', () => {
    it('is a link named by its title that opens in a new tab, with the external-link icon', async () => {
      const { fixture, loader } = setup();
      const row = await loader.getHarness(CpuiLinkRowHarness.with({ title: 'Dosing guideline' }));
      expect(await row.getUri()).toBe('https://example.org/dosing%20guide');
      expect(await row.getTarget()).toBe('_blank');
      expect(await row.getIconName()).toBe('cpui-external-link-symbolic');
      expect(await row.isActivatable()).toBe(true);
      const el = fixture.nativeElement.querySelector('cpui-link-row') as HTMLElement;
      const a = el.querySelector('a.cpui-row-activator') as HTMLAnchorElement;
      expect(a.rel).toBe('noopener noreferrer');
      expect(document.getElementById(a.getAttribute('aria-labelledby')!)!.textContent).toBe('Dosing guideline');
      const described = a.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)!.textContent);
      expect(described).toEqual(['Formulary', 'Opens in a new tab']);
      // GTK's tooltip: the unescaped address.
      expect(el.getAttribute('title')).toBe('https://example.org/dosing guide');
      expect(el.querySelector('.link-icon')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('uses the mail icon and the same tab for mailto:, and no link while disabled', async () => {
      const { loader } = setup();
      const mail = await loader.getHarness(CpuiLinkRowHarness.with({ title: 'Pharmacy' }));
      expect(await mail.getIconName()).toBe('cpui-mail-send-symbolic');
      expect(await mail.getTarget()).toBeNull();
      const off = await loader.getHarness(CpuiLinkRowHarness.with({ title: 'Off' }));
      expect(await off.getUri()).toBeNull();
      expect(await off.isActivatable()).toBe(false);
    });

    it('emits activateLink, marks itself visited, and lets the app handle the link', async () => {
      const { host, loader, fixture } = setup();
      const row = await loader.getHarness(CpuiLinkRowHarness.with({ title: 'Dosing guideline' }));
      const a = fixture.nativeElement.querySelector('cpui-link-row a') as HTMLAnchorElement;
      // jsdom does not navigate; stop it anyway so nothing is followed.
      const stop = (e: Event) => e.preventDefault();
      host.handle = true;
      await row.click();
      expect(host.links).toBe(1);
      expect(host.visited()).toBe(false);
      host.handle = false;
      fixture.nativeElement.addEventListener('click', stop);
      a.click();
      fixture.detectChanges();
      expect(host.links).toBe(2);
      expect(host.visited()).toBe(true);
      expect(await row.isVisited()).toBe(true);
      fixture.nativeElement.removeEventListener('click', stop);
    });
  });

  describe('titleSelectable', () => {
    it('lets the title be selected on action and expander rows', async () => {
      const { loader } = setup();
      const row = await loader.getHarness(CpuiActionRowHarness.with({ title: 'MRN 0012345' }));
      expect(await row.isTitleSelectable()).toBe(true);
      expect(await row.isSubtitleSelectable()).toBe(true);
      const expander = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Allergies' }));
      expect(await expander.isTitleSelectable()).toBe(true);
      const plain = await loader.getHarness(CpuiActionRowHarness.with({ title: 'Paracetamol' }));
      expect(await plain.isTitleSelectable()).toBe(false);
    });
  });

  describe('CpuiSpinRow parse / format', () => {
    it('passes custom text conversion to its spin button', async () => {
      const { host, loader } = setup();
      const row = await loader.getHarness(CpuiSpinRowHarness.with({ title: 'Start' }));
      const spin = await row.getSpinButton();
      expect(await spin.getText()).toBe('8:00');
      expect(await spin.getValueText()).toBe('8:00');
      await spin.setText('9:15');
      expect(host.start.value).toBe(555);
      await spin.press('up');
      expect(await spin.getText()).toBe('9:45');
    });
  });

  describe('CpuiListHeader', () => {
    it('is a list item (a heading with level) that keyboard navigation skips', async () => {
      const { fixture, loader } = setup();
      const list = await loader.getHarness(CpuiListBoxHarness.with({ selector: '#plain' }));
      const headers = await list.getHeaders();
      expect(await Promise.all(headers.map((h) => h.getText()))).toEqual(['Morning', 'Evening']);
      expect(await headers[0]!.getRole()).toBe('listitem');
      expect(await headers[0]!.getLevel()).toBe(3);
      expect(await headers[1]!.getLevel()).toBeNull();
      const activators = fixture.nativeElement.querySelectorAll('#plain .cpui-row-activator') as NodeListOf<HTMLElement>;
      activators[0]!.focus();
      activators[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      expect(document.activeElement).toBe(activators[1]);
    });

    it('is presentational in a selectable list', async () => {
      const { loader } = setup();
      const header = await loader.getHarness(CpuiListHeaderHarness.with({ text: 'Wards' }));
      expect(await header.getRole()).toBe('presentation');
      expect(await header.getLevel()).toBeNull();
    });
  });
});
