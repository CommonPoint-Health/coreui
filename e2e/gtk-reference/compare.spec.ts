// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Side-by-side review pages: our story (light/dark) next to the GTK capture.
// Writes PNGs and attaches them to the HTML report; nothing is asserted.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from '@playwright/test';
import { loadStories, MODES, openStory } from '../support/stories';
import { PAIRS } from './pairs';

const stories = loadStories();

for (const [storyId, screens] of Object.entries(PAIRS)) {
  const story = stories.find((s) => s.id === storyId);
  test(`${storyId}`, async ({ page }, info) => {
    test.skip(!story, `story ${storyId} not in the build`);
    for (const mode of MODES.filter((m) => m.name === 'light' || m.name === 'dark')) {
      await openStory(page, story!, mode);
      const ours = await page.screenshot({ fullPage: true });
      const theirs = screens
        .map((s) => join('e2e/gtk-reference/screens', s.replace('{mode}', mode.name)))
        .filter((f) => existsSync(f))
        .map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`);
      await page.setContent(
        `<body style="display:flex;gap:16px;font:14px sans-serif;margin:8px">
           <figure><figcaption>Adwaita Clinical (${mode.name})</figcaption>
             <img src="data:image/png;base64,${ours.toString('base64')}"></figure>
           <figure><figcaption>GTK reference</figcaption>${theirs.join('') || 'missing'}</figure>
         </body>`,
      );
      await info.attach(`${storyId}-${mode.name}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    }
  });
}
