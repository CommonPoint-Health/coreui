#!/usr/bin/env node
// SPDX-License-Identifier: LGPL-3.0-or-later
//
// build-icon-font.mjs
//
// Builds the icon font from the CommonPoint Health CoreUI icon set in icons/
// (CLAUDE.md §8, decisions 0004 and 0006).
//
// Usage:
//   node tools/build-icon-font.mjs [<icons-dir>] [<library-dir>]
//   defaults: icons  projects/coreui
//
// Inputs:
//   <icons-dir>/**/*.svg      every icon; the name is the file name without
//                             .svg. 16×16 icons sit at the top, 32×32-only
//                             icons in 32x32/. A name may exist only once.
//   <icons-dir>/aliases.json  upstream GTK / libadwaita names → icons in the
//                             set, so widget ports keep upstream names
//
// Outputs:
//   <library>/fonts/CommonPointHealthCoreUIIcons.woff2      (CFF outlines, null-transform WOFF2)
//   <library>/fonts/_icon-font.generated.scss       ($icon-font)
//   <library>/icon/icons.generated.ts               (IconName, glyph data, RTL/LTR map)
//   <library>/icon/icons.manifest.json              (codepoints, kept stable across builds)
//
// How an SVG becomes glyphs (decision 0006):
//   - Plain SVGs (no gpa:version): the set is authored for browsers, so the
//     SVG paint is drawn as a browser draws it – fill / stroke attributes (or
//     style), with the stroke's own width, caps and joins. GTK's class-only
//     rule (gtksvgparser.c) would drop every stroke without a *-stroke class
//     and force all strokes to 2 px; the set relies on 1, 1.5, 2 and 3 px.
//     The GTK classes name the colour role of a painted part
//     (foreground|success|warning|error|accent, *-fill, *-stroke); without a
//     class, currentColor is foreground and the four GNOME palette colours
//     the set uses map to their roles. Other literal colours are drawn as
//     foreground and reported.
//   - GTK path icons (gpa:version ≥ 1): gpa:fill / gpa:stroke give the paint
//     (foreground, success, warning, error, accent, none); only paths whose
//     gpa:states include the initial gpa:state are drawn.
//   - Strokes are expanded to outlines, transforms and clip paths applied, and
//     shapes with the same paint and opacity are unioned into one glyph layer
//     (nonzero winding). An opaque shape hides what it covers in the layers
//     drawn before it, as in the SVG.
//   - The layer list per icon: the base (foreground, opacity 1) first, then
//     dimmed foreground layers (their opacity is kept) and coloured layers
//     (success / warning / error / accent), in paint order.
//   - RTL/LTR: GTK appends -rtl / -ltr to the requested name and tries that
//     first (gtkicontheme.c, choose_icon); the generated map does the same and
//     also accepts the theme's other spelling, <base>-rtl-symbolic.
//   - Glyphs are scaled so the viewBox fills the em; ICON_SIZES records the
//     icons drawn for 32 px.
//
// Unsupported content (masks, embedded images, filters) is skipped and
// reported.

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { XMLParser } from 'fast-xml-parser';
import opentype from 'opentype.js';
import { encodeWoff2, decodeWoff2Tables, compareTables, parseSfnt } from './build-fonts.mjs';

const require = createRequire(import.meta.url);
const CanvasKitInit = require('canvaskit-wasm');

const [, , srcArg = 'icons', libArg = 'projects/coreui'] = process.argv;
const SRC = resolve(srcArg);
const LIB = resolve(libArg);
const ALIASES = join(SRC, 'aliases.json');

const FAMILY = 'CommonPoint Health CoreUI Icons';
const FILE = 'CommonPointHealthCoreUIIcons.woff2';
const UPM = 1600; // 100 units per px of a 16px icon
const PUA_START = 0xe000;
const PUA_END = 0xf8ff;
const PARTS = ['foreground', 'success', 'warning', 'error', 'accent'];

// ---------------------------------------------------------------- sources

function listSvgs(dir, recursive) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (recursive) out.push(...listSvgs(p, true));
    } else if (f.endsWith('.svg')) {
      out.push(p);
    }
  }
  return out;
}

function collectIcons() {
  const icons = new Map(); // name -> { file }
  for (const file of listSvgs(SRC, true)) {
    const name = basename(file, '.svg');
    if (icons.has(name)) {
      throw new Error(`${name}: in both ${relative(SRC, icons.get(name).file)} and ${relative(SRC, file)}`);
    }
    icons.set(name, { file });
  }
  return icons;
}

/** Upstream names → icons in the set (icons/aliases.json). */
function readAliases(icons) {
  if (!existsSync(ALIASES)) return {};
  const { aliases = {} } = JSON.parse(readFileSync(ALIASES, 'utf8'));
  for (const [alias, target] of Object.entries(aliases)) {
    if (icons.has(alias)) throw new Error(`alias ${alias}: an icon of that name exists`);
    if (!icons.has(target)) throw new Error(`alias ${alias}: target ${target} is not an icon`);
  }
  return aliases;
}

// ---------------------------------------------------------------- SVG model

const xml = new XMLParser({
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: '',
  allowBooleanAttributes: true,
  parseAttributeValue: false,
  trimValues: true,
});

const tagOf = (node) => Object.keys(node).find((k) => k !== ':@');
const attrsOf = (node) => node[':@'] ?? {};

const SVG_NS = 'http://www.w3.org/2000/svg';

// Some generators (Python's ElementTree) write the SVG namespace with a prefix
// (<ns0:svg xmlns:ns0="…/svg">). Rename elements whose prefix is bound to the
// SVG namespace to their local name, so the rest of the script sees plain SVG.
// Other prefixes (gpa:, sodipodi:, …) are left alone.
function unprefixSvg(nodes, svgPrefixes = new Set()) {
  return nodes.map((node) => {
    const tag = tagOf(node);
    if (tag === undefined || tag === '#text' || tag.startsWith('?')) return node;
    const attrs = attrsOf(node);
    const prefixes = new Set(svgPrefixes);
    for (const [k, v] of Object.entries(attrs)) {
      if (!k.startsWith('xmlns:')) continue;
      if (v === SVG_NS) prefixes.add(k.slice(6));
      else prefixes.delete(k.slice(6));
    }
    const colon = tag.indexOf(':');
    const local = colon > 0 && prefixes.has(tag.slice(0, colon)) ? tag.slice(colon + 1) : tag;
    const children = Array.isArray(node[tag]) ? unprefixSvg(node[tag], prefixes) : node[tag];
    const out = { [local]: children };
    if (node[':@']) out[':@'] = node[':@'];
    return out;
  });
}

function parseStyle(style) {
  const out = {};
  for (const decl of (style ?? '').split(';')) {
    const i = decl.indexOf(':');
    if (i > 0) out[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
  }
  return out;
}

// Presentation attributes with the style attribute on top.
function propsOf(node) {
  const a = attrsOf(node);
  return { ...a, ...parseStyle(a.style) };
}

const num = (v, d = 0) => {
  if (v === undefined || v === null || v === '') return d;
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : d;
};

const opacity = (v) => {
  if (v === undefined) return 1;
  const s = String(v).trim();
  return Math.min(1, Math.max(0, s.endsWith('%') ? parseFloat(s) / 100 : parseFloat(s)));
};

// 2D affine matrices as [a, b, c, d, e, f] (SVG order).
const IDENTITY = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

function parseTransform(t) {
  let m = IDENTITY;
  if (!t) return m;
  for (const [, fn, args] of t.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
    const v = args.split(/[\s,]+/).filter(Boolean).map(Number);
    let n = IDENTITY;
    switch (fn) {
      case 'matrix':
        n = v.slice(0, 6);
        break;
      case 'translate':
        n = [1, 0, 0, 1, v[0] ?? 0, v[1] ?? 0];
        break;
      case 'scale':
        n = [v[0], 0, 0, v[1] ?? v[0], 0, 0];
        break;
      case 'rotate': {
        const r = ((v[0] ?? 0) * Math.PI) / 180;
        const rot = [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0];
        n = v.length >= 3 ? mul(mul([1, 0, 0, 1, v[1], v[2]], rot), [1, 0, 0, 1, -v[1], -v[2]]) : rot;
        break;
      }
      case 'skewX':
        n = [1, 0, Math.tan(((v[0] ?? 0) * Math.PI) / 180), 1, 0, 0];
        break;
      case 'skewY':
        n = [1, Math.tan(((v[0] ?? 0) * Math.PI) / 180), 0, 1, 0, 0];
        break;
      default:
        throw new Error(`unknown transform ${fn}`);
    }
    m = mul(m, n);
  }
  return m;
}

// ---------------------------------------------------------------- geometry (Skia)

let CK;

function transformPath(path, m) {
  if (m.every((v, i) => v === IDENTITY[i])) return path;
  const cmds = Array.from(path.toCmds());
  const out = [];
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  for (let i = 0; i < cmds.length; ) {
    const verb = cmds[i++];
    out.push(verb);
    const pairs = { [CK.MOVE_VERB]: 1, [CK.LINE_VERB]: 1, [CK.QUAD_VERB]: 2, [CK.CONIC_VERB]: 2, [CK.CUBIC_VERB]: 3 }[verb] ?? 0;
    for (let p = 0; p < pairs; p++) {
      out.push(...pt(cmds[i], cmds[i + 1]));
      i += 2;
    }
    if (verb === CK.CONIC_VERB) out.push(cmds[i++]); // weight survives affine maps
  }
  const t = CK.Path.MakeFromCmds(out);
  t.setFillType(path.getFillType());
  return t;
}

function shapeToPath(tag, a) {
  switch (tag) {
    case 'path':
      return a.d ? CK.Path.MakeFromSVGString(a.d) : null;
    case 'rect': {
      const x = num(a.x), y = num(a.y), w = num(a.width), h = num(a.height);
      if (w <= 0 || h <= 0) return null;
      let rx = a.rx !== undefined ? num(a.rx) : a.ry !== undefined ? num(a.ry) : 0;
      let ry = a.ry !== undefined ? num(a.ry) : rx;
      rx = Math.min(rx, w / 2);
      ry = Math.min(ry, h / 2);
      if (rx > 0 && ry > 0) {
        return CK.Path.MakeFromSVGString(
          `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}` +
            `A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}` +
            `V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`,
        );
      }
      return CK.Path.MakeFromSVGString(`M${x} ${y}H${x + w}V${y + h}H${x}Z`);
    }
    case 'circle':
    case 'ellipse': {
      const cx = num(a.cx), cy = num(a.cy);
      const rx = tag === 'circle' ? num(a.r) : num(a.rx);
      const ry = tag === 'circle' ? num(a.r) : num(a.ry);
      if (rx <= 0 || ry <= 0) return null;
      return CK.Path.MakeFromSVGString(
        `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`,
      );
    }
    case 'line':
      return CK.Path.MakeFromSVGString(`M${num(a.x1)} ${num(a.y1)}L${num(a.x2)} ${num(a.y2)}`);
    case 'polyline':
    case 'polygon': {
      const p = (a.points ?? '').trim().split(/[\s,]+/).map(Number);
      if (p.length < 4) return null;
      let d = `M${p[0]} ${p[1]}`;
      for (let i = 2; i + 1 < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
      return CK.Path.MakeFromSVGString(tag === 'polygon' ? d + 'Z' : d);
    }
    default:
      return null;
  }
}

// Skia's path ops can fail on near-degenerate curves (null result). Retry on
// simplified inputs; a union that still fails keeps both outlines (nonzero
// winding draws the same), other ops keep the first operand.
// (CanvasKit exposes Simplify only as _makeSimplified in this build.)
const simplified = (p) => p._makeSimplified?.() ?? p;
const op = (a, b, kind) => {
  if (!a) return kind === CK.PathOp.Union ? b : null;
  if (!b) return kind === CK.PathOp.Intersect ? null : a;
  const r = CK.Path.MakeFromOp(a, b, kind) ?? CK.Path.MakeFromOp(simplified(a), simplified(b), kind);
  if (r) return r;
  opFailures++;
  if (kind === CK.PathOp.Union) {
    const cmds = (p) => Array.from((p.copy().makeAsWinding() ?? p).toCmds());
    const both = CK.Path.MakeFromCmds([...cmds(a), ...cmds(b)]);
    both.setFillType(CK.FillType.Winding);
    return both;
  }
  return a;
};
let opFailures = 0;

// Nonzero-winding outline for CFF; makeAsWinding() gives up on some
// self-overlapping strokes, so simplify first in that case.
const asWinding = (p) => p.copy().makeAsWinding() ?? simplified(p).makeAsWinding() ?? simplified(p);

// ---------------------------------------------------------------- paint

const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
const SKIP = new Set(['metadata', 'title', 'desc', 'defs', 'style', 'clipPath', 'mask', 'filter',
  'linearGradient', 'radialGradient', 'pattern', 'symbol', 'marker', 'sodipodi:namedview', '#text']);

// Colour role named by GTK symbolic classes, for fill or stroke.
function classRole(classAttr, kind) {
  const classes = String(classAttr ?? '').split(/\s+/).filter(Boolean);
  for (const part of PARTS) {
    if (classes.includes(`${part}-${kind}`)) return part;
    if (kind === 'fill' && classes.includes(part)) return part;
  }
  return undefined;
}

// The GNOME palette colours the set writes next to its role classes.
const PALETTE = { '#26a269': 'success', '#e5a50a': 'warning', '#c01c28': 'error', '#3584e4': 'accent' };

// An SVG fill or stroke as a symbolic part (see the header).
function svgPaint(value, kind, classAttr, notes, icon) {
  const v = value === undefined ? (kind === 'fill' ? 'black' : 'none') : String(value).trim();
  if (v === 'none' || v === 'transparent') return 'none';
  const role = classRole(classAttr, kind);
  if (role) return role;
  if (v === 'currentColor' || (value === undefined && kind === 'fill')) return 'foreground';
  if (PALETTE[v.toLowerCase()]) return PALETTE[v.toLowerCase()];
  notes.add(`${icon}: literal ${kind} "${v}" drawn as foreground`);
  return 'foreground';
}

// gpa:fill / gpa:stroke, or a plain SVG paint, as a symbolic part.
function gpaPaint(value, notes, icon) {
  if (value === undefined) return undefined;
  const v = String(value).trim();
  if (v === 'none' || v === 'transparent') return 'none';
  if (PARTS.includes(v)) return v;
  if (v === 'currentColor' || v.startsWith('context-')) return 'foreground';
  notes.add(`${icon}: literal paint "${v}" drawn as foreground`);
  return 'foreground';
}

function parseStates(text, names) {
  const t = String(text).trim();
  if (t === 'all') return () => true;
  if (t === 'none') return () => false;
  const neg = t.startsWith('not ');
  const set = new Set(
    (neg ? t.slice(4) : t).split(/[\s,]+/).filter(Boolean).map((s) => (/^\d+$/.test(s) ? Number(s) : names.indexOf(s))),
  );
  return (state) => set.has(state) !== neg;
}

// ---------------------------------------------------------------- one icon

function iconLayers(name, file, notes) {
  const doc = unprefixSvg(xml.parse(readFileSync(file, 'utf8')));
  const svgNode = doc.find((n) => tagOf(n) === 'svg');
  if (!svgNode) throw new Error(`${name}: no <svg>`);
  const svgAttrs = attrsOf(svgNode);

  let vb = (svgAttrs.viewBox ?? '').split(/[\s,]+/).filter(Boolean).map(Number);
  if (vb.length !== 4) vb = [0, 0, num(svgAttrs.width, 16), num(svgAttrs.height, 16)];
  const gpaVersion = num(svgAttrs['gpa:version'], 0);
  const stateNames = (svgAttrs['gpa:state-names'] ?? '').split(/\s+/).filter(Boolean);
  const initialState =
    svgAttrs['gpa:state'] === undefined
      ? 0
      : /^\d+$/.test(svgAttrs['gpa:state'])
        ? Number(svgAttrs['gpa:state'])
        : Math.max(0, stateNames.indexOf(svgAttrs['gpa:state']));

  // Index ids (clip paths).
  const byId = new Map();
  const index = (nodes) => {
    for (const n of nodes) {
      const tag = tagOf(n);
      if (!tag || tag === '#text') continue;
      const id = attrsOf(n).id;
      if (id) byId.set(id, n);
      if (Array.isArray(n[tag])) index(n[tag]);
    }
  };
  index(svgNode.svg);

  const drawn = []; // { part, opacity, geom }

  const inheritKeys = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-opacity', 'stroke-width',
    'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'visibility', 'clip-rule'];

  function clipGeometry(ref, ctm) {
    const id = ref.match(/url\(\s*#([^)]+)\)/)?.[1];
    const node = id && byId.get(id);
    if (!node || tagOf(node) !== 'clipPath') {
      notes.add(`${name}: clip-path ${ref} not found, ignored`);
      return null;
    }
    const m = mul(ctm, parseTransform(attrsOf(node).transform));
    let geom = null;
    for (const child of node.clipPath ?? []) {
      const tag = tagOf(child);
      if (!SHAPES.has(tag)) continue;
      const p = propsOf(child);
      let path = shapeToPath(tag, p);
      if (!path) continue;
      if ((p['clip-rule'] ?? 'nonzero') === 'evenodd') path.setFillType(CK.FillType.EvenOdd);
      geom = op(geom, transformPath(path, mul(m, parseTransform(p.transform))), CK.PathOp.Union);
    }
    return geom;
  }

  function walk(nodes, ctx) {
    for (const node of nodes) {
      const tag = tagOf(node);
      if (!tag || SKIP.has(tag)) {
        if (tag === 'mask' || tag === 'filter') notes.add(`${name}: <${tag}> ignored`);
        continue;
      }
      if (tag === 'image') {
        notes.add(`${name}: embedded <image> skipped`);
        continue;
      }
      const p = propsOf(node);
      if (p.display === 'none') continue;
      if (p.mask && p.mask !== 'none') notes.add(`${name}: mask ${p.mask} ignored`);
      if (p.filter && p.filter !== 'none') notes.add(`${name}: filter ${p.filter} ignored`);

      const inherited = { ...ctx.props };
      for (const k of inheritKeys) if (p[k] !== undefined && p[k] !== 'inherit') inherited[k] = p[k];
      const ctm = mul(ctx.ctm, parseTransform(p.transform));
      const alpha = ctx.opacity * opacity(p.opacity);
      let clip = ctx.clip;
      if (p['clip-path'] && p['clip-path'] !== 'none') {
        const g = clipGeometry(p['clip-path'], ctm);
        clip = clip ? op(clip, g, CK.PathOp.Intersect) : g;
        if (!clip) continue;
      }

      if (tag === 'g' || tag === 'svg' || tag === 'a' || tag === 'switch') {
        walk(node[tag] ?? [], { ctm, opacity: alpha, props: inherited, clip });
        continue;
      }
      if (!SHAPES.has(tag)) {
        notes.add(`${name}: <${tag}> ignored`);
        continue;
      }
      if (inherited.visibility === 'hidden' || alpha <= 0) continue;
      if (gpaVersion > 0 && !ignoreStates && p['gpa:states'] !== undefined && !parseStates(p['gpa:states'], stateNames)(initialState)) {
        continue;
      }

      const base = shapeToPath(tag, p);
      if (!base) continue;

      let fill;
      let stroke;
      let width = num(inherited['stroke-width'], 1);
      let cap = inherited['stroke-linecap'] ?? 'butt';
      let join = inherited['stroke-linejoin'] ?? 'miter';
      if (gpaVersion === 0) {
        fill = svgPaint(inherited.fill, 'fill', p.class, notes, name);
        stroke = svgPaint(inherited.stroke, 'stroke', p.class, notes, name);
      } else {
        fill = gpaPaint(p['gpa:fill'], notes, name) ?? gpaPaint(inherited.fill ?? 'black', notes, name);
        stroke = gpaPaint(p['gpa:stroke'], notes, name) ?? gpaPaint(inherited.stroke ?? 'none', notes, name);
      }

      const emit = (part, geom, paintOpacity) => {
        if (part === 'none' || !geom) return;
        let g = transformPath(geom, ctm);
        if (clip) g = op(g, clip, CK.PathOp.Intersect);
        if (!g) return;
        const o = Math.round(alpha * paintOpacity * 1000) / 1000;
        if (o <= 0) return;
        drawn.push({ part, opacity: o >= 0.999 ? 1 : o, geom: g });
      };

      if (fill !== 'none') {
        const f = base.copy();
        f.setFillType((inherited['fill-rule'] ?? 'nonzero') === 'evenodd' ? CK.FillType.EvenOdd : CK.FillType.Winding);
        emit(fill, f, opacity(inherited['fill-opacity']));
      }
      if (stroke !== 'none' && width > 0) {
        const s = base.makeStroked({
          width,
          miter_limit: num(inherited['stroke-miterlimit'], 4),
          // Skia's stroker is tuned for device pixels; at 16 user units a
          // small circle would come out as four rough quadratics. Stroke at
          // the glyph's resolution (font units per user unit).
          precision: UPM / Math.max(vb[2], vb[3]),
          cap: { round: CK.StrokeCap.Round, square: CK.StrokeCap.Square }[cap] ?? CK.StrokeCap.Butt,
          join: { round: CK.StrokeJoin.Round, bevel: CK.StrokeJoin.Bevel }[join] ?? CK.StrokeJoin.Miter,
        });
        emit(stroke, s, opacity(inherited['stroke-opacity']));
      }
    }
  }

  // Decision 0072: the set shrinks some line-art icons for "optical inset" (data-optical-inset,
  // a centred `translate(t t) scale(s)` on a top-level group), which also thins their stroke to
  // about 1 px; they then look smaller and lighter than their 2 px neighbours. Until the set
  // redraws them, the build draws them at full size: that one transform is dropped, nothing else.
  if (svgAttrs['data-optical-inset']) {
    const [cx, cy] = [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2];
    for (const child of svgNode.svg) {
      if (tagOf(child) !== 'g') continue;
      const m = /^\s*translate\(\s*([\d.]+)[\s,]+([\d.]+)\s*\)\s*scale\(\s*([\d.]+)\s*\)\s*$/.exec(attrsOf(child).transform ?? '');
      if (!m) continue;
      const [tx, ty, scale] = m.slice(1).map(Number);
      const centred = Math.abs(tx - cx * (1 - scale)) < 0.01 && Math.abs(ty - cy * (1 - scale)) < 0.01;
      if (!centred) continue;
      delete child[':@'].transform;
      notes.add(`${name}: optical inset ${svgAttrs['data-optical-inset']} (scale ${scale}) drawn at full size (decision 0072)`);
    }
  }

  let ignoreStates = false;
  walk(svgNode.svg, { ctm: IDENTITY, opacity: 1, props: {}, clip: null });
  if (drawn.length === 0 && gpaVersion > 0) {
    // Animated icons can start in a state that draws nothing (sand-watch
    // starts "paused"); a font glyph needs a picture, so draw every state.
    notes.add(`${name}: initial state draws nothing; all states drawn`);
    ignoreStates = true;
    walk(svgNode.svg, { ctm: IDENTITY, opacity: 1, props: {}, clip: null });
  }

  // Group into layers; an opaque shape cuts what it covers out of other layers.
  const layers = [];
  const key = (d) => `${d.part}@${d.opacity}`;
  for (const d of drawn) {
    if (d.opacity === 1) {
      for (const l of layers) if (key(l) !== key(d)) l.geom = op(l.geom, d.geom, CK.PathOp.Difference);
    }
    const layer = layers.find((l) => key(l) === key(d));
    if (layer) layer.geom = op(layer.geom, d.geom, CK.PathOp.Union);
    else layers.push({ part: d.part, opacity: d.opacity, geom: d.geom });
  }
  // Base layer first; others keep paint order.
  const isBase = (l) => l.part === 'foreground' && l.opacity === 1;
  layers.sort((a, b) => Number(!isBase(a)) - Number(!isBase(b))); // stable: others keep paint order
  // The root <svg> clips to its viewBox (some theme icons keep artwork
  // outside it).
  const viewport = CK.Path.MakeFromSVGString(`M${vb[0]} ${vb[1]}h${vb[2]}v${vb[3]}h${-vb[2]}Z`);
  const out = layers
    .map((l) => {
      const clipped = op(l.geom, viewport, CK.PathOp.Intersect);
      return { ...l, geom: clipped ? asWinding(clipped) : null };
    })
    .filter((l) => l.geom && !l.geom.isEmpty());
  if (out.length === 0) notes.add(`${name}: draws nothing`);
  return { layers: out, viewBox: vb };
}

// ---------------------------------------------------------------- glyphs

function toGlyphPath(geom, vb) {
  const [vx, vy, vw, vh] = vb;
  const s = UPM / Math.max(vw, vh);
  const X = (x) => Math.round((x - vx) * s);
  const Y = (y) => Math.round(UPM - (y - vy) * s); // font y points up; baseline at the bottom of the em
  const cmds = Array.from(geom.toCmds());
  const path = new opentype.Path();
  let cx = 0;
  let cy = 0;
  let open = false;
  for (let i = 0; i < cmds.length; ) {
    const verb = cmds[i++];
    if (verb === CK.MOVE_VERB) {
      if (open) path.close();
      [cx, cy] = [cmds[i++], cmds[i++]];
      path.moveTo(X(cx), Y(cy));
      open = true;
    } else if (verb === CK.LINE_VERB) {
      [cx, cy] = [cmds[i++], cmds[i++]];
      path.lineTo(X(cx), Y(cy));
    } else if (verb === CK.QUAD_VERB) {
      const [x1, y1, x, y] = [cmds[i++], cmds[i++], cmds[i++], cmds[i++]];
      path.curveTo(X(cx + (2 / 3) * (x1 - cx)), Y(cy + (2 / 3) * (y1 - cy)), X(x + (2 / 3) * (x1 - x)), Y(y + (2 / 3) * (y1 - y)), X(x), Y(y));
      [cx, cy] = [x, y];
    } else if (verb === CK.CONIC_VERB) {
      // Rational quadratic → cubic: k = 4w / (3(1 + w)); exact for w = 1,
      // < 0.03 % radial error up to 90°. SVG arcs can arrive as one 180°
      // conic (w = 0, which would collapse to a straight line), so halve each
      // conic until it spans ≤ 45° (w ≥ cos 22.5°) first.
      const [x1, y1, x, y, w] = [cmds[i++], cmds[i++], cmds[i++], cmds[i++], cmds[i++]];
      const emitConic = (p0x, p0y, px, py, p2x, p2y, wt) => {
        if (wt < 0.92) {
          const d = 1 + wt;
          const mx = (p0x + 2 * wt * px + p2x) / (2 * d);
          const my = (p0y + 2 * wt * py + p2y) / (2 * d);
          const w2 = Math.sqrt(d / 2);
          emitConic(p0x, p0y, (p0x + wt * px) / d, (p0y + wt * py) / d, mx, my, w2);
          emitConic(mx, my, (wt * px + p2x) / d, (wt * py + p2y) / d, p2x, p2y, w2);
          return;
        }
        const k = (4 * wt) / (3 * (1 + wt));
        path.curveTo(X(p0x + k * (px - p0x)), Y(p0y + k * (py - p0y)), X(p2x + k * (px - p2x)), Y(p2y + k * (py - p2y)), X(p2x), Y(p2y));
      };
      emitConic(cx, cy, x1, y1, x, y, w);
      [cx, cy] = [x, y];
    } else if (verb === CK.CUBIC_VERB) {
      const c = cmds.slice(i, i + 6);
      i += 6;
      path.curveTo(X(c[0]), Y(c[1]), X(c[2]), Y(c[3]), X(c[4]), Y(c[5]));
      [cx, cy] = [c[4], c[5]];
    } else if (verb === CK.CLOSE_VERB) {
      path.close();
      open = false;
    }
  }
  if (open) path.close();
  for (const c of path.commands) {
    for (const k of ['x', 'y', 'x1', 'y1', 'x2', 'y2']) {
      const v = c[k];
      if (v !== undefined && (!Number.isFinite(v) || v < -UPM || v > 2 * UPM)) {
        throw new Error(`coordinate ${k}=${v} out of range`);
      }
    }
  }
  return path;
}

// ---------------------------------------------------------------- build

async function main() {
  CK = await CanvasKitInit();
  const icons = collectIcons();
  const aliases = readAliases(icons);
  const notes = new Set();

  const manifestFile = join(LIB, 'icon/icons.manifest.json');
  const previous = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')).icons : {};
  const used = new Set(Object.values(previous).flatMap((i) => i.layers.map((l) => l.cp)));
  let next = PUA_START;
  const allocate = () => {
    while (used.has(next)) next++;
    if (next > PUA_END) throw new Error('out of Private Use Area codepoints');
    used.add(next);
    return next;
  };

  const glyphs = [
    new opentype.Glyph({ name: '.notdef', unicode: undefined, advanceWidth: UPM, path: new opentype.Path() }),
  ];
  const manifest = {};
  const names = [...icons.keys()].sort();

  for (const name of names) {
    const { file } = icons.get(name);
    let result;
    try {
      result = iconLayers(name, file, notes);
    } catch (e) {
      notes.add(`${name}: failed (${e.message}), skipped`);
      continue;
    }
    const prev = previous[name]?.layers ?? [];
    const layers = result.layers.map((l, i) => {
      const reuse = prev[i] && prev[i].part === l.part ? prev[i].cp : undefined;
      const cp = reuse ?? allocate();
      let glyphPath;
      try {
        glyphPath = toGlyphPath(l.geom, result.viewBox);
      } catch (e) {
        throw new Error(`${name} layer ${i}: ${e.message}`);
      }
      glyphs.push(
        new opentype.Glyph({
          name: `${name}${i ? `.layer${i}` : ''}`,
          unicode: cp,
          advanceWidth: UPM,
          path: glyphPath,
        }),
      );
      return { cp, part: l.part, ...(l.opacity !== 1 ? { opacity: l.opacity } : {}) };
    });
    const size = Math.max(result.viewBox[2], result.viewBox[3]);
    manifest[name] = { source: relative(SRC, file), ...(size !== 16 ? { size } : {}), layers };
  }

  // Codepoints are only reused for the same layer slot; drop stale ones.
  const seen = new Set();
  for (const icon of Object.values(manifest)) {
    for (const l of icon.layers) {
      if (seen.has(l.cp)) throw new Error(`duplicate codepoint U+${l.cp.toString(16)}`);
      seen.add(l.cp);
    }
  }

  const font = new opentype.Font({
    familyName: FAMILY,
    styleName: 'Regular',
    unitsPerEm: UPM,
    ascender: UPM,
    descender: 0,
    designer: 'CommonPoint Health CoreUI',
    manufacturer: 'CommonPoint Health CoreUI (generated by tools/build-icon-font.mjs)',
    // The icon set is an adaptation of GNOME's Adwaita icons (CC-BY-SA-3.0), so the font carries that
    // licence, not the project's LGPL (decision 0006).
    copyright:
      "CommonPoint Health CoreUI icon set, adapted from GNOME's Adwaita icons (the GNOME Project and the Adwaita icon " +
      'contributors), with clinical icons redrawn from Cerner Terra. See NOTICE.',
    license: 'Creative Commons Attribution-ShareAlike 3.0 Unported (CC-BY-SA-3.0). See NOTICE.',
    licenseURL: 'https://creativecommons.org/licenses/by-sa/3.0/',
    version: '1.0',
    glyphs,
  });
  const otf = new Uint8Array(font.toArrayBuffer());
  const woff2 = encodeWoff2(otf);
  const problems = compareTables(parseSfnt(otf), decodeWoff2Tables(woff2));
  if (problems.length) throw new Error(`icon font WOFF2 round trip: ${problems.join(', ')}`);

  mkdirSync(join(LIB, 'fonts'), { recursive: true });
  mkdirSync(join(LIB, 'icon'), { recursive: true });
  writeFileSync(join(LIB, 'fonts', FILE), woff2);
  writeFileSync(
    join(LIB, 'fonts/_icon-font.generated.scss'),
    `// SPDX-License-Identifier: LGPL-3.0-or-later\n// GENERATED by tools/build-icon-font.mjs. Do not edit.\n$icon-font: (family: '${FAMILY}', file: '${FILE}') !default;\n`,
  );

  const iconNames = Object.keys(manifest).sort();
  const aliasNames = Object.keys(aliases).filter((a) => manifest[aliases[a]]).sort();
  const sortedNames = [...iconNames, ...aliasNames].sort();
  const layersOf = (n) => manifest[n]?.layers ?? manifest[aliases[n]].layers;
  writeFileSync(
    manifestFile,
    JSON.stringify(
      {
        generatedBy: 'tools/build-icon-font.mjs',
        family: FAMILY,
        file: FILE,
        icons: manifest,
        aliases: Object.fromEntries(aliasNames.map((a) => [a, aliases[a]])),
      },
      null,
      1,
    ) + '\n',
  );

  // RTL / LTR variants, as gtkicontheme.c choose_icon(): name + "-rtl" / "-ltr";
  // the set (like the Adwaita theme) also spells them <base>-rtl-symbolic.
  const known = new Set(sortedNames);
  const variant = (n, d) =>
    [`${n}-${d}`, n.endsWith('-symbolic') ? `${n.slice(0, -'-symbolic'.length)}-${d}-symbolic` : null].find(
      (v) => v && known.has(v),
    );
  const rtl = sortedNames.flatMap((n) => (variant(n, 'rtl') ? [[n, variant(n, 'rtl')]] : []));
  const ltr = sortedNames.flatMap((n) => (variant(n, 'ltr') ? [[n, variant(n, 'ltr')]] : []));
  const sizes = iconNames.filter((n) => manifest[n].size).map((n) => [n, manifest[n].size]);

  // Compact glyph data: "e001" or "e001 e002:success e003:foreground@0.349".
  const enc = (l) =>
    l.cp.toString(16) + (l.part === 'foreground' && l.opacity === undefined ? '' : `:${l.part}`) + (l.opacity !== undefined ? `@${l.opacity}` : '');
  const ts = `// SPDX-License-Identifier: LGPL-3.0-or-later
// GENERATED by tools/build-icon-font.mjs. Do not edit.
// Icons: the CommonPoint Health CoreUI icon set (icons/). See NOTICE.

/**
 * Every icon in the font: the file name of the source SVG without \`.svg\`,
 * plus the upstream GTK / libadwaita names in icons/aliases.json.
 */
export type IconName =
${sortedNames.map((n) => `  | '${n}'`).join('\n')};

/**
 * Glyph layers per icon, space-separated: \`<codepoint hex>[:<part>][@<opacity>]\`.
 * The first layer is the base (foreground). Parse with \`iconLayers()\`.
 */
export const ICON_GLYPHS: Readonly<Record<IconName, string>> = {
${sortedNames.map((n) => `  '${n}': '${layersOf(n).map(enc).join(' ')}',`).join('\n')}
};

/** Upstream GTK / libadwaita names and the icon each one draws. */
export const ICON_ALIASES: Readonly<Partial<Record<IconName, IconName>>> = {
${aliasNames.map((a) => `  '${a}': '${aliases[a]}',`).join('\n')}
};

/** Icons drawn for a size other than 16 px (use them at that size). */
export const ICON_SIZES: Readonly<Partial<Record<IconName, number>>> = {
${sizes.map(([n, s]) => `  '${n}': ${s},`).join('\n')}
};

/** Icons with a right-to-left variant (\`<name>-rtl\` or \`<base>-rtl-symbolic\`). */
export const ICON_RTL: Readonly<Partial<Record<IconName, IconName>>> = {
${rtl.map(([a, b]) => `  '${a}': '${b}',`).join('\n')}
};

/** Icons with a left-to-right variant (\`<name>-ltr\` or \`<base>-ltr-symbolic\`). */
export const ICON_LTR: Readonly<Partial<Record<IconName, IconName>>> = {
${ltr.map(([a, b]) => `  '${a}': '${b}',`).join('\n')}
};

/** The font family of the icon font. */
export const ICON_FONT_FAMILY = '${FAMILY}';
`;
  writeFileSync(join(LIB, 'icon/icons.generated.ts'), ts);

  const layerCount = Object.values(manifest).reduce((n, i) => n + i.layers.length, 0);
  const multi = Object.values(manifest).filter((i) => i.layers.length > 1).length;
  console.log(`icons: ${iconNames.length} (${multi} with more than one layer), glyphs: ${layerCount}`);
  console.log(`aliases: ${aliasNames.length}, other sizes: ${sizes.map(([n, s]) => `${n} (${s})`).join(', ') || 'none'}`);
  console.log(`rtl variants: ${rtl.length}, ltr variants: ${ltr.length}`);
  console.log(`font: ${(otf.length / 1024).toFixed(0)} KiB OTF → ${(woff2.length / 1024).toFixed(0)} KiB WOFF2`);
  if (opFailures) console.log(`path ops that needed the fallback: ${opFailures}`);
  for (const n of [...notes].sort()) console.warn(`! ${n}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
