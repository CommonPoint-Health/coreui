// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkimage.c and gtkicontheme.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import { ICON_GLYPHS, ICON_LTR, ICON_RTL, IconName } from './icons.generated';

/** The colour role of a glyph layer (GTK's symbolic palette). */
export type IconPart = 'foreground' | 'success' | 'warning' | 'error' | 'accent';

export interface IconLayer {
  /** The glyph's Private Use Area character. */
  char: string;
  part: IconPart;
  /** Opacity of a dimmed layer; 1 for the base and coloured layers. */
  opacity: number;
}

/** Decodes the generated glyph data of an icon (see icons.generated.ts). */
export function iconLayers(name: IconName): IconLayer[] {
  const data = ICON_GLYPHS[name];
  if (data === undefined) return [];
  return data.split(' ').map((entry) => {
    const [glyph, opacity] = entry.split('@');
    const [hex, part] = glyph!.split(':');
    return {
      char: String.fromCodePoint(parseInt(hex!, 16)),
      part: (part ?? 'foreground') as IconPart,
      opacity: opacity === undefined ? 1 : Number(opacity),
    };
  });
}

interface RenderedLayer extends IconLayer {
  /** Only shown in this direction (for icons with an -rtl / -ltr variant). */
  dir: 'ltr' | 'rtl' | null;
}

/**
 * A symbolic icon from the Adwaita icon theme (or libadwaita's and GTK's own
 * widget icons), drawn from the icon font.
 *
 * Decorative by default (`aria-hidden="true"`). With a `label` it becomes
 * `role="img"` with that accessible name.
 *
 * The icon takes `color` (currentColor) and `--cpui-icon-size` (16px; 32px
 * inside `.large-icons`). Coloured parts of multi-colour icons use
 * `--cpui-icon-success-color`, `--cpui-icon-warning-color`,
 * `--cpui-icon-error-color` and `--cpui-icon-accent-color` (defaults: the
 * matching `--*-color`).
 *
 * Icons with a right-to-left variant (`<name>-rtl`, as GTK looks them up)
 * switch automatically wherever the content is right-to-left.
 */
@Component({
  selector: 'cpui-icon',
  template: `@for (layer of layers(); track $index) {<span
      class="cpui-icon-layer"
      [attr.data-cpui-part]="layer.part"
      [attr.data-cpui-dir]="layer.dir"
      [style.opacity]="layer.opacity === 1 ? null : layer.opacity"
      >{{ layer.char }}</span
    >}`,
  styleUrl: './icon.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-icon',
    '[attr.data-cpui-icon]': 'name()',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class CpuiIcon {
  /** Icon name, exactly as GTK uses it (`go-previous-symbolic`). */
  readonly name = input.required<IconName>();
  /** Accessible name. Without it the icon is decorative. */
  readonly label = input<string>();

  protected readonly layers = computed<RenderedLayer[]>(() => {
    const name = this.name();
    const rtl = ICON_RTL[name];
    const ltr = ICON_LTR[name];
    const tag = (layers: IconLayer[], dir: RenderedLayer['dir']) => layers.map((l) => ({ ...l, dir }));
    if (rtl) {
      return [...tag(iconLayers(ltr ?? name), 'ltr'), ...tag(iconLayers(rtl), 'rtl')];
    }
    if (ltr) {
      return [...tag(iconLayers(ltr), 'ltr'), ...tag(iconLayers(name), 'rtl')];
    }
    return tag(iconLayers(name), null);
  });
}
