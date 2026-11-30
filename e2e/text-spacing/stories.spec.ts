// SPDX-License-Identifier: LGPL-3.0-or-later
//
// WCAG 1.4.12 text spacing: apply the overrides in both fonts and fail on
// clipped or overlapping text.
import { expect, test } from '@playwright/test';
import { loadStories, MODES, openStory } from '../support/stories';

const OVERRIDES = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-block-end: 2em !important; }
`;

const fonts = MODES.filter((m) => m.name === 'light' || m.name === 'opendyslexic');

for (const story of loadStories()) {
  for (const mode of fonts) {
    test(`${story.id} [${mode.name}]`, async ({ page }) => {
      await openStory(page, story, mode);
      await page.addStyleTag({ content: OVERRIDES });
      await page.evaluate(() => document.fonts.ready);
      // Let components that respond to their size (avatar initials re-fit by a
      // ResizeObserver, then re-render) settle after the overrides: a few frames.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let frames = 4;
            const tick = () => (--frames ? requestAnimationFrame(tick) : setTimeout(resolve, 0));
            requestAnimationFrame(tick);
          }),
      );
      // And let transitions finish (a play function may have just closed a sheet).
      // Finite, time-based ones only: spinners run for ever, and scroll-driven ones (the column
      // view's header undershoot) follow the scroll position, never finishing on their own.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.timeline instanceof DocumentTimeline)
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => undefined)),
        ),
      );
      const problems = await page.evaluate(() => {
        const out: string[] = [];
        const root = document.querySelector('#storybook-root');
        if (!root) return ['no #storybook-root'];
        const describe = (el: Element) =>
          `${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ').join('.') : ''}`;
        // Clipped: an element that hides overflow but whose content is larger.
        for (const el of root.querySelectorAll<HTMLElement>('*')) {
          const cs = getComputedStyle(el);
          // Hidden content (a collapsed expander row) shows no text to clip.
          if (!el.textContent?.trim() || cs.display === 'none' || cs.visibility === 'hidden') continue;
          // Screen-reader-only text (.visually-hidden) is clipped on purpose.
          if (el.closest('.visually-hidden')) continue;
          const hides = (v: string) => v === 'hidden' || v === 'clip';
          // Adwaita truncation with an ellipsis is allowed where the full text is exposed (title attribute or aria-label).
          const ellipsis = cs.textOverflow === 'ellipsis' && (el.title || el.getAttribute('aria-label'));
          if (ellipsis) continue;
          // So is Adwaita's fade (CpuiFadingLabel), which sets the full text as its title while cut.
          if (el.matches('.cpui-fading-label[title]')) continue;
          // An uncut fading label is not clipped if its text fits the line. Firefox counts the
          // label's untranslated box (it is placed by `inset` + `translate`) in scrollWidth.
          if (el.matches('.cpui-fading-label') && el.firstElementChild instanceof HTMLElement) {
            if (el.firstElementChild.offsetWidth <= el.clientWidth + 1) continue;
          }
          // A carousel hides its other pages, not their text; each page is still checked itself.
          if (el.matches('.cpui-carousel > .viewport')) continue;
          // Tab overview thumbnails are scaled, decorative copies of pages taken before the overrides (decision 0037).
          if (el.closest('.cpui-tab-snapshot')) continue;
          if (hides(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) out.push(`clipped-x ${describe(el)}`);
          if (hides(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) out.push(`clipped-y ${describe(el)}`);
        }
        // Overlapping: text-bearing leaf elements whose boxes intersect.
        // Icon glyph layers are stacked on purpose and are not text; screen-reader-only
        // text (.visually-hidden, a 1px clipped box) is not shown.
        const leaves = [...root.querySelectorAll<HTMLElement>('*')].filter(
          (el) =>
            el.children.length === 0 &&
            el.textContent?.trim() &&
            !el.closest('.cpui-icon') &&
            !el.closest('.visually-hidden') &&
            !el.closest('.cpui-tab-snapshot') &&
            // Not drawn: visibility hidden, or inside a skipped subtree such as
            // hidden="until-found" (content-visibility: hidden), which is still laid out.
            el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: false }),
        );
        // Per line fragment: an inline element that wraps has a bounding box as
        // wide as its paragraph, which would "overlap" its neighbours. Inline
        // fragments are measured at the line height: a font's content area
        // (OpenDyslexic's is tall) may exceed it without any glyph overlapping.
        // Text scrolled out of a scroll container (e.g. under a toolbar view's bars) is not shown
        // there: each fragment is cut to the boxes of the ancestors that clip it.
        const clipTo = (el: HTMLElement, r: DOMRect): DOMRect | null => {
          let { left, top, right, bottom } = r;
          for (let a = el.parentElement; a && a !== root.parentElement; a = a.parentElement) {
            const acs = getComputedStyle(a);
            if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
            const c = a.getBoundingClientRect();
            left = Math.max(left, c.left);
            top = Math.max(top, c.top);
            right = Math.min(right, c.right);
            bottom = Math.min(bottom, c.bottom);
          }
          return right > left && bottom > top ? new DOMRect(left, top, right - left, bottom - top) : null;
        };
        const rects = leaves.map((el) => {
          const cs = getComputedStyle(el);
          const lh = parseFloat(cs.lineHeight);
          return [...el.getClientRects()]
            .map((r) => {
              if (cs.display !== 'inline' || !(lh < r.height)) return r;
              const mid = (r.top + r.bottom) / 2;
              return new DOMRect(r.left, mid - lh / 2, r.width, lh);
            })
            .map((r) => clipTo(el, r))
            .filter((r): r is DOMRect => r !== null);
        });
        const hit = (a: DOMRect, b: DOMRect) =>
          a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const overlap = rects[i]!.some((a) => rects[j]!.some((b) => hit(a, b)));
            const nested = leaves[i]!.contains(leaves[j]!) || leaves[j]!.contains(leaves[i]!);
            if (overlap && !nested) out.push(`overlap ${describe(leaves[i]!)} / ${describe(leaves[j]!)}`);
          }
        }
        return out;
      });
      expect(problems).toEqual([]);
    });
  }
}
