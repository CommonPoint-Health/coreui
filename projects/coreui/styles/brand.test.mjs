// SPDX-License-Identifier: LGPL-3.0-or-later
// Checks the brand stylesheet (_brand.scss, _brand-colors.scss, decision 0052):
// least-change colour adjustment, WCAG AA on every output, the brand typeface and
// the brand colours as accent presets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { compileString } from 'sass';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));

/** Compiles `cpui.core` with the given configuration; returns the CSS and any warnings. */
function core(config) {
  const warnings = [];
  const { css } = compileString(`@use 'index' as cpui with (${config});\n@include cpui.core;`, {
    loadPaths: [here, `${root}node_modules`],
    logger: { warn: (m) => warnings.push(m) },
  });
  return { css, warnings };
}

/** The last value of each `--name: value` declaration. */
function props(css) {
  return new Map([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

/** The first value of `--name`. */
const first = (css, name) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();

function rgb(value) {
  const m = value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/) ?? value.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  assert.ok(m, `not an opaque colour: ${value}`);
  const radix = value.startsWith('#') ? 16 : 10;
  return [1, 2, 3].map((i) => parseInt(m[i], radix));
}

const lum = (c) =>
  c
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const over = (fg, alpha, bg) => fg.map((v, i) => v * alpha + bg[i] * (1 - alpha));
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

/** Text colour of a .brand-<name>-bg rule: white or 80% black. */
function fillText(css, name) {
  const rule = css.match(new RegExp(`\\.brand-${name}-bg\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `.brand-${name}-bg missing`);
  const color = rule[1].match(/[^-]color:\s*([^;]+);/)[1].trim();
  return color;
}

/** Contrast of the fill's text on the fill. */
function fillContrast(fill, text) {
  const bg = rgb(fill);
  const fg = /255, 255, 255|#fff/i.test(text) ? WHITE : over(BLACK, 0.8, bg);
  return ratio(fg, bg);
}

// Opaque surfaces from the generated light / dark values (dark card is 8 % white over the window).
const LIGHT = ['#fafafb', '#ffffff', '#fafafb', '#ebebed'].map(rgb);
const DARK = [rgb('#222226'), rgb('#1d1d20'), over(WHITE, 0.08, rgb('#222226')), rgb('#36363a'), rgb('#2e2e32')];

const colors = { navy: '#1f3a5f', sun: '#f2b705', blue: '#3584e4', mid: '#767676', ok: '#2c4a73', pale: '#d8e6f3' };
const config = `$brand-colors: (${Object.entries(colors).map(([k, v]) => `'${k}': ${v}`).join(', ')})`;
const { css, warnings } = core(config);
const p = props(css);

test('every brand output reaches WCAG AA', () => {
  assert.deepEqual(warnings.filter((w) => w.includes('Brand')), []);
  for (const name of Object.keys(colors)) {
    const fill = p.get(`cpui-brand-${name}-bg-color`);
    assert.ok(fillContrast(fill, fillText(css, name)) >= 4.5, `${name} fill`);
    const light = rgb(p.get(`cpui-brand-${name}-fg-light`));
    for (const s of LIGHT) assert.ok(ratio(light, s) >= 4.5, `${name} fg-light`);
    const dark = rgb(p.get(`cpui-brand-${name}-fg-dark`));
    for (const s of DARK) assert.ok(ratio(dark, s) >= 4.5, `${name} fg-dark`);
  }
});

test('a fill that already passes with white is unchanged', () => {
  assert.deepEqual(rgb(p.get('cpui-brand-ok-bg-color')), rgb(colors.ok));
  assert.match(fillText(css, 'ok'), /255, 255, 255|#fff/i);
});

test('a light fill is lightened for dark text rather than darkened for white', () => {
  // Yellow needs a large darkening for white text but already passes with dark text.
  assert.deepEqual(rgb(p.get('cpui-brand-sun-bg-color')), rgb(colors.sun));
  assert.match(fillText(css, 'sun'), /rgba?\(0, 0, 0, 0\.8\)/);
  // Pale blue: dark text, untouched.
  assert.match(fillText(css, 'pale'), /rgba?\(0, 0, 0, 0\.8\)/);
});

test('a mid-grey just below AA with white is darkened (the smaller change)', () => {
  const [r] = rgb(p.get('cpui-brand-mid-bg-color'));
  assert.ok(r < 0x76 && r >= 0x70, `got ${p.get('cpui-brand-mid-bg-color')}`);
  assert.match(fillText(css, 'mid'), /255, 255, 255|#fff/i);
});

test('text colours darken on light and lighten on dark backgrounds', () => {
  const l = (n) => lum(rgb(n));
  assert.ok(l(p.get('cpui-brand-sun-fg-light')) < l(colors.sun));
  assert.ok(l(p.get('cpui-brand-navy-fg-dark')) > l(colors.navy));
  // Navy already passes on light surfaces: unchanged.
  assert.deepEqual(rgb(p.get('cpui-brand-navy-fg-light')), rgb(colors.navy));
});

test('an exact tie picks darkening', () => {
  // Candidates equally far from the source (ΔE_OK 0.1 each way): the darkened one wins.
  const { css: t } = compileString(
    `@use 'sass:list'; @use 'color-math' as cm;
     $c: oklab(50% 0 0); $d: (oklab(40% 0 0), dark); $l: (oklab(60% 0 0), light);
     .x { --tie: #{list.nth(cm.least-change($c, $d, $l), 2)};
          --closer: #{list.nth(cm.least-change($c, $d, (oklab(55% 0 0), light)), 2)}; }`,
    { loadPaths: [here] },
  );
  assert.match(t, /--tie: dark;/);
  assert.match(t, /--closer: light;/);
});

test('brand colours are accent presets', () => {
  const { css: c } = core(`${config}, $accent: 'navy'`);
  const q = props(c);
  assert.ok(q.has('accent-navy'));
  assert.equal(first(c, 'accent-bg-color'), q.get('accent-navy'));
  // $accent-presets still override a brand colour of the same name.
  const { css: d } = core(`$brand-colors: ('navy': #1f3a5f), $accent-presets: ('navy': #204060)`);
  assert.deepEqual(rgb(props(d).get('accent-navy')), [32, 64, 96]);
});

test('no brand configuration: no brand output, Adwaita Sans stack', () => {
  const { css: c } = core(`$accent: 'blue'`);
  assert.doesNotMatch(c, /brand/);
  assert.match(first(c, 'document-font-family'), /^"Adwaita Sans", system-ui/);
});

test('the brand typeface replaces Adwaita Sans but not OpenDyslexic or Adwaita Mono', () => {
  const { css: c } = core(
    `$brand-font-family: 'Acme Sans', $brand-font-faces: ((file: 'Acme.woff2', weight: 100 900), (file: 'AcmeIt.ttf', style: italic)), $brand-font-path: '/b'`,
  );
  const decls = [...c.matchAll(/--document-font-family:\s*([^;]+);/g)].map((m) => m[1]);
  assert.match(decls[0], /^"Acme Sans", system-ui/);
  assert.doesNotMatch(decls[0], /Adwaita Sans/);
  assert.match(decls[1], /^"OpenDyslexic", "Acme Sans", system-ui/);
  assert.match(props(c).get('monospace-font-family'), /^"Adwaita Mono"/);
  assert.match(c, /font-family: "Acme Sans";\s*src: url\("\/b\/Acme\.woff2"\) format\("woff2"\);\s*font-weight: 100 900;\s*font-style: normal;/);
  assert.match(c, /src: url\("\/b\/AcmeIt\.ttf"\) format\("truetype"\);\s*font-weight: 400;\s*font-style: italic;/);
});

test('OpenDyslexic and Adwaita Mono cannot be replaced', () => {
  assert.throws(() => core(`$brand-font-family: 'OpenDyslexic'`), /not replaceable/);
  assert.throws(() => core(`$brand-font-family: 'adwaita mono'`), /not replaceable/);
  assert.throws(() => core(`$dyslexic-font-family: 'Comic Sans'`), /not declared with !default/);
  assert.throws(() => core(`$brand-font-faces: ((file: 'a.woff2'),)`), /needs \$brand-font-family/);
});

test('every brand colour has -fg-light and -fg-dark classes', () => {
  assert.match(css, /\.brand-navy-fg-light\s*\{\s*color: var\(--cpui-brand-navy-fg-light\);/);
  assert.match(css, /\.brand-navy-fg-dark\s*\{\s*color: var\(--cpui-brand-navy-fg-dark\);/);
});

test('contextual colours replace libadwaita semantic colours and get brand classes', () => {
  const { css: c, warnings: w } = core(
    `$brand-contextual: ('success': #4caf50, 'danger': #b3261e, 'warning': #f0b400), $accent-contrast-strict: true`,
  );
  assert.deepEqual(w, []);
  const q = props(c);
  for (const [name, target] of [['success', 'success'], ['danger', 'error'], ['warning', 'warning']]) {
    const fill = q.get(`cpui-brand-${name}-bg-color`);
    // The override is the last declaration of the semantic colour before forced colours,
    // so read the :root block that carries the brand properties.
    const block = c.match(new RegExp(`--cpui-brand-${name}-bg-color[^}]*`))[0];
    assert.match(block, new RegExp(`--${target}-bg-color: ${fill.replace(/[()]/g, '\\$&')};`));
    assert.match(block, new RegExp(`--${target}-fg-color: `));
    assert.match(
      block,
      new RegExp(`--${target}-color: light-dark\\(${q.get(`cpui-brand-${name}-fg-light`).replace(/[()]/g, '\\$&')}, ${q.get(`cpui-brand-${name}-fg-dark`).replace(/[()]/g, '\\$&')}\\);`),
    );
    assert.ok(fillContrast(fill, fillText(c, name)) >= 4.5, name);
    assert.match(c, new RegExp(`\\.brand-${name}-fg-light`));
  }
  // The AA adjustment in _contrast.scss no longer restates a replaced fill.
  const { css: stock } = core(`$accent: 'blue'`);
  assert.match(stock, /--success-bg-color: rgb\(0, 136, 74\)/);
  assert.doesNotMatch(c, /--success-bg-color: rgb\(0, 136, 7[14]\)/);
  // Destructive is untouched when not configured.
  assert.match(c, /--destructive-bg-color: light-dark\(var\(--red-3\), var\(--red-4\)\)/);
});

test('contextual colours are validated', () => {
  assert.throws(() => core(`$brand-contextual: ('info': #0066cc)`), /Unknown contextual colour "info"/);
  assert.throws(() => core(`$brand-contextual: ('error': #b00, 'danger': #c00)`), /not both/);
  assert.throws(() => core(`$brand-colors: ('success': #080), $brand-contextual: ('success': #080)`), /in both/);
});
