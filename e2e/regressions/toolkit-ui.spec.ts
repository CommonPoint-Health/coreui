// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Behaviour regressions from the 2026-11 toolkit UI review, run in Chromium, WebKit and Firefox
// (projects `regressions`, `regressions-webkit`, `regressions-firefox`). Several of these
// showed only in WebKit.
// Trackpad scrolling cannot be produced here: the carousel tests cover mouse wheels, a
// stream of small pixel deltas, and settling, not real trackpad momentum.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { MODES, openStory, type Mode } from '../support/stories';

const light = MODES.find((m) => m.name === 'light')!;
const dyslexic = MODES.find((m) => m.name === 'opendyslexic')!;

async function open(page: Page, id: string, mode: Mode = light, motion = false): Promise<void> {
  await openStory(page, { id, title: '', name: '', tags: [] }, mode);
  // openStory turns motion off for screenshots; the drag tests need the transitions.
  if (motion) await page.emulateMedia({ reducedMotion: 'no-preference' });
}

async function centre(locator: Locator): Promise<{ x: number; y: number }> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A pointer drag in small steps, as CDK drag-drop needs; `during` runs before the release. */
async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  during?: () => Promise<void>,
): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 8, from.y, { steps: 2 });
  await page.mouse.move(to.x, to.y, { steps: 25 });
  await during?.();
  await page.mouse.up();
}

test.describe('popover', () => {
  test('a click on the trigger of an open popover closes it, and it stays closed', async ({ page }) => {
    await open(page, 'overlays-popover--interactive');
    // As in an app page: the trigger inside a focusable scrolling area. WebKit does not focus a
    // pressed button, so focus moves to that area instead.
    await page.locator('#storybook-root').evaluate((root) => {
      root.tabIndex = -1;
      root.style.cssText = 'block-size: 100vh; overflow: auto';
      const spacer = document.createElement('div');
      spacer.style.blockSize = '200vh';
      root.append(spacer);
    });
    const trigger = page.getByRole('button', { name: 'Details' });
    const popover = page.locator('.cpui-popover-pane .cpui-popover');
    await trigger.click();
    await expect(popover).toBeVisible();
    // WebKit does not focus a pressed button: focus went to the page, the popover closed on
    // focusout and the click reopened it.
    await trigger.click();
    await expect(popover).toHaveCount(0);
    await page.waitForTimeout(300);
    await expect(popover).toHaveCount(0);
  });

  test('Tab and Shift+Tab stay inside an open autohide popover', async ({ page }) => {
    await open(page, 'overlays-popover--interactive');
    await page.getByRole('button', { name: 'Details' }).click();
    const popover = page.locator('.cpui-popover-pane .cpui-popover');
    await expect(popover).toBeVisible();
    const focusInside = () => popover.evaluate((box) => box.contains(document.activeElement));
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await focusInside()).toBe(true);
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await focusInside()).toBe(true);
    }
    await expect(popover).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
  });
});

test('an entry is never wider than its container (UA default input width)', async ({ page }) => {
  await open(page, 'controls-entry--entries');
  const width = await page.locator('#e1').evaluate((input) => {
    const column = document.createElement('div');
    column.style.inlineSize = '176px';
    input.before(column);
    column.append(input);
    return input.getBoundingClientRect().width;
  });
  expect(width).toBeLessThanOrEqual(176);
});

test('the scale track animates only its colour, not the fill gradient', async ({ page }) => {
  await open(page, 'controls-scale--horizontal');
  const transitions = await page.evaluate(() => {
    const found: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules);
        if (!(rule instanceof CSSStyleRule) || !/slider-runnable-track|range-track/.test(rule.selectorText)) continue;
        const property = rule.style.transitionProperty;
        if (property) found.push(property);
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules);
      } catch {
        // cross-origin sheet
      }
    }
    return found;
  });
  expect(transitions.length).toBeGreaterThan(0);
  for (const property of transitions) {
    const names = property.split(',').map((p) => p.trim());
    expect(names).not.toContain('background');
    expect(names).not.toContain('all');
  }
});

test.describe('carousel', () => {
  const output = (page: Page) => page.locator('output');
  const viewport = (page: Page) => page.locator('.cpui-carousel > .viewport');
  const settled = (page: Page) =>
    viewport(page).evaluate((v) => {
      const page = v.clientWidth;
      const offset = Math.abs(v.scrollLeft) % page;
      return Math.min(offset, page - offset) < 1;
    });

  test('one mouse-wheel notch turns exactly one page and settles on it', async ({ page }) => {
    await open(page, 'containers-carousel--dots');
    const { x, y } = await centre(viewport(page));
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 120);
    await expect(output(page)).toContainText('2');
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 120);
    await expect(output(page)).toContainText('3');
    await page.waitForTimeout(300);
    await page.mouse.wheel(0, 120); // at the end: stays
    await page.waitForTimeout(300);
    await expect(output(page)).toContainText('3');
    expect(await settled(page)).toBe(true);
  });

  test('a stream of small pixel deltas is not taken for wheel page turns', async ({ page, browserName }) => {
    // Chromium marks Playwright's wheel events as wheel notches (wheelDeltaY -120 for a 4px
    // delta), so they are rightly wheel turns there; WebKit and Firefox report precise deltas.
    test.skip(browserName === 'chromium', 'Chromium cannot synthesise precise (touchpad) wheel deltas');
    await open(page, 'containers-carousel--dots');
    const { x, y } = await centre(viewport(page));
    await page.mouse.move(x, y);
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 4);
    await page.waitForTimeout(600);
    await expect(output(page)).toContainText('1');
    expect(await settled(page)).toBe(true);
  });

  test('a long touchpad swipe stops on the next page (decision 0048)', async ({ page, browserName }) => {
    test.skip(browserName === 'chromium', 'Chromium cannot synthesise precise (touchpad) wheel deltas');
    await open(page, 'containers-carousel--dots');
    const { x, y } = await centre(viewport(page));
    await page.mouse.move(x, y);
    // A small first step (a touchpad), then far more than two pages' worth.
    await page.mouse.wheel(4, 0);
    for (let i = 0; i < 40; i++) await page.mouse.wheel(60, 0);
    await page.waitForTimeout(600);
    await expect(output(page)).toContainText('2');
    expect(await settled(page)).toBe(true);
  });

  test('every page stops a swipe: one page per swipe, however fast (decision 0048)', async ({ page }) => {
    await open(page, 'containers-carousel--lines');
    const stops = await page
      .locator('.cpui-carousel > .viewport > *')
      .evaluateAll((pages) => pages.map((p) => getComputedStyle(p).scrollSnapStop));
    expect(stops.length).toBeGreaterThan(1);
    for (const stop of stops) expect(stop).toBe('always');
  });

  test('a scroll stopped between pages settles on the nearest page', async ({ page }) => {
    await open(page, 'containers-carousel--dots');
    await viewport(page).evaluate((v) => {
      v.style.scrollSnapType = 'none';
      v.scrollLeft = v.clientWidth * 1.3;
      v.style.removeProperty('scroll-snap-type');
    });
    await expect.poll(() => settled(page), { timeout: 3000 }).toBe(true);
    await expect(output(page)).toContainText('2');
  });
});

test.describe('column view', () => {
  const headers = (page: Page) =>
    page.locator('table.cpui-column-view > thead > tr:first-child > th:not(.cdk-drag-preview, .cdk-drag-placeholder)');

  test('columns reorder by dragging; neighbours slide, the dragged header follows the pointer', async ({ page }) => {
    await open(page, 'lists-column-view--reorder-and-resize-columns', light, true);
    const before = await headers(page).allTextContents();
    const from = await centre(headers(page).first());
    const last = (await headers(page).last().boundingBox())!;
    const to = { x: last.x + last.width * 0.75, y: from.y };
    let mid: { neighbourTransition: string; previewTransition: string; lag: number } | null = null;
    await drag(page, from, to, async () => {
      mid = await page.evaluate((pointerX) => {
        const row = document.querySelector('table.cpui-column-view > thead > tr:first-child')!;
        const preview = row.querySelector<HTMLElement>('.cdk-drag-preview')!;
        const neighbour = row.querySelector<HTMLElement>('th:not(.cdk-drag-preview, .cdk-drag-placeholder)')!;
        const box = preview.getBoundingClientRect();
        return {
          neighbourTransition: getComputedStyle(neighbour).transitionProperty,
          previewTransition: getComputedStyle(preview).transitionProperty,
          lag: Math.abs(box.left + box.width / 2 - pointerX),
        };
      }, to.x);
    });
    expect(mid!.neighbourTransition).toContain('transform');
    expect(mid!.previewTransition).not.toContain('transform');
    expect(mid!.lag).toBeLessThan(2);
    await expect.poll(() => headers(page).allTextContents()).not.toEqual(before);
    const after = await headers(page).allTextContents();
    expect(after.at(-1)).toBe(before[0]);
    expect([...after].sort()).toEqual([...before].sort());
  });

  test('rows reorder by dragging', async ({ page }) => {
    await open(page, 'lists-column-view--reorder-rows', light, true);
    const rows = page.locator('table.cpui-column-view > tbody > tr:not(.cdk-drag-preview, .cdk-drag-placeholder)');
    const first = await rows.first().locator('td').first().textContent();
    const from = await centre(rows.first());
    const third = (await rows.nth(2).boundingBox())!;
    await drag(page, { x: from.x - 60, y: from.y }, { x: from.x - 60, y: third.y + third.height * 0.75 });
    await expect(rows.nth(2).locator('td').first()).toHaveText(first!);
  });
});

test('a dragged tab follows the pointer without lag and stays in the tab bar', async ({ page }) => {
  await open(page, 'navigation-tab-view--tabs', light, true);
  const tab = page.locator('.tabbox > .tab:not(.pinned)').first();
  const from = await centre(tab);
  const to = { x: from.x + 120, y: from.y + 150 };
  let mid: { lag: number; dy: number; transition: string; inside: boolean } | null = null;
  const start = (await tab.boundingBox())!;
  await drag(page, from, to, async () => {
    mid = await page.evaluate(
      ({ dx, startX, startY }) => {
        const bar = document.querySelector('.tabbox')!.getBoundingClientRect();
        const preview = document.querySelector<HTMLElement>('.tabbox > .tab.cdk-drag-preview')!;
        const box = preview.getBoundingClientRect();
        return {
          lag: Math.abs(box.x - startX - dx),
          dy: box.y - startY,
          transition: getComputedStyle(preview).transitionProperty,
          inside: box.left >= bar.left - 1 && box.right <= bar.right + 1,
        };
      },
      { dx: to.x - from.x, startX: start.x, startY: start.y },
    );
  });
  expect(mid!.transition).not.toContain('transform');
  expect(mid!.lag).toBeLessThan(2);
  expect(Math.abs(mid!.dy)).toBeLessThan(1);
  expect(mid!.inside).toBe(true);
});

test('the alert dialog box is no wider than its content (no trailing space)', async ({ page }) => {
  await open(page, 'overlays-alert-dialog--default');
  const sheet = page.locator('.cpui-dialog-sheet.alert');
  await expect(sheet).toBeVisible();
  const { sheetWidth, contentWidth, max } = await sheet.evaluate((el) => ({
    sheetWidth: el.getBoundingClientRect().width,
    contentWidth: el.querySelector('.cpui-alert-dialog')!.getBoundingClientRect().width,
    max: 23.25 * parseFloat(getComputedStyle(document.documentElement).fontSize),
  }));
  expect(sheetWidth).toBeLessThanOrEqual(max + 0.5);
  expect(Math.abs(sheetWidth - contentWidth)).toBeLessThan(1);
});

test('spin row buttons are circular, the last one too', async ({ page }) => {
  await open(page, 'lists-boxed-list--value-rows');
  const radii = await page
    .locator('.cpui-spin-row .suffixes > .cpui-spin-button > .cpui-spin-button-button')
    .evaluateAll((buttons) => buttons.map((b) => getComputedStyle(b).borderRadius));
  expect(radii.length).toBeGreaterThan(1);
  for (const radius of radii) expect(radius).toBe('50%');
});

test.describe('OpenDyslexic', () => {
  test('homogeneous toggles are as wide as the widest and no label is cut', async ({ page }) => {
    await open(page, 'controls-toggle-group--content', dyslexic);
    const groups = await page.locator('.cpui-toggle-group.homogeneous').evaluateAll((all) =>
      all.map((g) =>
        Array.from(g.querySelectorAll<HTMLElement>(':scope > .cpui-toggle')).map((t) => ({
          width: Math.round(t.getBoundingClientRect().width),
          clipped: t.scrollWidth > t.clientWidth + 1,
        })),
      ),
    );
    expect(groups.length).toBeGreaterThan(0);
    for (const toggles of groups) {
      expect(new Set(toggles.map((t) => t.width)).size).toBe(1);
      for (const t of toggles) expect(t.clipped).toBe(false);
    }
  });

  test('a normal line is close to Adwaita Sans (line-metric overrides, decision 0047)', async ({ page }) => {
    await open(page, 'controls-toggle-group--content', dyslexic);
    const ratio = await page.evaluate(async () => {
      await document.fonts.load('100px OpenDyslexic');
      const probe = document.createElement('span');
      probe.textContent = 'System Hxg';
      probe.style.cssText = 'font: 100px OpenDyslexic; line-height: normal; display: inline-block; white-space: nowrap';
      document.body.append(probe);
      const height = probe.getBoundingClientRect().height;
      probe.remove();
      return height / 100;
    });
    expect(ratio).toBeGreaterThan(1.2);
    expect(ratio).toBeLessThan(1.4); // 1.82 without the overrides
  });
});

test('a view stack page keeps its width while hidden, so switching back does not flash narrow text', async ({ page }) => {
  await open(page, 'dialogs-preferences-dialog--pages');
  const tabs = page.locator('.cpui-preferences-dialog [role=tab]:visible');
  await expect(tabs.first()).toBeVisible();
  // Show another page, then look at the first (now hidden) page's clamp.
  await tabs.nth(1).click();
  const sizes = await page.locator('.cpui-preferences-dialog .cpui-view-stack > .cpui-view-stack-page').evaluateAll((pages) =>
    pages.map((p) => ({
      hidden: (p as HTMLElement).hidden,
      clamps: Array.from(p.querySelectorAll<HTMLElement>('.cpui-clamp')).map((c) => c.style.getPropertyValue('--cpui-clamp-size')),
    })),
  );
  const hidden = sizes.filter((p) => p.hidden).flatMap((p) => p.clamps);
  expect(hidden.length).toBeGreaterThan(0);
  // Unset (never measured) or the last real width; never 0 from a page under display: none.
  for (const size of hidden) expect(size).not.toBe('0px');
});
