// SPDX-License-Identifier: LGPL-3.0-or-later
// Checks the CSS easings (_easing.scss) and springs (_spring.scss) against the
// formulas of libadwaita's adw-easing.c and adw-spring-animation.c.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { compileString } from 'sass';

const here = fileURLToPath(new URL('.', import.meta.url));

/** Compiles `--name: value` declarations and returns them as a map. */
function compile(body) {
  const { css } = compileString(`@use 'sass:map';\n@use 'easing' as e;\n@use 'spring' as s;\n.x { ${body} }`, {
    loadPaths: [here],
  });
  return new Map([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

/** Evaluates a `linear()` easing at x in [0, 1] (points evenly spaced, as we emit them). */
function linearAt(value, x) {
  const points = value.slice('linear('.length, -1).split(',').map(Number);
  const pos = x * (points.length - 1);
  const i = Math.min(Math.floor(pos), points.length - 2);
  return points[i] + (points[i + 1] - points[i]) * (pos - i);
}

/** Evaluates a `cubic-bezier()` easing at x by bisection on the curve parameter. */
function bezierAt(value, x) {
  const [x1, y1, x2, y2] = value.slice('cubic-bezier('.length, -1).split(',').map(Number);
  const b = (t, a, c) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * c + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (b(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return b((lo + hi) / 2, y1, y2);
}

// adw-easing.c, d = 1.
const outBounce = (p) =>
  p < 1 / 2.75
    ? 7.5625 * p * p
    : p < 2 / 2.75
      ? 7.5625 * (p - 1.5 / 2.75) ** 2 + 0.75
      : p < 2.5 / 2.75
        ? 7.5625 * (p - 2.25 / 2.75) ** 2 + 0.9375
        : 7.5625 * (p - 2.625 / 2.75) ** 2 + 0.984375;
const C = {
  'ease-in-quad': (p) => p * p,
  'ease-out-quad': (p) => -p * (p - 2),
  'ease-in-out-quad': (t) => (t < 0.5 ? 2 * t * t : -0.5 * ((2 * t - 1) * (2 * t - 3) - 1)),
  'ease-in-cubic': (p) => p ** 3,
  'ease-out-cubic': (p) => (p - 1) ** 3 + 1,
  'ease-in-out-cubic': (t) => (t < 0.5 ? 0.5 * (2 * t) ** 3 : 0.5 * ((2 * t - 2) ** 3 + 2)),
  'ease-in-quart': (p) => p ** 4,
  'ease-out-quart': (p) => -((p - 1) ** 4 - 1),
  'ease-out-quint': (p) => (p - 1) ** 5 + 1,
  'ease-in-out-sine': (p) => -0.5 * (Math.cos(Math.PI * p) - 1),
  'ease-out-expo': (p) => (p === 1 ? 1 : 1 - 2 ** (-10 * p)),
  'ease-in-out-circ': (t) =>
    t < 0.5 ? -0.5 * (Math.sqrt(1 - (2 * t) ** 2) - 1) : 0.5 * (Math.sqrt(1 - (2 * t - 2) ** 2) + 1),
  'ease-out-elastic': (p) => (p === 1 ? 1 : 2 ** (-10 * p) * Math.sin(((p - 0.075) * 2 * Math.PI) / 0.3) + 1),
  'ease-in-back': (p) => p * p * (2.70158 * p - 1.70158),
  'ease-out-back': (p) => (p - 1) ** 2 * (2.70158 * (p - 1) + 1.70158) + 1,
  'ease-in-out-back': (t) => {
    const s = 1.70158 * 1.525;
    const p = 2 * t;
    return p < 1 ? 0.5 * (p * p * ((s + 1) * p - s)) : 0.5 * ((p - 2) ** 2 * ((s + 1) * (p - 2) + s) + 2);
  },
  'ease-out-bounce': outBounce,
  'ease-in-out-bounce': (t) => (t < 0.5 ? (1 - outBounce(1 - 2 * t)) * 0.5 : outBounce(2 * t - 1) * 0.5 + 0.5),
};

test('every CpuiEasing compiles, starting at 0 and ending at 1', () => {
  const values = compile(`@each $n in e.$easing-names { --#{$n}: #{e.easing($n)}; }`);
  assert.equal(values.size, 35);
  for (const [name, value] of values) {
    if (!value.startsWith('linear(')) continue;
    assert.ok(Math.abs(linearAt(value, 0)) < 0.001, `${name} starts at ${linearAt(value, 0)}`);
    assert.equal(linearAt(value, 1), 1, `${name} ends at 1`);
  }
});

test('easings follow the adw-easing.c formulas', () => {
  const names = Object.keys(C);
  const values = compile(names.map((n) => `--${n}: #{e.easing('${n}')};`).join('\n'));
  for (const name of names) {
    const value = values.get(name);
    const at = value.startsWith('cubic-bezier(') ? bezierAt : linearAt;
    // Béziers are exact; sampled curves are within interpolation error of their sample spacing.
    const tolerance = value.startsWith('cubic-bezier(') ? 0.0005 : name.includes('elastic') || name.includes('bounce') ? 0.03 : 0.01;
    for (const x of [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9]) {
      const want = C[name](x);
      const got = at(value, x);
      assert.ok(Math.abs(got - want) <= tolerance, `${name}(${x}) = ${got}, want ${want}`);
    }
  }
});

test('an unknown easing name is an error', () => {
  assert.throws(() => compile(`--x: #{e.easing('ease-out-wobble')};`), /Unknown easing/);
});

test('springs settle where adw-spring-animation.c says', () => {
  // Critically damped (damping ratio 1), mass 1, stiffness 1000: ω = √1000, settle = ln(1/ε) / ω.
  const values = compile(`$s: s.spring(1, 1000); --d: #{map.get($s, duration)}; --e: #{map.get($s, easing)};`);
  assert.equal(values.get('d'), `${Math.round((Math.log(1000) / Math.sqrt(1000)) * 1000)}ms`);
  const omega = Math.sqrt(1000);
  const settle = Math.log(1000) / omega;
  for (const x of [0.1, 0.3, 0.5]) {
    const t = x * settle;
    const want = 1 - Math.exp(-omega * t) * (1 + omega * t);
    assert.ok(Math.abs(linearAt(values.get('e'), x) - want) < 0.01);
  }
});
