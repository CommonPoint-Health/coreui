// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { type StatusVariant } from 'commonpoint-health-coreui';
import { CpuiChip } from './chip';
import { CpuiChipSet, type ChipSetSelectionMode } from './chip-set';
import { CpuiTagEntry } from './tag-entry';
import { CpuiChipHarness, CpuiChipSetHarness, CpuiTagEntryHarness } from './testing/chip-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiChip],
  template: `
    <cpui-chip>Hypertension</cpui-chip>
    <cpui-chip invalid>Unknown code</cpui-chip>
    <button cpui-chip [(selected)]="unsigned">Unsigned</button>
  `,
})
class Standalone {
  readonly unsigned = signal(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiChip, CpuiChipSet],
  template: `
    <cpui-chip-set aria-label="Allergies">
      @for (a of allergies(); track a) {
        <cpui-chip removable (removed)="drop(a)">{{ a }}</cpui-chip>
      }
    </cpui-chip-set>
  `,
})
class Removable {
  readonly allergies = signal(['Penicillin', 'Latex', 'Peanuts']);
  drop(a: string): void {
    this.allergies.update((list) => list.filter((x) => x !== a));
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiChip, CpuiChipSet],
  template: `
    <cpui-chip-set aria-label="Filters" [selectionMode]="selectionMode()" [(value)]="value">
      <button cpui-chip value="today">Today</button>
      <button cpui-chip value="unsigned">Unsigned</button>
      <button cpui-chip value="mine" disabled>My patients</button>
      <button cpui-chip value="abnormal">Abnormal</button>
    </cpui-chip-set>
  `,
})
class Selectable {
  readonly selectionMode = signal<ChipSetSelectionMode>('multiple');
  readonly value = signal<unknown>([]);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTagEntry, ReactiveFormsModule],
  template: `<cpui-tag-entry aria-label="Encounter tags" [formControl]="tags" [readonly]="readonly()" />`,
})
class Tags {
  readonly tags = new FormControl<string[]>(['hypertension'], { nonNullable: true });
  readonly readonly = signal(false);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiChip, CpuiChipSet, ReactiveFormsModule],
  template: `
    <cpui-chip-set aria-label="Results" selectionMode="multiple" [formControl]="results">
      <button cpui-chip value="final">Final</button>
      <button cpui-chip value="pending">Pending</button>
    </cpui-chip-set>
  `,
})
class ChipSetForm {
  readonly results = new FormControl<string[]>([], { nonNullable: true, validators: Validators.required });
}

function load<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
}

describe('CpuiChip', () => {
  it('shows static, invalid and toggle chips', async () => {
    const { loader, host } = load(Standalone);
    const [plain, invalid, toggle] = await loader.getAllHarnesses(CpuiChipHarness);
    expect(await plain.getLabel()).toBe('Hypertension');
    expect(await plain.isRemovable()).toBe(false);
    expect(await invalid.isInvalid()).toBe(true);
    expect(await toggle.isSelected()).toBe(false);
    await toggle.click();
    expect(await toggle.isSelected()).toBe(true);
    expect(host.unsigned()).toBe(true);
  });

  it('labels the remove button "Remove …" and removes with Delete', async () => {
    const { loader, host, fixture } = load(Removable);
    const chips = await loader.getAllHarnesses(CpuiChipHarness);
    expect(await chips[0].getRemoveLabel()).toBe('Remove Penicillin');
    await chips[1].focus();
    await chips[1].press('delete');
    await fixture.whenStable();
    expect(host.allergies()).toEqual(['Penicillin', 'Peanuts']);
    const rest = await loader.getAllHarnesses(CpuiChipHarness);
    // Focus moves to the chip that took the removed one's place.
    expect(await rest[1].isFocused()).toBe(true);
  });
});

describe('CpuiChipSet', () => {
  it('has one tab stop and moves with the arrow keys', async () => {
    const { loader } = load(Removable);
    const set = await loader.getHarness(CpuiChipSetHarness);
    expect(await set.getRole()).toBe('group');
    const chips = await set.getChips();
    expect(await Promise.all(chips.map((c) => c.isTabStop()))).toEqual([true, false, false]);
    await chips[0].focus();
    await chips[0].press('right');
    expect(await chips[1].isFocused()).toBe(true);
    expect(await chips[1].isTabStop()).toBe(true);
    await chips[1].press('end');
    expect(await chips[2].isFocused()).toBe(true);
    await chips[2].press('right');
    expect(await chips[0].isFocused()).toBe(true);
  });

  it('is a toolbar of toggles when multiple', async () => {
    const { loader, host } = load(Selectable);
    const set = await loader.getHarness(CpuiChipSetHarness);
    expect(await set.getRole()).toBe('toolbar');
    const [today, unsigned] = await set.getChips();
    await today.click();
    await unsigned.click();
    expect(host.value()).toEqual(['today', 'unsigned']);
    await today.click();
    expect(host.value()).toEqual(['unsigned']);
    expect(await set.getSelectedLabels()).toEqual(['Unsigned']);
  });

  it('is a radio group when single; arrows select and skip disabled chips', async () => {
    const { loader, host, fixture } = load(Selectable);
    host.selectionMode.set('single');
    host.value.set('unsigned');
    fixture.detectChanges();
    const set = await loader.getHarness(CpuiChipSetHarness);
    expect(await set.getRole()).toBe('radiogroup');
    const chips = await set.getChips();
    expect(await chips[1].isTabStop()).toBe(true);
    await chips[1].focus();
    await chips[1].press('right');
    expect(host.value()).toBe('abnormal');
    expect(await chips[3].isFocused()).toBe(true);
    expect(await chips[3].isSelected()).toBe(true);
  });
});

describe('CpuiChipSet with forms', () => {
  it('is invalid once the touched control fails validation, and follows control.disable()', async () => {
    const { host, loader } = load(ChipSetForm);
    const set = await loader.getHarness(CpuiChipSetHarness);
    expect(await set.isInvalid()).toBe(false);
    host.results.markAsTouched();
    expect(await set.isInvalid()).toBe(true);
    await (await set.getChips())[0]!.click();
    expect(host.results.value).toEqual(['final']);
    expect(await set.isInvalid()).toBe(false);
    host.results.disable();
    expect(await set.isDisabled()).toBe(true);
  });
});

describe('CpuiTagEntry', () => {
  it('readonly: shows the tags; Backspace and the chips remove none', async () => {
    const { fixture, loader, host } = load(Tags);
    host.readonly.set(true);
    fixture.detectChanges();
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    expect(await entry.isReadonly()).toBe(true);
    expect(await (await entry.getChips())[0].isRemovable()).toBe(false);
    await entry.pressInInput('backspace');
    expect(host.tags.value).toEqual(['hypertension']);
  });

  it('adds tags with Enter and comma and announces them', async () => {
    const { loader, host } = load(Tags);
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    await entry.addTag('follow-up');
    expect(await entry.getTags()).toEqual(['hypertension', 'follow-up']);
    expect(announce).toHaveBeenCalledWith('Added follow-up');
    await entry.type('diabetes,');
    expect(host.tags.value).toEqual(['hypertension', 'follow-up', 'diabetes']);
    expect(await entry.getInputValue()).toBe('');
  });

  it('refuses duplicates with a message', async () => {
    const { loader, host } = load(Tags);
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    await entry.addTag('Hypertension');
    expect(host.tags.value).toEqual(['hypertension']);
    expect(await entry.getError()).toBe('"Hypertension" is already added');
    expect(await entry.isInvalid()).toBe(true);
    await entry.type('x');
    expect(await entry.getError()).toBeNull();
  });

  it('removes the last tag with Backspace in an empty field', async () => {
    const { loader, host } = load(Tags);
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    await entry.pressInInput('backspace');
    expect(host.tags.value).toEqual([]);
  });

  it('moves from the field to the chips with the left arrow', async () => {
    const { loader } = load(Tags);
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    await entry.addTag('follow-up');
    await entry.pressInInput('left');
    const chips = await entry.getChips();
    expect(await chips[1].isFocused()).toBe(true);
    expect(await chips[1].isTabStop()).toBe(false);
    await chips[1].press('left');
    expect(await chips[0].isFocused()).toBe(true);
    await chips[0].press('right');
    await chips[1].press('right');
    expect(await entry.isInputFocused()).toBe(true);
  });

  it('follows the form control disabled state', async () => {
    const { loader, host } = load(Tags);
    host.tags.disable();
    const entry = await loader.getHarness(CpuiTagEntryHarness);
    expect(await entry.isDisabled()).toBe(true);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiChip],
  template: `
    <cpui-chip [variant]="variant()" [invalid]="invalid()">Potassium 6.8</cpui-chip>
    <button cpui-chip variant="urgent" [selected]="true">Urgent</button>
  `,
})
class StatusChips {
  readonly variant = signal<StatusVariant | null>(null);
  readonly invalid = signal(false);
}

describe('CpuiChip variant', () => {
  it('shows a status colour; validation wins over it', async () => {
    const { host, loader } = load(StatusChips);
    const [chip, toggle] = await loader.getAllHarnesses(CpuiChipHarness);
    expect(await chip.getVariant()).toBeNull();
    host.variant.set('critical');
    expect(await chip.getVariant()).toBe('critical');
    host.invalid.set(true);
    expect(await chip.getVariant()).toBe('error');
    expect(await toggle.getVariant()).toBe('urgent');
    expect(await toggle.isSelected()).toBe(true);
  });
});
