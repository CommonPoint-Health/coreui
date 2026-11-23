// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Story list and display modes shared by the visual, a11y and text-spacing
// suites. Stories come from the Storybook build's index.json; stories tagged
// `no-visual` are skipped by the visual suite only.
import { readFileSync, existsSync } from 'node:fs';
import type { Page } from '@playwright/test';

export interface StoryEntry {
  id: string;
  title: string;
  name: string;
  tags: string[];
}

export function loadStories(): StoryEntry[] {
  const file = 'dist/storybook/index.json';
  if (!existsSync(file)) {
    throw new Error('dist/storybook/index.json not found: run `npm run build-storybook` first.');
  }
  const index = JSON.parse(readFileSync(file, 'utf8')) as {
    entries: Record<string, StoryEntry & { type: string }>;
  };
  return Object.values(index.entries).filter((e) => e.type === 'story');
}

export interface Mode {
  name: string;
  globals: Record<string, string>;
  forcedColors?: boolean;
}

// CLAUDE.md §10: light, dark, high contrast, compact, RTL, OpenDyslexic, forced-colors.
export const MODES: Mode[] = [
  { name: 'light', globals: { colorScheme: 'light' } },
  { name: 'dark', globals: { colorScheme: 'dark' } },
  { name: 'hc', globals: { colorScheme: 'light', contrast: 'more' } },
  { name: 'hc-dark', globals: { colorScheme: 'dark', contrast: 'more' } },
  { name: 'compact', globals: { colorScheme: 'light', density: 'compact' } },
  { name: 'rtl', globals: { colorScheme: 'light', direction: 'rtl', locale: 'ar' } },
  { name: 'opendyslexic', globals: { colorScheme: 'light', font: 'opendyslexic' } },
  { name: 'forced-colors', globals: { colorScheme: 'light' }, forcedColors: true },
];

export async function openStory(page: Page, story: StoryEntry, mode: Mode): Promise<void> {
  await page.emulateMedia({ forcedColors: mode.forcedColors ? 'active' : 'none', reducedMotion: 'reduce' });
  // a11y.manual stops Storybook's own axe run in the preview, which would
  // collide with the e2e axe run ("Axe is already running").
  const globals = [...Object.entries(mode.globals).map(([k, v]) => `${k}:${v}`), 'a11y.manual:!true'].join(';');
  await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=${encodeURIComponent(globals)}`);
  await page.locator('#storybook-root').waitFor();
  // Wait for the story's play function too: a screen taken mid-play (the grid view scrolling back
  // to the top) differs from run to run.
  await page.waitForFunction(() => {
    const renders = (window as unknown as { __STORYBOOK_PREVIEW__?: { storyRenders?: { phase?: string }[] } })
      .__STORYBOOK_PREVIEW__?.storyRenders;
    const busy = ['preparing', 'loading', 'rendering', 'playing', 'played', 'completing'];
    return !!renders?.length && renders.every((r) => !busy.includes(r.phase ?? 'preparing'));
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !(window as unknown as { axe?: { _running?: boolean } }).axe?._running);
}
