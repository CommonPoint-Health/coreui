// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from GTK gtk/gtkcolorchooserwidget.c (default palette, colour names) and gtk/gtkcolorutils.c
// (HSV conversion) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.

import { type __Rgba } from 'commonpoint-health-coreui';

/** An RGBA colour, channels 0–1. */
export type Rgba = __Rgba;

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
    $localize`:@@cpui.color.very-light-blue:Very Light Blue`,
    $localize`:@@cpui.color.light-blue:Light Blue`,
    $localize`:@@cpui.color.blue:Blue`,
    $localize`:@@cpui.color.dark-blue:Dark Blue`,
    $localize`:@@cpui.color.very-dark-blue:Very Dark Blue`,
    $localize`:@@cpui.color.very-light-green:Very Light Green`,
    $localize`:@@cpui.color.light-green:Light Green`,
    $localize`:@@cpui.color.green:Green`,
    $localize`:@@cpui.color.dark-green:Dark Green`,
    $localize`:@@cpui.color.very-dark-green:Very Dark Green`,
    $localize`:@@cpui.color.very-light-yellow:Very Light Yellow`,
    $localize`:@@cpui.color.light-yellow:Light Yellow`,
    $localize`:@@cpui.color.yellow:Yellow`,
    $localize`:@@cpui.color.dark-yellow:Dark Yellow`,
    $localize`:@@cpui.color.very-dark-yellow:Very Dark Yellow`,
    $localize`:@@cpui.color.very-light-orange:Very Light Orange`,
    $localize`:@@cpui.color.light-orange:Light Orange`,
    $localize`:@@cpui.color.orange:Orange`,
    $localize`:@@cpui.color.dark-orange:Dark Orange`,
    $localize`:@@cpui.color.very-dark-orange:Very Dark Orange`,
    $localize`:@@cpui.color.very-light-red:Very Light Red`,
    $localize`:@@cpui.color.light-red:Light Red`,
    $localize`:@@cpui.color.red:Red`,
    $localize`:@@cpui.color.dark-red:Dark Red`,
    $localize`:@@cpui.color.very-dark-red:Very Dark Red`,
    $localize`:@@cpui.color.very-light-purple:Very Light Purple`,
    $localize`:@@cpui.color.light-purple:Light Purple`,
    $localize`:@@cpui.color.purple:Purple`,
    $localize`:@@cpui.color.dark-purple:Dark Purple`,
    $localize`:@@cpui.color.very-dark-purple:Very Dark Purple`,
    $localize`:@@cpui.color.very-light-brown:Very Light Brown`,
    $localize`:@@cpui.color.light-brown:Light Brown`,
    $localize`:@@cpui.color.brown:Brown`,
    $localize`:@@cpui.color.dark-brown:Dark Brown`,
    $localize`:@@cpui.color.very-dark-brown:Very Dark Brown`,
    $localize`:@@cpui.color.white:White`,
    $localize`:@@cpui.color.light-gray-1:Light Gray 1`,
    $localize`:@@cpui.color.light-gray-2:Light Gray 2`,
    $localize`:@@cpui.color.light-gray-3:Light Gray 3`,
    $localize`:@@cpui.color.light-gray-4:Light Gray 4`,
    $localize`:@@cpui.color.dark-gray-1:Dark Gray 1`,
    $localize`:@@cpui.color.dark-gray-2:Dark Gray 2`,
    $localize`:@@cpui.color.dark-gray-3:Dark Gray 3`,
    $localize`:@@cpui.color.dark-gray-4:Dark Gray 4`,
    $localize`:@@cpui.color.black:Black`,
  ];
}

export { __parseHex as parseHex, __toHex as toHex } from 'commonpoint-health-coreui';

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
    ? $localize`:@@cpui.color.rgba:Red ${p(c.r)}:red:%, Green ${p(c.g)}:green:%, Blue ${p(c.b)}:blue:%, Alpha ${p(c.a)}:alpha:%`
    : $localize`:@@cpui.color.rgb:Red ${p(c.r)}:red:%, Green ${p(c.g)}:green:%, Blue ${p(c.b)}:blue:%`;
}
