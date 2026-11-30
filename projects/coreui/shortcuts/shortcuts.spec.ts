// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiDialogHarness } from 'commonpoint-health-coreui/dialog/testing';
import { CpuiShortcutLabel, parseAccelerator } from './shortcut-label';
import { CpuiShortcutRegistry, CpuiShortcutsDialogService } from './shortcuts-dialog';
import { CpuiShortcutLabelHarness } from './testing/shortcut-label-harness';
import { CpuiShortcutsDialogHarness } from './testing/shortcuts-dialog-harness';

const keys = (a: string, o = {}) => parseAccelerator(a, o).parts.map((p) => (p.kind === 'key' ? `[${p.text}]` : p.text)).join(' ');

describe('parseAccelerator', () => {
  it('turns GTK accelerators into keycaps, modifiers first', () => {
    expect(keys('<Control><Shift>n')).toBe('[Ctrl] [Shift] [N]');
    expect(keys('<Primary>question')).toBe('[Ctrl] [?]');
    expect(keys('<Primary>question', { apple: true })).toBe('[⌘] [?]');
    expect(keys('F10')).toBe('[F10]');
    expect(keys('<Alt>Page_Up')).toBe('[Alt] [Page Up]');
    expect(parseAccelerator('<Control><Shift>n').label).toBe('Ctrl+Shift+N');
  });

  it('shows alternatives, ranges and sequences with dimmed separators', () => {
    expect(keys('<Shift>Tab Tab')).toBe('[Shift] [Tab] / [Tab]');
    expect(keys('<Alt>1...9')).toBe('[Alt] [1] ⋯ [9]');
    expect(keys('<Control>x+<Control>s')).toBe('[Ctrl] [X] → [Ctrl] [S]');
    expect(keys('<Control>x+<Control>s', { rtl: true })).toBe('[Ctrl] [X] ← [Ctrl] [S]');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiShortcutLabel],
  template: `<cpui-shortcut-label [accelerator]="accel()" />`,
})
class LabelHost {
  readonly accel = signal('<Primary>s');
}

describe('CpuiShortcutLabel', () => {
  it('hides the keycaps from screen readers and gives them the text', async () => {
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    const label = await TestbedHarnessEnvironment.loader(f).getHarness(CpuiShortcutLabelHarness);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.keys')!.getAttribute('aria-hidden')).toBe('true');
    expect((await label.getKeys()).length).toBe(2);
    expect(await label.getText()).toMatch(/(Ctrl|⌘)\+S/);
    f.componentInstance.accel.set('');
    expect(await label.getText()).toBe('Disabled');
  });
});

describe('CpuiShortcutsDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows the registry sections, filters by section and searches', async () => {
    const registry = TestBed.inject(CpuiShortcutRegistry);
    const off = registry.register({ title: 'General', items: [{ title: 'Keyboard shortcuts', accelerator: '<Primary>question' }] });
    registry.register({ title: 'Orders', items: [{ title: 'New order', accelerator: '<Primary>n', subtitle: 'Opens the order form' }] });
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    TestBed.inject(CpuiShortcutsDialogService).open();
    f.detectChanges();
    await f.whenStable();
    const root = TestbedHarnessEnvironment.documentRootLoader(f);
    const dialog = await root.getHarness(CpuiDialogHarness);
    const shortcuts = await root.getHarness(CpuiShortcutsDialogHarness);
    const titles = async () => (await shortcuts.getShortcuts()).map((s) => s.title);
    // Named by the dialog title, which its header bar shows next to the close button.
    expect(await dialog.getTitle()).toBe('Keyboard Shortcuts');
    expect(document.querySelector('.cpui-dialog-host .cpui-header-bar .end button.close')!.getAttribute('aria-label')).toBe('Close');
    expect(await titles()).toEqual(['Keyboard shortcuts', 'New order']);
    expect(await shortcuts.getSectionTitles()).toEqual(['General', 'Orders']);
    await shortcuts.toggleSection('Orders');
    expect(await shortcuts.getShortcuts()).toEqual([{ title: 'New order', keys: ['Ctrl', 'N'] }]);
    await shortcuts.search('form');
    expect(await titles()).toEqual(['New order']);
    await shortcuts.search('zzz');
    expect(await shortcuts.isEmpty()).toBe(true);
    off();
  });

  it('Escape in the search field clears a search first, then closes the dialog', async () => {
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    const ref = TestBed.inject(CpuiShortcutsDialogService).open();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    f.detectChanges();
    await f.whenStable();
    const shortcuts = await TestbedHarnessEnvironment.documentRootLoader(f).getHarness(CpuiShortcutsDialogHarness);
    await shortcuts.search('order');
    await shortcuts.pressEscape();
    await f.whenStable();
    expect(await shortcuts.getSearchText()).toBe('');
    expect(closed).toBe(false);
    await shortcuts.pressEscape();
    await f.whenStable();
    expect(closed).toBe(true);
  });
});
