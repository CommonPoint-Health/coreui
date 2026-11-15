#!/usr/bin/env node
// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Builds the GTK reference image and screenshots, with Podman only.
//
//   node containers/gtk-reference/capture.mjs build     # image + GTK/libadwaita build (once)
//   node containers/gtk-reference/capture.mjs capture [app]  # screenshots → e2e/gtk-reference/screens/
//
// AC_REFERENCE_DIR names the folder with the upstream trees (gtk-main/,
// libadwaita-main/, adwaita-fonts-main/); they are mounted read-only.
//
// Each app × mode runs in its own container on GTK's Broadway backend; a
// Playwright Chromium on the host opens the Broadway page and takes the
// screenshot. Screens are named <app>-<mode>.png.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { referenceDir } from '../../tools/reference-dir.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const ref = referenceDir('gtk-reference');
const IMAGE = 'localhost/adw-gtk-reference';
const VOLUME = 'adw-gtk-reference-build';
const PORT = 8085;
const OUT = join(root, 'e2e/gtk-reference/screens');

const APPS = ['widget-factory', 'adwaita-demo'];

// Per-widget scenes: after the app's first screen, hover a point (for a
// tooltip), or optionally scroll the wheel (a scene may only scroll)
// at (x, y) by dy, click (x, y) in the Broadway page (the app is drawn on a
// canvas, so there is no DOM to query) and capture <app>-<scene>-<mode>.png.
// Scenes run in order in the same app, so a scroll stays for later scenes. Coordinates are for the pinned
// reference build at 1400 × 1000; re-check them when the upstream trees change.
const SCENES = {
  'widget-factory': [
    // Page 1: the "Andrea" GtkDropDown's popup.
    { scene: 'dropdown', click: [528, 274] },
    // The gear menu (top right); Escape first closes the dropdown's popup.
    { scene: 'gear-menu', key: 'Escape', click: [1253, 48] },
    // Page 1: the colour button (under the font button) opens GtkColorDialog.
    { scene: 'color-dialog', key: 'Escape', click: [528, 406] },
  ],
  'adwaita-demo': [
    // Hover the main menu button until its tooltip ("Main Menu") shows.
    { scene: 'tooltip', hover: [252, 48] },
    { scene: 'buttons', click: [99, 578] },
    // The first split button's dropdown menu.
    { scene: 'buttons-menu', click: [562, 517] },
    { scene: 'toggles', key: 'Escape', click: [124, 534] },
    { scene: 'banner', click: [97, 664] },
    { scene: 'lists', click: [112, 490] },
    // The same page scrolled down in steps of eight wheel events (~77px each):
    // entry and password rows, then spin, switch, combo and expander rows. The
    // page scrolls no further from there, so the button rows have no scene.
    { scene: 'lists-rows-1', wheel: [650, 600, 100, 8] },
    { scene: 'lists-rows-2', wheel: [650, 600, 100, 8] },
    // The sidebar scrolled to the bottom (wheel at the sidebar), then the later pages.
    { scene: 'spinner', wheel: [150, 600, 1000], click: [99, 676] },
    { scene: 'avatar', click: [95, 720] },
    // The main menu (primary menu button in the sidebar header).
    { scene: 'main-menu', click: [252, 48] },
    // M4a: close the menu, scroll the sidebar back to the top, open "Bottom Sheet" (its bottom bar shows).
    // Coordinates from the first screen; not captured yet (pending a container run after M4 merges).
    { scene: 'bottom-sheet', key: 'Escape', wheel: [150, 400, -100, 20], click: [120, 360] },
    // M4 navigation: Escape closes the main menu, the sidebar scrolls back to the top
    // (Navigation section), then its pages. Not captured yet: check the coordinates
    // against adwaita-demo-{mode}.png on the first run.
    { scene: 'navigation-view', key: 'Escape', wheel: [150, 400, -1000], click: [128, 184] },
    { scene: 'split-views', click: [111, 228] },
    { scene: 'view-switcher', click: [122, 272] },
    { scene: 'tab-view', click: [104, 316] },
  ],
};
const MODES = ['light', 'dark', 'hc', 'hc-dark', 'accent-teal'];

const mounts = [
  '-v', `${join(ref, 'gtk-main')}:/src/gtk:ro`,
  '-v', `${join(ref, 'libadwaita-main')}:/src/libadwaita:ro`,
  '-v', `${join(ref, 'adwaita-fonts-main')}:/src/fonts:ro`,
  // The Adwaita Clinical icon set (decision 0006), installed as GTK's icon theme by run.sh.
  '-v', `${join(root, 'icons')}:/src/icons:ro`,
];

const podman = (args, opts = {}) => {
  const r = spawnSync('podman', args, { stdio: 'inherit', ...opts });
  if (r.status !== 0) throw new Error(`podman ${args.join(' ')} failed (${r.status})`);
};

async function waitForBroadway(page) {
  for (let i = 0; i < 60; i++) {
    try {
      await page.goto(`http://127.0.0.1:${PORT}/`, { timeout: 2000 });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error('Broadway did not come up');
}

async function capture(only) {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const app of APPS.filter((a) => !only || a === only)) {
      for (const mode of MODES) {
        const name = `adw-gtk-ref-${app}-${mode}`;
        spawnSync('podman', ['rm', '-f', name], { stdio: 'ignore' });
        // --privileged: Fedora's gdk-pixbuf loads images through glycin, which
        // sandboxes its loaders with bwrap; bwrap cannot create namespaces in
        // an unprivileged container and the app aborts on its first image.
        // The container is local, short-lived and only publishes 127.0.0.1.
        podman(['run', '-d', '--rm', '--privileged', '--name', name, '-p', `127.0.0.1:${PORT}:${PORT}`,
          '-v', `${VOLUME}:/build:ro`, ...mounts.slice(4), IMAGE, 'run.sh', app, mode]);
        const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
        try {
          await waitForBroadway(page);
          await page.waitForTimeout(4000); // first frame, fonts, icons
          await page.screenshot({ path: join(OUT, `${app}-${mode}.png`) });
          console.log(`✓ ${app}-${mode}.png`);
          for (const { scene, click, wheel, hover, key } of SCENES[app] ?? []) {
            if (key) {
              // E.g. Escape to close the previous scene's popover.
              await page.keyboard.press(key);
              await page.waitForTimeout(500);
            }
            if (wheel) {
              // [x, y, dy, times]: Broadway scrolls one fixed step per wheel event, whatever dy is.
              await page.mouse.move(wheel[0], wheel[1]);
              for (let i = 0; i < (wheel[3] ?? 1); i++) {
                await page.mouse.wheel(0, wheel[2]);
                await page.waitForTimeout(150);
              }
              await page.waitForTimeout(1500);
            }
            if (hover) {
              // Approach from nearby so GTK sees the pointer enter, then wait past HOVER_TIMEOUT.
              await page.mouse.move(hover[0] - 12, hover[1] - 8);
              await page.waitForTimeout(300);
              await page.mouse.move(hover[0], hover[1]);
              await page.waitForTimeout(3000);
            } else if (click) {
              await page.mouse.click(click[0], click[1]);
              await page.waitForTimeout(2000); // page switch (animations are off), icons
            }
            await page.screenshot({ path: join(OUT, `${app}-${scene}-${mode}.png`) });
            console.log(`✓ ${app}-${scene}-${mode}.png`);
          }
        } finally {
          await page.close();
          spawnSync('podman', ['rm', '-f', name], { stdio: 'ignore' });
        }
      }
    }
  } finally {
    await browser.close();
  }
}

const cmd = process.argv[2];
if (cmd === 'build') {
  podman(['build', '-t', IMAGE, '-f', join(here, 'Containerfile'), here]);
  spawnSync('podman', ['volume', 'create', VOLUME], { stdio: 'ignore' });
  podman(['run', '--rm', '-v', `${VOLUME}:/build`, ...mounts, IMAGE, 'build.sh']);
  const digest = execFileSync('podman', ['image', 'inspect', '--format', '{{.Digest}}', IMAGE]).toString().trim();
  console.log(`image ${IMAGE} ${digest}`);
} else if (cmd === 'capture') {
  await capture(process.argv[3]); // optional: one app only
} else {
  console.error('usage: capture.mjs build | capture [widget-factory|adwaita-demo]');
  process.exit(2);
}
