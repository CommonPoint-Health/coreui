// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from GTK gtk/gtkcolorchooserwidget.c (default palette, colour names) and gtk/gtkcolorutils.c
// (HSV conversion) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.

/** An RGBA colour, channels 0–1. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Hue 0–1, saturation 0–1, value 0–1. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

/**
 * gtkcolorchooserwidget.c add_default_palette: 9 hues (columns) × 5 shades,
 * light to dark. Colour data for the swatches, not component styling.
 */
export const DEFAULT_PALETTE: readonly string[] = [
  '#99c1f1', '#62a0ea', '#3584e4', '#1c71d8', '#1a5fb4', // Blue
  '#8ff0a4', '#57e389', '#33d17a', '#2ec27e', '#26a269', // Green
  '#f9f06b', '#f8e45c', '#f6d32d', '#f5c211', '#e5a50a', // Yellow
  '#ffbe6f', '#ffa348', '#ff7800', '#e66100', '#c64600', // Orange
  '#f66151', '#ed333b', '#e01b24', '#c01c28', '#a51d2d', // Red
  '#dc8add', '#c061cb', '#9141ac', '#813d9c', '#613583', // Purple
  '#cdab8f', '#b5835a', '#986a44', '#865e3c', '#63452c', // Brown
  '#ffffff', '#f6f5f4', '#deddda', '#c0bfbc', '#9a9996', // Light
  '#77767b', '#5e5c64', '#3d3846', '#241f31', '#000000', // Dark
];

/** The default palette's colour names (GTK's "Color name" context), in palette order. */
export function defaultPaletteNames(): string[] {
  return [
    $localize`:@@adw.color.very-light-blue:Very Light Blue`,
    $localize`:@@adw.color.light-blue:Light Blue`,
    $localize`:@@adw.color.blue:Blue`,
    $localize`:@@adw.color.dark-blue:Dark Blue`,
    $localize`:@@adw.color.very-dark-blue:Very Dark Blue`,
    $localize`:@@adw.color.very-light-green:Very Light Green`,
    $localize`:@@adw.color.light-green:Light Green`,
    $localize`:@@adw.color.green:Green`,
    $localize`:@@adw.color.dark-green:Dark Green`,
    $localize`:@@adw.color.very-dark-green:Very Dark Green`,
    $localize`:@@adw.color.very-light-yellow:Very Light Yellow`,
    $localize`:@@adw.color.light-yellow:Light Yellow`,
    $localize`:@@adw.color.yellow:Yellow`,
    $localize`:@@adw.color.dark-yellow:Dark Yellow`,
    $localize`:@@adw.color.very-dark-yellow:Very Dark Yellow`,
    $localize`:@@adw.color.very-light-orange:Very Light Orange`,
    $localize`:@@adw.color.light-orange:Light Orange`,
    $localize`:@@adw.color.orange:Orange`,
    $localize`:@@adw.color.dark-orange:Dark Orange`,
    $localize`:@@adw.color.very-dark-orange:Very Dark Orange`,
    $localize`:@@adw.color.very-light-red:Very Light Red`,
    $localize`:@@adw.color.light-red:Light Red`,
    $localize`:@@adw.color.red:Red`,
    $localize`:@@adw.color.dark-red:Dark Red`,
    $localize`:@@adw.color.very-dark-red:Very Dark Red`,
    $localize`:@@adw.color.very-light-purple:Very Light Purple`,
    $localize`:@@adw.color.light-purple:Light Purple`,
    $localize`:@@adw.color.purple:Purple`,
    $localize`:@@adw.color.dark-purple:Dark Purple`,
    $localize`:@@adw.color.very-dark-purple:Very Dark Purple`,
    $localize`:@@adw.color.very-light-brown:Very Light Brown`,
    $localize`:@@adw.color.light-brown:Light Brown`,
    $localize`:@@adw.color.brown:Brown`,
    $localize`:@@adw.color.dark-brown:Dark Brown`,
    $localize`:@@adw.color.very-dark-brown:Very Dark Brown`,
    $localize`:@@adw.color.white:White`,
    $localize`:@@adw.color.light-gray-1:Light Gray 1`,
    $localize`:@@adw.color.light-gray-2:Light Gray 2`,
    $localize`:@@adw.color.light-gray-3:Light Gray 3`,
    $localize`:@@adw.color.light-gray-4:Light Gray 4`,
    $localize`:@@adw.color.dark-gray-1:Dark Gray 1`,
    $localize`:@@adw.color.dark-gray-2:Dark Gray 2`,
    $localize`:@@adw.color.dark-gray-3:Dark Gray 3`,
    $localize`:@@adw.color.dark-gray-4:Dark Gray 4`,
    $localize`:@@adw.color.black:Black`,
  ];
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Parses `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`; null otherwise. */
export function parseHex(text: string): Rgba | null {
  const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text.trim());
  if (!m) return null;
  let hex = m[1]!;
  if (hex.length <= 4) hex = [...hex].map((c) => c + c).join('');
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) : 1 };
}

/** `#rrggbb`, or `#rrggbbaa` when not opaque. */
export function toHex({ r, g, b, a }: Rgba): string {
  const h = (n: number) => Math.round(clamp01(n) * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}${a < 1 ? h(a) : ''}`;
}

/** gtk_rgb_to_hsv. */
export function rgbToHsv({ r, g, b }: Rgba): Hsv {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** gtk_hsv_to_rgb. */
export function hsvToRgb({ h, s, v }: Hsv, a = 1): Rgba {
  const i = Math.floor(h * 6) % 6;
  const f = h * 6 - Math.floor(h * 6);
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  const [r, g, b] = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ][i]!;
  return { r: r!, g: g!, b: b!, a };
}

/** gtkcolorswatch.c: a light swatch gets a dark check mark (and an outline), a dark one a white mark. */
export function isLight({ r, g, b }: Rgba): boolean {
  return 0.3 * r + 0.59 * g + 0.11 * b > 0.5;
}

/** gtkcolorchooserwidget.c accessible_color_name: "Red 20%, Green 40%, Blue 60%[, Alpha …]". */
export function describeColor(c: Rgba): string {
  const p = (n: number) => Math.round(n * 100);
  return c.a < 1
    ? $localize`:@@adw.color.rgba:Red ${p(c.r)}:red:%, Green ${p(c.g)}:green:%, Blue ${p(c.b)}:blue:%, Alpha ${p(c.a)}:alpha:%`
    : $localize`:@@adw.color.rgb:Red ${p(c.r)}:red:%, Green ${p(c.g)}:green:%, Blue ${p(c.b)}:blue:%`;
}
