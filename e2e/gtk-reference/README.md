# GTK reference pages

`screens/` holds screenshots of GTK's widget factory and libadwaita's demo,
captured by `containers/gtk-reference/` from the exact upstream trees we port.

`compare.spec.ts` builds side-by-side pages (our story next to the GTK
screenshot) into `e2e/test-results/gtk-reference/`. They are reviewed by eye,
not pixel-diffed: the fonts and rasterisers differ.

Pairings live in `pairs.ts`: story id → screenshot file(s).
