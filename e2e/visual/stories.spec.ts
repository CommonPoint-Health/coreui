// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Screenshot every story in every mode and diff against committed baselines.
// Update baselines with `npm run e2e:update -- --project visual`.
import { expect, test } from '@playwright/test';
import { loadStories, MODES, openStory } from '../support/stories';

for (const story of loadStories().filter((s) => !s.tags.includes('no-visual'))) {
  for (const mode of MODES) {
    test(`${story.id} [${mode.name}]`, async ({ page }) => {
      await openStory(page, story, mode);
      await expect(page).toHaveScreenshot(`${story.id}--${mode.name}.png`, { fullPage: true });
    });
  }
}
