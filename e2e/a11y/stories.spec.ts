// SPDX-License-Identifier: LGPL-3.0-or-later
//
// axe on every story in every mode: zero violations (WCAG 2.2 AA).
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { loadStories, MODES, openStory } from '../support/stories';

for (const story of loadStories()) {
  for (const mode of MODES) {
    test(`${story.id} [${mode.name}]`, async ({ page }) => {
      await openStory(page, story, mode);
      const results = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const summary = results.violations.flatMap((v) =>
        v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} – ${n.any[0]?.message ?? n.failureSummary ?? ''}`),
      );
      expect(summary).toEqual([]);
    });
  }
}
