// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { type StatusVariant } from 'adwaita-clinical';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwEntry, AdwTextArea } from './entry';
import { AdwEntryIcon, AdwEntryWrapper } from './entry-wrapper';
import { AdwPasswordEntry } from './password-entry';
import { AdwSearchEntry } from './search-entry';
import {
  AdwEntryHarness,
  AdwEntryWrapperHarness,
  AdwPasswordEntryHarness,
  AdwSearchEntryHarness,
} from './testing/entry-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwEntry, AdwTextArea, AdwEntryWrapper, AdwEntryIcon, AdwPasswordEntry, AdwSearchEntry, AdwIcon, ReactiveFormsModule],
  template: `
    <label for="mrn">MRN</label>
    <input adw-entry id="mrn" placeholder="Medical record number" [formControl]="mrn" />
    <textarea adw-text-area id="note" aria-label="Note" [formControl]="note"></textarea>
    <textarea adw-text-area id="preset" aria-label="Preset">Default text</textarea>
    <textarea adw-text-area id="inline" aria-label="Inline" inline></textarea>
    <adw-entry-wrapper id="wrapped" [progress]="progress()">
      <adw-icon adwEntryStart name="system-search-symbolic" />
      <input adw-entry aria-label="Wrapped" [formControl]="wrapped" />
      <button adwEntryIcon adwEntryEnd aria-label="Copy"><adw-icon name="edit-copy-symbolic" /></button>
    </adw-entry-wrapper>
    <adw-password-entry>
      <input adw-entry type="password" aria-label="Password" [formControl]="password" />
    </adw-password-entry>
    <adw-search-entry [searchDelay]="20" (searchChanged)="searches.push($event)" (stopSearch)="stops = stops + 1" (nextMatch)="moves.push('next')" (previousMatch)="moves.push('previous')" (searchStarted)="starts = starts + 1">
      <input adw-entry type="search" aria-label="Search" [formControl]="query" />
    </adw-search-entry>
  `,
})
class Host {
  readonly mrn = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly note = new FormControl('', { nonNullable: true });
  readonly wrapped = new FormControl('', { nonNullable: true, validators: Validators.required });
  readonly password = new FormControl('', { nonNullable: true });
  readonly query = new FormControl('', { nonNullable: true });
  readonly progress = signal<number | null>(null);
  readonly searches: string[] = [];
  stops = 0;
  starts = 0;
  readonly moves: string[] = [];
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('entries', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  describe('AdwEntry / AdwTextArea', () => {
    it('keeps the native element and binds through Angular forms', async () => {
      const { fixture, host, loader } = setup();
      const mrn = await loader.getHarness(AdwEntryHarness.with({ placeholder: 'Medical record number' }));
      const el = fixture.nativeElement.querySelector('#mrn') as HTMLInputElement;
      expect(el.labels?.[0]?.textContent).toBe('MRN');
      await mrn.setValue('12345');
      expect(host.mrn.value).toBe('12345');
      host.mrn.setValue('678');
      expect(await mrn.getValue()).toBe('678');
      const note = await loader.getHarness(AdwEntryHarness.with({ selector: '#note' }));
      await note.setValue('Line one');
      expect(host.note.value).toBe('Line one');
    });

    it('keeps the text between the textarea tags as its value', async () => {
      const { loader } = setup();
      expect(await (await loader.getHarness(AdwEntryHarness.with({ selector: '#preset' }))).getValue()).toBe('Default text');
    });

    it('has an inline variant without a fill (textview.inline)', async () => {
      const { loader } = setup();
      expect(await (await loader.getHarness(AdwEntryHarness.with({ selector: '#inline' }))).isInline()).toBe(true);
      expect(await (await loader.getHarness(AdwEntryHarness.with({ selector: '#preset' }))).isInline()).toBe(false);
    });

    it('shows the error state once an invalid control is touched', async () => {
      const { fixture, host, loader } = setup();
      const mrn = await loader.getHarness(AdwEntryHarness.with({ selector: '#mrn' }));
      expect(await mrn.isInvalid()).toBe(false);
      await mrn.focus();
      await mrn.blur();
      expect(await mrn.isInvalid()).toBe(true);
      expect((fixture.nativeElement.querySelector('#mrn') as HTMLElement).classList.contains('error')).toBe(true);
      await mrn.setValue('1');
      expect(await mrn.isInvalid()).toBe(false);
      host.mrn.disable();
      expect(await mrn.isDisabled()).toBe(true);
    });
  });

  describe('AdwEntryWrapper', () => {
    it('takes the error state of its entry and focuses it on a click on the box', async () => {
      const { fixture, loader } = setup();
      const wrapper = await loader.getHarness(AdwEntryWrapperHarness.with({ selector: '#wrapped' }));
      const entry = await wrapper.getEntry();
      await entry.focus();
      await entry.blur();
      expect((fixture.nativeElement.querySelector('#wrapped') as HTMLElement).classList.contains('error')).toBe(true);
      await wrapper.clickBox();
      expect(await entry.isFocused()).toBe(true);
    });

    it('shows a progress bar for a fraction and hides it for null', async () => {
      const { fixture, host, loader } = setup();
      const wrapper = await loader.getHarness(AdwEntryWrapperHarness.with({ selector: '#wrapped' }));
      expect(await wrapper.getProgress()).toBeNull();
      host.progress.set(0.42);
      fixture.detectChanges();
      expect(await wrapper.getProgress()).toBe(42);
      expect(await wrapper.getProgressLabel()).toBe('Progress');
      host.progress.set(3);
      fixture.detectChanges();
      expect(await wrapper.getProgress()).toBe(100);
    });
  });

  describe('AdwPasswordEntry', () => {
    it('peeks with an aria-pressed toggle that switches the input type', async () => {
      const { loader } = setup();
      const pw = await loader.getHarness(AdwPasswordEntryHarness);
      const entry = await pw.getEntry();
      expect(await pw.hasPeekButton()).toBe(true);
      expect(await entry.getType()).toBe('password');
      await pw.togglePeek();
      expect(await pw.isPeeking()).toBe(true);
      expect(await entry.getType()).toBe('text');
      expect(await entry.isFocused()).toBe(true);
      await pw.togglePeek();
      expect(await entry.getType()).toBe('password');
    });

    it('shows and announces the Caps Lock indicator', async () => {
      const { fixture, loader } = setup();
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
      const pw = await loader.getHarness(AdwPasswordEntryHarness);
      const input = fixture.nativeElement.querySelector('input[type=password]') as HTMLInputElement;
      const key = (caps: boolean) => {
        const event = new KeyboardEvent('keydown', { key: 'a', bubbles: true });
        Object.defineProperty(event, 'getModifierState', { value: (k: string) => caps && k === 'CapsLock' });
        input.dispatchEvent(event);
        fixture.detectChanges();
      };
      key(true);
      expect(await pw.isCapsLockShown()).toBe(true);
      expect(announce).toHaveBeenCalledWith('Caps Lock is on', 'polite');
      key(false);
      expect(await pw.isCapsLockShown()).toBe(false);
    });
  });

  describe('AdwSearchEntry', () => {
    it('debounces searchChanged and shows a clear button while there is text', async () => {
      const { host, loader } = setup();
      const search = await loader.getHarness(AdwSearchEntryHarness);
      const entry = await search.getEntry();
      expect(await search.hasClearButton()).toBe(false);
      await entry.setValue('smi');
      expect(host.searches).toEqual([]);
      await wait(40);
      expect(host.searches).toEqual(['smi']);
      expect(await search.hasClearButton()).toBe(true);
      await search.clear();
      expect(host.query.value).toBe('');
      expect(host.searches).toEqual(['smi', '']);
      expect(await search.hasClearButton()).toBe(false);
      expect(await entry.isFocused()).toBe(true);
    });

    it('clears on Escape and emits stopSearch', async () => {
      const { host, loader } = setup();
      const search = await loader.getHarness(AdwSearchEntryHarness);
      const entry = await search.getEntry();
      await entry.setValue('jones');
      await entry.pressEscape();
      expect(host.query.value).toBe('');
      expect(host.stops).toBe(1);
    });

    it('emits nextMatch and previousMatch on the primary modifier with G', async () => {
      const { host, loader } = setup();
      const search = await loader.getHarness(AdwSearchEntryHarness);
      await search.nextMatch();
      await search.previousMatch();
      expect(host.moves).toEqual(['next', 'previous']);
      // A plain G types; Alt+G is not the binding.
      const entry = await (await search.getEntry()).host();
      await entry.sendKeys('g');
      await entry.sendKeys({ alt: true, control: true, meta: true }, 'g');
      expect(host.moves).toEqual(['next', 'previous']);
    });

    it('emits searchStarted when a search bar captures a key into it', async () => {
      const { fixture, host } = setup();
      const input = fixture.nativeElement.querySelector('adw-search-entry input') as HTMLInputElement;
      input.dispatchEvent(new CustomEvent('adw-search-started', { bubbles: true }));
      expect(host.starts).toBe(1);
    });

    it('shows the clear button for a value set from code', async () => {
      const { fixture, host, loader } = setup();
      host.query.setValue('preset');
      fixture.detectChanges();
      expect(await (await loader.getHarness(AdwSearchEntryHarness)).hasClearButton()).toBe(true);
    });
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwEntry, AdwEntryWrapper, ReactiveFormsModule],
  template: `
    <input adw-entry id="k" aria-label="Potassium" [variant]="variant()" [formControl]="k" />
    <adw-entry-wrapper><input adw-entry id="na" aria-label="Sodium" variant="warning" /></adw-entry-wrapper>
  `,
})
class StatusEntries {
  readonly variant = signal<StatusVariant | null>('urgent');
  readonly k = new FormControl('', { nonNullable: true, validators: Validators.required });
}

describe('entry variant', () => {
  it('shows a status colour on the entry and its wrapper; validation wins', async () => {
    const fixture = TestBed.createComponent(StatusEntries);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const k = await loader.getHarness(AdwEntryHarness.with({ selector: '#k' }));
    expect(await k.getVariant()).toBe('urgent');
    fixture.componentInstance.variant.set('critical');
    expect(await k.getVariant()).toBe('critical');
    await k.focus();
    await k.blur();
    expect(await k.getVariant()).toBe('error');
    const na = await loader.getHarness(AdwEntryHarness.with({ selector: '#na' }));
    expect(await na.getVariant()).toBe('warning');
    expect((fixture.nativeElement.querySelector('.adw-entry-wrapper') as HTMLElement).classList.contains('warning')).toBe(true);
  });
});
