// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdwShortcutLabel, parseAccelerator } from './shortcut-label';
import { AdwShortcutRegistry, AdwShortcutsDialogService } from './shortcuts-dialog';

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
  imports: [AdwShortcutLabel],
  template: `<adw-shortcut-label [accelerator]="accel()" />`,
})
class LabelHost {
  readonly accel = signal('<Primary>s');
}

describe('AdwShortcutLabel', () => {
  it('hides the keycaps from screen readers and gives them the text', () => {
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.keys')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('.keycap').length).toBe(2);
    expect(el.querySelector('.visually-hidden')!.textContent).toMatch(/(Ctrl|⌘)\+S/);
    f.componentInstance.accel.set('');
    f.detectChanges();
    expect(el.querySelector('.separator')!.textContent).toBe('Disabled');
  });
});

describe('AdwShortcutsDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('shows the registry sections, filters by section and searches', async () => {
    const registry = TestBed.inject(AdwShortcutRegistry);
    const off = registry.register({ title: 'General', items: [{ title: 'Keyboard shortcuts', accelerator: '<Primary>question' }] });
    registry.register({ title: 'Orders', items: [{ title: 'New order', accelerator: '<Primary>n', subtitle: 'Opens the order form' }] });
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    TestBed.inject(AdwShortcutsDialogService).open();
    f.detectChanges();
    await f.whenStable();
    const host = document.querySelector('.adw-dialog-host') as HTMLElement;
    const titles = () => [...host.querySelectorAll('.adw-preferences-group .adw-action-row .title > .title')].map((t) => t.textContent);
    // Named by the dialog title, which its header bar shows next to the close button.
    expect(host.getAttribute('aria-label')).toBe('Keyboard Shortcuts');
    expect(host.querySelector('.adw-header-bar .end button.close')!.getAttribute('aria-label')).toBe('Close');
    expect(titles()).toEqual(['Keyboard shortcuts', 'New order']);
    const nav = [...host.querySelectorAll<HTMLButtonElement>('.navigation-box button')];
    expect(nav.map((b) => b.textContent!.trim())).toEqual(['General', 'Orders']);
    nav[1]!.click();
    f.detectChanges();
    await f.whenStable();
    expect(titles()).toEqual(['New order']);
    const input = host.querySelector('input[type=search]') as HTMLInputElement;
    input.value = 'form';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    await f.whenStable();
    expect([...host.querySelectorAll('.page .adw-action-row .title > .title')].map((t) => t.textContent)).toEqual(['New order']);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    await f.whenStable();
    expect(host.textContent).toContain('No Results Found');
    off();
  });

  it('Escape in the search field clears a search first, then closes the dialog', async () => {
    const f = TestBed.createComponent(LabelHost);
    f.detectChanges();
    const ref = TestBed.inject(AdwShortcutsDialogService).open();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    f.detectChanges();
    await f.whenStable();
    const input = document.querySelector('.adw-dialog-host input[type=search]') as HTMLInputElement;
    const escape = () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    input.value = 'order';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    escape();
    await f.whenStable();
    expect(input.value).toBe('');
    expect(closed).toBe(false);
    escape();
    await f.whenStable();
    expect(closed).toBe(true);
  });
});
