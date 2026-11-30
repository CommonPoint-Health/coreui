// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkscrolledwindow.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directive, input } from '@angular/core';

/** An edge that shows a shade while content is scrolled past it. */
export type UndershootEdge = 'top' | 'bottom' | 'start' | 'end';

const EDGES: readonly UndershootEdge[] = ['top', 'bottom', 'start', 'end'];

function parseEdges(value: string | readonly UndershootEdge[] | null | undefined): readonly UndershootEdge[] {
  const words = typeof value === 'string' ? value.split(/\s+/) : (value ?? []);
  return EDGES.filter((edge) => words.includes(edge));
}

/**
 * A scroll container (GtkScrolledWindow) with libadwaita's undershoot shades:
 * a soft shadow at each chosen edge while content is scrolled past it, as
 * libadwaita draws under flat header bars and in boxed lists of popovers.
 * `start` / `end` follow the text direction.
 *
 * ```html
 * <div cpuiScrolledWindow undershoot="top bottom" style="max-block-size: 20em">…</div>
 * ```
 *
 * The shade is drawn by the container's own background (CSS only, no scroll
 * listeners), so the content must not paint an opaque background over it.
 * The fill defaults to the view colour; set `--cpui-undershoot-bg` on a
 * different surface (`var(--window-bg-color)`, `var(--popover-bg-color)`).
 * The `.cpui-scrolled-window.undershoot-*` classes work without the directive.
 *
 * When nothing inside can take focus (a read-only table, plain text), give the
 * container `tabindex="0"`, `role="region"` and a label, so keyboard users can
 * scroll it (WCAG 2.1.1; axe `scrollable-region-focusable`).
 */
@Directive({
  selector: '[cpuiScrolledWindow]',
  exportAs: 'cpuiScrolledWindow',
  host: {
    class: 'cpui-scrolled-window',
    '[class.undershoot-top]': 'undershoot().includes("top")',
    '[class.undershoot-bottom]': 'undershoot().includes("bottom")',
    '[class.undershoot-start]': 'undershoot().includes("start")',
    '[class.undershoot-end]': 'undershoot().includes("end")',
  },
})
export class CpuiScrolledWindow {
  /** The edges with a shade: a space-separated string or a list (none by default). */
  readonly undershoot = input<readonly UndershootEdge[], string | readonly UndershootEdge[] | null | undefined>([], {
    transform: parseEdges,
  });
}
