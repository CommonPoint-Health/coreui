// SPDX-License-Identifier: LGPL-3.0-or-later
import { aaFill, accentColors, contrast, formatColor, parseColor, WHITE } from './color';

// GNOME accents and the fills Sass produces for them with the default
// 'darken-fill' policy (compiled from styles/_accent.scss).
const SASS_PRESETS: Record<string, [string, string]> = {
  blue: ['#3584e4', '#2576d5'],
  teal: ['#2190a4', '#008295'],
  green: ['#3a944a', '#2b873d'],
  yellow: ['#c88800', '#a56900'],
  orange: ['#ed5b00', '#d44300'],
  red: ['#e62d42', '#e2283f'],
  pink: ['#d56199', '#bf4d85'],
  purple: ['#9141ac', '#9141ac'],
  slate: ['#6f8396', '#64788b'],
};

describe('color', () => {
  it('parses hex and rgb() colours', () => {
    expect(formatColor(parseColor('#38f')!)).toBe('#3388ff');
    expect(formatColor(parseColor('rgb(53, 132, 228)')!)).toBe('#3584e4');
    expect(formatColor(parseColor('rgb(0 0 0 / 80%)')!)).toBe('rgb(0 0 0 / 80%)');
    expect(parseColor('not-a-colour')).toBeNull();
  });

  for (const [name, [source, expected]] of Object.entries(SASS_PRESETS)) {
    it(`matches the Sass AA fill for ${name}`, () => {
      const fill = aaFill(parseColor(source)!);
      expect(formatColor(fill)).toBe(expected);
      expect(contrast(WHITE, fill)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('matches the Sass AA fill for the success colour (decision 0002)', () => {
    expect(formatColor(aaFill(parseColor('#2ec27e')!))).toBe('#00884a');
    expect(formatColor(aaFill(parseColor('#26a269')!))).toBe('#008851');
  });

  it('keeps colours that already pass', () => {
    expect(formatColor(aaFill(parseColor('#1a5fb4')!))).toBe('#1a5fb4');
  });

  it('applies the dark-text and none policies', () => {
    const yellow = parseColor('#f6d32d')!;
    expect(formatColor(accentColors(yellow, 'dark-text').fg)).toBe('rgb(0 0 0 / 80%)');
    expect(formatColor(accentColors(yellow, 'none').bg)).toBe('#f6d32d');
    expect(formatColor(accentColors(yellow, 'none').fg)).toBe('#ffffff');
  });
});
