// SPDX-License-Identifier: LGPL-3.0-or-later
//
// axe on every story in every mode: zero violations (WCAG 2.2 AA).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadStories, MODES, openStory } from '../support/stories';

for (const story of loadStories()) {
  for (const mode of MODES) {
    test(`${story.id} [${mode.name}]`, async ({ page, browserName }) => {
      await openStory(page, story, mode);
      let axe = new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
      // Under forced colours the text and fills are the browser's system palette, which the user's
      // theme sets. Firefox's and WebKit's defaults are below AA (HighlightText on Highlight 2.9:1,
      // GrayText on Canvas 1.8:1); Chromium's pass, so Chromium still checks colours we draw
      // ourselves (forced-color-adjust: none).
      if (mode.forcedColors && browserName !== 'chromium') {
        axe = axe.disableRules(['color-contrast']);
      }
      const results = await axe.analyze();
      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} – ${n.any[0]?.message ?? n.failureSummary ?? ''}`),
      );
      expect(summary).toEqual([]);
    });
  }
}
