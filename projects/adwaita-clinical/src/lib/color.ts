// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Colour maths for AccentService: a TypeScript port of the build-time rules
// in styles/_accent.scss, so a colour set at runtime gets exactly the same
// WCAG treatment as the Sass presets (CLAUDE.md §6.5).
//
// Conversions follow CSS Color 4 (sRGB ↔ linear sRGB ↔ OKLab), and gamut
// mapping is CSS Color 4's binary search on OKLCH chroma, which is what
// Sass's `color.to-gamut($method: local-minde)` implements.

/** sRGB channels in 0–1 plus alpha in 0–1. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
  alpha: number;
}

interface Lab {
  l: number;
  a: number;
  b: number;
}

/** Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`/`rgba()` (comma or space syntax). */
export function parseColor(input: string): Rgb | null {
  const s = input.trim().toLowerCase();
  const hex = s.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    let h = hex[1]!;
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16) / 255;
    return { r: n(0), g: n(2), b: n(4), alpha: h.length === 8 ? n(6) : 1 };
  }
  const fn = s.match(/^rgba?\(\s*([^)]*)\)$/);
  if (fn) {
    const parts = fn[1]!.split(/\s*[,/]\s*|\s+/).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return null;
    const channel = (p: string) => (p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p) / 255);
    const alpha = parts[3] === undefined ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    const out = { r: channel(parts[0]!), g: channel(parts[1]!), b: channel(parts[2]!), alpha };
    return Object.values(out).some(Number.isNaN) ? null : out;
  }
  return null;
}

const toLinear = (c: number) => {
  const a = Math.abs(c);
  return a <= 0.04045 ? c / 12.92 : Math.sign(c) * ((a + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) => {
  const a = Math.abs(c);
  return a > 0.0031308 ? Math.sign(c) * (1.055 * a ** (1 / 2.4) - 0.055) : 12.92 * c;
};

// CSS Color 4 matrices (linear sRGB → LMS → OKLab and back).
function rgbToOklab({ r, g, b }: Rgb): Lab {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214694707629 * lr + 0.5363325372617349 * lg + 0.0514459932675022 * lb);
  const m = Math.cbrt(0.2119034958178251 * lr + 0.6806995506452344 * lg + 0.1073969535369406 * lb);
  const s = Math.cbrt(0.0883024591900564 * lr + 0.2817188391361215 * lg + 0.6299787016738222 * lb);
  return {
    l: 0.210454268309314 * l + 0.7936177747023054 * m - 0.0040720430116193 * s,
    a: 1.9779985324311684 * l - 2.4285922420485799 * m + 0.450593709617411 * s,
    b: 0.0259040424655478 * l + 0.7827717124575296 * m - 0.8086757549230774 * s,
  };
}

function oklabToRgb({ l: L, a, b }: Lab, alpha = 1): Rgb {
  const l = (L + 0.3963377773761749 * a + 0.2158037573099136 * b) ** 3;
  const m = (L - 0.1055613458156586 * a - 0.0638541728258133 * b) ** 3;
  const s = (L - 0.0894841775298119 * a - 1.2914855480194092 * b) ** 3;
  return {
    r: fromLinear(4.0767416360759583 * l - 3.3077115392580629 * m + 0.2309699031821043 * s),
    g: fromLinear(-1.2684379732850315 * l + 2.6097573492876882 * m - 0.3413193760025566 * s),
    b: fromLinear(-0.0041960761386756 * l - 0.7034186179359363 * m + 1.7076146940746117 * s),
    alpha,
  };
}

const inGamut = (c: Rgb, eps = 1e-6) =>
  [c.r, c.g, c.b].every((v) => v >= -eps && v <= 1 + eps);
const clip = (c: Rgb): Rgb => ({
  r: Math.min(1, Math.max(0, c.r)),
  g: Math.min(1, Math.max(0, c.g)),
  b: Math.min(1, Math.max(0, c.b)),
  alpha: c.alpha,
});
const deltaEOK = (x: Lab, y: Lab) => Math.hypot(x.l - y.l, x.a - y.a, x.b - y.b);

/** CSS Color 4 gamut mapping of an OKLab colour into sRGB (Sass `local-minde`). */
function toGamut(lab: Lab, alpha: number): Rgb {
  const direct = oklabToRgb(lab, alpha);
  if (inGamut(direct)) return direct;
  if (lab.l >= 1) return { r: 1, g: 1, b: 1, alpha };
  if (lab.l <= 0) return { r: 0, g: 0, b: 0, alpha };
  const JND = 0.02;
  const EPS = 0.0001;
  const chroma = Math.hypot(lab.a, lab.b);
  const hue = Math.atan2(lab.b, lab.a);
  const withChroma = (c: number): Lab => ({ l: lab.l, a: c * Math.cos(hue), b: c * Math.sin(hue) });
  let min = 0;
  let max = chroma;
  let minInGamut = true;
  let current = lab;
  let clipped = clip(direct);
  if (deltaEOK(rgbToOklab(clipped), current) < JND) return clipped;
  while (max - min > EPS) {
    const c = (min + max) / 2;
    current = withChroma(c);
    const rgb = oklabToRgb(current, alpha);
    if (minInGamut && inGamut(rgb)) {
      min = c;
      continue;
    }
    clipped = clip(rgb);
    const e = deltaEOK(rgbToOklab(clipped), current);
    if (e < JND) {
      if (JND - e < EPS) return clipped;
      minInGamut = false;
      min = c;
    } else {
      max = c;
    }
  }
  return clipped;
}

/** Composites a translucent colour over an opaque one. */
function over(fg: Rgb, bg: Rgb): Rgb {
  if (fg.alpha >= 1) return fg;
  const a = fg.alpha;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), alpha: 1 };
}

function luminance(c: Rgb): number {
  return 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);
}

/** WCAG 2 contrast ratio of `fg` (may be translucent) on opaque `bg`. */
export function contrast(fg: Rgb, bg: Rgb): number {
  const l1 = luminance(over(fg, bg));
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function withLightness(c: Rgb, l: number): Rgb {
  const lab = rgbToOklab(c);
  return toGamut({ ...lab, l }, c.alpha);
}

/** Rounds to 8-bit channels (Sass `_hex`). */
function round8(c: Rgb): Rgb {
  const q = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255) / 255;
  return { r: q(c.r), g: q(c.g), b: q(c.b), alpha: c.alpha };
}

export const WHITE: Rgb = { r: 1, g: 1, b: 1, alpha: 1 };
/** libadwaita's dark text on coloured fills (`rgb(0 0 0 / 80%)`). */
export const DARK_TEXT: Rgb = { r: 0, g: 0, b: 0, alpha: 0.8 };
const AA = 4.5;

/**
 * Lowers the fill's OKLab lightness until white text reaches 4.5:1 (aiming
 * at 4.55 so 8-bit rounding cannot drop it below). Port of `aa-fill` in
 * styles/_accent.scss: same bisection, same result.
 */
export function aaFill(c: Rgb): Rgb {
  if (contrast(WHITE, c) >= AA) return c;
  let lo = 0;
  let hi = rgbToOklab(c).l;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (contrast(WHITE, withLightness(c, mid)) >= AA + 0.05) lo = mid;
    else hi = mid;
  }
  return round8(withLightness(c, lo));
}

export type AccentAaPolicy = 'darken-fill' | 'dark-text' | 'none';

/** Fill and text colour for an accent under the given policy (`fill-for` / `fg-for`). */
export function accentColors(source: Rgb, policy: AccentAaPolicy): { bg: Rgb; fg: Rgb } {
  const bg = policy === 'darken-fill' ? aaFill(source) : source;
  let fg = WHITE;
  if (policy === 'dark-text' && contrast(WHITE, bg) < AA && contrast(DARK_TEXT, bg) > contrast(WHITE, bg)) {
    fg = DARK_TEXT;
  }
  return { bg, fg };
}

/** Serialises as `#rrggbb` (opaque) or `rgb(r g b / a)`. */
export function formatColor(c: Rgb): string {
  const to255 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  if (c.alpha >= 1) {
    return '#' + [c.r, c.g, c.b].map((v) => to255(v).toString(16).padStart(2, '0')).join('');
  }
  return `rgb(${to255(c.r)} ${to255(c.g)} ${to255(c.b)} / ${Math.round(c.alpha * 1000) / 10}%)`;
}
