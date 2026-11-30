// SPDX-License-Identifier: LGPL-3.0-or-later
//
// entry-sizes.mjs — what each secondary entry point costs an app (Phase 2a C3).
//
//   npm run build && npm run sizes [-- --json] [-- --dist <built library folder>]
//
// Each entry is bundled the way an app's production build would take it whole
// (`export * from 'commonpoint-health-coreui/<entry>'`): minified, tree-shaken, with the
// library's other entry points it imports included, and Angular, the CDK,
// date-fns and rxjs left out (an app pays for those once). Sizes are minified
// and gzip. "Largest style" is the biggest compiled component stylesheet in
// the entry itself; the demo's `anyComponentStyle` budget warns at 16 kB and
// fails at 64 kB.
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { build } from 'esbuild';

const distArg = process.argv.indexOf('--dist');
const dist = distArg > 0 ? process.argv[distArg + 1] : 'dist/commonpoint-health-coreui';
if (!existsSync(`${dist}/package.json`)) {
  console.error(`${dist} not found: run \`npm run build\` first.`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(`${dist}/package.json`, 'utf8'));
const entries = Object.keys(pkg.exports)
  .filter((key) => key !== './package.json' && !key.endsWith('/testing'))
  .map((key) => (key === '.' ? '' : key.slice(2)));

const EXTERNAL = ['@angular/*', 'rxjs', 'rxjs/*', 'date-fns', 'date-fns/*', '@date-fns/*', 'tslib'];

/**
 * Resolves `commonpoint-health-coreui[/entry]` to the built FESM file, and drops the dev-only class
 * metadata (a second copy of every template and stylesheet) as an app's production build does:
 * the Angular linker wraps it in `ngDevMode`, which production sets to false.
 */
const resolveLibrary = {
  name: 'commonpoint-health-coreui',
  setup(b) {
    b.onResolve({ filter: /^commonpoint-health-coreui(\/.*)?$/ }, (args) => {
      const entry = args.path.slice('commonpoint-health-coreui'.length + 1);
      const file = `${dist}/fesm2022/commonpoint-health-coreui${entry ? `-${entry.replaceAll('/', '-')}` : ''}.mjs`;
      return { path: path.resolve(file) };
    });
    b.onLoad({ filter: /\.mjs$/ }, (args) => ({
      contents: readFileSync(args.path, 'utf8').replaceAll('i0.ɵɵngDeclareClassMetadata(', 'false && i0.ɵɵngDeclareClassMetadata('),
      loader: 'js',
    }));
  },
};

/** The largest compiled component stylesheet in one FESM file (bytes). */
function largestStyle(entry) {
  const file = `${dist}/fesm2022/commonpoint-health-coreui${entry ? `-${entry.replaceAll('/', '-')}` : ''}.mjs`;
  let largest = 0;
  // A component with several stylesheets lists one string per sheet; each is its own budget item.
  const STRING = /"(?:[^"\\]|\\.)*"/g;
  for (const [, list] of readFileSync(file, 'utf8').matchAll(/styles: \[((?:"(?:[^"\\]|\\.)*"\s*,?\s*)+)\]/g)) {
    for (const [literal] of list.matchAll(STRING)) {
      largest = Math.max(largest, Buffer.byteLength(JSON.parse(literal)));
    }
  }
  return largest;
}

const rows = [];
for (const entry of entries) {
  const result = await build({
    stdin: { contents: `export * from 'commonpoint-health-coreui${entry ? `/${entry}` : ''}';`, resolveDir: process.cwd() },
    bundle: true,
    minify: true,
    treeShaking: true,
    format: 'esm',
    platform: 'browser',
    write: false,
    logLevel: 'silent',
    external: EXTERNAL,
    plugins: [resolveLibrary],
  });
  const code = result.outputFiles[0].contents;
  rows.push({
    entry: entry || '(root)',
    min: code.byteLength,
    gzip: gzipSync(code, { level: 9 }).byteLength,
    largestStyle: largestStyle(entry),
  });
}
rows.sort((a, b) => b.gzip - a.gzip);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const kb = (n) => (n / 1024).toFixed(1).padStart(7);
  console.log('entry                     min kB  gzip kB  largest style kB');
  for (const r of rows) {
    const flag = r.largestStyle > 64 * 1024 ? '  over 64 kB' : r.largestStyle > 16 * 1024 ? '  over 16 kB' : '';
    console.log(`${r.entry.padEnd(24)} ${kb(r.min)}  ${kb(r.gzip)}  ${kb(r.largestStyle)}${flag}`);
  }
}
