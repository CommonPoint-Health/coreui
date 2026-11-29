// SPDX-License-Identifier: LGPL-3.0-or-later
import { __isApplePlatform, __isEditable, __isPrimaryModifier, __isTypeToSearchKey } from './keyboard';
import { __optionalNumber } from './optional-number';

const key = (k: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: k, ...init });

describe('keyboard helpers', () => {
  it('detects Apple platforms', () => {
    expect(__isApplePlatform({ platform: 'MacIntel' })).toBe(true);
    expect(__isApplePlatform({ platform: 'iPad' })).toBe(true);
    expect(__isApplePlatform({ platform: 'Win32' })).toBe(false);
    expect(__isApplePlatform(undefined)).toBe(false);
  });

  it('takes ⌘ as primary on Apple systems and Ctrl elsewhere, alone', () => {
    expect(__isPrimaryModifier(key('f', { metaKey: true }), true)).toBe(true);
    expect(__isPrimaryModifier(key('f', { ctrlKey: true }), true)).toBe(false);
    expect(__isPrimaryModifier(key('f', { ctrlKey: true }), false)).toBe(true);
    expect(__isPrimaryModifier(key('f', { ctrlKey: true, metaKey: true }), false)).toBe(false);
  });

  it('starts a search on a printable character without Ctrl, ⌘ or Alt', () => {
    expect(__isTypeToSearchKey(key('a'))).toBe(true);
    expect(__isTypeToSearchKey(key('A', { shiftKey: true }))).toBe(true);
    expect(__isTypeToSearchKey(key(' '))).toBe(false);
    expect(__isTypeToSearchKey(key('Enter'))).toBe(false);
    expect(__isTypeToSearchKey(key('a', { ctrlKey: true }))).toBe(false);
    expect(__isTypeToSearchKey(key('a', { altKey: true }))).toBe(false);
  });

  it('treats text fields and content-editable elements as editable', () => {
    expect(__isEditable(document.createElement('input'))).toBe(true);
    expect(__isEditable(document.createElement('textarea'))).toBe(true);
    expect(__isEditable(document.createElement('select'))).toBe(true);
    expect(__isEditable(document.createElement('button'))).toBe(false);
    expect(__isEditable(null)).toBe(false);
  });
});

describe('__optionalNumber', () => {
  it('reads unset values as null and the rest as numbers', () => {
    expect(__optionalNumber(null)).toBeNull();
    expect(__optionalNumber(undefined)).toBeNull();
    expect(__optionalNumber('')).toBeNull();
    expect(__optionalNumber('12')).toBe(12);
    expect(__optionalNumber(0)).toBe(0);
  });
});
