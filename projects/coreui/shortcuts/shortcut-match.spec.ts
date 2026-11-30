// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CpuiDialogService } from 'commonpoint-health-coreui/dialog';
import { matchAccelerator } from './shortcut-match';
import { CpuiShortcutRegistry, CpuiShortcutsDialogService, provideShortcutsDialog } from './shortcuts-dialog';

type Mods = Partial<Pick<KeyboardEventInit, 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'code'>>;
const key = (k: string, mods: Mods = {}) => new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...mods });

describe('matchAccelerator', () => {
  it('matches modifiers exactly, with <Primary> per platform', () => {
    expect(matchAccelerator(key('n', { ctrlKey: true }), '<Primary>n')).toBe(true);
    expect(matchAccelerator(key('n', { metaKey: true }), '<Primary>n')).toBe(false);
    expect(matchAccelerator(key('n', { metaKey: true }), '<Primary>n', { apple: true })).toBe(true);
    expect(matchAccelerator(key('n', { ctrlKey: true, altKey: true }), '<Primary>n')).toBe(false);
    expect(matchAccelerator(key('n'), '<Primary>n')).toBe(false);
    expect(matchAccelerator(key('N', { ctrlKey: true, shiftKey: true }), '<Control><Shift>n')).toBe(true);
    expect(matchAccelerator(key('N', { ctrlKey: true, shiftKey: true }), '<Control>n')).toBe(false);
  });

  it('ignores the Shift that types a character, as GTK does', () => {
    expect(matchAccelerator(key('?', { ctrlKey: true, shiftKey: true }), '<Primary>question')).toBe(true);
    expect(matchAccelerator(key('?', { ctrlKey: true }), '<Primary>question')).toBe(true);
    expect(matchAccelerator(key('+', { ctrlKey: true, shiftKey: true }), '<Control>plus')).toBe(true);
  });

  it('knows named keys and function keys', () => {
    expect(matchAccelerator(key('Tab', { shiftKey: true }), '<Shift>Tab')).toBe(true);
    expect(matchAccelerator(key('Tab'), '<Shift>Tab')).toBe(false);
    expect(matchAccelerator(key('Escape'), 'Escape')).toBe(true);
    expect(matchAccelerator(key('PageDown', { altKey: true }), '<Alt>Page_Down')).toBe(true);
    expect(matchAccelerator(key('F10', { shiftKey: true }), '<Shift>F10')).toBe(true);
    expect(matchAccelerator(key('ArrowLeft', { altKey: true }), '<Alt>Left')).toBe(true);
  });

  it('matches any alternative but never a sequence, range or simultaneous keys', () => {
    expect(matchAccelerator(key('w', { ctrlKey: true }), '<Primary>q <Primary>w')).toBe(true);
    expect(matchAccelerator(key('x', { ctrlKey: true }), '<Control>x+<Control>s')).toBe(false);
    expect(matchAccelerator(key('1', { altKey: true }), '<Alt>1...9')).toBe(false);
  });

  it('falls back to the physical key only for non-Latin characters', () => {
    // A Cyrillic layout types "т" on the N key.
    expect(matchAccelerator(key('т', { ctrlKey: true, code: 'KeyN' }), '<Primary>n')).toBe(true);
    // Dvorak types "b" on the N key: that is Ctrl+B, not Ctrl+N.
    expect(matchAccelerator(key('b', { ctrlKey: true, code: 'KeyN' }), '<Primary>n')).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #outer><div #inner><button>b</button></div><input #field /></div><button #elsewhere>e</button>`,
})
class Host {
  readonly outer = viewChild.required<ElementRef<HTMLElement>>('outer');
  readonly inner = viewChild.required<ElementRef<HTMLElement>>('inner');
  readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  readonly elsewhere = viewChild.required<ElementRef<HTMLElement>>('elsewhere');
}

describe('CpuiShortcutRegistry binding', () => {
  let host: Host;
  let registry: CpuiShortcutRegistry;
  const press = (target: Element, k: string, mods: Mods = {}) => {
    const e = key(k, mods);
    target.dispatchEvent(e);
    return e;
  };

  beforeEach(() => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    document.body.appendChild(f.nativeElement);
    host = f.componentInstance;
    registry = TestBed.inject(CpuiShortcutRegistry);
  });

  it('runs a bound handler from the document listener and prevents the default', () => {
    const fn = vi.fn();
    const off = registry.bind('<Primary>k', fn);
    const e = press(host.elsewhere().nativeElement, 'k', { ctrlKey: true });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(e.defaultPrevented).toBe(true);
    off();
    press(host.elsewhere().nativeElement, 'k', { ctrlKey: true });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('leaves text fields alone unless allowed', () => {
    const plain = vi.fn();
    const allowed = vi.fn();
    registry.bind('<Primary>j', plain);
    registry.bind('<Primary>l', allowed, { allowInEditable: true });
    press(host.field().nativeElement, 'j', { ctrlKey: true });
    press(host.field().nativeElement, 'l', { ctrlKey: true });
    expect(plain).not.toHaveBeenCalled();
    expect(allowed).toHaveBeenCalledTimes(1);
  });

  it('tries inner scopes first, then later bindings; false passes the key on', () => {
    const calls: string[] = [];
    registry.bind('<Primary>m', () => void calls.push('global'));
    registry.bind('<Primary>m', () => void calls.push('inner'), { scope: host.inner() });
    registry.bind('<Primary>m', () => (calls.push('outer'), false), { scope: host.outer().nativeElement });
    press(host.inner().nativeElement.querySelector('button')!, 'm', { ctrlKey: true });
    expect(calls).toEqual(['inner']);
    calls.length = 0;
    press(host.field().nativeElement.parentElement!, 'm', { ctrlKey: true });
    expect(calls).toEqual(['outer', 'global']);
    calls.length = 0;
    press(host.elsewhere().nativeElement, 'm', { ctrlKey: true });
    expect(calls).toEqual(['global']);
  });

  it('skips events another handler already handled', () => {
    const fn = vi.fn();
    registry.bind('<Primary>o', fn);
    const e = key('o', { ctrlKey: true });
    e.preventDefault();
    host.elsewhere().nativeElement.dispatchEvent(e);
    expect(fn).not.toHaveBeenCalled();
  });

  it('refuses to bind an accelerator with no single combination', () => {
    expect(() => registry.bind('<Alt>1...9', vi.fn())).toThrowError(/CpuiShortcutRegistry: "<Alt>1...9" has no single key combination/);
  });

  it('binds the actions of registered items and unbinds them with the section', () => {
    const fn = vi.fn();
    const off = registry.register({ title: 'Edit', items: [{ title: 'Undo', accelerator: '<Primary>z', action: fn }] });
    press(host.elsewhere().nativeElement, 'z', { ctrlKey: true });
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    press(host.elsewhere().nativeElement, 'z', { ctrlKey: true });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(registry.sections()).toEqual([]);
  });
});

describe('provideShortcutsDialog', () => {
  it('opens the shortcuts dialog once on Ctrl+?, also from a text field', () => {
    TestBed.configureTestingModule({ providers: [provideShortcutsDialog()] });
    const dialogs = TestBed.inject(CpuiDialogService);
    const open = vi.spyOn(dialogs, 'open');
    TestBed.inject(CpuiShortcutsDialogService);
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(key('?', { ctrlKey: true, shiftKey: true }));
    input.dispatchEvent(key('?', { ctrlKey: true, shiftKey: true }));
    expect(open).toHaveBeenCalledTimes(1);
    input.remove();
  });
});
